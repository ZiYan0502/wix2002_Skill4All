const express = require('express');
const { randomUUID } = require('crypto');
const authenticate = require('../middleware/authenticate');
const supabase = require('../supabase');
const { validateLearningContent } = require('../learning-content');
const { isEmailConfigured, sendVolunteerReviewEmail } = require('../email');

const router = express.Router();
const db = supabase.admin;
const PROFILE_FIELDS = ['fullName', 'matricNumber', 'phoneNumber', 'siswamail', 'faculty', 'programme', 'yearOfStudy'];
const EVENT_FIELDS = ['eventType', 'title', 'slots', 'eventDate', 'startDate', 'endDate', 'eventTime', 'volunteerHours', 'learningHours', 'location', 'description', 'imageUrl', 'customFields', 'pic_email', 'pic_phone'];
const FIELD_TO_COLUMN = {
  eventType: 'event_type',
  title: 'title',
  slots: 'slots',
  eventDate: 'event_date',
  startDate: 'event_date',
  endDate: 'end_date',
  eventTime: 'event_time',
  volunteerHours: 'volunteer_hours',
  learningHours: 'learning_hours',
  location: 'location',
  description: 'description',
  imageUrl: 'image_url',
  customFields: 'custom_fields',
  pic_email: 'pic_email',
  pic_phone: 'pic_phone'
};
const IMAGE_TYPES = {
  'image/jpeg': { extension: 'jpg', matches: (buffer) => buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff },
  'image/png': { extension: 'png', matches: (buffer) => buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  'image/webp': { extension: 'webp', matches: (buffer) => buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP' },
  'image/gif': { extension: 'gif', matches: (buffer) => buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6)) }
};

function isNgoAdmin(user) {
  return (user.user_metadata?.role || '').toUpperCase() === 'NGO_ADMIN';
}

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function validateCustomFields(fields) {
  if (!Array.isArray(fields)) return 'customFields must be an array of field names.';
  const normalized = new Set();
  for (const field of fields) {
    if (typeof field !== 'string' || !field.trim() || field.trim().length > 80) {
      return 'Each custom field name must be between 1 and 80 characters.';
    }
    const key = field.trim().toLocaleLowerCase();
    if (normalized.has(key)) return `Duplicate custom field: ${field.trim()}.`;
    normalized.add(key);
  }
  return null;
}

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function validateEventInput(input, { partial = false, eventType } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return 'Event details must be an object.';
  const unknownFields = Object.keys(input).filter((field) => !EVENT_FIELDS.includes(field));
  if (unknownFields.length) return `Unsupported event field: ${unknownFields[0]}.`;
  const type = input.eventType === undefined ? eventType : String(input.eventType).toUpperCase();
  if (input.eventType !== undefined && !['VOLUNTEER', 'LEARNING'].includes(type)) {
    return 'eventType must be VOLUNTEER or LEARNING.';
  }
  if (!partial) {
    const required = type === 'VOLUNTEER'
      ? ['eventType', 'title', 'slots', 'eventDate', 'eventTime', 'location', 'description']
      : ['eventType', 'title', 'startDate', 'learningHours', 'description'];
    const missing = required.find((field) => input[field] === undefined || input[field] === null || String(input[field]).trim() === '');
    if (missing) return `${missing} is required.`;
  }

  if (type === 'VOLUNTEER') {
    const incompatible = ['startDate', 'endDate', 'learningHours'].find((field) => input[field] !== undefined);
    if (incompatible) return `${incompatible} is only supported for learning events.`;
  } else if (type === 'LEARNING') {
    const incompatible = ['slots', 'eventDate', 'eventTime', 'volunteerHours', 'location', 'customFields'].find((field) => input[field] !== undefined);
    if (incompatible) return `${incompatible} is only supported for volunteer events.`;
  }
  if (input.title !== undefined && (typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 200)) {
    return 'title must be between 1 and 200 characters.';
  }
  if (input.slots !== undefined && (!Number.isInteger(Number(input.slots)) || Number(input.slots) < 1)) {
    return 'slots must be a positive whole number.';
  }
  if (input.eventDate !== undefined && !validDate(input.eventDate)) {
    return 'eventDate must be a valid date in YYYY-MM-DD format.';
  }
  if (input.startDate !== undefined && !validDate(input.startDate)) {
    return 'startDate must be a valid date in YYYY-MM-DD format.';
  }
  if (input.endDate !== undefined && input.endDate !== null && !validDate(input.endDate)) {
    return 'endDate must be null or a valid date in YYYY-MM-DD format.';
  }
  const startDate = input.startDate || input.eventDate;
  if (input.endDate && startDate && input.endDate < startDate) {
    return 'endDate cannot be earlier than the start date.';
  }
  for (const field of ['eventTime', 'location', 'description']) {
    if (input[field] !== undefined && (typeof input[field] !== 'string' || !input[field].trim())) {
      return `${field} must not be empty.`;
    }
  }
  if (input.eventTime !== undefined && input.eventTime.length > 100) return 'eventTime must be 100 characters or fewer.';
  if (input.location !== undefined && input.location.trim().length > 250) return 'location must be 250 characters or fewer.';
  if (input.description !== undefined && input.description.length > 10000) return 'description must be 10000 characters or fewer.';
  if (input.pic_email !== undefined && input.pic_email !== null) {
    if (typeof input.pic_email !== 'string' || input.pic_email.length > 320) {
      return 'pic_email must be a valid email address of 320 characters or fewer.';
    }
    if (input.pic_email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.pic_email.trim())) {
      return 'pic_email must be a valid email address.';
    }
  }
  if (input.pic_phone !== undefined && input.pic_phone !== null
    && (typeof input.pic_phone !== 'string' || input.pic_phone.length > 50)) {
    return 'pic_phone must be 50 characters or fewer.';
  }
  if (input.volunteerHours !== undefined && (!Number.isFinite(Number(input.volunteerHours)) || Number(input.volunteerHours) < 0)) {
    return 'volunteerHours must be a non-negative number.';
  }
  if (input.learningHours !== undefined && (!Number.isFinite(Number(input.learningHours)) || Number(input.learningHours) <= 0)) {
    return 'learningHours must be a positive number.';
  }
  if (input.imageUrl !== undefined && input.imageUrl !== null && input.imageUrl !== '') {
    try {
      const imageUrl = new URL(input.imageUrl);
      if (!['http:', 'https:'].includes(imageUrl.protocol)) return 'imageUrl must be an HTTP or HTTPS URL.';
    } catch {
      return 'imageUrl must be a valid URL.';
    }
  }
  if (input.customFields !== undefined) {
    const fieldError = validateCustomFields(input.customFields);
    if (fieldError) return fieldError;
  }
  return null;
}

function toEventColumns(input) {
  return Object.fromEntries(Object.entries(input).map(([field, value]) => {
    if (field === 'eventType') value = String(value).toUpperCase();
    if (['title', 'eventTime', 'location', 'description', 'pic_email', 'pic_phone'].includes(field)) {
      value = value === null ? null : value.trim() || null;
    }
    if (field === 'customFields') value = value.map((name) => name.trim());
    if (field === 'imageUrl' && value === '') value = null;
    return [FIELD_TO_COLUMN[field], value];
  }));
}

function validateStudentProfile(profile) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return 'profile must be an object.';
  const unknownFields = Object.keys(profile).filter((field) => !PROFILE_FIELDS.includes(field));
  if (unknownFields.length) return `Unsupported profile field: ${unknownFields[0]}.`;
  const missing = PROFILE_FIELDS.find((field) => profile[field] === undefined || profile[field] === null || String(profile[field]).trim() === '');
  if (missing) return `${missing} is required to join this event.`;
  for (const [field, value] of Object.entries(profile)) {
    if (typeof value !== 'string' && typeof value !== 'number') return `${field} must be a string or number.`;
    if (String(value).trim().length > 200) return `${field} must be 200 characters or fewer.`;
  }
  if (!/^[^\s@]+@siswa\.um\.edu\.my$/i.test(String(profile.siswamail).trim())) {
    return 'siswamail must use a UM student address (@siswa.um.edu.my).';
  }
  const year = Number(profile.yearOfStudy);
  if (!Number.isInteger(year) || year < 1 || year > 10) return 'yearOfStudy must be a whole number between 1 and 10.';
  return null;
}

function validateCustomResponses(responses, fields) {
  if (responses === undefined) return {};
  if (!responses || typeof responses !== 'object' || Array.isArray(responses)) return null;
  const allowedFields = new Set(fields || []);
  for (const [field, value] of Object.entries(responses)) {
    if (!allowedFields.has(field)) return null;
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (String(value).length > 2000) return null;
  }
  return Object.fromEntries(Object.entries(responses).map(([field, value]) => [field, String(value).trim()]));
}

const parseImageBody = express.raw({ type: '*/*', limit: '8mb' });
router.post('/uploads/images', authenticate, (req, res, next) => {
  parseImageBody(req, res, (error) => {
    if (error) return res.status(error.status || 400).json({ error: error.message });
    return next();
  });
}, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can upload event or learning images.' });
  const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  const imageType = IMAGE_TYPES[contentType];
  if (!imageType || !Buffer.isBuffer(req.body) || !req.body.length || !imageType.matches(req.body)) {
    return badRequest(res, 'Upload a valid JPEG, PNG, GIF, or WebP image file.');
  }
  const path = `${req.user.id}/${randomUUID()}.${imageType.extension}`;
  const { error } = await db.storage.from('event-images').upload(path, req.body, {
    cacheControl: '3600',
    contentType,
    upsert: false
  });
  if (error) return res.status(400).json({ error: error.message });
  const { data } = db.storage.from('event-images').getPublicUrl(path);
  return res.status(201).json({ data: { imageUrl: data.publicUrl, path } });
});

async function getOwnedEvent(eventId, userId) {
  const { data, error } = await db.from('events').select('*').eq('id', eventId).eq('created_by', userId).maybeSingle();
  return { data, error };
}

// GET /events — published events visible to signed-in users.
router.get('/events', authenticate, async (req, res) => {
  const { data: events, error } = await db.from('events').select('*').eq('status', 'PUBLISHED').order('event_date');
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ data: events.map((event) => ({
    ...event,
    joined: event.joined_count,
    remaining_slots: event.slots === null ? null : Math.max(0, event.slots - event.joined_count)
  })) });
});

// GET /events/:eventId — event details and custom volunteer fields.
router.get('/events/:eventId', authenticate, async (req, res) => {
  const { data: event, error } = await db.from('events').select('*').eq('id', req.params.eventId).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!event || (event.status !== 'PUBLISHED' && event.created_by !== req.user.id)) {
    return res.status(404).json({ error: 'Event not found.' });
  }
  const joined = event.joined_count;
  return res.json({ data: {
    ...event,
    joined,
    remaining_slots: event.slots === null ? null : Math.max(0, event.slots - joined)
  } });
});

// GET /ngo/events — drafts and published events managed by the current NGO.
router.get('/ngo/events', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage events.' });
  const { data, error } = await db.from('events').select('*').eq('created_by', req.user.id).order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ data });
});

// POST /events — create an event draft before its final publishing step.
router.post('/events', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can create events.' });
  const input = { ...req.body };
  if (String(input.eventType || '').toUpperCase() === 'VOLUNTEER' && input.customFields === undefined) input.customFields = [];
  const validationError = validateEventInput(input);
  if (validationError) return badRequest(res, validationError);
  const { data, error } = await db.from('events').insert({
    ...toEventColumns(input),
    created_by: req.user.id,
    status: 'DRAFT'
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  if (data.event_type === 'LEARNING') {
    const { error: moduleError } = await db.from('learning_modules').insert({
      event_id: data.id,
      title: data.title,
      description: data.description,
      published: false
    });
    if (moduleError) {
      const { error: cleanupError } = await db.from('events').delete().eq('id', data.id);
      if (cleanupError) {
        return res.status(500).json({ error: `Module creation failed: ${moduleError.message}; event cleanup failed: ${cleanupError.message}` });
      }
      return res.status(500).json({ error: `Unable to create the learning module: ${moduleError.message}` });
    }
  }
  return res.status(201).json({ data, message: 'Event draft created. Continue setup and publish when ready.' });
});

// PATCH /events/:eventId — update event details or volunteer signup fields while in draft.
router.patch('/events/:eventId', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can update events.' });
  const { data: event, error: eventError } = await getOwnedEvent(req.params.eventId, req.user.id);
  if (eventError) return res.status(500).json({ error: eventError.message });
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (event.status !== 'DRAFT') return res.status(409).json({ error: 'Published events cannot be edited.' });
  if (req.body.eventType !== undefined) return badRequest(res, 'eventType cannot be changed after event creation.');
  const validationInput = {
    ...req.body,
    ...(event.event_type === 'LEARNING'
      ? { startDate: req.body.startDate === undefined ? event.event_date : req.body.startDate }
      : { eventDate: req.body.eventDate === undefined ? event.event_date : req.body.eventDate })
  };
  const validationError = validateEventInput(validationInput, { partial: true, eventType: event.event_type });
  if (validationError) return badRequest(res, validationError);
  if (!Object.keys(req.body).length) return badRequest(res, 'At least one event field is required.');

  const { data, error } = await db.from('events').update(toEventColumns(req.body))
    .eq('id', event.id).eq('created_by', req.user.id).eq('status', 'DRAFT').select().single();
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ data });
});

// POST /events/:eventId/publish — explicit final step after signup fields are configured.
router.post('/events/:eventId/publish', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can publish events.' });
  const { data: event, error: eventError } = await getOwnedEvent(req.params.eventId, req.user.id);
  if (eventError) return res.status(500).json({ error: eventError.message });
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (event.status !== 'DRAFT') return res.status(409).json({ error: 'Event has already been published.' });
  const details = event.event_type === 'VOLUNTEER'
    ? {
        eventType: event.event_type, title: event.title, slots: event.slots,
        eventDate: event.event_date, eventTime: event.event_time,
        location: event.location, description: event.description,
        volunteerHours: event.volunteer_hours, imageUrl: event.image_url,
        customFields: event.custom_fields
      }
    : {
        eventType: event.event_type, title: event.title, startDate: event.event_date,
        endDate: event.end_date, learningHours: event.learning_hours,
        description: event.description, imageUrl: event.image_url
      };
  const validationError = validateEventInput(details);
  if (validationError) return badRequest(res, validationError);
  if (event.event_type === 'LEARNING') {
    if (!event.image_url) return badRequest(res, 'A learning event image is required before publishing.');
    const { data: module, error: moduleError } = await db.from('learning_modules').select('id')
      .eq('event_id', event.id).maybeSingle();
    if (moduleError) return res.status(500).json({ error: moduleError.message });
    if (!module) return res.status(409).json({ error: 'The learning module is missing.' });
    const { data: units, error: unitsError } = await db.from('module_units')
      .select('id,title,unit_type,content').eq('module_id', module.id);
    if (unitsError) return res.status(500).json({ error: unitsError.message });
    if (!units.length) return res.status(409).json({ error: 'Add at least one learning unit or quiz before publishing.' });
    const quizUnits = units.filter((unit) => unit.unit_type === 'QUIZ');
    const lessonUnits = units.filter((unit) => unit.unit_type === 'LEARNING');
    for (const unit of lessonUnits) {
      const contentError = validateLearningContent(unit.content, { requireNonEmpty: true });
      if (contentError) return res.status(409).json({ error: `Learning unit "${unit.title}": ${contentError}` });
    }
    if (quizUnits.length) {
      const { data: quizzes, error: quizzesError } = await db.from('quizzes')
        .select('id,unit_id').eq('module_id', module.id);
      if (quizzesError) return res.status(500).json({ error: quizzesError.message });
      const quizzesByUnit = new Map((quizzes || []).map((quiz) => [quiz.unit_id, quiz]));
      if (quizUnits.some((unit) => !quizzesByUnit.has(unit.id))) {
        return res.status(409).json({ error: 'A quiz unit is missing its quiz configuration.' });
      }
      const { data: questions, error: questionsError } = await db.from('quiz_questions')
        .select('quiz_id,options,correct_answer').in('quiz_id', quizzes.map((quiz) => quiz.id));
      if (questionsError) return res.status(500).json({ error: questionsError.message });
      for (const unit of quizUnits) {
        const quiz = quizzesByUnit.get(unit.id);
        const quizQuestions = questions.filter((question) => question.quiz_id === quiz.id);
        if (quizQuestions.length < 3) {
          return res.status(409).json({ error: `Quiz "${unit.title}" needs at least three questions.` });
        }
        if (quizQuestions.some((question) => !Array.isArray(question.options) || question.options.length < 2 || !question.options.includes(question.correct_answer))) {
          return res.status(409).json({ error: `Quiz "${unit.title}" contains an invalid question.` });
        }
      }
    }
  }

  const { data, error } = await db.from('events').update({
    status: 'PUBLISHED',
    published_at: new Date().toISOString()
  }).eq('id', event.id).eq('created_by', req.user.id).eq('status', 'DRAFT').select().single();
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ data, message: 'Event published.' });
});

// POST /events/:eventId/unpublish — return a published event to draft for editing.
router.post('/events/:eventId/unpublish', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can unpublish events.' });
  const { data: event, error: eventError } = await getOwnedEvent(req.params.eventId, req.user.id);
  if (eventError) return res.status(500).json({ error: eventError.message });
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (event.status !== 'PUBLISHED') return res.status(409).json({ error: 'Only published events can be unpublished.' });

  const { data, error } = await db.from('events').update({
    status: 'DRAFT',
    published_at: null
  }).eq('id', event.id).eq('created_by', req.user.id).eq('status', 'PUBLISHED').select().single();
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ data, message: 'Event unpublished.' });
});

// POST /events/:eventId/join — confirm the student's event-specific contact details.
router.post('/events/:eventId/join', authenticate, async (req, res) => {
  if ((req.user.user_metadata?.role || 'STUDENT').toUpperCase() !== 'STUDENT') {
    return res.status(403).json({ error: 'Only student accounts can join events.' });
  }
  const { profile, customResponses } = req.body;
  const profileError = validateStudentProfile(profile);
  if (profileError) return badRequest(res, profileError);

  const { data: event, error: eventError } = await db.from('events')
    .select('id,event_type,custom_fields,status').eq('id', req.params.eventId).maybeSingle();
  if (eventError) return res.status(500).json({ error: eventError.message });
  if (!event || event.status !== 'PUBLISHED' || event.event_type !== 'VOLUNTEER') {
    return res.status(404).json({ error: 'Volunteer event is not available for registration.' });
  }
  const responses = validateCustomResponses(customResponses, event.custom_fields);
  if (responses === null) return badRequest(res, 'customResponses must contain only event field names and text or numeric values.');

  const { data, error } = await db.from('event_registrations').insert({
    event_id: event.id,
    user_id: req.user.id,
    student_profile: Object.fromEntries(PROFILE_FIELDS.map((field) => [field, String(profile[field]).trim()])),
    custom_responses: responses
  }).select('id,event_id,user_id,student_profile,custom_responses,created_at').single();
  if (error?.code === '23505') return res.status(409).json({ error: 'You have already joined this event.' });
  if (error?.message?.includes('no remaining slots')) return res.status(409).json({ error: 'This event has no remaining slots.' });
  if (error?.message?.includes('not open for registration')) return res.status(409).json({ error: 'This event is not open for registration.' });
  if (error) return res.status(400).json({ error: error.message });
  return res.status(201).json({ data, message: 'You have joined the event.' });
});

// GET /events/:eventId/registration — a student can retrieve their own signup.
router.get('/events/:eventId/registration', authenticate, async (req, res) => {
  const { data, error } = await db.from('event_registrations').select('*')
    .eq('event_id', req.params.eventId).eq('user_id', req.user.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'You have not joined this event.' });
  return res.json({ data });
});

// GET /ngo/events/:eventId/registrations — participant details are restricted to the event owner.
router.get('/ngo/events/:eventId/registrations', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can view event registrations.' });
  const { data: event, error: eventError } = await getOwnedEvent(req.params.eventId, req.user.id);
  if (eventError) return res.status(500).json({ error: eventError.message });
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  const { data, error } = await db.from('event_registrations')
    .select('id,event_id,student_profile,custom_responses,review_status,reviewed_at,review_notification_status,review_notification_error,created_at')
    .eq('event_id', event.id).order('created_at');
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ data: data.map((registration) => ({
    ...registration,
    hours: event.event_type === 'VOLUNTEER' ? event.volunteer_hours : null
  })) });
});

// POST /ngo/events/:eventId/registrations/:registrationId/review
// { decision: "APPROVED" | "REJECTED", confirmed: true }
router.post('/ngo/events/:eventId/registrations/:registrationId/review', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can review event hours.' });
  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (body.confirmed !== true) return badRequest(res, 'Confirm the review decision before submitting it.');
  const decision = typeof body.decision === 'string' ? body.decision.toUpperCase() : '';
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    return badRequest(res, 'decision must be APPROVED or REJECTED.');
  }

  const { data: event, error: eventError } = await getOwnedEvent(req.params.eventId, req.user.id);
  if (eventError) return res.status(500).json({ error: eventError.message });
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (event.event_type !== 'VOLUNTEER') return badRequest(res, 'Only volunteer event registrations can be reviewed for hours.');

  const { data: registration, error: registrationError } = await db.from('event_registrations')
    .select('id,event_id,user_id,student_profile,review_status,reviewed_at,review_notification_status')
    .eq('id', req.params.registrationId).eq('event_id', event.id).maybeSingle();
  if (registrationError) return res.status(500).json({ error: registrationError.message });
  if (!registration) return res.status(404).json({ error: 'Registration not found.' });

  let review = registration;
  if (registration.review_status === 'PENDING') {
    if (!isEmailConfigured()) {
      return res.status(503).json({ error: 'Review email delivery is not configured on the server.' });
    }
    const { data, error } = await db.rpc('review_event_registration', {
      p_event_id: event.id,
      p_registration_id: registration.id,
      p_reviewer_id: req.user.id,
      p_decision: decision
    });
    if (error) {
      if (error.code === 'P0002') return res.status(404).json({ error: 'Event or registration not found.' });
      if (error.code === 'P0001') return res.status(409).json({ error: 'This registration has already been reviewed.' });
      return res.status(500).json({ error: error.message });
    }
    review = data[0];
  } else {
    if (registration.review_status !== decision) {
      return res.status(409).json({ error: 'This registration has already been reviewed with a different decision.' });
    }
    if (registration.review_notification_status !== 'FAILED') {
      return res.status(409).json({ error: 'This decision has already been processed.' });
    }
    if (!isEmailConfigured()) {
      return res.status(503).json({ error: 'Review email delivery is not configured on the server.' });
    }
    const { data, error } = await db.from('event_registrations').update({
      review_notification_status: 'NOT_SENT',
      review_notification_error: null
    }).eq('id', registration.id).eq('review_status', decision)
      .eq('review_notification_status', 'FAILED').select('id').maybeSingle();
    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(409).json({ error: 'The review email is already being retried or has been sent.' });
  }

  try {
    await sendVolunteerReviewEmail({
      to: registration.student_profile.siswamail,
      studentName: registration.student_profile.fullName,
      eventTitle: event.title,
      decision,
      hours: event.volunteer_hours
    });
  } catch (emailError) {
    console.error(`Volunteer review email failed for registration ${registration.id}: ${emailError.message}`);
    const { error } = await db.from('event_registrations').update({
      review_notification_status: 'FAILED',
      review_notification_error: 'Email delivery failed. Retry this review request to try again.'
    }).eq('id', registration.id).eq('review_status', decision);
    if (error) return res.status(500).json({ error: `Review was saved, but the email status could not be recorded: ${error.message}` });
    return res.json({
      data: { registrationId: registration.id, decision, hours: event.volunteer_hours, notificationStatus: 'FAILED' },
      warning: 'The review was saved, but the email could not be sent. Submit the same decision again to retry.'
    });
  }

  const { error: notificationError } = await db.from('event_registrations').update({
    review_notification_status: 'SENT',
    review_notification_error: null
  }).eq('id', registration.id).eq('review_status', decision);
  if (notificationError) {
    return res.status(500).json({ error: `Review and email were processed, but notification status could not be recorded: ${notificationError.message}` });
  }

  return res.json({
    data: {
      registrationId: registration.id,
      decision,
      reviewedAt: review.reviewed_at,
      hours: event.volunteer_hours,
      notificationStatus: 'SENT'
    },
    message: `Volunteer hours ${decision.toLowerCase()}.`
  });
});

module.exports = router;

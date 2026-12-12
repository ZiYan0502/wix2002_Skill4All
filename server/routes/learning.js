const express = require('express');
const authenticate = require('../middleware/authenticate');
const supabase = require('../supabase');
const { validateLearningContent } = require('../learning-content');

const router = express.Router();
const db = supabase.admin;

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

function isNgoAdmin(user) {
  return (user.user_metadata?.role || '').toUpperCase() === 'NGO_ADMIN';
}

async function getEditableLearningModule(eventId, userId) {
  const { data: event, error: eventError } = await db.from('events').select('*')
    .eq('id', eventId).eq('created_by', userId).maybeSingle();
  if (eventError) return { error: eventError };
  if (!event) return { status: 404, message: 'Event not found.' };
  if (event.event_type !== 'LEARNING') return { status: 400, message: 'This event is not a learning event.' };
  if (event.status !== 'DRAFT') return { status: 409, message: 'Published learning modules cannot be edited.' };
  const { data: module, error: moduleError } = await db.from('learning_modules').select('*')
    .eq('event_id', event.id).maybeSingle();
  if (moduleError) return { error: moduleError };
  if (!module) return { status: 404, message: 'Learning module not found.' };
  return { event, module };
}

async function getEditableLearningUnit(unitId, userId) {
  const { data: unit, error: unitError } = await db.from('module_units').select('*').eq('id', unitId).maybeSingle();
  if (unitError) return { error: unitError };
  if (!unit) return { status: 404, message: 'Learning unit not found.' };
  const { data: module, error: moduleError } = await db.from('learning_modules').select('*')
    .eq('id', unit.module_id).maybeSingle();
  if (moduleError) return { error: moduleError };
  if (!module?.event_id) return { status: 404, message: 'Learning event not found.' };
  const result = await getEditableLearningModule(module.event_id, userId);
  if (result.error || result.status) return result;
  return { ...result, unit };
}

function normalizeChoices(choices) {
  if (!Array.isArray(choices) || choices.length < 2 || choices.length > 10) {
    return { error: 'choices must contain between 2 and 10 options.' };
  }
  const normalized = choices.map((choice) => typeof choice === 'string' ? choice.trim() : '');
  if (normalized.some((choice) => !choice || choice.length > 500)) {
    return { error: 'Each choice must contain between 1 and 500 characters.' };
  }
  const unique = new Set(normalized.map((choice) => choice.toLocaleLowerCase()));
  if (unique.size !== normalized.length) return { error: 'Quiz choices must be unique.' };
  return { choices: normalized };
}

async function getEditableQuizUnit(unitId, userId) {
  const result = await getEditableLearningUnit(unitId, userId);
  if (result.error || result.status) return result;
  if (result.unit.unit_type !== 'QUIZ') return { status: 400, message: 'Questions can only be added to quiz units.' };
  const { data: quiz, error } = await db.from('quizzes').select('*').eq('unit_id', result.unit.id).maybeSingle();
  if (error) return { error };
  if (!quiz) return { status: 404, message: 'Quiz configuration not found.' };
  return { ...result, quiz };
}

async function getEditableQuestion(questionId, userId) {
  const { data: question, error } = await db.from('quiz_questions').select('*').eq('id', questionId).maybeSingle();
  if (error) return { error };
  if (!question) return { status: 404, message: 'Quiz question not found.' };
  const { data: quiz, error: quizError } = await db.from('quizzes').select('*').eq('id', question.quiz_id).maybeSingle();
  if (quizError) return { error: quizError };
  if (!quiz?.unit_id) return { status: 404, message: 'Quiz unit not found.' };
  const result = await getEditableQuizUnit(quiz.unit_id, userId);
  if (result.error || result.status) return result;
  return { ...result, question };
}

function sendEditableError(res, result) {
  if (result.error) return res.status(500).json({ error: result.error.message });
  if (result.status) return res.status(result.status).json({ error: result.message });
  return null;
}

async function awardBadges(userId) {
  const [{ data: definitions, error: definitionError }, { data: modules }, { data: volunteerRows }] = await Promise.all([
    db.from('badges').select('*').eq('active', true),
    db.from('user_module_progress').select('module_id').eq('user_id', userId).not('completed_at', 'is', null),
    db.from('volunteer_completions').select('id').eq('user_id', userId).eq('status', 'APPROVED')
  ]);
  if (definitionError) throw definitionError;

  const moduleCount = modules?.length || 0;
  const volunteerCount = volunteerRows?.length || 0;
  const newlyAwarded = [];

  for (const badge of definitions || []) {
    let earned = false;
    if (badge.criteria_type === 'MODULE_COUNT') earned = moduleCount >= badge.threshold;
    if (badge.criteria_type === 'VOLUNTEER_COUNT') earned = volunteerCount >= badge.threshold;
    if (badge.criteria_type === 'MODULE_COMPLETE') {
      earned = modules?.some((row) => row.module_id === badge.module_id) || false;
    }
    if (!earned) continue;

    const { data, error } = await db.from('user_badges').upsert(
      { user_id: userId, badge_id: badge.id },
      { onConflict: 'user_id,badge_id', ignoreDuplicates: true }
    ).select('*, badge:badges(*)').maybeSingle();
    if (error) throw error;
    if (data) newlyAwarded.push(data);
  }
  return newlyAwarded;
}

// GET /ngo/events/:eventId/module — event owner retrieves editable units and answer keys.
router.get('/ngo/events/:eventId/module', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableLearningModule(req.params.eventId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  const [{ data: units, error: unitsError }, { data: quizzes, error: quizzesError }] = await Promise.all([
    db.from('module_units').select('*').eq('module_id', result.module.id).order('position'),
    db.from('quizzes').select('id,module_id,unit_id,title,pass_mark,position,questions:quiz_questions(*)')
      .eq('module_id', result.module.id).order('position')
  ]);
  if (unitsError || quizzesError) return res.status(500).json({ error: unitsError?.message || quizzesError.message });
  return res.json({ data: { ...result.module, units, quizzes } });
});

// POST /ngo/events/:eventId/units { title, unitType, content? }
router.post('/ngo/events/:eventId/units', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableLearningModule(req.params.eventId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  const { title, unitType } = req.body;
  const type = String(unitType || '').toUpperCase();
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 200) return badRequest(res, 'title must be between 1 and 200 characters.');
  if (!['LEARNING', 'QUIZ'].includes(type)) return badRequest(res, 'unitType must be LEARNING or QUIZ.');
  const content = req.body.content === undefined ? { blocks: [] } : req.body.content;
  if (type === 'LEARNING') {
    const contentError = validateLearningContent(content);
    if (contentError) return badRequest(res, contentError);
  } else if (req.body.content !== undefined) {
    return badRequest(res, 'Quiz units do not accept lesson content.');
  }
  const { data: lastUnit, error: lastUnitError } = await db.from('module_units').select('position')
    .eq('module_id', result.module.id).order('position', { ascending: false }).limit(1).maybeSingle();
  if (lastUnitError) return res.status(500).json({ error: lastUnitError.message });
  const { data: unit, error } = await db.from('module_units').insert({
    module_id: result.module.id,
    title: title.trim(),
    content,
    unit_type: type,
    position: (lastUnit?.position ?? -1) + 1
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  if (type === 'QUIZ') {
    const { data: quiz, error: quizError } = await db.from('quizzes').insert({
      module_id: result.module.id,
      unit_id: unit.id,
      title: unit.title
    }).select().single();
    if (quizError) {
      const { error: cleanupError } = await db.from('module_units').delete().eq('id', unit.id);
      if (cleanupError) {
        return res.status(500).json({ error: `Quiz creation failed: ${quizError.message}; unit cleanup failed: ${cleanupError.message}` });
      }
      return res.status(500).json({ error: quizError.message });
    }
    return res.status(201).json({ data: { unit, quiz } });
  }
  return res.status(201).json({ data: { unit } });
});

// PATCH /ngo/units/:unitId — update a draft unit's title or formatted content.
router.patch('/ngo/units/:unitId', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableLearningUnit(req.params.unitId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  const allowed = ['title', 'content'];
  const unsupported = Object.keys(req.body).find((field) => !allowed.includes(field));
  if (unsupported) return badRequest(res, `Unsupported unit field: ${unsupported}.`);
  if (!Object.keys(req.body).length) return badRequest(res, 'At least one unit field is required.');
  if (req.body.title !== undefined && (typeof req.body.title !== 'string' || !req.body.title.trim() || req.body.title.trim().length > 200)) {
    return badRequest(res, 'title must be between 1 and 200 characters.');
  }
  if (req.body.content !== undefined) {
    if (result.unit.unit_type !== 'LEARNING') return badRequest(res, 'Quiz units do not accept lesson content.');
    const contentError = validateLearningContent(req.body.content);
    if (contentError) return badRequest(res, contentError);
  }
  const update = { ...req.body };
  if (update.title !== undefined) update.title = update.title.trim();
  const { data, error } = await db.from('module_units').update(update).eq('id', result.unit.id).select().single();
  if (error) return res.status(400).json({ error: error.message });
  if (data.unit_type === 'QUIZ' && update.title !== undefined) {
    const { error: quizError } = await db.from('quizzes').update({ title: update.title }).eq('unit_id', data.id);
    if (quizError) return res.status(500).json({ error: quizError.message });
  }
  return res.json({ data });
});

// DELETE /ngo/units/:unitId
router.delete('/ngo/units/:unitId', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableLearningUnit(req.params.unitId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  if (result.unit.unit_type === 'QUIZ') {
    const { error: quizError } = await db.from('quizzes').delete().eq('unit_id', result.unit.id);
    if (quizError) return res.status(500).json({ error: quizError.message });
  }
  const { error } = await db.from('module_units').delete().eq('id', result.unit.id);
  if (error) return res.status(400).json({ error: error.message });
  return res.status(204).end();
});

// POST /ngo/units/:unitId/questions { prompt, choices, correctOption }
router.post('/ngo/units/:unitId/questions', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableQuizUnit(req.params.unitId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  const { prompt, choices, correctOption } = req.body;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.trim().length > 2000) return badRequest(res, 'prompt must be between 1 and 2000 characters.');
  const normalized = normalizeChoices(choices);
  if (normalized.error) return badRequest(res, normalized.error);
  if (!Number.isInteger(correctOption) || correctOption < 0 || correctOption >= normalized.choices.length) {
    return badRequest(res, 'correctOption must be the zero-based index of one of the choices.');
  }
  const { count, error: countError } = await db.from('quiz_questions').select('id', { count: 'exact', head: true })
    .eq('quiz_id', result.quiz.id);
  if (countError) return res.status(500).json({ error: countError.message });
  const { data, error } = await db.from('quiz_questions').insert({
    quiz_id: result.quiz.id,
    prompt: prompt.trim(),
    options: normalized.choices,
    correct_answer: normalized.choices[correctOption],
    position: count || 0
  }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  return res.status(201).json({ data });
});

// PATCH /ngo/questions/:questionId
router.patch('/ngo/questions/:questionId', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableQuestion(req.params.questionId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  const unsupported = Object.keys(req.body).find((field) => !['prompt', 'choices', 'correctOption'].includes(field));
  if (unsupported) return badRequest(res, `Unsupported question field: ${unsupported}.`);
  const prompt = req.body.prompt === undefined ? result.question.prompt : req.body.prompt;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.trim().length > 2000) return badRequest(res, 'prompt must be between 1 and 2000 characters.');
  const choicesResult = normalizeChoices(req.body.choices === undefined ? result.question.options : req.body.choices);
  if (choicesResult.error) return badRequest(res, choicesResult.error);
  const currentCorrectOption = choicesResult.choices.indexOf(result.question.correct_answer);
  const correctOption = req.body.correctOption === undefined ? currentCorrectOption : req.body.correctOption;
  if (!Number.isInteger(correctOption) || correctOption < 0 || correctOption >= choicesResult.choices.length) {
    return badRequest(res, 'correctOption must be the zero-based index of one of the choices.');
  }
  const { data, error } = await db.from('quiz_questions').update({
    prompt: prompt.trim(),
    options: choicesResult.choices,
    correct_answer: choicesResult.choices[correctOption]
  }).eq('id', result.question.id).select().single();
  if (error) return res.status(400).json({ error: error.message });
  return res.json({ data });
});

// DELETE /ngo/questions/:questionId
router.delete('/ngo/questions/:questionId', authenticate, async (req, res) => {
  if (!isNgoAdmin(req.user)) return res.status(403).json({ error: 'Only NGO admins can manage learning modules.' });
  const result = await getEditableQuestion(req.params.questionId, req.user.id);
  const failure = sendEditableError(res, result);
  if (failure) return failure;
  const { error } = await db.from('quiz_questions').delete().eq('id', result.question.id);
  if (error) return res.status(400).json({ error: error.message });
  return res.status(204).end();
});

// GET /modules — public catalogue for authenticated users.
router.get('/modules', authenticate, async (req, res) => {
  const { data, error } = await db.from('learning_modules').select('*').eq('published', true).order('position');
  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

// GET /modules/:moduleId — units and quizzes are returned in display order.
router.get('/modules/:moduleId', authenticate, async (req, res) => {
  const { moduleId } = req.params;
  const [{ data: module, error: moduleError }, { data: units, error: unitError }, { data: quizzes, error: quizError }] = await Promise.all([
    db.from('learning_modules').select('*').eq('id', moduleId).eq('published', true).single(),
    db.from('module_units').select('*').eq('module_id', moduleId).order('position'),
    db.from('quizzes').select('id,module_id,unit_id,title,pass_mark,position').eq('module_id', moduleId).order('position')
  ]);
  if (moduleError || unitError || quizError) return res.status(404).json({ error: 'Learning module not found.' });
  res.json({ data: { ...module, units, quizzes } });
});

// POST /modules/:moduleId/progress { unitId, completed }
router.post('/modules/:moduleId/progress', authenticate, async (req, res) => {
  const { moduleId } = req.params;
  const { unitId, completed = true } = req.body;
  if (!unitId) return badRequest(res, 'unitId is required.');

  const { data, error } = await db.from('user_unit_progress').upsert({
    user_id: req.user.id, module_id: moduleId, unit_id: unitId,
    completed: Boolean(completed), completed_at: completed ? new Date().toISOString() : null
  }, { onConflict: 'user_id,unit_id' }).select().single();
  if (error) return res.status(400).json({ error: error.message });

  const { count } = await db.from('module_units').select('id', { count: 'exact', head: true }).eq('module_id', moduleId);
  const { count: completedCount } = await db.from('user_unit_progress').select('unit_id', { count: 'exact', head: true })
    .eq('user_id', req.user.id).eq('module_id', moduleId).eq('completed', true);
  let moduleCompleted = false;
  if (count && completedCount === count) {
    await db.from('user_module_progress').upsert({ user_id: req.user.id, module_id: moduleId, completed_at: new Date().toISOString() }, { onConflict: 'user_id,module_id' });
    moduleCompleted = true;
    await awardBadges(req.user.id);
  }
  res.json({ data, moduleCompleted });
});

// GET /quizzes/:quizId — correct answers are deliberately excluded.
router.get('/quizzes/:quizId', authenticate, async (req, res) => {
  const { data: quiz, error } = await db.from('quizzes').select('id,title,pass_mark,questions:quiz_questions(id,prompt,options,position)')
    .eq('id', req.params.quizId).single();
  if (error) return res.status(404).json({ error: 'Quiz not found.' });
  res.json({ data: quiz });
});

// POST /quizzes/:quizId/attempts { answers: [{ questionId, answer }] }
router.post('/quizzes/:quizId/attempts', authenticate, async (req, res) => {
  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  if (!answers.length) return badRequest(res, 'answers must be a non-empty array.');

  const { data: quiz, error: quizError } = await db.from('quizzes').select('id,module_id,pass_mark,quiz_questions(id,correct_answer,points)').eq('id', req.params.quizId).single();
  if (quizError || !quiz) return res.status(404).json({ error: 'Quiz not found.' });

  const submitted = new Map(answers.map((item) => [item.questionId, String(item.answer)]));
  const total = quiz.quiz_questions.reduce((sum, question) => sum + (question.points || 1), 0);
  const score = quiz.quiz_questions.reduce((sum, question) => sum + (submitted.get(question.id) === String(question.correct_answer) ? (question.points || 1) : 0), 0);
  const percentage = total ? Math.round((score / total) * 100) : 0;
  const passed = percentage >= quiz.pass_mark;
  const { data: attempt, error } = await db.from('quiz_attempts').insert({ user_id: req.user.id, quiz_id: quiz.id, score, percentage, passed, answers }).select('id,score,percentage,passed,created_at').single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data: { ...attempt, badgeAwards: passed ? await awardBadges(req.user.id) : [] } });
});

// POST /volunteering/completions { opportunityId, hours }
router.post('/volunteering/completions', authenticate, async (req, res) => {
  const { opportunityId, hours = 0 } = req.body;
  if (!opportunityId) return badRequest(res, 'opportunityId is required.');
  const { data, error } = await db.from('volunteer_completions').insert({ user_id: req.user.id, opportunity_id: opportunityId, hours, status: 'PENDING' }).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json({ data, message: 'Volunteer completion is pending approval.' });
});

// POST /volunteering/completions/:completionId/approve — NGO admins verify hours.
router.post('/volunteering/completions/:completionId/approve', authenticate, async (req, res) => {
  if ((req.user.user_metadata?.role || '').toUpperCase() !== 'NGO_ADMIN') {
    return res.status(403).json({ error: 'Only NGO admins can approve volunteer completions.' });
  }
  const { data, error } = await db.from('volunteer_completions')
    .update({ status: 'APPROVED' }).eq('id', req.params.completionId).eq('status', 'PENDING')
    .select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json({ data, badgeAwards: await awardBadges(data.user_id) });
});

module.exports = router;

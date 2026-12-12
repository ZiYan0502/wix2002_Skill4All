const express = require('express');
const PDFDocument = require('pdfkit');
const authenticate = require('../middleware/authenticate');
const supabase = require('../supabase');
const { buildHoursTotals, filterHoursActivities } = require('../hours-report');

const router = express.Router();
const db = supabase.admin;
const CATEGORIES = ['ALL', 'VOLUNTEER', 'LEARNING'];

function normalizeStatus(status) {
  if (status === 'APPROVED') return 'VERIFIED';
  return status || 'PENDING';
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

async function getHoursReport(userId) {
  const [
    { data: registrations, error: registrationError },
    { data: completions, error: completionError },
    { data: moduleProgress, error: progressError }
  ] = await Promise.all([
    db.from('event_registrations')
      .select('id,event_id,review_status,created_at')
      .eq('user_id', userId),
    db.from('volunteer_completions')
      .select('id,opportunity_id,hours,status,completed_at,registration_id')
      .eq('user_id', userId),
    db.from('user_module_progress')
      .select('module_id,completed_at')
      .eq('user_id', userId)
      .not('completed_at', 'is', null)
  ]);
  const firstError = registrationError || completionError || progressError;
  if (firstError) throw firstError;

  const moduleIds = [...new Set((moduleProgress || []).map((progress) => progress.module_id))];
  let modules = [];
  if (moduleIds.length) {
    const { data, error } = await db.from('learning_modules')
      .select('id,title,event_id').in('id', moduleIds);
    if (error) throw error;
    modules = data || [];
  }

  const eventIds = [...new Set([
    ...(registrations || []).map((registration) => registration.event_id),
    ...(completions || []).map((completion) => completion.opportunity_id),
    ...modules.map((module) => module.event_id).filter(Boolean)
  ])];
  let events = [];
  if (eventIds.length) {
    const { data, error } = await db.from('events')
      .select('id,title,event_type,event_date,created_by,volunteer_hours,learning_hours')
      .in('id', eventIds);
    if (error) throw error;
    events = data || [];
  }

  const eventsById = new Map(events.map((event) => [event.id, event]));
  const registrationEventIds = new Set((registrations || []).map((registration) => registration.event_id));
  const activities = [];

  for (const registration of registrations || []) {
    const event = eventsById.get(registration.event_id);
    activities.push({
      id: `volunteer-registration:${registration.id}`,
      eventName: event?.title || 'Volunteer event',
      category: 'VOLUNTEER',
      organizerId: event?.created_by || null,
      date: formatDate(event?.event_date || registration.created_at),
      hours: Number(event?.volunteer_hours || 0),
      status: normalizeStatus(registration.review_status)
    });
  }

  for (const completion of completions || []) {
    if (completion.registration_id || registrationEventIds.has(completion.opportunity_id)) continue;
    const event = eventsById.get(completion.opportunity_id);
    activities.push({
      id: `volunteer-completion:${completion.id}`,
      eventName: event?.title || 'Volunteer activity',
      category: 'VOLUNTEER',
      organizerId: event?.created_by || null,
      date: formatDate(event?.event_date || completion.completed_at),
      hours: Number(completion.hours || 0),
      status: normalizeStatus(completion.status)
    });
  }

  const modulesById = new Map(modules.map((module) => [module.id, module]));
  for (const progress of moduleProgress || []) {
    const module = modulesById.get(progress.module_id);
    const event = module?.event_id ? eventsById.get(module.event_id) : null;
    if (!module || event?.event_type !== 'LEARNING') continue;
    activities.push({
      id: `learning-module:${module.id}`,
      eventName: event.title || module.title,
      category: 'LEARNING',
      organizerId: event.created_by,
      date: formatDate(progress.completed_at),
      hours: Number(event.learning_hours || 0),
      status: 'VERIFIED'
    });
  }

  const organizerIds = [...new Set(activities.map((activity) => activity.organizerId).filter(Boolean))];
  const organizerResults = await Promise.all(organizerIds.map((id) => db.auth.admin.getUserById(id)));
  const organizersById = new Map();
  for (let index = 0; index < organizerResults.length; index += 1) {
    const result = organizerResults[index];
    if (result.error) throw result.error;
    const organizer = result.data.user;
    const metadata = organizer.user_metadata || {};
    organizersById.set(organizerIds[index],
      metadata.organizationName || metadata.ngoName || metadata.name || organizer.email || 'NGO');
  }

  const reportActivities = activities.map(({ organizerId, ...activity }) => ({
    ...activity,
    organizer: organizerId ? organizersById.get(organizerId) || 'NGO' : '—'
  })).sort((left, right) => (right.date || '').localeCompare(left.date || ''));

  return {
    totals: buildHoursTotals(reportActivities),
    activities: reportActivities
  };
}

function fitText(document, value, width) {
  let text = String(value ?? '');
  while (text && document.widthOfString(text) > width) {
    text = `${text.slice(0, -4)}...`;
  }
  return text;
}

function drawTableHeader(document, columns, y) {
  document.rect(36, y, 523, 24).fill('#e2e2e2');
  document.fillColor('#111111').font('Helvetica-Bold').fontSize(9);
  for (const column of columns) {
    document.text(column.label, column.x + 4, y + 7, { lineBreak: false });
  }
  return y + 24;
}

function createPdf(report, category) {
  return new Promise((resolve, reject) => {
    const document = new PDFDocument({ size: 'A4', margin: 36 });
    const chunks = [];
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.on('error', reject);

    document.font('Helvetica-Bold').fontSize(20).fillColor('#111111')
      .text('Total Verified Hours', { align: 'center' });
    document.moveDown(0.7);
    document.font('Helvetica').fontSize(10).fillColor('#444444')
      .text(`Report generated: ${new Date().toISOString().slice(0, 10)}`);
    document.text(`Category: ${category === 'ALL' ? 'All activities' : category}`);
    document.moveDown(0.5);
    document.font('Helvetica-Bold').fontSize(12).fillColor('#416b43')
      .text(`Total: ${report.totals.total} hrs     Volunteer: ${report.totals.volunteer} hrs     Learning: ${report.totals.learning} hrs`);

    const columns = [
      { label: 'Event Name', key: 'eventName', x: 36, width: 145 },
      { label: 'Category', key: 'category', x: 181, width: 75 },
      { label: 'Organizer', key: 'organizer', x: 256, width: 116 },
      { label: 'Date', key: 'date', x: 372, width: 70 },
      { label: 'Hours', key: 'hours', x: 442, width: 50 },
      { label: 'Status', key: 'status', x: 492, width: 67 }
    ];
    let y = document.y + 16;
    y = drawTableHeader(document, columns, y);
    const activities = filterHoursActivities(report.activities, category);

    document.font('Helvetica').fontSize(8).fillColor('#111111');
    for (const activity of activities) {
      if (y + 28 > document.page.height - 36) {
        document.addPage();
        y = drawTableHeader(document, columns, 36);
        document.font('Helvetica').fontSize(8).fillColor('#111111');
      }
      document.rect(36, y, 523, 28).strokeColor('#d2d2d2').stroke();
      for (const column of columns) {
        const value = column.key === 'hours' ? `${activity.hours} hrs` : (activity[column.key] || '—');
        document.text(fitText(document, value, column.width - 8), column.x + 4, y + 9, {
          lineBreak: false,
          width: column.width - 8
        });
      }
      y += 28;
    }

    if (!activities.length) {
      document.font('Helvetica').fontSize(10).fillColor('#444444')
        .text('No activities found for this category.', 40, y + 12);
    }

    document.end();
  });
}

function parseCategory(value) {
  const category = String(value || 'ALL').toUpperCase();
  return CATEGORIES.includes(category) ? category : null;
}

router.get('/me/hours', authenticate, async (req, res) => {
  const category = parseCategory(req.query.category);
  if (!category) return res.status(400).json({ error: 'category must be ALL, VOLUNTEER, or LEARNING.' });

  try {
    const report = await getHoursReport(req.user.id);
    return res.json({
      data: {
        totals: report.totals,
        activities: filterHoursActivities(report.activities, category)
      }
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.get('/me/hours/export.pdf', authenticate, async (req, res) => {
  const category = parseCategory(req.query.category);
  if (!category) return res.status(400).json({ error: 'category must be ALL, VOLUNTEER, or LEARNING.' });

  try {
    const report = await getHoursReport(req.user.id);
    const pdf = await createPdf(report, category);
    const suffix = category === 'ALL' ? 'all' : category.toLowerCase();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="verified-hours-${suffix}.pdf"`);
    return res.send(pdf);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;

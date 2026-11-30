const express = require('express');
const authenticate = require('../middleware/authenticate');
const supabase = require('../supabase');

const router = express.Router();
const db = supabase.admin;

function badRequest(res, message) {
  return res.status(400).json({ error: message });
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
  res.status(201).json({ data, message: 'Volunteer completion submitted for approval.' });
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

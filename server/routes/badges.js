const express = require('express');
const authenticate = require('../middleware/authenticate');
const supabase = require('../supabase');

const router = express.Router();

router.get('/badges', authenticate, async (req, res) => {
  const [{ data: badges, error: badgeError }, { data: earned, error: earnedError }] = await Promise.all([
    supabase.from('badges').select('*').eq('active', true).order('position'),
    supabase.from('user_badges').select('badge_id,awarded_at').eq('user_id', req.user.id)
  ]);
  if (badgeError || earnedError) return res.status(500).json({ error: (badgeError || earnedError).message });
  const earnedById = new Map((earned || []).map((item) => [item.badge_id, item.awarded_at]));
  res.json({ data: (badges || []).map((badge) => ({ ...badge, earned: earnedById.has(badge.id), awardedAt: earnedById.get(badge.id) || null })) });
});

router.get('/me/progress', authenticate, async (req, res) => {
  const [{ data: modules }, { data: volunteers }] = await Promise.all([
    supabase.from('user_module_progress').select('module_id,completed_at').eq('user_id', req.user.id),
    supabase.from('volunteer_completions').select('opportunity_id,hours,status,completed_at').eq('user_id', req.user.id)
  ]);
  res.json({ data: { modules: modules || [], volunteering: volunteers || [] } });
});

module.exports = router;

const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const requireAuth = require('../middleware/authMiddleware');

// GET /api/v1/student/profile
router.get('/profile', requireAuth, async (req, res) => {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(200).json({
    studentId: profile.id,
    username: profile.full_name || profile.email,
    fullName: profile.full_name || '',
    email: profile.email,
    matricNo: profile.matric_no || '',
    phone: profile.phone || '',
    faculty: profile.faculty || '',
    profilePic: profile.profile_pic || null
  });
});

// PUT /api/v1/student/profile
router.put('/profile', requireAuth, async (req, res) => {
  const { fullName, matricNo, phone, faculty, profilePic } = req.body;

  const { data: profile, error } = await supabase
    .from('profiles')
    .update({
      full_name: fullName,
      matric_no: matricNo,
      phone: phone,
      faculty: faculty,
      profile_pic: profilePic
    })
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(200).json({
    studentId: profile.id,
    username: profile.full_name || profile.email,
    fullName: profile.full_name || '',
    email: profile.email,
    matricNo: profile.matric_no || '',
    phone: profile.phone || '',
    faculty: profile.faculty || '',
    profilePic: profile.profile_pic || null
  });
});

// GET /api/v1/student/dashboard
router.get('/dashboard', requireAuth, async (req, res) => {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .single();

  const { data: enrollments, error } = await supabase
    .from('enrollments')
    .select('*, programmes(*)')
    .eq('student_id', req.user.id);

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  const buildCategoryStats = (categoryName) => {
    const items = (enrollments || []).filter(
      (e) => e.programmes?.category === categoryName
    );
    const completed = items.filter((e) => e.status === 'Completed');
    const ongoing = items.find((e) => e.status === 'Ongoing');
    const totalHours = completed.reduce((sum, e) => sum + (e.hours_earned || 0), 0);

    return {
      progress: Math.min(100, Math.round((totalHours / 30) * 100)),
      totalHours,
      ongoingProgramme: ongoing ? ongoing.programmes.title : null,
      organization: ongoing ? ongoing.programmes.organization : null,
      completedCount: completed.length,
      hoursByMonth: [
        { month: 'Jan', hours: 0 },
        { month: 'Feb', hours: 0 },
        { month: 'Mar', hours: 0 },
        { month: 'Apr', hours: 0 },
        { month: 'May', hours: totalHours }
      ],

        records: items.map((e) => ({
        id: e.id,
        name: e.programmes?.title || 'Programme',
        organization: e.programmes?.organization || 'Sukarelawan UM',
        image: e.programmes?.image_url || null,
        imageUrl: e.programmes?.image_url || null,
        image_url: e.programmes?.image_url || null,
        date: e.programmes?.date || '',
        hours: e.hours_earned || e.programmes?.hours_reward || 0,
        status: e.status
      }))
    };
  };

  return res.status(200).json({
    profile: {
      studentId: profile?.id || req.user.id,
      username: profile?.full_name || req.user.email,
      fullName: profile?.full_name || '',
      email: profile?.email || req.user.email,
      matricNo: profile?.matric_no || '',
      phone: profile?.phone || '',
      faculty: profile?.faculty || '',
      profilePic: profile?.profile_pic || null
    },
    volunteer: buildCategoryStats('Volunteer'),
    learning: buildCategoryStats('Learning')
  });
});

// GET /api/v1/student/programmes (所有可报名的已发布活动)
router.get('/programmes', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('programmes')
    .select('*')
    .in('status', ['Pending', 'Ongoing'])
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  const formatted = (data || []).map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    status: p.status,
    imageUrl: p.image_url,
    date: p.date,
    time: p.time,
    location: p.location,
    slots: p.slots,
    hoursReward: p.hours_reward,
    organization: p.organization,
    description: p.description
  }));

  return res.status(200).json(formatted);
});

// POST /api/v1/student/programmes/:id/join (学生报名活动)
router.post('/programmes/:id/join', requireAuth, async (req, res) => {
  const programmeId = Number(req.params.id);

  const { data: prog } = await supabase
    .from('programmes')
    .select('hours_reward')
    .eq('id', programmeId)
    .single();

  const { data, error } = await supabase
    .from('enrollments')
    .insert({
      programme_id: programmeId,
      student_id: req.user.id,
      status: 'Ongoing',
      attendance: 'Present',
      hours_earned: prog?.hours_reward || 4
    })
    .select()
    .single();

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(201).json(data);
});

// GET /api/v1/student/badges
router.get('/badges', requireAuth, async (req, res) => {
  const { data: enrollments, error } = await supabase
    .from('enrollments')
    .select('*, programmes(*)')
    .eq('student_id', req.user.id)
    .eq('status', 'Completed');

  if (error) return res.status(400).json({ error: error.message });

  const badges = (enrollments || []).map((e) => {
    const title = e.programmes?.title || 'Achievement';
    let category = 'All';
    if (title.toLowerCase().includes('first aid')) category = 'First Aid';
    else if (title.toLowerCase().includes('bim')) category = 'BIM class';

    return {
      id: e.id,
      title,
      name: title,
      category,
      organization: e.programmes?.organization || 'Sukarelawan UM',
      dateEarned: e.programmes?.date || new Date().toISOString().split('T')[0],
      hours: e.hours_earned || e.programmes?.hours_reward || 0,
      description: e.programmes?.description || `Completed ${title}`,
      image: e.programmes?.image_url || null,
      imageUrl: e.programmes?.image_url || null,
      image_url: e.programmes?.image_url || null,
    };
  });

  return res.status(200).json(badges);
});

// GET /api/v1/student/verified-hours
router.get('/verified-hours', requireAuth, async (req, res) => {
  const { data: enrollments, error } = await supabase
    .from('enrollments')
    .select('*, programmes(*)')
    .eq('student_id', req.user.id)
    .eq('status', 'Completed');

  if (error) return res.status(400).json({ error: error.message });

  const records = (enrollments || []).map((e) => ({
    id: e.id,
    title: e.programmes?.title || 'Programme',
    name: e.programmes?.title || 'Programme',
    category: e.programmes?.category || 'Volunteer',
    organization: e.programmes?.organization || 'Sukarelawan UM',
    date: e.programmes?.date || '',
    hours: e.hours_earned || e.programmes?.hours_reward || 0,
    status: 'Verified'
  }));

  return res.status(200).json(records);
});

// GET /api/v1/student/friends
router.get('/friends', requireAuth, async (req, res) => {
  const { data: students, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'STUDENT')
    .neq('id', req.user.id);

  if (error) return res.status(400).json({ error: error.message });

  const { data: enrollments } = await supabase
    .from('enrollments')
    .select('student_id, hours_earned, status')
    .eq('status', 'Completed');

  const formatted = (students || []).map((s) => {
    const totalHours = (enrollments || [])
      .filter((e) => e.student_id === s.id)
      .reduce((sum, e) => sum + (e.hours_earned || 0), 0);

    return {
      id: s.id,
      name: s.full_name || s.email,
      fullName: s.full_name || s.email,
      email: s.email,
      matricNo: s.matric_no || '',
      faculty: s.faculty || 'Universiti Malaya',
      profilePic: s.profile_pic || null,
      hours: totalHours,
      totalHours,
      isFriend: true
    };
  });

  return res.status(200).json(formatted);
});

module.exports = router;
const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const requireAuth = require('../middleware/authMiddleware');

const formatProgramme = (p, joinedCount = 0) => ({
  id: p.id,
  title: p.title,
  category: p.category,
  status: p.status,
  imageUrl: p.image_url || '',
  date: p.date,
  time: p.time,
  location: p.location,
  slots: p.slots,
  joinedCount,
  hoursReward: p.hours_reward || 4,
  description: p.description || '',
  pic_email: p.pic_email || '',
  pic_phone: p.pic_phone || ''
});

function getPicContactUpdates(body) {
  const updates = {};
  if (body.pic_email !== undefined) {
    if (typeof body.pic_email !== 'string' || body.pic_email.length > 320) {
      return { error: 'pic_email must be a valid email address of 320 characters or fewer.' };
    }
    const email = body.pic_email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: 'pic_email must be a valid email address.' };
    }
    updates.pic_email = email || null;
  }
  if (body.pic_phone !== undefined) {
    if (typeof body.pic_phone !== 'string' || body.pic_phone.length > 50) {
      return { error: 'pic_phone must be 50 characters or fewer.' };
    }
    updates.pic_phone = body.pic_phone.trim() || null;
  }
  return { updates };
}

// GET /api/v1/ngo/profile
router.get('/profile', requireAuth, async (req, res) => {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .single();

  if (error) return res.status(400).json({ error: error.message });

  return res.status(200).json({
    name: profile.organization_name || profile.full_name || 'NGO Admin',
    organizationName: profile.organization_name || profile.full_name || '',
    email: profile.email,
    matricNo: profile.matric_no || '',
    phone: profile.phone || '',
    bio: profile.bio || '',
    organizationLogo: profile.organization_logo || null,
    profilePic: profile.organization_logo || null
  });
});

// PUT /api/v1/ngo/profile
router.put('/profile', requireAuth, async (req, res) => {
  const { organizationName, email, matricNo, phone, bio, organizationLogo } = req.body;

  const { data: profile, error } = await supabase
    .from('profiles')
    .update({
      organization_name: organizationName,
      full_name: organizationName,
      matric_no: matricNo,
      phone: phone,
      bio: bio,
      organization_logo: organizationLogo
    })
    .eq('id', req.user.id)
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  return res.status(200).json({
    name: profile.organization_name,
    organizationName: profile.organization_name,
    email: profile.email || email,
    matricNo: profile.matric_no,
    phone: profile.phone,
    bio: profile.bio,
    organizationLogo: profile.organization_logo,
    profilePic: profile.organization_logo
  });
});

// GET /api/v1/ngo/programmes (所有活动)
router.get('/programmes', requireAuth, async (req, res) => {
  const { data: programmes, error } = await supabase
    .from('programmes')
    .select('*, enrollments(count)')
    .eq('ngo_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });

  const formatted = (programmes || []).map((p) =>
    formatProgramme(p, p.enrollments?.[0]?.count || 0)
  );
  return res.status(200).json(formatted);
});

// POST /api/v1/ngo/programmes (Create Post 发布新活动)
router.post('/programmes', requireAuth, async (req, res) => {
  const {
    title,
    category = 'Volunteer',
    status = 'Pending',
    imageUrl = '',
    date,
    time,
    location,
    slots = 30,
    hoursReward = 4,
    description = '',
    pic_email = '',
    pic_phone = ''
  } = req.body;

  const contactUpdates = getPicContactUpdates({ pic_email, pic_phone });
  if (contactUpdates.error) return res.status(400).json({ error: contactUpdates.error });

  const { data: profile } = await supabase
    .from('profiles')
    .select('organization_name, full_name')
    .eq('id', req.user.id)
    .single();

  const { data: created, error } = await supabase
    .from('programmes')
    .insert({
      ngo_id: req.user.id,
      organization: profile?.organization_name || profile?.full_name || 'Sukarelawan UM',
      title,
      category,
      status,
      image_url: imageUrl,
      date,
      time,
      location,
      slots: Number(slots),
      hours_reward: Number(hoursReward),
      description,
      ...contactUpdates.updates
    })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  return res.status(201).json(formatProgramme(created, 0));
});

// PUT /api/v1/ngo/programmes/:id (更新/发布/取消发布活动)
router.put('/programmes/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const updates = {};
  if (req.body.title !== undefined) updates.title = req.body.title;
  if (req.body.category !== undefined) updates.category = req.body.category;
  if (req.body.status !== undefined) updates.status = req.body.status;
  if (req.body.imageUrl !== undefined) updates.image_url = req.body.imageUrl;
  if (req.body.date !== undefined) updates.date = req.body.date;
  if (req.body.time !== undefined) updates.time = req.body.time;
  if (req.body.location !== undefined) updates.location = req.body.location;
  if (req.body.slots !== undefined) updates.slots = Number(req.body.slots);
  if (req.body.hoursReward !== undefined) updates.hours_reward = Number(req.body.hoursReward);
  if (req.body.description !== undefined) updates.description = req.body.description;
  const contactUpdates = getPicContactUpdates(req.body);
  if (contactUpdates.error) return res.status(400).json({ error: contactUpdates.error });
  Object.assign(updates, contactUpdates.updates);

  const { data: updated, error } = await supabase
    .from('programmes')
    .update(updates)
    .eq('id', id)
    .eq('ngo_id', req.user.id)
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  return res.status(200).json(formatProgramme(updated, 0));
});

// DELETE /api/v1/ngo/programmes/:id
router.delete('/programmes/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const { error } = await supabase
    .from('programmes')
    .delete()
    .eq('id', id)
    .eq('ngo_id', req.user.id);
  if (error) return res.status(400).json({ error: error.message });
  return res.status(204).send();
});

// GET /api/v1/ngo/attendees & volunteers
router.get('/attendees', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('enrollments')
    .select('*, profiles(full_name, email, phone), programmes!inner(title)')
    .eq('programmes.ngo_id', req.user.id);

  if (error) return res.status(400).json({ error: error.message });

  const formatted = (data || []).map((e) => ({
    id: e.id,
    studentId: e.student_id,
    name: e.profiles?.full_name || 'Student',
    email: e.profiles?.email || '',
    contact: e.profiles?.phone || '012-345 6789',
    hours: e.hours_earned || 0,
    attendance: e.attendance || 'Present',
    programmeTitle: e.programmes?.title || ''
  }));

  return res.status(200).json(formatted);
});

// GET /api/v1/ngo/volunteers (所有已注册的学生志愿者列表)
router.get('/volunteers', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'STUDENT');

  if (error) return res.status(400).json({ error: error.message });

  const formatted = (data || []).map((s) => ({
    id: s.id,
    name: s.full_name || s.email,
    email: s.email,
    contact: s.phone || '012-345 6789',
    faculty: s.faculty || 'FSKTM'
  }));

  return res.status(200).json(formatted);
});

// POST /api/v1/ngo/invitations
router.post('/invitations', requireAuth, async (req, res) => {
  const { programmeId, volunteerIds, message = '' } = req.body;
  const { data: programme, error: programmeError } = await supabase
    .from('programmes')
    .select('id')
    .eq('id', Number(programmeId))
    .eq('ngo_id', req.user.id)
    .maybeSingle();

  if (programmeError) return res.status(400).json({ error: programmeError.message });
  if (!programme) return res.status(404).json({ error: 'Programme not found.' });

  const rows = (volunteerIds || []).map((vid) => ({
    programme_id: Number(programmeId),
    volunteer_id: vid,
    message: message.trim(),
    status: 'Pending'
  }));

  const { data, error } = await supabase
    .from('invitations')
    .upsert(rows, { onConflict: 'programme_id,volunteer_id' })
    .select();

  if (error) return res.status(400).json({ error: error.message });

  return res.status(201).json({
    sentCount: data.length,
    skippedCount: rows.length - data.length,
    invitations: data
  });
});

module.exports = router;
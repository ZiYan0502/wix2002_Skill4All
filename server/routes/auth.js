const express = require('express');
const router = express.Router();
const supabase = require('../supabase');
const authenticate = require('../middleware/authenticate');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROFILE_FIELDS = ['fullName', 'matricNumber', 'phoneNumber', 'siswamail', 'faculty', 'programme', 'yearOfStudy'];

const ALLOWED_CLIENT_ORIGINS = [
  'http://localhost:5173',
  'https://skill4all-phi.vercel.app'
];

function resolveClientUrl(req) {
  const origin = (req.headers.origin || '').replace(/\/$/, '');
  if (ALLOWED_CLIENT_ORIGINS.includes(origin)) {
    return origin;
  }
  return (process.env.CLIENT_URL || 'https://skill4all-phi.vercel.app').replace(/\/$/, '');
}

function getStudentProfile(user) {
  const metadata = user.user_metadata || {};
  const profile = metadata.profile || {};
  return {
    fullName: profile.fullName || metadata.name || '',
    matricNumber: profile.matricNumber || '',
    phoneNumber: profile.phoneNumber || '',
    siswamail: profile.siswamail || user.email || '',
    faculty: profile.faculty || '',
    programme: profile.programme || '',
    yearOfStudy: profile.yearOfStudy || ''
  };
}

function validateProfile(profile, { partial = false } = {}) {
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    return 'profile must be an object.';
  }
  const unknownFields = Object.keys(profile).filter((field) => !PROFILE_FIELDS.includes(field));
  if (unknownFields.length) return `Unsupported profile field: ${unknownFields[0]}.`;
  if (!partial && PROFILE_FIELDS.some((field) => profile[field] === undefined || profile[field] === null || String(profile[field]).trim() === '')) {
    return 'All student profile fields are required.';
  }
  for (const [field, value] of Object.entries(profile)) {
    if (typeof value !== 'string' && typeof value !== 'number') {
      return `${field} must be a string or number.`;
    }
    if (String(value).trim().length > 200) return `${field} must be 200 characters or fewer.`;
  }
  if (profile.siswamail && !isSiswamail(String(profile.siswamail))) {
    return 'Siswamail must use a UM student address (@siswa.um.edu.my).';
  }
  if (profile.yearOfStudy !== undefined && String(profile.yearOfStudy).trim() !== '') {
    const year = Number(profile.yearOfStudy);
    if (!Number.isInteger(year) || year < 1 || year > 10) return 'yearOfStudy must be a whole number between 1 and 10.';
  }
  return null;
}

function isSiswamail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim()) && email.trim().toLowerCase().endsWith('@siswa.um.edu.my');
}

// POST /api/v1/auth/register
router.post('/register', async (req, res) => {
  const { name, email, password, role = 'STUDENT', profile } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedRole = role.toUpperCase();

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  if (!['STUDENT', 'NGO_ADMIN'].includes(normalizedRole)) {
    return res.status(400).json({ error: 'Invalid role specified.' });
  }

  if (normalizedRole === 'STUDENT' && !isSiswamail(normalizedEmail)) {
    return res.status(400).json({
      error: 'Students must register using a valid UM Siswamail (@siswa.um.edu.my) account.'
    });
  }

  if (profile !== undefined) {
    const profileError = validateProfile(profile, { partial: true });
    if (profileError) return res.status(400).json({ error: profileError });
  }
  const normalizedProfile = profile && Object.fromEntries(
    Object.entries(profile).map(([field, value]) => [field, String(value).trim()])
  );

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }

  const clientUrl = resolveClientUrl(req);

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      emailRedirectTo: `${clientUrl}/login`,
      data: {
        name: name.trim(),
        role: normalizedRole,
        ...(normalizedRole === 'STUDENT' && normalizedProfile ? { profile: normalizedProfile } : {})
      }
    }
  });

  if (error) {
    // If the user already signed up earlier, attempt to resend the verification email
    if (error.message.toLowerCase().includes('already registered')) {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: normalizedEmail,
        options: { emailRedirectTo: `${clientUrl}/login` }
      });

      if (!resendError) {
        return res.status(200).json({
          status: 'success',
          message: 'Account already exists but is unverified. A new confirmation email has been sent.'
        });
      }
    }
    return res.status(400).json({ error: error.message });
  }

  // Supabase returns an empty identities array if the email already exists (when email enumeration protection is on)
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    await supabase.auth.resend({
      type: 'signup',
      email: normalizedEmail,
      options: { emailRedirectTo: `${clientUrl}/login` }
    });
    return res.status(200).json({
      status: 'success',
      message: 'If this email is unverified, a new confirmation email has been sent. Otherwise, please log in.'
    });
  }

  return res.status(201).json({
    status: 'success',
    message: 'Registration successful. Please check your email inbox to verify your account.',
    data: {
      userId: data.user?.id,
      email: data.user?.email,
      role: normalizedRole
    }
  });
});

// POST /api/v1/auth/resend-confirmation
router.post('/resend-confirmation', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  const clientUrl = resolveClientUrl(req);

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizedEmail,
    options: {
      emailRedirectTo: `${clientUrl}/login`
    }
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(200).json({
    status: 'success',
    message: 'Confirmation email resent! Please check your inbox and spam folder.'
  });
});

// POST /api/v1/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password
  });

  if (error) {
    return res.status(401).json({ error: error.message });
  }

  const userRole = data.user.user_metadata?.role || 'STUDENT';

  // Ensure student accounts always hold a valid Siswamail address
  if (userRole === 'STUDENT' && !isSiswamail(normalizedEmail)) {
    return res.status(403).json({
      error: 'Student accounts must use a UM Siswamail (@siswa.um.edu.my) address.'
    });
  }

  return res.status(200).json({
    status: 'success',
    token: data.session.access_token,
    user: {
      id: data.user.id,
      name: data.user.user_metadata?.name,
      email: data.user.email,
      role: userRole,
      ...(userRole === 'STUDENT' ? { profile: getStudentProfile(data.user) } : {})
    }
  });
});

// GET /api/v1/auth/me (Verify logged-in user token)
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization token.' });
  }

  const token = authHeader.split(' ')[1];
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }

  return res.status(200).json({
    user: {
      id: data.user.id,
      name: data.user.user_metadata?.name,
      email: data.user.email,
      role: data.user.user_metadata?.role || 'STUDENT',
      ...((data.user.user_metadata?.role || 'STUDENT') === 'STUDENT' ? { profile: getStudentProfile(data.user) } : {})
    }
  });
});

// PATCH /api/v1/auth/me/profile — save editable student profile fields.
router.patch('/me/profile', authenticate, async (req, res) => {
  if ((req.user.user_metadata?.role || 'STUDENT').toUpperCase() !== 'STUDENT') {
    return res.status(403).json({ error: 'Only student accounts can update a student profile.' });
  }
  const profile = req.body.profile;
  const profileError = validateProfile(profile, { partial: true });
  if (profileError) return res.status(400).json({ error: profileError });

  const updatedProfile = {
    ...getStudentProfile(req.user),
    ...Object.fromEntries(Object.entries(profile).map(([field, value]) => [field, String(value).trim()]))
  };
  if (updatedProfile.siswamail && !isSiswamail(updatedProfile.siswamail)) {
    return res.status(400).json({ error: 'Siswamail must use a UM student address (@siswa.um.edu.my).' });
  }
  const adminClient = supabase.admin || supabase;
  const { data, error } = await adminClient.auth.admin.updateUserById(req.user.id, {
    user_metadata: {
      ...(req.user.user_metadata || {}),
      profile: updatedProfile,
      name: updatedProfile.fullName
    }
  });
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ user: { id: data.user.id, profile: getStudentProfile(data.user) } });
});

module.exports = router;
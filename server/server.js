const express = require('express');
const cors = require('cors');
require('dotenv').config();

const supabase = require('./supabase');
const requireAuth = require('./middleware/authMiddleware');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const ngoRoutes = require('./routes/ngo');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Backend server is running' });
});

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/student', studentRoutes);
app.use('/api/v1/ngo', ngoRoutes);

// Student Programmes routes (matches client/src/services/studentProgrammeService.js)
app.get('/api/v1/student-programmes', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('programmes')
    .select('*')
    .in('status', ['Pending', 'Ongoing'])
    .order('created_at', { ascending: false });

  if (error) return res.status(400).json({ error: error.message });

  return res.status(200).json(
    (data || []).map((p) => ({
      id: p.id,
      name: p.title,
      title: p.title,
      category: p.category,
      status: p.status,
      image: p.image_url,
      imageUrl: p.image_url,
      date: p.date,
      time: p.time,
      location: p.location,
      slots: p.slots,
      hoursReward: p.hours_reward,
      organization: p.organization,
      description: p.description,
    }))
  );
});

app.get('/api/v1/student-programmes/:id', requireAuth, async (req, res) => {
  const { data: p, error } = await supabase
    .from('programmes')
    .select('*')
    .eq('id', Number(req.params.id))
    .single();

  if (error) return res.status(404).json({ error: error.message });

  return res.status(200).json({
    id: p.id,
    name: p.title,
    title: p.title,
    category: p.category,
    status: p.status,
    image: p.image_url,
    imageUrl: p.image_url,
    date: p.date,
    time: p.time,
    location: p.location,
    slots: p.slots,
    hoursReward: p.hours_reward,
    organization: p.organization,
    description: p.description,
  });
});
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
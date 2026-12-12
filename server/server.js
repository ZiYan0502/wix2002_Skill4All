const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const learningRoutes = require('./routes/learning');
const badgeRoutes = require('./routes/badges');
const eventRoutes = require('./routes/events');
const hoursRoutes = require('./routes/hours');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Backend server is running' });
});

//auth routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', learningRoutes);
app.use('/api/v1', badgeRoutes);
app.use('/api/v1', eventRoutes);
app.use('/api/v1', hoursRoutes);

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const curriculumRoutes = require('./routes/curriculum');
const quizRoutes = require('./routes/quizzes');
const weaknessRoutes = require('./routes/weaknesses');
const resourceRoutes = require('./routes/resources');
const learningPathRoutes = require('./routes/learningPath');
const studyScheduleRoutes = require('./routes/studySchedule');
const progressRoutes = require('./routes/progress');
const adminRoutes = require('./routes/admin');
const booksRoutes = require('./routes/books');
const quizSessionRoutes = require('./routes/quizSessions');
const studyRoutes = require('./routes/study');
const { requireAuth } = require('./middleware/auth');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'EduPath LK API' }));

app.use('/api/auth', authRoutes);
app.use('/api/curriculum', requireAuth, curriculumRoutes);
app.use('/api/quizzes', requireAuth, quizRoutes);
app.use('/api/quiz-sessions', requireAuth, quizSessionRoutes);
app.use('/api/study', requireAuth, studyRoutes);
app.use('/api/weaknesses', requireAuth, weaknessRoutes);
app.use('/api/resources', requireAuth, resourceRoutes);
app.use('/api/learning-path', requireAuth, learningPathRoutes);
app.use('/api/study-schedule', requireAuth, studyScheduleRoutes);
app.use('/api/progress', requireAuth, progressRoutes);
app.use('/api/admin', requireAuth, adminRoutes);
app.use('/api/admin/books', requireAuth, booksRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`EduPath LK API running on http://localhost:${PORT}`));

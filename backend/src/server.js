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
const aiQuestionRoutes = require('./routes/aiQuestions');
const analyticsRoutes = require('./routes/analytics');
const { requireAuth } = require('./middleware/auth');
const { forget } = require('./services/catalog');

const app = express();
app.use(cors());

// Some lists are kept in memory to save database reads (services/catalog.js).
// When something changes, drop them so the next page shows the change.
app.use((req, res, next) => {
  if (req.method === 'GET') return next();
  let key = null;
  if (/^\/api\/(quiz-sessions|quizzes\/[^/]+\/attempts)/i.test(req.path)) key = 'studentSummary'; // a student's quiz
  else if (!/^\/api\/(admin|curriculum|quizzes|resources|auth\/register)/i.test(req.path)) return next();
  forget(key);
  res.on('finish', () => forget(key));
  return next();
});
// Pasted AI answers can be longer than the usual 100 KB request limit.
app.use('/api/admin/ai-questions', express.json({ limit: '1mb' }));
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
app.use('/api/admin/ai-questions', requireAuth, aiQuestionRoutes);
app.use('/api/admin/analytics', requireAuth, analyticsRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`EduPath LK API running on http://localhost:${PORT}`));

const express = require('express');
const { db } = require('../db/firestore');
const { requireAdmin } = require('../middleware/auth');
const { parseRange, buildAnalytics } = require('../services/analytics');

const router = express.Router();
router.use(requireAdmin);

const read = async (query) => (await query.get()).docs.map((d) => ({ id: d.id, ...d.data() }));

// GET /api/admin/analytics?from=2026-11-04&to=2026-12-03&interval=auto&tz=330
// Counts and averages only: no names, emails or other personal details are sent.
router.get('/', async (req, res, next) => {
  try {
    const range = parseRange(req.query);
    const attempts = db.collection('quizAttempts');
    const [students, recentAttempts, quizzes, drafts, subjects, topics, subtopics] = await Promise.all([
      read(db.collection('users').where('role', '==', 'student')),
      // The chosen days plus the same number of days before them, for comparison.
      read(attempts
        .where('attemptedAt', '>=', new Date(range.previousStart).toISOString())
        .where('attemptedAt', '<', new Date(range.end).toISOString())),
      read(db.collection('quizzes')),
      read(db.collection('questionDrafts')),
      read(db.collection('subjects')),
      read(db.collection('topics')),
      read(db.collection('subtopics')),
    ]);

    const report = buildAnalytics({ range, students, attempts: recentAttempts, quizzes, drafts, subjects, topics, subtopics });

    // With nothing to show, tell the admin when the last quiz was taken.
    if (!report.summary.current.quizzes) {
      const [latest] = await read(attempts.orderBy('attemptedAt', 'desc').limit(1));
      report.lastQuizAt = latest?.attemptedAt || null;
    }

    res.json(report);
  } catch (err) { next(err); }
});

module.exports = router;

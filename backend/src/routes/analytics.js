const express = require('express');
const { db } = require('../db/firestore');
const { cached, readAll } = require('../services/catalog');
const { requireAdmin } = require('../middleware/auth');
const { parseRange, buildAnalytics } = require('../services/analytics');

const router = express.Router();
router.use(requireAdmin);

const list = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const read = async (query) => list(await query.get());
const kept = async (name) => list(await readAll(name));

// GET /api/admin/analytics?from=2026-11-04&to=2026-12-03&interval=auto&tz=330
// Counts and averages only: no names, emails or other personal details are sent.
router.get('/', async (req, res, next) => {
  try {
    const range = parseRange(req.query);
    const attempts = db.collection('quizAttempts');
    const [students, recentAttempts, quizzes, drafts, subjects, topics, subtopics] = await Promise.all([
      cached('studentUsers', () => db.collection('users').where('role', '==', 'student').get()).then(list),
      // The chosen days plus the same number of days before them, for comparison.
      read(attempts
        .where('attemptedAt', '>=', new Date(range.previousStart).toISOString())
        .where('attemptedAt', '<', new Date(range.end).toISOString())),
      kept('quizzes'),
      kept('questionDrafts'),
      kept('subjects'),
      kept('topics'),
      kept('subtopics'),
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

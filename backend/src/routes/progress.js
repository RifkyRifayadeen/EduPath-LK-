const express = require('express');
const { db } = require('../db/firestore');
const { readAll } = require('../services/catalog');

const router = express.Router();

// GET /api/progress -> weekly accuracy per subject + overall stats for the current user
router.get('/', async (req, res, next) => {
  try {
    const [progressSnap, attemptsSnap, weaknessSnap] = await Promise.all([
      db.collection('progress').where('userId', '==', req.user.id).get(),
      db.collection('quizAttempts').where('userId', '==', req.user.id).get(),
      db.collection('weaknesses').where('userId', '==', req.user.id).get(),
    ]);

    const attempts = attemptsSnap.docs.map((d) => d.data());
    const quizzesTaken = attempts.length;
    const avgAccuracy = quizzesTaken
      ? Math.round(attempts.reduce((sum, a) => sum + a.accuracy, 0) / quizzesTaken)
      : 0;
    const studyHours = attempts.length * 0.5; // rough estimate until real session tracking exists

    res.json({
      bySubject: progressSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      quizzesTaken,
      avgAccuracy,
      studyHours,
      weakSubtopics: weaknessSnap.size,
    });
  } catch (err) { next(err); }
});

const SUBJECT_COLORS = ['#14b8a6', '#7c3aed', '#f59e0b', '#ef4444', '#ec4899', '#3b82f6'];

function isoWeek(dateStr) {
  const d = new Date(dateStr);
  const target = new Date(d.valueOf());
  const dayNr = (d.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNr + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const weekNum = 1 + Math.round(((target - firstThursday) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

// GET /api/progress/history -> per-subject accuracy trend over weeks, from real quiz attempts
router.get('/history', async (req, res, next) => {
  try {
    const [attemptsSnap, quizzesSnap, subjectsSnap] = await Promise.all([
      db.collection('quizAttempts').where('userId', '==', req.user.id).get(),
      readAll('quizzes'),
      readAll('subjects'),
    ]);

    const quizToSubject = {};
    quizzesSnap.docs.forEach((d) => { quizToSubject[d.id] = d.data().subjectId; });
    const subjectNames = {};
    subjectsSnap.docs.forEach((d) => { subjectNames[d.id] = d.data().name; });

    // { subjectId: { week: [accuracies] } }
    const grouped = {};
    attemptsSnap.docs.forEach((d) => {
      const a = d.data();
      const subjectId = a.subjectId || quizToSubject[a.quizId]; // adaptive quizzes store subjectId
      if (!subjectId) return;
      const week = isoWeek(a.attemptedAt);
      grouped[subjectId] = grouped[subjectId] || {};
      grouped[subjectId][week] = grouped[subjectId][week] || [];
      grouped[subjectId][week].push(a.accuracy);
    });

    const allWeeks = [...new Set(attemptsSnap.docs.map((d) => isoWeek(d.data().attemptedAt)))].sort();

    const subjects = Object.entries(grouped).map(([subjectId, weekMap], i) => ({
      subject: subjectNames[subjectId] || 'Unknown',
      color: SUBJECT_COLORS[i % SUBJECT_COLORS.length],
      data: allWeeks.map((w) => {
        const vals = weekMap[w];
        return vals ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : null;
      }),
    }));

    res.json({ weeks: allWeeks, subjects });
  } catch (err) { next(err); }
});

module.exports = router;

const express = require('express');
const { db } = require('../db/firestore');
const { requireAdmin } = require('../middleware/auth');
const { notifyAiEngine } = require('../services/aiClient');

const router = express.Router();
const quizzes = db.collection('quizzes');
const quizAttempts = db.collection('quizAttempts');

router.get('/', async (req, res, next) => {
  try {
    const { subtopicId } = req.query;
    let query = quizzes;
    if (subtopicId) query = query.where('subtopicId', '==', subtopicId);
    const snap = await query.get();
    res.json(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  } catch (err) { next(err); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { subjectId, topicId, subtopicId, questions } = req.body;
    if (!subjectId || !topicId || !subtopicId) {
      return res.status(400).json({ error: 'subjectId, topicId, and subtopicId are required' });
    }
    const ref = await quizzes.add({
      subjectId, topicId, subtopicId, questions: Array.isArray(questions) ? questions : [],
      createdBy: req.user.id, createdAt: new Date().toISOString(),
    });
    res.status(201).json({ id: ref.id, subjectId, topicId, subtopicId, questions });
  } catch (err) { next(err); }
});

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions)) return res.status(400).json({ error: 'questions[] is required' });
    await quizzes.doc(req.params.id).update({ questions });
    res.json({ id: req.params.id, questions });
  } catch (err) { next(err); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    await quizzes.doc(req.params.id).delete();
    res.json({ id: req.params.id, deleted: true });
  } catch (err) { next(err); }
});

// POST /api/quizzes/:id/attempts -> student submits answers, gets scored,
// then hands off to the AI engine to recompute weaknesses/priority.
router.post('/:id/attempts', async (req, res, next) => {
  try {
    const quizDoc = await quizzes.doc(req.params.id).get();
    if (!quizDoc.exists) return res.status(404).json({ error: 'Quiz not found' });
    const quiz = quizDoc.data();

    const { answers } = req.body; // array of selected option indices, same order as questions
    if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
      return res.status(400).json({ error: `answers[] of length ${quiz.questions.length} is required` });
    }

    const correctCount = quiz.questions.reduce((sum, q, i) => sum + (answers[i] === q.correctAnswer ? 1 : 0), 0);
    const accuracy = Math.round((correctCount / quiz.questions.length) * 100);

    const attemptRef = await quizAttempts.add({
      userId: req.user.id, quizId: quizDoc.id, subtopicId: quiz.subtopicId,
      score: correctCount, accuracy, answers, attemptedAt: new Date().toISOString(),
    });

    // Hand off to the Python AI service to recompute weakness + priority + learning path.
    // Falls back gracefully (attempt is still saved) if the AI service isn't running.
    const aiResult = await notifyAiEngine({
      userId: req.user.id,
      subjectId: quiz.subjectId,
      topicId: quiz.topicId,
      subtopicId: quiz.subtopicId,
      accuracy,
    });

    res.status(201).json({
      attemptId: attemptRef.id,
      score: correctCount,
      total: quiz.questions.length,
      accuracy,
      aiUpdated: aiResult.ok,
    });
  } catch (err) { next(err); }
});

module.exports = router;

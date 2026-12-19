// Adaptive quizzes with AI analysis.
// The server picks the questions and keeps the answers until the student submits,
// scores them itself, then sends the results to the Python AI engine.
const express = require('express');
const crypto = require('crypto');
const { db } = require('../db/firestore');
const { readAll } = require('../services/catalog');
const { selectQuestions, bankFromQuizzes, usableBank, HARD_SHARE } = require('../services/questionPool');
const { generatorsFor } = require('../services/questionGenerators');
const { translationsFor } = require('../services/i18n');
const { analyzeAttempt } = require('../services/aiClient');

const router = express.Router();
const sessions = db.collection('quizSessions');
const attempts = db.collection('quizAttempts');

const COUNTS = [5, 10, 15];
const SETTINGS = ['adaptive', ...Object.keys(HARD_SHARE)];

const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

async function userAttempts(userId) {
  const list = docs(await attempts.where('userId', '==', userId).get());
  return list.sort((a, b) => String(a.attemptedAt).localeCompare(String(b.attemptedAt)));
}

// questionId -> {correct, at} for every question this student has answered.
function answeredHistory(list) {
  const history = new Map();
  for (const attempt of list) {
    for (const r of attempt.results || []) {
      if (r.answered) history.set(r.questionId, { correct: r.correct, at: attempt.attemptedAt });
    }
  }
  return history;
}

// "AI suggested": use the advice from the latest analysis on these sub-topics.
function suggestedLevel(list, subtopicIds) {
  const latest = [...list].reverse().find(
    (a) => a.analysis && (a.subtopicIds || []).some((id) => subtopicIds.includes(id)),
  );
  return latest?.analysis?.nextDifficulty?.level || 'mixed';
}

// Quizzes started before translations existed are translated when they are read.
const translationsOf = (q) => q.translations || translationsFor(q) || {};

const pickFields = (translations, fields) => Object.fromEntries(
  Object.entries(translations).map(([lang, t]) => [lang, Object.fromEntries(fields.map((f) => [f, t[f] ?? null]))]),
);

// What the browser may see before submitting: no answers, hints or explanations.
const publicQuestion = (q, subtopicNames) => ({
  id: q.id,
  subtopicId: q.subtopicId,
  subtopicName: subtopicNames[q.subtopicId] || '',
  question: q.question,
  options: q.options,
  translations: pickFields(translationsOf(q), ['question', 'options']),
  difficulty: q.difficulty,
  skill: q.skill,
  isRepeat: Boolean(q.isRepeat),
});

// GET /api/quiz-sessions/availability -> which sub-topics have questions
router.get('/availability', async (req, res, next) => {
  try {
    const [subtopicSnap, quizSnap] = await Promise.all([readAll('subtopics'), readAll('quizzes')]);
    const bank = bankFromQuizzes(docs(quizSnap));
    const result = {};
    for (const s of docs(subtopicSnap)) {
      result[s.id] = { bank: usableBank(bank, s).length, unlimited: generatorsFor(s.name).length > 0 };
    }
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/quiz-sessions/history -> past quiz analyses of this student
router.get('/history', async (req, res, next) => {
  try {
    const list = (await userAttempts(req.user.id)).filter((a) => a.sessionId).reverse();
    res.json(list.map((a) => ({
      sessionId: a.sessionId,
      attemptedAt: a.attemptedAt,
      subjectName: a.subjectName,
      topicName: a.topicName,
      subtopicNames: Object.values(a.subtopicNames || {}),
      score: a.score,
      total: a.total,
      overall: a.analysis?.metrics?.overall ?? null,
      pending: !a.analysis,
    })));
  } catch (err) { next(err); }
});

// POST /api/quiz-sessions {subjectId, topicId, subtopicId?, count, difficulty}
router.post('/', async (req, res, next) => {
  try {
    const { subjectId, topicId, subtopicId, count = 10, difficulty = 'adaptive' } = req.body;
    if (!subjectId || !topicId) return res.status(400).json({ error: 'subjectId and topicId are required' });
    if (!COUNTS.includes(count)) return res.status(400).json({ error: `count must be one of ${COUNTS.join(', ')}` });
    if (!SETTINGS.includes(difficulty)) return res.status(400).json({ error: `difficulty must be one of ${SETTINGS.join(', ')}` });

    const [subjectDoc, topicDoc, subtopicSnap] = await Promise.all([
      db.collection('subjects').doc(subjectId).get(),
      db.collection('topics').doc(topicId).get(),
      db.collection('subtopics').where('topicId', '==', topicId).get(),
    ]);
    if (!subjectDoc.exists || !topicDoc.exists || topicDoc.data().subjectId !== subjectId) {
      return res.status(404).json({ error: 'Subject or topic not found' });
    }
    let chosen = docs(subtopicSnap);
    if (subtopicId) chosen = chosen.filter((s) => s.id === subtopicId);
    if (!chosen.length) return res.status(404).json({ error: 'Sub-topic not found in this topic' });

    const quizSnaps = await Promise.all(chosen.map((s) => db.collection('quizzes').where('subtopicId', '==', s.id).get()));
    const subtopicNames = Object.fromEntries(chosen.map((s) => [s.id, s.name]));
    const bank = bankFromQuizzes(quizSnaps.flatMap(docs), subtopicNames);

    const past = await userAttempts(req.user.id);
    const subtopicIds = chosen.map((s) => s.id);
    const difficultyUsed = difficulty === 'adaptive' ? suggestedLevel(past, subtopicIds) : difficulty;

    const questions = selectQuestions({
      subtopics: chosen.map((s) => ({ id: s.id, name: s.name })),
      bank,
      history: answeredHistory(past),
      count,
      difficulty: difficultyUsed,
    });
    if (!questions.length) return res.status(400).json({ error: 'No questions are available for this selection yet.', code: 'noQuestions' });

    const used = [...new Set(questions.map((q) => q.subtopicId))];
    const session = {
      userId: req.user.id,
      subjectId,
      topicId,
      subtopicId: subtopicId || null,
      subtopicIds: used,
      subjectName: subjectDoc.data().name,
      topicName: topicDoc.data().name,
      subtopicNames: Object.fromEntries(used.map((id) => [id, subtopicNames[id]])),
      difficultySetting: difficulty,
      difficultyUsed,
      questions,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    const id = crypto.randomUUID();
    await sessions.doc(id).set(session);

    res.status(201).json({
      sessionId: id,
      difficultyUsed,
      repeats: questions.filter((q) => q.isRepeat).length,
      requested: count,
      questions: questions.map((q) => publicQuestion(q, session.subtopicNames)),
    });
  } catch (err) { next(err); }
});

async function ownSession(req) {
  const doc = await sessions.doc(req.params.id).get();
  if (!doc.exists || doc.data().userId !== req.user.id) return null;
  return { id: doc.id, ...doc.data() };
}

function resultPayload(session, attempt) {
  const byId = new Map(attempt.results.map((r) => [r.questionId, r]));
  return {
    sessionId: session.id,
    attemptedAt: attempt.attemptedAt,
    subjectId: session.subjectId,
    topicId: session.topicId,
    subtopicId: session.subtopicId,
    subjectName: session.subjectName,
    topicName: session.topicName,
    subtopicNames: Object.values(session.subtopicNames),
    difficultyUsed: session.difficultyUsed,
    questionCount: session.questions.length,
    analysis: attempt.analysis,
    review: session.questions.map((q) => {
      const r = byId.get(q.id);
      return {
        id: q.id,
        question: q.question,
        options: q.options,
        translations: pickFields(translationsOf(q), ['question', 'options', 'explanation', 'concept']),
        correctAnswer: q.correctAnswer,
        selected: r.selected,
        correct: r.correct,
        difficulty: q.difficulty,
        concept: q.concept,
        explanation: q.explanation,
        subtopicName: session.subtopicNames[q.subtopicId] || '',
      };
    }),
  };
}

// Sends the scored answers (plus earlier results) to the AI engine and stores the analysis.
async function runAnalysis(session, attempt) {
  // Only quizzes taken before this one count as history (this matters when an analysis is retried later).
  const past = (await userAttempts(session.userId))
    .filter((a) => a.results && String(a.attemptedAt) < String(attempt.attemptedAt));
  const history = past
    .map((a) => ({
      attemptedAt: a.attemptedAt,
      results: a.results
        .filter((r) => session.subtopicIds.includes(r.subtopicId))
        .map((r) => ({ subtopicId: r.subtopicId, difficulty: r.difficulty, correct: r.correct })),
    }))
    .filter((a) => a.results.length);

  const ai = await analyzeAttempt({
    userId: session.userId,
    subjectId: session.subjectId,
    topicId: session.topicId,
    attemptedAt: attempt.attemptedAt,
    results: attempt.results.map((r) => ({ ...r, subtopicName: session.subtopicNames[r.subtopicId] || '' })),
    history,
  });
  if (!ai.ok) return null;

  const { analysis } = ai.data; // study resources are recommended separately (routes/study.js)
  await attempts.doc(session.id).update({ analysis, analyzedAt: new Date().toISOString() });
  await sessions.doc(session.id).update({ status: 'analyzed' });
  return { ...attempt, analysis };
}

const pendingReply = (res, sessionId) => res.status(202).json({
  sessionId,
  pending: true,
  message: 'Your answers are saved, but the AI engine did not respond.',
});

// POST /api/quiz-sessions/:id/submit {answers: {questionId: optionIndex | null}}
router.post('/:id/submit', async (req, res, next) => {
  try {
    const session = await ownSession(req);
    if (!session) return res.status(404).json({ error: 'Quiz not found' });
    if (session.status !== 'active') return res.status(409).json({ error: 'This quiz has already been submitted.' });

    const answers = req.body.answers || {};
    const results = [];
    for (const q of session.questions) {
      const choice = answers[q.id];
      const answered = choice !== null && choice !== undefined;
      if (answered && !(Number.isInteger(choice) && choice >= 0 && choice < q.options.length)) {
        return res.status(400).json({ error: 'Invalid answer' });
      }
      results.push({
        questionId: q.id,
        subtopicId: q.subtopicId,
        difficulty: q.difficulty,
        skill: q.skill,
        concept: q.concept,
        selected: answered ? choice : null,
        answered,
        correct: answered && choice === q.correctAnswer,
      });
    }

    const score = results.filter((r) => r.correct).length;
    const attempt = {
      userId: session.userId,
      sessionId: session.id,
      quizId: null,
      subjectId: session.subjectId,
      topicId: session.topicId,
      subtopicId: session.subtopicIds.length === 1 ? session.subtopicIds[0] : null,
      subtopicIds: session.subtopicIds,
      subjectName: session.subjectName,
      topicName: session.topicName,
      subtopicNames: session.subtopicNames,
      score,
      total: results.length,
      accuracy: Math.round((score / results.length) * 100),
      results,
      analysis: null,
      attemptedAt: new Date().toISOString(),
    };
    const batch = db.batch();
    batch.set(attempts.doc(session.id), attempt);
    batch.update(sessions.doc(session.id), { status: 'submitted', submittedAt: attempt.attemptedAt });
    await batch.commit();

    const analysed = await runAnalysis(session, { id: session.id, ...attempt });
    if (!analysed) return pendingReply(res, session.id);
    res.json(resultPayload(session, analysed));
  } catch (err) { next(err); }
});

async function submittedAttempt(session) {
  const doc = await attempts.doc(session.id).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

// POST /api/quiz-sessions/:id/analyze -> retry when the AI engine was unavailable
router.post('/:id/analyze', async (req, res, next) => {
  try {
    const session = await ownSession(req);
    const attempt = session && (await submittedAttempt(session));
    if (!attempt) return res.status(404).json({ error: 'Submitted quiz not found' });
    const analysed = attempt.analysis ? attempt : await runAnalysis(session, attempt);
    if (!analysed) return pendingReply(res, session.id);
    res.json(resultPayload(session, analysed));
  } catch (err) { next(err); }
});

// GET /api/quiz-sessions/:id -> a past result
router.get('/:id', async (req, res, next) => {
  try {
    const session = await ownSession(req);
    const attempt = session && (await submittedAttempt(session));
    if (!attempt) return res.status(404).json({ error: 'Submitted quiz not found' });
    if (!attempt.analysis) return res.json({ sessionId: session.id, pending: true });
    res.json(resultPayload(session, attempt));
  } catch (err) { next(err); }
});

module.exports = router;

// AI recommended study resources and the student's learning progress.
const express = require('express');
const crypto = require('crypto');
const { db } = require('../db/firestore');
const { readAll } = require('../services/catalog');
const { resourcesFor } = require('../db/resource_catalog');
const { recommend, PRACTICE_ID } = require('../services/recommender');
const { verifyLink, youtubeId } = require('../services/linkCheck');
const { bankFromQuizzes, usableBank } = require('../services/questionPool');
const { generatorsFor } = require('../services/questionGenerators');

const router = express.Router();
const progressStore = db.collection('studyProgress');
const ACTIONS = ['start', 'complete', 'undo'];

const docs = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

// Resources an admin added and approved in Manage Resources (ones with something to open).
async function adminResources(subtopicId) {
  const snap = await db.collection('resources')
    .where('subtopicId', '==', subtopicId).where('status', '==', 'approved').get();
  return docs(snap).filter((r) => r.url || r.content).map((r) => {
    const video = r.url && youtubeId(r.url);
    const words = String(r.content || '').split(/\s+/).length;
    return {
      id: `db-${r.id}`,
      type: video ? 'video' : !r.url ? 'notes' : r.type === 'pastPaper' ? 'pdf' : 'article',
      title: r.title,
      provider: 'Approved by your teacher/admin',
      url: r.url || null,
      content: r.url ? null : String(r.content).slice(0, 6000),
      thumbnail: video ? `https://i.ytimg.com/vi/${video}/mqdefault.jpg` : null,
      description: r.url ? 'Added and approved in EduPath LK.' : 'Study notes approved in EduPath LK.',
      level: '*',
      minutes: r.url ? 10 : Math.max(3, Math.round(words / 130)),
      concepts: [],
    };
  });
}

// GET /api/study/recommendations/:sessionId
router.get('/recommendations/:sessionId', async (req, res, next) => {
  try {
    const attemptsSnap = await db.collection('quizAttempts').where('userId', '==', req.user.id).get();
    const attempts = docs(attemptsSnap);
    const current = attempts.find((a) => a.id === req.params.sessionId && a.results);
    if (!current) return res.status(404).json({ error: 'Quiz result not found' });

    const [quizSnap, progressSnap, ...subtopicDocs] = await Promise.all([
      readAll('quizzes'),
      progressStore.where('userId', '==', req.user.id).get(),
      ...current.subtopicIds.map((id) => db.collection('subtopics').doc(id).get()),
    ]);
    const bank = bankFromQuizzes(docs(quizSnap));

    const subtopics = await Promise.all(subtopicDocs.map(async (doc, i) => {
      const id = current.subtopicIds[i];
      const name = doc.data()?.name || current.subtopicNames?.[id] || 'Sub-topic';
      return {
        id, name,
        hasQuestions: generatorsFor(name).length > 0 || usableBank(bank, { id, name }).length > 0,
        extra: await adminResources(id),
      };
    }));

    const progress = new Map();
    for (const p of docs(progressSnap)) {
      if (!progress.has(p.subtopicId)) progress.set(p.subtopicId, new Map());
      progress.get(p.subtopicId).set(p.resourceId, p);
    }

    const topics = await recommend({ subtopics, attempts, sessionId: current.id, progress, verify: verifyLink });
    res.json({
      sessionId: current.id,
      subjectName: current.subjectName,
      topicName: current.topicName,
      linksCheckedAt: new Date().toISOString(),
      topics,
    });
  } catch (err) { next(err); }
});

// PUT /api/study/progress {subtopicId, resourceId, action: start | complete | undo}
router.put('/progress', async (req, res, next) => {
  try {
    const { subtopicId, resourceId, action } = req.body || {};
    if (typeof subtopicId !== 'string' || typeof resourceId !== 'string' || !ACTIONS.includes(action)
      || !/^[\w-]{1,100}$/.test(subtopicId) || !/^[\w-]{1,100}$/.test(resourceId)) {
      return res.status(400).json({ error: 'subtopicId, resourceId and a valid action are required' });
    }
    const subtopic = await db.collection('subtopics').doc(subtopicId).get();
    if (!subtopic.exists) return res.status(404).json({ error: 'Sub-topic not found' });
    const known = resourceId === PRACTICE_ID
      || resourcesFor(subtopic.data().name).some((r) => r.id === resourceId)
      || (await adminResources(subtopicId)).some((r) => r.id === resourceId);
    if (!known) return res.status(404).json({ error: 'Resource not found for this sub-topic' });

    const key = crypto.createHash('sha1').update(`${req.user.id}|${subtopicId}|${resourceId}`).digest('hex');
    const ref = progressStore.doc(key);
    const saved = (await ref.get()).data() || {};
    const now = new Date().toISOString();
    const record = {
      userId: req.user.id,
      subtopicId,
      resourceId,
      startedAt: saved.startedAt || now,
      completedAt: action === 'complete' ? saved.completedAt || now : action === 'undo' ? null : saved.completedAt || null,
    };
    // Starting practice again begins a new round, so a later quiz can complete it.
    if (resourceId === PRACTICE_ID && action !== 'complete') record.startedAt = now;
    await ref.set(record);
    res.json({ startedAt: record.startedAt, completedAt: record.completedAt });
  } catch (err) { next(err); }
});

module.exports = router;

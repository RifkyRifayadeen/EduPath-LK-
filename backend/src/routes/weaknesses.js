const express = require('express');
const { db } = require('../db/firestore');
const { byId } = require('../services/catalog');

const router = express.Router();
const weaknesses = db.collection('weaknesses');

// GET /api/weaknesses -> current user's weak areas, ranked by priority
router.get('/', async (req, res, next) => {
  try {
    const snap = await weaknesses.where('userId', '==', req.user.id).orderBy('priorityScore', 'desc').get();
    const [subjectList, topicList, subtopicList] = await Promise.all([byId('subjects'), byId('topics'), byId('subtopics')]);
    const rows = snap.docs.map((d) => {
      const w = d.data();
      return {
        id: d.id, ...w,
        subjectName: subjectList.get(w.subjectId)?.name,
        topicName: topicList.get(w.topicId)?.name,
        subtopicName: subtopicList.get(w.subtopicId)?.name,
      };
    });
    res.json(rows);
  } catch (err) { next(err); }
});

// PUT /api/weaknesses -> called BY the Python AI service to upsert its results.
// (Internal endpoint — in production this would be locked to a service-to-service key.)
router.put('/', async (req, res, next) => {
  try {
    const { userId, subjectId, topicId, subtopicId, accuracy, severity, priorityScore, recommendedHours } = req.body;
    if (!userId || !subtopicId || accuracy == null || !severity) {
      return res.status(400).json({ error: 'userId, subtopicId, accuracy, and severity are required' });
    }

    const existingSnap = await weaknesses
      .where('userId', '==', userId).where('subtopicId', '==', subtopicId).limit(1).get();

    const payload = {
      userId, subjectId, topicId, subtopicId, accuracy, severity,
      priorityScore: priorityScore ?? 0, recommendedHours: recommendedHours ?? 1,
      lastUpdated: new Date().toISOString(),
    };

    if (!existingSnap.empty) {
      const docId = existingSnap.docs[0].id;
      await weaknesses.doc(docId).update(payload);
      return res.json({ id: docId, updated: true });
    }

    const ref = await weaknesses.add(payload);
    res.status(201).json({ id: ref.id, created: true });
  } catch (err) { next(err); }
});

module.exports = router;

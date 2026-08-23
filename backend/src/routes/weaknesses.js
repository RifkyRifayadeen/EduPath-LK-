const express = require('express');
const { db } = require('../db/firestore');

const router = express.Router();
const weaknesses = db.collection('weaknesses');
const subjects = db.collection('subjects');
const topics = db.collection('topics');
const subtopics = db.collection('subtopics');

// GET /api/weaknesses -> current user's weak areas, ranked by priority
router.get('/', async (req, res, next) => {
  try {
    const snap = await weaknesses.where('userId', '==', req.user.id).orderBy('priorityScore', 'desc').get();
    const rows = await Promise.all(snap.docs.map(async (d) => {
      const w = d.data();
      const [subjectDoc, topicDoc, subtopicDoc] = await Promise.all([
        subjects.doc(w.subjectId).get(), topics.doc(w.topicId).get(), subtopics.doc(w.subtopicId).get(),
      ]);
      return {
        id: d.id, ...w,
        subjectName: subjectDoc.data()?.name, topicName: topicDoc.data()?.name, subtopicName: subtopicDoc.data()?.name,
      };
    }));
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

const express = require('express');
const { db } = require('../db/firestore');
const { byId } = require('../services/catalog');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const snap = await db.collection('learningPaths').where('userId', '==', req.user.id).limit(1).get();
    if (snap.empty) return res.json({ items: [] });
    const path = snap.docs[0].data();

    const [subjects, topics, subtopics] = await Promise.all([byId('subjects'), byId('topics'), byId('subtopics')]);
    const enriched = path.items.map((item) => {
      const subtopic = subtopics.get(item.subtopicId) || {};
      return {
        ...item,
        subtopicName: subtopic.name,
        topicName: topics.get(subtopic.topicId)?.name,
        subjectName: subjects.get(subtopic.subjectId)?.name,
      };
    });
    res.json({ generatedAt: path.generatedAt, items: enriched });
  } catch (err) { next(err); }
});

module.exports = router;

const express = require('express');
const { db } = require('../db/firestore');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const snap = await db.collection('learningPaths').where('userId', '==', req.user.id).limit(1).get();
    if (snap.empty) return res.json({ items: [] });
    const path = snap.docs[0].data();

    const subtopicIds = path.items.map((i) => i.subtopicId);
    const enriched = await Promise.all(
      path.items.map(async (item) => {
        const [subtopicDoc] = await Promise.all([db.collection('subtopics').doc(item.subtopicId).get()]);
        const subtopic = subtopicDoc.data() || {};
        const [topicDoc, subjectDoc] = await Promise.all([
          db.collection('topics').doc(subtopic.topicId).get(),
          db.collection('subjects').doc(subtopic.subjectId).get(),
        ]);
        return {
          ...item,
          subtopicName: subtopic.name,
          topicName: topicDoc.data()?.name,
          subjectName: subjectDoc.data()?.name,
        };
      })
    );
    res.json({ generatedAt: path.generatedAt, items: enriched });
  } catch (err) { next(err); }
});

module.exports = router;

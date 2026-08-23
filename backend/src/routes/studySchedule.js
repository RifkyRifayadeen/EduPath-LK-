const express = require('express');
const { db } = require('../db/firestore');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const snap = await db.collection('studySchedule').where('userId', '==', req.user.id).limit(1).get();
    if (snap.empty) return res.json({ days: [] });
    const schedule = snap.docs[0].data();

    const days = await Promise.all(
      schedule.days.map(async (d) => {
        if (!d.subtopicId) return { ...d, subtopicName: null };
        const subtopicDoc = await db.collection('subtopics').doc(d.subtopicId).get();
        return { ...d, subtopicName: subtopicDoc.data()?.name };
      })
    );
    res.json({ week: schedule.week, days });
  } catch (err) { next(err); }
});

module.exports = router;

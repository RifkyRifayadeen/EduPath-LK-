const express = require('express');
const { db } = require('../db/firestore');
const { byId } = require('../services/catalog');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const snap = await db.collection('studySchedule').where('userId', '==', req.user.id).limit(1).get();
    if (snap.empty) return res.json({ days: [] });
    const schedule = snap.docs[0].data();

    const subtopics = await byId('subtopics');
    const days = schedule.days.map((d) => (
      d.subtopicId ? { ...d, subtopicName: subtopics.get(d.subtopicId)?.name } : { ...d, subtopicName: null }
    ));
    res.json({ week: schedule.week, days });
  } catch (err) { next(err); }
});

module.exports = router;

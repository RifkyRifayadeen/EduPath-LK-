const express = require('express');
const { db } = require('../db/firestore');
const { readWhere, byId } = require('../services/catalog');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const resources = db.collection('resources');

router.get('/', async (req, res, next) => {
  try {
    const { subtopicId, status } = req.query;
    const [snap, subjects, subtopics] = await Promise.all([
      readWhere('resources', { subtopicId, status }), byId('subjects'), byId('subtopics'),
    ]);

    const enriched = snap.docs.map((d) => {
      const r = d.data();
      return {
        id: d.id, ...r,
        subjectName: subjects.get(r.subjectId)?.name,
        subtopicName: subtopics.get(r.subtopicId)?.name,
      };
    });
    res.json(enriched);
  } catch (err) { next(err); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const { subjectId, topicId, subtopicId, title, type, language, url, source } = req.body;
    if (!subjectId || !title || !type) {
      return res.status(400).json({ error: 'subjectId, title, and type are required' });
    }
    const status = source === 'ai_generated' || source === 'api' ? 'pending' : 'approved';
    const ref = await resources.add({
      subjectId, topicId: topicId || null, subtopicId: subtopicId || null,
      title, type, language: language || 'en', url: url || null,
      source: source || 'manual', status, addedBy: req.user.id, createdAt: new Date().toISOString(),
    });
    res.status(201).json({ id: ref.id, status });
  } catch (err) { next(err); }
});

router.patch('/:id/approve', requireAdmin, async (req, res, next) => {
  try {
    const doc = resources.doc(req.params.id);
    const snap = await doc.get();
    if (!snap.exists) return res.status(404).json({ error: 'Resource not found' });
    await doc.update({ status: 'approved' });
    res.json({ id: req.params.id, status: 'approved' });
  } catch (err) { next(err); }
});

router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status || !['approved', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'status must be "approved" or "pending"' });
    }
    await resources.doc(req.params.id).update({ status });
    res.json({ id: req.params.id, status });
  } catch (err) { next(err); }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    await resources.doc(req.params.id).delete();
    res.json({ id: req.params.id, deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;

const express = require('express');
const { db } = require('../db/firestore');
const { readAll } = require('../services/catalog');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();
const subjects = db.collection('subjects');
const topics = db.collection('topics');
const subtopics = db.collection('subtopics');

// GET /api/curriculum -> full Subject -> Topic -> Subtopic tree
router.get('/', async (req, res, next) => {
  try {
    const [subjectSnap, topicSnap, subtopicSnap] = await Promise.all([
      readAll('subjects'), readAll('topics'), readAll('subtopics'),
    ]);

    const topicDocs = topicSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const subtopicDocs = subtopicSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const tree = subjectSnap.docs.map((sDoc) => {
      const subject = sDoc.data();
      return {
        id: sDoc.id,
        name: subject.name,
        icon: subject.icon,
        grade: subject.grade || null,
        topics: topicDocs
          .filter((t) => t.subjectId === sDoc.id)
          .map((topic) => ({
            id: topic.id,
            name: topic.name,
            subtopics: subtopicDocs
              .filter((st) => st.topicId === topic.id)
              .map((st) => ({ id: st.id, name: st.name, examWeight: st.examWeight })),
          })),
      };
    });

    res.json(tree);
  } catch (err) { next(err); }
});

// O/L students are in Grade 10 or 11. A subject may be left without a grade.
const validGrade = (grade) => grade === null || ['Grade 10', 'Grade 11'].includes(grade);
const GRADE_ERROR = 'grade must be "Grade 10", "Grade 11" or empty';

router.post('/subjects', requireAdmin, async (req, res, next) => {
  try {
    const { name, icon, grade = null } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    if (!validGrade(grade)) return res.status(400).json({ error: GRADE_ERROR });
    const ref = await subjects.add({ name, icon: icon || 'book', grade });
    res.status(201).json({ id: ref.id, name, icon, grade });
  } catch (err) { next(err); }
});

// Rename a subject, set its grade, or both.
router.patch('/subjects/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name, grade } = req.body;
    if (name === undefined && grade === undefined) return res.status(400).json({ error: 'name or grade is required' });
    if (name !== undefined && !name) return res.status(400).json({ error: 'name is required' });
    if (grade !== undefined && !validGrade(grade)) return res.status(400).json({ error: GRADE_ERROR });
    const changes = {};
    if (name !== undefined) changes.name = name;
    if (grade !== undefined) changes.grade = grade;
    await subjects.doc(req.params.id).update(changes);
    res.json({ id: req.params.id, ...changes });
  } catch (err) { next(err); }
});

router.delete('/subjects/:id', requireAdmin, async (req, res, next) => {
  try {
    const subjectId = req.params.id;
    const topicSnap = await topics.where('subjectId', '==', subjectId).get();
    const subtopicSnap = await subtopics.where('subjectId', '==', subjectId).get();
    const batch = db.batch();
    topicSnap.docs.forEach((d) => batch.delete(d.ref));
    subtopicSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(subjects.doc(subjectId));
    await batch.commit();
    res.json({ id: subjectId, deleted: true });
  } catch (err) { next(err); }
});

router.post('/topics', requireAdmin, async (req, res, next) => {
  try {
    const { subjectId, name } = req.body;
    if (!subjectId || !name) return res.status(400).json({ error: 'subjectId and name are required' });
    const ref = await topics.add({ subjectId, name });
    res.status(201).json({ id: ref.id, subjectId, name });
  } catch (err) { next(err); }
});

router.patch('/topics/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    await topics.doc(req.params.id).update({ name });
    res.json({ id: req.params.id, name });
  } catch (err) { next(err); }
});

router.delete('/topics/:id', requireAdmin, async (req, res, next) => {
  try {
    const topicId = req.params.id;
    const subtopicSnap = await subtopics.where('topicId', '==', topicId).get();
    const batch = db.batch();
    subtopicSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(topics.doc(topicId));
    await batch.commit();
    res.json({ id: topicId, deleted: true });
  } catch (err) { next(err); }
});

router.post('/subtopics', requireAdmin, async (req, res, next) => {
  try {
    const { topicId, subjectId, name, examWeight } = req.body;
    if (!topicId || !subjectId || !name) {
      return res.status(400).json({ error: 'topicId, subjectId, and name are required' });
    }
    const ref = await subtopics.add({ topicId, subjectId, name, examWeight: examWeight ?? 1.0 });
    res.status(201).json({ id: ref.id, topicId, subjectId, name, examWeight: examWeight ?? 1.0 });
  } catch (err) { next(err); }
});

router.patch('/subtopics/:id', requireAdmin, async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    await subtopics.doc(req.params.id).update({ name });
    res.json({ id: req.params.id, name });
  } catch (err) { next(err); }
});

router.delete('/subtopics/:id', requireAdmin, async (req, res, next) => {
  try {
    await subtopics.doc(req.params.id).delete();
    res.json({ id: req.params.id, deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;

const express = require('express');
const { db } = require('../db/firestore');
const { cached, byId } = require('../services/catalog');
const { requireAdmin } = require('../middleware/auth');
const { searchEducationalVideos } = require('../services/youtube');
const { createAccount, setBlocked, removeAccount } = require('../services/accounts');

const router = express.Router();
router.use(requireAdmin);

// GET /api/admin/students -> every student, with weakness/progress summary for class-wide monitoring
router.get('/students', async (req, res, next) => {
  try {
    // Reads every student's quizzes and weak areas, so the answer is kept for 5 minutes.
    const students = await cached('studentSummary', async () => {
    const usersSnap = await db.collection('users').where('role', '==', 'student').get();
    const subjectList = await byId('subjects');
    return Promise.all(
      usersSnap.docs.map(async (d) => {
        const [weakSnap, attemptsSnap] = await Promise.all([
          db.collection('weaknesses').where('userId', '==', d.id).get(),
          db.collection('quizAttempts').where('userId', '==', d.id).get(),
        ]);

        const weakSubjectIds = [...new Set(weakSnap.docs.map((w) => w.data().subjectId))];
        const weakSubjectNames = weakSubjectIds.map((sid) => subjectList.get(sid)?.name);

        const accuracies = attemptsSnap.docs.map((a) => a.data().accuracy);
        const avgProgress = accuracies.length
          ? Math.round(accuracies.reduce((s, v) => s + v, 0) / accuracies.length)
          : 0;

        const { passwordHash, ...safe } = d.data();
        return {
          id: d.id, ...safe,
          weakSubtopics: weakSnap.size,
          weakSubjects: weakSubjectNames.filter(Boolean),
          avgProgress,
          status: safe.status || 'active',
        };
      })
    );
    }, 5 * 60 * 1000);
    res.json(students);
  } catch (err) { next(err); }
});

// PATCH /api/admin/students/:id -> suspend/reactivate a student account
router.patch('/students/:id', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!status || !['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'status must be "active" or "suspended"' });
    }
    const target = await db.collection('users').doc(req.params.id).get();
    if (target.data()?.role !== 'student') return res.status(404).json({ error: 'Student not found' });
    await setBlocked(req.params.id, status === 'suspended');
    res.json({ id: req.params.id, status });
  } catch (err) { next(err); }
});

// GET /api/admin/admins -> list admins + their permissions
router.get('/admins', async (req, res, next) => {
  try {
    const usersSnap = await db.collection('users').where('role', '==', 'admin').get();
    const admins = await Promise.all(
      usersSnap.docs.map(async (d) => {
        const permDoc = await db.collection('adminPermissions').doc(d.id).get();
        const { passwordHash, ...safe } = d.data();
        return { id: d.id, ...safe, ...(permDoc.data() || { permissions: [], status: 'active' }) };
      })
    );
    res.json(admins);
  } catch (err) { next(err); }
});

// POST /api/admin/admins -> create a new admin account (Admin Management feature)
router.post('/admins', async (req, res, next) => {
  try {
    const { fullName, email, password, permissions } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'fullName, email, and password are required' });
    }
    const { id: userId, email: address } = await createAccount(email, password, {
      fullName, role: 'admin', language: 'en', grade: null, school: null,
    });
    await db.collection('adminPermissions').doc(userId).set({
      permissions: permissions || [], addedBy: req.user.id, status: 'active',
    });
    res.status(201).json({ id: userId, fullName, email: address, permissions: permissions || [], status: 'active' });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// PATCH /api/admin/admins/:id -> update permissions or active/inactive status
router.patch('/admins/:id', async (req, res, next) => {
  try {
    const { permissions, status } = req.body;
    const update = {};
    if (permissions) update.permissions = permissions;
    if (status) {
      if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot change your own status' });
      await setBlocked(req.params.id, status !== 'active');
      update.status = status;
    }
    await db.collection('adminPermissions').doc(req.params.id).set(update, { merge: true });
    res.json({ id: req.params.id, ...update });
  } catch (err) { next(err); }
});

// DELETE /api/admin/admins/:id -> remove an admin account
router.delete('/admins/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot remove your own account' });
    await removeAccount(req.params.id);
    await db.collection('adminPermissions').doc(req.params.id).delete();
    res.json({ id: req.params.id, deleted: true });
  } catch (err) { next(err); }
});

// POST /api/admin/resources/auto-search -> real YouTube search for a subtopic,
// saves top results as pending resources for the approval queue.
router.post('/resources/auto-search', async (req, res, next) => {
  try {
    const { subjectId, topicId, subtopicId } = req.body;
    if (!subjectId || !subtopicId) {
      return res.status(400).json({ error: 'subjectId and subtopicId are required' });
    }

    const [subjectDoc, subtopicDoc] = await Promise.all([
      db.collection('subjects').doc(subjectId).get(),
      db.collection('subtopics').doc(subtopicId).get(),
    ]);
    const subjectName = subjectDoc.data()?.name;
    const subtopicName = subtopicDoc.data()?.name;
    if (!subjectName || !subtopicName) return res.status(404).json({ error: 'Subject or sub-topic not found' });

    const query = `${subtopicName} ${subjectName} O/L Sri Lanka syllabus explained`;
    const videos = await searchEducationalVideos(query, 3);

    if (videos.length === 0) {
      return res.json({ query, added: [] });
    }

    const batch = db.batch();
    const added = [];
    for (const video of videos) {
      const ref = db.collection('resources').doc();
      const payload = {
        subjectId, topicId: topicId || null, subtopicId,
        title: video.title, type: 'video', language: 'en', url: video.url,
        source: 'api', status: 'pending', addedBy: req.user.id, createdAt: new Date().toISOString(),
        meta: { channelTitle: video.channelTitle, thumbnail: video.thumbnail },
      };
      batch.set(ref, payload);
      added.push({ id: ref.id, ...payload });
    }
    await batch.commit();

    res.json({ query, added });
  } catch (err) { next(err); }
});

module.exports = router;

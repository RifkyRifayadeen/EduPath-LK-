const express = require('express');
const { db } = require('../db/firestore');
const { requireAuth } = require('../middleware/auth');
const { createAccount } = require('../services/accounts');

const router = express.Router();
const users = db.collection('users');

// The profile fields the app receives after sign-up and log-in. Never includes private fields.
function publicUser(id, { fullName, email, role, language, grade, school }) {
  return { id, fullName, email, role, language: language || 'en', grade: grade || null, school: school || null };
}

// Sign-up. Login itself happens in the browser with Firebase Authentication.
router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, password, role, language, grade, school } = req.body;
    if (!fullName || !email || !password) {
      return res.status(400).json({ error: 'fullName, email, and password are required' });
    }
    if (role === 'admin') {
      return res.status(403).json({ error: 'Public admin registration is not allowed' });
    }

    const profile = {
      fullName, role: 'student', language: language || 'en', grade: grade || null, school: school || null,
    };
    const account = await createAccount(email, password, profile);
    res.status(201).json({ user: publicUser(account.id, { ...profile, email: account.email }) });
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    next(err);
  }
});

// The signed-in user's profile: the app asks for it right after a Firebase login.
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const doc = await users.doc(req.user.id).get();
    res.json(publicUser(doc.id, doc.data()));
  } catch (err) { next(err); }
});

router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const { fullName, grade, school, language } = req.body;
    const update = {};
    if (fullName !== undefined) update.fullName = fullName;
    if (grade !== undefined) update.grade = grade;
    if (school !== undefined) update.school = school;
    if (language !== undefined) update.language = language;
    await users.doc(req.user.id).update(update);
    res.json({ id: req.user.id, ...update });
  } catch (err) { next(err); }
});

module.exports = router;

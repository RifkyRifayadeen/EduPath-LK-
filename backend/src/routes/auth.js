const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { db } = require('../db/firestore');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();
const users = db.collection('users');

// The profile fields the app receives after sign-up and log-in. Never includes passwordHash.
function publicUser(id, { fullName, email, role, language, grade, school }) {
  return { id, fullName, email, role, language: language || 'en', grade: grade || null, school: school || null };
}

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, password, role, language, grade, school } = req.body;
    if (!fullName || !email || !password || !role) {
      return res.status(400).json({ error: 'fullName, email, password, and role are required' });
    }
    if (role === 'admin') {
      return res.status(403).json({ error: 'Public admin registration is not allowed' });
    }

    const existing = await users.where('email', '==', email).limit(1).get();
    if (!existing.empty) return res.status(409).json({ error: 'Email already registered' });

    const userId = crypto.randomUUID();
    const newUser = {
      fullName, email, passwordHash: bcrypt.hashSync(password, 10), role,
      language: language || 'en', grade: grade || null, school: school || null,
      createdAt: new Date().toISOString(),
    };
    await users.doc(userId).set(newUser);

    const token = jwt.sign({ id: userId, role, email }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: publicUser(userId, newUser) });
  } catch (err) { next(err); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const snap = await users.where('email', '==', email).limit(1).get();
    if (snap.empty) return res.status(401).json({ error: 'Invalid email or password' });

    const doc = snap.docs[0];
    const user = doc.data();
    if (!bcrypt.compareSync(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: doc.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: publicUser(doc.id, user) });
  } catch (err) { next(err); }
});

router.patch('/profile', require('../middleware/auth').requireAuth, async (req, res, next) => {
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

router.post('/change-password', require('../middleware/auth').requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required' });
    }
    const doc = await users.doc(req.user.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'User not found' });
    const user = doc.data();
    if (!bcrypt.compareSync(currentPassword, user.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    await users.doc(req.user.id).update({ passwordHash: bcrypt.hashSync(newPassword, 10) });
    res.json({ updated: true });
  } catch (err) { next(err); }
});

module.exports = router;

// Every protected request carries a Firebase Authentication ID token.
const { getAuth } = require('firebase-admin/auth');
const { db } = require('../db/firestore');

async function requireAuth(req, res, next) {
  if (req.user) return next(); // already checked by an earlier route group

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing auth token' });

  let account;
  try {
    account = await getAuth().verifyIdToken(token); // signature, expiry and project are checked
  } catch (err) {
    if (err.code === 'auth/user-disabled') {
      return res.status(403).json({ error: 'This account has been suspended', code: 'accountSuspended' });
    }
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  try {
    // The role and status always come from our own database, never from the browser.
    const doc = await db.collection('users').doc(account.uid).get();
    if (!doc.exists) {
      return res.status(401).json({ error: 'No EduPath account is linked to this login', code: 'noAccount' });
    }
    const user = doc.data();
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account has been suspended', code: 'accountSuspended' });
    }
    req.user = { id: doc.id, role: user.role, email: user.email };
    next();
  } catch (err) { next(err); }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
}

module.exports = { requireAuth, requireAdmin };

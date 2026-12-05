// User accounts: the sign-in account lives in Firebase Authentication and the profile
// (name, role, grade, status) lives in Firestore. Both use the same id.
const crypto = require('crypto');
const { getAuth } = require('firebase-admin/auth');
const { db } = require('../db/firestore');

const KNOWN_ERRORS = {
  'auth/email-already-exists': [409, 'Email already registered'],
  'auth/invalid-email': [400, 'Enter a valid email address'],
  'auth/invalid-password': [400, 'Password must be at least 6 characters'],
  'auth/configuration-not-found': [503, 'Firebase Authentication is not switched on for this project'],
  'auth/operation-not-allowed': [503, 'Email and password sign-in is not switched on in Firebase'],
};

function readable(err) {
  const known = KNOWN_ERRORS[err.code];
  if (!known) return err;
  return Object.assign(new Error(known[1]), { status: known[0] });
}

// A profile without a sign-in account (not moved yet) is not an error when blocking or removing.
function ignoreMissing(err) {
  if (err.code !== 'auth/user-not-found') throw err;
}

async function createAccount(email, password, profile) {
  const id = crypto.randomUUID();
  const address = String(email).trim().toLowerCase();
  try {
    await getAuth().createUser({ uid: id, email: address, password: String(password), displayName: profile.fullName });
  } catch (err) { throw readable(err); }

  try {
    await db.collection('users').doc(id).set({ ...profile, email: address, createdAt: new Date().toISOString() });
  } catch (err) {
    await getAuth().deleteUser(id).catch(() => {}); // do not leave a login without a profile
    throw err;
  }
  return { id, email: address };
}

// Blocks or unblocks a user: the profile stops all requests at once, and Firebase refuses new logins.
async function setBlocked(id, blocked) {
  await db.collection('users').doc(id).update({ status: blocked ? 'suspended' : 'active' });
  await getAuth().updateUser(id, { disabled: blocked }).catch(ignoreMissing);
  if (blocked) await getAuth().revokeRefreshTokens(id).catch(ignoreMissing);
}

async function removeAccount(id) {
  await getAuth().deleteUser(id).catch(ignoreMissing);
  await db.collection('users').doc(id).delete();
}

module.exports = { createAccount, setBlocked, removeAccount };

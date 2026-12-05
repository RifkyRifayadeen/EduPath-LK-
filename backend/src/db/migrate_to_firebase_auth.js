// Moves the existing accounts into Firebase Authentication. Everybody keeps the same
// password: the saved bcrypt hashes are imported. Each account keeps its id, so quiz
// results and other records stay linked.
//
//   node src/db/migrate_to_firebase_auth.js                         check only, changes nothing
//   node src/db/migrate_to_firebase_auth.js --apply                 create the accounts
//   node src/db/migrate_to_firebase_auth.js --remove-old-passwords  after logins work: delete the old hashes
const { getAuth } = require('firebase-admin/auth');
const { FieldValue } = require('firebase-admin/firestore');
const { db } = require('./firestore');

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const BCRYPT = /^\$2[aby]\$/;

// Decides what to do with each profile. No database calls, so it can be tested.
function planMigration(users, inactiveAdmins, existingIds) {
  const plan = { create: [], done: [], problems: [] };
  const seen = new Set();
  for (const user of users) {
    const email = String(user.email || '').trim().toLowerCase();
    if (existingIds.has(user.id)) plan.done.push(user.id);
    else if (!EMAIL.test(email)) plan.problems.push([user.id, 'email is missing or not valid']);
    else if (seen.has(email)) plan.problems.push([user.id, 'email is used by another account']);
    else if (!BCRYPT.test(user.passwordHash || '')) plan.problems.push([user.id, 'no saved password']);
    else {
      plan.create.push({
        uid: user.id,
        email,
        displayName: user.fullName || undefined,
        passwordHash: Buffer.from(user.passwordHash),
        disabled: user.status === 'suspended' || inactiveAdmins.has(user.id),
      });
    }
    seen.add(email);
  }
  return plan;
}

async function existingAccounts(ids) {
  const found = new Set();
  for (let i = 0; i < ids.length; i += 100) {
    const result = await getAuth().getUsers(ids.slice(i, i + 100).map((uid) => ({ uid })));
    result.users.forEach((account) => found.add(account.uid));
  }
  return found;
}

async function run(args) {
  const [userSnap, permissionSnap] = await Promise.all([
    db.collection('users').get(),
    db.collection('adminPermissions').get(),
  ]);
  const users = userSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const inactive = new Set(permissionSnap.docs.filter((d) => d.data().status === 'inactive').map((d) => d.id));
  const existing = await existingAccounts(users.map((u) => u.id));

  if (args.includes('--remove-old-passwords')) {
    const targets = users.filter((u) => u.passwordHash && existing.has(u.id));
    for (const user of targets) {
      await db.collection('users').doc(user.id).update({ passwordHash: FieldValue.delete() });
    }
    console.log(`Removed the old password hash from ${targets.length} profiles.`);
    return;
  }

  const plan = planMigration(users, inactive, existing);
  console.log(`Profiles: ${users.length}. Already moved: ${plan.done.length}. To create: ${plan.create.length}`
    + ` (blocked: ${plan.create.filter((u) => u.disabled).length}). Problems: ${plan.problems.length}.`);
  plan.problems.forEach(([id, reason]) => console.log(`  profile ${id.slice(0, 8)}...: ${reason}`));

  if (!args.includes('--apply')) {
    console.log('Check only: nothing was changed. Run again with --apply to create the accounts.');
    return;
  }

  let created = 0;
  for (let i = 0; i < plan.create.length; i += 1000) {
    const batch = plan.create.slice(i, i + 1000);
    const result = await getAuth().importUsers(batch, { hash: { algorithm: 'BCRYPT' } });
    created += result.successCount;
    result.errors.forEach((e) => console.log(`  profile ${batch[e.index].uid.slice(0, 8)}...: ${e.error.message}`));
    const failed = new Set(result.errors.map((e) => e.index));
    for (const [n, account] of batch.entries()) {
      if (account.disabled && !failed.has(n)) await db.collection('users').doc(account.uid).update({ status: 'suspended' });
    }
  }
  console.log(`Created ${created} of ${plan.create.length} accounts in Firebase Authentication.`);
}

if (require.main === module) {
  run(process.argv.slice(2)).then(() => process.exit(0)).catch((err) => {
    console.error(err.code === 'auth/configuration-not-found'
      ? 'Firebase Authentication is not switched on yet. Switch it on in the Firebase console first.'
      : err.message);
    process.exit(1);
  });
}

module.exports = { planMigration, run };

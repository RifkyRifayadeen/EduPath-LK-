const { db } = require('./firestore');

const collections = [
  'users', 'adminPermissions', 'subjects', 'topics', 'subtopics',
  'quizzes', 'quizAttempts', 'weaknesses', 'learningPaths', 'studySchedule',
  'resources', 'progress', 'achievements',
];

async function clearCollection(name) {
  const snap = await db.collection(name).get();
  const batchSize = 400;
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += batchSize) {
    const batch = db.batch();
    docs.slice(i, i + batchSize).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  console.log(`Cleared ${docs.length} docs from ${name}`);
}

async function run() {
  for (const name of collections) {
    await clearCollection(name);
  }
  console.log('All collections cleared.');
  process.exit(0);
}

run().catch((err) => { console.error(err); process.exit(1); });

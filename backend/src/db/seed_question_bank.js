// Loads the checked Biology and History questions (question_bank.js) into Firestore,
// removes two wrong demo questions and adds levels to the other old ones.
// Safe to run more than once. It only changes the "quizzes" collection.
//
//   npm run seed:questions -- --dry-run   shows the changes, writes nothing
//   npm run seed:questions                backs up the quizzes, then writes
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { bank, flawed, tags } = require('./question_bank');

// Kept outside the project folder so backups are never committed.
const BACKUP_DIR = path.resolve(__dirname, '../../../../backups');

const normalise = (text) => String(text).trim().toLowerCase().replace(/\s+/g, ' ');

// Puts the right answer in a fixed but varied position (the Mock Exam shows options as stored).
function toStoredQuestion(item) {
  const position = crypto.createHash('sha1').update(item.question).digest()[0] % 4;
  const options = [...item.wrong];
  options.splice(position, 0, item.correct);
  return {
    question: item.question,
    options,
    correctAnswer: position,
    difficulty: item.difficulty,
    skill: item.skill,
    concept: item.concept,
    explanation: item.explanation,
  };
}

// Works out the changes without writing anything.
function buildSeedPlan(subtopics, quizzes) {
  const wrongOnes = new Set(flawed.map(normalise));
  const tagFor = new Map(Object.entries(tags).map(([text, info]) => [normalise(text), info]));
  const changes = [];
  const summary = [];

  for (const subtopic of subtopics) {
    let removed = 0;
    let tagged = 0;
    const docs = quizzes.filter((q) => q.subtopicId === subtopic.id).map((doc) => {
      let changed = false;
      const questions = [];
      for (const q of doc.questions || []) {
        if (wrongOnes.has(normalise(q.question))) { removed++; changed = true; continue; }
        const info = tagFor.get(normalise(q.question));
        if (info && !q.difficulty) { tagged++; changed = true; questions.push({ ...q, ...info }); continue; }
        questions.push(q);
      }
      return { id: doc.id, questions, changed };
    });

    const present = new Set(docs.flatMap((d) => d.questions.map((q) => normalise(q.question))));
    const additions = (bank[subtopic.name] || [])
      .filter((item) => !present.has(normalise(item.question)))
      .map(toStoredQuestion);

    if (additions.length && docs.length) {
      docs[0].questions.push(...additions);
      docs[0].changed = true;
    } else if (additions.length) {
      changes.push({
        type: 'create',
        data: {
          subjectId: subtopic.subjectId,
          topicId: subtopic.topicId,
          subtopicId: subtopic.id,
          questions: additions,
          createdBy: 'question-bank',
        },
      });
    }
    for (const doc of docs.filter((d) => d.changed)) {
      changes.push({ type: 'update', quizId: doc.id, questions: doc.questions });
    }
    if (additions.length || removed || tagged) {
      summary.push({ subtopic: subtopic.name, added: additions.length, removed, tagged });
    }
  }

  const names = new Set(subtopics.map((s) => s.name));
  return { changes, summary, missingSubtopics: Object.keys(bank).filter((name) => !names.has(name)) };
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const { db } = require('./firestore');
  const withId = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const [subtopicSnap, quizSnap] = await Promise.all([db.collection('subtopics').get(), db.collection('quizzes').get()]);
  const plan = buildSeedPlan(withId(subtopicSnap), withId(quizSnap));

  plan.summary.forEach((s) => console.log(`  ${s.subtopic}: +${s.added} new, ${s.removed} wrong removed, ${s.tagged} labelled`));
  plan.missingSubtopics.forEach((name) => console.warn(`  Note: no sub-topic called "${name}" in the database, so its questions were skipped.`));
  if (!plan.changes.length) {
    console.log('Nothing to change - the question bank is already loaded.');
    return;
  }
  if (dryRun) {
    console.log(`Dry run: ${plan.changes.length} quiz documents would change. Nothing was written.`);
    return;
  }

  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const backup = path.join(BACKUP_DIR, `quizzes-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(backup, JSON.stringify(Object.fromEntries(quizSnap.docs.map((d) => [d.id, d.data()])), null, 2));
  console.log(`Backup of the current quizzes saved to ${backup}`);

  const batch = db.batch(); // all changes are applied together, or none
  for (const change of plan.changes) {
    if (change.type === 'create') {
      batch.set(db.collection('quizzes').doc(), { ...change.data, createdAt: new Date().toISOString() });
    } else {
      batch.update(db.collection('quizzes').doc(change.quizId), { questions: change.questions });
    }
  }
  await batch.commit();
  console.log(`Done: ${plan.changes.length} quiz documents saved.`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exit(1);
  });
}

module.exports = { buildSeedPlan, toStoredQuestion };

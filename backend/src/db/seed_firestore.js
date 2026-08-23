const bcrypt = require('bcryptjs');
const { db } = require('./firestore');

const curriculum = {
  Mathematics: {
    Algebra: ['Linear Equations', 'Quadratic Equations', 'Simultaneous Equations'],
    Geometry: ['Triangles', 'Circles', 'Area & Volume'],
  },
  Science: {
    Biology: ['Cell Structure', 'Human Body Systems', 'Ecosystems'],
    Physics: ['Force & Motion', 'Electricity', 'Light & Sound'],
  },
  History: {
    'Ancient Sri Lanka': ['Anuradhapura Era', 'Polonnaruwa Era'],
    'Colonial Era': ['Portuguese & Dutch Period', 'British Period'],
  },
};

const icons = { Mathematics: 'calculator', Science: 'flask', History: 'landmark' };

// A few real quiz questions per subtopic so the quiz flow is fully testable end-to-end.
const sampleQuestions = {
  'Linear Equations': [
    { question: 'Solve for x: 2x + 3 = 11', options: ['3', '4', '5', '6'], correctAnswer: 1 },
    { question: 'Solve for x: 5x - 10 = 0', options: ['0', '1', '2', '5'], correctAnswer: 2 },
    { question: 'If 3x = 21, what is x?', options: ['6', '7', '8', '9'], correctAnswer: 1 },
  ],
  'Cell Structure': [
    { question: 'Which organelle is the "powerhouse of the cell"?', options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Golgi body'], correctAnswer: 1 },
    { question: 'What controls the activities of a cell?', options: ['Cell wall', 'Cytoplasm', 'Nucleus', 'Vacuole'], correctAnswer: 2 },
    { question: 'Plant cells have a rigid outer layer called the:', options: ['Cell membrane', 'Cell wall', 'Nuclear membrane', 'Cytoskeleton'], correctAnswer: 1 },
  ],
  'Anuradhapura Era': [
    { question: 'Anuradhapura was established as the capital of Sri Lanka around which century BCE?', options: ['2nd', '4th', '6th', '10th'], correctAnswer: 2 },
    { question: 'Which irrigation structure is most associated with the Anuradhapura era?', options: ['Parakrama Samudra', 'Tissa Wewa', 'Kala Wewa', 'Minneriya Wewa'], correctAnswer: 1 },
  ],
};

async function run() {
  const passwordHash = bcrypt.hashSync('password123', 10);

  const studentRef = db.collection('users').doc();
  const adminRef = db.collection('users').doc();

  await studentRef.set({
    fullName: 'Kasun Perera', email: 'student@edupath.lk', passwordHash,
    role: 'student', language: 'en', grade: 'Grade 11', school: 'Colombo Central College',
    createdAt: new Date().toISOString(),
  });
  await adminRef.set({
    fullName: 'Admin User', email: 'admin@edupath.lk', passwordHash,
    role: 'admin', language: 'en', grade: null, school: null,
    createdAt: new Date().toISOString(),
  });
  await db.collection('adminPermissions').doc(adminRef.id).set({
    permissions: ['manageSubjects', 'manageQuizzes', 'manageResources', 'manageUsers', 'manageAdmins'],
    addedBy: adminRef.id, status: 'active',
  });

  let quizCount = 0;
  let resourceCount = 0;

  for (const [subjectName, topics] of Object.entries(curriculum)) {
    const subjectRef = await db.collection('subjects').add({ name: subjectName, icon: icons[subjectName] || 'book' });

    for (const [topicName, subtopics] of Object.entries(topics)) {
      const topicRef = await db.collection('topics').add({ subjectId: subjectRef.id, name: topicName });

      for (const subtopicName of subtopics) {
        const subtopicRef = await db.collection('subtopics').add({
          topicId: topicRef.id, subjectId: subjectRef.id, name: subtopicName, examWeight: 1.0,
        });

        const questions = sampleQuestions[subtopicName];
        if (questions) {
          await db.collection('quizzes').add({
            subjectId: subjectRef.id, topicId: topicRef.id, subtopicId: subtopicRef.id,
            questions, createdBy: adminRef.id, createdAt: new Date().toISOString(),
          });
          quizCount++;
        }

        await db.collection('resources').add({
          subjectId: subjectRef.id, topicId: topicRef.id, subtopicId: subtopicRef.id,
          title: `${subtopicName} - Revision Notes`, type: 'notes', language: 'en',
          url: null, source: 'manual', status: 'approved', addedBy: adminRef.id,
          createdAt: new Date().toISOString(),
        });
        resourceCount++;
      }
    }
  }

  console.log('Firestore seed complete.');
  console.log(`Seeded ${quizCount} quizzes, ${resourceCount} resources.`);
  console.log('Demo student login: student@edupath.lk / password123');
  console.log('Demo admin login:   admin@edupath.lk / password123');
  process.exit(0);
}

run().catch((err) => { console.error(err); process.exit(1); });

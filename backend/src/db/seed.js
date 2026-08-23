const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./index');

function id() {
  return crypto.randomUUID();
}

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

function run() {
  const insertUser = db.prepare(`
    INSERT INTO users (id, full_name, email, password_hash, role, language, grade, school)
    VALUES (@id, @full_name, @email, @password_hash, @role, @language, @grade, @school)
  `);
  const insertAdminPerm = db.prepare(`
    INSERT INTO admin_permissions (user_id, permissions, added_by, status)
    VALUES (@user_id, @permissions, @added_by, 'active')
  `);
  const insertSubject = db.prepare('INSERT INTO subjects (id, name, icon) VALUES (?, ?, ?)');
  const insertTopic = db.prepare('INSERT INTO topics (id, subject_id, name) VALUES (?, ?, ?)');
  const insertSubtopic = db.prepare(
    'INSERT INTO subtopics (id, topic_id, subject_id, name, exam_weight) VALUES (?, ?, ?, ?, ?)'
  );

  const seedAll = db.transaction(() => {
    // demo accounts (password: "password123" for both)
    const passwordHash = bcrypt.hashSync('password123', 10);
    const studentId = id();
    const adminId = id();

    insertUser.run({
      id: studentId, full_name: 'Kasun Perera', email: 'student@edupath.lk',
      password_hash: passwordHash, role: 'student', language: 'en', grade: 'Grade 11', school: 'Colombo Central College',
    });
    insertUser.run({
      id: adminId, full_name: 'Admin User', email: 'admin@edupath.lk',
      password_hash: passwordHash, role: 'admin', language: 'en', grade: null, school: null,
    });
    insertAdminPerm.run({
      user_id: adminId,
      permissions: JSON.stringify(['manageSubjects', 'manageQuizzes', 'manageResources', 'manageUsers', 'manageAdmins']),
      added_by: adminId,
    });

    const icons = { Mathematics: 'calculator', Science: 'flask', History: 'landmark' };

    for (const [subjectName, topics] of Object.entries(curriculum)) {
      const subjectId = id();
      insertSubject.run(subjectId, subjectName, icons[subjectName] || 'book');

      for (const [topicName, subtopics] of Object.entries(topics)) {
        const topicId = id();
        insertTopic.run(topicId, subjectId, topicName);

        for (const subtopicName of subtopics) {
          insertSubtopic.run(id(), topicId, subjectId, subtopicName, 1.0);
        }
      }
    }

    console.log('Seed complete.');
    console.log('Demo student login: student@edupath.lk / password123');
    console.log('Demo admin login:   admin@edupath.lk / password123');
  });

  seedAll();
}

run();

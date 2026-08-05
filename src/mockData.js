// Mock data standing in for Firebase/backend + AI engine until the real system is wired up.
// Structured Subject -> Topic -> Sub-topic, matching the DB/AI design (see project docs).

export const mockUser = {
  id: 'u1',
  fullName: 'Kavindu Perera',
  email: 'kavindu@example.com',
  grade: 'Grade 11',
  school: 'Ananda College',
  preferredLanguage: 'en',
  joinedAt: '2026-04-12',
}

export const mockAdminUser = {
  id: 'a1',
  fullName: 'Ms. Perera (Admin)',
  email: 'admin@example.com',
  preferredLanguage: 'en',
  joinedAt: '2026-02-01',
}

// ---- Curriculum hierarchy: Subject -> Topic -> Sub-topics ----
export const mockCurriculum = [
  {
    id: 's1',
    subject: 'Mathematics',
    topics: [
      { id: 't1', topic: 'Algebra', subtopics: ['Simplifying Expressions', 'Linear Equations', 'Factorization'] },
      { id: 't2', topic: 'Geometry', subtopics: ['Angles', 'Triangles'] },
    ],
  },
  {
    id: 's2',
    subject: 'Science',
    topics: [
      { id: 't3', topic: 'Chemistry', subtopics: ['Chemical Reactions', 'Acids and Bases'] },
      { id: 't4', topic: 'Biology', subtopics: ['Ecosystems', 'Cells'] },
    ],
  },
  {
    id: 's3',
    subject: 'English',
    topics: [{ id: 't5', topic: 'Writing', subtopics: ['Essay Writing', 'Grammar'] }],
  },
  {
    id: 's4',
    subject: 'History',
    topics: [{ id: 't6', topic: 'Ancient Sri Lanka', subtopics: ['Kingdoms', 'Irrigation Systems'] }],
  },
  {
    id: 's5',
    subject: 'Sinhala',
    topics: [{ id: 't7', topic: 'Literature', subtopics: ['Poetry', 'Prose'] }],
  },
]

export const mockSubjects = [
  { id: 's1', name: 'Mathematics', progress: 62, weak: false },
  { id: 's2', name: 'Science', progress: 41, weak: true },
  { id: 's3', name: 'English', progress: 55, weak: true },
  { id: 's4', name: 'History', progress: 78, weak: false },
  { id: 's5', name: 'Sinhala', progress: 70, weak: false },
]

// ---- AI output: weaknesses, learning path, schedule (subtopic-level) ----
export const mockWeaknesses = [
  { id: 'w1', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions', accuracy: 40, severity: 'High', hours: 4 },
  { id: 'w2', subject: 'English', topic: 'Writing', subtopic: 'Essay Writing', accuracy: 58, severity: 'Medium', hours: 3 },
  { id: 'w3', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Linear Equations', accuracy: 65, severity: 'Low', hours: 2 },
]

export const mockSuggestedNext = mockWeaknesses[0] // highest priority = top of ranked list

// ---- Overview dashboard stats: this week's activity + rolling study streak ----
export const mockDashboardStats = {
  avgAccuracy: 64, avgAccuracyDeltaWeek: 8,
  quizzesTaken: 24, quizzesTakenWeek: 3,
  studyHours: 38, studyHoursWeek: 6.5,
  weakSubtopics: 6, weakSubtopicsImprovedWeek: 2,
}

export const mockStudyStreak = [
  { day: 'M', done: true }, { day: 'T', done: true }, { day: 'W', done: true },
  { day: 'T', done: true }, { day: 'F', done: true }, { day: 'S', done: false }, { day: 'S', done: false },
]

export const mockLearningPath = [
  { id: 'p1', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions', priority: 'High', studyHours: 4 },
  { id: 'p2', subject: 'English', topic: 'Writing', subtopic: 'Essay Writing', priority: 'Medium', studyHours: 3 },
  { id: 'p3', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Linear Equations', priority: 'Low', studyHours: 2 },
]

export const mockStudySchedule = [
  { day: 'Monday', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Linear Equations', hours: 1.5 },
  { day: 'Monday', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions', hours: 1 },
  { day: 'Tuesday', subject: 'Mathematics', topic: 'Geometry', subtopic: 'Angles', hours: 1.5 },
  { day: 'Tuesday', subject: 'Science', topic: 'Chemistry', subtopic: 'Acids and Bases', hours: 1 },
  { day: 'Wednesday', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Factorization', hours: 1 },
  { day: 'Wednesday', subject: 'Science', topic: 'Biology', subtopic: 'Cells', hours: 1.5 },
  { day: 'Thursday', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Simplifying Expressions', hours: 1 },
  { day: 'Thursday', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions', hours: 1 },
  { day: 'Friday', subject: 'Mathematics', topic: 'Geometry', subtopic: 'Triangles', hours: 1 },
  { day: 'Friday', subject: 'English', topic: 'Writing', subtopic: 'Essay Writing', hours: 1 },
  { day: 'Saturday', subject: 'Mathematics', topic: 'Geometry', subtopic: 'Angles', hours: 2 },
  { day: 'Sunday', subject: 'Revision', topic: 'All Subjects', subtopic: 'Mixed Practice', hours: 2.5 },
]

// ---- Resources: manual (admin) + AI-searched/AI-generated (approved once reviewed) ----
export const mockResources = [
  { id: 'r1', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Linear Equations', type: 'Past Paper', title: '2023 O/L Maths Past Paper - Algebra Section', language: 'en', source: 'manual', status: 'approved' },
  { id: 'r2', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Linear Equations', type: 'Video', title: 'Algebra Made Simple - YouTube Tutorial', language: 'en', source: 'api', status: 'approved' },
  { id: 'r3', subject: 'Science', topic: 'Chemistry', subtopic: 'Acids and Bases', type: 'Notes', title: 'ආම්ල හා භාෂ්ම (Acids & Bases) - සිංහල සටහන්', language: 'si', source: 'ai_generated', status: 'approved' },
  { id: 'r4', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions', type: 'Notes', title: 'Chemical Reactions - Revision Notes', language: 'en', source: 'manual', status: 'approved' },
  { id: 'r5', subject: 'Science', topic: 'Biology', subtopic: 'Cells', type: 'Video', title: 'Cell Biology Video Tutorial - O/L Sri Lanka', language: 'en', source: 'api', status: 'approved' },
  { id: 'r6', subject: 'Mathematics', topic: 'Geometry', subtopic: 'Triangles', type: 'Notes', title: 'முக்கோணங்கள் (Triangles) - தமிழ் குறிப்புகள்', language: 'ta', source: 'ai_generated', status: 'approved' },
  { id: 'r7', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Factorization', type: 'Past Paper', title: '2023 O/L Maths Past Paper - Factorization', language: 'en', source: 'manual', status: 'approved' },
  { id: 'r8', subject: 'Mathematics', topic: 'Geometry', subtopic: 'Angles', type: 'Video', title: 'Geometry Angles Video - Sinhala Explanation', language: 'si', source: 'api', status: 'approved' },
  { id: 'r9', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions', type: 'Video', title: 'Balancing Chemical Equations (Tamil)', language: 'ta', source: 'api', status: 'pending' },
  { id: 'r10', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Simplifying Expressions', type: 'Notes', title: 'AI-generated short notes: Simplifying Expressions', language: 'en', source: 'ai_generated', status: 'pending' },
]

// ---- Predicted result: recent score history per subject, used to extrapolate a grade band ----
export const mockSubjectTrends = [
  { subject: 'Mathematics', history: [48, 52, 58, 62] },
  { subject: 'Science', history: [55, 50, 45, 41] },
  { subject: 'English', history: [60, 58, 56, 55] },
  { subject: 'History', history: [70, 73, 76, 78] },
  { subject: 'Sinhala', history: [65, 67, 69, 70] },
]

// ---- Mock Exam: timed, mixed-subject full paper (separate from topic quizzes) ----
export const mockExam = {
  id: 'me1',
  title: 'O/L Combined Mock Exam - Set 1',
  durationMinutes: 5,
  questions: [
    { id: 'me_q1', subject: 'Mathematics', question: 'What is the value of x in 3x = 12?', options: ['2', '3', '4', '6'], answer: '4' },
    { id: 'me_q2', subject: 'Science', question: 'What is the chemical formula for water?', options: ['CO2', 'H2O', 'O2', 'NaCl'], answer: 'H2O' },
    { id: 'me_q3', subject: 'History', question: 'Which ancient Sri Lankan kingdom is known for its irrigation systems?', options: ['Kandy', 'Anuradhapura', 'Jaffna', 'Galle'], answer: 'Anuradhapura' },
    { id: 'me_q4', subject: 'English', question: 'Which of these is a proper essay structure?', options: ['Intro, Body, Conclusion', 'Body only', 'Conclusion first', 'Random order'], answer: 'Intro, Body, Conclusion' },
    { id: 'me_q5', subject: 'Mathematics', question: 'What is the area of a triangle with base 10 and height 4?', options: ['20', '40', '14', '10'], answer: '20' },
    { id: 'me_q6', subject: 'Science', question: 'Which gas is released during photosynthesis?', options: ['Nitrogen', 'Oxygen', 'Hydrogen', 'Carbon Monoxide'], answer: 'Oxygen' },
  ],
}

export const mockAchievements = [
  { id: 'a1', icon: '🎯', title: 'First Quiz Completed', description: 'Completed your first quiz', earned: true },
  { id: 'a2', icon: '🔥', title: '7-Day Study Streak', description: 'Studied 7 days in a row', earned: true },
  { id: 'a3', icon: '📈', title: 'Weak Subject Improved', description: 'Improved a weak sub-topic by 20%', earned: true },
  { id: 'a4', icon: '🏆', title: 'Math Champion', description: 'Score over 80% in a Maths quiz', earned: false },
  { id: 'a5', icon: '🌐', title: 'Multilingual Learner', description: 'Accessed resources in all 3 languages', earned: false },
  { id: 'a6', icon: '⚡', title: '30-Day Streak', description: 'Studied 30 days consecutively', earned: false },
]

// ---- Progress page: 8-week mastery history per subject, powers the growth chart ----
export const mockProgressHistory = {
  weeks: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6', 'Week 7', 'Week 8'],
  subjects: [
    { subject: 'Mathematics', color: '#14b8a6', data: [35, 38, 42, 48, 52, 58, 61, 65] },
    { subject: 'Science', color: '#7c3aed', data: [42, 45, 48, 52, 55, 58, 60, 64] },
    { subject: 'English', color: '#f59e0b', data: [60, 62, 65, 68, 70, 73, 75, 78] },
  ],
}

// ---- Admin-only mock data ----
export const mockQuizzes = [
  {
    id: 'q1', subject: 'Science', topic: 'Chemistry', subtopic: 'Chemical Reactions',
    questions: [
      { id: 'qq1', question: 'What is the chemical formula for water?', options: ['CO2', 'H2O', 'O2', 'NaCl'], answer: 'H2O' },
      { id: 'qq2', question: 'Which gas is released during photosynthesis?', options: ['Nitrogen', 'Oxygen', 'Hydrogen', 'Carbon Monoxide'], answer: 'Oxygen' },
    ],
  },
  {
    id: 'q2', subject: 'Mathematics', topic: 'Algebra', subtopic: 'Linear Equations',
    questions: [
      { id: 'qq3', question: 'What is the value of x in 2x + 4 = 10?', options: ['2', '3', '4', '6'], answer: '3' },
    ],
  },
]

export const mockBooks = [
  { id: 'b1', title: 'O/L Science Textbook - Grade 11', subject: 'Science', uploadedAt: '2026-06-12', chapters: 12 },
  { id: 'b2', title: 'O/L Mathematics Guide', subject: 'Mathematics', uploadedAt: '2026-07-01', chapters: 9 },
]

export const mockStudents = [
  { id: 'u1', fullName: 'Kavindu Perera', email: 'kavindu@example.com', grade: 'Grade 11', school: 'Ananda College', language: 'en', status: 'active', weakSubjects: ['Mathematics', 'Science'], avgProgress: 62 },
  { id: 'u2', fullName: 'Nadeesha Silva', email: 'nadeesha@example.com', grade: 'Grade 10', school: 'Visakha Vidyalaya', language: 'si', status: 'active', weakSubjects: ['History', 'Geography'], avgProgress: 71 },
  { id: 'u3', fullName: 'Tharindu Fernando', email: 'tharindu@example.com', grade: 'Grade 11', school: 'Royal College', language: 'en', status: 'active', weakSubjects: ['Mathematics'], avgProgress: 55 },
  { id: 'u4', fullName: 'Priya Krishnan', email: 'priya@example.com', grade: 'Grade 10', school: 'Jaffna Hindu College', language: 'ta', status: 'active', weakSubjects: ['Mathematics', 'Science'], avgProgress: 76 },
]

export const mockUsersAdmin = [
  { id: 'u1', fullName: 'Kavindu Perera', email: 'kavindu@example.com', role: 'student', language: 'en', school: 'Ananda College', status: 'active' },
  { id: 'u2', fullName: 'Nadeesha Silva', email: 'nadeesha@example.com', role: 'student', language: 'si', school: 'Visakha Vidyalaya', status: 'active' },
  { id: 'u3', fullName: 'Tharindu Fernando', email: 'tharindu@example.com', role: 'student', language: 'en', school: 'Royal College', status: 'active' },
  { id: 'u4', fullName: 'Priya Krishnan', email: 'priya@example.com', role: 'student', language: 'ta', school: 'Jaffna Hindu College', status: 'active' },
  { id: 'a1', fullName: 'Ms. Perera (Admin)', email: 'admin@example.com', role: 'admin', language: 'en', school: '—', status: 'active' },
  { id: 'a2', fullName: 'Mr. Jayasuriya', email: 'jayasuriya@example.com', role: 'admin', language: 'si', school: '—', status: 'active' },
]

// ---- Admin Management: permission catalogue + admin accounts (Admin -> Settings -> Admin Management) ----
// Only an existing admin can create another admin here — there is no public registration path for the admin role.
export const adminPermissionCatalogue = [
  { key: 'subjects', label: 'Manage Subjects' },
  { key: 'quizzes', label: 'Manage Quizzes' },
  { key: 'resources', label: 'Manage Resources' },
  { key: 'pending', label: 'Pending Approvals' },
  { key: 'students', label: 'Student Performance' },
  { key: 'users', label: 'Manage Users' },
  { key: 'adminManagement', label: 'Admin Management' },
]

export const mockAdmins = [
  {
    id: 'a1', fullName: 'Ms. Perera (Admin)', email: 'admin@example.com', status: 'active',
    permissions: adminPermissionCatalogue.map((p) => p.key),
  },
  {
    id: 'a2', fullName: 'Mr. Jayasuriya', email: 'jayasuriya@example.com', status: 'active',
    permissions: ['subjects', 'quizzes', 'resources', 'pending'],
  },
  {
    id: 'a3', fullName: 'Mrs. Fonseka', email: 'fonseka@example.com', status: 'inactive',
    permissions: ['students'],
  },
]

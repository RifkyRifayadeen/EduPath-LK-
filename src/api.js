const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4000/api'

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = localStorage.getItem('edupath_token')
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = new Error(data.error || `Request failed (${res.status})`)
    error.status = res.status
    error.code = data.code
    throw error
  }
  return data
}

// Adds the text of a syllabus PDF to a topic (used for AI-drafted questions)
async function uploadSyllabusPdf(subtopicId, file) {
  const token = localStorage.getItem('edupath_token')
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${API_BASE}/admin/ai-questions/topics/${subtopicId}/pdf`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`)
  return data
}

async function uploadBook(file, subjectId, topicId, subtopicId, bookTitle) {
  const token = localStorage.getItem('edupath_token')
  const form = new FormData()
  form.append('file', file)
  form.append('subjectId', subjectId)
  if (topicId) form.append('topicId', topicId)
  if (subtopicId) form.append('subtopicId', subtopicId)
  if (bookTitle) form.append('bookTitle', bookTitle)

  const res = await fetch(`${API_BASE}/admin/books/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`)
  return data
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  register: (details) =>
    request('/auth/register', { method: 'POST', body: { ...details, role: 'student' }, auth: false }),
  getCurriculum: () => request('/curriculum'),
  addSubject: (name, icon, grade) =>
    request('/curriculum/subjects', { method: 'POST', body: { name, icon, grade: grade || null } }),
  setSubjectGrade: (id, grade) => request(`/curriculum/subjects/${id}`, { method: 'PATCH', body: { grade: grade || null } }),
  renameSubject: (id, name) => request(`/curriculum/subjects/${id}`, { method: 'PATCH', body: { name } }),
  deleteSubject: (id) => request(`/curriculum/subjects/${id}`, { method: 'DELETE' }),
  addTopic: (subjectId, name) => request('/curriculum/topics', { method: 'POST', body: { subjectId, name } }),
  renameTopic: (id, name) => request(`/curriculum/topics/${id}`, { method: 'PATCH', body: { name } }),
  deleteTopic: (id) => request(`/curriculum/topics/${id}`, { method: 'DELETE' }),
  addSubtopic: (topicId, subjectId, name) =>
    request('/curriculum/subtopics', { method: 'POST', body: { topicId, subjectId, name } }),
  renameSubtopic: (id, name) => request(`/curriculum/subtopics/${id}`, { method: 'PATCH', body: { name } }),
  deleteSubtopic: (id) => request(`/curriculum/subtopics/${id}`, { method: 'DELETE' }),
  getQuizzes: (subtopicId) => request(`/quizzes${subtopicId ? `?subtopicId=${subtopicId}` : ''}`),
  createQuiz: (subjectId, topicId, subtopicId) =>
    request('/quizzes', { method: 'POST', body: { subjectId, topicId, subtopicId, questions: [] } }),
  updateQuizQuestions: (quizId, questions) => request(`/quizzes/${quizId}`, { method: 'PATCH', body: { questions } }),
  getQuizTranslations: () => request('/quizzes/translations'),
  saveQuizTranslations: (quizId, index, question, translations) =>
    request(`/quizzes/${quizId}/translations`, { method: 'PUT', body: { index, question, translations } }),
  deleteQuiz: (quizId) => request(`/quizzes/${quizId}`, { method: 'DELETE' }),
  // AI quiz: the server picks the questions, scores them and returns the analysis
  getQuizAvailability: () => request('/quiz-sessions/availability'),
  getQuizHistory: () => request('/quiz-sessions/history'),
  startQuizSession: (choice) => request('/quiz-sessions', { method: 'POST', body: choice }),
  submitQuizSession: (id, answers) => request(`/quiz-sessions/${id}/submit`, { method: 'POST', body: { answers } }),
  analyzeQuizSession: (id) => request(`/quiz-sessions/${id}/analyze`, { method: 'POST' }),
  getQuizResult: (id) => request(`/quiz-sessions/${id}`),
  // AI recommended study resources and learning progress
  getStudyRecommendations: (sessionId) => request(`/study/recommendations/${sessionId}`),
  saveStudyProgress: (subtopicId, resourceId, action) =>
    request('/study/progress', { method: 'PUT', body: { subtopicId, resourceId, action } }),
  getWeaknesses: () => request('/weaknesses'),
  getLearningPath: () => request('/learning-path'),
  getStudySchedule: () => request('/study-schedule'),
  getProgress: () => request('/progress'),
  getProgressHistory: () => request('/progress/history'),
  getStudents: () => request('/admin/students'),
  // Admin dashboard charts: { from, to, interval, tz }
  getAnalytics: (params) => request(`/admin/analytics?${new URLSearchParams(params)}`),
  setStudentStatus: (id, status) => request(`/admin/students/${id}`, { method: 'PATCH', body: { status } }),
  getAdmins: () => request('/admin/admins'),
  addAdmin: (fullName, email, password, permissions) =>
    request('/admin/admins', { method: 'POST', body: { fullName, email, password, permissions } }),
  updateAdmin: (id, payload) => request(`/admin/admins/${id}`, { method: 'PATCH', body: payload }),
  deleteAdmin: (id) => request(`/admin/admins/${id}`, { method: 'DELETE' }),
  updateProfile: (fields) => request('/auth/profile', { method: 'PATCH', body: fields }),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  getResources: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`/resources${qs ? `?${qs}` : ''}`)
  },
  addResource: (payload) => request('/resources', { method: 'POST', body: payload }),
  setResourceStatus: (id, status) => request(`/resources/${id}`, { method: 'PATCH', body: { status } }),
  deleteResource: (id) => request(`/resources/${id}`, { method: 'DELETE' }),
  autoSearchResources: (subjectId, topicId, subtopicId) =>
    request('/admin/resources/auto-search', { method: 'POST', body: { subjectId, topicId, subtopicId } }),
  uploadBook,
  // Admin: AI-drafted quiz questions with review (backend/src/routes/aiQuestions.js)
  getAiQuestionStatus: () => request('/admin/ai-questions/status'),
  getAiTopic: (subtopicId) => request(`/admin/ai-questions/topics/${subtopicId}`),
  saveSyllabusContent: (subtopicId, learningPoints) =>
    request(`/admin/ai-questions/topics/${subtopicId}/content`, { method: 'PUT', body: { learningPoints } }),
  uploadSyllabusPdf,
  removeSyllabusPdf: (subtopicId) => request(`/admin/ai-questions/topics/${subtopicId}/pdf`, { method: 'DELETE' }),
  buildAiPrompt: (subtopicId, choice) =>
    request(`/admin/ai-questions/topics/${subtopicId}/prompt`, { method: 'POST', body: choice }),
  importAiReply: (subtopicId, grade, reply) =>
    request(`/admin/ai-questions/topics/${subtopicId}/import`, { method: 'POST', body: { grade, reply } }),
  updateAiDraft: (id, draft) => request(`/admin/ai-questions/drafts/${id}`, { method: 'PATCH', body: draft }),
  approveAiDraft: (id) => request(`/admin/ai-questions/drafts/${id}/approve`, { method: 'POST' }),
  rejectAiDraft: (id) => request(`/admin/ai-questions/drafts/${id}/reject`, { method: 'POST' }),
}

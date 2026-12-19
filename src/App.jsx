import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './AuthContext'
import { LanguageProvider } from './LanguageContext'

import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'

import StudentLayout from './layouts/StudentLayout'
import Overview from './pages/student/Overview'
import Quiz from './pages/student/Quiz'
import LearningPath from './pages/student/LearningPath'
import StudySchedule from './pages/student/StudySchedule'
import Resources from './pages/student/Resources'
import Progress from './pages/student/Progress'
import Predictions from './pages/student/Predictions'
import MockExam from './pages/student/MockExam'
import Profile from './pages/student/Profile'
import Settings from './pages/student/Settings'

import AdminLayout from './layouts/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import ManageSubjects from './pages/admin/ManageSubjects'
import ManageQuizzes from './pages/admin/ManageQuizzes'
import AiQuestions from './pages/admin/AiQuestions'
import ManageResources from './pages/admin/ManageResources'
import PendingApprovals from './pages/admin/PendingApprovals'
import StudentPerformance from './pages/admin/StudentPerformance'
import ManageUsers from './pages/admin/ManageUsers'
import AdminProfile from './pages/admin/AdminProfile'
import AdminSettings from './pages/admin/AdminSettings'

function PrivateRoute({ role, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route
        path="/"
        element={
          <PrivateRoute role="student">
            <StudentLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Overview />} />
        <Route path="quiz" element={<Quiz />} />
        <Route path="learning-path" element={<LearningPath />} />
        <Route path="schedule" element={<StudySchedule />} />
        <Route path="resources" element={<Resources />} />
        <Route path="progress" element={<Progress />} />
        <Route path="predictions" element={<Predictions />} />
        <Route path="mock-exam" element={<MockExam />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route
        path="/admin"
        element={
          <PrivateRoute role="admin">
            <AdminLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="subjects" element={<ManageSubjects />} />
        <Route path="quizzes" element={<ManageQuizzes />} />
        <Route path="ai-questions" element={<AiQuestions />} />
        <Route path="resources" element={<ManageResources />} />
        <Route path="pending" element={<PendingApprovals />} />
        <Route path="students" element={<StudentPerformance />} />
        <Route path="users" element={<ManageUsers />} />
        <Route path="profile" element={<AdminProfile />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </LanguageProvider>
  )
}

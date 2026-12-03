import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'
import { api } from '../../api'
import AnalyticsSection from '../../components/admin/analytics/AnalyticsSection'

export default function AdminDashboard() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [students, setStudents] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getStudents(), api.getQuizzes(), api.getResources()])
      .then(([s, q, r]) => { setStudents(s); setQuizzes(q); setResources(r) })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const pendingCount = resources.filter((r) => r.status === 'pending').length
  const avgClassProgress = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.avgProgress, 0) / students.length)
    : 0
  const atRiskStudents = students.filter((s) => s.avgProgress > 0 && s.avgProgress < 60)

  return (
    <div>
      <h2 className="welcome-heading">{t('overview.welcomeBack')}, {user?.fullName?.split(' ')[0]}</h2>
      <p className="muted welcome-subtitle">{t('adminDashboard.subtitle')}</p>

      <div className="stat-tiles">
        <div className="stat-tile tile-mint">
          <div className="tile-label">{t('adminDashboard.totalStudents')}</div>
          <div className="tile-value">{students.length}</div>
        </div>
        <div className="stat-tile tile-lavender">
          <div className="tile-label">{t('adminDashboard.avgClassProgress')}</div>
          <div className="tile-value">{avgClassProgress}%</div>
        </div>
        <div className="stat-tile tile-cream">
          <div className="tile-label">{t('adminDashboard.totalQuizzes')}</div>
          <div className="tile-value">{quizzes.length}</div>
        </div>
        <div className="stat-tile tile-blush">
          <div className="tile-label">{t('adminDashboard.pendingApprovals')}</div>
          <div className="tile-value">{pendingCount}</div>
        </div>
      </div>

      <div className="overview-grid admin-overview">
        <div className="card">
          <div className="row-between">
            <h3>{t('adminDashboard.atRiskStudents')}</h3>
            <Link to="/admin/students" className="btn-small">{t('adminDashboard.viewAll')}</Link>
          </div>
          <div className="at-risk-list">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('common.subject')}</th>
                  <th>{t('adminDashboard.school')}</th>
                  <th>{t('adminDashboard.weakSubjects')}</th>
                  <th>{t('profile.avgProgress')}</th>
                </tr>
              </thead>
              <tbody>
                {atRiskStudents.map((s) => (
                  <tr key={s.id}>
                    <td>{s.fullName}</td>
                    <td>{s.school || '—'}</td>
                    <td>{s.weakSubjects.join(', ') || '—'}</td>
                    <td><span className="badge badge-high">{s.avgProgress}%</span></td>
                  </tr>
                ))}
                {atRiskStudents.length === 0 && (
                  <tr><td colSpan={4} className="muted">{t('adminDashboard.noAtRisk')}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overview-side">
          <div className="card suggested-card-dark">
            <div className="suggested-eyebrow">{t('adminDashboard.actionNeeded')}</div>
            <h3 className="suggested-title">{pendingCount} {t('adminDashboard.pendingItems')}</h3>
            <p className="suggested-breadcrumb">{t('adminDashboard.pendingHint')}</p>
            <Link to="/admin/pending" className="btn-cta">{t('nav.pending')}</Link>
          </div>

          <div className="card">
            <h3>{t('adminDashboard.contentLibrary')}</h3>
            <div className="info-row">
              <span className="info-label">{t('nav.quizzes')}</span>
              <span className="info-value">{quizzes.length}</span>
            </div>
            <div className="info-row">
              <span className="info-label">{t('nav.manageResources')}</span>
              <span className="info-value">{resources.length}</span>
            </div>
          </div>
        </div>
      </div>

      <AnalyticsSection />
    </div>
  )
}

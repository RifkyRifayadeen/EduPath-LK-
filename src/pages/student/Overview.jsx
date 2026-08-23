import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js'
import { api } from '../../api'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

function progressColor(value) {
  if (value < 50) return '#ef4444'
  if (value < 75) return '#f59e0b'
  return '#10b981'
}

export default function Overview() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [weaknesses, setWeaknesses] = useState([])
  const [progress, setProgress] = useState(null)
  const [suggestedNext, setSuggestedNext] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getWeaknesses(), api.getProgress()])
      .then(([weaknessData, progressData]) => {
        setWeaknesses(weaknessData)
        setProgress(progressData)
        setSuggestedNext(weaknessData[0] || null)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const subjectAccuracy = {}
  weaknesses.forEach((w) => {
    if (!subjectAccuracy[w.subjectName] || w.accuracy < subjectAccuracy[w.subjectName]) {
      subjectAccuracy[w.subjectName] = w.accuracy
    }
  })
  const subjectNames = Object.keys(subjectAccuracy)

  const chartData = {
    labels: subjectNames,
    datasets: [
      {
        data: subjectNames.map((n) => subjectAccuracy[n]),
        backgroundColor: subjectNames.map((n) => progressColor(subjectAccuracy[n])),
        borderRadius: 6,
        barThickness: 22,
      },
    ],
  }

  const chartOptions = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => `${ctx.raw}%` } } },
    scales: { x: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` } } },
  }

  return (
    <div>
      <h2 className="welcome-heading">{t('overview.welcomeBack')}, {user?.fullName?.split(' ')[0]}</h2>
      <p className="muted welcome-subtitle">{t('overview.welcomeSubtitle')}</p>

      <div className="stat-tiles">
        <div className="stat-tile tile-mint">
          <div className="tile-label">{t('overview.avgAccuracy')}</div>
          <div className="tile-value">{progress?.avgAccuracy ?? 0}%</div>
        </div>
        <div className="stat-tile tile-lavender">
          <div className="tile-label">{t('overview.quizzesTaken')}</div>
          <div className="tile-value">{progress?.quizzesTaken ?? 0}</div>
        </div>
        <div className="stat-tile tile-cream">
          <div className="tile-label">{t('overview.studyHours')}</div>
          <div className="tile-value">{progress?.studyHours ?? 0}h</div>
        </div>
        <div className="stat-tile tile-blush">
          <div className="tile-label">{t('overview.weakSubtopics')}</div>
          <div className="tile-value">{progress?.weakSubtopics ?? 0}</div>
        </div>
      </div>

      <div className="overview-grid">
        <div className="card">
          <h3>{t('overview.subjectProgress')}</h3>
          {subjectNames.length === 0 ? (
            <p className="muted">Take a quiz to see subject progress here.</p>
          ) : (
            <div className="chart-container chart-container-sm">
              <Bar data={chartData} options={chartOptions} />
            </div>
          )}
        </div>

        <div className="overview-side">
          {suggestedNext ? (
            <div className="card suggested-card-dark">
              <div className="suggested-eyebrow">{t('overview.suggestedNext')}</div>
              <div className="suggested-breadcrumb">{suggestedNext.subjectName} › {suggestedNext.topicName}</div>
              <h3 className="suggested-title">{suggestedNext.subtopicName}</h3>
              <div className="suggested-meta">
                <span className={`badge badge-${suggestedNext.severity.toLowerCase()}`}>{suggestedNext.severity} Priority</span>
                <span className="suggested-accuracy">{suggestedNext.accuracy}% {t('overview.accuracy').toLowerCase()}</span>
              </div>
              <Link to="/quiz" className="btn-cta">{t('overview.startQuiz')}</Link>
            </div>
          ) : (
            <div className="card">
              <p className="muted">No weaknesses detected yet — take your first quiz to get personalized recommendations.</p>
              <Link to="/quiz" className="btn-cta">{t('overview.startQuiz')}</Link>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <h3>{t('overview.topWeakAreas')}</h3>
          <Link to="/learning-path" className="btn-small">{t('overview.viewFullPath')}</Link>
        </div>
        {weaknesses.length === 0 ? (
          <p className="muted">No data yet — complete a quiz first.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('common.subject')}</th>
                <th>{t('common.topic')}</th>
                <th>{t('common.subtopic')}</th>
                <th>{t('common.priority')}</th>
                <th>{t('overview.accuracy')}</th>
                <th>{t('overview.recHours')}</th>
              </tr>
            </thead>
            <tbody>
              {weaknesses.map((w) => (
                <tr key={w.id}>
                  <td>{w.subjectName}</td>
                  <td>{w.topicName}</td>
                  <td>{w.subtopicName}</td>
                  <td><span className={`badge badge-${w.severity.toLowerCase()}`}>{w.severity}</span></td>
                  <td>
                    <div className="inline-progress">
                      <div className="inline-progress-track">
                        <div
                          className="inline-progress-fill"
                          style={{ width: `${w.accuracy}%`, background: progressColor(w.accuracy) }}
                        />
                      </div>
                      <span>{w.accuracy}%</span>
                    </div>
                  </td>
                  <td>{w.recommendedHours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

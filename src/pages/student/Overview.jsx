import { Link } from 'react-router-dom'
import { Bar } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js'
import {
  mockSubjects, mockWeaknesses, mockSuggestedNext,
  mockDashboardStats, mockStudyStreak,
} from '../../mockData'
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

  const chartData = {
    labels: mockSubjects.map((s) => s.name),
    datasets: [
      {
        data: mockSubjects.map((s) => s.progress),
        backgroundColor: mockSubjects.map((s) => progressColor(s.progress)),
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

  const streakCount = mockStudyStreak.filter((d) => d.done).length

  return (
    <div>
      <h2 className="welcome-heading">{t('overview.welcomeBack')}, {user?.fullName?.split(' ')[0]}</h2>
      <p className="muted welcome-subtitle">{t('overview.welcomeSubtitle')}</p>

      <div className="stat-tiles">
        <div className="stat-tile tile-mint">
          <div className="tile-label">{t('overview.avgAccuracy')}</div>
          <div className="tile-value">{mockDashboardStats.avgAccuracy}%</div>
          <div className="tile-delta">+{mockDashboardStats.avgAccuracyDeltaWeek}% {t('overview.thisWeek')}</div>
        </div>
        <div className="stat-tile tile-lavender">
          <div className="tile-label">{t('overview.quizzesTaken')}</div>
          <div className="tile-value">{mockDashboardStats.quizzesTaken}</div>
          <div className="tile-delta">{mockDashboardStats.quizzesTakenWeek} {t('overview.thisWeek')}</div>
        </div>
        <div className="stat-tile tile-cream">
          <div className="tile-label">{t('overview.studyHours')}</div>
          <div className="tile-value">{mockDashboardStats.studyHours}h</div>
          <div className="tile-delta">{mockDashboardStats.studyHoursWeek}h {t('overview.thisWeek')}</div>
        </div>
        <div className="stat-tile tile-blush">
          <div className="tile-label">{t('overview.weakSubtopics')}</div>
          <div className="tile-value">{mockDashboardStats.weakSubtopics}</div>
          <div className="tile-delta">{mockDashboardStats.weakSubtopicsImprovedWeek} {t('overview.improved')}</div>
        </div>
      </div>

      <div className="overview-grid">
        <div className="card">
          <h3>{t('overview.subjectProgress')}</h3>
          <div className="chart-container chart-container-sm">
            <Bar data={chartData} options={chartOptions} />
          </div>
        </div>

        <div className="overview-side">
          <div className="card suggested-card-dark">
            <div className="suggested-eyebrow">{t('overview.suggestedNext')}</div>
            <div className="suggested-breadcrumb">{mockSuggestedNext.subject} › {mockSuggestedNext.topic}</div>
            <h3 className="suggested-title">{mockSuggestedNext.subtopic}</h3>
            <div className="suggested-meta">
              <span className={`badge badge-${mockSuggestedNext.severity.toLowerCase()}`}>{mockSuggestedNext.severity} Priority</span>
              <span className="suggested-accuracy">{mockSuggestedNext.accuracy}% {t('overview.accuracy').toLowerCase()}</span>
            </div>
            <Link to="/quiz" className="btn-cta">{t('overview.startQuiz')}</Link>
          </div>

          <div className="card">
            <h3>{t('overview.studyStreak')}</h3>
            <div className="streak-row">
              {mockStudyStreak.map((d, idx) => (
                <div className="streak-day" key={idx}>
                  <div className={`streak-box ${d.done ? 'done' : ''}`}>{d.done ? 'Y' : ''}</div>
                  <div className="streak-label">{d.day}</div>
                </div>
              ))}
            </div>
            <p className="streak-message">{streakCount}-{t('overview.streakMessage')}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row-between">
          <h3>{t('overview.topWeakAreas')}</h3>
          <Link to="/learning-path" className="btn-small">{t('overview.viewFullPath')}</Link>
        </div>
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
            {mockWeaknesses.map((w) => (
              <tr key={w.id}>
                <td>{w.subject}</td>
                <td>{w.topic}</td>
                <td>{w.subtopic}</td>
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
                <td>{w.hours}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

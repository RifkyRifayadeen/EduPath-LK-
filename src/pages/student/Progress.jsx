import { useEffect, useState } from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export default function Progress() {
  const { t } = useLanguage()
  const [history, setHistory] = useState({ weeks: [], subjects: [] })
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getProgressHistory(), api.getProgress()])
      .then(([h, p]) => { setHistory(h); setProgress(p) })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const hasData = history.weeks.length > 0 && history.subjects.length > 0

  const chartData = {
    labels: history.weeks,
    datasets: history.subjects.map((s) => ({
      label: s.subject,
      data: s.data,
      borderColor: s.color,
      backgroundColor: s.color,
      tension: 0.3,
      pointRadius: 4,
      spanGaps: true,
    })),
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', align: 'end', labels: { boxWidth: 12, boxHeight: 12 } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}%` } },
    },
    scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` } } },
  }

  // Real achievements, derived from actual quiz activity — no fabricated badges.
  const quizzesTaken = progress?.quizzesTaken ?? 0
  const achievements = [
    { id: 'first-quiz', title: 'First Steps', description: 'Complete your first quiz', earned: quizzesTaken >= 1 },
    { id: 'five-quizzes', title: 'Building Momentum', description: 'Complete 5 quizzes', earned: quizzesTaken >= 5 },
    { id: 'strong-accuracy', title: 'Sharp Mind', description: 'Reach 75%+ average accuracy', earned: (progress?.avgAccuracy ?? 0) >= 75 },
    { id: 'ten-quizzes', title: 'Dedicated Learner', description: 'Complete 10 quizzes', earned: quizzesTaken >= 10 },
  ]
  const earnedCount = achievements.filter((a) => a.earned).length

  return (
    <div>
      <h2>{t('progress.title')}</h2>
      <p className="muted progress-subtitle">{t('progress.subtitle')}</p>

      <div className="card">
        <h3>{t('progress.chartTitle')}</h3>
        <p className="muted chart-subtitle">{t('progress.chartSubtitle')}</p>
        {hasData ? (
          <div className="chart-container">
            <Line data={chartData} options={chartOptions} />
          </div>
        ) : (
          <p className="muted">Take a few quizzes across different weeks to see your progress trend here.</p>
        )}
      </div>

      {hasData && (
        <div className="subject-score-row">
          {history.subjects.map((s) => {
            const validData = s.data.filter((v) => v !== null)
            const latest = validData[validData.length - 1] ?? 0
            const first = validData[0] ?? 0
            const delta = latest - first
            const status = latest >= 75 ? t('progress.onTrack') : t('progress.improving')
            return (
              <div className="card subject-score-card" key={s.subject}>
                <h4>{s.subject}</h4>
                <div className="subject-score-value" style={{ color: s.color }}>
                  {latest}% <span className="subject-score-delta">{delta >= 0 ? '+' : ''}{delta}% {t('progress.fromWeek1')}</span>
                </div>
                <div className="inline-progress-track subject-score-track">
                  <div className="inline-progress-fill" style={{ width: `${latest}%`, background: s.color }} />
                </div>
                <div className="subject-score-status">{status.toUpperCase()}</div>
              </div>
            )
          })}
        </div>
      )}

      <div className="card">
        <div className="row-between">
          <h3>{t('progress.achievements')}</h3>
          <span className="muted">{earnedCount}/{achievements.length} {t('progress.earned')}</span>
        </div>
        <div className="achievement-grid-v2">
          {achievements.map((a) => (
            <div className={`achievement-card-v2 ${a.earned ? 'earned' : 'locked'}`} key={a.id}>
              <div className="achievement-title-v2">{a.title}</div>
              <div className="achievement-desc-v2">{a.description}</div>
              <div className="achievement-status-v2">{a.earned ? t('progress.earnedLabel') : t('progress.lockedLabel')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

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
import { mockAchievements, mockProgressHistory } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export default function Progress() {
  const { t } = useLanguage()

  const chartData = {
    labels: mockProgressHistory.weeks,
    datasets: mockProgressHistory.subjects.map((s) => ({
      label: s.subject,
      data: s.data,
      borderColor: s.color,
      backgroundColor: s.color,
      tension: 0.3,
      pointRadius: 4,
    })),
  }

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top', align: 'end', labels: { boxWidth: 12, boxHeight: 12 } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw}%` } },
    },
    scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` } } },
  }

  const earnedCount = mockAchievements.filter((a) => a.earned).length

  return (
    <div>
      <h2>{t('progress.title')}</h2>
      <p className="muted progress-subtitle">{t('progress.subtitle')}</p>

      <div className="card">
        <h3>{t('progress.chartTitle')}</h3>
        <p className="muted chart-subtitle">{t('progress.chartSubtitle')}</p>
        <Line data={chartData} options={chartOptions} />
      </div>

      <div className="subject-score-row">
        {mockProgressHistory.subjects.map((s) => {
          const latest = s.data[s.data.length - 1]
          const delta = latest - s.data[0]
          const status = latest >= 75 ? t('progress.onTrack') : t('progress.improving')
          return (
            <div className="card subject-score-card" key={s.subject}>
              <h4>{s.subject}</h4>
              <div className="subject-score-value" style={{ color: s.color }}>
                {latest}% <span className="subject-score-delta">↑ +{delta}% {t('progress.fromWeek1')}</span>
              </div>
              <div className="inline-progress-track subject-score-track">
                <div className="inline-progress-fill" style={{ width: `${latest}%`, background: s.color }} />
              </div>
              <div className="subject-score-status">{status.toUpperCase()}</div>
            </div>
          )
        })}
      </div>

      <div className="card">
        <div className="row-between">
          <h3>{t('progress.achievements')}</h3>
          <span className="muted">{earnedCount}/{mockAchievements.length} {t('progress.earned')}</span>
        </div>
        <div className="achievement-grid-v2">
          {mockAchievements.map((a) => (
            <div className={`achievement-card-v2 ${a.earned ? 'earned' : 'locked'}`} key={a.id}>
              <div className="achievement-icon-v2">{a.earned ? a.icon : '🔒'}</div>
              <div className="achievement-title-v2">{a.title}</div>
              <div className="achievement-desc-v2">{a.description}</div>
              <div className="achievement-status-v2">{a.earned ? `✓ ${t('progress.earnedLabel')}` : t('progress.lockedLabel')}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

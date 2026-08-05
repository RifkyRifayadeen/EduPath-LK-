import { mockSubjectTrends } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

// O/L grading bands (Sri Lanka): A >=75, B 65-74, C 55-64, S 35-54, W <35
function gradeBand(score) {
  if (score >= 75) return 'A'
  if (score >= 65) return 'B'
  if (score >= 55) return 'C'
  if (score >= 35) return 'S'
  return 'W'
}

// Simple linear extrapolation from the score history: slope * (steps ahead) + latest score
function predictNextScore(history) {
  const n = history.length
  const avgStep = (history[n - 1] - history[0]) / (n - 1)
  const predicted = history[n - 1] + avgStep * 2 // project 2 attempts ahead
  return Math.max(0, Math.min(100, Math.round(predicted)))
}

function trendDirection(history) {
  const delta = history[history.length - 1] - history[0]
  if (delta > 3) return 'improving'
  if (delta < -3) return 'declining'
  return 'onTrack'
}

export default function Predictions() {
  const { t } = useLanguage()

  const rows = mockSubjectTrends.map((s) => {
    const predicted = predictNextScore(s.history)
    const grade = gradeBand(predicted)
    const direction = trendDirection(s.history)
    const atRisk = direction === 'declining' || grade === 'W' || grade === 'S'
    return { ...s, predicted, grade, direction, atRisk }
  })

  const atRiskCount = rows.filter((r) => r.atRisk).length

  return (
    <div>
      <div className="card">
        <h2>{t('predictions.title')}</h2>
        <p className="muted">{t('predictions.subtitle')}</p>
      </div>

      <div className={`card risk-banner ${atRiskCount > 0 ? 'risk-warning' : 'risk-ok'}`}>
        {atRiskCount > 0
          ? `⚠ ${atRiskCount} ${t('predictions.atRiskBanner')}`
          : `✓ ${t('predictions.noRisk')}`}
      </div>

      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('common.subject')}</th>
              <th>{t('predictions.predictedGrade')}</th>
              <th>{t('predictions.trend')}</th>
              <th>{t('predictions.atRisk')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.subject}>
                <td>{r.subject}</td>
                <td><span className="grade-pill">{r.grade}</span> ({r.predicted}%)</td>
                <td>
                  <span className={`badge badge-${r.direction === 'declining' ? 'high' : r.direction === 'improving' ? 'low' : 'medium'}`}>
                    {t(`predictions.${r.direction}`)}
                  </span>
                </td>
                <td>{r.atRisk ? '⚠️' : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

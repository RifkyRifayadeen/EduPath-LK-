import { useEffect, useState } from 'react'
import { api } from '../../api'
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
  if (n === 1) return history[0]
  const avgStep = (history[n - 1] - history[0]) / (n - 1)
  const predicted = history[n - 1] + avgStep * 2 // project 2 attempts ahead
  return Math.max(0, Math.min(100, Math.round(predicted)))
}

function trendDirection(history) {
  if (history.length < 2) return 'onTrack'
  const delta = history[history.length - 1] - history[0]
  if (delta > 3) return 'improving'
  if (delta < -3) return 'declining'
  return 'onTrack'
}

export default function Predictions() {
  const { t } = useLanguage()
  const [history, setHistory] = useState({ subjects: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getProgressHistory().then(setHistory).catch((err) => setError(err.message)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const rows = history.subjects
    .map((s) => {
      const validHistory = s.data.filter((v) => v !== null)
      if (validHistory.length === 0) return null
      const predicted = predictNextScore(validHistory)
      const grade = gradeBand(predicted)
      const direction = trendDirection(validHistory)
      const atRisk = direction === 'declining' || grade === 'W' || grade === 'S'
      return { subject: s.subject, predicted, grade, direction, atRisk }
    })
    .filter(Boolean)

  const atRiskCount = rows.filter((r) => r.atRisk).length

  return (
    <div>
      <div className="card">
        <h2>{t('predictions.title')}</h2>
        <p className="muted">{t('predictions.subtitle')}</p>
      </div>

      {rows.length === 0 ? (
        <div className="card">
          <p className="muted">Not enough quiz history yet to predict grades — take a few more quizzes.</p>
        </div>
      ) : (
        <>
          <div className={`card risk-banner ${atRiskCount > 0 ? 'risk-warning' : 'risk-ok'}`}>
            {atRiskCount > 0
              ? `${atRiskCount} ${t('predictions.atRiskBanner')}`
              : t('predictions.noRisk')}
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
                    <td>{r.atRisk ? 'Yes' : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

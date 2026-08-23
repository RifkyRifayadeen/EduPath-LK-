import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

function progressColor(value) {
  if (value < 50) return '#ef4444'
  if (value < 75) return '#f59e0b'
  return '#10b981'
}

function initialsOf(name) {
  return (name || '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
}

function mostCommon(values) {
  const counts = {}
  values.forEach((v) => { counts[v] = (counts[v] || 0) + 1 })
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'
}

export default function StudentPerformance() {
  const { t } = useLanguage()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getStudents().then(setStudents).catch((err) => setError(err.message)).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const activeCount = students.filter((s) => s.status === 'active').length
  const platformAvg = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.avgProgress, 0) / students.length)
    : 0
  const mostWeakSubject = mostCommon(students.flatMap((s) => s.weakSubjects))

  return (
    <div>
      <h2>{t('studentPerf.title')}</h2>
      <p className="muted student-perf-subtitle">{t('studentPerf.subtitle')}</p>

      <div className="stat-tiles stat-tiles-3">
        <div className="stat-tile tile-mint">
          <div className="tile-label">{t('studentPerf.activeStudents')}</div>
          <div className="tile-value">{activeCount}</div>
        </div>
        <div className="stat-tile tile-cream">
          <div className="tile-label">{t('studentPerf.platformAvgProgress')}</div>
          <div className="tile-value">{platformAvg}%</div>
        </div>
        <div className="stat-tile tile-blush">
          <div className="tile-label">{t('studentPerf.mostWeakSubject')}</div>
          <div className="tile-value tile-value-text">{mostWeakSubject}</div>
        </div>
      </div>

      <div className="student-perf-list">
        {students.map((s) => (
          <div className="card student-perf-row" key={s.id}>
            <div className="student-perf-left">
              <div className="avatar-circle">{initialsOf(s.fullName)}</div>
              <div>
                <div className="student-perf-name">{s.fullName}</div>
                <div className="muted student-perf-contact">
                  {s.email} · {s.grade || '—'} · {s.school || '—'}
                </div>
                <div className="student-perf-weak">
                  <span className="student-perf-weak-label">{t('studentPerf.weakSubjects')}</span>
                  {s.weakSubjects.length === 0 && <span className="muted">None yet</span>}
                  {s.weakSubjects.map((w) => (
                    <span className="badge badge-pastpaper" key={w}>{w}</span>
                  ))}
                </div>
              </div>
            </div>

            <div className="student-perf-right">
              <div className="student-perf-meta">
                <span className="muted">{languageOptions.find((l) => l.code === s.language)?.label}</span>
                <span className="status-pill">{s.status}</span>
              </div>
              <div className="student-perf-progress">
                <div className="row-between">
                  <span className="student-perf-progress-label">{t('studentPerf.avgProgress')}</span>
                  <span className="student-perf-progress-value" style={{ color: progressColor(s.avgProgress) }}>
                    {s.avgProgress}%
                  </span>
                </div>
                <div className="inline-progress-track student-perf-track">
                  <div
                    className="inline-progress-fill"
                    style={{ width: `${s.avgProgress}%`, background: progressColor(s.avgProgress) }}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
        {students.length === 0 && <p className="muted">No students have registered yet.</p>}
      </div>
    </div>
  )
}

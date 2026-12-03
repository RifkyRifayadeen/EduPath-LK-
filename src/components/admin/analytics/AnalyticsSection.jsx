import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../../api'
import { PRESETS, formatDay, formatSpan, rangeFor, rangeProblem, toDay } from './dates'
import QuestionBank from './QuestionBank'
import PeriodReport from './PeriodReport'
import './analytics.css'

const GROUPS = [['day', 'Day'], ['week', 'Week'], ['month', 'Month']]
const AUTO_REFRESH = 5 * 60 * 1000 // while the page is on screen
const STALE = 60 * 1000 // when the admin comes back to the tab

function describe(error) {
  if (error.status === 404) return 'The server does not have analytics yet. Restart the backend (npm start), then press Refresh.'
  if (!error.status) return 'Could not reach the server. Check that the backend is running.'
  return error.message
}

// Admin dashboard analytics. Every number comes from GET /api/admin/analytics.
export default function AnalyticsSection() {
  const [preset, setPreset] = useState('30d')
  const [custom, setCustom] = useState({ from: '', to: '' })
  const [groupBy, setGroupBy] = useState('auto')
  const [report, setReport] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const newest = useRef(0) // only the answer to the newest request is shown
  const requestedAt = useRef(0)

  const dates = rangeFor(preset, custom)
  const problem = rangeProblem(dates)
  const oneDay = !problem && dates.from === dates.to

  const load = useCallback(() => {
    const range = rangeFor(preset, custom)
    if (rangeProblem(range)) return
    const ticket = ++newest.current
    requestedAt.current = Date.now()
    setBusy(true)
    api.getAnalytics({ ...range, interval: range.from === range.to ? 'hour' : groupBy, tz: -new Date().getTimezoneOffset() })
      .then((data) => {
        if (ticket !== newest.current) return
        setReport(data)
        setUpdatedAt(new Date())
        setError('')
      })
      .catch((err) => { if (ticket === newest.current) setError(describe(err)) })
      .finally(() => { if (ticket === newest.current) setBusy(false) })
  }, [preset, custom, groupBy])

  useEffect(() => { load() }, [load])

  // New quizzes appear without reloading the page.
  useEffect(() => {
    const refreshIfOlderThan = (age) => {
      if (document.visibilityState === 'visible' && Date.now() - requestedAt.current >= age) load()
    }
    const comeBack = () => refreshIfOlderThan(STALE)
    const timer = setInterval(() => refreshIfOlderThan(AUTO_REFRESH), 30 * 1000)
    document.addEventListener('visibilitychange', comeBack)
    window.addEventListener('focus', comeBack)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', comeBack)
      window.removeEventListener('focus', comeBack)
    }
  }, [load])

  function choose(id) {
    if (id === 'custom' && preset !== 'custom') setCustom(rangeFor(preset, custom))
    setPreset(id)
    setGroupBy('auto')
  }

  const range = report?.range

  return (
    <section className="an-root" aria-label="Analytics">
      <div className="an-head">
        <h3 className="an-group">Students and question bank <small>All records, as of now</small></h3>
        <div className="an-refresh">
          {updatedAt && <span className="muted">Updated {updatedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>}
          <button type="button" className="btn-secondary-outline" onClick={load} disabled={busy || !!problem}>
            {busy ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {error && <div className="an-banner an-error" role="alert">{error}</div>}
      {!report && !error && <div className="card">Loading analytics...</div>}

      {report && (
        <div className={busy ? 'an-body an-busy' : 'an-body'}>
          <QuestionBank report={report} />
        </div>
      )}

      {(report || error) && (
        <>
          <h3 className="an-group">Activity and performance <small>For the dates chosen below</small></h3>
          <div className="an-toolbar">
            <div className="an-filter" role="group" aria-label="Dates">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" className={`filter-chip${preset === p.id ? ' active' : ''}`}
                  aria-pressed={preset === p.id} onClick={() => choose(p.id)}>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="an-filter" role="group" aria-label="Group the time charts by">
              <span className="an-filter-label">Group by</span>
              {oneDay ? <span className="filter-chip active an-static">Hour</span> : GROUPS.map(([id, label]) => {
                const active = (groupBy === 'auto' ? range?.interval : groupBy) === id
                return (
                  <button key={id} type="button" className={`filter-chip${active ? ' active' : ''}`}
                    aria-pressed={active} onClick={() => setGroupBy(id)}>
                    {label}
                  </button>
                )
              })}
            </div>
            {preset === 'custom' && (
              <div className="an-dates">
                <label>From
                  <input type="date" value={custom.from} max={custom.to || toDay(new Date())}
                    onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
                </label>
                <label>To
                  <input type="date" value={custom.to} min={custom.from} max={toDay(new Date())}
                    onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
                </label>
              </div>
            )}
          </div>
          {problem && <div className="an-banner an-error" role="alert">{problem}</div>}
        </>
      )}

      {report && (
        <div className={busy ? 'an-body an-busy' : 'an-body'} aria-busy={busy}>
          <p className="an-range">
            Showing {formatSpan(range.from, range.to)}. Changes are compared with {formatSpan(range.previousFrom, range.previousTo)}.
          </p>
          {!report.summary.current.quizzes && (
            <div className="an-banner an-info">
              No quizzes were taken in these dates.
              {report.lastQuizAt && ` The most recent quiz was on ${formatDay(toDay(new Date(report.lastQuizAt)))}.`}
            </div>
          )}
          <PeriodReport report={report} />
        </div>
      )}
    </section>
  )
}

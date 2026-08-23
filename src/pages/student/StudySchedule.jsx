import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

const DAY_FULL = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }
const DAY_COLOR = {
  Mon: '#14b8a6', Tue: '#7c3aed', Wed: '#f59e0b', Thu: '#14b8a6',
  Fri: '#ef4444', Sat: '#ec4899', Sun: '#6b7280',
}

export default function StudySchedule() {
  const { t } = useLanguage()
  const [days, setDays] = useState([])
  const [week, setWeek] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getStudySchedule()
      .then((data) => { setDays(data.days || []); setWeek(data.week || '') })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const weekTotal = days.reduce((sum, d) => sum + (d.hours || 0), 0)
  const maxDayTotal = Math.max(...days.map((d) => d.hours || 0), 1)
  const activeDays = days.filter((d) => d.subtopicName)

  return (
    <div>
      <h2>{t('schedule.title')}</h2>
      <p className="muted schedule-subtitle">{t('schedule.subtitle')} {week && `(Week ${week})`}</p>

      {activeDays.length === 0 ? (
        <div className="card">
          <p className="muted">No study schedule yet — complete a quiz and the AI engine will build your weekly plan here.</p>
        </div>
      ) : (
        <>
          <div className="card">
            <div className="week-bar-row">
              <div className="week-total-box">
                <div className="tile-label">{t('schedule.totalThisWeek')}</div>
                <div className="week-total-value">{weekTotal}h</div>
              </div>
              <div className="week-bars">
                {days.map((d) => {
                  const heightPct = maxDayTotal ? Math.max((d.hours / maxDayTotal) * 100, 8) : 8
                  return (
                    <div className="week-bar-col" key={d.day}>
                      <div className="week-bar-hours">{d.hours}h</div>
                      <div className="week-bar" style={{ height: `${heightPct}px`, background: DAY_COLOR[d.day] }} />
                      <div className="week-bar-label">{d.day}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="card">
            <h3>{t('schedule.fullScheduleTable')}</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('schedule.day')}</th>
                  <th>{t('common.subtopic')}</th>
                  <th>Hours</th>
                  <th>Done</th>
                </tr>
              </thead>
              <tbody>
                {activeDays.map((d, idx) => (
                  <tr key={idx}>
                    <td><span className="day-abbr" style={{ color: DAY_COLOR[d.day] }}>{DAY_FULL[d.day] || d.day}</span></td>
                    <td>{d.subtopicName}</td>
                    <td className="hours-cell">{d.hours}h</td>
                    <td>{d.completed ? 'Yes' : 'No'}</td>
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

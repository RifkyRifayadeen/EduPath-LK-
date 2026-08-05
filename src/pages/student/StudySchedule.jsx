import { mockStudySchedule } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const DAY_SHORT = { Monday: 'Mo', Tuesday: 'Tu', Wednesday: 'We', Thursday: 'Th', Friday: 'Fr', Saturday: 'Sa', Sunday: 'Su' }
const DAY_ABBR = { Monday: 'MON', Tuesday: 'TUE', Wednesday: 'WED', Thursday: 'THU', Friday: 'FRI', Saturday: 'SAT', Sunday: 'SUN' }
const DAY_COLOR = {
  Monday: '#14b8a6', Tuesday: '#7c3aed', Wednesday: '#f59e0b', Thursday: '#14b8a6',
  Friday: '#ef4444', Saturday: '#ec4899', Sunday: '#6b7280',
}
const SUBJECT_COLOR = {
  Mathematics: '#14b8a6', Science: '#7c3aed', English: '#f59e0b',
  History: '#ef4444', Sinhala: '#ec4899', Revision: '#6b7280',
}

function dayTotal(day) {
  return mockStudySchedule.filter((s) => s.day === day).reduce((sum, s) => sum + s.hours, 0)
}

export default function StudySchedule() {
  const { t } = useLanguage()

  const weekTotal = mockStudySchedule.reduce((sum, s) => sum + s.hours, 0)
  const maxDayTotal = Math.max(...DAYS.map(dayTotal))

  return (
    <div>
      <h2>{t('schedule.title')}</h2>
      <p className="muted schedule-subtitle">{t('schedule.subtitle')}</p>

      <div className="card">
        <div className="week-bar-row">
          <div className="week-total-box">
            <div className="tile-label">{t('schedule.totalThisWeek')}</div>
            <div className="week-total-value">{weekTotal}h</div>
          </div>
          <div className="week-bars">
            {DAYS.map((day) => {
              const total = dayTotal(day)
              const heightPct = maxDayTotal ? Math.max((total / maxDayTotal) * 100, 8) : 8
              return (
                <div className="week-bar-col" key={day}>
                  <div className="week-bar-hours">{total}h</div>
                  <div
                    className="week-bar"
                    style={{ height: `${heightPct}px`, background: DAY_COLOR[day] }}
                  />
                  <div className="week-bar-label">{DAY_SHORT[day]}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="schedule-day-grid">
        {DAYS.map((day) => {
          const items = mockStudySchedule.filter((s) => s.day === day)
          if (items.length === 0) return null
          return (
            <div className="card day-card" key={day}>
              <div className="day-card-header" style={{ background: `${DAY_COLOR[day]}1a`, color: DAY_COLOR[day] }}>
                <span>{day}</span>
                <span className="muted">{dayTotal(day)}h {t('schedule.total')}</span>
              </div>
              {items.map((s, idx) => (
                <div className="day-item" key={idx} style={{ borderLeftColor: SUBJECT_COLOR[s.subject] || '#6b7280' }}>
                  <div>
                    <div className="day-item-title">{s.subtopic}</div>
                    <div className="muted">{s.subject} · {s.topic}</div>
                  </div>
                  <div className="day-item-hours">{s.hours}h</div>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      <div className="card">
        <h3>{t('schedule.fullScheduleTable')}</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('schedule.day')}</th>
              <th>{t('common.subject')}</th>
              <th>{t('common.topic')}</th>
              <th>{t('common.subtopic')}</th>
              <th>Hours</th>
            </tr>
          </thead>
          <tbody>
            {mockStudySchedule.map((s, idx) => (
              <tr key={idx}>
                <td><span className="day-abbr" style={{ color: DAY_COLOR[s.day] }}>{DAY_ABBR[s.day]}</span></td>
                <td>{s.subject}</td>
                <td>{s.topic}</td>
                <td>{s.subtopic}</td>
                <td className="hours-cell">{s.hours}h</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

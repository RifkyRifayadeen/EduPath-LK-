import { useState } from 'react'
import { Doughnut } from 'react-chartjs-2'
import { doughnutOptions, share } from './charts'

// columns: [{ label, number }]; rows: arrays in the same order. Long lists scroll unless `full`.
export function DataTable({ columns, rows, full }) {
  return (
    <div className={full ? 'an-table-scroll an-full' : 'an-table-scroll'}>
      <table className="data-table an-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.label} className={c.number ? 'an-num' : undefined}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>{row.map((cell, j) => <td key={columns[j].label} className={columns[j].number ? 'an-num' : undefined}>{cell}</td>)}</tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={columns.length} className="muted">Nothing to list.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

// A card holding one chart. `table` gives the same numbers as a table; `empty` replaces the chart.
export function ChartCard({ title, note, table, empty, footnote, wide, children }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <div className={`card an-card${wide ? ' an-wide' : ''}`}>
      <div className="an-card-head">
        <div>
          <h4>{title}</h4>
          {note && <p className="an-card-note">{note}</p>}
        </div>
        {table && (
          <button type="button" className="btn-small" onClick={() => setAsTable((v) => !v)}>
            {asTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      {asTable ? <DataTable {...table} /> : empty ? <p className="an-empty">{empty}</p> : children}
      {footnote && <p className="an-footnote">{footnote}</p>}
    </div>
  )
}

// A ring with the total in the middle and every part listed with its number beside it.
export function Donut({ items, unit }) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  return (
    <div className="an-donut">
      <div className="an-donut-plot">
        <Doughnut
          aria-label={items.map((i) => `${i.label}: ${i.value}`).join(', ')}
          data={{
            labels: items.map((i) => i.label),
            datasets: [{ data: items.map((i) => i.value), backgroundColor: items.map((i) => i.color), borderColor: '#fff', borderWidth: 2 }],
          }}
          options={doughnutOptions(total)}
        />
        <div className="an-donut-total"><strong>{total}</strong><span>{unit}</span></div>
      </div>
      <ul className="an-legend">
        {items.map((item) => (
          <li key={item.label}>
            <span className="an-swatch" style={{ background: item.color }} />
            <span>{item.label}</span>
            <span className="an-count">{item.value}</span>
            <span className="an-share">{share(item.value, total)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Tile({ tone, label, value, children }) {
  return (
    <div className={`stat-tile tile-${tone}`}>
      <div className="tile-label">{label}</div>
      <div className="tile-value">{value}</div>
      <div className="tile-delta">{children}</div>
    </div>
  )
}

// How a number moved compared with the days just before. `points` marks a change in a percentage.
export function Change({ now, before, points, than }) {
  if (now === null) return <span>No quizzes in these dates</span>
  if (before === null) return <span>Nothing to compare with</span>
  const difference = now - before
  if (difference === 0) return <span>Same as {than}</span>
  const size = Math.abs(difference)
  return (
    <span>
      <span className={difference > 0 ? 'an-up' : 'an-down'}>
        {difference > 0 ? '+' : '−'}{size}{points ? (size === 1 ? ' point' : ' points') : ''}
      </span> compared with {than}
    </span>
  )
}

// Date filter choices and date wording for the admin analytics. Days are the admin's own calendar days.
const pad = (n) => String(n).padStart(2, '0')

export const toDay = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

function daysAgo(count) {
  const date = new Date()
  date.setDate(date.getDate() - count)
  return toDay(date)
}

export const PRESETS = [
  { id: 'today', label: 'Today', back: 0 },
  { id: '7d', label: 'Last 7 days', back: 6 },
  { id: '30d', label: 'Last 30 days', back: 29 },
  { id: 'custom', label: 'Custom range' },
]

// Worked out when it is needed, so "Today" stays right if the page is left open overnight.
export function rangeFor(preset, custom) {
  if (preset === 'custom') return custom
  const { back } = PRESETS.find((p) => p.id === preset)
  return { from: daysAgo(back), to: toDay(new Date()) }
}

export function rangeProblem({ from, to }) {
  if (!from || !to) return 'Choose a start date and an end date.'
  if (from > to) return 'The start date is after the end date.'
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000 + 1
  if (days > 1096) return 'Choose a range of 3 years or less.'
  return ''
}

const LONG = { day: 'numeric', month: 'short', year: 'numeric' }
const SHORT = { day: 'numeric', month: 'short' }

export const formatDay = (day, options = LONG) => new Date(`${day}T00:00:00`).toLocaleDateString('en-GB', options)

export function formatSpan(from, to) {
  if (from === to) return formatDay(from)
  return `${formatDay(from, from.slice(0, 4) === to.slice(0, 4) ? SHORT : LONG)} – ${formatDay(to)}`
}

// Short text under a time chart.
export function bucketLabel(bucket, interval) {
  if (interval === 'hour') return `${pad(bucket.hour)}:00`
  if (interval === 'month') return formatDay(bucket.from, { month: 'short', year: 'numeric' })
  return formatDay(bucket.from, SHORT)
}

// Full text in a tooltip or table.
export function bucketTitle(bucket, interval) {
  if (interval === 'hour') return `${formatDay(bucket.from)}, ${pad(bucket.hour)}:00 – ${pad(bucket.hour)}:59`
  if (interval === 'day') return formatDay(bucket.from, { weekday: 'short', ...LONG })
  return formatSpan(bucket.from, bucket.to)
}

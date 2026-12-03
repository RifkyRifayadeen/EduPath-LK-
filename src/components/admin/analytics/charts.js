// Shared Chart.js setup and styling for the admin analytics.
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip)

// Pairs used together were checked for colour-blind readers.
export const COLORS = {
  primary: '#4f46e5',
  second: '#ea580c',
  teal: '#0d9488',
  amber: '#d97706',
  gray: '#9ca3af',
  fail: '#d03b3b',
  grid: '#eef0f4',
  axis: '#d1d5db',
  muted: '#6b7280',
  text: '#1f2937',
}

// A grade keeps its colour in every chart.
export const GRADE_COLORS = { 'Grade 10': COLORS.primary, 'Grade 11': COLORS.teal, 'Not set': COLORS.gray }

const FONT = { family: "'Segoe UI', system-ui, sans-serif", size: 12 }

const TOOLTIP = {
  backgroundColor: '#111827',
  titleFont: { ...FONT, weight: '600' },
  bodyFont: FONT,
  footerFont: { ...FONT, weight: 'normal' },
  padding: 10,
  cornerRadius: 6,
  boxPadding: 4,
  usePointStyle: true,
}

const LEGEND = {
  position: 'top',
  align: 'start',
  labels: { color: COLORS.text, font: FONT, usePointStyle: true, boxWidth: 8, boxHeight: 8, padding: 14 },
}

const TICKS = { color: COLORS.muted, font: FONT }
const GRID = { color: COLORS.grid, drawTicks: false }
const COUNT_AXIS = { beginAtZero: true, suggestedMax: 4, ticks: { ...TICKS, precision: 0, padding: 6 }, grid: GRID, border: { display: false } }
const PERCENT_AXIS = { min: 0, max: 100, ticks: { ...TICKS, stepSize: 25, padding: 6, callback: (v) => `${v}%` }, grid: GRID, border: { display: false } }
const NAME_AXIS = { ticks: { ...TICKS, maxRotation: 0, autoSkip: true, autoSkipPadding: 12 }, grid: { display: false }, border: { color: COLORS.axis } }

// Long subject names are shortened on the axis; the tooltip and table show them in full.
const SUBJECT_AXIS = {
  ...NAME_AXIS,
  ticks: {
    ...TICKS,
    color: COLORS.text,
    autoSkip: false,
    callback(value) {
      const name = this.getLabelForValue(value)
      const room = this.chart.width < 480 ? 16 : 34
      return name.length > room ? `${name.slice(0, room - 1)}…` : name
    },
  },
}

// A thin vertical line that follows the pointer on time charts.
export const crosshair = {
  id: 'analyticsCrosshair',
  beforeDatasetsDraw(chart) {
    const [active] = chart.tooltip?.getActiveElements() || []
    if (!active) return
    const { ctx, chartArea } = chart
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(active.element.x, chartArea.top)
    ctx.lineTo(active.element.x, chartArea.bottom)
    ctx.lineWidth = 1
    ctx.strokeStyle = COLORS.axis
    ctx.stroke()
    ctx.restore()
  },
}

// Writes the number at the end of each bar, for charts with a single series.
export const barValues = {
  id: 'analyticsBarValues',
  afterDatasetsDraw(chart) {
    const sideways = chart.options.indexAxis === 'y'
    const { ctx } = chart
    ctx.save()
    ctx.font = `600 12px ${FONT.family}`
    ctx.fillStyle = COLORS.text
    ctx.textAlign = sideways ? 'left' : 'center'
    ctx.textBaseline = sideways ? 'middle' : 'bottom'
    chart.getDatasetMeta(0).data.forEach((bar, i) => {
      const value = chart.data.datasets[0].data[i]
      if (sideways) ctx.fillText(value, bar.x + 6, bar.y)
      else ctx.fillText(value, bar.x, bar.y - 3)
    })
    ctx.restore()
  },
}

export function lineSet(label, data, color, { area = false, points = true } = {}) {
  return {
    label,
    data,
    borderColor: color,
    backgroundColor: area ? `${color}1a` : color,
    fill: area ? 'origin' : false,
    borderWidth: 2,
    borderCapStyle: 'round',
    borderJoinStyle: 'round',
    cubicInterpolationMode: 'monotone',
    pointBackgroundColor: color,
    pointBorderColor: '#fff',
    pointBorderWidth: 2,
    pointRadius: points ? 4 : 0,
    pointHoverRadius: 5,
    pointHitRadius: 12,
    clip: 8, // dots at 0% or 100% are not cut in half
    spanGaps: true,
  }
}

export function barSet(label, data, color, extra = {}) {
  return { label, data, backgroundColor: color, maxBarThickness: 24, borderRadius: 4, ...extra }
}

// A 2px white gap between bars that touch.
export const SIDE_BY_SIDE = { borderColor: '#fff', borderWidth: { left: 1, right: 1 } }
export const SIDE_BY_SIDE_FLAT = { borderColor: '#fff', borderWidth: { top: 1, bottom: 1 } }

export function timeOptions({ titles, percent = false, legend = true, footer }) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: legend ? 0 : 6, right: 6 } },
    plugins: {
      legend: legend ? LEGEND : { display: false },
      tooltip: {
        ...TOOLTIP,
        callbacks: {
          title: (items) => titles[items[0].dataIndex],
          label: (item) => ` ${item.dataset.label}: ${item.parsed.y}${percent ? '%' : ''}`,
          footer: footer ? (items) => footer(items[0].dataIndex) : undefined,
        },
      },
    },
    scales: { x: NAME_AXIS, y: percent ? PERCENT_AXIS : COUNT_AXIS },
  }
}

export function barOptions({ sideways = false, percent = false, legend = false, stacked = false, everyLabel = false, titles, footer } = {}) {
  const values = percent ? PERCENT_AXIS : COUNT_AXIS
  const names = everyLabel ? { ...NAME_AXIS, ticks: { ...NAME_AXIS.ticks, autoSkip: false } } : NAME_AXIS
  const callbacks = {
    label: (item) => ` ${item.dataset.label}: ${sideways ? item.parsed.x : item.parsed.y}${percent ? '%' : ''}`,
  }
  if (titles) callbacks.title = (items) => titles[items[0].dataIndex]
  if (footer) callbacks.footer = (items) => footer(items[0].dataIndex)
  return {
    indexAxis: sideways ? 'y' : 'x',
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false, axis: sideways ? 'y' : 'x' },
    layout: { padding: { right: sideways ? 30 : 0, top: sideways || legend ? 0 : 18 } },
    plugins: { legend: legend ? LEGEND : { display: false }, tooltip: { ...TOOLTIP, callbacks } },
    scales: sideways
      ? { x: { ...values, stacked }, y: { ...SUBJECT_AXIS, stacked } }
      : { x: { ...names, stacked }, y: { ...values, stacked } },
  }
}

export const share = (part, whole) => (whole ? Math.round((part * 100) / whole) : 0)

export function doughnutOptions(total) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: {
      legend: { display: false },
      tooltip: { ...TOOLTIP, callbacks: { label: (item) => ` ${item.parsed} (${share(item.parsed, total)}%)` } },
    },
  }
}

// Height for a chart with one row per subject.
export const rowsHeight = (rows, series = 1) => Math.max(180, rows * (series * 18 + 18) + 60)

import { useEffect, useState } from 'react'
import { colorFor } from './format'

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const DURATION_MS = 1200

// Counts from 0 to the target. The timer also finishes it if the tab is hidden.
function useCountUp(target) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (target === null) return undefined
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setValue(target)
      return undefined
    }
    let frame
    const startedAt = performance.now()
    const tick = (now) => {
      const progress = Math.min(1, Math.max(0, (now - startedAt) / DURATION_MS))
      setValue(Math.round(target * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    const finish = setTimeout(() => setValue(target), DURATION_MS + 300)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(finish)
    }
  }, [target])

  return target === null ? null : value
}

// A circular (donut) chart with the percentage in the middle. Clicking it shows how it is calculated.
export default function RadialProgress({ value, label, description, active, onToggle }) {
  const shown = useCountUp(value ?? null)
  const color = colorFor(value)

  return (
    <button type="button" className={`qa-ring-card${active ? ' active' : ''}`} onClick={onToggle} aria-pressed={active}>
      <svg viewBox="0 0 120 120" className="qa-ring-svg" role="img" aria-label={`${label}: ${value ?? '—'}${value === null ? '' : '%'}`}>
        <circle cx="60" cy="60" r={RADIUS} stroke={color} strokeOpacity="0.18" />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          stroke={color}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - (shown ?? 0) / 100)}
          strokeLinecap={shown ? 'round' : 'butt'}
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="61" textAnchor="middle" dominantBaseline="middle" className="qa-ring-value">
          {shown === null ? '—' : `${shown}%`}
        </text>
      </svg>
      <span className="qa-ring-label">{label}</span>
      <span className="qa-ring-desc">{description}</span>
    </button>
  )
}

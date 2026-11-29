// Fills {name} placeholders in translated strings.
export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match)

// Performance colours: 75% or more is good, 50–74% is middling, below 50% needs work.
export const TONE_COLORS = { good: '#10b981', mid: '#f59e0b', low: '#ef4444', none: '#cbd5e1' }

export function colorFor(value) {
  if (value === null || value === undefined) return TONE_COLORS.none
  if (value >= 75) return TONE_COLORS.good
  return value >= 50 ? TONE_COLORS.mid : TONE_COLORS.low
}

const LOCALES = { en: 'en-GB', si: 'si-LK', ta: 'ta-LK' }

export const formatDate = (iso, lang) =>
  new Date(iso).toLocaleString(LOCALES[lang] || 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })

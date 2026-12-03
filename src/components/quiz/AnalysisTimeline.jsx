import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../LanguageContext'
import { fill } from './format'

// True once the element has scrolled into view, so the animation plays where it can be seen.
function useSeen() {
  const ref = useRef(null)
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (seen || !ref.current) return undefined
    const observer = new IntersectionObserver(
      (entries) => entries.some((e) => e.isIntersecting) && setSeen(true),
      { threshold: 0.1 },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [seen])

  return [ref, seen]
}

// Explains, with this quiz's real numbers, how the AI engine analysed the answers.
export default function AnalysisTimeline({ analysis, conceptName }) {
  const { t } = useLanguage()
  const [ref, seen] = useSeen()
  const { counts, points, levels, metrics, topics, gaps, nextDifficulty } = analysis

  const topicsAt = (level) => topics.filter((x) => x.level === level).length
  const concepts = [...new Set(gaps.map((g) => g.concept))]
  const conceptNames = concepts.slice(0, 4).map(conceptName).join(', ') + (concepts.length > 4 ? ', …' : '')

  const steps = [
    ['read', fill(t('qa.steps.readText'), counts)],
    ['compare', fill(t('qa.steps.compareText'), counts)],
    ['score', [
      fill(t('qa.steps.scoreText'), { ...points, overall: metrics.overall }),
      metrics.accuracy === null
        ? t('qa.how.notMeasured')
        : fill(t('qa.steps.scoreAccuracy'), { ...counts, accuracy: metrics.accuracy }),
    ].join(' ')],
    ['levels', fill(t('qa.steps.levelsText'), {
      mc: levels.medium.correct, mt: levels.medium.total, hc: levels.hard.correct, ht: levels.hard.total,
    })],
    ['topics', fill(t('qa.steps.topicsText'), {
      weak: topicsAt('weak'), improve: topicsAt('improve'), strong: topicsAt('strong'),
    })],
    ['gaps', concepts.length ? fill(t('qa.steps.gapsText'), { names: conceptNames }) : t('qa.steps.gapsNone')],
    ['recommend', fill(t('qa.steps.recommendText'), {
      level: t(`qa.difficulty.${nextDifficulty.level}`),
    })],
  ]

  return (
    <ol ref={ref} className={`qa-timeline${seen ? ' qa-play' : ''}`}>
      {steps.map(([key, text], i) => (
        <li key={key} className="qa-step" style={{ animationDelay: `${i * 0.35}s` }}>
          <span className="qa-step-dot" aria-hidden="true">{i + 1}</span>
          <div>
            <div className="qa-step-title">{t(`qa.steps.${key}`)}</div>
            <div className="qa-step-text">{text}</div>
          </div>
        </li>
      ))}
    </ol>
  )
}

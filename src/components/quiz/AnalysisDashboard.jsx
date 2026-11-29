import { useState } from 'react'
import { useLanguage } from '../../LanguageContext'
import RadialProgress from './RadialProgress'
import AnalysisTimeline from './AnalysisTimeline'
import StudyResources from './StudyResources'
import { fill, colorFor, formatDate, TONE_COLORS } from './format'

// Existing badge colours: green = strong, amber = needs improvement, red = weak.
const LEVEL_BADGE = { strong: 'badge-low', improve: 'badge-medium', weak: 'badge-high' }

function Panel({ title, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {title && <h3 className="qa-panel-title">{title}</h3>}
      {children}
    </section>
  )
}

function Bar({ value }) {
  return (
    <div className="qa-bar" aria-hidden="true">
      <div className="qa-bar-fill" style={{ width: `${value ?? 0}%`, background: colorFor(value) }} />
    </div>
  )
}

function CountChips({ counts }) {
  const { t } = useLanguage()
  return (
    <div className="qa-chips">
      {['total', 'attempted', 'correct', 'incorrect', 'skipped'].map((key) => (
        <div key={key} className={`qa-chip qa-chip-${key}`}>
          <strong>{counts[key]}</strong>
          <span>{t(`qa.counts.${key}`)}</span>
        </div>
      ))}
    </div>
  )
}

function ScoreRings({ analysis }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(null)
  const { counts, points, levels, metrics, earlierQuizzesUsed } = analysis

  const levelRing = (name) => {
    const { correct, total } = levels[name]
    return {
      key: name,
      value: metrics[name],
      description: total ? fill(t('qa.ringDesc.level'), { c: correct, t: total }) : t('qa.notTested'),
      how: total ? fill(t(`qa.how.${name}`), { c: correct, t: total }) : t('qa.how.notTested'),
    }
  }
  const answered = { c: counts.correct, t: counts.attempted }
  const rings = [
    { key: 'overall', value: metrics.overall, description: fill(t('qa.ringDesc.overall'), points), how: fill(t('qa.how.overall'), points) },
    {
      key: 'accuracy',
      value: metrics.accuracy,
      description: metrics.accuracy === null ? t('qa.notMeasured') : fill(t('qa.ringDesc.accuracy'), answered),
      how: metrics.accuracy === null ? t('qa.how.notMeasured') : fill(t('qa.how.accuracy'), answered),
    },
    levelRing('medium'),
    levelRing('hard'),
    { key: 'mastery', value: metrics.mastery, description: t('qa.ringDesc.mastery'), how: fill(t('qa.how.mastery'), { n: earlierQuizzesUsed }) },
  ]
  const detail = rings.find((r) => r.key === open)

  return (
    <Panel>
      <div className="qa-rings">
        {rings.map((r) => (
          <RadialProgress
            key={r.key}
            value={r.value}
            label={t(`qa.rings.${r.key}`)}
            description={r.description}
            active={open === r.key}
            onToggle={() => setOpen(open === r.key ? null : r.key)}
          />
        ))}
      </div>
      <p className="qa-how" aria-live="polite">
        {detail
          ? <><strong>{t(`qa.rings.${detail.key}`)}: </strong>{detail.how}</>
          : <span className="muted">{t('qa.ringHint')}</span>}
      </p>
      <div className="qa-legend">
        {['good', 'mid', 'low'].map((tone) => (
          <span key={tone}><i style={{ background: TONE_COLORS[tone] }} />{t(`qa.legend.${tone}`)}</span>
        ))}
      </div>
    </Panel>
  )
}

function TopicPerformance({ topics }) {
  const { t } = useLanguage()
  return (
    <Panel title={t('qa.topicsTitle')}>
      {topics.map((topic) => (
        <div className="qa-topic" key={topic.subtopicId}>
          <div className="qa-between">
            <strong>{topic.name}</strong>
            <span className={`badge ${LEVEL_BADGE[topic.level]}`}>{t(`qa.level.${topic.level}`)}</span>
          </div>
          <Bar value={topic.accuracy} />
          <div className="qa-between qa-small">
            <span>{fill(t('qa.correctOf'), { c: topic.correct, t: topic.total })} ({topic.accuracy}%)</span>
            <span>{fill(t('qa.masteryValue'), { n: topic.mastery })}</span>
          </div>
        </div>
      ))}
    </Panel>
  )
}

function Measure({ label, rate, correct, total }) {
  const { t } = useLanguage()
  return (
    <div className="qa-topic">
      <div className="qa-between">
        <strong>{label}</strong>
        {rate === null
          ? <span className="qa-small">{t('qa.notTested')}</span>
          : <span className="qa-measure" style={{ color: colorFor(rate) }}>{rate}%</span>}
      </div>
      <Bar value={rate} />
      {rate !== null && <div className="qa-small">{fill(t('qa.correctOf'), { c: correct, t: total })}</div>}
    </div>
  )
}

function LevelComparison({ analysis }) {
  const { t } = useLanguage()
  const { metrics, levels } = analysis
  let verdict = 'compareOne'
  if (metrics.medium !== null && metrics.hard !== null) {
    const gap = metrics.medium - metrics.hard
    verdict = gap >= 15 ? 'compareHarder' : gap <= -15 ? 'compareBetter' : 'compareEven'
  }
  return (
    <Panel title={t('qa.compareTitle')}>
      {['medium', 'hard'].map((name) => (
        <Measure key={name} label={t(`qa.tag.${name}`)} rate={metrics[name]} {...levels[name]} />
      ))}
      <p className="qa-verdict">{t(`qa.${verdict}`)}</p>
    </Panel>
  )
}

function ThinkingSkills({ skills }) {
  const { t } = useLanguage()
  return (
    <Panel title={t('qa.thinkingTitle')}>
      {['reasoning', 'application', 'recall'].map((name) => (
        <Measure
          key={name}
          label={t(`qa.skill.${name}`)}
          rate={skills[name]?.rate ?? null}
          correct={skills[name]?.correct}
          total={skills[name]?.total}
        />
      ))}
      <p className="qa-small">{t('qa.thinkingNote')}</p>
    </Panel>
  )
}

function Gaps({ gaps }) {
  const { t } = useLanguage()
  return (
    <Panel title={t('qa.gapsTitle')}>
      {gaps.length === 0 && <p className="muted">{t('qa.noGaps')}</p>}
      <ul className="qa-list">
        {gaps.map((gap) => (
          <li key={`${gap.subtopicName}-${gap.concept}`} className="qa-between">
            <span><strong>{gap.concept}</strong><br /><span className="qa-small">{gap.subtopicName}</span></span>
            <span className="qa-tags">
              <span className="qa-tag qa-tag-review">{fill(t('qa.gapMissed'), { n: gap.missed })}</span>
              {gap.hardMissed > 0 && <span className="qa-tag qa-tag-hard">{fill(t('qa.gapHard'), { n: gap.hardMissed })}</span>}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function ImprovementAreas({ areas }) {
  const { t } = useLanguage()
  const sentence = (a) => fill(t(`qa.area.${a.kind}`), {
    name: a.name, m: a.medium, h: a.hard, n: a.accuracy ?? a.rate ?? a.count,
  })
  return (
    <Panel title={t('qa.areasTitle')}>
      {areas.length === 0 && <p className="muted">{t('qa.noAreas')}</p>}
      <ul className="qa-list">
        {areas.map((a) => <li key={`${a.kind}-${a.name || ''}`}>{sentence(a)}</li>)}
      </ul>
    </Panel>
  )
}

function TopicGroups({ topics }) {
  const { t } = useLanguage()
  return (
    <div className="qa-grid qa-grid-3">
      {[['strong', 'strongTitle'], ['improve', 'improveTitle'], ['weak', 'weakTitle']].map(([level, title]) => {
        const list = topics.filter((x) => x.level === level)
        return (
          <Panel key={level} title={t(`qa.${title}`)} className={`qa-group qa-group-${level}`}>
            {list.length === 0 && <p className="muted">{t('qa.none')}</p>}
            <ul className="qa-list">
              {list.map((x) => (
                <li key={x.subtopicId} className="qa-between"><span>{x.name}</span><strong>{x.accuracy}%</strong></li>
              ))}
            </ul>
          </Panel>
        )
      })}
    </div>
  )
}

function AnswerReview({ review }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  return (
    <Panel title={t('qa.reviewTitle')}>
      <button type="button" className="btn-secondary-outline" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {open ? t('qa.hideReview') : t('qa.showReview')}
      </button>
      {open && (
        <ol className="qa-review">
          {review.map((q, i) => (
            <li key={q.id} className="qa-review-item">
              <div className="qa-tags">
                <span className={`qa-tag qa-tag-${q.difficulty}`}>{t(`qa.tag.${q.difficulty}`)}</span>
                <span className="qa-tag qa-tag-skill">{q.concept}</span>
                {q.selected === null && <span className="qa-tag qa-tag-review">{t('qa.notAnswered')}</span>}
              </div>
              <p className="qa-review-question"><strong>{i + 1}. {q.question}</strong></p>
              <ul className="qa-review-options">
                {q.options.map((option, optionIndex) => {
                  const isRight = optionIndex === q.correctAnswer
                  const isMine = optionIndex === q.selected
                  const flags = [isMine && t('qa.yourAnswer'), isRight && t('qa.correctAnswer')].filter(Boolean)
                  return (
                    <li key={option} className={isRight ? 'right' : isMine ? 'wrong' : ''}>
                      <span>{option}</span>
                      {flags.length > 0 && <span className="qa-review-flag">{flags.join(' · ')}</span>}
                    </li>
                  )
                })}
              </ul>
              {q.explanation && <p className="qa-small"><strong>{t('qa.why')}: </strong>{q.explanation}</p>}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}

// The full AI performance analysis of one quiz. Every number comes from the analysis of the real answers.
export default function AnalysisDashboard({ result, onStartSuggested, onPractice, onNewQuiz, busy }) {
  const { t, lang } = useLanguage()
  const { analysis } = result
  const next = analysis.nextDifficulty

  return (
    <div className="qa-dash">
      <div className="qa-dash-head">
        <div>
          <h2>{t('qa.dashTitle')}</h2>
          <p className="muted">
            {result.subjectName} › {result.topicName} › {result.subtopicNames.join(', ')}
          </p>
          <p className="qa-small">
            {fill(t('qa.takenOn'), { date: formatDate(result.attemptedAt, lang) })} ·{' '}
            {fill(t('qa.quizLevel'), { level: t(`qa.difficulty.${result.difficultyUsed}`) })}
          </p>
        </div>
        <button type="button" className="btn-secondary-outline" onClick={onNewQuiz}>{t('qa.newQuiz')}</button>
      </div>

      <CountChips counts={analysis.counts} />
      <ScoreRings analysis={analysis} />

      <div className="qa-grid">
        <TopicPerformance topics={analysis.topics} />
        <LevelComparison analysis={analysis} />
      </div>
      <div className="qa-grid">
        <ThinkingSkills skills={analysis.skills} />
        <ImprovementAreas areas={analysis.improvementAreas} />
      </div>
      <div className="qa-grid">
        <Gaps gaps={analysis.gaps} />
        <Panel title={t('qa.timelineTitle')}>
          <AnalysisTimeline analysis={analysis} />
        </Panel>
      </div>

      <TopicGroups topics={analysis.topics} />
      <StudyResources key={result.sessionId} sessionId={result.sessionId} onPractice={onPractice} busy={busy} />

      <Panel title={t('qa.nextTitle')} className="qa-next">
        <p className="qa-next-level">{t(`qa.difficulty.${next.level}`)}</p>
        <p className="muted">{t(`qa.reason.${next.reason}`)}</p>
        <button type="button" className="btn-cta-standalone" onClick={onStartSuggested} disabled={busy}>
          {busy ? t('qa.preparing') : t('qa.startSuggested')}
        </button>
      </Panel>

      <AnswerReview review={result.review} />
    </div>
  )
}

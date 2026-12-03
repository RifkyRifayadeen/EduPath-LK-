import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'
import { fill, colorFor } from './format'
import { nameIn } from '../../i18n/curriculumNames'

const TYPE_ICON = { video: 'VIDEO', pdf: 'PDF', article: 'ARTICLE', practice: 'PRACTICE', interactive: 'TRY IT', lesson: 'LESSON', notes: 'NOTES' }
const PRIORITY_BADGE = { high: 'badge-high', medium: 'badge-medium', next: 'badge-low' }

function Thumbnail({ card }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`qa-res-thumb qa-res-thumb-${card.type}`} aria-hidden="true">
      {card.thumbnail && !failed
        ? <img src={card.thumbnail} alt="" loading="lazy" onError={() => setFailed(true)} />
        : <span>{TYPE_ICON[card.type]}</span>}
    </div>
  )
}

function ResourceCard({ card, topic, breadcrumb, saving, onStart, onToggle, onPractice, busy, conceptName }) {
  const { t, lang } = useLanguage()
  const [showNotes, setShowNotes] = useState(false)
  const isPractice = card.type === 'practice'
  const done = Boolean(card.completedAt)
  const link = card.url && /^https?:\/\//i.test(card.url) ? card.url : null
  const title = isPractice ? fill(t('qa.study.practiceTitle'), { name: nameIn(topic.name, lang) }) : card.title

  return (
    <article className={`qa-res${done ? ' done' : ''}`}>
      <Thumbnail card={card} />
      <div className="qa-res-body">
        <div className="qa-tags">
          <span className="qa-tag qa-tag-medium">{t(`qa.study.type.${card.type}`)}</span>
          <span className="qa-tag qa-tag-skill">{t(`qa.study.levels.${card.level}`)}</span>
          {done && <span className="qa-tag qa-tag-done">{t('qa.study.completed')}</span>}
          {!done && card.startedAt && <span className="qa-tag qa-tag-review">{t('qa.study.inProgress')}</span>}
        </div>
        <h5 className="qa-res-title">{title}</h5>
        <p className="qa-small">{breadcrumb} › {nameIn(topic.name, lang)}</p>
        <p className="qa-res-desc">{isPractice ? t('qa.study.practiceDesc') : card.description}</p>
        {card.matches.length > 0 && <p className="qa-res-why">{fill(t('qa.study.helpsWith'), { names: card.matches.map(conceptName).join(', ') })}</p>}
        <p className="qa-small">{card.provider} · {fill(t('qa.study.about'), { n: card.minutes })}</p>
        {showNotes && <div className="qa-notes">{card.content}</div>}
        <div className="qa-res-actions">
          {isPractice && (
            <button type="button" className="btn-cta-solid" disabled={busy} onClick={() => onPractice(topic, card)}>
              {t('qa.study.start')}
            </button>
          )}
          {!isPractice && link && (
            <a className="btn-cta-solid qa-res-start" href={link} target="_blank" rel="noopener noreferrer" onClick={() => onStart(topic, card)}>
              {t('qa.study.start')}
            </a>
          )}
          {!isPractice && !link && card.content && (
            <button type="button" className="btn-cta-solid" onClick={() => { if (!showNotes) onStart(topic, card); setShowNotes((v) => !v) }}>
              {showNotes ? t('qa.hideNotes') : t('qa.study.start')}
            </button>
          )}
          <label className="qa-res-check">
            <input type="checkbox" checked={done} disabled={saving} onChange={() => onToggle(topic, card)} />
            {t('qa.study.markDone')}
          </label>
        </div>
      </div>
    </article>
  )
}

function TopicProgress({ progress }) {
  const { t } = useLanguage()
  const { before, after, change } = progress
  let comparison = t('qa.study.compareStart')
  if (progress.studiedSince && after === null) comparison = fill(t('qa.study.compareWaiting'), { before: before ?? '—' })
  else if (change !== null) comparison = fill(t('qa.study.compareResult'), { before, after, change: change > 0 ? `+${change}` : change })

  return (
    <div className="qa-res-progress">
      <div className="qa-between">
        <strong>{fill(t('qa.study.progress'), { done: progress.done, total: progress.total })}</strong>
        <span className="qa-measure">{progress.percent}%</span>
      </div>
      <div className="qa-bar" role="progressbar" aria-valuenow={progress.percent} aria-valuemin="0" aria-valuemax="100">
        <div className="qa-bar-fill" style={{ width: `${progress.percent}%`, background: 'var(--teal)' }} />
      </div>
      <p className="qa-small">{comparison}</p>
      <div className="qa-score-trail">
        <span className="qa-small">{t('qa.study.scores')}</span>
        {progress.scores.map((s) => (
          <span key={s.attemptedAt} className="qa-score" style={{ borderColor: colorFor(s.accuracy) }}>{s.accuracy}%</span>
        ))}
      </div>
    </div>
  )
}

function TopicPlan({ topic }) {
  const { t, lang } = useLanguage()
  return (
    <div className="qa-res-plan">
      <div className="qa-between">
        <strong>{fill(t('qa.study.planTitle'), { name: nameIn(topic.name, lang) })}</strong>
        <span className="qa-small">
          {t('qa.study.priorityLabel')}: {t(`qa.study.priority.${topic.priority}`)} · {fill(t('qa.study.planTime'), { n: topic.plan.minutes })}
        </span>
      </div>
      <ol>
        {topic.plan.steps.map((step) => (
          <li key={step.kind} className={step.done ? 'done' : step.missing ? 'missing' : ''}>
            <span>
              {step.missing
                ? t(`qa.study.missing.${step.kind === 'video' ? 'video' : 'reading'}`)
                : fill(t(`qa.study.step.${step.kind}`), { title: step.title || '' })}
            </span>
            <span className="qa-plan-time">
              {step.done ? t('qa.study.completed') : step.missing ? '' : fill(t('qa.minutes'), { n: step.minutes })}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function TopicBlock({ topic, open, onOpen, ...cardProps }) {
  const { t, lang } = useLanguage()
  const { conceptName } = cardProps
  const uncovered = topic.gaps.filter((g) => !g.covered).map((g) => conceptName(g.concept))
  return (
    <div className="qa-res-topic">
      <button type="button" className="qa-res-head" aria-expanded={open} onClick={onOpen}>
        <span>
          <strong>{nameIn(topic.name, lang)}</strong>
          <span className="qa-small">
            {fill(t('qa.correctOf'), { c: topic.correct, t: topic.total })} ({topic.accuracy}%) · {fill(t('qa.masteryValue'), { n: topic.mastery })}
          </span>
        </span>
        <span className="qa-tags">
          <span className={`badge ${PRIORITY_BADGE[topic.priority]}`}>{t(`qa.study.priority.${topic.priority}`)}</span>
          <span className="qa-tag qa-tag-skill">{open ? t('qa.study.hide') : t('qa.study.show')}</span>
        </span>
      </button>

      {open && (
        <div className="qa-res-content">
          {topic.fromNewerQuiz && <p className="qa-res-note">{t('qa.study.updated')}</p>}
          <p className="qa-small">{fill(t('qa.study.levelChosen'), { level: t(`qa.study.levels.${topic.targetLevel}`) })}</p>
          {topic.gaps.length > 0 && (
            <p className="qa-res-lessons">
              <strong>{t('qa.study.lessons')}: </strong>{topic.gaps.map((g) => conceptName(g.concept)).join(', ')}
            </p>
          )}
          {topic.missing.map((kind) => <p key={kind} className="qa-res-none">{t(`qa.study.missing.${kind}`)}</p>)}
          {uncovered.length > 0 && <p className="qa-res-none">{fill(t('qa.study.uncovered'), { names: uncovered.join(', ') })}</p>}

          <div className="qa-res-grid">
            {topic.resources.map((card) => (
              <ResourceCard
                key={card.id}
                card={card}
                topic={topic}
                {...cardProps}
                saving={cardProps.saving === `${topic.subtopicId}|${card.id}`}
              />
            ))}
          </div>

          <TopicPlan topic={topic} />
          <TopicProgress progress={topic.progress} />
        </div>
      )}
    </div>
  )
}

// "AI Recommended Study Resources": chosen from the real quiz results, with only checked links.
export default function StudyResources({ sessionId, onPractice, busy, conceptName }) {
  const { t, lang } = useLanguage()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState('')
  const [openTopics, setOpenTopics] = useState(null)

  const load = useCallback(
    () => api.getStudyRecommendations(sessionId).then((next) => {
      setData(next)
      setError('')
      // The most urgent topic starts open.
      setOpenTopics((open) => open ?? new Set(next.topics.slice(0, 1).map((x) => x.subtopicId)))
    }),
    [sessionId],
  )

  useEffect(() => {
    load().catch((err) => setError(err.status === 404 ? 'serviceMissing' : err.message))
  }, [load])

  // Reload when the student comes back to this tab, so progress is current.
  useEffect(() => {
    const refresh = () => { if (!document.hidden) load().catch(() => {}) }
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [load])

  async function save(topic, card, action) {
    setSaving(`${topic.subtopicId}|${card.id}`)
    setSaveError('')
    try {
      await api.saveStudyProgress(topic.subtopicId, card.id, action)
      await load()
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSaving('')
    }
  }

  const onStart = (topic, card) => { if (!card.completedAt) save(topic, card, 'start') }
  const onToggle = (topic, card) => save(topic, card, card.completedAt ? 'undo' : 'complete')
  const startPractice = async (topic, card) => {
    await save(topic, card, 'start')
    onPractice(topic.subtopicId, card.practiceDifficulty)
  }
  const toggleOpen = (id) => setOpenTopics((open) => {
    const next = new Set(open)
    if (!next.delete(id)) next.add(id)
    return next
  })

  return (
    <section className="card qa-study">
      <h3 className="qa-panel-title">{t('qa.study.title')}</h3>
      <p className="muted">{t('qa.study.intro')}</p>
      {lang !== 'en' && <p className="qa-small">{t('qa.resourceLanguage')}</p>}

      {error && (
        <div>
          <p className="form-error">{error === 'serviceMissing' ? t('qa.serviceMissing') : error}</p>
          <button type="button" className="btn-secondary-outline" onClick={() => load().catch((err) => setError(err.message))}>
            {t('qa.study.tryAgain')}
          </button>
        </div>
      )}
      {!data && !error && <p className="qa-res-loading" role="status">{t('qa.study.loading')}</p>}
      {saveError && <p className="form-error" role="alert">{saveError}</p>}

      {data && (
        <>
          {data.topics.every((x) => x.priority === 'next') && <p className="qa-res-note">{t('qa.study.allStrong')}</p>}
          {data.topics.map((topic) => (
            <TopicBlock
              key={topic.subtopicId}
              topic={topic}
              open={Boolean(openTopics?.has(topic.subtopicId))}
              onOpen={() => toggleOpen(topic.subtopicId)}
              breadcrumb={`${nameIn(data.subjectName, lang)} › ${nameIn(data.topicName, lang)}`}
              conceptName={conceptName}
              saving={saving}
              busy={busy}
              onStart={onStart}
              onToggle={onToggle}
              onPractice={startPractice}
            />
          ))}
          <p className="qa-small">{t('qa.study.checkedNote')}</p>
        </>
      )}
    </section>
  )
}

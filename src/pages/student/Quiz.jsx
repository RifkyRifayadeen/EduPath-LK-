import { useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'
import AnalysisDashboard from '../../components/quiz/AnalysisDashboard'
import AnalysisLoader from '../../components/quiz/AnalysisLoader'
import LanguageSwitch from '../../components/quiz/LanguageSwitch'
import { localizeQuestion } from '../../components/quiz/localize'
import { fill, formatDate } from '../../components/quiz/format'
import { nameIn } from '../../i18n/curriculumNames'
import '../../components/quiz/quiz-analysis.css'

const COUNTS = [5, 10, 15]
const SETTINGS = ['adaptive', 'medium', 'mixed', 'hard']
const MIN_LOADING_MS = 1600 // long enough to read what the AI is doing
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default function Quiz() {
  const { t, lang } = useLanguage()
  const name = (english) => nameIn(english, lang)
  const topRef = useRef(null)

  const [curriculum, setCurriculum] = useState([])
  const [weaknesses, setWeaknesses] = useState([])
  const [availability, setAvailability] = useState({})
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [choice, setChoice] = useState({ subjectId: '', topicId: '', subtopicId: '', count: 10, difficulty: 'adaptive' })

  const [view, setView] = useState('setup') // setup | taking | analyzing | result | pending
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [index, setIndex] = useState(0)
  const [warnUnanswered, setWarnUnanswered] = useState(false)
  const [result, setResult] = useState(null)
  const [pendingId, setPendingId] = useState(null)

  const refreshHistory = () => api.getQuizHistory().then(setHistory).catch(() => {})

  useEffect(() => {
    Promise.all([api.getCurriculum(), api.getWeaknesses(), api.getQuizAvailability()])
      .then(([curriculumData, weaknessData, availabilityData]) => {
        setCurriculum(curriculumData)
        setWeaknesses(weaknessData)
        setAvailability(availabilityData)
      })
      .catch((err) => setLoadError(err.status === 404 ? 'serviceMissing' : err.message))
      .finally(() => setLoading(false))
    refreshHistory()
  }, [])

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'start' })
  }, [view])

  const subject = curriculum.find((s) => s.id === choice.subjectId)
  const topic = subject?.topics.find((x) => x.id === choice.topicId)
  const scope = topic ? topic.subtopics.filter((s) => !choice.subtopicId || s.id === choice.subtopicId) : []
  const unlimited = scope.some((s) => availability[s.id]?.unlimited)
  const bankCount = scope.reduce((total, s) => total + (availability[s.id]?.bank || 0), 0)
  const canStart = Boolean(topic) && (unlimited || bankCount > 0) && !busy

  const update = (changes) => {
    setError('')
    setChoice((c) => ({ ...c, ...changes }))
  }

  async function startQuiz(selection) {
    setBusy(true)
    setError('')
    try {
      const data = await api.startQuizSession({ ...selection, subtopicId: selection.subtopicId || undefined })
      setQuiz(data)
      setAnswers({})
      setIndex(0)
      setWarnUnanswered(false)
      setResult(null)
      setView('taking')
    } catch (err) {
      setError(err.code === 'noQuestions' ? 'noQuestions' : err.message)
      setView('setup')
    } finally {
      setBusy(false)
    }
  }

  function showOutcome(data) {
    if (data.pending) {
      setPendingId(data.sessionId)
      setView('pending')
    } else {
      setResult(data)
      setView('result')
    }
    refreshHistory()
    api.getWeaknesses().then(setWeaknesses).catch(() => {})
  }

  // A 409 means the answers already reached the server (for example the reply was lost),
  // so ask for that quiz's analysis instead.
  async function sendAnswers(sessionId, payload) {
    try {
      return await api.submitQuizSession(sessionId, payload)
    } catch (err) {
      if (err.status === 409) return api.analyzeQuizSession(sessionId)
      throw err
    }
  }

  async function submit() {
    setView('analyzing')
    setError('')
    const payload = Object.fromEntries(quiz.questions.map((q) => [q.id, answers[q.id] ?? null]))
    try {
      const [data] = await Promise.all([sendAnswers(quiz.sessionId, payload), pause(MIN_LOADING_MS)])
      showOutcome(data)
    } catch (err) {
      setError(err.message)
      setView('taking') // the answers are still here, so the student can submit again
    }
  }

  async function analyseSaved(sessionId) {
    setView('analyzing')
    setError('')
    try {
      const [data] = await Promise.all([api.analyzeQuizSession(sessionId), pause(MIN_LOADING_MS)])
      showOutcome(data)
    } catch (err) {
      setError(err.message)
      setPendingId(sessionId)
      setView('pending')
    }
  }

  async function openPast(entry) {
    if (entry.pending) {
      analyseSaved(entry.sessionId)
      return
    }
    setBusy(true)
    setError('')
    try {
      showOutcome(await api.getQuizResult(entry.sessionId))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function startSuggested() {
    const next = {
      subjectId: result.subjectId,
      topicId: result.topicId,
      subtopicId: result.subtopicId || '',
      count: COUNTS.find((c) => c >= result.questionCount) || 15,
      difficulty: result.analysis.nextDifficulty.level,
    }
    setChoice(next)
    startQuiz(next)
  }

  // "Practice questions" in the study resources: 10 questions on that sub-topic.
  function startPractice(subtopicId, difficulty) {
    const next = { subjectId: result.subjectId, topicId: result.topicId, subtopicId, count: 10, difficulty }
    setChoice(next)
    startQuiz(next)
  }

  function backToSetup() {
    setView('setup')
    setQuiz(null)
    setResult(null)
    setError('')
  }

  function setAnswer(questionId, optionIndex) {
    setWarnUnanswered(false)
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }))
  }

  function goTo(next) {
    setWarnUnanswered(false)
    setIndex(next)
  }

  // Moves on, or submits from the last question (warning first about unanswered ones).
  function moveOn(currentAnswers) {
    if (index < quiz.questions.length - 1) goTo(index + 1)
    else if (quiz.questions.some((q) => currentAnswers[q.id] === undefined)) setWarnUnanswered(true)
    else submit()
  }

  function skip() {
    const next = { ...answers }
    delete next[quiz.questions[index].id]
    setAnswers(next)
    moveOn(next)
  }

  // Errors the app knows are kept as codes, so they change language with the rest of the page.
  const errorText = error === 'noQuestions' ? t('qa.noQuestions') : error

  let screen
  if (loading) {
    screen = <div className="card" role="status">{t('qa.loading')}</div>
  } else if (loadError) {
    screen = <div className="card form-error">{loadError === 'serviceMissing' ? t('qa.serviceMissing') : loadError}</div>
  } else if (view === 'analyzing') {
    screen = <AnalysisLoader />
  } else if (view === 'result' && result) {
    screen = (
      <AnalysisDashboard
        result={result}
        busy={busy}
        onStartSuggested={startSuggested}
        onPractice={startPractice}
        onNewQuiz={backToSetup}
      />
    )
  } else if (view === 'pending') {
    screen = (
      <div className="card">
        <h3>{t('qa.pendingTitle')}</h3>
        <p>{t('qa.pendingText')}</p>
        {errorText && <p className="form-error">{errorText}</p>}
        <div className="qa-nav">
          <button type="button" className="btn-secondary-outline" onClick={backToSetup}>{t('qa.back')}</button>
          <button type="button" className="btn-cta-solid" onClick={() => analyseSaved(pendingId)}>{t('qa.retry')}</button>
        </div>
      </div>
    )
  } else if (view === 'taking' && quiz) {
    screen = renderQuestion()
  } else {
    screen = renderSetup()
  }

  return (
    <div ref={topRef}>
      <LanguageSwitch />
      {screen}
    </div>
  )

  function renderQuestion() {
    const total = quiz.questions.length
    const q = quiz.questions[index]
    const isLast = index === total - 1
    const unanswered = quiz.questions.filter((x) => answers[x.id] === undefined)
    const text = localizeQuestion(q, lang)

    return (
      <div className="card">
        <div className="quiz-progress-header qa-progress-head">
          <span className="quiz-progress-title">{t('quiz.question')} {index + 1} / {total}</span>
          <span className="muted">{fill(t('qa.quizLevel'), { level: t(`qa.difficulty.${quiz.difficultyUsed}`) })}</span>
        </div>
        <div className="quiz-progress-track">
          <div className="quiz-progress-fill" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>

        {total < quiz.requested && <p className="qa-small">{fill(t('qa.onlyAvailable'), { n: total })}</p>}
        {quiz.repeats > 0 && <p className="qa-small">{fill(t('qa.repeatsNote'), { n: quiz.repeats })}</p>}

        <div className="qa-dots">
          {quiz.questions.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={`qa-dot${answers[item.id] !== undefined ? ' answered' : ''}${i === index ? ' current' : ''}`}
              onClick={() => goTo(i)}
              aria-label={fill(t('qa.jumpTo'), { n: i + 1 })}
              aria-current={i === index ? 'step' : undefined}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <div className="qa-tags qa-quiz-meta">
          <span className={`qa-tag qa-tag-${q.difficulty}`}>{t(`qa.tag.${q.difficulty}`)}</span>
          <span className="qa-tag qa-tag-skill">{t(`qa.skill.${q.skill}`)}</span>
          {q.isRepeat && <span className="qa-tag qa-tag-review">{t('qa.reviewBadge')}</span>}
          <span className="muted">{name(q.subtopicName)}</span>
        </div>

        {text.missing && <p className="qa-missing" role="note">{t('qa.noTranslation')}</p>}

        <div className="quiz-question quiz-question-single" lang={text.lang}>
          <p><strong>{text.question}</strong></p>
          <div className="qa-options" role="radiogroup">
            {text.options.map((option, optionIndex) => (
              <label key={optionIndex} className={`qa-option${answers[q.id] === optionIndex ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name={q.id}
                  checked={answers[q.id] === optionIndex}
                  onChange={() => setAnswer(q.id, optionIndex)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </div>

        {errorText && <p className="form-error">{errorText}</p>}

        <div className="qa-nav">
          <button type="button" className="btn-secondary-outline" onClick={() => goTo(index - 1)} disabled={index === 0}>
            {t('quiz.previous')}
          </button>
          <div className="qa-nav-right">
            <button type="button" className="btn-secondary-outline" onClick={skip}>{t('qa.skip')}</button>
            <button
              type="button"
              className="btn-cta-solid"
              onClick={() => moveOn(answers)}
              disabled={answers[q.id] === undefined}
            >
              {isLast ? t('quiz.submit') : t('quiz.next')}
            </button>
          </div>
        </div>

        {warnUnanswered && unanswered.length > 0 && (
          <div className="qa-warning" role="alert">
            {fill(t('qa.unanswered'), { n: unanswered.length })}
            <div className="qa-nav-right">
              <button type="button" className="btn-cta-solid" onClick={submit}>{t('qa.submitAnyway')}</button>
              <button type="button" className="btn-secondary-outline" onClick={() => goTo(quiz.questions.indexOf(unanswered[0]))}>
                {t('qa.goToUnanswered')}
              </button>
            </div>
          </div>
        )}

        <div className="qa-leave">
          <button type="button" className="qa-textbtn" onClick={backToSetup}>{t('qa.leave')}</button>
        </div>
      </div>
    )
  }

  function renderSetup() {
    const pickWeakness = (w) => {
      update({ subjectId: w.subjectId, topicId: w.topicId, subtopicId: w.subtopicId })
      topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }

    return (
      <div>
        <h2>{t('quiz.title')}</h2>
        <p className="muted quiz-subtitle">{t('qa.subtitle')}</p>

        <div className="card">
          <div className="qa-fields">
            <div>
              <label className="quiz-select-label" htmlFor="qa-subject">{t('quiz.subjectLabel')}</label>
              <select id="qa-subject" value={choice.subjectId} onChange={(e) => update({ subjectId: e.target.value, topicId: '', subtopicId: '' })}>
                <option value="">{t('quiz.selectSubject')}</option>
                {curriculum.map((s) => <option key={s.id} value={s.id}>{name(s.name)}</option>)}
              </select>
            </div>
            <div>
              <label className="quiz-select-label" htmlFor="qa-topic">{t('quiz.topicLabel')}</label>
              <select id="qa-topic" value={choice.topicId} onChange={(e) => update({ topicId: e.target.value, subtopicId: '' })} disabled={!subject}>
                <option value="">{t('quiz.selectTopic')}</option>
                {subject?.topics.map((x) => <option key={x.id} value={x.id}>{name(x.name)}</option>)}
              </select>
            </div>
            <div>
              <label className="quiz-select-label" htmlFor="qa-subtopic">{t('quiz.subtopicLabel')}</label>
              <select id="qa-subtopic" value={choice.subtopicId} onChange={(e) => update({ subtopicId: e.target.value })} disabled={!topic}>
                <option value="">{t('qa.allSubtopics')}</option>
                {topic?.subtopics.map((s) => <option key={s.id} value={s.id}>{name(s.name)}</option>)}
              </select>
            </div>
            <div>
              <label className="quiz-select-label" htmlFor="qa-difficulty">{t('qa.difficultyLabel')}</label>
              <select id="qa-difficulty" value={choice.difficulty} onChange={(e) => update({ difficulty: e.target.value })}>
                {SETTINGS.map((s) => <option key={s} value={s}>{t(`qa.difficulty.${s}`)}</option>)}
              </select>
            </div>
            <div>
              <span className="quiz-select-label">{t('qa.questionCount')}</span>
              <div className="qa-segmented">
                {COUNTS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`qa-segment${choice.count === c ? ' active' : ''}`}
                    aria-pressed={choice.count === c}
                    onClick={() => update({ count: c })}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ai-hint-banner">{t('quiz.aiHint')}</div>

          {topic && (
            <p className="qa-small qa-hint">
              {unlimited ? t('qa.hintUnlimited') : bankCount > 0 ? fill(t('qa.hintBank'), { n: bankCount }) : t('qa.hintNone')}
            </p>
          )}
          {errorText && <p className="form-error">{errorText}</p>}

          <button type="button" className="btn-cta-standalone" onClick={() => startQuiz(choice)} disabled={!canStart}>
            {busy ? t('qa.preparing') : t('quiz.start')}
          </button>
        </div>

        <h4 className="section-eyebrow">{t('quiz.aiRecommended')}</h4>
        <div className="recommended-list">
          {weaknesses.length === 0 && <p className="muted">{t('qa.noWeak')}</p>}
          {weaknesses.map((w) => (
            <div
              className="recommended-row"
              key={w.id}
              role="button"
              tabIndex={0}
              onClick={() => pickWeakness(w)}
              onKeyDown={(e) => e.key === 'Enter' && pickWeakness(w)}
            >
              <div>
                <div className="recommended-title">{name(w.subtopicName)}</div>
                <div className="muted">{name(w.subjectName)}</div>
              </div>
              <div className="recommended-right">
                <span className={`badge badge-${w.severity.toLowerCase()}`}>
                  {fill(t('qa.accuracyBadge'), { n: Math.round(w.accuracy) })}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="qa-history">
          <h4 className="section-eyebrow">{t('qa.historyTitle')}</h4>
          <div className="recommended-list">
            {history.length === 0 && <p className="muted">{t('qa.historyEmpty')}</p>}
            {history.slice(0, 8).map((entry) => (
              <div className="recommended-row" key={entry.sessionId}>
                <div>
                  <div className="recommended-title">{name(entry.subjectName)} › {name(entry.topicName)}</div>
                  <div className="qa-small">
                    {formatDate(entry.attemptedAt, lang)} · {entry.subtopicNames.map(name).join(', ')}
                  </div>
                </div>
                <div className="recommended-right">
                  {entry.pending
                    ? <span className="qa-tag qa-tag-review">{t('qa.pendingBadge')}</span>
                    : <span className="qa-history-score">{entry.overall}%</span>}
                  <button type="button" className="btn-secondary-outline" onClick={() => openPast(entry)} disabled={busy}>
                    {entry.pending ? t('qa.analyseNow') : t('qa.viewAnalysis')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }
}

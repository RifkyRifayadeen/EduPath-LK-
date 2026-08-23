import { useState, useEffect } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

export default function Quiz() {
  const { t } = useLanguage()
  const [curriculum, setCurriculum] = useState([])
  const [weaknesses, setWeaknesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [subtopicId, setSubtopicId] = useState('')

  const [availableQuiz, setAvailableQuiz] = useState(null)
  const [checkingQuiz, setCheckingQuiz] = useState(false)

  const [activeQuiz, setActiveQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [questionIndex, setQuestionIndex] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    Promise.all([api.getCurriculum(), api.getWeaknesses()])
      .then(([curriculumData, weaknessData]) => {
        setCurriculum(curriculumData)
        setWeaknesses(weaknessData)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const subjectData = curriculum.find((s) => s.id === subjectId)
  const topics = subjectData?.topics || []
  const topicData = topics.find((t2) => t2.id === topicId)
  const subtopics = topicData?.subtopics || []

  useEffect(() => {
    if (!subtopicId) { setAvailableQuiz(null); return }
    setCheckingQuiz(true)
    api.getQuizzes(subtopicId)
      .then((quizzes) => setAvailableQuiz(quizzes[0] || null))
      .catch(() => setAvailableQuiz(null))
      .finally(() => setCheckingQuiz(false))
  }, [subtopicId])

  function handleSubjectChange(value) {
    setSubjectId(value)
    setTopicId('')
    setSubtopicId('')
  }

  function handleTopicChange(value) {
    setTopicId(value)
    setSubtopicId('')
  }

  function pickFromRecommended(w) {
    setSubjectId(w.subjectId)
    setTopicId(w.topicId)
    setSubtopicId(w.subtopicId)
  }

  function handleStart() {
    if (availableQuiz) {
      setActiveQuiz(availableQuiz)
      setAnswers({})
      setResult(null)
      setQuestionIndex(0)
    }
  }

  function handleAnswer(qIndex, optIndex) {
    setAnswers((prev) => ({ ...prev, [qIndex]: optIndex }))
  }

  async function handleNext() {
    if (questionIndex < activeQuiz.questions.length - 1) {
      setQuestionIndex((i) => i + 1)
      return
    }
    setSubmitting(true)
    try {
      const orderedAnswers = activeQuiz.questions.map((_, i) => answers[i])
      const res = await api.submitQuizAttempt(activeQuiz.id, orderedAnswers)
      setResult(res)
      api.getWeaknesses().then(setWeaknesses).catch(() => {})
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function handlePrevious() {
    setQuestionIndex((i) => Math.max(0, i - 1))
  }

  function handleTryAnother() {
    setActiveQuiz(null)
    setResult(null)
    setAnswers({})
    setQuestionIndex(0)
  }

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  if (activeQuiz && result) {
    return (
      <div className="card">
        <h2>{t('quiz.results')}</h2>
        <p className="result-score">{t('quiz.score')}: {result.score} / {result.total} ({result.accuracy}%)</p>
        {!result.aiUpdated && (
          <p className="muted" style={{ fontSize: 13 }}>
            (AI engine unreachable — this attempt was saved, but weakness analysis wasn't updated.)
          </p>
        )}
        <button className="btn-cta-standalone" onClick={handleTryAnother}>{t('quiz.tryAnother')}</button>
      </div>
    )
  }

  if (activeQuiz) {
    const total = activeQuiz.questions.length
    const q = activeQuiz.questions[questionIndex]
    const progressPct = ((questionIndex + 1) / total) * 100
    const isLast = questionIndex === total - 1

    return (
      <div className="card">
        <div className="quiz-progress-header">
          <span className="quiz-progress-title">Question {questionIndex + 1}</span>
          <span className="muted">{t('quiz.question')} {questionIndex + 1} {t('quiz.of')} {total}</span>
        </div>
        <div className="quiz-progress-track">
          <div className="quiz-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="quiz-question quiz-question-single">
          <p><strong>{q.question}</strong></p>
          <div className="quiz-options">
            {q.options.map((opt, optIndex) => (
              <label key={opt} className="quiz-option">
                <input
                  type="radio"
                  name={`q-${questionIndex}`}
                  checked={answers[questionIndex] === optIndex}
                  onChange={() => handleAnswer(questionIndex, optIndex)}
                />
                {opt}
              </label>
            ))}
          </div>
        </div>

        <div className="quiz-nav-row">
          <button className="btn-secondary-outline" onClick={handlePrevious} disabled={questionIndex === 0}>
            {t('quiz.previous')}
          </button>
          <button
            className="btn-cta-solid"
            onClick={handleNext}
            disabled={answers[questionIndex] === undefined || submitting}
          >
            {submitting ? '...' : isLast ? t('quiz.submit') : t('quiz.next')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <h2>{t('quiz.title')}</h2>
      <p className="muted quiz-subtitle">{t('quiz.subtitle')}</p>

      <div className="card">
        <label className="quiz-select-label">{t('quiz.subjectLabel')}</label>
        <select value={subjectId} onChange={(e) => handleSubjectChange(e.target.value)}>
          <option value="">{t('quiz.selectSubject')}</option>
          {curriculum.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <label className="quiz-select-label">{t('quiz.topicLabel')}</label>
        <select value={topicId} onChange={(e) => handleTopicChange(e.target.value)} disabled={!subjectId}>
          <option value="">{t('quiz.selectTopic')}</option>
          {topics.map((t2) => (
            <option key={t2.id} value={t2.id}>{t2.name}</option>
          ))}
        </select>

        <label className="quiz-select-label">{t('quiz.subtopicLabel')}</label>
        <select value={subtopicId} onChange={(e) => setSubtopicId(e.target.value)} disabled={!topicId}>
          <option value="">{t('quiz.selectSubtopic')}</option>
          {subtopics.map((st) => (
            <option key={st.id} value={st.id}>{st.name}</option>
          ))}
        </select>

        <div className="ai-hint-banner">{t('quiz.aiHint')}</div>

        {subtopicId && !checkingQuiz && !availableQuiz && <p className="form-error">{t('quiz.noQuizYet')}</p>}

        <button className="btn-cta-standalone" onClick={handleStart} disabled={!availableQuiz}>{t('quiz.start')}</button>
      </div>

      <h4 className="section-eyebrow">{t('quiz.aiRecommended')}</h4>
      <div className="recommended-list">
        {weaknesses.length === 0 && <p className="muted">No weak areas detected yet — take a quiz to get started.</p>}
        {weaknesses.map((w) => (
          <div className="recommended-row" key={w.id} onClick={() => pickFromRecommended(w)}>
            <div>
              <div className="recommended-title">{w.subtopicName}</div>
              <div className="muted">{w.subjectName}</div>
            </div>
            <div className="recommended-right">
              <span className={`badge badge-${w.severity.toLowerCase()}`}>{w.accuracy}% accuracy</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

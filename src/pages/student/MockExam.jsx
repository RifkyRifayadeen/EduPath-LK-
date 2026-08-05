import { useEffect, useRef, useState } from 'react'
import { mockExam } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

export default function MockExam() {
  const { t } = useLanguage()
  const [started, setStarted] = useState(false)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [autoSubmitted, setAutoSubmitted] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(mockExam.durationMinutes * 60)
  const [questionIndex, setQuestionIndex] = useState(0)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!started || submitted) return
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current)
          setAutoSubmitted(true)
          setSubmitted(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(intervalRef.current)
  }, [started, submitted])

  function handleAnswer(qid, option) {
    setAnswers((prev) => ({ ...prev, [qid]: option }))
  }

  function handleSubmit() {
    clearInterval(intervalRef.current)
    setSubmitted(true)
  }

  function handleNext() {
    if (questionIndex < mockExam.questions.length - 1) {
      setQuestionIndex((i) => i + 1)
    } else {
      handleSubmit()
    }
  }

  function handlePrevious() {
    setQuestionIndex((i) => Math.max(0, i - 1))
  }

  function handleRetake() {
    setStarted(false)
    setSubmitted(false)
    setAutoSubmitted(false)
    setAnswers({})
    setQuestionIndex(0)
    setSecondsLeft(mockExam.durationMinutes * 60)
  }

  const score = mockExam.questions.filter((q) => answers[q.id] === q.answer).length
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  if (!started) {
    return (
      <div className="card">
        <h2>{t('mockExam.title')}</h2>
        <p className="muted">{t('mockExam.subtitle')}</p>
        <p className="muted">{mockExam.title} — {mockExam.durationMinutes} min, {mockExam.questions.length} questions</p>
        <button className="btn-cta-standalone" onClick={() => setStarted(true)}>{t('mockExam.start')}</button>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="card">
        <h2>{t('mockExam.results')}</h2>
        {autoSubmitted && <p className="form-error">{t('mockExam.autoSubmitted')}</p>}
        <p className="result-score">{t('quiz.score')}: {score} / {mockExam.questions.length}</p>

        <h3>{t('mockExam.reviewAnswers')}</h3>
        {mockExam.questions.map((q, idx) => {
          const isCorrect = answers[q.id] === q.answer
          return (
            <div className="quiz-question" key={q.id}>
              <p><strong>{idx + 1}. [{q.subject}] {q.question}</strong></p>
              <p className={isCorrect ? 'form-success' : 'form-error'}>
                {t('mockExam.yourAnswer')}: {answers[q.id] || '—'} {isCorrect ? `(${t('mockExam.correct')})` : `(${t('mockExam.correctAnswer')}: ${q.answer})`}
              </p>
            </div>
          )
        })}

        <button className="btn-cta-standalone" onClick={handleRetake}>{t('mockExam.retake')}</button>
      </div>
    )
  }

  const total = mockExam.questions.length
  const q = mockExam.questions[questionIndex]
  const progressPct = ((questionIndex + 1) / total) * 100
  const isLast = questionIndex === total - 1

  return (
    <div className="card">
      <div className="row-between exam-header">
        <h2>{mockExam.title}</h2>
        <div className={`exam-timer ${secondsLeft <= 30 ? 'exam-timer-low' : ''}`}>
          {t('mockExam.timeLeft')}: {minutes}:{seconds}
        </div>
      </div>

      <div className="quiz-progress-header">
        <span className="quiz-progress-title">[{q.subject}]</span>
        <span className="muted">{t('quiz.question')} {questionIndex + 1} {t('quiz.of')} {total}</span>
      </div>
      <div className="quiz-progress-track">
        <div className="quiz-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div className="quiz-question quiz-question-single">
        <p><strong>{q.question}</strong></p>
        <div className="quiz-options">
          {q.options.map((opt) => (
            <label key={opt} className="quiz-option">
              <input
                type="radio"
                name={q.id}
                checked={answers[q.id] === opt}
                onChange={() => handleAnswer(q.id, opt)}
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
        <button className="btn-cta-solid" onClick={handleNext} disabled={!answers[q.id]}>
          {isLast ? t('mockExam.submit') : t('quiz.next')}
        </button>
      </div>
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

const DURATION_MINUTES = 20

export default function MockExam() {
  const { t } = useLanguage()
  const [examQuestions, setExamQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [started, setStarted] = useState(false)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [autoSubmitted, setAutoSubmitted] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(DURATION_MINUTES * 60)
  const [questionIndex, setQuestionIndex] = useState(0)
  const intervalRef = useRef(null)

  useEffect(() => {
    Promise.all([api.getQuizzes(), api.getCurriculum()])
      .then(([quizzes, curriculum]) => {
        const subjectName = (id) => curriculum.find((s) => s.id === id)?.name || 'Unknown'
        // Mock exam = one question pulled from each real quiz across subjects — a real
        // cross-subject practice compilation, not fabricated content.
        const pooled = quizzes
          .filter((q) => q.questions.length > 0)
          .map((q) => ({ ...q.questions[0], subject: subjectName(q.subjectId) }))
        setExamQuestions(pooled)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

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

  function handleAnswer(qIndex, optIndex) {
    setAnswers((prev) => ({ ...prev, [qIndex]: optIndex }))
  }

  function handleSubmit() {
    clearInterval(intervalRef.current)
    setSubmitted(true)
  }

  function handleNext() {
    if (questionIndex < examQuestions.length - 1) {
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
    setSecondsLeft(DURATION_MINUTES * 60)
  }

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  const score = examQuestions.filter((q, i) => answers[i] === q.correctAnswer).length
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  if (examQuestions.length === 0) {
    return (
      <div className="card">
        <h2>{t('mockExam.title')}</h2>
        <p className="muted">No quizzes exist yet across subjects — an admin needs to add some before a mock exam can be assembled.</p>
      </div>
    )
  }

  if (!started) {
    return (
      <div className="card">
        <h2>{t('mockExam.title')}</h2>
        <p className="muted">{t('mockExam.subtitle')}</p>
        <p className="muted">Cross-Subject Mock Exam — {DURATION_MINUTES} min, {examQuestions.length} questions</p>
        <button className="btn-cta-standalone" onClick={() => setStarted(true)}>{t('mockExam.start')}</button>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="card">
        <h2>{t('mockExam.results')}</h2>
        {autoSubmitted && <p className="form-error">{t('mockExam.autoSubmitted')}</p>}
        <p className="result-score">{t('quiz.score')}: {score} / {examQuestions.length}</p>

        <h3>{t('mockExam.reviewAnswers')}</h3>
        {examQuestions.map((q, idx) => {
          const isCorrect = answers[idx] === q.correctAnswer
          const yourAnswer = answers[idx] !== undefined ? q.options[answers[idx]] : '—'
          return (
            <div className="quiz-question" key={idx}>
              <p><strong>{idx + 1}. [{q.subject}] {q.question}</strong></p>
              <p className={isCorrect ? 'form-success' : 'form-error'}>
                {t('mockExam.yourAnswer')}: {yourAnswer} {isCorrect ? `(${t('mockExam.correct')})` : `(${t('mockExam.correctAnswer')}: ${q.options[q.correctAnswer]})`}
              </p>
            </div>
          )
        })}

        <button className="btn-cta-standalone" onClick={handleRetake}>{t('mockExam.retake')}</button>
      </div>
    )
  }

  const total = examQuestions.length
  const q = examQuestions[questionIndex]
  const progressPct = ((questionIndex + 1) / total) * 100
  const isLast = questionIndex === total - 1

  return (
    <div className="card">
      <div className="row-between exam-header">
        <h2>Cross-Subject Mock Exam</h2>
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
          {q.options.map((opt, optIndex) => (
            <label key={opt} className="quiz-option">
              <input
                type="radio"
                name={`exam-q-${questionIndex}`}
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
        <button className="btn-cta-solid" onClick={handleNext} disabled={answers[questionIndex] === undefined}>
          {isLast ? t('mockExam.submit') : t('quiz.next')}
        </button>
      </div>
    </div>
  )
}

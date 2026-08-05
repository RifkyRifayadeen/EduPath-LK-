import { useState } from 'react'
import { mockCurriculum, mockQuizzes, mockWeaknesses } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

export default function Quiz() {
  const { t } = useLanguage()
  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [subtopic, setSubtopic] = useState('')

  const [activeQuiz, setActiveQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [questionIndex, setQuestionIndex] = useState(0)

  const subjectData = mockCurriculum.find((s) => s.subject === subject)
  const topics = subjectData?.topics || []
  const topicData = topics.find((t2) => t2.topic === topic)
  const subtopics = topicData?.subtopics || []

  const matchedQuiz = mockQuizzes.find(
    (q) => q.subject === subject && q.topic === topic && q.subtopic === subtopic
  )

  function handleSubjectChange(value) {
    setSubject(value)
    setTopic('')
    setSubtopic('')
  }

  function handleTopicChange(value) {
    setTopic(value)
    setSubtopic('')
  }

  function pickFromRecommended(w) {
    setSubject(w.subject)
    setTopic(w.topic)
    setSubtopic(w.subtopic)
  }

  function handleStart() {
    if (matchedQuiz) {
      setActiveQuiz(matchedQuiz)
      setAnswers({})
      setSubmitted(false)
      setQuestionIndex(0)
    }
  }

  function handleAnswer(qid, option) {
    setAnswers((prev) => ({ ...prev, [qid]: option }))
  }

  function handleNext() {
    if (questionIndex < activeQuiz.questions.length - 1) {
      setQuestionIndex((i) => i + 1)
    } else {
      setSubmitted(true)
    }
  }

  function handlePrevious() {
    setQuestionIndex((i) => Math.max(0, i - 1))
  }

  function handleTryAnother() {
    setActiveQuiz(null)
    setSubmitted(false)
    setAnswers({})
    setQuestionIndex(0)
  }

  if (activeQuiz && submitted) {
    const score = activeQuiz.questions.filter((q) => answers[q.id] === q.answer).length
    return (
      <div className="card">
        <h2>{t('quiz.results')} — {activeQuiz.subtopic}</h2>
        <p className="result-score">{t('quiz.score')}: {score} / {activeQuiz.questions.length}</p>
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
          <span className="quiz-progress-title">{activeQuiz.subtopic}</span>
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
            {isLast ? t('quiz.submit') : t('quiz.next')}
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
        <select value={subject} onChange={(e) => handleSubjectChange(e.target.value)}>
          <option value="">{t('quiz.selectSubject')}</option>
          {mockCurriculum.map((s) => (
            <option key={s.id} value={s.subject}>{s.subject}</option>
          ))}
        </select>

        <label className="quiz-select-label">{t('quiz.topicLabel')}</label>
        <select value={topic} onChange={(e) => handleTopicChange(e.target.value)} disabled={!subject}>
          <option value="">{t('quiz.selectTopic')}</option>
          {topics.map((t2) => (
            <option key={t2.id} value={t2.topic}>{t2.topic}</option>
          ))}
        </select>

        <label className="quiz-select-label">{t('quiz.subtopicLabel')}</label>
        <select value={subtopic} onChange={(e) => setSubtopic(e.target.value)} disabled={!topic}>
          <option value="">{t('quiz.selectSubtopic')}</option>
          {subtopics.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        <div className="ai-hint-banner">{t('quiz.aiHint')}</div>

        {subtopic && !matchedQuiz && <p className="form-error">{t('quiz.noQuizYet')}</p>}

        <button className="btn-cta-standalone" onClick={handleStart} disabled={!matchedQuiz}>{t('quiz.start')}</button>
      </div>

      <h4 className="section-eyebrow">{t('quiz.aiRecommended')}</h4>
      <div className="recommended-list">
        {mockWeaknesses.map((w) => (
          <div className="recommended-row" key={w.id} onClick={() => pickFromRecommended(w)}>
            <div>
              <div className="recommended-title">{w.subtopic}</div>
              <div className="muted">{w.subject}</div>
            </div>
            <div className="recommended-right">
              <span className="badge badge-high">{w.accuracy}% accuracy</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

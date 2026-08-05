import { useState } from 'react'
import { mockQuizzes, mockCurriculum } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

let nextQuizId = 100
let nextQuestionId = 100

const emptyQuestionForm = { question: '', option1: '', option2: '', option3: '', option4: '', answer: '' }

export default function ManageQuizzes() {
  const { t } = useLanguage()
  const [quizzes, setQuizzes] = useState(mockQuizzes)

  const [showAddQuiz, setShowAddQuiz] = useState(false)
  const [newSubject, setNewSubject] = useState('')
  const [newTopic, setNewTopic] = useState('')
  const [newSubtopic, setNewSubtopic] = useState('')
  const [addQuizError, setAddQuizError] = useState('')

  const [addQuestionFor, setAddQuestionFor] = useState(null)
  const [questionForm, setQuestionForm] = useState(emptyQuestionForm)

  const subjectData = mockCurriculum.find((s) => s.subject === newSubject)
  const topics = subjectData?.topics || []
  const topicData = topics.find((t2) => t2.topic === newTopic)
  const subtopics = topicData?.subtopics || []

  function handleSubjectChange(value) {
    setNewSubject(value)
    setNewTopic('')
    setNewSubtopic('')
  }

  function handleTopicChange(value) {
    setNewTopic(value)
    setNewSubtopic('')
  }

  function handleAddQuiz(e) {
    e.preventDefault()
    setAddQuizError('')
    if (!newSubject || !newTopic || !newSubtopic) {
      setAddQuizError('Select a subject, topic, and sub-topic.')
      return
    }
    const exists = quizzes.some(
      (q) => q.subject === newSubject && q.topic === newTopic && q.subtopic === newSubtopic
    )
    if (exists) {
      setAddQuizError('A quiz for this sub-topic already exists below.')
      return
    }
    const id = `q${nextQuizId++}`
    setQuizzes((prev) => [...prev, { id, subject: newSubject, topic: newTopic, subtopic: newSubtopic, questions: [] }])
    setNewSubject('')
    setNewTopic('')
    setNewSubtopic('')
    setShowAddQuiz(false)
  }

  function removeQuiz(quizId) {
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId))
  }

  function removeQuestion(quizId, questionId) {
    setQuizzes((prev) =>
      prev.map((q) => (q.id === quizId ? { ...q, questions: q.questions.filter((qq) => qq.id !== questionId) } : q))
    )
  }

  function editQuestion(quizId, question) {
    const text = window.prompt('Edit question text', question.question)
    if (!text || !text.trim()) return
    setQuizzes((prev) =>
      prev.map((q) =>
        q.id === quizId
          ? { ...q, questions: q.questions.map((qq) => (qq.id === question.id ? { ...qq, question: text.trim() } : qq)) }
          : q
      )
    )
  }

  function startAddQuestion(quizId) {
    setAddQuestionFor(quizId)
    setQuestionForm(emptyQuestionForm)
  }

  function handleAddQuestion(quizId) {
    const { question, option1, option2, option3, option4, answer } = questionForm
    const options = [option1, option2, option3, option4].map((o) => o.trim()).filter(Boolean)
    if (!question.trim() || options.length < 2 || !answer.trim()) return
    if (!options.includes(answer.trim())) return
    const id = `qq${nextQuestionId++}`
    setQuizzes((prev) =>
      prev.map((q) =>
        q.id === quizId
          ? { ...q, questions: [...q.questions, { id, question: question.trim(), options, answer: answer.trim() }] }
          : q
      )
    )
    setAddQuestionFor(null)
    setQuestionForm(emptyQuestionForm)
  }

  return (
    <div>
      <div className="row-between">
        <h2>{t('admin.manageQuizzes')}</h2>
        <button className="btn-cta-solid" onClick={() => setShowAddQuiz((v) => !v)}>+ Add New Quiz</button>
      </div>

      {showAddQuiz && (
        <div className="card add-subject-panel">
          <h4>New Quiz</h4>
          <p className="muted">Pick the sub-topic this quiz belongs to — questions are added afterward.</p>
          <form className="inline-form" onSubmit={handleAddQuiz}>
            <select value={newSubject} onChange={(e) => handleSubjectChange(e.target.value)}>
              <option value="">{t('quiz.selectSubject')}</option>
              {mockCurriculum.map((s) => (
                <option key={s.id} value={s.subject}>{s.subject}</option>
              ))}
            </select>
            <select value={newTopic} onChange={(e) => handleTopicChange(e.target.value)} disabled={!newSubject}>
              <option value="">{t('quiz.selectTopic')}</option>
              {topics.map((t2) => (
                <option key={t2.id} value={t2.topic}>{t2.topic}</option>
              ))}
            </select>
            <select value={newSubtopic} onChange={(e) => setNewSubtopic(e.target.value)} disabled={!newTopic}>
              <option value="">{t('quiz.selectSubtopic')}</option>
              {subtopics.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <button type="submit">{t('common.add')}</button>
            <button type="button" className="btn-secondary-outline" onClick={() => setShowAddQuiz(false)}>
              {t('common.cancel')}
            </button>
          </form>
          {addQuizError && <p className="form-error">{addQuizError}</p>}
        </div>
      )}

      {quizzes.map((q) => (
        <div className="card" key={q.id}>
          <div className="row-between">
            <h3>{q.subject} › {q.topic} › {q.subtopic}</h3>
            <button className="btn-small btn-danger" onClick={() => removeQuiz(q.id)}>{t('common.delete')} Quiz</button>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Question</th><th>Options</th><th>Correct Answer</th><th>{t('common.actions')}</th></tr>
            </thead>
            <tbody>
              {q.questions.map((qq) => (
                <tr key={qq.id}>
                  <td>{qq.question}</td>
                  <td>{qq.options.join(', ')}</td>
                  <td><span className="badge badge-low">{qq.answer}</span></td>
                  <td>
                    <button className="btn-small" onClick={() => editQuestion(q.id, qq)}>{t('common.edit')}</button>
                    <button className="btn-small btn-danger" onClick={() => removeQuestion(q.id, qq.id)}>{t('common.delete')}</button>
                  </td>
                </tr>
              ))}
              {q.questions.length === 0 && (
                <tr><td colSpan={4} className="muted">No questions yet.</td></tr>
              )}
            </tbody>
          </table>

          {addQuestionFor === q.id ? (
            <div className="add-question-form">
              <input
                placeholder="Question text"
                value={questionForm.question}
                onChange={(e) => setQuestionForm((f) => ({ ...f, question: e.target.value }))}
              />
              <div className="add-question-options">
                <input placeholder="Option 1" value={questionForm.option1} onChange={(e) => setQuestionForm((f) => ({ ...f, option1: e.target.value }))} />
                <input placeholder="Option 2" value={questionForm.option2} onChange={(e) => setQuestionForm((f) => ({ ...f, option2: e.target.value }))} />
                <input placeholder="Option 3" value={questionForm.option3} onChange={(e) => setQuestionForm((f) => ({ ...f, option3: e.target.value }))} />
                <input placeholder="Option 4" value={questionForm.option4} onChange={(e) => setQuestionForm((f) => ({ ...f, option4: e.target.value }))} />
              </div>
              <input
                placeholder="Correct answer (must match one option exactly)"
                value={questionForm.answer}
                onChange={(e) => setQuestionForm((f) => ({ ...f, answer: e.target.value }))}
              />
              <div className="inline-form" style={{ marginBottom: 0 }}>
                <button className="btn-small" onClick={() => handleAddQuestion(q.id)}>{t('common.add')} Question</button>
                <button className="btn-small" onClick={() => setAddQuestionFor(null)}>{t('common.cancel')}</button>
              </div>
            </div>
          ) : (
            <button className="btn-small" onClick={() => startAddQuestion(q.id)}>+ Add Question</button>
          )}
        </div>
      ))}
    </div>
  )
}

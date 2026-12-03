import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import TranslationFields, { TRANSLATION_LANGUAGES, translationForm } from '../../components/admin/TranslationFields'
import { useLanguage } from '../../LanguageContext'

const emptyQuestionForm = {
  question: '', option1: '', option2: '', option3: '', option4: '', answer: '',
  difficulty: 'medium', skill: 'recall', concept: '', explanation: '',
}
const DIFFICULTY_LABELS = { medium: 'Medium', hard: 'Hard' }
const SKILL_LABELS = { recall: 'Recall', application: 'Problem solving', reasoning: 'Critical thinking' }

// Which of Sinhala and Tamil students can see for a question.
function TranslationStatus({ question, translations }) {
  const missing = TRANSLATION_LANGUAGES.filter(([code]) => !translations?.[code]).map(([, label]) => label)
  const noReason = question.explanation
    ? TRANSLATION_LANGUAGES.filter(([code]) => translations?.[code] && !translations[code].explanation).map(([, label]) => label)
    : []
  return (
    <div className="tr-status">
      {missing.length === 0 && noReason.length === 0 && <span className="badge badge-low">Sinhala and Tamil ready</span>}
      {missing.length > 0 && <span className="badge badge-medium">No {missing.join(' or ')} translation</span>}
      {noReason.length > 0 && <span className="badge badge-medium">{noReason.join(' and ')} explanation missing</span>}
    </div>
  )
}

function TranslationEditor({ question, translations, onSave, onCancel }) {
  const [form, setForm] = useState(() => translationForm(translations, question.options.length))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const panel = useRef(null)

  useEffect(() => { panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [])

  async function submit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave(form)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form className="tr-panel" ref={panel} onSubmit={submit}>
      <h4>Sinhala and Tamil for this question</h4>
      <p><strong>{question.question}</strong></p>
      {question.explanation && <p className="muted">Explanation: {question.explanation}</p>}
      <TranslationFields english={question} value={form} onChange={setForm} />
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="tr-actions">
        <button type="submit" className="btn-cta-solid" disabled={saving}>Save translations</button>
        <button type="button" className="btn-secondary-outline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function ManageQuizzes() {
  const { t } = useLanguage()
  const [curriculum, setCurriculum] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [translations, setTranslations] = useState(null) // {quizId: [per question]}; null if unavailable
  const [translating, setTranslating] = useState(null) // {quizId, index} of the question being translated
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showAddQuiz, setShowAddQuiz] = useState(false)
  const [newSubjectId, setNewSubjectId] = useState('')
  const [newTopicId, setNewTopicId] = useState('')
  const [newSubtopicId, setNewSubtopicId] = useState('')
  const [addQuizError, setAddQuizError] = useState('')

  const [addQuestionFor, setAddQuestionFor] = useState(null)
  const [aiEnabled, setAiEnabled] = useState(false)
  const [questionForm, setQuestionForm] = useState(emptyQuestionForm)

  function reload() {
    // A backend that hasn't been restarted yet has no translations route; the page still works.
    return Promise.all([api.getCurriculum(), api.getQuizzes(), api.getQuizTranslations().catch(() => null)])
      .then(([c, q, tr]) => { setCurriculum(c); setQuizzes(q); setTranslations(tr) })
      .catch((err) => setError(err.message))
  }

  useEffect(() => { reload().finally(() => setLoading(false)) }, [])
  useEffect(() => {
    // If the backend is older than this page (404), still show the button: that page explains what to do.
    api.getAiQuestionStatus().then((s) => setAiEnabled(s.enabled)).catch((err) => setAiEnabled(err.status === 404))
  }, [])

  if (loading) return <div className="card">Loading...</div>

  function nameFor(kind, id) {
    for (const s of curriculum) {
      if (kind === 'subject' && s.id === id) return s.name
      for (const t2 of s.topics) {
        if (kind === 'topic' && t2.id === id) return t2.name
        for (const st of t2.subtopics) {
          if (kind === 'subtopic' && st.id === id) return st.name
        }
      }
    }
    return '—'
  }

  const subjectData = curriculum.find((s) => s.id === newSubjectId)
  const topics = subjectData?.topics || []
  const topicData = topics.find((t2) => t2.id === newTopicId)
  const subtopics = topicData?.subtopics || []

  function handleSubjectChange(value) {
    setNewSubjectId(value)
    setNewTopicId('')
    setNewSubtopicId('')
  }

  function handleTopicChange(value) {
    setNewTopicId(value)
    setNewSubtopicId('')
  }

  async function handleAddQuiz(e) {
    e.preventDefault()
    setAddQuizError('')
    if (!newSubjectId || !newTopicId || !newSubtopicId) {
      setAddQuizError('Select a subject, topic, and sub-topic.')
      return
    }
    const exists = quizzes.some((q) => q.subtopicId === newSubtopicId)
    if (exists) {
      setAddQuizError('A quiz for this sub-topic already exists below.')
      return
    }
    try {
      await api.createQuiz(newSubjectId, newTopicId, newSubtopicId)
      setNewSubjectId('')
      setNewTopicId('')
      setNewSubtopicId('')
      setShowAddQuiz(false)
      await reload()
    } catch (err) { setAddQuizError(err.message) }
  }

  async function removeQuiz(quizId) {
    if (!window.confirm('Delete this quiz and all its questions?')) return
    try { await api.deleteQuiz(quizId); await reload() } catch (err) { setError(err.message) }
  }

  async function saveTranslations(quiz, index, form) {
    await api.saveQuizTranslations(quiz.id, index, quiz.questions[index].question, form)
    await reload()
    setTranslating(null)
  }

  async function removeQuestion(quiz, index) {
    setTranslating(null) // the question numbers change
    const nextQuestions = quiz.questions.filter((_, i) => i !== index)
    try { await api.updateQuizQuestions(quiz.id, nextQuestions); await reload() } catch (err) { setError(err.message) }
  }

  async function editQuestion(quiz, index) {
    const current = quiz.questions[index]
    const text = window.prompt('Edit question text', current.question)
    if (!text || !text.trim()) return
    const nextQuestions = quiz.questions.map((q, i) => (i === index ? { ...q, question: text.trim() } : q))
    try { await api.updateQuizQuestions(quiz.id, nextQuestions); await reload() } catch (err) { setError(err.message) }
  }

  function startAddQuestion(quizId) {
    setAddQuestionFor(quizId)
    setQuestionForm(emptyQuestionForm)
  }

  async function handleAddQuestion(quiz) {
    const { question, option1, option2, option3, option4, answer, difficulty, skill } = questionForm
    const options = [option1, option2, option3, option4].map((o) => o.trim()).filter(Boolean)
    const correctAnswer = options.indexOf(answer.trim())
    if (!question.trim() || options.length < 2 || correctAnswer === -1) {
      setError('Fill the question, at least 2 options, and an answer that matches one option exactly.')
      return
    }
    const added = { question: question.trim(), options, correctAnswer, difficulty, skill }
    if (questionForm.concept.trim()) added.concept = questionForm.concept.trim()
    if (questionForm.explanation.trim()) added.explanation = questionForm.explanation.trim()
    setError('')
    const nextQuestions = [...quiz.questions, added]
    try {
      await api.updateQuizQuestions(quiz.id, nextQuestions)
      setAddQuestionFor(null)
      setQuestionForm(emptyQuestionForm)
      await reload()
    } catch (err) { setError(err.message) }
  }

  return (
    <div>
      <div className="row-between">
        <h2>{t('admin.manageQuizzes')}</h2>
        <div className="header-actions">
          {aiEnabled && <Link className="btn-secondary-outline" to="/admin/ai-questions">AI Search Questions</Link>}
          <button className="btn-cta-solid" onClick={() => setShowAddQuiz((v) => !v)}>+ Add New Quiz</button>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      {showAddQuiz && (
        <div className="card add-subject-panel">
          <h4>New Quiz</h4>
          <p className="muted">Pick the sub-topic this quiz belongs to — questions are added afterward.</p>
          <form className="inline-form" onSubmit={handleAddQuiz}>
            <select value={newSubjectId} onChange={(e) => handleSubjectChange(e.target.value)}>
              <option value="">{t('quiz.selectSubject')}</option>
              {curriculum.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select value={newTopicId} onChange={(e) => handleTopicChange(e.target.value)} disabled={!newSubjectId}>
              <option value="">{t('quiz.selectTopic')}</option>
              {topics.map((t2) => (
                <option key={t2.id} value={t2.id}>{t2.name}</option>
              ))}
            </select>
            <select value={newSubtopicId} onChange={(e) => setNewSubtopicId(e.target.value)} disabled={!newTopicId}>
              <option value="">{t('quiz.selectSubtopic')}</option>
              {subtopics.map((st) => (
                <option key={st.id} value={st.id}>{st.name}</option>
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
            <h3>{nameFor('subject', q.subjectId)} › {nameFor('topic', q.topicId)} › {nameFor('subtopic', q.subtopicId)}</h3>
            <button className="btn-small btn-danger" onClick={() => removeQuiz(q.id)}>{t('common.delete')} Quiz</button>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Question</th><th>Level</th><th>Options</th><th>Correct Answer</th><th>{t('common.actions')}</th></tr>
            </thead>
            <tbody>
              {q.questions.map((qq, idx) => (
                <tr key={idx}>
                  <td style={{ whiteSpace: 'normal', minWidth: 220 }}>
                    {qq.question}
                    {translations && <TranslationStatus question={qq} translations={translations[q.id]?.[idx]} />}
                  </td>
                  <td>
                    {DIFFICULTY_LABELS[qq.difficulty]
                      ? <span className={`badge ${qq.difficulty === 'hard' ? 'badge-high' : 'badge-type'}`}>{DIFFICULTY_LABELS[qq.difficulty]}</span>
                      : <span className="muted">Not set</span>}
                  </td>
                  <td style={{ whiteSpace: 'normal' }}>{qq.options.join(', ')}</td>
                  <td><span className="badge badge-low">{qq.options[qq.correctAnswer]}</span></td>
                  <td>
                    <div className="tr-row-actions">
                      <button className="btn-small" onClick={() => editQuestion(q, idx)}>{t('common.edit')}</button>
                      {translations && (
                        <button className="btn-small" onClick={() => setTranslating({ quizId: q.id, index: idx })}>Translations</button>
                      )}
                      <button className="btn-small btn-danger" onClick={() => removeQuestion(q, idx)}>{t('common.delete')}</button>
                    </div>
                  </td>
                </tr>
              ))}
              {q.questions.length === 0 && (
                <tr><td colSpan={5} className="muted">No questions yet.</td></tr>
              )}
            </tbody>
          </table>

          {translating?.quizId === q.id && q.questions[translating.index] && (
            <TranslationEditor
              key={translating.index}
              question={q.questions[translating.index]}
              translations={translations?.[q.id]?.[translating.index]}
              onSave={(form) => saveTranslations(q, translating.index, form)}
              onCancel={() => setTranslating(null)}
            />
          )}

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
              <div className="add-question-options">
                <select aria-label="Difficulty" value={questionForm.difficulty} onChange={(e) => setQuestionForm((f) => ({ ...f, difficulty: e.target.value }))}>
                  {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => <option key={value} value={value}>Level: {label}</option>)}
                </select>
                <select aria-label="Skill tested" value={questionForm.skill} onChange={(e) => setQuestionForm((f) => ({ ...f, skill: e.target.value }))}>
                  {Object.entries(SKILL_LABELS).map(([value, label]) => <option key={value} value={value}>Tests: {label}</option>)}
                </select>
              </div>
              <input
                placeholder="Concept, e.g. Cell membrane (optional, used to find knowledge gaps)"
                value={questionForm.concept}
                onChange={(e) => setQuestionForm((f) => ({ ...f, concept: e.target.value }))}
              />
              <input
                placeholder="Explanation shown after the quiz (optional)"
                value={questionForm.explanation}
                onChange={(e) => setQuestionForm((f) => ({ ...f, explanation: e.target.value }))}
              />
              <div className="inline-form" style={{ marginBottom: 0 }}>
                <button className="btn-small" onClick={() => handleAddQuestion(q)}>{t('common.add')} Question</button>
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

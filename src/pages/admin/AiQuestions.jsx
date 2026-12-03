import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import TranslationFields, { TRANSLATION_LANGUAGES, translationForm } from '../../components/admin/TranslationFields'
import './ai-questions.css'

const GRADES = ['Grade 10', 'Grade 11']
const COUNTS = [5, 10, 15]
const MIXES = [['both', 'Half Medium, half Hard'], ['medium', 'Medium only'], ['hard', 'Hard only']]
const LEVELS = { medium: 'Medium', hard: 'Hard' }
const SKILLS = { recall: 'Recall', application: 'Problem solving', reasoning: 'Critical thinking' }
const SYLLABUS_CHECK = {
  found: ['aq-ok', 'Matches words in your syllabus content'],
  'not-found': ['aq-warn', 'Not found in your syllabus content. Check that it belongs to this topic'],
  none: ['aq-warn', 'The AI gave no syllabus line. Check that it belongs to this topic'],
}

function Message({ note }) {
  if (!note?.text) return null
  return <p className={`aq-note ${note.type === 'error' ? 'aq-bad' : 'aq-ok'}`} role="status">{note.text}</p>
}

function DraftEditor({ draft, saving, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({
    question: draft.question,
    options: [0, 1, 2, 3].map((i) => draft.options[i] || ''),
    correctAnswer: draft.correctAnswer,
    difficulty: draft.difficulty || 'medium',
    skill: draft.skill || 'recall',
    concept: draft.concept || '',
    explanation: draft.explanation || '',
    translations: translationForm(draft.translations, 4),
  }))
  const set = (changes) => setForm((current) => ({ ...current, ...changes }))

  return (
    <form className="aq-editor" onSubmit={(e) => { e.preventDefault(); onSave(form) }}>
      <label>
        Question
        <textarea rows={3} value={form.question} onChange={(e) => set({ question: e.target.value })} />
      </label>
      <fieldset>
        <legend>Options (select the one correct answer)</legend>
        {form.options.map((option, i) => (
          <div className="aq-option-edit" key={i}>
            <input
              type="radio"
              name={`correct-${draft.id}`}
              checked={form.correctAnswer === i}
              onChange={() => set({ correctAnswer: i })}
              aria-label={`Option ${i + 1} is correct`}
            />
            <input
              type="text"
              value={option}
              aria-label={`Option ${i + 1}`}
              onChange={(e) => set({ options: form.options.map((o, j) => (j === i ? e.target.value : o)) })}
            />
          </div>
        ))}
      </fieldset>
      <div className="aq-editor-row">
        <label>
          Level
          <select value={form.difficulty} onChange={(e) => set({ difficulty: e.target.value })}>
            {Object.entries(LEVELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Skill
          <select value={form.skill} onChange={(e) => set({ skill: e.target.value })}>
            {Object.entries(SKILLS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Concept
          <input type="text" value={form.concept} onChange={(e) => set({ concept: e.target.value })} />
        </label>
      </div>
      <label>
        Explanation
        <textarea rows={2} value={form.explanation} onChange={(e) => set({ explanation: e.target.value })} />
      </label>
      <TranslationFields english={form} value={form.translations} onChange={(translations) => set({ translations })} />
      <div className="aq-actions">
        <button type="submit" className="btn-cta-solid" disabled={saving}>Save changes</button>
        <button type="button" className="btn-secondary-outline" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

// The translation as students will see it, for the admin to read before approving.
function TranslationPreview({ draft, code, label }) {
  const t = draft.translations?.[code]
  if (!t?.question) return null
  return (
    <details className="tr-preview">
      <summary>{label} version</summary>
      <div lang={code}>
        <p>{t.question}</p>
        <ol type="A">
          {t.options.map((option, i) => <li key={i} className={i === draft.correctAnswer ? 'right' : ''}>{option}</li>)}
        </ol>
        {t.explanation && <p className="aq-small">{t.explanation}</p>}
      </div>
    </details>
  )
}

function DraftCard({ draft, number, busy, error, onApprove, onReject, onSave }) {
  const [editing, setEditing] = useState(false)
  const blocked = draft.problems.length > 0 || draft.duplicate?.where === 'saved'
  const [checkClass, checkText] = SYLLABUS_CHECK[draft.syllabusMatch]

  if (editing) {
    return (
      <li className="aq-draft">
        <DraftEditor
          draft={draft}
          saving={busy}
          onCancel={() => setEditing(false)}
          onSave={async (form) => { if (await onSave(draft, form)) setEditing(false) }}
        />
        {error && <p className="form-error" role="alert">{error}</p>}
      </li>
    )
  }

  return (
    <li className="aq-draft">
      <div className="aq-tags">
        <span className={`badge ${draft.difficulty === 'hard' ? 'badge-high' : 'badge-type'}`}>
          {LEVELS[draft.difficulty] || 'No level'}
        </span>
        <span className="badge badge-notes">{SKILLS[draft.skill]}</span>
        <span className="muted">{[draft.concept, draft.grade].filter(Boolean).join(' · ')}</span>
      </div>
      <p className="aq-question"><strong>{number}. {draft.question}</strong></p>
      <ul className="aq-options">
        {draft.options.map((option, i) => (
          <li key={i} className={i === draft.correctAnswer ? 'right' : ''}>
            <span>{'ABCDEFGH'[i]}. {option}</span>
            {i === draft.correctAnswer && <em>Correct answer</em>}
          </li>
        ))}
      </ul>
      {draft.explanation && <p className="aq-small"><strong>Why: </strong>{draft.explanation}</p>}
      {TRANSLATION_LANGUAGES.map(([code, label]) => <TranslationPreview key={code} draft={draft} code={code} label={label} />)}
      <p className={`aq-note ${checkClass}`}>
        {checkText}{draft.syllabusPoint ? <>: <q>{draft.syllabusPoint}</q></> : '.'}
      </p>
      {draft.problems.map((problem) => <p key={problem} className="aq-note aq-bad">{problem} Press Edit to fix it.</p>)}
      {draft.duplicate && (
        <p className={`aq-note ${draft.duplicate.where === 'saved' ? 'aq-bad' : 'aq-warn'}`}>
          {draft.duplicate.where === 'saved'
            ? 'Repeat: the quiz questions already have '
            : 'Looks the same as an earlier draft. Only one of the two can be saved: '}
          <q>{draft.duplicate.question}</q>
        </p>
      )}
      <div className="aq-actions">
        <button type="button" className="btn-cta-solid" disabled={busy || blocked} onClick={() => onApprove(draft)}>Approve</button>
        <button type="button" className="btn-secondary-outline" disabled={busy} onClick={() => setEditing(true)}>Edit</button>
        <button type="button" className="btn-small btn-danger" disabled={busy} onClick={() => onReject(draft)}>Reject</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </li>
  )
}

export default function AiQuestions() {
  const [status, setStatus] = useState(null)
  const [curriculum, setCurriculum] = useState([])
  const [loadError, setLoadError] = useState('')
  const [grade, setGrade] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [unitId, setUnitId] = useState('') // "Syllabus": the unit, e.g. Biology
  const [subtopicId, setSubtopicId] = useState('') // "Topic", e.g. Cell Structure
  const [data, setData] = useState(null)
  const [points, setPoints] = useState('')
  const [pdfFile, setPdfFile] = useState(null)
  const [fileInputKey, setFileInputKey] = useState(0)
  const [count, setCount] = useState(10)
  const [mix, setMix] = useState('both')
  const [prompt, setPrompt] = useState(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState('')
  const [notes, setNotes] = useState({})
  const [draftErrors, setDraftErrors] = useState({})
  const promptRef = useRef(null)
  const reviewRef = useRef(null)
  const openTopic = useRef('')

  useEffect(() => {
    Promise.all([api.getAiQuestionStatus(), api.getCurriculum()])
      .then(([statusData, curriculumData]) => { setStatus(statusData); setCurriculum(curriculumData) })
      .catch((err) => setLoadError(err.status === 404
        ? 'The AI questions service was not found. Restart the backend, then reload this page.'
        : err.message))
  }, [])

  const note = (section, type, text) => setNotes((current) => ({ ...current, [section]: { type, text } }))

  // Loads one topic; an answer for a topic that is no longer selected is ignored.
  async function loadTopic(id) {
    const next = await api.getAiTopic(id)
    if (openTopic.current !== id) return null
    setData(next)
    return next
  }

  useEffect(() => {
    openTopic.current = subtopicId
    setData(null)
    setPrompt(null)
    setReply('')
    setNotes({})
    setDraftErrors({})
    setPdfFile(null)
    if (!subtopicId) return
    loadTopic(subtopicId)
      .then((next) => next && setPoints(next.content.learningPoints))
      .catch((err) => note('topic', 'error', err.message))
  }, [subtopicId])

  async function run(section, work) {
    setBusy(section)
    note(section, '', '')
    try {
      await work()
    } catch (err) {
      note(section, 'error', err.message)
    } finally {
      setBusy('')
    }
  }

  const showContent = (content) => {
    setData((current) => ({ ...current, content }))
    setPrompt(null) // the instructions must be rebuilt from the new content
  }

  const savePoints = () => run('syllabus', async () => {
    showContent(await api.saveSyllabusContent(subtopicId, points))
    note('syllabus', 'ok', 'Learning points saved.')
  })

  const addPdf = () => run('syllabus', async () => {
    showContent(await api.uploadSyllabusPdf(subtopicId, pdfFile))
    setPdfFile(null)
    setFileInputKey((k) => k + 1)
    note('syllabus', 'ok', 'PDF text added. Open the preview and check that it is readable.')
  })

  const removePdf = () => run('syllabus', async () => {
    showContent(await api.removeSyllabusPdf(subtopicId))
    note('syllabus', 'ok', 'PDF text removed.')
  })

  const search = () => run('search', async () => {
    if (points.trim() !== data.content.learningPoints) {
      showContent(await api.saveSyllabusContent(subtopicId, points))
    }
    setPrompt(await api.buildAiPrompt(subtopicId, { grade, count, mix }))
  })

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt.prompt)
    } catch {
      promptRef.current.select()
      document.execCommand('copy')
    }
    note('search', 'ok', 'Instructions copied. Now open Gemini and paste them.')
  }

  const importReply = () => run('import', async () => {
    const result = await api.importAiReply(subtopicId, grade, reply)
    setReply('')
    await loadTopic(subtopicId)
    note('import', 'ok', [
      `${result.added} question(s) added for review.`,
      result.alreadyListed ? `${result.alreadyListed} skipped because they are already listed.` : '',
      result.unreadable ? `${result.unreadable} could not be read.` : '',
    ].filter(Boolean).join(' '))
    reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })

  // Approve, reject or save one draft, then reload the list.
  async function reviewDraft(draft, work, done) {
    setBusy(draft.id)
    setDraftErrors((current) => ({ ...current, [draft.id]: '' }))
    try {
      await work()
      await loadTopic(subtopicId)
      if (done) note('review', 'ok', done)
      return true
    } catch (err) {
      setDraftErrors((current) => ({ ...current, [draft.id]: err.message }))
      await loadTopic(subtopicId).catch(() => {})
      return false
    } finally {
      setBusy('')
    }
  }

  const approve = (draft) => reviewDraft(draft, () => api.approveAiDraft(draft.id), 'Approved. It is now in the quiz questions.')
  const reject = (draft) => reviewDraft(draft, () => api.rejectAiDraft(draft.id), 'Rejected. Students will not see it.')
  const saveEdit = (draft, form) => reviewDraft(draft, () => api.updateAiDraft(draft.id, form), 'Changes saved. Check the question, then approve it.')

  if (loadError) return <div className="card form-error">{loadError}</div>
  if (!status) return <div className="card">Loading...</div>
  if (!status.enabled) {
    return (
      <div className="card">
        <h3>AI questions are turned off</h3>
        <p className="muted">To turn them on, remove AI_QUESTIONS=off from backend/.env and restart the backend.</p>
        <Link to="/admin/quizzes">Back to Manage Quizzes</Link>
      </div>
    )
  }

  const subjects = curriculum.filter((s) => !s.grade || s.grade === grade)
  const subject = curriculum.find((s) => s.id === subjectId)
  const unit = subject?.topics.find((x) => x.id === unitId)
  const hasContent = Boolean(points.trim() || data?.content.pdf)

  const chooseGrade = (value) => {
    setGrade(value)
    if (subject && subject.grade && subject.grade !== value) {
      setSubjectId('')
      setUnitId('')
      setSubtopicId('')
    } else {
      setPrompt(null)
    }
  }

  return (
    <div>
      <div className="row-between">
        <div>
          <h2>AI Search Questions</h2>
          <p className="muted subjects-subtitle">
            The AI drafts questions from your syllabus. Students see a question only after you approve it.
          </p>
        </div>
        <div className="header-actions">
          <Link className="btn-secondary-outline" to="/admin/quizzes">Back to Manage Quizzes</Link>
        </div>
      </div>

      <div className="card">
        <h3>1. Choose the topic</h3>
        <div className="aq-select-grid">
          <label className="aq-label">
            Grade
            <select value={grade} onChange={(e) => chooseGrade(e.target.value)}>
              <option value="">Select grade...</option>
              {GRADES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </label>
          <label className="aq-label">
            Subject
            <select value={subjectId} disabled={!grade} onChange={(e) => { setSubjectId(e.target.value); setUnitId(''); setSubtopicId('') }}>
              <option value="">Select subject...</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.grade ? s.name : `${s.name} (grade not set)`}</option>)}
            </select>
          </label>
          <label className="aq-label">
            Syllabus
            <select value={unitId} disabled={!subject} onChange={(e) => { setUnitId(e.target.value); setSubtopicId('') }}>
              <option value="">Select syllabus unit...</option>
              {subject?.topics.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="aq-label">
            Topic
            <select value={subtopicId} disabled={!unit} onChange={(e) => setSubtopicId(e.target.value)}>
              <option value="">Select topic...</option>
              {unit?.subtopics.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
        </div>
        {subject && !subject.grade && (
          <p className="aq-small">This subject has no grade yet. You can set it in Manage Subjects.</p>
        )}
        <p className="aq-small">Add new subjects, syllabus units and topics in <Link to="/admin/subjects">Manage Subjects</Link>.</p>
        <Message note={notes.topic} />
      </div>

      {data && grade && (
        <>
          <div className="card">
            <h3>2. Syllabus content for {data.subtopic.name}</h3>
            <p className="muted">The AI must use only this. Add learning points, a syllabus PDF, or both.</p>
            <label className="aq-label" htmlFor="aq-points">Learning points</label>
            <textarea
              id="aq-points"
              className="aq-textarea"
              rows={5}
              maxLength={20000}
              placeholder={'One point on each line, for example:\nStudents describe what the cell membrane does.'}
              value={points}
              onChange={(e) => { setPoints(e.target.value); setPrompt(null) }}
            />
            <div className="aq-actions">
              <button type="button" className="btn-cta-solid" disabled={busy === 'syllabus' || points.trim() === data.content.learningPoints} onClick={savePoints}>
                Save learning points
              </button>
            </div>

            <div className="aq-section">
              <span className="aq-label">Syllabus PDF</span>
              {data.content.pdf ? (
                <>
                  <p className="aq-small">
                    <strong>{data.content.pdf.name}</strong>: {data.content.pdf.pages} page(s), {data.content.pdf.chars.toLocaleString()} characters
                    {data.content.pdf.truncated ? ' (very long: only the first 200,000 are kept)' : ''}.
                  </p>
                  <details>
                    <summary className="aq-small">Preview the text (check that it is readable)</summary>
                    <pre className="aq-pdf-preview">{data.content.pdf.preview}</pre>
                  </details>
                </>
              ) : (
                <p className="aq-small">No PDF text yet. This is separate from Manage Resources, which makes study notes.</p>
              )}
              <div className="aq-actions">
                <input
                  key={fileInputKey}
                  type="file"
                  accept="application/pdf"
                  aria-label="Choose a syllabus PDF"
                  onChange={(e) => setPdfFile(e.target.files[0] || null)}
                />
                <button type="button" className="btn-secondary-outline" disabled={!pdfFile || busy === 'syllabus'} onClick={addPdf}>
                  {busy === 'syllabus' && pdfFile ? 'Reading PDF...' : data.content.pdf ? 'Replace PDF text' : 'Add PDF text'}
                </button>
                {data.content.pdf && (
                  <button type="button" className="btn-small btn-danger" disabled={busy === 'syllabus'} onClick={removePdf}>Remove PDF text</button>
                )}
              </div>
            </div>
            <Message note={notes.syllabus} />
          </div>

          <div className="card">
            <h3>3. Get questions</h3>
            <div className="aq-select-grid">
              <label className="aq-label">
                How many
                <select value={count} onChange={(e) => { setCount(Number(e.target.value)); setPrompt(null) }}>
                  {COUNTS.map((c) => <option key={c} value={c}>{c} questions</option>)}
                </select>
              </label>
              <label className="aq-label">
                Level
                <select value={mix} onChange={(e) => { setMix(e.target.value); setPrompt(null) }}>
                  {MIXES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
            <div className="aq-actions">
              <button type="button" className="btn-cta-solid" disabled={!hasContent || busy === 'search'} onClick={search}>
                AI Search Questions
              </button>
              {!hasContent && <span className="aq-small">Add syllabus content first.</span>}
            </div>

            {prompt && (
              <div className="aq-section">
                <p className="aq-small">
                  The instructions below ask the AI to write new questions from your syllabus and check the facts.
                  Your app does not connect to Gemini: you use the {status.provider.name} yourself.
                </p>
                <ol className="aq-steps">
                  <li>Press <strong>Copy instructions</strong>.</li>
                  <li>Press <strong>Open Gemini</strong> and sign in with your own account.</li>
                  <li>Paste the instructions into Gemini and send them.</li>
                  <li>In Gemini&apos;s answer, press the copy button on the code box.</li>
                  <li>Paste it in the box below and press <strong>Check and preview</strong>.</li>
                </ol>
                <p className="aq-note aq-warn">
                  Never type student names or private information into Gemini. Gemini can be wrong: check every question and
                  its Sinhala and Tamil versions before approving it.
                </p>
                {prompt.pdf && !prompt.pdf.matched && (
                  <p className="aq-note aq-warn">The PDF text does not mention this topic, so its first part was used. Check your learning points.</p>
                )}
                {prompt.pdf && prompt.pdf.included < prompt.pdf.total && (
                  <p className="aq-small">
                    The instructions include the parts of the PDF about this topic ({prompt.pdf.included.toLocaleString()} of {prompt.pdf.total.toLocaleString()} characters).
                  </p>
                )}
                <textarea ref={promptRef} className="aq-textarea aq-prompt-text" rows={10} readOnly value={prompt.prompt} aria-label="Instructions for the AI" />
                <div className="aq-actions">
                  <button type="button" className="btn-cta-solid" onClick={copyPrompt}>Copy instructions</button>
                  <a className="btn-secondary-outline" href={status.provider.url} target="_blank" rel="noopener noreferrer">Open Gemini</a>
                </div>
              </div>
            )}
            <Message note={notes.search} />

            <div className="aq-section">
              <label className="aq-label" htmlFor="aq-reply">Paste the AI&apos;s answer</label>
              <textarea
                id="aq-reply"
                className="aq-textarea aq-prompt-text"
                rows={6}
                placeholder="Paste the whole code box here. It starts with [ and ends with ]."
                value={reply}
                onChange={(e) => setReply(e.target.value)}
              />
              <div className="aq-actions">
                <button type="button" className="btn-cta-solid" disabled={!reply.trim() || busy === 'import'} onClick={importReply}>
                  {busy === 'import' ? 'Checking...' : 'Check and preview'}
                </button>
              </div>
              <Message note={notes.import} />
            </div>
          </div>

          <div className="card" ref={reviewRef}>
            <h3>4. Review questions ({data.drafts.length} waiting)</h3>
            <p className="muted">
              Quiz questions saved for this topic: {data.savedCount}. From AI drafts: {data.approvedCount} approved, {data.rejectedCount} rejected.
              Saved questions are listed in <Link to="/admin/quizzes">Manage Quizzes</Link>.
            </p>
            <Message note={notes.review} />
            {data.drafts.length === 0 && <p className="aq-small">No questions are waiting for review.</p>}
            <ul className="aq-drafts">
              {data.drafts.map((draft, i) => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  number={i + 1}
                  busy={busy === draft.id}
                  error={draftErrors[draft.id]}
                  onApprove={approve}
                  onReject={reject}
                  onSave={saveEdit}
                />
              ))}
            </ul>
          </div>
        </>
      )}
      {data && !grade && <div className="card">Select a grade to continue.</div>}
    </div>
  )
}

import { useState } from 'react'
import { mockResources, mockBooks, mockCurriculum } from '../../mockData'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

let nextId = 100

const SOURCE_META = {
  manual: { icon: '✏️', labelKey: 'sourceManual' },
  api: { icon: '🤖', labelKey: 'sourceApi' },
  ai_generated: { icon: '✨', labelKey: 'sourceAi' },
}

const TYPE_BADGE = { Video: 'badge-video', Notes: 'badge-notes', 'Past Paper': 'badge-pastpaper' }

export default function ManageResources() {
  const { t } = useLanguage()
  const [resources, setResources] = useState(mockResources)
  const [books, setBooks] = useState(mockBooks)
  const [search, setSearch] = useState('')

  const [showUpload, setShowUpload] = useState(false)
  const [fileName, setFileName] = useState('')
  const [uploadSubject, setUploadSubject] = useState(mockCurriculum[0].subject)

  const [showAddResource, setShowAddResource] = useState(false)
  const [form, setForm] = useState({
    title: '', type: 'Video', subject: '', topic: '', subtopic: '', language: 'en', link: '',
  })
  const [addError, setAddError] = useState('')

  const [autoSearchMessage, setAutoSearchMessage] = useState('')

  const subjectData = mockCurriculum.find((s) => s.subject === form.subject)
  const topics = subjectData?.topics || []
  const topicData = topics.find((t2) => t2.topic === form.topic)
  const subtopics = topicData?.subtopics || []

  const visible = resources.filter((r) => r.title.toLowerCase().includes(search.trim().toLowerCase()))

  function handleUpload(e) {
    e.preventDefault()
    if (!fileName.trim()) return
    setBooks((prev) => [
      ...prev,
      { id: `b${prev.length + 1}`, title: fileName, subject: uploadSubject, uploadedAt: new Date().toISOString().slice(0, 10), chapters: 0 },
    ])
    setFileName('')
    setShowUpload(false)
  }

  function handleFormChange(field, value) {
    setForm((f) => {
      const next = { ...f, [field]: value }
      if (field === 'subject') { next.topic = ''; next.subtopic = '' }
      if (field === 'topic') { next.subtopic = '' }
      return next
    })
  }

  function handleAddResource(e) {
    e.preventDefault()
    setAddError('')
    if (!form.title.trim() || !form.subject || !form.topic || !form.subtopic) {
      setAddError('Title, subject, topic, and sub-topic are required.')
      return
    }
    const id = `r${nextId++}`
    setResources((prev) => [
      ...prev,
      {
        id, title: form.title.trim(), type: form.type, subject: form.subject, topic: form.topic,
        subtopic: form.subtopic, language: form.language, source: 'manual', status: 'approved',
      },
    ])
    setForm({ title: '', type: 'Video', subject: '', topic: '', subtopic: '', language: 'en', link: '' })
    setShowAddResource(false)
  }

  function removeResource(id) {
    setResources((prev) => prev.filter((r) => r.id !== id))
  }

  function toggleStatus(id) {
    setResources((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: r.status === 'approved' ? 'pending' : 'approved' } : r))
    )
  }

  function runAutoSearch() {
    const id = `r${nextId++}`
    setResources((prev) => [
      ...prev,
      {
        id, title: 'AI-found: Ecosystems Explained (YouTube)', type: 'Video', subject: 'Science',
        topic: 'Biology', subtopic: 'Ecosystems', language: 'en', source: 'api', status: 'pending',
      },
    ])
    setAutoSearchMessage(t('manageRes.autoSearchDone'))
    setTimeout(() => setAutoSearchMessage(''), 4000)
  }

  return (
    <div>
      <div className="row-between">
        <div>
          <h2>{t('admin.manageResources')}</h2>
          <p className="muted manage-res-subtitle">{t('manageRes.subtitle')}</p>
        </div>
        <div className="manage-res-header-actions">
          <button className="btn-secondary-outline" onClick={() => setShowUpload((v) => !v)}>
            📗 {t('manageRes.uploadBookPdf')}
          </button>
          <button className="btn-cta-solid" onClick={() => setShowAddResource((v) => !v)}>
            + {t('manageRes.addResource')}
          </button>
        </div>
      </div>

      <div className="card auto-search-banner">
        <div className="auto-search-text">
          🤖 <strong>{t('manageRes.autoSearchTitle')}</strong> {t('manageRes.autoSearchDesc')}
        </div>
        <button className="btn-cta-solid" onClick={runAutoSearch}>{t('manageRes.runAutoSearch')}</button>
      </div>
      {autoSearchMessage && <p className="form-success auto-search-message">{autoSearchMessage}</p>}

      {showUpload && (
        <div className="card add-subject-panel">
          <h4>{t('admin.uploadBook')}</h4>
          <p className="muted">
            Upload a textbook PDF, tag it to a subject — the AI engine will later extract the chapter
            text and auto-generate short notes + a matching YouTube link (pending your approval).
          </p>
          <form className="inline-form" onSubmit={handleUpload}>
            <input
              type="text"
              placeholder="Book title (e.g. O/L Science Textbook - Grade 11)"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
            />
            <select value={uploadSubject} onChange={(e) => setUploadSubject(e.target.value)}>
              {mockCurriculum.map((s) => (
                <option key={s.id} value={s.subject}>{s.subject}</option>
              ))}
            </select>
            <button type="submit">{t('common.add')}</button>
            <button type="button" className="btn-secondary-outline" onClick={() => setShowUpload(false)}>{t('common.cancel')}</button>
          </form>

          {books.length > 0 && (
            <table className="data-table">
              <thead>
                <tr><th>Book</th><th>{t('common.subject')}</th><th>Uploaded</th><th>Chapters</th></tr>
              </thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.id}>
                    <td>{b.title}</td>
                    <td>{b.subject}</td>
                    <td>{b.uploadedAt}</td>
                    <td>{b.chapters}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {showAddResource && (
        <div className="card add-subject-panel">
          <h4>{t('manageRes.newResource')}</h4>
          <form className="profile-form" onSubmit={handleAddResource}>
            <label>{t('manageRes.title')}</label>
            <input value={form.title} onChange={(e) => handleFormChange('title', e.target.value)} placeholder="Resource title" />

            <label>{t('manageRes.type')}</label>
            <select value={form.type} onChange={(e) => handleFormChange('type', e.target.value)}>
              <option value="Video">Video</option>
              <option value="Notes">Notes</option>
              <option value="Past Paper">Past Paper</option>
            </select>

            <label>{t('quiz.subjectLabel')}</label>
            <select value={form.subject} onChange={(e) => handleFormChange('subject', e.target.value)}>
              <option value="">{t('quiz.selectSubject')}</option>
              {mockCurriculum.map((s) => (
                <option key={s.id} value={s.subject}>{s.subject}</option>
              ))}
            </select>

            <label>{t('quiz.topicLabel')}</label>
            <select value={form.topic} onChange={(e) => handleFormChange('topic', e.target.value)} disabled={!form.subject}>
              <option value="">{t('quiz.selectTopic')}</option>
              {topics.map((t2) => (
                <option key={t2.id} value={t2.topic}>{t2.topic}</option>
              ))}
            </select>

            <label>{t('quiz.subtopicLabel')}</label>
            <select value={form.subtopic} onChange={(e) => handleFormChange('subtopic', e.target.value)} disabled={!form.topic}>
              <option value="">{t('quiz.selectSubtopic')}</option>
              {subtopics.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>

            <label>{t('common.language')}</label>
            <select value={form.language} onChange={(e) => handleFormChange('language', e.target.value)}>
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>

            <label>{t('manageRes.link')}</label>
            <input value={form.link} onChange={(e) => handleFormChange('link', e.target.value)} placeholder="https://..." />

            <div className="form-actions">
              <button type="submit">{t('manageRes.addResource')}</button>
              <button type="button" className="btn-secondary-outline" onClick={() => setShowAddResource(false)}>{t('common.cancel')}</button>
            </div>
            {addError && <p className="form-error">{addError}</p>}
          </form>
        </div>
      )}

      <div className="card manage-res-table-card">
        <div className="row-between manage-res-toolbar">
          <input
            type="text"
            className="resources-search"
            placeholder={t('manageRes.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="muted">{resources.length} {t('manageRes.resourcesCount')}</span>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>{t('manageRes.title')}</th>
              <th>{t('manageRes.type')}</th>
              <th>{t('common.subject')}</th>
              <th>{t('common.language')}</th>
              <th>Source</th>
              <th>{t('manageRes.status')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const source = SOURCE_META[r.source]
              return (
                <tr key={r.id}>
                  <td>
                    <div className="manage-res-title">{r.title}</div>
                    <div className="muted">{r.subtopic}</div>
                  </td>
                  <td><span className={`badge ${TYPE_BADGE[r.type]}`}>{r.type}</span></td>
                  <td>{r.subject}</td>
                  <td>{languageOptions.find((l) => l.code === r.language)?.label}</td>
                  <td>{source.icon} {t(`manageRes.${source.labelKey}`)}</td>
                  <td>
                    <span
                      className={`status-pill ${r.status === 'pending' ? 'status-pill-inactive' : ''} manage-res-status-clickable`}
                      onClick={() => toggleStatus(r.id)}
                      title="Click to toggle approved/pending"
                    >
                      {t(`manageRes.${r.status}`)}
                    </span>
                  </td>
                  <td>
                    <button className="btn-small">{t('common.edit')}</button>
                    <button className="btn-small btn-danger" onClick={() => removeResource(r.id)}>{t('common.delete')}</button>
                  </td>
                </tr>
              )
            })}
            {visible.length === 0 && (
              <tr><td colSpan={7} className="muted">No resources match your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

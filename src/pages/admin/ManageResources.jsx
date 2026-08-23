import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

const SOURCE_META = {
  manual: { labelKey: 'sourceManual' },
  api: { labelKey: 'sourceApi' },
  ai_generated: { labelKey: 'sourceAi' },
}

const TYPE_BADGE = { video: 'badge-video', notes: 'badge-notes', pastPaper: 'badge-pastpaper' }

export default function ManageResources() {
  const { t } = useLanguage()
  const [curriculum, setCurriculum] = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  const [showAddResource, setShowAddResource] = useState(false)
  const [form, setForm] = useState({
    title: '', type: 'video', subjectId: '', topicId: '', subtopicId: '', language: 'en', link: '',
  })
  const [addError, setAddError] = useState('')

  const [showAutoSearch, setShowAutoSearch] = useState(false)
  const [searchSubjectId, setSearchSubjectId] = useState('')
  const [searchTopicId, setSearchTopicId] = useState('')
  const [searchSubtopicId, setSearchSubtopicId] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchResult, setSearchResult] = useState(null)
  const [searchError, setSearchError] = useState('')

  const [showUpload, setShowUpload] = useState(false)
  const [uploadFile, setUploadFile] = useState(null)
  const [uploadSubjectId, setUploadSubjectId] = useState('')
  const [uploadTopicId, setUploadTopicId] = useState('')
  const [uploadSubtopicId, setUploadSubtopicId] = useState('')
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const [uploadError, setUploadError] = useState('')

  function reload() {
    return Promise.all([api.getCurriculum(), api.getResources()])
      .then(([c, r]) => { setCurriculum(c); setResources(r) })
      .catch((err) => setError(err.message))
  }

  useEffect(() => { reload().finally(() => setLoading(false)) }, [])

  if (loading) return <div className="card">Loading...</div>

  const subjectData = curriculum.find((s) => s.id === form.subjectId)
  const topics = subjectData?.topics || []
  const topicData = topics.find((t2) => t2.id === form.topicId)
  const subtopics = topicData?.subtopics || []

  const visible = resources.filter((r) => r.title.toLowerCase().includes(search.trim().toLowerCase()))

  function handleFormChange(field, value) {
    setForm((f) => {
      const next = { ...f, [field]: value }
      if (field === 'subjectId') { next.topicId = ''; next.subtopicId = '' }
      if (field === 'topicId') { next.subtopicId = '' }
      return next
    })
  }

  async function handleAddResource(e) {
    e.preventDefault()
    setAddError('')
    if (!form.title.trim() || !form.subjectId || !form.topicId || !form.subtopicId) {
      setAddError('Title, subject, topic, and sub-topic are required.')
      return
    }
    try {
      await api.addResource({
        title: form.title.trim(), type: form.type, subjectId: form.subjectId, topicId: form.topicId,
        subtopicId: form.subtopicId, language: form.language, url: form.link || null, source: 'manual',
      })
      setForm({ title: '', type: 'video', subjectId: '', topicId: '', subtopicId: '', language: 'en', link: '' })
      setShowAddResource(false)
      await reload()
    } catch (err) { setAddError(err.message) }
  }

  async function removeResource(id) {
    if (!window.confirm('Delete this resource?')) return
    try { await api.deleteResource(id); await reload() } catch (err) { setError(err.message) }
  }

  async function toggleStatus(r) {
    try {
      await api.setResourceStatus(r.id, r.status === 'approved' ? 'pending' : 'approved')
      await reload()
    } catch (err) { setError(err.message) }
  }

  const searchSubjectData = curriculum.find((s) => s.id === searchSubjectId)
  const searchTopics = searchSubjectData?.topics || []
  const searchTopicData = searchTopics.find((t2) => t2.id === searchTopicId)
  const searchSubtopics = searchTopicData?.subtopics || []

  function handleSearchSubjectChange(value) {
    setSearchSubjectId(value)
    setSearchTopicId('')
    setSearchSubtopicId('')
  }

  function handleSearchTopicChange(value) {
    setSearchTopicId(value)
    setSearchSubtopicId('')
  }

  async function runAutoSearch() {
    setSearchError('')
    setSearchResult(null)
    if (!searchSubjectId || !searchSubtopicId) {
      setSearchError('Select a subject and sub-topic to search for.')
      return
    }
    setSearching(true)
    try {
      const result = await api.autoSearchResources(searchSubjectId, searchTopicId, searchSubtopicId)
      setSearchResult(result)
      await reload()
    } catch (err) { setSearchError(err.message) }
    finally { setSearching(false) }
  }

  const uploadSubjectData = curriculum.find((s) => s.id === uploadSubjectId)
  const uploadTopics = uploadSubjectData?.topics || []
  const uploadTopicData = uploadTopics.find((t2) => t2.id === uploadTopicId)
  const uploadSubtopics = uploadTopicData?.subtopics || []

  function handleUploadSubjectChange(value) {
    setUploadSubjectId(value)
    setUploadTopicId('')
    setUploadSubtopicId('')
  }

  function handleUploadTopicChange(value) {
    setUploadTopicId(value)
    setUploadSubtopicId('')
  }

  async function handleUpload(e) {
    e.preventDefault()
    setUploadError('')
    setUploadResult(null)
    if (!uploadFile || !uploadSubjectId) {
      setUploadError('Choose a PDF file and a subject.')
      return
    }
    setUploading(true)
    try {
      const result = await api.uploadBook(uploadFile, uploadSubjectId, uploadTopicId, uploadSubtopicId, uploadTitle)
      setUploadResult(result)
      await reload()
    } catch (err) { setUploadError(err.message) }
    finally { setUploading(false) }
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
            {t('manageRes.uploadBookPdf') || 'Upload Book PDF'}
          </button>
          <button className="btn-secondary-outline" onClick={() => setShowAutoSearch((v) => !v)}>
            {t('manageRes.runAutoSearch') || 'AI Auto-Search'}
          </button>
          <button className="btn-cta-solid" onClick={() => setShowAddResource((v) => !v)}>
            + {t('manageRes.addResource')}
          </button>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="card">
        <p className="muted">
          Both AI features are real: Upload Book PDF extracts text with PyMuPDF and condenses each
          section with TextRank summarization; AI Auto-Search queries the YouTube Data API. Both queue
          results into Pending Approvals for your review before students can see them.
        </p>
      </div>

      {showUpload && (
        <div className="card add-subject-panel">
          <h4>{t('admin.uploadBook') || 'Upload Book PDF'}</h4>
          <p className="muted">
            Upload a textbook PDF — the AI engine extracts real text (PyMuPDF) and summarizes each
            ~15-page section into notes (TextRank), queued here for your approval.
          </p>
          <form className="profile-form" onSubmit={handleUpload}>
            <label>PDF File</label>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setUploadFile(e.target.files[0] || null)}
            />

            <label>Book Title (optional)</label>
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="e.g. O/L Science Textbook - Grade 11"
            />

            <label>{t('quiz.subjectLabel')}</label>
            <select value={uploadSubjectId} onChange={(e) => handleUploadSubjectChange(e.target.value)}>
              <option value="">{t('quiz.selectSubject')}</option>
              {curriculum.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <label>{t('quiz.topicLabel')} (optional)</label>
            <select value={uploadTopicId} onChange={(e) => handleUploadTopicChange(e.target.value)} disabled={!uploadSubjectId}>
              <option value="">{t('quiz.selectTopic')}</option>
              {uploadTopics.map((t2) => (
                <option key={t2.id} value={t2.id}>{t2.name}</option>
              ))}
            </select>

            <label>{t('quiz.subtopicLabel')} (optional)</label>
            <select value={uploadSubtopicId} onChange={(e) => setUploadSubtopicId(e.target.value)} disabled={!uploadTopicId}>
              <option value="">{t('quiz.selectSubtopic')}</option>
              {uploadSubtopics.map((st) => (
                <option key={st.id} value={st.id}>{st.name}</option>
              ))}
            </select>

            <div className="form-actions">
              <button type="submit" disabled={uploading}>{uploading ? 'Processing PDF...' : 'Upload & Extract Notes'}</button>
              <button type="button" className="btn-secondary-outline" onClick={() => setShowUpload(false)}>
                {t('common.cancel')}
              </button>
            </div>
            {uploadError && <p className="form-error">{uploadError}</p>}
            {uploadResult && (
              <p className="form-success">
                Extracted {uploadResult.chaptersFound} section(s) from "{uploadResult.bookTitle}" — queued in Pending Approvals.
              </p>
            )}
          </form>
        </div>
      )}

      {showAutoSearch && (
        <div className="card add-subject-panel">
          <h4>AI Auto-Search (YouTube)</h4>
          <p className="muted">Pick a subject and sub-topic — this searches YouTube and queues real results for approval.</p>
          <div className="inline-form">
            <select value={searchSubjectId} onChange={(e) => handleSearchSubjectChange(e.target.value)}>
              <option value="">{t('quiz.selectSubject')}</option>
              {curriculum.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select value={searchTopicId} onChange={(e) => handleSearchTopicChange(e.target.value)} disabled={!searchSubjectId}>
              <option value="">{t('quiz.selectTopic')}</option>
              {searchTopics.map((t2) => (
                <option key={t2.id} value={t2.id}>{t2.name}</option>
              ))}
            </select>
            <select value={searchSubtopicId} onChange={(e) => setSearchSubtopicId(e.target.value)} disabled={!searchTopicId}>
              <option value="">{t('quiz.selectSubtopic')}</option>
              {searchSubtopics.map((st) => (
                <option key={st.id} value={st.id}>{st.name}</option>
              ))}
            </select>
            <button type="button" onClick={runAutoSearch} disabled={searching}>
              {searching ? 'Searching...' : 'Search & Queue'}
            </button>
            <button type="button" className="btn-secondary-outline" onClick={() => setShowAutoSearch(false)}>
              {t('common.cancel')}
            </button>
          </div>
          {searchError && <p className="form-error">{searchError}</p>}
          {searchResult && (
            <p className="form-success">
              {searchResult.added.length > 0
                ? `Found and queued ${searchResult.added.length} video(s) for "${searchResult.query}" — check Pending Approvals.`
                : `No results found for "${searchResult.query}".`}
            </p>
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
              <option value="video">Video</option>
              <option value="notes">Notes</option>
              <option value="pastPaper">Past Paper</option>
            </select>

            <label>{t('quiz.subjectLabel')}</label>
            <select value={form.subjectId} onChange={(e) => handleFormChange('subjectId', e.target.value)}>
              <option value="">{t('quiz.selectSubject')}</option>
              {curriculum.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <label>{t('quiz.topicLabel')}</label>
            <select value={form.topicId} onChange={(e) => handleFormChange('topicId', e.target.value)} disabled={!form.subjectId}>
              <option value="">{t('quiz.selectTopic')}</option>
              {topics.map((t2) => (
                <option key={t2.id} value={t2.id}>{t2.name}</option>
              ))}
            </select>

            <label>{t('quiz.subtopicLabel')}</label>
            <select value={form.subtopicId} onChange={(e) => handleFormChange('subtopicId', e.target.value)} disabled={!form.topicId}>
              <option value="">{t('quiz.selectSubtopic')}</option>
              {subtopics.map((st) => (
                <option key={st.id} value={st.id}>{st.name}</option>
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
              const source = SOURCE_META[r.source] || SOURCE_META.manual
              return (
                <tr key={r.id}>
                  <td>
                    <div className="manage-res-title">{r.title}</div>
                    <div className="muted">{r.subtopicName}</div>
                  </td>
                  <td><span className={`badge ${TYPE_BADGE[r.type]}`}>{r.type}</span></td>
                  <td>{r.subjectName}</td>
                  <td>{languageOptions.find((l) => l.code === r.language)?.label}</td>
                  <td>{t(`manageRes.${source.labelKey}`)}</td>
                  <td>
                    <span
                      className={`status-pill ${r.status === 'pending' ? 'status-pill-inactive' : ''} manage-res-status-clickable`}
                      onClick={() => toggleStatus(r)}
                      title="Click to toggle approved/pending"
                    >
                      {t(`manageRes.${r.status}`)}
                    </span>
                  </td>
                  <td>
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

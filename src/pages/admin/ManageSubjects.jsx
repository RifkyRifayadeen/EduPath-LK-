import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

const GRADE_OPTIONS = [['', 'Grade not set'], ['Grade 10', 'Grade 10'], ['Grade 11', 'Grade 11']]

export default function ManageSubjects() {
  const { t } = useLanguage()
  const [curriculum, setCurriculum] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(new Set())

  const [showAddSubject, setShowAddSubject] = useState(false)
  const [newSubjectName, setNewSubjectName] = useState('')
  const [newSubjectGrade, setNewSubjectGrade] = useState('')

  const [addTopicFor, setAddTopicFor] = useState(null)
  const [newTopicName, setNewTopicName] = useState('')

  const [addSubtopicFor, setAddSubtopicFor] = useState(null)
  const [newSubtopicName, setNewSubtopicName] = useState('')

  function reload() {
    return api.getCurriculum().then(setCurriculum).catch((err) => setError(err.message))
  }

  useEffect(() => {
    reload().finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>

  const totalTopics = curriculum.reduce((sum, s) => sum + s.topics.length, 0)
  const totalSubtopics = curriculum.reduce(
    (sum, s) => sum + s.topics.reduce((tSum, t2) => tSum + t2.subtopics.length, 0),
    0
  )
  const visible = curriculum.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))

  function toggleExpand(id) {
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleAddSubject(e) {
    e.preventDefault()
    if (!newSubjectName.trim()) return
    try {
      await api.addSubject(newSubjectName.trim(), undefined, newSubjectGrade)
      setNewSubjectName('')
      setNewSubjectGrade('')
      setShowAddSubject(false)
      await reload()
    } catch (err) { setError(err.message) }
  }

  async function removeSubject(id) {
    if (!window.confirm('Delete this subject and everything under it?')) return
    try { await api.deleteSubject(id); await reload() } catch (err) { setError(err.message) }
  }

  async function renameSubject(id, current) {
    const name = window.prompt('Rename subject', current)
    if (!name || !name.trim()) return
    try { await api.renameSubject(id, name.trim()); await reload() } catch (err) { setError(err.message) }
  }

  async function changeGrade(id, grade) {
    setError('')
    try { await api.setSubjectGrade(id, grade); await reload() } catch (err) { setError(err.message) }
  }

  async function handleAddTopic(subjectId) {
    if (!newTopicName.trim()) return
    try {
      await api.addTopic(subjectId, newTopicName.trim())
      setNewTopicName('')
      setAddTopicFor(null)
      await reload()
    } catch (err) { setError(err.message) }
  }

  async function removeTopic(topicId) {
    if (!window.confirm('Delete this topic and its sub-topics?')) return
    try { await api.deleteTopic(topicId); await reload() } catch (err) { setError(err.message) }
  }

  async function renameTopic(topicId, current) {
    const name = window.prompt('Rename topic', current)
    if (!name || !name.trim()) return
    try { await api.renameTopic(topicId, name.trim()); await reload() } catch (err) { setError(err.message) }
  }

  async function handleAddSubtopic(subjectId, topicId) {
    if (!newSubtopicName.trim()) return
    try {
      await api.addSubtopic(topicId, subjectId, newSubtopicName.trim())
      setNewSubtopicName('')
      setAddSubtopicFor(null)
      await reload()
    } catch (err) { setError(err.message) }
  }

  async function removeSubtopic(subtopicId) {
    if (!window.confirm('Delete this sub-topic?')) return
    try { await api.deleteSubtopic(subtopicId); await reload() } catch (err) { setError(err.message) }
  }

  async function renameSubtopic(subtopicId, current) {
    const name = window.prompt('Rename sub-topic', current)
    if (!name || !name.trim()) return
    try { await api.renameSubtopic(subtopicId, name.trim()); await reload() } catch (err) { setError(err.message) }
  }

  return (
    <div>
      <div className="row-between">
        <div>
          <h2>{t('admin.manageSubjects')}</h2>
          <p className="muted subjects-subtitle">
            Manage the O/L curriculum hierarchy: Subjects -&gt; Topics -&gt; Sub-topics.
          </p>
        </div>
        <button className="btn-cta-solid" onClick={() => setShowAddSubject((v) => !v)}>+ Add Subject</button>
      </div>

      {error && <p className="form-error">{error}</p>}

      {showAddSubject && (
        <div className="card add-subject-panel">
          <h4>New Subject</h4>
          <form className="inline-form" onSubmit={handleAddSubject}>
            <input
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="e.g. Commerce"
              autoFocus
            />
            <select aria-label="Grade" value={newSubjectGrade} onChange={(e) => setNewSubjectGrade(e.target.value)}>
              {GRADE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <button type="submit">{t('common.add')}</button>
            <button type="button" className="btn-secondary-outline" onClick={() => setShowAddSubject(false)}>
              {t('common.cancel')}
            </button>
          </form>
        </div>
      )}

      <div className="card subjects-tree-card">
        <div className="row-between subjects-toolbar">
          <input
            type="text"
            className="resources-search"
            placeholder="Search subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="muted subjects-stats">
            {curriculum.length} subjects · {totalTopics} topics · {totalSubtopics} sub-topics
          </span>
        </div>

        {visible.map((s) => {
          const isExpanded = expanded.has(s.id)
          return (
            <div className="subject-block" key={s.id}>
              <div className="subject-row">
                <button className="tree-toggle" onClick={() => toggleExpand(s.id)}>
                  {isExpanded ? '▾' : '▸'}
                </button>
                <span className="subject-name" onClick={() => toggleExpand(s.id)}>{s.name}</span>
                <div className="subject-row-right">
                  <select
                    className="grade-select"
                    aria-label={`Grade for ${s.name}`}
                    value={s.grade || ''}
                    onChange={(e) => changeGrade(s.id, e.target.value)}
                  >
                    {GRADE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                  <span className="muted">{s.topics.length} topics</span>
                  <button className="btn-small" onClick={() => renameSubject(s.id, s.name)}>{t('common.edit')}</button>
                  <button className="btn-small btn-danger" onClick={() => removeSubject(s.id)}>{t('common.delete')}</button>
                </div>
              </div>

              {isExpanded && (
                <div className="topics-block">
                  {s.topics.map((topic) => (
                    <div key={topic.id}>
                      <div className="topic-row">
                        <span className="topic-name">{topic.name}</span>
                        <div className="subject-row-right">
                          <span className="muted">{topic.subtopics.length} sub-topics</span>
                          <button className="btn-small" onClick={() => renameTopic(topic.id, topic.name)}>{t('common.edit')}</button>
                          <button className="btn-small btn-danger" onClick={() => removeTopic(topic.id)}>{t('common.delete')}</button>
                          <button
                            className="btn-small btn-approve"
                            onClick={() => { setAddSubtopicFor(topic.id); setNewSubtopicName('') }}
                          >
                            + Sub topic
                          </button>
                        </div>
                      </div>

                      {topic.subtopics.map((st) => (
                        <div className="subtopic-row" key={st.id}>
                          <span className="subtopic-name">└ {st.name}</span>
                          <div className="subject-row-right">
                            <button className="btn-small" onClick={() => renameSubtopic(st.id, st.name)}>{t('common.edit')}</button>
                            <button className="btn-small btn-danger" onClick={() => removeSubtopic(st.id)}>{t('common.delete')}</button>
                          </div>
                        </div>
                      ))}

                      {addSubtopicFor === topic.id && (
                        <div className="inline-form subtopic-add-form">
                          <input
                            value={newSubtopicName}
                            onChange={(e) => setNewSubtopicName(e.target.value)}
                            placeholder="New sub-topic name"
                            autoFocus
                          />
                          <button className="btn-small" onClick={() => handleAddSubtopic(s.id, topic.id)}>{t('common.add')}</button>
                          <button className="btn-small" onClick={() => setAddSubtopicFor(null)}>{t('common.cancel')}</button>
                        </div>
                      )}
                    </div>
                  ))}

                  {addTopicFor === s.id ? (
                    <div className="inline-form subtopic-add-form">
                      <input
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        placeholder="New topic name"
                        autoFocus
                      />
                      <button className="btn-small" onClick={() => handleAddTopic(s.id)}>{t('common.add')}</button>
                      <button className="btn-small" onClick={() => setAddTopicFor(null)}>{t('common.cancel')}</button>
                    </div>
                  ) : (
                    <button
                      className="btn-small add-topic-btn"
                      onClick={() => { setAddTopicFor(s.id); setNewTopicName('') }}
                    >
                      + Add Topic to {s.name}
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
        {visible.length === 0 && <p className="muted">No subjects match your search.</p>}
      </div>
    </div>
  )
}

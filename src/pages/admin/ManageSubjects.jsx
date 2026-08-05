import { useState } from 'react'
import { mockCurriculum } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

let nextId = 100

export default function ManageSubjects() {
  const { t } = useLanguage()
  const [curriculum, setCurriculum] = useState(mockCurriculum)
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(() => new Set([mockCurriculum[0]?.id]))

  const [showAddSubject, setShowAddSubject] = useState(false)
  const [newSubjectName, setNewSubjectName] = useState('')

  const [addTopicFor, setAddTopicFor] = useState(null)
  const [newTopicName, setNewTopicName] = useState('')

  const [addSubtopicFor, setAddSubtopicFor] = useState(null)
  const [newSubtopicName, setNewSubtopicName] = useState('')

  const totalTopics = curriculum.reduce((sum, s) => sum + s.topics.length, 0)
  const totalSubtopics = curriculum.reduce(
    (sum, s) => sum + s.topics.reduce((tSum, t2) => tSum + t2.subtopics.length, 0),
    0
  )

  const visible = curriculum.filter((s) => s.subject.toLowerCase().includes(search.trim().toLowerCase()))

  function toggleExpand(id) {
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function handleAddSubject(e) {
    e.preventDefault()
    if (!newSubjectName.trim()) return
    const id = `s${nextId++}`
    setCurriculum((prev) => [...prev, { id, subject: newSubjectName.trim(), topics: [] }])
    setNewSubjectName('')
    setShowAddSubject(false)
    setExpanded((prev) => new Set(prev).add(id))
  }

  function removeSubject(id) {
    setCurriculum((prev) => prev.filter((s) => s.id !== id))
  }

  function renameSubject(id, current) {
    const name = window.prompt('Rename subject', current)
    if (!name || !name.trim()) return
    setCurriculum((prev) => prev.map((s) => (s.id === id ? { ...s, subject: name.trim() } : s)))
  }

  function handleAddTopic(subjectId) {
    if (!newTopicName.trim()) return
    const id = `t${nextId++}`
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === subjectId ? { ...s, topics: [...s.topics, { id, topic: newTopicName.trim(), subtopics: [] }] } : s
      )
    )
    setNewTopicName('')
    setAddTopicFor(null)
  }

  function removeTopic(subjectId, topicId) {
    setCurriculum((prev) =>
      prev.map((s) => (s.id === subjectId ? { ...s, topics: s.topics.filter((t2) => t2.id !== topicId) } : s))
    )
  }

  function renameTopic(subjectId, topicId, current) {
    const name = window.prompt('Rename topic', current)
    if (!name || !name.trim()) return
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.map((t2) => (t2.id === topicId ? { ...t2, topic: name.trim() } : t2)) }
          : s
      )
    )
  }

  function handleAddSubtopic(subjectId, topicId) {
    if (!newSubtopicName.trim()) return
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t2) =>
                t2.id === topicId ? { ...t2, subtopics: [...t2.subtopics, newSubtopicName.trim()] } : t2
              ),
            }
          : s
      )
    )
    setNewSubtopicName('')
    setAddSubtopicFor(null)
  }

  function removeSubtopic(subjectId, topicId, subtopicIndex) {
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t2) =>
                t2.id === topicId
                  ? { ...t2, subtopics: t2.subtopics.filter((_, i) => i !== subtopicIndex) }
                  : t2
              ),
            }
          : s
      )
    )
  }

  function renameSubtopic(subjectId, topicId, subtopicIndex, current) {
    const name = window.prompt('Rename sub-topic', current)
    if (!name || !name.trim()) return
    setCurriculum((prev) =>
      prev.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t2) =>
                t2.id === topicId
                  ? {
                      ...t2,
                      subtopics: t2.subtopics.map((st, i) => (i === subtopicIndex ? name.trim() : st)),
                    }
                  : t2
              ),
            }
          : s
      )
    )
  }

  return (
    <div>
      <div className="row-between">
        <div>
          <h2>{t('admin.manageSubjects')}</h2>
          <p className="muted subjects-subtitle">
            Manage the O/L curriculum hierarchy: Subjects → Topics → Sub-topics.
          </p>
        </div>
        <button className="btn-cta-solid" onClick={() => setShowAddSubject((v) => !v)}>+ Add Subject</button>
      </div>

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
                <span className="subject-name" onClick={() => toggleExpand(s.id)}>{s.subject}</span>
                <div className="subject-row-right">
                  <span className="muted">{s.topics.length} topics</span>
                  <button className="btn-small" onClick={() => renameSubject(s.id, s.subject)}>{t('common.edit')}</button>
                  <button className="btn-small btn-danger" onClick={() => removeSubject(s.id)}>{t('common.delete')}</button>
                </div>
              </div>

              {isExpanded && (
                <div className="topics-block">
                  {s.topics.map((topic) => (
                    <div key={topic.id}>
                      <div className="topic-row">
                        <span className="topic-icon">📁</span>
                        <span className="topic-name">{topic.topic}</span>
                        <div className="subject-row-right">
                          <span className="muted">{topic.subtopics.length} sub-topics</span>
                          <button className="btn-small" onClick={() => renameTopic(s.id, topic.id, topic.topic)}>{t('common.edit')}</button>
                          <button className="btn-small btn-danger" onClick={() => removeTopic(s.id, topic.id)}>{t('common.delete')}</button>
                          <button
                            className="btn-small btn-approve"
                            onClick={() => { setAddSubtopicFor(topic.id); setNewSubtopicName('') }}
                          >
                            + Sub topic
                          </button>
                        </div>
                      </div>

                      {topic.subtopics.map((st, idx) => (
                        <div className="subtopic-row" key={idx}>
                          <span className="subtopic-name">└ {st}</span>
                          <div className="subject-row-right">
                            <button className="btn-small" onClick={() => renameSubtopic(s.id, topic.id, idx, st)}>{t('common.edit')}</button>
                            <button className="btn-small btn-danger" onClick={() => removeSubtopic(s.id, topic.id, idx)}>{t('common.delete')}</button>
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
                      + Add Topic to {s.subject}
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

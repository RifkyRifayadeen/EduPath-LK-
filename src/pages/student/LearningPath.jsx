import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

export default function LearningPath() {
  const { t } = useLanguage()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getLearningPath()
      .then((data) => setItems(data.items || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="card">Loading...</div>
  if (error) return <div className="card form-error">{error}</div>

  return (
    <div className="card">
      <h2>{t('learningPath.title')}</h2>
      <p className="muted">{t('learningPath.subtitle')}</p>
      {items.length === 0 ? (
        <p className="muted">No learning path yet — complete a quiz first and the AI engine will rank your weak areas here.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('common.subject')}</th>
              <th>{t('common.topic')}</th>
              <th>{t('common.subtopic')}</th>
              <th>{t('common.priority')}</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p, i) => (
              <tr key={i}>
                <td>{p.subjectName}</td>
                <td>{p.topicName}</td>
                <td>{p.subtopicName}</td>
                <td>#{p.priority}</td>
                <td><span className={`badge badge-${p.status === 'done' ? 'low' : 'high'}`}>{p.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

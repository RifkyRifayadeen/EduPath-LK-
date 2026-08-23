import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'

export default function PendingApprovals() {
  const { t } = useLanguage()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(null)

  function reload() {
    return api.getResources({ status: 'pending' }).then(setItems).catch((err) => setError(err.message))
  }

  useEffect(() => { reload().finally(() => setLoading(false)) }, [])

  async function decide(id, status) {
    try {
      if (status === 'approved') await api.setResourceStatus(id, 'approved')
      else await api.deleteResource(id)
      await reload()
    } catch (err) { setError(err.message) }
  }

  if (loading) return <div className="card">Loading...</div>

  return (
    <div className="card">
      <h2>{t('admin.pendingApprovals')}</h2>
      <p className="muted">
        Content the AI found (real YouTube search) or generated (real PDF extraction + TextRank
        summarization) — review before it becomes visible to students.
      </p>
      {error && <p className="form-error">{error}</p>}
      <table className="data-table">
        <thead>
          <tr>
            <th>Title</th><th>{t('common.subtopic')}</th><th>Type</th><th>Source</th><th>Language</th><th>{t('common.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <>
              <tr key={r.id}>
                <td>
                  {r.title}
                  {r.content && (
                    <>
                      {' '}
                      <button className="link-muted" style={{ fontSize: 12 }} onClick={() => setExpanded(expanded === r.id ? null : r.id)}>
                        {expanded === r.id ? '(hide notes)' : '(preview notes)'}
                      </button>
                    </>
                  )}
                </td>
                <td>{r.subtopicName || '—'}</td>
                <td><span className="badge badge-type">{r.type}</span></td>
                <td><span className="badge badge-medium">{r.source === 'ai_generated' ? 'AI-generated' : 'AI-searched'}</span></td>
                <td>{r.language?.toUpperCase()}</td>
                <td>
                  <button className="btn-small btn-approve" onClick={() => decide(r.id, 'approved')}>{t('common.approve')}</button>
                  <button className="btn-small btn-danger" onClick={() => decide(r.id, 'rejected')}>{t('common.reject')}</button>
                </td>
              </tr>
              {expanded === r.id && r.content && (
                <tr>
                  <td colSpan="6" className="muted" style={{ whiteSpace: 'pre-wrap', padding: '8px 12px' }}>
                    {r.content}
                  </td>
                </tr>
              )}
            </>
          ))}
          {items.length === 0 && (
            <tr><td colSpan="6" className="muted">Nothing pending review.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

import { useState } from 'react'
import { mockResources } from '../../mockData'
import { useLanguage } from '../../LanguageContext'

export default function PendingApprovals() {
  const { t } = useLanguage()
  const [items, setItems] = useState(mockResources.filter((r) => r.status === 'pending'))

  function decide(id, status) {
    setItems((prev) => prev.filter((r) => r.id !== id))
    // In the real system: PATCH /admin/resources/{id}/approve|reject
    console.log(`Resource ${id} -> ${status}`)
  }

  return (
    <div className="card">
      <h2>{t('admin.pendingApprovals')}</h2>
      <p className="muted">
        Content the AI found (YouTube search) or generated (book summarization) — review before
        it becomes visible to students.
      </p>
      <table className="data-table">
        <thead>
          <tr>
            <th>Title</th><th>{t('common.subtopic')}</th><th>Type</th><th>Source</th><th>Language</th><th>{t('common.actions')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td>{r.title}</td>
              <td>{r.subtopic}</td>
              <td><span className="badge badge-type">{r.type}</span></td>
              <td><span className="badge badge-medium">{r.source === 'ai_generated' ? 'AI-generated' : 'AI-searched'}</span></td>
              <td>{r.language.toUpperCase()}</td>
              <td>
                <button className="btn-small btn-approve" onClick={() => decide(r.id, 'approved')}>{t('common.approve')}</button>
                <button className="btn-small btn-danger" onClick={() => decide(r.id, 'rejected')}>{t('common.reject')}</button>
              </td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr><td colSpan="6" className="muted">Nothing pending review.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

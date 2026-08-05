import { useState } from 'react'
import { mockUsersAdmin } from '../../mockData'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

let nextUserId = 100

function initialsOf(name) {
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
}

export default function ManageUsers() {
  const { t } = useLanguage()
  const [users, setUsers] = useState(mockUsersAdmin)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  const [showInvite, setShowInvite] = useState(false)
  const [form, setForm] = useState({ fullName: '', email: '', role: 'student', language: 'en', school: '' })
  const [inviteError, setInviteError] = useState('')

  const visible = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false
    if (search.trim() && !u.fullName.toLowerCase().includes(search.trim().toLowerCase()) && !u.email.toLowerCase().includes(search.trim().toLowerCase())) return false
    return true
  })

  function toggleStatus(id) {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u))
    )
  }

  function handleInvite(e) {
    e.preventDefault()
    setInviteError('')
    if (!form.fullName.trim() || !form.email.trim()) {
      setInviteError('Full name and email are required.')
      return
    }
    if (users.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      setInviteError('A user with this email already exists.')
      return
    }
    const id = `u${nextUserId++}`
    setUsers((prev) => [
      ...prev,
      {
        id, fullName: form.fullName.trim(), email: form.email.trim(), role: form.role,
        language: form.language, school: form.role === 'student' ? form.school.trim() || '—' : '—',
        status: 'active',
      },
    ])
    setForm({ fullName: '', email: '', role: 'student', language: 'en', school: '' })
    setShowInvite(false)
  }

  const roleFilters = [
    { value: 'all', label: t('manageUsers.all') },
    { value: 'student', label: t('manageUsers.student') },
    { value: 'admin', label: t('manageUsers.admin') },
  ]

  return (
    <div>
      <div className="row-between">
        <div>
          <h2>{t('admin.manageUsers')}</h2>
          <p className="muted manage-res-subtitle">{t('manageUsers.subtitle')}</p>
        </div>
        <button className="btn-cta-solid" onClick={() => setShowInvite((v) => !v)}>
          + {t('manageUsers.inviteUser')}
        </button>
      </div>

      {showInvite && (
        <div className="card add-subject-panel">
          <h4>{t('manageUsers.newUser')}</h4>
          <form className="profile-form" onSubmit={handleInvite}>
            <label>{t('manageUsers.fullName')}</label>
            <input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} placeholder="Full name" />

            <label>{t('manageUsers.email')}</label>
            <input type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="name@example.com" />

            <label>{t('manageUsers.role')}</label>
            <select value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
              <option value="student">{t('manageUsers.student')}</option>
              <option value="admin">{t('manageUsers.admin')}</option>
            </select>

            <label>{t('manageUsers.language')}</label>
            <select value={form.language} onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}>
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>

            {form.role === 'student' && (
              <>
                <label>{t('manageUsers.school')}</label>
                <input value={form.school} onChange={(e) => setForm((f) => ({ ...f, school: e.target.value }))} placeholder="School name" />
              </>
            )}

            <div className="form-actions">
              <button type="submit">{t('manageUsers.inviteUser')}</button>
              <button type="button" className="btn-secondary-outline" onClick={() => setShowInvite(false)}>{t('common.cancel')}</button>
            </div>
            {inviteError && <p className="form-error">{inviteError}</p>}
          </form>
        </div>
      )}

      <div className="card manage-res-table-card">
        <div className="row-between manage-res-toolbar">
          <input
            type="text"
            className="resources-search"
            placeholder={t('manageUsers.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="filter-chips">
            {roleFilters.map((f) => (
              <button
                key={f.value}
                className={'filter-chip' + (roleFilter === f.value ? ' active' : '')}
                onClick={() => setRoleFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="muted">{visible.length} {t('manageUsers.usersCount')}</span>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>{t('manageUsers.user')}</th>
              <th>{t('manageUsers.role')}</th>
              <th>{t('manageUsers.language')}</th>
              <th>{t('manageUsers.school')}</th>
              <th>{t('manageUsers.status')}</th>
              <th>{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="manage-users-cell">
                    <div className="avatar-circle admin-mgmt-avatar">{initialsOf(u.fullName)}</div>
                    <div>
                      <div className="manage-res-title">{u.fullName}</div>
                      <div className="muted">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td><span className={`badge ${u.role === 'admin' ? 'badge-video' : 'badge-notes'}`}>{u.role}</span></td>
                <td>{languageOptions.find((l) => l.code === u.language)?.label}</td>
                <td>{u.school}</td>
                <td>
                  <span className={`status-pill ${u.status !== 'active' ? 'status-pill-inactive' : ''}`}>
                    {u.status === 'active' ? t('manageUsers.active') : t('manageUsers.suspended')}
                  </span>
                </td>
                <td>
                  <button className="btn-small">{t('common.edit')}</button>
                  <button className={`btn-small ${u.status === 'active' ? 'btn-danger' : 'btn-approve'}`} onClick={() => toggleStatus(u.id)}>
                    {u.status === 'active' ? t('manageUsers.suspend') : t('manageUsers.reactivate')}
                  </button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr><td colSpan={6} className="muted">No users match your filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

function initialsOf(name) {
  return (name || '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
}

export default function ManageUsers() {
  const { t } = useLanguage()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')

  function reload() {
    return Promise.all([api.getStudents(), api.getAdmins()])
      .then(([students, admins]) => {
        setUsers([
          ...students.map((s) => ({ ...s, role: 'student' })),
          ...admins.map((a) => ({ ...a, role: 'admin' })),
        ])
      })
      .catch((err) => setError(err.message))
  }

  useEffect(() => { reload().finally(() => setLoading(false)) }, [])

  if (loading) return <div className="card">Loading...</div>

  const visible = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false
    if (search.trim() && !u.fullName.toLowerCase().includes(search.trim().toLowerCase()) && !u.email.toLowerCase().includes(search.trim().toLowerCase())) return false
    return true
  })

  async function toggleStatus(u) {
    try {
      const nextStatus = u.status === 'active' ? (u.role === 'admin' ? 'inactive' : 'suspended') : 'active'
      if (u.role === 'admin') await api.updateAdmin(u.id, { status: nextStatus })
      else await api.setStudentStatus(u.id, nextStatus)
      await reload()
    } catch (err) { setError(err.message) }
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
      </div>

      {error && <p className="form-error">{error}</p>}
      <p className="muted">
        Students register themselves via the public sign-up page. Admin accounts can only be created
        under Admin → Settings → Admin Management (no public admin registration).
      </p>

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
                <td>{u.school || '—'}</td>
                <td>
                  <span className={`status-pill ${u.status !== 'active' ? 'status-pill-inactive' : ''}`}>
                    {u.status === 'active' ? t('manageUsers.active') : t('manageUsers.suspended')}
                  </span>
                </td>
                <td>
                  <button className={`btn-small ${u.status === 'active' ? 'btn-danger' : 'btn-approve'}`} onClick={() => toggleStatus(u)}>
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

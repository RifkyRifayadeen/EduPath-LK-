import { useEffect, useState } from 'react'
import { api } from '../../api'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'
import { adminPermissionCatalogue } from '../../permissionCatalogue'

export default function AdminSettings() {
  const { user, changePassword } = useAuth()
  const { lang, changeLanguage, t } = useLanguage()
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' })
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [passwordError, setPasswordError] = useState('')

  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddAdmin, setShowAddAdmin] = useState(false)
  const [newAdminName, setNewAdminName] = useState('')
  const [newAdminEmail, setNewAdminEmail] = useState('')
  const [newAdminPassword, setNewAdminPassword] = useState('')
  const [newAdminPermissions, setNewAdminPermissions] = useState([])
  const [addAdminError, setAddAdminError] = useState('')

  const [editPermissionsFor, setEditPermissionsFor] = useState(null)
  const [editPermissionsDraft, setEditPermissionsDraft] = useState([])

  function reload() {
    return api.getAdmins().then(setAdmins).catch((err) => setError(err.message))
  }

  useEffect(() => { reload().finally(() => setLoading(false)) }, [])

  function togglePermission(list, key) {
    return list.includes(key) ? list.filter((k) => k !== key) : [...list, key]
  }

  async function handleAddAdmin(e) {
    e.preventDefault()
    setAddAdminError('')
    if (!newAdminName.trim() || !newAdminEmail.trim() || !newAdminPassword.trim()) {
      setAddAdminError('Full name, email, and password are required.')
      return
    }
    if (admins.some((a) => a.email.toLowerCase() === newAdminEmail.trim().toLowerCase())) {
      setAddAdminError('An admin with this email already exists.')
      return
    }
    try {
      await api.addAdmin(newAdminName.trim(), newAdminEmail.trim(), newAdminPassword, newAdminPermissions)
      setNewAdminName('')
      setNewAdminEmail('')
      setNewAdminPassword('')
      setNewAdminPermissions([])
      setShowAddAdmin(false)
      await reload()
    } catch (err) { setAddAdminError(err.message) }
  }

  function startEditPermissions(admin) {
    setEditPermissionsFor(admin.id)
    setEditPermissionsDraft(admin.permissions)
  }

  async function saveEditPermissions(adminId) {
    try {
      await api.updateAdmin(adminId, { permissions: editPermissionsDraft })
      setEditPermissionsFor(null)
      await reload()
    } catch (err) { setError(err.message) }
  }

  async function toggleStatus(admin) {
    if (admin.email === user?.email) return
    try {
      await api.updateAdmin(admin.id, { status: admin.status === 'active' ? 'inactive' : 'active' })
      await reload()
    } catch (err) { setError(err.message) }
  }

  async function removeAdmin(admin) {
    if (admin.email === user?.email) return
    if (!window.confirm(`Remove admin ${admin.fullName}?`)) return
    try {
      await api.deleteAdmin(admin.id)
      await reload()
    } catch (err) { setError(err.message) }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    setPasswordSaved(false)
    setPasswordError('')
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordError('New password and confirmation do not match.')
      return
    }
    try {
      await changePassword(passwordForm.current, passwordForm.next)
      setPasswordSaved(true)
      setPasswordForm({ current: '', next: '', confirm: '' })
    } catch (err) { setPasswordError(err.message) }
  }

  if (loading) return <div className="card">Loading...</div>

  return (
    <div>
      <div className="card">
        <h2>{t('settings.title')}</h2>
        <p className="muted">{t('settings.subtitle')}</p>
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="card">
        <h3>{t('settings.changePassword')}</h3>
        <form className="profile-form" onSubmit={handlePasswordSubmit}>
          <label>{t('settings.currentPassword')}</label>
          <input
            type="password"
            required
            value={passwordForm.current}
            onChange={(e) => setPasswordForm((p) => ({ ...p, current: e.target.value }))}
          />
          <label>{t('settings.newPassword')}</label>
          <input
            type="password"
            required
            value={passwordForm.next}
            onChange={(e) => setPasswordForm((p) => ({ ...p, next: e.target.value }))}
          />
          <label>{t('settings.confirmPassword')}</label>
          <input
            type="password"
            required
            value={passwordForm.confirm}
            onChange={(e) => setPasswordForm((p) => ({ ...p, confirm: e.target.value }))}
          />
          <button type="submit">{t('settings.updatePassword')}</button>
          {passwordError && <p className="form-error">{passwordError}</p>}
          {passwordSaved && <p className="form-success">{t('settings.passwordUpdated')}</p>}
        </form>
      </div>

      <div className="card">
        <h3>{t('settings.appLanguage')}</h3>
        <select value={lang} onChange={(e) => changeLanguage(e.target.value)} style={{ maxWidth: 220 }}>
          {languageOptions.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="card">
        <div className="row-between">
          <div>
            <h3>{t('adminMgmt.title')}</h3>
            <p className="muted admin-mgmt-subtitle">{t('adminMgmt.subtitle')}</p>
          </div>
          <button className="btn-cta-solid" onClick={() => setShowAddAdmin((v) => !v)}>
            + {t('adminMgmt.addAdmin')}
          </button>
        </div>

        {showAddAdmin && (
          <div className="add-subject-panel admin-mgmt-add-panel">
            <h4>{t('adminMgmt.newAdmin')}</h4>
            <form className="profile-form" onSubmit={handleAddAdmin}>
              <label>{t('adminMgmt.fullName')}</label>
              <input value={newAdminName} onChange={(e) => setNewAdminName(e.target.value)} placeholder="e.g. Mr. Bandara" />

              <label>{t('adminMgmt.email')}</label>
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="bandara@example.com"
              />

              <label>Password</label>
              <input
                type="password"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Temporary password"
              />

              <label>{t('adminMgmt.permissions')}</label>
              <div className="permission-grid">
                {adminPermissionCatalogue.map((p) => (
                  <label className="permission-checkbox" key={p.key}>
                    <input
                      type="checkbox"
                      checked={newAdminPermissions.includes(p.key)}
                      onChange={() => setNewAdminPermissions((prev) => togglePermission(prev, p.key))}
                    />
                    {p.label}
                  </label>
                ))}
              </div>

              <div className="form-actions">
                <button type="submit">{t('adminMgmt.addAdmin')}</button>
                <button type="button" className="btn-secondary-outline" onClick={() => setShowAddAdmin(false)}>
                  {t('common.cancel')}
                </button>
              </div>
              {addAdminError && <p className="form-error">{addAdminError}</p>}
            </form>
          </div>
        )}

        <div className="admin-mgmt-list">
          {admins.map((admin) => {
            const isSelf = admin.email === user?.email
            return (
              <div className="admin-mgmt-row" key={admin.id}>
                <div className="admin-mgmt-left">
                  <div className="avatar-circle admin-mgmt-avatar">
                    {admin.fullName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="admin-mgmt-name">
                      {admin.fullName} {isSelf && <span className="muted">(you)</span>}
                    </div>
                    <div className="muted admin-mgmt-email">{admin.email}</div>
                    <div className="admin-mgmt-permissions">
                      {(admin.permissions || []).length === 0
                        ? <span className="muted">{t('adminMgmt.noPermissions')}</span>
                        : admin.permissions.map((key) => {
                            const perm = adminPermissionCatalogue.find((p) => p.key === key)
                            return <span className="badge badge-notes" key={key}>{perm?.label}</span>
                          })}
                    </div>
                  </div>
                </div>

                <div className="admin-mgmt-right">
                  <span className={`status-pill ${admin.status === 'inactive' ? 'status-pill-inactive' : ''}`}>
                    {t(`adminMgmt.${admin.status}`)}
                  </span>
                  <button className="btn-small" onClick={() => startEditPermissions(admin)}>
                    {t('adminMgmt.managePermissions')}
                  </button>
                  <button
                    className="btn-small"
                    onClick={() => toggleStatus(admin)}
                    disabled={isSelf}
                    title={isSelf ? t('adminMgmt.selfActionBlocked') : undefined}
                  >
                    {admin.status === 'active' ? t('adminMgmt.deactivate') : t('adminMgmt.activate')}
                  </button>
                  <button
                    className="btn-small btn-danger"
                    onClick={() => removeAdmin(admin)}
                    disabled={isSelf}
                    title={isSelf ? t('adminMgmt.selfActionBlocked') : undefined}
                  >
                    {t('adminMgmt.remove')}
                  </button>
                </div>

                {editPermissionsFor === admin.id && (
                  <div className="permission-edit-panel">
                    <div className="permission-grid">
                      {adminPermissionCatalogue.map((p) => (
                        <label className="permission-checkbox" key={p.key}>
                          <input
                            type="checkbox"
                            checked={editPermissionsDraft.includes(p.key)}
                            onChange={() => setEditPermissionsDraft((prev) => togglePermission(prev, p.key))}
                          />
                          {p.label}
                        </label>
                      ))}
                    </div>
                    <div className="form-actions">
                      <button className="btn-small" onClick={() => saveEditPermissions(admin.id)}>
                        {t('adminMgmt.savePermissions')}
                      </button>
                      <button className="btn-small" onClick={() => setEditPermissionsFor(null)}>
                        {t('common.cancel')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

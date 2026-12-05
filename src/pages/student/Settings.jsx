import { useState } from 'react'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'

export default function Settings() {
  const { changePassword } = useAuth()
  const { lang, changeLanguage, t } = useLanguage()
  const [passwordForm, setPasswordForm] = useState({ current: '', next: '', confirm: '' })
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [notif, setNotif] = useState({ email: true, reminder: true, achievement: false })

  async function handlePasswordSubmit(e) {
    e.preventDefault()
    setPasswordSaved(false)
    if (passwordForm.next !== passwordForm.confirm) {
      setPasswordError('New password and confirmation do not match.')
      return
    }
    setPasswordError('')
    try {
      await changePassword(passwordForm.current, passwordForm.next)
      setPasswordSaved(true)
      setPasswordForm({ current: '', next: '', confirm: '' })
    } catch (err) {
      setPasswordError(err.message)
    }
  }

  function toggleNotif(key) {
    setNotif((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div>
      <div className="card">
        <h2>{t('settings.title')}</h2>
        <p className="muted">{t('settings.subtitle')}</p>
      </div>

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
        <h3>{t('settings.notifications')}</h3>
        <div className="toggle-row">
          <span>{t('settings.emailNotif')}</span>
          <label className="toggle-switch">
            <input type="checkbox" checked={notif.email} onChange={() => toggleNotif('email')} />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
          </label>
        </div>
        <div className="toggle-row">
          <span>{t('settings.reminderNotif')}</span>
          <label className="toggle-switch">
            <input type="checkbox" checked={notif.reminder} onChange={() => toggleNotif('reminder')} />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
          </label>
        </div>
        <div className="toggle-row">
          <span>{t('settings.achievementNotif')}</span>
          <label className="toggle-switch">
            <input type="checkbox" checked={notif.achievement} onChange={() => toggleNotif('achievement')} />
            <span className="toggle-track"><span className="toggle-thumb" /></span>
          </label>
        </div>
      </div>

      <div className="card">
        <h3>{t('settings.appLanguage')}</h3>
        <select value={lang} onChange={(e) => changeLanguage(e.target.value)} style={{ maxWidth: 220 }}>
          {languageOptions.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="card danger-zone">
        <h3>{t('settings.dangerZone')}</h3>
        <p className="muted">{t('settings.deleteWarning')}</p>
        <button className="btn-small btn-danger" disabled>{t('settings.deleteAccount')}</button>
      </div>
    </div>
  )
}

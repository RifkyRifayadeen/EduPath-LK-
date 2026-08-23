import { useEffect, useState } from 'react'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'
import { api } from '../../api'

export default function AdminProfile() {
  const { user, updateProfile } = useAuth()
  const { t } = useLanguage()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    language: user?.language || 'en',
  })
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  const [studentsCount, setStudentsCount] = useState(0)
  const [quizzesCount, setQuizzesCount] = useState(0)
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getStudents(), api.getQuizzes(), api.getResources()])
      .then(([s, q, r]) => { setStudentsCount(s.length); setQuizzesCount(q.length); setResources(r) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSaveError('')
    try {
      await updateProfile(form)
      setSaved(true)
      setEditing(false)
    } catch (err) { setSaveError(err.message) }
  }

  function startEditing() {
    setForm({ fullName: user?.fullName || '', language: user?.language || 'en' })
    setSaved(false)
    setEditing(true)
  }

  const initials = (user?.fullName || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const pendingCount = resources.filter((r) => r.status === 'pending').length
  const currentLanguageLabel = languageOptions.find((l) => l.code === user?.language)?.label

  return (
    <div className="profile-page">
      <div className="profile-banner">
        <div className="profile-banner-content">
          <div className="avatar-circle avatar-lg">{initials}</div>
          <div className="profile-identity">
            <h2>{user?.fullName}</h2>
            <p className="profile-subline">Administrator / Teacher</p>
          </div>
          {!editing && (
            <button className="btn-outline-light" onClick={startEditing}>{t('profile.editProfile')}</button>
          )}
        </div>
      </div>

      <div className="stat-tiles">
        <div className="stat-tile tile-mint">
          <div className="tile-label">{t('adminDashboard.totalStudents')}</div>
          <div className="tile-value">{loading ? '—' : studentsCount}</div>
        </div>
        <div className="stat-tile tile-lavender">
          <div className="tile-label">{t('nav.quizzes')}</div>
          <div className="tile-value">{loading ? '—' : quizzesCount}</div>
        </div>
        <div className="stat-tile tile-cream">
          <div className="tile-label">{t('nav.manageResources')}</div>
          <div className="tile-value">{loading ? '—' : resources.length}</div>
        </div>
        <div className="stat-tile tile-blush">
          <div className="tile-label">{t('adminDashboard.pendingApprovals')}</div>
          <div className="tile-value">{loading ? '—' : pendingCount}</div>
        </div>
      </div>

      {!editing ? (
        <div className="card">
          <h3>{t('profile.accountInfo')}</h3>
          <div className="info-grid">
            <div className="info-row">
              <span className="info-label">{t('profile.fullName')}</span>
              <span className="info-value">{user?.fullName}</span>
            </div>
            <div className="info-row">
              <span className="info-label">{t('profile.email')}</span>
              <span className="info-value">{user?.email}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Role</span>
              <span className="info-value">Administrator / Teacher</span>
            </div>
            <div className="info-row">
              <span className="info-label">{t('profile.preferredLanguage')}</span>
              <span className="info-value">{currentLanguageLabel}</span>
            </div>
          </div>
          {saved && <p className="form-success">{t('profile.saved')}</p>}
        </div>
      ) : (
        <div className="card">
          <h3>{t('profile.editProfile')}</h3>
          <form className="profile-form" onSubmit={handleSubmit}>
            <label>{t('profile.fullName')}</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              required
            />

            <label>{t('profile.email')}</label>
            <input type="email" value={user?.email || ''} disabled />

            <label>{t('profile.preferredLanguage')}</label>
            <select
              value={form.language}
              onChange={(e) => handleChange('language', e.target.value)}
            >
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>

            {saveError && <p className="form-error">{saveError}</p>}
            <div className="form-actions">
              <button type="submit">{t('common.save')}</button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

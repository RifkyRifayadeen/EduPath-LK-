import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'
import { mockSubjects, mockAchievements } from '../../mockData'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const { t } = useLanguage()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    grade: user?.grade || '',
    school: user?.school || '',
    preferredLanguage: user?.preferredLanguage || 'en',
  })
  const [saved, setSaved] = useState(false)

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    updateProfile(form)
    setSaved(true)
    setEditing(false)
  }

  function startEditing() {
    setForm({
      fullName: user?.fullName || '',
      grade: user?.grade || '',
      school: user?.school || '',
      preferredLanguage: user?.preferredLanguage || 'en',
    })
    setSaved(false)
    setEditing(true)
  }

  const initials = (user?.fullName || '?')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const avgProgress = Math.round(mockSubjects.reduce((sum, s) => sum + s.progress, 0) / mockSubjects.length)
  const earnedCount = mockAchievements.filter((a) => a.earned).length
  const currentLanguageLabel = languageOptions.find((l) => l.code === user?.preferredLanguage)?.label
  const memberSince = user?.joinedAt
    ? new Date(user.joinedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })
    : '—'

  return (
    <div className="profile-page">
      <div className="profile-banner">
        <div className="profile-banner-content">
          <div className="avatar-circle avatar-lg">{initials}</div>
          <div className="profile-identity">
            <h2>{user?.fullName}</h2>
            <p className="profile-subline">{user?.grade} · {user?.school}</p>
            <p className="profile-subline muted-on-dark">{t('profile.memberSince')} {memberSince}</p>
          </div>
          {!editing && (
            <button className="btn-outline-light" onClick={startEditing}>{t('profile.editProfile')}</button>
          )}
        </div>
      </div>

      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-value">{mockSubjects.length}</div>
          <div className="stat-label">{t('profile.subjectsTracked')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{avgProgress}%</div>
          <div className="stat-label">{t('profile.avgProgress')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{earnedCount}/{mockAchievements.length}</div>
          <div className="stat-label">{t('profile.achievementsEarned')}</div>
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
              <span className="info-label">{t('profile.grade')}</span>
              <span className="info-value">{user?.grade || '—'}</span>
            </div>
            <div className="info-row">
              <span className="info-label">{t('profile.school')}</span>
              <span className="info-value">{user?.school || '—'}</span>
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

            <label>{t('profile.grade')}</label>
            <input
              type="text"
              value={form.grade}
              onChange={(e) => handleChange('grade', e.target.value)}
            />

            <label>{t('profile.school')}</label>
            <input
              type="text"
              value={form.school}
              onChange={(e) => handleChange('school', e.target.value)}
            />

            <label>{t('profile.preferredLanguage')}</label>
            <select
              value={form.preferredLanguage}
              onChange={(e) => handleChange('preferredLanguage', e.target.value)}
            >
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>

            <div className="form-actions">
              <button type="submit">{t('common.save')}</button>
              <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="row-between">
          <h3>{t('profile.recentAchievements')}</h3>
          <Link to="/progress" className="link-muted">{t('profile.viewAll')}</Link>
        </div>
        <div className="achievement-grid">
          {mockAchievements.map((a) => (
            <div className={`achievement-card ${a.earned ? 'earned' : 'locked'}`} key={a.id}>
              <div className="achievement-icon">{a.earned ? '🏆' : '🔒'}</div>
              <div>{a.title}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

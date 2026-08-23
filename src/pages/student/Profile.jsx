import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../AuthContext'
import { useLanguage } from '../../LanguageContext'
import { languageOptions } from '../../i18n/translations'
import { api } from '../../api'

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const { t } = useLanguage()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    grade: user?.grade || '',
    school: user?.school || '',
    language: user?.language || 'en',
  })
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getProgress().then(setProgress).catch(() => {}).finally(() => setLoading(false))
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
    setForm({
      fullName: user?.fullName || '',
      grade: user?.grade || '',
      school: user?.school || '',
      language: user?.language || 'en',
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

  const currentLanguageLabel = languageOptions.find((l) => l.code === user?.language)?.label

  // Real achievements, mirroring the logic in Progress.jsx — derived from actual quiz activity.
  const quizzesTaken = progress?.quizzesTaken ?? 0
  const achievements = [
    { id: 'first-quiz', title: 'First Steps', earned: quizzesTaken >= 1 },
    { id: 'five-quizzes', title: 'Building Momentum', earned: quizzesTaken >= 5 },
    { id: 'strong-accuracy', title: 'Sharp Mind', earned: (progress?.avgAccuracy ?? 0) >= 75 },
    { id: 'ten-quizzes', title: 'Dedicated Learner', earned: quizzesTaken >= 10 },
  ]
  const earnedCount = achievements.filter((a) => a.earned).length

  return (
    <div className="profile-page">
      <div className="profile-banner">
        <div className="profile-banner-content">
          <div className="avatar-circle avatar-lg">{initials}</div>
          <div className="profile-identity">
            <h2>{user?.fullName}</h2>
            <p className="profile-subline">{user?.grade || '—'} · {user?.school || '—'}</p>
          </div>
          {!editing && (
            <button className="btn-outline-light" onClick={startEditing}>{t('profile.editProfile')}</button>
          )}
        </div>
      </div>

      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-value">{progress?.weakSubtopics ?? 0}</div>
          <div className="stat-label">Weak Sub-topics</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{loading ? '—' : `${progress?.avgAccuracy ?? 0}%`}</div>
          <div className="stat-label">{t('profile.avgProgress')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{earnedCount}/{achievements.length}</div>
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

      <div className="card">
        <div className="row-between">
          <h3>{t('profile.recentAchievements')}</h3>
          <Link to="/progress" className="link-muted">{t('profile.viewAll')}</Link>
        </div>
        <div className="achievement-grid">
          {achievements.map((a) => (
            <div className={`achievement-card ${a.earned ? 'earned' : 'locked'}`} key={a.id}>
              <div>{a.title}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { useLanguage } from '../LanguageContext'
import { useChooseLanguage } from '../useChooseLanguage'
import { languageOptions } from '../i18n/translations'

export default function StudentLayout() {
  const { user, logout } = useAuth()
  const { lang, t } = useLanguage()
  const chooseLanguage = useChooseLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const navItems = [
    { to: '/', label: t('nav.overview'), end: true },
    { to: '/quiz', label: t('nav.quiz') },
    { to: '/learning-path', label: t('nav.learningPath') },
    { to: '/schedule', label: t('nav.schedule') },
    { to: '/resources', label: t('nav.resources') },
    { to: '/progress', label: t('nav.progress') },
    { to: '/predictions', label: t('nav.predictions') },
    { to: '/mock-exam', label: t('nav.mockExam') },
    { to: '/profile', label: t('nav.profile') },
    { to: '/settings', label: t('nav.settings') },
  ]

  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="dashboard-shell">
      {mobileNavOpen && <div className="sidebar-backdrop" onClick={() => setMobileNavOpen(false)} />}
      <aside className={'sidebar' + (mobileNavOpen ? ' sidebar-open' : '')}>
        <div className="brand">{t('brand')}</div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="hamburger-btn"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              Menu
            </button>
            <div className="topbar-title">{t('common.welcome')}, {user?.fullName}</div>
          </div>
          <div className="topbar-actions">
            <select
              className="lang-select"
              value={lang}
              onChange={(e) => chooseLanguage(e.target.value)}
            >
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <button className="logout-btn" onClick={handleLogout}>{t('common.logout')}</button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

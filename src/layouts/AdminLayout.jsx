import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { useLanguage } from '../LanguageContext'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  const navItems = [
    { to: '/admin', label: t('nav.dashboard'), end: true },
    { to: '/admin/subjects', label: t('nav.subjects') },
    { to: '/admin/quizzes', label: t('nav.quizzes') },
    { to: '/admin/resources', label: t('nav.manageResources') },
    { to: '/admin/pending', label: t('nav.pending') },
    { to: '/admin/students', label: t('nav.students') },
    { to: '/admin/users', label: t('nav.users') },
    { to: '/admin/profile', label: t('nav.profile') },
    { to: '/admin/settings', label: t('nav.settings') },
  ]

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="dashboard-shell">
      <aside className="sidebar sidebar-admin">
        <div className="brand">{t('brand')} <span className="admin-tag">Admin</span></div>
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
          <div className="topbar-title">{t('common.welcome')}, {user?.fullName}</div>
          <button className="logout-btn" onClick={handleLogout}>{t('common.logout')}</button>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

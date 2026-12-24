import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LanguageSwitch } from './LanguageSwitch'
import { ThemeToggle } from './ThemeToggle'
import { Logo } from './Logo'
import { NavIcon } from './NavIcon'
import { Avatar, DEFAULT_AVATAR_COLOR } from './Avatar'
import { TutorWidget } from './ai/TutorWidget'
import { CoachProvider } from '../context/CoachContext'
import { BackgroundLayer } from './BackgroundLayer'
import { TelegramLink } from './TelegramLink'
import { useLanguage } from '../i18n/LanguageContext'
import { msg } from '../i18n/translate'
import './AppShell.css'

const NAV = [
  { to: '/dashboard', icon: 'dashboard', label: msg('Dashboard') },
  { to: '/study',     icon: 'coach',     label: msg('Coach') },
  { to: '/reading',   icon: 'reading',   label: msg('Reading') },
  { to: '/listening', icon: 'listening', label: msg('Listening') },
  { to: '/writing',   icon: 'writing',   label: msg('Writing') },
]

const withActive = base => ({ isActive }) => base + (isActive ? ' active' : '')

export default function AppShell() {
  const { t } = useLanguage()
  const location = useLocation()
  const { user } = useAuth()
  const avatarName =
    user?.user_metadata?.display_name || user?.user_metadata?.full_name || user?.email
  const avatarColor = user?.user_metadata?.avatar_color || DEFAULT_AVATAR_COLOR
  const avatarUrl = user?.user_metadata?.avatar_url || null
  return (
    // Keyed, so each account starts from its own saved chat once sign-in has loaded
    <CoachProvider key={user?.id} user={user}>
      <div className="shell">
        <BackgroundLayer />
        {/* A sidebar on desktop. On phones it becomes a top bar and the nav
            drops to a thumb-reach tab bar. */}
        <header className="shell-side">
          <NavLink to="/dashboard" className="shell-logo">
            <Logo size={30} />
            <span>CDI Practice</span>
          </NavLink>
          <nav className="shell-nav" aria-label={t('Main navigation')}>
            {NAV.map(item => (
              <NavLink key={item.to} to={item.to} className={withActive('nav-link')}>
                <NavIcon name={item.icon} />
                <span>{t(item.label)}</span>
              </NavLink>
            ))}
          </nav>
          <LanguageSwitch />
          <div className="shell-tools">
            <NavLink to="/settings" className={withActive('shell-account')} aria-label={t('Settings')}>
              <Avatar name={avatarName} color={avatarColor} imageUrl={avatarUrl} size={32} />
              <span className="shell-account-label">{t('Settings')}</span>
            </NavLink>
            <ThemeToggle />
          </div>
        </header>
        <div className="shell-body">
          <main className="shell-main">
            {/* keyed by route so each page plays a short entrance on navigation */}
            <div className="shell-page" key={location.pathname}>
              <Outlet />
            </div>
          </main>
          <footer className="shell-foot">
            <TelegramLink />
          </footer>
        </div>
        {location.pathname !== '/study' && <TutorWidget />}
      </div>
    </CoachProvider>
  )
}

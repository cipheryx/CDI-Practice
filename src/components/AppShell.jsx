import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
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
import { targetProgress } from '../lib/analytics/progress'
import { useAttempts } from '../lib/useAttempts'
import { useTargetBand } from '../lib/useTargetBand'
import './AppShell.css'

const MAIN = [
  { to: '/dashboard', icon: 'dashboard', label: msg('Dashboard') },
  { to: '/study',     icon: 'coach',     label: msg('Coach') },
]

const SKILLS = [
  { to: '/reading',   icon: 'reading',   label: msg('Reading') },
  { to: '/listening', icon: 'listening', label: msg('Listening') },
  { to: '/writing',   icon: 'writing',   label: msg('Writing') },
]

function NavItem({ item, best }) {
  const { t } = useLanguage()
  return (
    <NavLink to={item.to} className={withActive('nav-link')}>
      <NavIcon name={item.icon} />
      <span className="nav-name">{t(item.label)}</span>
      {best != null && <span className="nav-band"><span className="sr-only">{t('Your band')} </span>{Number(best).toFixed(1)}</span>}
    </NavLink>
  )
}

function Goal({ current, target }) {
  const { t } = useLanguage()
  const share = Math.min(1, (current ?? 0) / target)
  return (
    <Link to="/dashboard" className="shell-goal">
      <span>{t('Target')}</span>
      <strong>{target.toFixed(1)}</strong>
      <span className="shell-goal-track" style={{ '--share': share }} />
      <span className="shell-goal-now">{current == null ? t('No band yet') : `${t('Your band')}: ${current.toFixed(1)}`}</span>
    </Link>
  )
}

const withActive = base => ({ isActive }) => base + (isActive ? ' active' : '')

export default function AppShell() {
  const { t } = useLanguage()
  const location = useLocation()
  const isCoachPage = location.pathname === '/study'
  const { user } = useAuth()
  const { attempts, loading } = useAttempts(user)
  const [target] = useTargetBand(user)
  const { current, perSkill } = targetProgress(attempts, target)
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
        <header className="shell-side on-ink">
          <NavLink to="/dashboard" className="shell-logo" aria-label="CDI Practice">
            <Logo size={26} />
            <span>CDI Practice</span>
          </NavLink>
          <nav className="shell-nav" aria-label={t('Main navigation')}>
            {MAIN.map(item => <NavItem key={item.to} item={item} />)}
            <p className="shell-group">{t('Practise')}</p>
            {SKILLS.map(item => <NavItem key={item.to} item={item} best={perSkill[item.icon]} />)}
          </nav>
          {target != null && !loading && <Goal current={current} target={target} />}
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
        {!isCoachPage && <TutorWidget />}
      </div>
    </CoachProvider>
  )
}

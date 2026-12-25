import { Link, useSearchParams } from 'react-router-dom'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ThemeToggle } from '../components/ThemeToggle'
import { AuthForm } from '../components/AuthForm'
import { Logo } from '../components/Logo'
import { LeaningPanel } from '../components/panels/Panels'
import { useLanguage } from '../i18n/LanguageContext'
import './Login.css'

export default function Login() {
  const { t } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()

  return (
    <div className="login-page">
      {/* ── Brand panel ── */}
      <aside className="login-aside on-ink">
        <LeaningPanel skill="reading" />
        <Link to="/" className="login-home-logo" aria-label={t('Go to home page')}>
          <Logo size={26} />
          <span className="login-wordmark">CDI Practice</span>
        </Link>

        <div className="login-aside-body">
          <p className="login-aside-line">
            {t('Your next band starts with one test.')}
          </p>
        </div>

        <p className="login-aside-foot">
          {t('Authentic Cambridge material · Reading, Listening & Writing')}
        </p>
      </aside>

      {/* ── Form panel ────────────────────────────────────────────────────── */}
      <main className="login-main">
        <LanguageSwitch className="login-lang" />
        <ThemeToggle className="theme-toggle--page" />

        <AuthForm mode={searchParams.get('mode')} onMode={mode => setSearchParams(mode ? { mode } : {})} />
      </main>
    </div>
  )
}

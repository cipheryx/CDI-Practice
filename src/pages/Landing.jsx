import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthForm } from '../components/AuthForm'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { Logo } from '../components/Logo'
import { TelegramLink } from '../components/TelegramLink'
import { Show } from './landing/Show'
import { flyTo, glideTo } from '../lib/motion'
import { useLanguage } from '../i18n/LanguageContext'
import './Landing.css'

const FLIGHT_SECONDS = 5
const DARK_GROUNDS = ['intro', 'band']

/** Takes its colour from whatever is behind it. */
function TopNav({ isDark, isAtDoor, onEnter }) {
  const { t } = useLanguage()
  return (
    <header className={`l-nav ${isDark ? 'on-ink' : 'daylight'}${isAtDoor ? ' is-solid' : ''}`}>
      <Link to="/" className="l-logo" aria-label="CDI Practice" onClick={() => glideTo(0)}>
        <Logo size={26} />
        <span>CDI Practice</span>
      </Link>
      <div className="l-nav-right">
        <LanguageSwitch />
        <Link to="/login" className="l-signin">{t('Sign in')}</Link>
        {!isAtDoor && <a href="#enter" onClick={onEnter} className={`pill l-nav-cta ${isDark ? 'pill--light' : 'pill--ink'}`}>{t('Create account')}</a>}
      </div>
    </header>
  )
}

export default function Landing() {
  const { t } = useLanguage()
  const doorRef = useRef(null)
  const [mode, setMode] = useState('signup')
  const [ground, setGround] = useState('intro')
  const [isDoorUp, setIsDoorUp] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([door]) => setIsDoorUp(door.isIntersecting), { rootMargin: '0px 0px -92% 0px' })
    observer.observe(doorRef.current)
    return () => observer.disconnect()
  }, [])

  function enter(event) {
    event.preventDefault()
    setMode('signup')
    const door = doorRef.current
    flyTo(door.offsetTop, FLIGHT_SECONDS, () => {
      // On a phone this would pop the keyboard up over the form
      if (window.matchMedia('(pointer: fine)').matches) door.querySelector('input')?.focus({ preventScroll: true })
    })
  }

  return (
    <div className="landing">
      <TopNav isDark={DARK_GROUNDS.includes(ground) && !isDoorUp} isAtDoor={ground === 'door' || isDoorUp} onEnter={enter} />
      <main>
        <Show onEnter={enter} onGround={setGround} />

        <section className="l-door daylight" id="enter" ref={doorRef} aria-labelledby="l-door-h">
          <div className="l-door-copy">
            <h2 id="l-door-h">{t('Take the first step.')}</h2>
            <p>{t('Create a free account, sit your first test and see your band. Then climb from there.')}</p>
          </div>
          <AuthForm mode={mode} onMode={setMode} heading="h3" />
        </section>
      </main>
      <footer className="l-foot daylight">
        <span className="l-logo"><Logo size={20} /> CDI Practice</span>
        <TelegramLink />
      </footer>
    </div>
  )
}

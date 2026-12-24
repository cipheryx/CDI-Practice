import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { ThemeToggle } from '../components/ThemeToggle'
import { Logo } from '../components/Logo'
import { BandDial } from '../components/BandDial'
import { SkillArt } from '../components/SkillArt'
import { Scene3D } from '../components/Scene3D'
import { TelegramLink } from '../components/TelegramLink'
import { useInView } from '../lib/useInView'
import { SampleQuestion } from './landing/SampleQuestion'
import { BandExplorer } from './landing/BandExplorer'
import { QUESTIONS } from './landing/sampleQuestions'
import { useLanguage } from '../i18n/LanguageContext'
import { msg } from '../i18n/translate'
import './Landing.css'

const TOP_BAND = 9

const PAPERS = [
  { key: 'r', scene: 'book', name: msg('Reading'), facts: msg('3 passages, 40 questions, 60 minutes'),
    text: msg('Highlight the passage, flag what you doubt and move between questions the way the real screen lets you.') },
  { key: 'l', scene: 'headphones', name: msg('Listening'), facts: msg('4 parts, 40 questions, 30 minutes'),
    text: msg('The audio plays once. No pause and no rewind, because the exam has neither.') },
  { key: 'w', scene: 'pen', name: msg('Writing'), facts: msg('2 tasks, 60 minutes'),
    text: msg('Describe a chart, then argue an essay, with a live word count and the clock running.') },
]

const AFTER = [
  { title: msg('You get your band'), text: msg('Your raw score converts the moment you submit, broken down by section and question type.') },
  { title: msg('You see the proof'), text: msg('Every Reading and Listening answer opens at the passage or transcript line that settles it.') },
  { title: msg('You know what to fix'), text: msg('Your coach finds the question type that costs you most and tells you to work on it next.') },
]

export default function Landing() {
  const { t, tNodes } = useLanguage()
  const [score, setScore] = useState(0)
  const [closeRef, closeInView] = useInView()
  const heroBand = (score / QUESTIONS.length) * TOP_BAND
  const closeBand = closeInView ? TOP_BAND : 0

  return (
    <div className="landing">
      <div className="l-field on-ink">
        <header className="l-nav">
          <Link to="/" className="l-logo">
            <Logo size={32} className="logo-mark--inv" />
            <span>CDI Practice</span>
          </Link>
          <div className="l-nav-right">
            <LanguageSwitch />
            <ThemeToggle />
            <Link to="/login" className="l-signin">{t('Sign in')}</Link>
            <Link to="/login?mode=signup" className="l-cta-nav">{t('Create account')}</Link>
          </div>
        </header>

        <section className="l-hero" aria-labelledby="l-headline">
          <div className="l-copy">
            <h1 className="l-headline" id="l-headline">
              {tNodes('Know exactly {why} every mark was given.', { why: <span key="why" className="l-mark">{t('why')}</span> })}
            </h1>
            <p className="l-tagline">
              {t('Computer-delivered IELTS Academic practice under real exam conditions, with every answer traced to the line that proves it.')}
            </p>
            <div className="l-ctas">
              <Link to="/login?mode=signup" className="l-cta-primary">{t('Create a free account')}</Link>
              <Link to="/login" className="l-cta-ghost">{t('Sign in')}</Link>
            </div>
          </div>

          <div className="l-stage">
            <Scene3D
              scene="hero"
              className="l-stage-scene"
              value={heroBand}
              fallback={<BandDial className="dial--field dial--intro l-stage-dial" value={heroBand} />}
            />
            <SampleQuestion onScore={setScore} />
          </div>
        </section>
      </div>

      <main>
        <BandExplorer />

        <section className="l-papers" aria-labelledby="l-papers-h">
          <h2 id="l-papers-h">{t('Three papers, sat the way you’ll sit them')}</h2>
          <div className="l-paper-grid">
            {PAPERS.map(p => (
              <article key={p.key} className={`l-paper l-paper--${p.key}`}>
                <div className="l-paper-art"><Scene3D scene={p.scene} fallback={<SkillArt skill={p.key} />} /></div>
                <div className="l-paper-body">
                  <h3>{t(p.name)}</h3>
                  <p className="l-paper-facts">{t(p.facts)}</p>
                  <p className="l-paper-text">{t(p.text)}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="l-after" aria-labelledby="l-after-h">
          <h2 id="l-after-h">{t('Then you press submit')}</h2>
          <ol className="l-after-list">
            {AFTER.map(step => (
              <li key={step.title}>
                <h3>{t(step.title)}</h3>
                <p>{t(step.text)}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <section className="l-close on-ink" ref={closeRef}>
        <div className="l-close-copy">
          <h2>{t('Find out where you stand.')}</h2>
          <p>{t('Free account, no card. Your first band score in about an hour.')}</p>
          <Link to="/login?mode=signup" className="l-cta-primary">{t('Create a free account')}</Link>
        </div>
        <div className="l-close-dial">
          <Scene3D scene="dial" value={closeBand} fallback={<BandDial className="dial--field" value={closeBand} />} />
        </div>
      </section>

      <footer className="l-foot on-ink">
        <span className="l-foot-logo">
          <Logo size={22} className="logo-mark--inv" />
          CDI Practice
        </span>
        <TelegramLink className="l-foot-tg" />
      </footer>
    </div>
  )
}

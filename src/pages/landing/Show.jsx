import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'
import { glideTo, wantsStillness } from '../../lib/motion'
import { PLACES, createDirector } from './director'
import { EssayPanel, ExamPanel, SoundPanel } from '../../components/panels/Panels'
import { PARTS, SHEETS, clamp01, groundAt, partAt, partReached } from './showTiming'
import './Show.css'

const WORDS = {
  reading: {
    name: msg('Reading'), title: msg('Learn from every answer.'),
    text: msg('Three passages, 40 questions, 60 minutes. Then see the exact sentence behind each answer, so every mistake teaches you something.'),
  },
  listening: {
    name: msg('Listening'), title: msg('Train your focus.'),
    text: msg('Four parts, 40 questions, one play. Practise it the way it happens on the day, and the day will feel familiar.'),
  },
  writing: {
    name: msg('Writing'), title: msg('Write. Improve. Repeat.'),
    text: msg('Two tasks, 60 minutes. Get detailed feedback on what you wrote and what to fix first, then try again.'),
  },
  band: { name: msg('Your band'), title: msg('Watch your band climb.') },
}
const PANELS = { reading: ExamPanel, listening: SoundPanel, writing: EssayPanel }
const BANDS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

const placeStyle = ({ x, y, z, ry, rx, rz }) => ({
  transform: `translate(-50%, -50%) translate3d(${x}em, ${y}em, ${z}em) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg)`,
})

function Intro({ onEnter }) {
  const { t } = useLanguage()
  return (
    <>
      <h1 className="show-headline" id="show-h">{t('Practise hard. Walk in ready.')}</h1>
      <p className="show-text">{t('Real computer-delivered IELTS practice, from the band you have to the band you need. Your AI coach is with you on every step.')}</p>
      <div className="show-ctas">
        <a href="#enter" onClick={onEnter} className="pill pill--mark">{t('Create a free account')}</a>
        <Link to="/login" className="pill pill--line">{t('Sign in')}</Link>
      </div>
    </>
  )
}

function Words({ id }) {
  const { t } = useLanguage()
  const { name, title, text } = WORDS[id]
  return (
    <>
      <p className="show-name">{t(name)}</p>
      <h2 className="show-title">{t(title)}</h2>
      {text && <p className="show-text">{t(text)}</p>}
    </>
  )
}

function BandCount() {
  return (
    <div className="show-band" data-band aria-hidden="true">
      <span data-count>7</span><i className="show-dot" /><span>5</span>
    </div>
  )
}

function BandSteps() {
  return (
    <div className="show-steps" aria-hidden="true">
      {BANDS.map(band => <span key={band} data-step style={{ height: `${band * 11}%` }}><b>{band}</b></span>)}
    </div>
  )
}

/** The same story without movement, for visitors who asked for less of it. */
function StillShow({ onEnter }) {
  return PARTS.map(({ id }) => {
    const Panel = PANELS[id]
    return (
      <section key={id} className={`still show-ground--${id}`}>
        <div className="show-words">{id === 'intro' ? <Intro onEnter={onEnter} /> : <Words id={id} />}</div>
        {Panel && <div className="still-panel" aria-hidden="true"><Panel /></div>}
        {id === 'band' && <BandCount />}
      </section>
    )
  })
}

function LiveShow({ onEnter, onGround }) {
  const { t } = useLanguage()
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const barRef = useRef(null)
  const [visible, setVisible] = useState(0)
  const [reached, setReached] = useState(0)
  const [ground, setGround] = useState('intro')

  useEffect(() => {
    const director = createDirector(stageRef.current)
    function follow() {
      const { top, height } = trackRef.current.getBoundingClientRect()
      const progress = clamp01(-top / (height - window.innerHeight))
      director.seek(progress)
      barRef.current.style.transform = `scaleX(${progress})`
      setVisible(partAt(progress))
      setReached(partReached(progress))
      setGround(groundAt(progress))
    }
    follow()
    window.addEventListener('scroll', follow, { passive: true })
    window.addEventListener('resize', follow)
    return () => {
      window.removeEventListener('scroll', follow)
      window.removeEventListener('resize', follow)
      director.dispose()
    }
  }, [])

  useEffect(() => { onGround(ground) }, [ground, onGround])

  function goTo(part) {
    const track = trackRef.current
    glideTo(track.offsetTop + part.at * (track.offsetHeight - window.innerHeight))
  }

  const hasBar = ground !== 'intro' && ground !== 'door' // the opening has its own buttons

  return (
    <section className="show" ref={trackRef} aria-labelledby="show-h">
      <div className={`show-stage show-ink--${ground}`} ref={stageRef}>
        <div className="show-ground--intro show-base" />
        {SHEETS.map(({ id }) => <div key={id} className={`show-sheet show-ground--${id}`} data-sheet>{id === 'band' && <BandSteps />}</div>)}
        <div className="show-lens" aria-hidden="true">
          <div className="show-world" data-world>
            {Object.entries(PANELS).map(([id, Panel]) => (
              <div key={id} className="show-place" style={placeStyle(PLACES[id])}><Panel /></div>
            ))}
          </div>
        </div>
        <BandCount />
        <div className="show-door" data-door />
        {PARTS.map(({ id }, i) => (
          <div key={id} className={`show-words show-words--${id}`} data-part inert={visible === i ? undefined : ''}>
            {id === 'intro' ? <Intro onEnter={onEnter} /> : <Words id={id} />}
          </div>
        ))}
        <nav className={`show-bar${hasBar ? '' : ' is-off'}`} aria-label={t('Parts of the page')} inert={hasBar ? undefined : ''}>
          <span className="show-played" ref={barRef} />
          {PARTS.slice(1).map((part, i) => (
            <button key={part.id} onClick={() => goTo(part)} aria-current={reached === i + 1 || undefined}>{t(WORDS[part.id].name)}</button>
          ))}
        </nav>
      </div>
    </section>
  )
}

/** The front page's opening: a flight through the real product, played by scrolling. */
export function Show({ onEnter, onGround }) {
  const [isStill] = useState(wantsStillness)
  return isStill ? <StillShow onEnter={onEnter} /> : <LiveShow onEnter={onEnter} onGround={onGround} />
}

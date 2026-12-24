import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAttempts } from '../lib/useAttempts'
import { useTargetBand } from '../lib/useTargetBand'
import { BandDial } from '../components/BandDial'
import { Scene3D } from '../components/Scene3D'
import { SkillArt } from '../components/SkillArt'
import BandTrendChart from '../components/charts/BandTrendChart'
import TypeAccuracyChart from '../components/charts/TypeAccuracyChart'
import { Skeleton } from '../components/Skeleton'
import {
  bandTrend,
  bandDelta,
  accuracyByType,
  currentStreak,
  targetProgress,
  completedAttempts,
} from '../lib/analytics/progress'
import { useLanguage } from '../i18n/LanguageContext'
import { msg } from '../i18n/translate'
import './Dashboard.css'

const TARGET_CHOICES = [5.5, 6, 6.5, 7, 7.5, 8, 8.5]

function relativeDate(iso, { t, formatDate }) {
  if (!iso) return null
  const d = new Date(iso)
  const diffDays = Math.floor((new Date() - d) / 86400000)
  if (diffDays < 1) return t('Today')
  if (diffDays === 1) return t('Yesterday')
  if (diffDays < 7) return t('{n} days ago', { n: diffDays })
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric' })
}

function bandClass(band) {
  if (band >= 7) return 'band-hi'
  if (band >= 5) return 'band-mid'
  return 'band-lo'
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return msg('Good morning')
  if (h < 18) return msg('Good afternoon')
  return msg('Good evening')
}

const MODULES = [
  { key: 'r', to: '/reading',   title: msg('Reading'),
    desc: msg('Three passages · 40 questions · 60 minutes') },
  { key: 'l', to: '/listening', title: msg('Listening'),
    desc: msg('Four sections · 40 questions · Audio plays once') },
  { key: 'w', to: '/writing',   title: msg('Writing'),
    desc: msg('Task 1 charts · Task 2 essays · Full timed test') },
]

export default function Dashboard() {
  const words = useLanguage()
  const { t, tNodes } = words
  const { user } = useAuth()
  const { attempts, loading } = useAttempts(user)
  const [target, saveTarget] = useTargetBand(user)
  const [editingTarget, setEditingTarget] = useState(false)

  const displayName =
    user?.user_metadata?.display_name ||
    user?.user_metadata?.full_name?.split(' ')[0] ||
    user?.email?.split('@')[0] ||
    t('there')

  const done     = completedAttempts(attempts)
  const trend    = bandTrend(attempts)
  const weakest  = accuracyByType(attempts)
  const streak   = currentStreak(attempts)
  const progress = targetProgress(attempts, target)
  const rDelta   = bandDelta(attempts, 'reading')
  const lDelta   = bandDelta(attempts, 'listening')
  const hasTrend = Object.values(trend).some(s => s.length > 1)
  // Only finished tests belong in "Recent results". Abandoned in-progress
  // attempts (started, never submitted) would otherwise sort to the top —
  // Postgres orders NULL submitted_at first under DESC — and sit there forever
  // as stale "In progress" rows. `done` is already newest-completed-first.
  const recent   = done.slice(0, 6)

  return (
    <div className="dash">
      {/* ── Hero: who you are, where you stand, what to do next ──────────── */}
      <header className="dash-hero on-ink">
        <div className="dash-hero-copy">
          <p className="dash-hello">{t(greeting())}, {displayName}</p>
          <h1 className="dash-line">
            {target == null
              ? t('Which band do you need?')
              : progress.current == null
                ? tNodes('You’re aiming for {target}', { target: <mark key="target">{target}</mark> })
                : progress.reached
                  ? tNodes('You’ve reached {target}', { target: <mark key="target">{target}</mark> })
                  : tNodes('{gap} to go until band {target}', { gap: <mark key="gap">{progress.gap}</mark>, target })}
          </h1>

          {editingTarget || target == null ? (
            <div className="dash-target-picker" role="group" aria-label={t('Choose a target band')}>
              {TARGET_CHOICES.map(b => (
                <button
                  key={b}
                  className={'dash-target-opt num' + (target === b ? ' is-active' : '')}
                  onClick={() => { saveTarget(b); setEditingTarget(false) }}
                  aria-pressed={target === b}
                >
                  {b}
                </button>
              ))}
            </div>
          ) : (
            <div className="dash-hero-actions">
              <Link to={done.length ? '/study' : '/reading'} className="dash-go">
                {done.length ? t('See what to work on') : t('Sit your first test')}
              </Link>
              <button className="dash-change" onClick={() => setEditingTarget(true)}>{t('Change target')}</button>
            </div>
          )}

          {done.length > 0 && (
            <dl className="dash-stats">
              <Stat label={done.length === 1 ? t('Test done') : t('Tests done')} value={done.length} />
              <Stat label={t('Day streak')} value={streak} />
              {progress.perSkill.reading != null && <Stat label={t('Best Reading')} value={progress.perSkill.reading} />}
              {progress.perSkill.listening != null && <Stat label={t('Best Listening')} value={progress.perSkill.listening} />}
            </dl>
          )}
        </div>

        <div className="dash-dial" role="img" aria-label={dialLabel(progress.current, target, t)}>
          <Scene3D
            scene="dial"
            value={progress.current ?? 0}
            target={target}
            fallback={<BandDial className="dial--field dial--intro" value={progress.current ?? 0} target={target} />}
          />
          <div className="dash-dial-centre">
            <span className="dash-dial-val">{progress.current ?? '–'}</span>
            <span className="dash-dial-lbl">{progress.current == null ? t('No band yet') : t('Your band')}</span>
          </div>
        </div>
      </header>

      {/* ── Analytics ────────────────────────────────────────────────────── */}
      {done.length > 0 && (
        <section className="dash-panels" aria-label={t('Your progress')}>
          <article className="dash-panel">
            <div className="dash-panel-head">
              <h2>{t('Band over time')}</h2>
              <div className="dash-deltas">
                {rDelta != null && <Delta label={t('Reading')} value={rDelta} />}
                {lDelta != null && <Delta label={t('Listening')} value={lDelta} />}
              </div>
            </div>
            {hasTrend ? (
              <BandTrendChart trend={trend} target={target} />
            ) : (
              <p className="dash-panel-empty">
                {t('Sit one more test and your trend line appears here.')}
              </p>
            )}
          </article>

          <article className="dash-panel">
            <div className="dash-panel-head">
              <h2>{t('Focus next')}</h2>
            </div>
            {weakest.length > 0 ? (
              <TypeAccuracyChart rows={weakest} />
            ) : (
              <p className="dash-panel-empty">
                {t('Complete a Reading or Listening test to see which question types cost you marks.')}
              </p>
            )}
          </article>
        </section>
      )}

      {/* ── Modules ──────────────────────────────────────────────────────── */}
      <section aria-label={t('Practice modules')}>
        <h2 className="dash-section-title">{t('Practise')}</h2>
        <div className="dash-modules">
          {MODULES.map(m => (
            <Link key={m.key} to={m.to} className={`dash-mod dash-mod--${m.key}`}>
              <div className="dash-mod-art"><SkillArt skill={m.key} /></div>
              <h3 className="dash-mod-heading">{t(m.title)}</h3>
              <p className="dash-mod-desc">{t(m.desc)}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Recent results ───────────────────────────────────────────────── */}
      <section aria-label={t('Recent results')}>
        <h2 className="dash-section-title">{t('Recent results')}</h2>

        {loading ? (
          <div className="dash-results-skel">
            {[0, 1, 2].map(i => (
              <div key={i} className="dash-result-skel">
                <Skeleton w="84px" h="1.4rem" radius="4px" />
                <Skeleton w="2.5rem" h="1.2rem" radius="4px" />
                <Skeleton w="3rem" h="0.9rem" />
                <Skeleton w="4rem" h="0.9rem" className="dash-skel-push" />
              </div>
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="dash-empty">
            <p className="dash-empty-head">{t('No tests yet')}</p>
            <p className="dash-empty-body">
              {t('Your first result will appear here with a full breakdown.')}
            </p>
            <Link to="/reading" className="btn btn-primary">{t('Start a Reading test')}</Link>
          </div>
        ) : (
          <ul className="dash-results">
            {recent.map(a => (
              <li key={a.id}>
                {/* Each row links back to its full result + review. Only
                    reading/listening live in `attempts`, so the skill maps
                    straight to its results route. */}
                <Link className="dash-result" to={`/${a.skill}/results/${a.id}`}>
                  <span className={`dash-skill-tag dash-skill-tag--${a.skill}`}>{a.skill}</span>
                  <div className="dash-result-info">
                    {a.band != null && (
                      <span className={`dash-band-pill num ${bandClass(a.band)}`}>{a.band}</span>
                    )}
                    {a.raw_score != null && (
                      <span className="dash-raw num">{a.raw_score}/40</span>
                    )}
                  </div>
                  <span className="dash-result-date">{relativeDate(a.submitted_at, words)}</span>
                  <span className="dash-result-arrow" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function dialLabel(current, target, t) {
  const now = current == null ? t('No band yet') : `${t('Your band')}: ${current}`
  return target == null ? now : `${now}, ${t('Target')}: ${target}`
}

function Stat({ label, value }) {
  return (
    <div className="dash-stat">
      <dt>{label}</dt>
      <dd className="num">{value}</dd>
    </div>
  )
}

function Delta({ label, value }) {
  const dir = value > 0 ? 'up' : value < 0 ? 'down' : 'flat'
  const sign = value > 0 ? '+' : ''
  return (
    <span className={`dash-delta dash-delta--${dir}`}>
      {label} <span className="num">{sign}{value}</span>
    </span>
  )
}

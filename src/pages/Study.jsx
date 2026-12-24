import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAttempts } from '../lib/useAttempts'
import { useTargetBand } from '../lib/useTargetBand'
import { useCoach } from '../context/CoachContext'
import { CoachChat } from '../components/ai/CoachChat'
import { BandDial } from '../components/BandDial'
import BandRule from '../components/BandRule'
import TypeAccuracyChart from '../components/charts/TypeAccuracyChart'
import { SkeletonPanel } from '../components/Skeleton'
import {
  completedAttempts,
  accuracyByType,
  targetProgress,
  readiness,
  weakestFocus,
} from '../lib/analytics/progress'
import { useLanguage } from '../i18n/LanguageContext'
import { msg } from '../i18n/translate'
import './Study.css'

const TARGET_CHOICES = [5.5, 6, 6.5, 7, 7.5, 8, 8.5]
const SKILL_LABEL = { reading: msg('Reading'), listening: msg('Listening') }

function relDate(iso, { t, formatDate }) {
  const d = Math.floor((Date.now() - new Date(iso)) / 86400000)
  if (d < 1) return t('Today')
  if (d === 1) return t('Yesterday')
  if (d < 7) return t('{n} days ago', { n: d })
  return formatDate(iso, { day: 'numeric', month: 'short' })
}

function bandClass(b) {
  if (b >= 7) return 'band-hi'
  if (b >= 5) return 'band-mid'
  return 'band-lo'
}

/** The coach: an AI conversation first, then the results it is based on. */
export default function Study() {
  const words = useLanguage()
  const { t } = words
  const { user } = useAuth()
  const { attempts, loading } = useAttempts(user)
  const [target, saveTarget] = useTargetBand(user)

  const done = completedAttempts(attempts)
  const progress = targetProgress(attempts, target)
  const status = readiness(attempts, target)
  const weakest = accuracyByType(attempts)
  const focus = weakestFocus(attempts)
  const { messages, ask, reset } = useCoach()
  const hasResults = !loading && done.length > 0

  function teachFocus() {
    ask(t('Teach me how to answer "{type}" questions in IELTS {skill}. Then give me one to try.', { type: focus.type, skill: SKILL_LABEL[focus.skill] }), { material: null })
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="study">
      <header className="study-head">
        <h1 className="study-title">{t('Your coach')}</h1>
        <p className="study-verdict">{t('It teaches you, quizzes you and checks your work in Listening, Reading and Writing.')}</p>
      </header>

      <div className={`study-coach${hasResults ? ' study-coach--sided' : ''}`}>
        <section className="study-chat" aria-label="AI coach">
          <div className="study-chat-head">
            <h2>{t('AI coach')}</h2>
            {messages.length > 0 && <button className="coach-new" onClick={reset}>{t('New chat')}</button>}
          </div>
          <CoachChat />
        </section>

        {hasResults && (
          <aside className="study-side" aria-label={t('Where you stand')}>
            <div className="study-dial-card">
              <BandDial
                className="dial--field study-dial"
                value={progress.current ?? 0}
                target={target}
                label={`${t('Band')} ${progress.current}${target ? `, ${t('Target')} ${target}` : ''}`}
              >
                <span className="study-dial-num">{progress.current}</span>
              </BandDial>
              <p>{verdict(status, target, t)}</p>
            </div>
            {focus && <FocusCard focus={focus} onTeach={teachFocus} />}
          </aside>
        )}
      </div>

      {loading ? (
        <SkeletonPanel lines={4} />
      ) : done.length === 0 ? (
        <EmptyState target={target} saveTarget={saveTarget} />
      ) : (
        <>
          {/* ── Readiness gauge ─────────────────────────────────────────── */}
          <section className="study-gauge" aria-label={t('Your readiness')}>
            <BandRule current={progress.current} predicted={status.predicted} target={target} />

            <div className="study-legend">
              <span className="study-leg"><span className="study-leg-dot study-leg-dot--now" /> {t('Now')}
                {progress.current != null && <b className="num"> {progress.current}</b>}</span>
              {status.predicted != null && status.predicted > (progress.current ?? 0) && (
                <span className="study-leg"><span className="study-leg-dot study-leg-dot--pred" /> {t('Trend')}
                  <b className="num"> {status.predicted}</b></span>
              )}
              {target != null && (
                <span className="study-leg"><span className="study-leg-dash" /> {t('Target')}
                  <b className="num"> {target}</b></span>
              )}
              <button className="study-target-edit" onClick={() => saveTarget(null)}>
                {target == null ? '' : t('Reset target')}
              </button>
            </div>

            {target == null && (
              <div className="study-target-picker" role="group" aria-label={t('Set a target band')}>
                <span className="study-picker-label">{t('Set your target:')}</span>
                {TARGET_CHOICES.map(b => (
                  <button key={b} className="study-target-opt num" onClick={() => saveTarget(b)}>{b}</button>
                ))}
              </div>
            )}
          </section>

          {/* ── Accuracy ────────────────────────────────────────────────── */}
          <section>
            <article className="study-panel">
              <p className="study-panel-kicker num">{t('Accuracy by task type')}</p>
              {weakest.length > 0
                ? <TypeAccuracyChart rows={weakest} limit={8} />
                : <p className="study-focus-note">{t('No task-type data yet.')}</p>}
            </article>
          </section>

          {/* ── Revisit past results ────────────────────────────────────── */}
          {done.length > 0 && (
            <section aria-label={t('Past results')}>
              <h2 className="study-section-h">{t('Revisit a result')}</h2>
              <ul className="study-results">
                {done.slice(0, 8).map(a => (
                  <li key={a.id}>
                    <Link className="study-result" to={`/${a.skill}/results/${a.id}`}>
                      <span className={`study-skill study-skill--${a.skill}`}>{a.skill}</span>
                      <span className={`study-band num ${bandClass(a.band)}`}>{a.band}</span>
                      <span className="study-raw num">{a.raw_score}/40</span>
                      <span className="study-date">{relDate(a.submitted_at, words)}</span>
                      <span className="study-arrow" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}

function FocusCard({ focus, onTeach }) {
  const { t } = useLanguage()
  return (
    <article className="study-panel study-focus">
      <h2 className="study-focus-h">
        {t(focus.type)}
        <span className="study-focus-acc num">{Math.round(focus.accuracy * 100)}%</span>
      </h2>
      <p className="study-focus-note">
        {t('Your weakest task type in {skill}: {correct} right out of {total}.', { skill: t(SKILL_LABEL[focus.skill]), correct: focus.correct, total: focus.total })}
      </p>
      <button className="btn btn-primary" onClick={onTeach}>{t('Teach me this')}</button>
      <Link to={`/${focus.skill}`} className="study-focus-link">{t('Practise {skill}', { skill: t(SKILL_LABEL[focus.skill]) })}</Link>
    </article>
  )
}

function verdict(status, target, t) {
  const { state, predicted, gap } = status
  switch (state) {
    case 'reached':
      return t('You’ve hit band {target}. Keep sitting tests to hold it steady.', { target })
    case 'on-track':
      return t('At your current rate your next test should reach band {predicted}, meeting your {target} target.', { predicted, target })
    case 'close':
      return t('Just {gap} to go. A focused push on your weak task types should close it.', { gap })
    case 'behind':
      return t('{gap} to go to band {target}. Work on your weakest task types first: they move your band fastest.', { gap, target })
    case 'no-target':
      return t('Set a target below to see whether you are on track.')
    default:
      return t('Sit a Reading or Listening test and this page will track how close you are to your target.')
  }
}

function EmptyState({ target, saveTarget }) {
  const { t } = useLanguage()
  return (
    <div className="study-empty">
      <p className="study-empty-head">{t('No tests yet')}</p>
      <p className="study-empty-body">
        {t('Sit your first Reading or Listening test. The coach then knows your band and which task types to work on with you.')}
      </p>
      {target == null && (
        <div className="study-target-picker" role="group" aria-label={t('Set a target band')}>
          <span className="study-picker-label">{t('First, set your target:')}</span>
          {TARGET_CHOICES.map(b => (
            <button key={b} className="study-target-opt num" onClick={() => saveTarget(b)}>{b}</button>
          ))}
        </div>
      )}
      <Link to="/reading" className="btn btn-primary">{t('Start a Reading test')}</Link>
    </div>
  )
}

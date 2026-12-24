import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useTargetBand } from '../lib/useTargetBand'
import { useAttempts } from '../lib/useAttempts'
import { useExamPrefs } from '../lib/useExamPrefs'
import { resultsToCsv, downloadCsv } from '../lib/exportResults'
import { uploadAvatar, removeAvatar } from '../lib/avatarUpload'
import { completedAttempts } from '../lib/analytics/progress'
import { Avatar, AVATAR_COLORS, DEFAULT_AVATAR_COLOR } from '../components/Avatar'
import { PasswordChecklist } from '../components/PasswordChecklist'
import { PasswordInput } from '../components/PasswordInput'
import { evaluatePassword, firstPasswordProblem } from '../lib/passwordPolicy'
import { backgroundsForTheme } from '../lib/backgrounds'
import { supabase } from '../lib/supabase'
import { deleteAllPhotos } from '../lib/ai/chatStore'
import { useLanguage } from '../i18n/LanguageContext'
import { LANGUAGES, msg } from '../i18n/translate'
import './Settings.css'

const TARGET_CHOICES = [5.5, 6, 6.5, 7, 7.5, 8, 8.5]
const MOTION_KEY = 'cdi-reduce-motion'

const SECTIONS = [
  { id: 'general', label: msg('General'), icon: IconGeneral },
  { id: 'account', label: msg('Account'), icon: IconAccount },
  { id: 'privacy', label: msg('Privacy'), icon: IconPrivacy },
]

function readReduceMotion() {
  try { return localStorage.getItem(MOTION_KEY) === '1' } catch { return false }
}

export default function Settings() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const [section, setSection] = useState('general')

  const name =
    user?.user_metadata?.display_name || user?.user_metadata?.full_name || ''
  const color = user?.user_metadata?.avatar_color || DEFAULT_AVATAR_COLOR
  const avatarUrl = user?.user_metadata?.avatar_url || null

  return (
    <div className="settings">
      <header className="settings-head">
        <p className="settings-kicker num">{t('Account')}</p>
        <h1 className="settings-title">{t('Settings')}</h1>
      </header>

      <div className="settings-shell">
        {/* Section rail */}
        <nav className="settings-rail" aria-label={t('Settings sections')}>
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`settings-rail-item${section === id ? ' is-active' : ''}`}
              onClick={() => setSection(id)}
              aria-current={section === id ? 'page' : undefined}
            >
              <Icon />
              {t(label)}
            </button>
          ))}
        </nav>

        {/* Section content */}
        <div className="settings-panel">
          {section === 'general' && <GeneralSection user={user} name={name} color={color} avatarUrl={avatarUrl} />}
          {section === 'account' && <AccountSection user={user} name={name} color={color} avatarUrl={avatarUrl} />}
          {section === 'privacy' && <PrivacySection user={user} />}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════════
   GENERAL
   ═══════════════════════════════════════════════════════════════════════════ */

function GeneralSection({ user, name, color, avatarUrl }) {
  const { t, language, setLanguage } = useLanguage()
  const { theme, mode, setMode, background, setBackground } = useTheme()
  const bgOptions = backgroundsForTheme(theme)
  const [target, saveTarget] = useTargetBand(user)
  const prefs = useExamPrefs()

  const [nameVal, setNameVal] = useState(name)
  const [nameState, setNameState] = useState('idle')
  useEffect(() => { setNameVal(name) }, [name])

  // Avatar photo
  const fileRef = useRef(null)
  const [photo, setPhoto] = useState(avatarUrl)
  const [photoState, setPhotoState] = useState('idle') // idle | uploading
  const [photoError, setPhotoError] = useState('')
  useEffect(() => { setPhoto(avatarUrl) }, [avatarUrl])

  async function onPickFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-picking the same file
    if (!file) return
    if (!file.type.startsWith('image/')) { setPhotoError(t('Choose an image file.')); return }
    setPhotoError(''); setPhotoState('uploading')
    try {
      const url = await uploadAvatar(user, file)
      setPhoto(url)
    } catch (err) {
      setPhotoError(err.message)
    } finally {
      setPhotoState('idle')
    }
  }

  async function onRemovePhoto() {
    setPhotoState('uploading')
    try { await removeAvatar(user); setPhoto(null) }
    catch (err) { setPhotoError(err.message) }
    finally { setPhotoState('idle') }
  }

  async function saveName() {
    const t = nameVal.trim()
    if (!t || t === name) return
    setNameState('saving')
    const { error } = await supabase.auth.updateUser({ data: { display_name: t } })
    setNameState(error ? 'idle' : 'saved')
    if (!error) setTimeout(() => setNameState('idle'), 2000)
  }

  async function saveColor(c) {
    await supabase.auth.updateUser({ data: { avatar_color: c } })
  }

  const [reduceMotion, setReduceMotion] = useState(readReduceMotion)
  function toggleMotion() {
    const next = !reduceMotion
    setReduceMotion(next)
    try { localStorage.setItem(MOTION_KEY, next ? '1' : '0') } catch { /* private */ }
    document.documentElement.setAttribute('data-reduce-motion', next ? 'on' : 'off')
  }

  return (
    <>
      <SectionTitle>{t('General')}</SectionTitle>

      <div className="setting-row setting-row--stack">
        <div className="setting-label">
          <h3>{t('Photo')}</h3>
          <p>{t('Upload a photo, or use your initials in a colour.')}</p>
        </div>
        <div className="setting-control setting-avatar">
          <Avatar name={nameVal || user?.email} color={color} imageUrl={photo} size={64} />
          <div className="setting-avatar-controls">
            <input
              ref={fileRef} type="file" accept="image/*"
              onChange={onPickFile} hidden aria-hidden="true"
            />
            <div className="setting-actions">
              <button className="btn btn-outline" onClick={() => fileRef.current?.click()} disabled={photoState === 'uploading'}>
                {photoState === 'uploading' ? t('Uploading…') : photo ? t('Change photo') : t('Upload photo')}
              </button>
              {photo && (
                <button className="btn btn-ghost" onClick={onRemovePhoto} disabled={photoState === 'uploading'}>{t('Remove')}</button>
              )}
            </div>
            {photoError && <p className="setting-inline-msg setting-inline-msg--err">{t(photoError)}</p>}
            {!photo && (
              <div className="setting-swatches" role="group" aria-label={t('Avatar colour')}>
                {AVATAR_COLORS.map(c => (
                  <button
                    key={c}
                    className={`setting-swatch${color === c ? ' is-active' : ''}`}
                    style={{ background: c }}
                    onClick={() => saveColor(c)}
                    aria-label={`${t('Avatar colour')} ${c}`}
                    aria-pressed={color === c}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Row label={t('Display name')} help={t('What we call you across the app.')}>
        <div className="setting-name">
          <input
            type="text" value={nameVal} maxLength={40}
            onChange={e => setNameVal(e.target.value)}
            onBlur={saveName}
            onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
            placeholder={t('Your name')} aria-label={t('Display name')}
          />
          <span className={`setting-saved${nameState === 'saved' ? ' is-shown' : ''}`} aria-live="polite">{t('Saved')}</span>
        </div>
      </Row>

      <Row label={t('Target band')} help={t("The band you’re aiming for. Drives your coach and progress.")}>
        <div className="setting-targets" role="group" aria-label={t('Target band')}>
          {TARGET_CHOICES.map(b => (
            <button key={b}
              className={`setting-target num${target === b ? ' is-active' : ''}`}
              onClick={() => saveTarget(target === b ? null : b)}
              aria-pressed={target === b}
            >{b}</button>
          ))}
        </div>
      </Row>

      <Row label={t('Language')} help={t('The app and AI feedback use this language. Tests stay in English, like the real exam.')}>
        <div className="setting-seg" role="group" aria-label={t('Language')}>
          {LANGUAGES.map(({ code, label }) => (
            <button key={code} lang={code}
              className={`setting-seg-opt${language === code ? ' is-active' : ''}`}
              onClick={() => setLanguage(code)} aria-pressed={language === code}
            >{label}</button>
          ))}
        </div>
      </Row>

      <Row label={t('Appearance')} help={t('Match your device, or pick a look.')}>
        <div className="setting-seg" role="group" aria-label={t('Appearance')}>
          {[['system', t('Device')], ['light', t('☀ Light')], ['dark', t('☾ Dark')]].map(([m, lbl]) => (
            <button key={m}
              className={`setting-seg-opt${mode === m ? ' is-active' : ''}`}
              onClick={() => setMode(m)} aria-pressed={mode === m}
            >{lbl}</button>
          ))}
        </div>
      </Row>

      <div className="setting-row setting-row--full">
        <div className="setting-label">
          <h3>{t('Background')}</h3>
          <p>{t('Pick a backdrop for the app. Light and dark each remember their own, and it never shows during a test.')}</p>
        </div>
        <div className="setting-bg-picker">
          {bgOptions.map(o => (
            <button
              key={o.id}
              className={'setting-bg-tile' + (background === o.id ? ' is-active' : '')}
              onClick={() => setBackground(o.id)}
              aria-pressed={background === o.id}
              title={t(o.name)}
            >
              <span className="setting-bg-preview" data-bg={o.id} aria-hidden="true" />
              <span className="setting-bg-name">{t(o.name)}</span>
            </button>
          ))}
        </div>
      </div>

      <Row label={t('Reading text size')} help={t('Default size for passages and questions. Adjustable during a test too.')}>
        <div className="setting-textsize">
          <button className="setting-step" onClick={prefs.smallerText} disabled={!prefs.canShrink} aria-label={t('Smaller text')}>A&minus;</button>
          <span className="setting-textsize-preview" style={{ fontSize: `${0.8 + prefs.scale * 0.35}rem` }}>A</span>
          <button className="setting-step" onClick={prefs.biggerText} disabled={!prefs.canGrow} aria-label={t('Larger text')}>A+</button>
        </div>
      </Row>

      <Row label={t('Reduce motion')} help={t('Turn off page and chart animations, regardless of your system setting.')}>
        <button className={`setting-switch${reduceMotion ? ' is-on' : ''}`}
          role="switch" aria-checked={reduceMotion} onClick={toggleMotion}>
          <span className="setting-switch-knob" />
        </button>
      </Row>
    </>
  )
}

/* ═══════════════════════════════════════════════════════════════════════════
   ACCOUNT
   ═══════════════════════════════════════════════════════════════════════════ */

function AccountSection({ user, name, color, avatarUrl }) {
  const { t, formatDate } = useLanguage()
  const { signOut } = useAuth()
  const { attempts } = useAttempts(user)
  const navigate = useNavigate()
  const done = completedAttempts(attempts)

  const joined = user?.created_at
    ? formatDate(user.created_at, { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  async function signOutHere() {
    await signOut()
    navigate('/', { replace: true })
  }

  async function signOutEverywhere() {
    await supabase.auth.signOut({ scope: 'global' })
    navigate('/', { replace: true })
  }

  return (
    <>
      <SectionTitle>{t('Account')}</SectionTitle>

      <div className="setting-idcard">
        <Avatar name={name || user?.email} color={color} imageUrl={avatarUrl} size={48} />
        <div className="setting-idcard-text">
          <span className="setting-idcard-name">{name || t('Your account')}</span>
          <span className="setting-idcard-email num">{user?.email}</span>
          {joined && <span className="setting-idcard-joined">{t('Member since {date}', { date: joined })}</span>}
        </div>
      </div>

      <Row label={t('Export results')} help={t('Download every completed test as a CSV — dates, bands and scores.')}>
        <button className="btn btn-outline" disabled={done.length === 0}
          onClick={() => downloadCsv(resultsToCsv(attempts), 'cdi-results.csv')}>
          {t('Download CSV')}{done.length > 0 ? ` (${done.length})` : ''}
        </button>
      </Row>

      <Row label={t('Sessions')} help={t('Sign out here, or end every session on all your devices.')}>
        <div className="setting-actions">
          <button className="btn btn-outline" onClick={signOutHere}>{t('Sign out')}</button>
          <button className="btn btn-ghost" onClick={signOutEverywhere}>{t('All devices')}</button>
        </div>
      </Row>

      <DeleteAccountRow user={user} count={done.length} />
    </>
  )
}

function DeleteAccountRow({ user, count }) {
  const { t, tNodes } = useLanguage()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [state, setState] = useState('idle') // idle | deleting
  const navigate = useNavigate()
  const ready = text.trim().toUpperCase() === 'DELETE'

  async function del() {
    if (!user || !ready) return
    setState('deleting')
    // Remove the candidate's data first…
    await deleteAllPhotos().catch(err => console.warn('[settings] coach photos not removed:', err))
    await supabase.from('attempts').delete().eq('user_id', user.id)
    // …then the auth record itself, if the optional RPC has been installed
    // (supabase/phase11-delete-account.sql). Ignored if it isn't.
    try { await supabase.rpc('delete_own_account') } catch { /* no RPC */ }
    await supabase.auth.signOut({ scope: 'global' })
    navigate('/', { replace: true })
  }

  return (
    <div className="setting-row setting-row--stack setting-danger">
      <div className="setting-label">
        <h3>{t('Delete account')}</h3>
        <p>{t('Permanently removes your account and every result ({count}). This cannot be undone.', { count })}</p>
      </div>
      <div className="setting-control">
        {!open ? (
          <button className="btn setting-danger-btn" onClick={() => setOpen(true)}>{t('Delete account')}</button>
        ) : (
          <div className="setting-delete">
            <label className="setting-delete-label">
              {tNodes('Type {word} to confirm', { word: <b key="word">DELETE</b> })}
              <input type="text" value={text} onChange={e => setText(e.target.value)}
                placeholder="DELETE" aria-label={t('Type {word} to confirm', { word: 'DELETE' })} autoComplete="off" />
            </label>
            <div className="setting-actions">
              <button className="btn setting-danger-btn" onClick={del} disabled={!ready || state === 'deleting'}>
                {state === 'deleting' ? t('Deleting…') : t('Delete account')}
              </button>
              <button className="btn btn-ghost" onClick={() => { setOpen(false); setText('') }}>{t('Cancel')}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════════════════
   PRIVACY
   ═══════════════════════════════════════════════════════════════════════════ */

function PrivacySection({ user }) {
  const { t } = useLanguage()
  return (
    <>
      <SectionTitle>{t('Privacy')}</SectionTitle>

      <Row label={t('Email')} help={t('You sign in with this address.')} helpClass="num">
        <span className="setting-static num">{user?.email}</span>
      </Row>

      <PasswordRow user={user} />
      <ClearProgressRow user={user} />
    </>
  )
}

function PasswordRow({ user }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')

  const identity = { email: user?.email, name: user?.user_metadata?.display_name }
  const pwEval = evaluatePassword(pw, identity)
  const mismatch = confirm.length > 0 && pw !== confirm
  const canSave = pwEval.valid && pw === confirm && state !== 'saving'

  async function save() {
    setError('')
    const problem = firstPasswordProblem(pw, identity)
    if (problem) { setError(problem); return }
    setState('saving')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) { setError(error.message); setState('idle'); return }
    setState('saved'); setPw(''); setConfirm('')
    setTimeout(() => { setOpen(false); setState('idle') }, 1500)
  }

  return (
    <div className="setting-row setting-row--stack">
      <div className="setting-label">
        <h3>{t('Password')}</h3>
        <p>{t('Change the password you sign in with.')}</p>
      </div>
      <div className="setting-control">
        {!open ? (
          <button className="btn btn-outline" onClick={() => setOpen(true)}>{t('Change password')}</button>
        ) : (
          <div className="setting-password">
            <PasswordInput value={pw} onChange={e => setPw(e.target.value)}
              placeholder={t('New password')} autoComplete="new-password" aria-label={t('New password')} />
            <PasswordInput value={confirm} onChange={e => setConfirm(e.target.value)}
              placeholder={t('Confirm new password')} autoComplete="new-password" aria-label={t('Confirm new password')} />
            {pw.length > 0 && <PasswordChecklist checks={pwEval.checks} />}
            {mismatch && <p className="setting-inline-msg">{t('Passwords don’t match.')}</p>}
            {error && <p className="setting-inline-msg setting-inline-msg--err">{t(error)}</p>}
            <div className="setting-actions">
              <button className="btn btn-primary" onClick={save} disabled={!canSave}>
                {state === 'saving' ? t('Saving…') : state === 'saved' ? t('Saved ✓') : t('Save password')}
              </button>
              <button className="btn btn-ghost" onClick={() => { setOpen(false); setError(''); setPw(''); setConfirm('') }}>{t('Cancel')}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function ClearProgressRow({ user }) {
  const { t } = useLanguage()
  const { attempts } = useAttempts(user)
  const count = completedAttempts(attempts).length
  const [confirming, setConfirming] = useState(false)
  const [state, setState] = useState('idle')

  async function clear() {
    if (!user) return
    setState('clearing')
    const { error } = await supabase.from('attempts').delete().eq('user_id', user.id)
    setState(error ? 'idle' : 'done')
    setConfirming(false)
  }

  return (
    <div className="setting-row setting-row--stack setting-danger">
      <div className="setting-label">
        <h3>{t('Clear progress')}</h3>
        <p>{state === 'done'
          ? t('Your results have been cleared.')
          : t('Delete every result but keep your account. This cannot be undone.')}</p>
      </div>
      <div className="setting-control">
        {state === 'done' ? (
          <span className="setting-cleared">{t('Cleared')}</span>
        ) : !confirming ? (
          <button className="btn setting-danger-btn" disabled={count === 0} onClick={() => setConfirming(true)}>
            {t('Clear progress')}
          </button>
        ) : (
          <div className="setting-actions">
            <span className="setting-confirm-q">{t('Delete every result ({count})?', { count })}</span>
            <button className="btn setting-danger-btn" onClick={clear} disabled={state === 'clearing'}>
              {state === 'clearing' ? t('Clearing…') : t('Yes, delete')}
            </button>
            <button className="btn btn-ghost" onClick={() => setConfirming(false)}>{t('Cancel')}</button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ── Building blocks ──────────────────────────────────────────────────────── */

function SectionTitle({ children }) {
  return <h2 className="settings-section-title">{children}</h2>
}

function Row({ label, help, helpClass = '', children }) {
  return (
    <div className="setting-row">
      <div className="setting-label">
        <h3>{label}</h3>
        {help && <p className={helpClass}>{help}</p>}
      </div>
      <div className="setting-control">{children}</div>
    </div>
  )
}

/* ── Icons (inline, currentColor) ─────────────────────────────────────────── */

function IconGeneral() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
function IconAccount() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 20a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
function IconPrivacy() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

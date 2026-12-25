import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { GoogleButton } from './GoogleButton'
import { PasswordInput } from './PasswordInput'
import { PasswordChecklist } from './PasswordChecklist'
import { evaluatePassword, firstPasswordProblem } from '../lib/passwordPolicy'
import { useLanguage } from '../i18n/LanguageContext'
import './AuthForm.css'

/** Sign in, sign up or reset a password. `mode` is 'signup', 'reset' or null (sign in). */
export function AuthForm({ mode, onMode, heading: Heading = 'h1' }) {
  const { t } = useLanguage()
  const isSignUp = mode === 'signup'
  const isReset = mode === 'reset'

  const [email,       setEmail]       = useState('')
  const [password,    setPassword]    = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error,       setError]       = useState('')
  const [message,     setMessage]     = useState('')
  const [submitting,  setSubmitting]  = useState(false)
  const [googleBusy,  setGoogleBusy]  = useState(false)

  const { signIn, signUp, signInWithGoogle, sendPasswordReset, user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) navigate('/dashboard', { replace: true })
  }, [user, navigate])

  // Clear any transient error/message when the user switches tabs.
  useEffect(() => { setError(''); setMessage('') }, [mode])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (isReset) {
      setSubmitting(true)
      try {
        const { error } = await sendPasswordReset(email)
        if (error) setError(error.message)
        else setMessage(t('Check your email for a link to reset your password.'))
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (isSignUp) {
      // Enforce the strength policy before we ever hit the network.
      const problem = firstPasswordProblem(password, { email, name: displayName })
      if (problem) { setError(problem); return }
    }

    setSubmitting(true)
    try {
      if (isSignUp) {
        const { error } = await signUp(email, password, displayName)
        if (error) setError(error.message)
        else setMessage(t('Account created! Check your email for a confirmation link, then sign in.'))
      } else {
        const { error } = await signIn(email, password)
        if (error) setError(error.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setError(''); setGoogleBusy(true)
    const { error } = await signInWithGoogle()
    // On success the browser redirects away, so we only land here on failure.
    if (error) { setError(error.message); setGoogleBusy(false) }
  }

  const title = isReset ? t('Reset your password') : isSignUp ? t('Create your account') : t('Sign in')
  const sub = isReset
    ? t('We’ll email you a secure link to set a new one.')
    : isSignUp
      ? t('Free, and no card. Your first band score in about an hour.')
      : t('Pick up where you left off.')

  const pwEval = isSignUp ? evaluatePassword(password, { email, name: displayName }) : null

  return (
    <div className="login-form-wrap">
      <Heading className="login-title">{title}</Heading>
      <p className="login-sub">{sub}</p>

      {/* Mode tabs — hidden in reset mode, which is a focused side-flow */}
      {!isReset && (
        <div className="login-tabs" role="tablist">
          <button
            type="button"
            onClick={() => onMode(null)}
            role="tab"
            aria-selected={!isSignUp}
            className={'login-tab' + (!isSignUp ? ' active' : '')}
          >
            {t('Sign in')}
          </button>
          <button
            type="button"
            onClick={() => onMode('signup')}
            role="tab"
            aria-selected={isSignUp}
            className={'login-tab' + (isSignUp ? ' active' : '')}
          >
            {t('Create account')}
          </button>
        </div>
      )}

      {error   && <p className="login-error"   role="alert">{t(error)}</p>}
      {message && <p className="login-success" role="status">{message}</p>}

      {/* Google — offered for both sign in and sign up, not password reset */}
      {!isReset && (
        <>
          <GoogleButton
            onClick={handleGoogle}
            disabled={googleBusy || submitting}
            label={isSignUp ? t('Sign up with Google') : t('Continue with Google')}
          />
          <div className="login-divider"><span>{t('or')}</span></div>
        </>
      )}

      <form className="login-form" onSubmit={handleSubmit} noValidate>
        {isSignUp && (
          <div className="field">
            <label htmlFor="displayName">{t('Nickname')}</label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder={t('What should we call you?')}
              autoComplete="nickname"
            />
          </div>
        )}

        <div className="field">
          <label htmlFor="email">{t('Email address')}</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoComplete="email"
          />
        </div>

        {!isReset && (
          <div className="field">
            <div className="field-label-row">
              <label htmlFor="password">{t('Password')}</label>
              {!isSignUp && (
                <button type="button" onClick={() => onMode('reset')} className="login-forgot">{t('Forgot password?')}</button>
              )}
            </div>
            <PasswordInput
              id="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={isSignUp ? t('Create a strong password') : t('Your password')}
              required
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
            />
            {isSignUp && password.length > 0 && (
              <PasswordChecklist checks={pwEval.checks} />
            )}
          </div>
        )}

        <button
          type="submit"
          className="login-submit"
          disabled={submitting || (isSignUp && !pwEval.valid)}
        >
          {submitting
            ? t('Please wait…')
            : isReset ? t('Send reset link')
            : isSignUp ? t('Create account')
            : t('Sign in')}
        </button>
      </form>

      <p className="login-hint">
        {isReset
          ? <button type="button" onClick={() => onMode(null)}>{t('Back to sign in')}</button>
          : isSignUp
            ? <button type="button" onClick={() => onMode(null)}>{t('Already have an account? Sign in')}</button>
            : <button type="button" onClick={() => onMode('signup')}>{t('No account yet? Create one free')}</button>
        }
      </p>
    </div>
  )
}

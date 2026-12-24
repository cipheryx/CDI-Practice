import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext'
import { askTutor } from '../lib/ai/aiClient'
import { learnerProfile } from '../lib/ai/coachContext'
import { fetchAttempts } from '../lib/useAttempts'
import { readLocalTarget } from '../lib/useTargetBand'

const CoachContext = createContext(null)

const PROFILE_FRESH_MS = 5 * 60 * 1000
const EMPTY_CHAT = { messages: [], material: null }

const storageKey = userId => `cdi-coach-chat:${userId}`

function loadChat(userId) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(userId)))
    return Array.isArray(saved?.messages) ? saved : EMPTY_CHAT
  } catch {
    return EMPTY_CHAT
  }
}

function saveChat(userId, chat) {
  try {
    sessionStorage.setItem(storageKey(userId), JSON.stringify(chat))
  } catch {
    /* private mode or full storage: the chat still works, it just won't survive a reload */
  }
}

function pageHint(pathname) {
  const section = ['reading', 'listening', 'writing'].find(s => pathname.startsWith(`/${s}`))
  return section ? `The learner has the ${section} section open.` : ''
}

/**
 * One conversation with the AI coach, shared by the Coach page and the panel
 * that opens over every other page. Kept for the browser session, per user.
 */
export function CoachProvider({ user, children }) {
  const userId = user?.id
  const { pathname } = useLocation()
  const { language } = useLanguage()
  const [chat, setChat] = useState(() => loadChat(userId))
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const profileRef = useRef({ attempts: null, at: 0 })
  // Bumped when a chat is cleared, so a late reply to the old one is dropped
  const runRef = useRef(0)

  useEffect(() => { if (userId) saveChat(userId, chat) }, [userId, chat])

  const loadProfile = useCallback(async () => {
    const cached = profileRef.current
    const isFresh = cached.attempts && Date.now() - cached.at < PROFILE_FRESH_MS
    const attempts = isFresh ? cached.attempts : await fetchAttempts(userId)
    if (!isFresh) profileRef.current = { attempts, at: Date.now() }
    return learnerProfile({ attempts, target: readLocalTarget() })
  }, [userId])

  const requestReply = useCallback(async (next) => {
    const run = ++runRef.current
    setChat(next)
    setError('')
    setIsBusy(true)
    try {
      const profile = await loadProfile().catch(err => {
        console.warn('[coach] answering without past results:', err)
        return ''
      })
      const context = [profile, pageHint(pathname), next.material].filter(Boolean).join('\n\n')
      const reply = await askTutor({ messages: next.messages, context, language })
      if (run !== runRef.current) return
      setChat({ ...next, messages: [...next.messages, reply] })
    } catch (err) {
      if (run === runRef.current) setError(err.message)
    } finally {
      if (run === runRef.current) setIsBusy(false)
    }
  }, [loadProfile, pathname, language])

  /** Asking again mid-reply drops the reply that was on its way.
   *  `material` replaces what the coach is looking at; leave it out to stay on the same thing. */
  const ask = useCallback((text, { material } = {}) => {
    const content = text.trim()
    if (!content) return
    requestReply({
      messages: [...chat.messages, { role: 'user', content }],
      material: material === undefined ? chat.material : material,
    })
  }, [chat, requestReply])

  const askInPanel = useCallback((text, options) => {
    setIsPanelOpen(true)
    ask(text, options)
  }, [ask])

  const retry = useCallback(() => { if (!isBusy) requestReply(chat) }, [chat, isBusy, requestReply])

  const reset = useCallback(() => {
    runRef.current += 1
    setChat(EMPTY_CHAT)
    setError('')
    setIsBusy(false)
  }, [])

  const value = useMemo(
    () => ({ messages: chat.messages, isBusy, error, setError, ask, askInPanel, retry, reset, isPanelOpen, setIsPanelOpen }),
    [chat.messages, isBusy, error, ask, askInPanel, retry, reset, isPanelOpen],
  )
  return <CoachContext.Provider value={value}>{children}</CoachContext.Provider>
}

export function useCoach() {
  const coach = useContext(CoachContext)
  if (!coach) throw new Error('useCoach must be used inside CoachProvider')
  return coach
}

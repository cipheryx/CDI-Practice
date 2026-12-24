import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useLanguage } from '../i18n/LanguageContext'
import { askTutor } from '../lib/ai/aiClient'
import { titleFrom } from '../lib/ai/chatList'
import { rememberPhoto, withPhotoData } from '../lib/ai/chatPhotos'
import { useSavedChats } from '../lib/ai/useSavedChats'
import { learnerProfile } from '../lib/ai/coachContext'
import { fetchAttempts } from '../lib/useAttempts'
import { readLocalTarget } from '../lib/useTargetBand'

const CoachContext = createContext(null)

const PROFILE_FRESH_MS = 5 * 60 * 1000
function pageHint(pathname) {
  const section = ['reading', 'listening', 'writing'].find(s => pathname.startsWith(`/${s}`))
  return section ? `The learner has the ${section} section open.` : ''
}

/**
 * The AI coach, shared by the Coach page and the panel that opens over every
 * other page. Holds the learner's saved chats and the one on screen.
 */
export function CoachProvider({ user, children }) {
  const userId = user?.id
  const { pathname } = useLocation()
  const { language, t } = useLanguage()
  const { chats, chat, activeId, isSaving, openChat, writeChat, changeChat, startChat, removeChat } = useSavedChats(userId)
  const [busyIds, setBusyIds] = useState([])
  const [errors, setErrors] = useState({}) // chat id -> text
  const [isPanelOpen, setIsPanelOpen] = useState(false)
  const profileRef = useRef({ attempts: null, at: 0 })
  // Newest question per chat, so a late reply to an older one is dropped
  const runsRef = useRef(new Map())

  const loadProfile = useCallback(async () => {
    const cached = profileRef.current
    const isFresh = cached.attempts && Date.now() - cached.at < PROFILE_FRESH_MS
    const attempts = isFresh ? cached.attempts : await fetchAttempts(userId)
    if (!isFresh) profileRef.current = { attempts, at: Date.now() }
    return learnerProfile({ attempts, target: readLocalTarget() })
  }, [userId])

  /** The reply lands in the chat it was asked in, even if another one is open by then. */
  const requestReply = useCallback(async (id, next) => {
    const run = Symbol(id)
    runsRef.current.set(id, run)
    const isCurrent = () => runsRef.current.get(id) === run
    setErrors(all => ({ ...all, [id]: '' }))
    setBusyIds(ids => [...ids.filter(x => x !== id), id])
    try {
      const profile = await loadProfile().catch(err => {
        console.warn('[coach] answering without past results:', err)
        return ''
      })
      const context = [profile, pageHint(pathname), next.material].filter(Boolean).join('\n\n')
      const reply = await askTutor({ messages: await withPhotoData(next.messages), context, language })
      if (isCurrent()) writeChat(id, { ...next, messages: [...next.messages, reply] })
    } catch (err) {
      if (isCurrent()) setErrors(all => ({ ...all, [id]: err.message }))
    } finally {
      if (isCurrent()) setBusyIds(ids => ids.filter(x => x !== id))
    }
  }, [loadProfile, pathname, language, writeChat])

  /** Asking again mid-reply drops the reply that was on its way.
   *  `material` replaces what the coach is looking at; leave it out to stay on the same thing.
   *  `photos` come from preparePhoto. */
  const ask = useCallback((text, { material, photos = [] } = {}) => {
    const content = text.trim()
    if (!chat || chat.isBroken || (!content && photos.length === 0)) return
    const uploads = photos.map(({ id, blob, dataUrl }) => {
      const path = `${userId}/${activeId}/${id}.jpg`
      rememberPhoto(path, dataUrl)
      return { path, blob }
    })
    const message = { role: 'user', content, ...(uploads.length > 0 && { photos: uploads.map(u => u.path) }) }
    const next = {
      messages: [...chat.messages, message],
      material: material === undefined ? chat.material : material,
      title: chats.find(c => c.id === activeId)?.title ?? titleFrom(content, t('Photo')),
    }
    writeChat(activeId, { ...next, uploads })
    requestReply(activeId, next)
  }, [chat, chats, activeId, userId, t, writeChat, requestReply])

  const askInPanel = useCallback((text, options) => {
    setIsPanelOpen(true)
    ask(text, options)
  }, [ask])

  const isBusy = busyIds.includes(activeId)
  const retry = useCallback(() => {
    if (!isBusy) requestReply(activeId, { ...chat, title: chats.find(c => c.id === activeId)?.title })
  }, [activeId, chat, chats, isBusy, requestReply])

  const deleteChat = useCallback((id) => {
    runsRef.current.delete(id)
    removeChat(id)
  }, [removeChat])

  const value = useMemo(() => ({
    messages: chat?.messages ?? [],
    isLoading: !chat,
    isBroken: Boolean(chat?.isBroken),
    isBusy,
    error: errors[activeId] ?? '',
    chats, activeId, isSaving,
    ask, askInPanel, retry, openChat, startChat, changeChat, deleteChat,
    isPanelOpen, setIsPanelOpen,
  }), [chat, isBusy, errors, chats, activeId, isSaving, ask, askInPanel, retry, openChat, startChat, changeChat, deleteChat, isPanelOpen])
  return <CoachContext.Provider value={value}>{children}</CoachContext.Provider>
}

export function useCoach() {
  const coach = useContext(CoachContext)
  if (!coach) throw new Error('useCoach must be used inside CoachProvider')
  return coach
}

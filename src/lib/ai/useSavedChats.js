import { useCallback, useEffect, useRef, useState } from 'react'
import { deleteChat, insertChat, listChats, loadChat, updateChat, uploadPhoto } from './chatStore'

const EMPTY_CHAT = { messages: [], material: null }
const activeKey = userId => `cdi-coach-active:${userId}`

function readActive(userId) {
  try { return sessionStorage.getItem(activeKey(userId)) } catch { return null }
}
function rememberActive(userId, id) {
  try { sessionStorage.setItem(activeKey(userId), id) } catch { /* private mode: a reload starts a new chat */ }
}

/**
 * The learner's chats: the saved list, the ones opened so far, and which one is
 * on screen. Changes show at once and are saved in the background, in order.
 * If saving fails the chat carries on and `isSaving` turns false.
 */
export function useSavedChats(userId) {
  const [firstId] = useState(() => crypto.randomUUID())
  const [chats, setChats] = useState([])
  const [opened, setOpened] = useState({ [firstId]: EMPTY_CHAT })
  const [activeId, setActiveId] = useState(firstId)
  const [isSaving, setIsSaving] = useState(true)
  const queueRef = useRef(Promise.resolve())
  const savedIdsRef = useRef(new Set())
  const deletedIdsRef = useRef(new Set())

  const enqueue = useCallback((job) => {
    queueRef.current = queueRef.current.then(job).then(
      () => setIsSaving(true),
      err => {
        console.warn('[coach] could not save the chat:', err)
        setIsSaving(false)
      },
    )
    return queueRef.current
  }, [])

  const openChat = useCallback(async (id) => {
    setActiveId(id)
    rememberActive(userId, id)
    if (opened[id]) return
    try {
      const chat = await loadChat(id)
      setOpened(all => (all[id] ? all : { ...all, [id]: chat }))
    } catch (err) {
      console.warn('[coach] could not open the chat:', err)
      setOpened(all => (all[id] ? all : { ...all, [id]: { ...EMPTY_CHAT, isBroken: true } }))
    }
  }, [opened, userId])

  // Runs once per sign-in: the provider is remounted for another user
  useEffect(() => {
    if (!userId) return undefined
    let isCurrent = true
    listChats().then(saved => {
      if (!isCurrent) return
      saved.forEach(c => savedIdsRef.current.add(c.id))
      setChats(mine => [...mine, ...saved.filter(c => !mine.some(m => m.id === c.id))])
      const last = readActive(userId)
      if (saved.some(c => c.id === last)) {
        loadChat(last).then(chat => {
          if (!isCurrent) return
          setOpened(all => ({ ...all, [last]: all[last] ?? chat }))
          // Not if they already started something new while this was loading
          setActiveId(id => (id === firstId && !savedIdsRef.current.has(firstId) ? last : id))
        }).catch(err => console.warn('[coach] could not reopen the last chat:', err))
      }
    }).catch(err => {
      console.warn('[coach] saved chats are unavailable:', err)
      if (isCurrent) setIsSaving(false)
    })
    return () => { isCurrent = false }
  }, [userId, firstId])

  /** Shows and saves the messages of a chat. `title` is only used the first time. */
  const writeChat = useCallback((id, { messages, material, title, uploads = [] }) => {
    if (deletedIdsRef.current.has(id)) return
    const updatedAt = new Date().toISOString()
    const fresh = { id, title, pinned: false, updatedAt }
    setOpened(all => ({ ...all, [id]: { messages, material } }))
    setChats(all => (all.some(c => c.id === id) ? all.map(c => (c.id === id ? { ...c, updatedAt } : c)) : [fresh, ...all]))
    rememberActive(userId, id)
    enqueue(async () => {
      if (deletedIdsRef.current.has(id)) return
      if (savedIdsRef.current.has(id)) await updateChat(id, { messages, material, updatedAt })
      else {
        await insertChat({ ...fresh, messages, material })
        savedIdsRef.current.add(id)
      }
      await Promise.all(uploads.map(({ path, blob }) => uploadPhoto(path, blob)))
    })
  }, [enqueue, userId])

  /** Renames or pins. */
  const changeChat = useCallback((id, changes) => {
    setChats(all => all.map(c => (c.id === id ? { ...c, ...changes } : c)))
    enqueue(() => updateChat(id, changes))
  }, [enqueue])

  const startChat = useCallback(() => {
    if (opened[activeId]?.messages.length === 0 && !opened[activeId].isBroken) return
    const id = crypto.randomUUID()
    setOpened(all => ({ ...all, [id]: EMPTY_CHAT }))
    setActiveId(id)
    rememberActive(userId, id)
  }, [opened, activeId, userId])

  const removeChat = useCallback((id) => {
    deletedIdsRef.current.add(id)
    setChats(all => all.filter(c => c.id !== id))
    if (id === activeId) startChat()
    enqueue(async () => { if (savedIdsRef.current.has(id)) await deleteChat(id) })
  }, [activeId, enqueue, startChat])

  return { chats, chat: opened[activeId] ?? null, activeId, isSaving, openChat, writeChat, changeChat, startChat, removeChat }
}

import { useState } from 'react'
import { useCoach } from '../../context/CoachContext'
import { useLanguage } from '../../i18n/LanguageContext'
import { NavIcon } from '../NavIcon'
import { ChatList } from './ChatList'
import { CoachChat } from './CoachChat'
import './CoachRoom.css'

/** The whole coach: header, saved chats and the open conversation. With enough
 *  room the chats stand beside the conversation; otherwise a button shows them. */
export function CoachRoom({ title, skills, autoFocus }) {
  const { t } = useLanguage()
  const { startChat } = useCoach()
  const [isListOpen, setIsListOpen] = useState(false)
  const closeList = () => setIsListOpen(false)

  return (
    <div className={`coach-room${isListOpen ? ' is-list-open' : ''}`}>
      <header className="coach-room-head">
        <button className="coach-list-toggle" onClick={() => setIsListOpen(open => !open)} aria-expanded={isListOpen}>
          <NavIcon name="chats" /> {t('Chats')}
        </button>
        <h2>{title}</h2>
        <button className="coach-new" onClick={() => { startChat(); closeList() }}><NavIcon name="plus" /> {t('New chat')}</button>
      </header>
      <div className="coach-room-body">
        <ChatList onOpened={closeList} />
        <CoachChat skills={skills} autoFocus={autoFocus} />
      </div>
    </div>
  )
}

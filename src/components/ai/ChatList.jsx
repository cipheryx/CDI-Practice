import { useState } from 'react'
import { useCoach } from '../../context/CoachContext'
import { MAX_TITLE_CHARS, cleanTitle, groupChats } from '../../lib/ai/chatList'
import { useLanguage } from '../../i18n/LanguageContext'
import { NavIcon } from '../NavIcon'
import './ChatList.css'

function RenameBox({ title, onSave, onCancel }) {
  const { t } = useLanguage()
  const [text, setText] = useState(title)

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.stopPropagation()
      onCancel()
    }
  }
  return (
    <form className="chat-rename" onSubmit={e => { e.preventDefault(); onSave(cleanTitle(text)) }}>
      <input
        autoFocus value={text} maxLength={MAX_TITLE_CHARS} aria-label={t('Chat name')}
        onFocus={e => e.target.select()} onChange={e => setText(e.target.value)} onKeyDown={onKeyDown}
      />
      <div className="chat-actions">
        <button type="submit" disabled={!cleanTitle(text)}>{t('Save')}</button>
        <button type="button" onClick={onCancel}>{t('Cancel')}</button>
      </div>
    </form>
  )
}

function ChatRow({ chat, onOpened }) {
  const { t } = useLanguage()
  const { activeId, openChat, changeChat, deleteChat } = useCoach()
  const [mode, setMode] = useState('closed') // closed | menu | rename | delete
  const close = () => setMode('closed')

  if (mode === 'rename') {
    return (
      <li className="chat-row is-open">
        <RenameBox title={chat.title} onCancel={close} onSave={title => { if (title && title !== chat.title) changeChat(chat.id, { title }); close() }} />
      </li>
    )
  }
  return (
    <li className={`chat-row${mode === 'closed' ? '' : ' is-open'}`}>
      <div className={`chat-line${chat.id === activeId ? ' is-active' : ''}`}>
        <button className="chat-open" aria-current={chat.id === activeId || undefined} title={chat.title} onClick={() => { openChat(chat.id); onOpened() }}>
          {chat.title}
        </button>
        <button className="chat-more" aria-label={t('Options for {title}', { title: chat.title })} aria-expanded={mode !== 'closed'} onClick={() => setMode(m => (m === 'closed' ? 'menu' : 'closed'))}>
          <NavIcon name="more" />
        </button>
      </div>
      {mode === 'menu' && (
        <div className="chat-actions">
          <button onClick={() => setMode('rename')}>{t('Rename')}</button>
          <button onClick={() => { changeChat(chat.id, { pinned: !chat.pinned }); close() }}>{chat.pinned ? t('Unpin') : t('Pin')}</button>
          <button className="is-danger" onClick={() => setMode('delete')}>{t('Delete')}</button>
        </div>
      )}
      {mode === 'delete' && (
        <div className="chat-confirm" role="alert">
          <p>{t('Delete this chat and its photos for good?')}</p>
          <div className="chat-actions">
            <button className="is-danger" onClick={() => deleteChat(chat.id)}>{t('Delete')}</button>
            <button onClick={close}>{t('Cancel')}</button>
          </div>
        </div>
      )}
    </li>
  )
}

/** Saved chats: pinned first, then newest. `onOpened` runs after one is chosen. */
export function ChatList({ onOpened }) {
  const { t } = useLanguage()
  const { chats, isSaving } = useCoach()
  const { pinned, recent } = groupChats(chats)
  const groups = [[t('Pinned'), pinned], [t('Recent'), recent]].filter(([, rows]) => rows.length > 0)

  return (
    <nav className="chat-list" aria-label={t('Your chats')}>
      {!isSaving && <p className="chat-warning" role="status">{t('Chats aren’t being saved right now. This one will be lost when you close the page.')}</p>}
      {chats.length === 0 && isSaving && <p className="chat-none">{t('Your chats will be kept here.')}</p>}
      {groups.map(([name, rows]) => (
        <section key={name}>
          <h3>{name}</h3>
          <ul>{rows.map(chat => <ChatRow key={chat.id} chat={chat} onOpened={onOpened} />)}</ul>
        </section>
      ))}
    </nav>
  )
}

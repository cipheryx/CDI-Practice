import { useEffect, useRef, useState } from 'react'
import { useCoach } from '../../context/CoachContext'
import { FOLLOW_UPS, replyLanguage } from '../../lib/ai/replyLanguage'
import { splitCoachMessage } from '../../lib/ai/coachMessage'
import { Logo } from '../Logo'
import { CoachInput } from './CoachInput'
import { CoachPhotos } from './CoachPhotos'
import { CoachStarters } from './CoachStarters'
import { ListenCard } from './ListenCard'
import { Markdown } from './Markdown'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'
import './CoachChat.css'

const WRITING_TEMPLATE = msg('Please check my writing.\n\nTask: \n\nMy answer: ')
const SLOW_AFTER_MS = 12_000

function CoachReply({ content }) {
  return splitCoachMessage(content).map((part, i) =>
    part.kind === 'audio'
      ? <ListenCard key={i} script={part.text} />
      : <Markdown key={i} text={part.text} />)
}

const CoachMark = () => <span className="coach-mark"><Logo size={15} /></span>

function Thinking() {
  const { t } = useLanguage()
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="coach-msg coach-msg--assistant" role="status" aria-label={t('The coach is thinking')}>
      <CoachMark />
      <div className="coach-bubble coach-typing"><span /><span /><span /></div>
      {isSlow && <span className="coach-slow">{t('Still working on it. This can take up to a minute.')}</span>}
    </div>
  )
}

/** The conversation: starters when empty, then messages, follow-ups and the input. */
export function CoachChat({ skills, autoFocus = false }) {
  const { t } = useLanguage()
  const { messages, isLoading, isBroken, isBusy, error, ask, retry } = useCoach()
  const [input, setInput] = useState('')
  const scrollRef = useRef(null)
  const inputRef = useRef(null)
  const last = messages[messages.length - 1]
  const canRetry = last?.role === 'user' && !isBusy

  useEffect(() => { if (autoFocus) inputRef.current?.focus() }, [autoFocus])

  useEffect(() => {
    const box = scrollRef.current
    if (!box) return
    if (messages.length === 0) {
      box.scrollTop = 0
      return
    }
    const latest = [...box.querySelectorAll('.coach-msg')].at(-1)
    // A long reply is read from its start, so bring its top into view, not its end
    const isReply = last?.role === 'assistant' && !isBusy
    box.scrollTop = isReply && latest ? latest.offsetTop - 12 : box.scrollHeight
  }, [messages, isBusy, error]) // eslint-disable-line react-hooks/exhaustive-deps

  function startWriting() {
    const template = t(WRITING_TEMPLATE)
    setInput(template)
    requestAnimationFrame(() => {
      inputRef.current?.focus()
      const caret = template.indexOf(': \n') + 2
      inputRef.current?.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="coach-chat">
      <div className="coach-messages" ref={scrollRef} aria-live="polite">
        {isLoading && <p className="coach-hello" role="status">{t('Opening the chat…')}</p>}
        {isBroken && <p className="coach-hello" role="alert">{t('This chat could not be opened. Reload the page to try again.')}</p>}
        {messages.length === 0 && !isLoading && !isBroken && (
          <>
            <div className="coach-welcome">
              <span className="coach-mark coach-mark--lg"><Logo size={26} /></span>
              <p className="coach-ask">{t('What shall we work on?')}</p>
              <p>{t('Pick a start, or ask me anything about IELTS or English.')}</p>
            </div>
            <CoachStarters skills={skills} onPasteWriting={startWriting} />
          </>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`coach-msg coach-msg--${m.role}`}>
            {m.role === 'assistant' && <CoachMark />}
            <div className={`coach-bubble${m.role === 'assistant' ? ' coach-md' : ''}`}>
              {m.photos && <CoachPhotos paths={m.photos} />}
              {m.role === 'assistant' ? <CoachReply content={m.content} /> : m.content}
            </div>
          </div>
        ))}
        {isBusy && <Thinking />}
        {(error || canRetry) && !isBusy && (
          <div className="coach-error" role="alert">
            <p>{t(error || 'The reply didn’t arrive.')}</p>
            {canRetry && <button className="btn btn-outline btn-sm" onClick={retry}>{t('Try again')}</button>}
          </div>
        )}
        {last?.role === 'assistant' && !isBusy && (
          <div className="coach-followups">
            {FOLLOW_UPS[replyLanguage(last.content)].map(text => <button key={text} onClick={() => ask(text)}>{text}</button>)}
          </div>
        )}
      </div>

      <CoachInput
        value={input}
        onChange={setInput}
        inputRef={inputRef}
        isDisabled={isBusy || isLoading || isBroken}
        onSend={(text, photos) => { ask(text, { photos }); setInput('') }}
      />
    </div>
  )
}

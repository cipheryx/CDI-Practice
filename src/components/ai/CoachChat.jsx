import { useEffect, useRef, useState } from 'react'
import { useCoach } from '../../context/CoachContext'
import { FOLLOW_UPS, replyLanguage } from '../../lib/ai/replyLanguage'
import { splitCoachMessage } from '../../lib/ai/coachMessage'
import { CoachStarters } from './CoachStarters'
import { ListenCard } from './ListenCard'
import { Markdown } from './Markdown'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'
import './CoachChat.css'

const WRITING_TEMPLATE = msg('Please check my writing.\n\nTask: \n\nMy answer: ')
const MAX_INPUT_CHARS = 8000
const SLOW_AFTER_MS = 12_000

function CoachReply({ content }) {
  return splitCoachMessage(content).map((part, i) =>
    part.kind === 'audio'
      ? <ListenCard key={i} script={part.text} />
      : <Markdown key={i} text={part.text} />)
}

function Thinking() {
  const { t } = useLanguage()
  const [isSlow, setIsSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="coach-msg coach-msg--assistant" role="status" aria-label={t('The coach is thinking')}>
      <div className="coach-bubble coach-typing"><span /><span /><span /></div>
      {isSlow && <span className="coach-slow">{t('Still working on it. This can take up to a minute.')}</span>}
    </div>
  )
}

/** The conversation: starters when empty, then messages, follow-ups and the input. */
export function CoachChat({ skills, autoFocus = false }) {
  const { t } = useLanguage()
  const { messages, isBusy, error, ask, retry } = useCoach()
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

  useEffect(() => {
    const box = inputRef.current
    if (!box) return
    box.style.height = 'auto'
    box.style.height = `${box.scrollHeight + 2}px`
  }, [input])

  function submit() {
    if (!input.trim() || isBusy) return
    ask(input)
    setInput('')
  }

  function onKeyDown(e) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    submit()
  }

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
        {messages.length === 0 && (
          <>
            <p className="coach-hello">{t('What shall we work on? Pick a start, or ask me anything about IELTS or English.')}</p>
            <CoachStarters skills={skills} onPasteWriting={startWriting} />
          </>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`coach-msg coach-msg--${m.role}`}>
            <div className={`coach-bubble${m.role === 'assistant' ? ' coach-md' : ''}`}>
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

      <form className="coach-inputbar" onSubmit={e => { e.preventDefault(); submit() }}>
        <textarea
          ref={inputRef}
          className="coach-input"
          rows={1}
          value={input}
          maxLength={MAX_INPUT_CHARS}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t('Ask a question or paste your writing')}
          aria-label={t('Message to the coach')}
        />
        <button type="submit" className="coach-send" disabled={isBusy || !input.trim()} aria-label={t('Send')}>↑</button>
      </form>
    </div>
  )
}

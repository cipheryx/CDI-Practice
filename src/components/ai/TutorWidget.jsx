import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useCoach } from '../../context/CoachContext'
import { CoachChat } from './CoachChat'
import { SKILL_KEYS } from './CoachStarters'
import { useLanguage } from '../../i18n/LanguageContext'
import './TutorWidget.css'

/** The coach as a panel over any page except its own. */
export function TutorWidget() {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const { isPanelOpen, setIsPanelOpen, messages, reset } = useCoach()
  const section = SKILL_KEYS.find(s => pathname.startsWith(`/${s}`))

  useEffect(() => {
    if (!isPanelOpen) return
    const onKey = e => { if (e.key === 'Escape') setIsPanelOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isPanelOpen, setIsPanelOpen])

  return (
    <>
      <button
        className={'tutor-fab' + (isPanelOpen ? ' is-open' : '')}
        onClick={() => setIsPanelOpen(open => !open)}
        aria-label={isPanelOpen ? t('Close the coach') : t('Ask the coach')}
        aria-expanded={isPanelOpen}
      >
        {isPanelOpen ? '✕' : <span className="tutor-fab-label"><span className="tutor-fab-spark">✦</span> {t('Ask the coach')}</span>}
      </button>

      {isPanelOpen && (
        <div className="tutor-panel" role="dialog" aria-label="AI coach">
          <header className="tutor-header">
            <span className="tutor-header-title"><span className="tutor-fab-spark">✦</span> {t('AI coach')}</span>
            {messages.length > 0 && <button className="coach-new" onClick={reset}>{t('New chat')}</button>}
          </header>
          <CoachChat skills={section ? [section] : undefined} autoFocus />
        </div>
      )}
    </>
  )
}

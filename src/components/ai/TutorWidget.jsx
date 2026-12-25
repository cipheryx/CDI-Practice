import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useCoach } from '../../context/CoachContext'
import { Logo } from '../Logo'
import { CoachRoom } from './CoachRoom'
import { SKILL_KEYS } from './CoachStarters'
import { useLanguage } from '../../i18n/LanguageContext'
import './TutorWidget.css'

/** The coach as a panel over any page except its own. */
export function TutorWidget() {
  const { t } = useLanguage()
  const { pathname } = useLocation()
  const { isPanelOpen, setIsPanelOpen } = useCoach()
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
        {isPanelOpen ? '✕' : <><Logo size={20} /><span className="tutor-fab-label">{t('Ask the coach')}</span></>}
      </button>

      {isPanelOpen && (
        <div className="tutor-panel" role="dialog" aria-label="AI coach">
          <CoachRoom title={t('AI coach')} skills={section ? [section] : undefined} autoFocus />
        </div>
      )}
    </>
  )
}

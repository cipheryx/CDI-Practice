import { useState } from 'react'
import { canSpeak, useSpeech } from '../../lib/useSpeech'
import { useLanguage } from '../../i18n/LanguageContext'

/** A script the coach wrote for listening practice: heard first, read only on request. */
export function ListenCard({ script }) {
  const { t } = useLanguage()
  const { isSpeaking, speak, stop } = useSpeech()
  const [isShown, setIsShown] = useState(!canSpeak)

  return (
    <div className="listen-card">
      <div className="listen-card-row">
        {canSpeak && (
          <button className="listen-play" onClick={() => (isSpeaking ? stop() : speak(script))}>
            <span aria-hidden="true">{isSpeaking ? '■' : '▶'}</span> {isSpeaking ? t('Stop') : t('Play the recording')}
          </button>
        )}
        {canSpeak && (
          <button className="listen-words" onClick={() => setIsShown(v => !v)} aria-expanded={isShown}>
            {isShown ? t('Hide the words') : t('Show the words')}
          </button>
        )}
      </div>
      {!canSpeak && <p className="listen-note">{t('Your browser can’t read aloud, so here is the script.')}</p>}
      {isShown && <p className="listen-script">{script}</p>}
    </div>
  )
}

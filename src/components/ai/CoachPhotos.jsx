import { useEffect, useRef, useState } from 'react'
import { loadPhoto } from '../../lib/ai/chatPhotos'
import { useLanguage } from '../../i18n/LanguageContext'

function PhotoViewer({ src, onClose }) {
  const { t } = useLanguage()
  const ref = useRef(null)
  useEffect(() => { ref.current.showModal() }, [])
  return (
    // Escape closes the photo, not the coach panel behind it
    <dialog ref={ref} className="coach-viewer" onClose={onClose} onClick={() => ref.current.close()} onKeyDown={e => e.stopPropagation()}>
      <img src={src} alt={t('Your photo')} />
      <button className="coach-viewer-close" aria-label={t('Close')}>✕</button>
    </dialog>
  )
}

function Photo({ path }) {
  const { t } = useLanguage()
  const [src, setSrc] = useState(null)
  const [isMissing, setIsMissing] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    let isCurrent = true
    loadPhoto(path).then(
      url => { if (isCurrent) setSrc(url) },
      () => { if (isCurrent) setIsMissing(true) },
    )
    return () => { isCurrent = false }
  }, [path])

  if (isMissing) return <span className="coach-photo coach-photo--missing">{t('Photo unavailable')}</span>
  if (!src) return <span className="coach-photo" />
  return (
    <>
      <button className="coach-photo" onClick={() => setIsOpen(true)} aria-label={t('Open the photo')}>
        <img src={src} alt={t('Your photo')} />
      </button>
      {isOpen && <PhotoViewer src={src} onClose={() => setIsOpen(false)} />}
    </>
  )
}

export function CoachPhotos({ paths }) {
  return <div className="coach-photos">{paths.map(path => <Photo key={path} path={path} />)}</div>
}

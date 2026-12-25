import { useEffect, useRef, useState } from 'react'
import { MAX_PHOTOS, preparePhoto } from '../../lib/ai/chatPhotos'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'
import { NavIcon } from '../NavIcon'

const MAX_INPUT_CHARS = 8000
const TOO_MANY = msg('You can send up to {n} photos at a time.')
const NOT_A_PHOTO = msg('That file could not be opened as a photo. Try a JPG or PNG.')

/** The message box: text, plus photos picked, pasted or dropped. */
export function CoachInput({ value, onChange, inputRef, isDisabled, onSend }) {
  const { t } = useLanguage()
  const [photos, setPhotos] = useState([])
  const [pending, setPending] = useState(0)
  const [notice, setNotice] = useState('')
  const fileRef = useRef(null)
  const canSend = !isDisabled && pending === 0 && (value.trim() || photos.length > 0)

  useEffect(() => {
    const box = inputRef.current
    if (!box) return
    box.style.height = 'auto'
    box.style.height = `${box.scrollHeight + 2}px`
  }, [value, inputRef])

  async function addFiles(fileList) {
    const files = [...fileList]
    const taken = files.slice(0, MAX_PHOTOS - photos.length - pending)
    setNotice(taken.length < files.length ? TOO_MANY : '')
    setPending(n => n + taken.length)
    await Promise.all(taken.map(async file => {
      try {
        const photo = await preparePhoto(file)
        setPhotos(all => [...all, photo])
      } catch (err) {
        console.warn('[coach] photo not added:', err)
        setNotice(NOT_A_PHOTO)
      } finally {
        setPending(n => n - 1)
      }
    }))
  }

  function onPaste(e) {
    // Word and Excel put a picture of the text next to the text; then the text is what they meant
    if (e.clipboardData.files.length === 0 || e.clipboardData.types.includes('text/plain')) return
    e.preventDefault()
    addFiles(e.clipboardData.files)
  }

  function onDrop(e) {
    if (e.dataTransfer.files.length === 0) return
    e.preventDefault()
    addFiles(e.dataTransfer.files)
  }

  function submit() {
    if (!canSend) return
    onSend(value, photos)
    setPhotos([])
    setNotice('')
  }

  function onKeyDown(e) {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    submit()
  }

  return (
    <form
      className="coach-inputbar"
      onSubmit={e => { e.preventDefault(); submit() }}
      onDragOver={e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault() }}
      onDrop={onDrop}
    >
      {(photos.length > 0 || pending > 0) && (
        <div className="coach-tray">
          {photos.map(p => (
            <span key={p.id} className="coach-thumb">
              <img src={p.dataUrl} alt={t('Your photo')} />
              <button type="button" onClick={() => setPhotos(all => all.filter(x => x.id !== p.id))} aria-label={t('Remove photo')}>✕</button>
            </span>
          ))}
          {Array.from({ length: pending }, (_, i) => <span key={i} className="coach-thumb" role="status" aria-label={t('Adding photo')} />)}
        </div>
      )}
      {notice && <p className="coach-notice" role="alert">{t(notice, { n: MAX_PHOTOS })}</p>}
      <input
        ref={fileRef} type="file" accept="image/*" multiple hidden
        onChange={e => { addFiles(e.target.files); e.target.value = '' }}
      />
      <div className="coach-box">
        <button type="button" className="coach-attach" onClick={() => fileRef.current.click()} aria-label={t('Add photos')} title={t('Add photos')}>
          <NavIcon name="photo" />
        </button>
        <textarea
          ref={inputRef}
          className="coach-input"
          rows={1}
          value={value}
          maxLength={MAX_INPUT_CHARS}
          onChange={e => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={t('Ask, or paste writing or a photo')}
          aria-label={t('Message to the coach')}
        />
        <button type="submit" className="coach-send" disabled={!canSend} aria-label={t('Send')}><NavIcon name="send" /></button>
      </div>
    </form>
  )
}

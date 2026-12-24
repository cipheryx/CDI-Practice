import { readAsDataURL, resizeToFit } from '../resizeImage'
import { downloadPhoto } from './chatStore'

export const MAX_PHOTOS = 4 // per message, and how many the coach sees at once
const MAX_SIDE_PX = 1400 // handwriting and chart labels stay readable

// path -> promise of a data URL, so a photo is shown and sent without fetching it twice
const loaded = new Map()

/** Shrinks a chosen picture. Redrawing it also drops the location a phone stores in the file. */
export async function preparePhoto(file) {
  const blob = await resizeToFit(file, MAX_SIDE_PX)
  return { id: crypto.randomUUID(), blob, dataUrl: await readAsDataURL(blob) }
}

export const rememberPhoto = (path, dataUrl) => loaded.set(path, Promise.resolve(dataUrl))

export function loadPhoto(path) {
  if (!loaded.has(path)) {
    const request = downloadPhoto(path).then(readAsDataURL)
    request.catch(() => loaded.delete(path))
    loaded.set(path, request)
  }
  return loaded.get(path)
}

/** The conversation as /api/tutor wants it, with only the newest photos attached. */
export async function withPhotoData(messages, load = loadPhoto) {
  const newest = new Set(messages.flatMap(m => m.photos ?? []).slice(-MAX_PHOTOS))
  return Promise.all(messages.map(async ({ photos = [], ...message }) => {
    if (photos.length === 0) return message
    const data = await Promise.all(photos.filter(p => newest.has(p)).map(p => load(p).catch(() => null)))
    const attached = data.filter(Boolean).map(url => url.slice(url.indexOf(',') + 1))
    return { ...message, photos: attached, hasOlderPhotos: attached.length < photos.length }
  }))
}

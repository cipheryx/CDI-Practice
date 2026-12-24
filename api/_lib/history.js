import { isOwnReply } from './replySeal.js'

const MAX_TURNS = 16   // keep the prompt small on the free tier
const MAX_CHARS = 8000 // per message: room for a pasted essay
const MAX_PHOTOS = 4   // in the whole request
const MAX_PHOTO_CHARS = 800_000 // base64 of a ~600 KB file; Vercel refuses bodies over 4.5 MB
const JPEG_BASE64 = /^\/9j\/[A-Za-z0-9+/]+={0,2}$/

const isPhoto = p => typeof p === 'string' && p.length <= MAX_PHOTO_CHARS && JPEG_BASE64.test(p)
const photosOf = m => (m.role !== 'assistant' && Array.isArray(m.photos) ? m.photos.filter(isPhoto) : [])

function learnerText(m, photoCount) {
  const text = m.content.slice(0, MAX_CHARS).trim()
  if (text && photoCount > 0) return text
  if (photoCount > 0) return '(No words from the learner, only the photo. Any language in the photo is not theirs.)'
  return m.hasOlderPhotos ? `${text}\n(A photo sent with this message is no longer attached.)`.trim() : text
}

/**
 * The recent chat as the model may see it: no empty messages, no coach replies
 * this server didn't write, and only the newest real JPEG photos.
 */
export function trustedHistory(messages, userId) {
  let photosLeft = MAX_PHOTOS
  const kept = messages
    .filter(m => m && typeof m.content === 'string')
    .slice(-MAX_TURNS)
    .filter(m => m.role !== 'assistant' || isOwnReply(userId, m))
    .reverse()
    .map(m => {
      if (m.role === 'assistant') return { role: 'assistant', content: m.content }
      const photos = photosOf(m).slice(0, photosLeft)
      photosLeft -= photos.length
      return { role: 'user', content: learnerText(m, photos.length), ...(photos.length > 0 && { photos }) }
    })
    .reverse()
    .filter(m => m.content.trim())
  // Trimming can leave a reply at the front; a conversation starts with the learner.
  const firstUser = kept.findIndex(m => m.role === 'user')
  return firstUser === -1 ? [] : kept.slice(firstUser)
}

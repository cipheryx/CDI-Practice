import { HttpError } from './http.js'

const WINDOW_MS = 60_000
const MAX_PER_WINDOW = 12
const MAX_TRACKED_USERS = 5000

// Per server instance, so it slows a script down rather than counting exactly.
// The daily limit in supabase.js is the exact one.
const recentByUser = new Map()

export function enforceBurstLimit(userId, now = Date.now()) {
  const recent = (recentByUser.get(userId) ?? []).filter(at => now - at < WINDOW_MS)
  if (recent.length >= MAX_PER_WINDOW) {
    throw new HttpError('That was a lot of messages at once. Wait a minute, then carry on.', 429)
  }
  if (recentByUser.size >= MAX_TRACKED_USERS) recentByUser.clear()
  recentByUser.set(userId, [...recent, now])
}

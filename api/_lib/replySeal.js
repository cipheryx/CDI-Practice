import { createHmac, timingSafeEqual } from 'node:crypto'

// The browser sends the whole chat back each time, so without a seal anyone
// could invent a "coach" message that agrees to break the rules and have the
// model carry on from it. Only replies this server wrote for this learner pass.

const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY

export function sealReply(userId, content) {
  return createHmac('sha256', secret()).update(`coach-reply\n${userId}\n${content}`).digest('base64url')
}

export function isOwnReply(userId, { content, seal }) {
  if (typeof seal !== 'string') return false
  const given = Buffer.from(seal)
  const expected = Buffer.from(sealReply(userId, content))
  return given.length === expected.length && timingSafeEqual(given, expected)
}

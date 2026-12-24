import { generate, AiError } from './_lib/gemini.js'
import { appDataMessage, repeatsInstructions, tutorSystem } from './_lib/prompts.js'
import { enforceBurstLimit } from './_lib/burstLimit.js'
import { isOwnReply, sealReply } from './_lib/replySeal.js'
import { readJson, sendJson, HttpError } from './_lib/http.js'
import { requireUser, enforceDailyLimit } from './_lib/supabase.js'

const MAX_TURNS = 16         // keep the prompt small on the free tier
const MAX_CHARS = 8000       // per message: room for a pasted essay
const MAX_CONTEXT_CHARS = 16000 // room for one passage or transcript section

/** The recent chat, without empty messages or coach replies this server didn't write. */
function trustedHistory(messages, userId) {
  const kept = messages
    .filter(m => m && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_TURNS)
    .filter(m => m.role !== 'assistant' || isOwnReply(userId, m))
    .map(m => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.role === 'assistant' ? m.content : m.content.slice(0, MAX_CHARS),
    }))
  // Trimming can leave a reply at the front; a conversation starts with the learner.
  const firstUser = kept.findIndex(m => m.role === 'user')
  return firstUser === -1 ? [] : kept.slice(firstUser)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed' })

  try {
    const { user, supa } = await requireUser(req)
    const { messages, context, language } = await readJson(req)

    if (!Array.isArray(messages)) return sendJson(res, 400, { error: 'No message to answer.' })

    const history = trustedHistory(messages, user.id)
    if (history.at(-1)?.role !== 'user') {
      return sendJson(res, 400, { error: 'The last message must be from the learner.' })
    }

    enforceBurstLimit(user.id)
    await enforceDailyLimit(supa, user.id)

    const system = tutorSystem(language)
    const background = typeof context === 'string' ? context.slice(0, MAX_CONTEXT_CHARS).trim() : ''
    const reply = await generate({
      system,
      messages: background ? [{ role: 'user', content: appDataMessage(background) }, ...history] : history,
      temperature: 0.6,
    })

    if (repeatsInstructions(reply, system)) {
      console.warn('[tutor] reply repeated the instructions, withheld')
      return sendJson(res, 422, { error: 'The coach can’t help with that one. Ask something else, or start a new chat.' })
    }

    return sendJson(res, 200, { reply, seal: sealReply(user.id, reply) })
  } catch (err) {
    if (err instanceof AiError || err instanceof HttpError) {
      return sendJson(res, err.status, { error: err.message })
    }
    console.error('[tutor]', err)
    return sendJson(res, 500, { error: 'Something went wrong. Please try again.' })
  }
}

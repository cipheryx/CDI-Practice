// Thin wrapper around Google's Gemini API (free tier via Google AI Studio).
// The API key lives ONLY here, server-side — never shipped to the browser.

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

// Tried in order. Any one model can be overloaded (503) or out of its own free
// quota (429) while the others answer, so a failure moves on to the next.
// GEMINI_MODEL, when set, goes first.
const LITE = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']
const FULL = ['gemini-3.6-flash', 'gemini-flash-latest']

// In a chat a quick answer matters most: the lite models reply in 2-4 seconds
// where the full ones took 17 or more. Marking an essay can wait for a full one.
const PLANS = {
  chat: { models: [...LITE, ...FULL], timeoutMs: 12_000 },
  marking: { models: [...FULL, ...LITE], timeoutMs: 25_000 },
}
const TOTAL_BUDGET_MS = 55_000
const PASSES = 2
const PAUSE_BETWEEN_PASSES_MS = 1500

const BUSY_MESSAGE = 'The coach is very busy right now. Wait a minute, then try again.'

// Many learners are teenagers. Essays do discuss crime, war and discrimination,
// so hate and harassment only block when the filter is sure.
const SAFETY_SETTINGS = [
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
]
const BLOCKED_REASONS = new Set(['SAFETY', 'PROHIBITED_CONTENT', 'BLOCKLIST', 'SPII'])

export class AiError extends Error {
  constructor(message, status = 500) {
    super(message)
    this.name = 'AiError'
    this.status = status
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

function modelChain(models) {
  return [...new Set([process.env.GEMINI_MODEL, ...models].filter(Boolean))]
}

function buildBody({ system, messages, json, temperature, maxTokens }) {
  return JSON.stringify({
    contents: messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [...(m.photos ?? []).map(data => ({ inlineData: { mimeType: 'image/jpeg', data } })), { text: m.content }],
    })),
    safetySettings: SAFETY_SETTINGS,
    generationConfig: {
      temperature,
      // Thinking tokens count against this limit, so keep thinking low or a
      // reply can be cut short before it says anything.
      maxOutputTokens: maxTokens,
      thinkingConfig: { thinkingLevel: 'low' },
      ...(json ? { responseMimeType: 'application/json' } : {}),
    },
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
  })
}

function readReply(data) {
  const candidate = data?.candidates?.[0]
  const text = (candidate?.content?.parts ?? [])
    .filter(p => p.text && !p.thought)
    .map(p => p.text)
    .join('')
    .trim()
  const isBlocked = Boolean(data?.promptFeedback?.blockReason) || BLOCKED_REASONS.has(candidate?.finishReason)
  return { text, isBlocked, isCutOff: candidate?.finishReason === 'MAX_TOKENS' }
}

/** One attempt on one model. Returns { text } or { failure }; throws only when a retry can't help. */
async function askModel(model, body, { key, json, timeoutMs }) {
  let res
  let data
  try {
    res = await fetch(`${API_BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 300)
      return { failure: `${res.status} ${detail}` }
    }
    data = await res.json()
  } catch (err) {
    return { failure: err.name === 'TimeoutError' ? 'timed out' : err.message }
  }

  const { text, isBlocked, isCutOff } = readReply(data)
  if (isBlocked) throw new AiError('The coach can’t help with that one. Ask something else, or start a new chat.', 422)
  if (!text) return { failure: 'empty reply' }
  if (json && isCutOff) return { failure: 'JSON cut off' }
  return { text }
}

/**
 * Ask Gemini and return the reply as plain text.
 *
 * @param {object}   opts
 * @param {string}   opts.system       system instruction (persona + rules)
 * @param {Array<{role:'user'|'assistant', content:string, photos?:string[]}>} opts.messages  photos are base64 JPEGs
 * @param {'chat'|'marking'} [opts.purpose] which models to try first
 * @param {boolean} [opts.json]        ask the model to return application/json
 * @param {number}  [opts.temperature]
 * @param {number}  [opts.maxTokens]
 */
export async function generate({ system, messages, purpose = 'chat', json = false, temperature = 0.5, maxTokens = 3000 }) {
  const key = process.env.GEMINI_API_KEY
  if (!key) {
    console.error('[ai] GEMINI_API_KEY is not set')
    throw new AiError('The coach isn’t set up yet. Please tell us on Telegram.', 503)
  }

  const body = buildBody({ system, messages, json, temperature, maxTokens })
  const plan = PLANS[purpose]
  const deadline = Date.now() + TOTAL_BUDGET_MS

  for (let pass = 0; pass < PASSES; pass++) {
    if (pass > 0) await sleep(PAUSE_BETWEEN_PASSES_MS)
    for (const model of modelChain(plan.models)) {
      const timeoutMs = Math.min(plan.timeoutMs, deadline - Date.now())
      if (timeoutMs <= 0) throw new AiError(BUSY_MESSAGE, 503)
      const { text, failure } = await askModel(model, body, { key, json, timeoutMs })
      if (text) return text
      console.warn(`[ai] ${model}: ${failure}`)
    }
  }
  throw new AiError(BUSY_MESSAGE, 503)
}

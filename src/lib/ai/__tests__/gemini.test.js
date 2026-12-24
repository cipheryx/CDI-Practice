import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiError, generate } from '../../../../api/_lib/gemini.js'

const ask = opts => generate({ messages: [{ role: 'user', content: 'Hi' }], ...opts })
const reply = (text, extra = {}) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, ...extra }] }))
const failWith = status => new Response('{"error":{}}', { status })
const modelsCalled = () => fetch.mock.calls.map(([url]) => /models\/([^:]+):/.exec(url)[1])

describe('generate', () => {
  beforeEach(() => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key')
    vi.stubEnv('GEMINI_MODEL', '')
    vi.stubGlobal('fetch', vi.fn())
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('returns the reply without the model’s thoughts', async () => {
    fetch.mockResolvedValueOnce(new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: 'hmm', thought: true }, { text: ' Hello ' }] } }],
    })))
    expect(await ask()).toBe('Hello')
  })

  it.each([503, 429, 404, 500])('moves to another model on %i', async status => {
    fetch.mockResolvedValueOnce(failWith(status)).mockResolvedValueOnce(reply('ok'))
    expect(await ask()).toBe('ok')
    expect(new Set(modelsCalled()).size).toBe(2)
  })

  it('moves on after a network error or an empty reply', async () => {
    fetch
      .mockRejectedValueOnce(new Error('reset'))
      .mockResolvedValueOnce(reply(''))
      .mockResolvedValueOnce(reply('ok'))
    expect(await ask()).toBe('ok')
  })

  it('does not accept JSON that was cut off', async () => {
    fetch
      .mockResolvedValueOnce(reply('{"a":', { finishReason: 'MAX_TOKENS' }))
      .mockResolvedValueOnce(reply('{"a":1}'))
    expect(await ask({ json: true })).toBe('{"a":1}')
  })

  it('tries every model twice, then says the coach is busy', async () => {
    fetch.mockImplementation(async () => failWith(503))
    const result = ask().catch(err => err)
    await vi.runAllTimersAsync()
    const err = await result
    expect(err).toBeInstanceOf(AiError)
    expect(err.status).toBe(503)
    expect(err.message).toMatch(/busy/)
    expect(fetch).toHaveBeenCalledTimes(8)
  })

  it('stops at once when the reply is blocked', async () => {
    fetch.mockImplementation(async () =>
      new Response(JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } })))
    await expect(ask()).rejects.toMatchObject({ status: 422 })
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('answers a chat with a lite model first, and marks with a full one', async () => {
    fetch.mockImplementation(async () => reply('ok'))
    await ask()
    await ask({ purpose: 'marking' })
    expect(modelsCalled().map(m => m.includes('lite'))).toEqual([true, false])
  })

  it('sends photos next to the words', async () => {
    fetch.mockResolvedValueOnce(reply('ok'))
    await ask({ messages: [{ role: 'user', content: 'What is this?', photos: ['/9j/AA=='] }] })
    expect(JSON.parse(fetch.mock.calls[0][1].body).contents[0].parts).toEqual([
      { inlineData: { mimeType: 'image/jpeg', data: '/9j/AA==' } },
      { text: 'What is this?' },
    ])
  })

  it('puts GEMINI_MODEL first and keeps the key out of the URL', async () => {
    vi.stubEnv('GEMINI_MODEL', 'my-model')
    fetch.mockResolvedValueOnce(reply('ok'))
    await ask()
    expect(modelsCalled()).toEqual(['my-model'])
    expect(fetch.mock.calls[0][0]).not.toContain('test-key')
  })
})

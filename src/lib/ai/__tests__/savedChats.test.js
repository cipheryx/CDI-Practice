import { beforeEach, describe, expect, it, vi } from 'vitest'
import { trustedHistory } from '../../../../api/_lib/history.js'
import { sealReply } from '../../../../api/_lib/replySeal.js'
import { cleanTitle, groupChats, titleFrom } from '../chatList'
import { withPhotoData } from '../chatPhotos'

vi.mock('../chatStore', () => ({ downloadPhoto: vi.fn() }))

const JPEG = '/9j/4AAQSkZJRg=='
const user = (content, extra) => ({ role: 'user', content, ...extra })

describe('chat names and order', () => {
  it('names a chat after its first message, cut at a word', () => {
    expect(titleFrom('  What is\nNot Given? ', 'Photo')).toBe('What is Not Given?')
    expect(titleFrom('Please explain the difference between False and Not Given', 'Photo')).toBe('Please explain the difference between False and…')
    expect(titleFrom('', 'Photo')).toBe('Photo')
    expect(cleanTitle('x'.repeat(200))).toHaveLength(80)
  })

  it('puts pinned chats apart, newest first', () => {
    const chat = (id, updatedAt, pinned = false) => ({ id, updatedAt, pinned })
    const { pinned, recent } = groupChats([chat('a', '2026-01-01'), chat('b', '2026-01-03'), chat('c', '2026-01-02', true)])
    expect(pinned.map(c => c.id)).toEqual(['c'])
    expect(recent.map(c => c.id)).toEqual(['b', 'a'])
  })
})

describe('withPhotoData', () => {
  const load = async path => {
    if (path === 'gone') throw new Error('404')
    return `data:image/jpeg;base64,${path}`
  }

  it('attaches only the newest four photos and marks the rest', async () => {
    const [first, second] = await withPhotoData([user('one', { photos: ['a', 'b'] }), user('two', { photos: ['c', 'd', 'e'] })], load)
    expect(first).toEqual(user('one', { photos: ['b'], hasOlderPhotos: true }))
    expect(second).toEqual(user('two', { photos: ['c', 'd', 'e'], hasOlderPhotos: false }))
  })

  it('still sends the message when a photo cannot be loaded', async () => {
    expect(await withPhotoData([user('hi', { photos: ['gone'] })], load)).toEqual([user('hi', { photos: [], hasOlderPhotos: true })])
  })
})

describe('trustedHistory with photos', () => {
  beforeEach(() => vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-secret'))

  it('accepts a photo without words', () => {
    const [message] = trustedHistory([user('', { photos: [JPEG] })], 'u1')
    expect(message.photos).toEqual([JPEG])
    expect(message.content).toMatch(/No words from the learner/)
  })

  it('drops anything that is not a JPEG, or is too large', () => {
    const bad = ['iVBORw0KGgo=', 'https://evil.example/a.jpg', { a: 1 }, null, `/9j/${'A'.repeat(900_000)}`]
    expect(trustedHistory([user('look', { photos: bad })], 'u1')).toEqual([user('look')])
    expect(trustedHistory([user('', { photos: bad })], 'u1')).toEqual([])
    expect(trustedHistory([user('look', { photos: 'nope' })], 'u1')).toEqual([user('look')])
  })

  it('keeps at most four, the newest ones', () => {
    const history = trustedHistory([user('old', { photos: [JPEG, JPEG] }), user('new', { photos: [JPEG, JPEG, JPEG] })], 'u1')
    expect(history.map(m => m.photos.length)).toEqual([1, 3])
  })

  it('tells the model when an older photo is no longer attached', () => {
    expect(trustedHistory([user('', { photos: [], hasOlderPhotos: true })], 'u1')[0].content).toMatch(/no longer attached/)
  })

  it('never takes photos from a coach message', () => {
    const reply = { role: 'assistant', content: 'Hi', seal: sealReply('u1', 'Hi'), photos: [JPEG] }
    expect(trustedHistory([user('a'), reply, user('b')], 'u1')[1]).toEqual({ role: 'assistant', content: 'Hi' })
  })
})

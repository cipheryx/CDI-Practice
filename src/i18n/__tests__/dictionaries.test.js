import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fillNodes, fillText, findText } from '../translate'
import ru from '../ru'
import uz from '../uz'

const TRANSLATED = /\b(?:t|tNodes|msg)\(\s*(?:\w+ [|]{2} |[^'"()]*\? )?(['"])((?:\\.|(?!\1).)+)\1/g
const SERVER_ERROR = /(?:Error\(|error: |MESSAGE = )(')((?:\\.|(?!\1).)+)\1/g
// Only reachable by calling the API by hand, never from the app
const NOT_SHOWN = /^(Method not allowed|Missing attempt id|Unknown task type|No message to answer|The last message|Server auth)/

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter(f => f.isFile() && /\.jsx?$/.test(f.name) && !f.parentPath.includes('__tests__'))
    .map(f => readFileSync(join(f.parentPath, f.name), 'utf8'))
}
const literals = (files, pattern) =>
  [...new Set(files.flatMap(text => [...text.matchAll(pattern)].map(m => m[2].replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'))))]

const pageTexts = literals(sources('src'), TRANSLATED)
const serverTexts = literals(
  ['tutor.js', 'writing-feedback.js', '_lib/gemini.js', '_lib/supabase.js', '_lib/burstLimit.js'].map(f => readFileSync(`api/${f}`, 'utf8')),
  SERVER_ERROR,
).filter(text => !NOT_SHOWN.test(text))

const placeholders = text => [...new Set(text.match(/\{\w+\}/g))].sort()
const forms = entry => (typeof entry === 'string' ? [entry] : Object.values(entry))

describe.each([['ru', ru], ['uz', uz]])('%s dictionary', (_, dictionary) => {
  it('covers every text in the app and every server message', () => {
    expect(pageTexts.length).toBeGreaterThan(300)
    expect(serverTexts.length).toBeGreaterThan(5)
    expect([...pageTexts, ...serverTexts].filter(key => !(key in dictionary))).toEqual([])
  })

  it('keeps the same placeholders', () => {
    const broken = Object.entries(dictionary)
      .filter(([key, entry]) => forms(entry).some(f => String(placeholders(f)) !== String(placeholders(key))))
    expect(broken).toEqual([])
  })
})

describe('translate', () => {
  it('picks the Russian plural form', () => {
    const say = n => fillText(findText(ru, 'ru', '{n} tests', { n }), { n })
    expect([1, 3, 5, 21].map(say)).toEqual(['1 тест', '3 теста', '5 тестов', '21 тест'])
  })

  it('falls back to the English text', () => expect(findText({}, 'uz', 'Hello')).toBe('Hello'))

  it('puts elements in place of placeholders', () =>
    expect(fillNodes('До {target} осталось {gap}', { target: 7, gap: 'X' })).toEqual(['До ', 7, ' осталось ', 'X', '']))
})

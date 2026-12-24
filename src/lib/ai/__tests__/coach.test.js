import { describe, expect, it } from 'vitest'
import { replyLanguage } from '../replyLanguage'
import { weakestFocus } from '../../analytics/progress'
import { splitCoachMessage } from '../coachMessage'
import { essayMaterial, learnerProfile, mistakesMaterial, questionLookup, questionMaterial } from '../coachContext'

const attempt = (skill, band, byType) => ({ skill, band, submitted_at: '2026-12-01', marked: { byType } })
const ATTEMPTS = [
  attempt('reading', 7, [{ type: 'Multiple choice', correct: 9, total: 10 }]),
  attempt('listening', 6, [{ type: 'Multiple choice', correct: 2, total: 10 }]),
]
const SECTIONS = [{
  id: 'p1',
  passage: [{ ref: 'A', text: 'Farms grew by 30%.' }],
  groups: [{
    instructions: 'True or False',
    questions: [{ number: 1, prompt: 'Farms grew.' }, { number: 2, prompt: 'Farms shrank.' }],
  }],
}]
const PER_QUESTION = [
  { number: 1, correct: true, given: 'TRUE', answer: 'TRUE' },
  { number: 2, correct: false, given: '', answer: ['FALSE', 'F'] },
]

describe('weakestFocus', () => {
  it('keeps the same task type apart per skill', () => {
    expect(weakestFocus(ATTEMPTS)).toMatchObject({ skill: 'listening', type: 'Multiple choice', accuracy: 0.2 })
  })
  it('is null without results', () => {
    expect(weakestFocus([])).toBeNull()
  })
})

describe('coach context', () => {
  it('describes each skill and the target', () => {
    const text = learnerProfile({ attempts: ATTEMPTS, target: 7.5 })
    expect(text).toContain('Target band: 7.5.')
    expect(text).toContain('listening: 1 finished, best band 6. Weakest first: Multiple choice 20% (2/10).')
  })

  it('handles a learner with nothing yet', () => {
    expect(learnerProfile({ attempts: [], target: null })).toContain('reading: no tests finished yet.')
  })

  it('sends the question with its passage', () => {
    const meta = questionLookup(SECTIONS)[2]
    const text = questionMaterial({ skill: 'reading', pq: PER_QUESTION[1], meta, sections: SECTIONS })
    expect(text).toContain('(left blank) (wrong)')
    expect(text).toContain('Correct answer: FALSE / F')
    expect(text).toContain('[A] Farms grew by 30%.')
  })

  it('lists only the wrong answers, even without the test content', () => {
    const text = mistakesMaterial({ skill: 'reading', band: 6, perQuestion: PER_QUESTION, qMeta: undefined })
    expect(text).toContain('1 wrong out of 2')
    expect(text).toContain('Question 2')
    expect(text).not.toContain('Question 1')
  })

  it('includes the marks once an essay has them', () => {
    const base = { task: 'task2', promptText: 'P', essay: 'E' }
    const feedback = { estimatedBand: 6, criteria: [{ name: 'LR', band: 6, comment: 'ok' }] }
    expect(essayMaterial(base)).not.toContain('Marks')
    expect(essayMaterial({ ...base, feedback })).toContain('LR: 6. ok')
  })
})

describe('splitCoachMessage', () => {
  it('separates a spoken script from the text around it', () => {
    const parts = splitCoachMessage('Listen.\n[audio]\nHello there.\n[/audio]\nQ1?')
    expect(parts.map(p => p.kind)).toEqual(['text', 'audio', 'text'])
  })
  it('copes with an unclosed script', () => {
    expect(splitCoachMessage('[audio]\nHello')).toEqual([{ kind: 'audio', text: 'Hello' }])
  })
})

describe('replyLanguage', () => {
  it.each([
    ['The answer is **False**, because the text says the opposite.', 'en'],
    ['Javob noto‘g‘ri, chunki bu yerda matn va savol bir xil emas.', 'uz'],
    ['Жавоб нотўғри, чунки матнда бошқача ёзилган.', 'uz-Cyrl'],
    ['Ответ **False**: в тексте сказано обратное.', 'ru'],
    ['Послушайте запись. The library opens at nine on weekdays. Во сколько открывается библиотека?', 'ru'],
  ])('%s', (text, expected) => expect(replyLanguage(text)).toBe(expected))
})

import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useCoach } from '../../context/CoachContext'
import { lastEssayMaterial, lastTestMaterial } from '../../lib/ai/lastWork'
import { fetchAttempts } from '../../lib/useAttempts'
import '../panels/Panels.css'
import { useLanguage } from '../../i18n/LanguageContext'
import { msg } from '../../i18n/translate'

const REVIEW_TEST = msg('Go through my last test with me. What went wrong most, and how do I fix it?')

const SKILLS = {
  reading: {
    name: msg('Reading'),
    teach: msg('Teach me one Reading technique I need most. Use a short example, then let me try.'),
    quiz: msg('Quiz me on Reading. Give me a short passage and ask one question at a time.'),
    reviewLabel: msg('Go through my last test'),
    review: REVIEW_TEST,
    nothingYet: msg('Finish a Reading test first, then the coach can go through it with you.'),
  },
  listening: {
    name: msg('Listening'),
    teach: msg('Teach me one Listening technique I need most. Use a short recording, then let me try.'),
    quiz: msg('Quiz me on Listening. Play me a short recording and ask one question at a time.'),
    reviewLabel: msg('Go through my last test'),
    review: REVIEW_TEST,
    nothingYet: msg('Finish a Listening test first, then the coach can go through it with you.'),
  },
  writing: {
    name: msg('Writing'),
    teach: msg('Teach me how to plan and write a strong Task 2 paragraph, step by step. Then let me try.'),
    quiz: msg('Give me a Writing Task 2 question and help me plan it. Ask me one thing at a time.'),
    reviewLabel: msg('Go through my last essay'),
    review: msg('Go through my last essay with me. What should I fix first, and how?'),
    nothingYet: msg('Submit a Writing task first, or paste an answer below and the coach will check it.'),
  },
}
export const SKILL_KEYS = Object.keys(SKILLS)

/** Ways to begin, per skill. `skills` narrows it to the section the learner is in. */
export function CoachStarters({ skills = SKILL_KEYS, onPasteWriting }) {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { ask, setError, isBusy } = useCoach()
  const [loadingSkill, setLoadingSkill] = useState(null)

  async function reviewLast(key) {
    const skill = SKILLS[key]
    setLoadingSkill(key)
    setError('')
    try {
      const material = key === 'writing'
        ? await lastEssayMaterial(user)
        : await lastTestMaterial(await fetchAttempts(user.id), key)
      if (material) ask(t(skill.review), { material })
      else setError(skill.nothingYet)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingSkill(null)
    }
  }

  return (
    <div className="coach-starters">
      {skills.map(key => {
        const skill = SKILLS[key]
        const isOff = isBusy || loadingSkill !== null
        return (
          <section key={key} className={`coach-skill coach-skill--${key}`} aria-label={t(skill.name)}>
            <div className={`coach-skill-top skill-block--${key}`}>
              <h3>{t(skill.name)}</h3>
            </div>
            <button onClick={() => ask(t(skill.teach), { material: null })} disabled={isOff}>{t('Teach me')}</button>
            <button onClick={() => ask(t(skill.quiz), { material: null })} disabled={isOff}>
              {key === 'writing' ? t('Plan an essay with me') : t('Quiz me')}
            </button>
            <button onClick={() => reviewLast(key)} disabled={isOff}>
              {loadingSkill === key ? t('Opening…') : t(skill.reviewLabel)}
            </button>
            {key === 'writing' && <button onClick={onPasteWriting} disabled={isOff}>{t('Check my writing')}</button>}
          </section>
        )
      })}
    </div>
  )
}

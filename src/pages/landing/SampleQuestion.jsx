import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PASSAGE, QUESTIONS, VERDICTS } from './sampleQuestions'
import { useLanguage } from '../../i18n/LanguageContext'
import './SampleQuestion.css'

function optionState(option, chosen, answer) {
  if (chosen == null) return ''
  if (option === answer) return ' is-right'
  return option === chosen ? ' is-wrong' : ' is-spent'
}

/** Three real-format questions a visitor can answer before signing up. */
export function SampleQuestion({ onScore }) {
  const { t } = useLanguage()
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)

  const question = QUESTIONS[index]
  const isLast = index === QUESTIONS.length - 1

  function choose(option) {
    if (chosen != null) return
    setChosen(option)
    if (option !== question.answer) return
    setScore(score + 1)
    onScore(score + 1)
  }

  function next() {
    if (isLast) { setFinished(true); return }
    setIndex(index + 1)
    setChosen(null)
  }

  function restart() {
    setIndex(0)
    setChosen(null)
    setScore(0)
    setFinished(false)
    onScore(0)
  }

  return (
    <section className="sq" aria-label={t('Try a sample Reading question')}>
      <header className="sq-bar">
        <span>{t('Try it: True, False or Not given?')}</span>
        <span className="num">{index + 1}/{QUESTIONS.length}</span>
      </header>

      <p className="sq-passage">
        {PASSAGE.map((sentence, i) => (
          <span key={sentence}>
            <span className={'sq-line' + (chosen != null && question.evidence === i ? ' is-evidence' : '')}>
              {sentence}
            </span>{' '}
          </span>
        ))}
      </p>

      <div className="sq-work" aria-live="polite">
        {finished ? (
          <div className="sq-end">
            <p className="sq-statement">{t('You got {score} of {total}. A full paper has 40.', { score, total: QUESTIONS.length })}</p>
            <div className="sq-foot">
              <Link to="/login?mode=signup" className="sq-next">{t('Sit a full test')}</Link>
              <button type="button" className="sq-again" onClick={restart}>{t('Try again')}</button>
            </div>
          </div>
        ) : (
          <>
            <p className="sq-statement">{question.statement}</p>
            <div className="sq-options">
              {VERDICTS.map(option => (
                <button
                  key={option}
                  type="button"
                  className={'sq-option' + optionState(option, chosen, question.answer)}
                  onClick={() => choose(option)}
                  aria-disabled={chosen != null}
                >
                  {option}
                </button>
              ))}
            </div>
            <div className="sq-foot">
              {chosen == null ? (
                <p className="sq-why">{t('Pick an answer to see the line that proves it.')}</p>
              ) : (
                <>
                  <p className="sq-why">
                    <strong>{chosen === question.answer ? t('Correct.') : t('The answer is {answer}.', { answer: question.answer })}</strong>{' '}
                    {t(question.why)}
                  </p>
                  <button type="button" className="sq-next" onClick={next}>
                    {isLast ? t('See your score') : t('Next question')}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}

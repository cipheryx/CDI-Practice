import { ESSAY, NOTES, PASSAGE, STATEMENTS, WAVE } from './panelTexts'
import './Panels.css'

/*
 * Copies of the real product: an exam page, a recording and an essay. They render
 * finished; the front page winds them back and plays them. Exam material is always English.
 */

function PanelTop({ title, right }) {
  return (
    <div className="pn-top">
      <b>{title}</b>
      <span className="pn-clock">{right}</span>
    </div>
  )
}

export function ExamPanel() {
  return (
    <div className="pn pn--exam" data-panel="reading">
      <PanelTop title="Academic Reading" right={<i data-clock>59:58</i>} />
      <div className="pn-cols">
        <div className="pn-passage">
          <h4>The reading rooms</h4>
          <p>
            {PASSAGE.map(line => (
              <span key={line.text} className={line.isProof ? 'pn-line is-proof' : 'pn-line'}>
                {line.isProof && <i className="pn-marker" data-marker />}
                <span>{line.text}</span>
              </span>
            ))}
          </p>
        </div>
        <ol className="pn-questions">
          {STATEMENTS.map(({ text, answer, isPlayed }, i) => (
            <li key={text}>
              <p><b>{i + 1}</b>{text}</p>
              <div className="pn-options">
                {['True', 'False', 'Not given'].map(option => (
                  <span key={option} className="pn-option">
                    {option}
                    {option === answer && <em className="pn-picked" data-picked={isPlayed ? 'late' : 'early'}>{option}</em>}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="pn-stamp" data-stamp><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5" /></svg></div>
    </div>
  )
}

export function SoundPanel() {
  return (
    <div className="pn pn--sound" data-panel="listening">
      <PanelTop title="Listening, part 1" right="1×" />
      <div className="pn-wave">
        {WAVE.map((height, i) => <i key={i} data-bar style={{ height: `${height}%` }} />)}
        <span className="pn-head" data-head />
      </div>
      <dl className="pn-notes">
        {NOTES.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd data-typed={value}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export function EssayPanel() {
  return (
    <div className="pn pn--essay" data-panel="writing">
      <PanelTop title="Writing, task 2" right={<><i data-words>{ESSAY.split(' ').length}</i> words</>} />
      <p className="pn-essay" data-essay={ESSAY}>{ESSAY}</p>
      <div className="pn-note pn-note--good" data-note="0">Clear position. Keep it.</div>
      <div className="pn-note pn-note--fix" data-note="1">Give one real example here.</div>
    </div>
  )
}

const PANELS = { reading: ExamPanel, listening: SoundPanel, writing: EssayPanel }

/** One skill's panel leaning in a corner, as decoration. */
export function LeaningPanel({ skill }) {
  const Panel = PANELS[skill]
  return <div className={`lean lean--${skill}`} aria-hidden="true"><Panel /></div>
}

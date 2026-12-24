import './SkillArt.css'

const LINES = [92, 100, 84, 96, 70]
const WAVE = [28, 46, 70, 38, 88, 60, 34, 76, 100, 64, 42, 82, 54, 30, 68, 92, 48, 72, 36, 58, 26, 44]

function ReadingArt() {
  return (
    <div className="art art--r">
      {LINES.map((w, i) => (
        <span key={i} className={'art-line' + (i === 2 ? ' is-marked' : '')} style={{ width: `${w}%` }} />
      ))}
    </div>
  )
}

function ListeningArt() {
  return (
    <div className="art art--l">
      {WAVE.map((h, i) => (
        <span key={i} className="art-bar" style={{ height: `${h}%`, '--i': i }} />
      ))}
    </div>
  )
}

function WritingArt() {
  return (
    <div className="art art--w">
      {[96, 88, 58].map((w, i) => (
        <span key={i} className="art-typed" style={{ width: `${w}%`, '--i': i }} />
      ))}
      <span className="art-caret" />
    </div>
  )
}

const ART = { r: ReadingArt, l: ListeningArt, w: WritingArt }

/** What you actually do in each paper: mark a line, hear audio once, type an answer. */
export function SkillArt({ skill }) {
  const Art = ART[skill]
  return <div className="art-frame" aria-hidden="true"><Art /></div>
}

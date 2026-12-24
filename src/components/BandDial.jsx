import './BandDial.css'
import { SEGMENTS, segmentPath, polar, bandAngle, segmentFill } from '../lib/bandDial'

const CENTRE = 100
const RADIUS = 78

/**
 * Nine segments, one per IELTS band, bent into the C of the logo.
 * `value` fills it, `target` marks the band being aimed for.
 */
export function BandDial({ value = 0, target = null, label, className = '', children }) {
  const inner = polar(CENTRE, RADIUS - 17, bandAngle(target ?? 0))
  const outer = polar(CENTRE, RADIUS + 19, bandAngle(target ?? 0))

  return (
    <div
      className={`dial${className ? ` ${className}` : ''}`}
      {...(label ? { role: 'img', 'aria-label': label } : {})}
    >
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        {SEGMENTS.map(i => {
          const d = segmentPath(CENTRE, RADIUS, i)
          return (
            <g key={i} style={{ '--i': i }}>
              <path className="dial-track" d={d} />
              <path
                className="dial-fill"
                d={d}
                pathLength="1"
                style={{ strokeDashoffset: 1 - segmentFill(value, i) }}
              />
            </g>
          )
        })}
        {target != null && (
          <line className="dial-target" x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />
        )}
      </svg>
      {children && <div className="dial-centre">{children}</div>}
    </div>
  )
}

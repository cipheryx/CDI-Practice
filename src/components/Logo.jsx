import { SEGMENTS, segmentPath } from '../lib/bandDial'

/** A C made of nine band segments; the top three, the bands people aim for, are highlighted. */
export function Logo({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      className={'logo-mark' + (className ? ' ' + className : '')}
      aria-hidden="true"
      focusable="false"
    >
      {SEGMENTS.map(i => (
        <path
          key={i}
          className={i >= 6 ? 'lm-goal' : 'lm-seg'}
          style={{ '--i': i }}
          fill="none"
          strokeWidth="9.5"
          d={segmentPath(22, 16, i, 6)}
        />
      ))}
    </svg>
  )
}

/** A C and an amber typing cursor, which is also the I of CDI. */
export function Logo({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" className="logo-mark" aria-hidden="true" focusable="false">
      <path className="lm-c" d="M27 4h-3a18 18 0 0 0 0 36h3v-8h-3a10 10 0 0 1 0-20h3z" />
      <path className="lm-cursor" d="M31.5 4H39v36h-7.5z" />
    </svg>
  )
}

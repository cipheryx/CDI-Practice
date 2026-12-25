/** True when the visitor asked for less motion, in the app or in their system. */
export function wantsStillness() {
  return document.documentElement.dataset.reduceMotion === 'on'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const FLIGHT_END = ['wheel', 'touchstart', 'keydown']

/** A slow scripted scroll, so a film on the page can be watched on the way. Any input by the visitor ends it. */
export function flyTo(top, seconds, onArrive) {
  if (wantsStillness()) {
    window.scrollTo(0, top)
    return onArrive()
  }
  const from = window.scrollY
  let start = null
  let raf = 0
  const stop = () => {
    cancelAnimationFrame(raf)
    FLIGHT_END.forEach(type => window.removeEventListener(type, stop))
  }
  const step = time => {
    start ??= time
    const part = Math.min(1, (time - start) / (seconds * 1000))
    window.scrollTo(0, from + (top - from) * (1 - Math.cos(part * Math.PI)) / 2)
    if (part < 1) raf = requestAnimationFrame(step)
    else { stop(); onArrive() }
  }
  FLIGHT_END.forEach(type => window.addEventListener(type, stop, { passive: true }))
  raf = requestAnimationFrame(step)
}

/** Scrolls to a height on the page, gliding unless the visitor asked for less motion. */
export const glideTo = top => window.scrollTo({ top, behavior: wantsStillness() ? 'auto' : 'smooth' })

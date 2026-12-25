import { DOOR, PARTS, SHEETS, bandAt, between, cameraAt, mix, smooth } from './showTiming'

const FOLLOW_PER_SECOND = 6
const MAX_STEP_SECONDS = 0.1
const FIRST_BAND = 5
const LAST_BAND = 7.5
const TILT = { x: 5, y: 8 } // degrees the scene leans towards the pointer

/** Where each panel hangs in the room: place in panel ems, turn in degrees. */
const SHORT_PHONE = 720
const PLACES = {
  reading: { x: 0, y: 0, z: 0, ry: 0, rx: 0, rz: 0 },
  listening: { x: 78, y: -14, z: -44, ry: -58, rx: 8, rz: 5 },
  writing: { x: 26, y: 58, z: -92, ry: 24, rx: -48, rz: -7 },
}

/** sx, sy: panel's place on screen in shares of the free space. dz: distance. tx, ty, tz: lean. */
const see = (panel, sx, sy, dz, tx, ty, tz = 0) => ({ ...PLACES[panel], sx, sy, dz, tx, ty, tz })
const CAMERA = [
  [0, see('reading', 0, 1.25, -8, 54, 0, -14)],
  [0.05, see('reading', 0, 1.2, -6, 50, 0, -11)],
  [0.165, see('reading', 1, 1, 0, 6, -20)],
  [0.335, see('reading', 1, 1, 3, 2, -7)],
  [0.415, see('listening', 1, 1, 0, 4, 20)],
  [0.545, see('listening', 1, 1, 3, 2, 7)],
  [0.62, see('writing', 1, 1, 0, 8, -20)],
  [0.75, see('writing', 1, 1, 3, 2, -7)],
  [0.84, see('writing', 1, -2.6, -40, 60, 10, 30)],
]
const PANEL_LIFE = { reading: [-1, 0.4], listening: [0.33, 0.61], writing: [0.54, 0.84] }
const FADE = 0.03

const px = n => `${n.toFixed(2)}px`
const deg = n => `${n.toFixed(3)}deg`

/**
 * Plays the front page's show on live elements. Scrolling sets the target and
 * everything glides to it, with only transforms and opacity changing per frame.
 */
export function createDirector(stage) {
  const one = name => stage.querySelector(`[data-${name}]`)
  const all = name => [...stage.querySelectorAll(`[data-${name}]`)]
  const world = one('world')
  const panels = all('panel')
  const sheets = all('sheet')
  const words = all('part')
  const markers = all('marker')
  const picks = all('picked')
  const bars = all('bar')
  const typed = all('typed')
  const notes = all('note')
  const steps = all('step')
  const essay = one('essay')
  const [stamp, head, count, clock, wordCount, band, door] =
    ['stamp', 'head', 'count', 'clock', 'words', 'band', 'door'].map(one)
  let size = { w: 1, h: 1, em: 13, shiftX: 0, shiftY: 0 }
  let target = 0
  let shown = null
  let pointer = { x: 0, y: 0 }
  let lean = { x: 0, y: 0 }
  let raf = 0
  let lastTime = 0
  const texts = new Map()

  function write(element, text) {
    if (texts.get(element) === text) return
    texts.set(element, text)
    element.textContent = text
  }

  function measure() {
    const w = stage.clientWidth
    const h = stage.clientHeight
    const em = parseFloat(getComputedStyle(world).fontSize)
    const isStacked = w < h
    size = { w, h, em, shiftX: isStacked ? 0 : w * 0.175, shiftY: isStacked ? h * 0.13 : 0, lowered: isStacked ? h * (h < SHORT_PHONE ? 0.39 : 0.3) : h * 0.37 }
  }

  function moveCamera(p, time) {
    const c = cameraAt(p, CAMERA)
    const sway = Math.sin(time / 1700) * 0.9
    const sy = c.sy > 1 ? mix(size.shiftY, size.lowered, (c.sy - 1) / 0.25) : c.sy * (c.sy < 0 ? size.h * 0.3 : size.shiftY)
    world.style.transform = [
      `translate3d(${px(c.sx * size.shiftX)}, ${px(sy + sway * 4)}, ${px(c.dz * size.em)})`,
      `rotateX(${deg(c.tx - lean.y * TILT.x)}) rotateY(${deg(c.ty + lean.x * TILT.y + sway)}) rotateZ(${deg(c.tz)})`,
      `rotateZ(${deg(-c.rz)}) rotateX(${deg(-c.rx)}) rotateY(${deg(-c.ry)})`,
      `translate3d(${px(-c.x * size.em)}, ${px(-c.y * size.em)}, ${px(-c.z * size.em)})`,
    ].join(' ')
    for (const panel of panels) {
      const [from, to] = PANEL_LIFE[panel.dataset.panel]
      const visible = between(p, from, from + FADE) * (1 - between(p, to - FADE, to))
      panel.style.opacity = visible.toFixed(3)
      panel.style.visibility = visible > 0 ? 'visible' : 'hidden'
    }
  }

  function moveSheets(p) {
    SHEETS.forEach((sheet, i) => {
      const share = smooth(between(p, sheet.from, sheet.to))
      sheets[i].style.transform = `translate3d(0, ${((1 - share) * 100).toFixed(2)}%, 0)`
      sheets[i].style.visibility = share > 0 ? 'visible' : 'hidden'
    })
    PARTS.forEach((part, i) => {
      const arrive = i === 0 ? 1 : smooth(between(p, part.from, part.from + 0.04))
      const leave = smooth(between(p, part.to - 0.03, part.to))
      words[i].style.opacity = (arrive * (1 - leave)).toFixed(3)
      words[i].style.transform = `translate3d(0, ${((1 - arrive) * 70 - leave * 90).toFixed(1)}px, 0)`
      words[i].style.visibility = arrive * (1 - leave) > 0 ? 'visible' : 'hidden'
    })
  }

  function playReading(p) {
    markers.forEach((marker, i) => {
      marker.style.transform = `scaleX(${between(p, 0.19 + i * 0.03, 0.22 + i * 0.03).toFixed(3)})`
    })
    picks.forEach(pick => {
      const share = pick.dataset.picked === 'late' ? smooth(between(p, 0.255, 0.27)) : 1
      pick.style.opacity = share.toFixed(3)
      pick.style.transform = `scale(${mix(1.5, 1, share).toFixed(3)})`
    })
    const landed = smooth(between(p, 0.275, 0.295))
    stamp.style.opacity = landed.toFixed(3)
    stamp.style.transform = `translate3d(0, 0, ${px(mix(26, 5, landed) * size.em)}) rotate(${deg(mix(-50, -9, landed))})`
  }

  function playListening(p, time) {
    const played = between(p, 0.405, 0.535)
    head.style.transform = `translate3d(${px(played * head.parentElement.clientWidth)}, 0, 0)`
    bars.forEach((bar, i) => {
      const place = i / bars.length
      const near = Math.max(0, 1 - Math.abs(place - played) * 7)
      const beat = 0.75 + 0.25 * Math.sin(time / 130 + i * 0.9)
      bar.style.transform = `scaleY(${(0.55 + 0.45 * place + near * 0.5 * beat).toFixed(3)})`
      bar.style.opacity = place <= played ? 1 : 0.28
    })
    typed.forEach((field, i) => {
      const text = field.dataset.typed
      write(field, text.slice(0, Math.round(text.length * between(played, 0.15 + i * 0.28, 0.33 + i * 0.28))))
    })
  }

  function playWriting(p) {
    const text = essay.dataset.essay
    const written = text.slice(0, Math.round(text.length * between(p, 0.6, 0.685)))
    write(essay, written)
    write(wordCount, String(written.split(' ').filter(Boolean).length))
    notes.forEach((note, i) => {
      const share = smooth(between(p, 0.685 + i * 0.01, 0.7 + i * 0.01))
      note.style.opacity = share.toFixed(3)
      note.style.transform = `translate3d(0, ${px((1 - share) * 40)}, ${px(4 * size.em)}) rotate(${i ? 2 : -3}deg)`
    })
  }

  function playBand(p) {
    const climb = between(p, 0.815, 0.885)
    write(count, bandAt(climb, FIRST_BAND, LAST_BAND).split('.')[0])
    write(count.nextElementSibling.nextElementSibling, bandAt(climb, FIRST_BAND, LAST_BAND).split('.')[1])
    steps.forEach((step, i) => {
      const share = smooth(between(p, 0.77 + i * 0.011, 0.81 + i * 0.011))
      step.style.transform = `scaleY(${share.toFixed(3)})`
    })
    const arrive = smooth(between(p, 0.79, 0.83))
    band.style.opacity = arrive.toFixed(3)
    band.style.visibility = arrive > 0 ? 'visible' : 'hidden'
    band.style.transform = `translate3d(0, ${((1 - arrive) * 30).toFixed(1)}%, 0)`
    const open = between(p, ...DOOR)
    door.style.visibility = open > 0 ? 'visible' : 'hidden'
    if (open > 0) {
      const dot = count.nextElementSibling.getBoundingClientRect()
      const small = dot.width / door.offsetWidth
      door.style.left = px(dot.left + dot.width / 2 - stage.getBoundingClientRect().left)
      door.style.top = px(dot.top + dot.height / 2 - stage.getBoundingClientRect().top)
      door.style.transform = `translate(-50%, -50%) scale(${mix(small, 1, open ** 3).toFixed(4)})`
    }
  }

  function tick(time) {
    const seconds = Math.min(MAX_STEP_SECONDS, lastTime ? (time - lastTime) / 1000 : 0)
    const follow = 1 - Math.exp(-seconds * FOLLOW_PER_SECOND)
    lastTime = time
    shown = shown === null ? target : mix(shown, target, follow)
    lean = { x: mix(lean.x, pointer.x, follow), y: mix(lean.y, pointer.y, follow) }
    moveSheets(shown)
    moveCamera(shown, time)
    if (shown < 0.42) playReading(shown)
    if (shown > 0.3 && shown < 0.64) playListening(shown, time)
    if (shown > 0.5 && shown < 0.86) playWriting(shown)
    if (shown > 0.72) playBand(shown)
    else band.style.visibility = door.style.visibility = 'hidden'
    const seconds60 = 59 * 60 + 58 - Math.floor(time / 1000) % 3000
    write(clock, `${Math.floor(seconds60 / 60)}:${String(seconds60 % 60).padStart(2, '0')}`)
    raf = requestAnimationFrame(tick)
  }

  const onPointer = event => {
    if (event.pointerType !== 'mouse') return
    pointer = { x: (event.clientX / size.w) * 2 - 1, y: (event.clientY / size.h) * 2 - 1 }
  }
  const resizing = new ResizeObserver(measure)
  // Nothing runs while the show is off screen
  const watching = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf)
    lastTime = 0
    if (entry.isIntersecting) raf = requestAnimationFrame(tick)
  })
  resizing.observe(stage)
  watching.observe(stage)
  window.addEventListener('pointermove', onPointer, { passive: true })

  return {
    seek(progress) { target = progress },
    dispose() {
      cancelAnimationFrame(raf)
      resizing.disconnect()
      watching.disconnect()
      window.removeEventListener('pointermove', onPointer)
    },
  }
}

export { PLACES }

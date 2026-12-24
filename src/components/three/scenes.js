import { Group } from 'three'
import { createDial } from './dialModel'
import { createBook, createHeadphones, createPen } from './objects'
import { backOut, clamp01, damp } from './motion'

/** One object on its own: floats, leans toward the pointer, turns with the scroll. */
function solo(create, { distance, turn }) {
  const { object, animate } = create()
  return {
    object,
    distance,
    update({ elapsed, dt, pointer, scroll }) {
      animate(elapsed)
      object.scale.setScalar(backOut(clamp01(elapsed / 0.8)))
      object.position.y = Math.sin(elapsed * 1.3) * 0.08
      object.rotation.y = damp(object.rotation.y, turn + pointer.x * 0.5 + scroll * 1.6, 4, dt)
      object.rotation.x = damp(object.rotation.x, pointer.y * 0.25, 4, dt)
    },
  }
}

// Placed around the sample-question card, which covers the middle of the scene
const HERO_PROPS = [
  { create: createHeadphones, at: [-1.5, 1.2, 1.0], scale: 0.5, tilt: 0.35, delay: 0.9 },
  { create: createPen,     at: [-1.6, -1.25, 1.1], scale: 0.46, tilt: -0.1, delay: 1.05 },
  { create: createBook,       at: [0.75, -1.5, 1.2],  scale: 0.5,  tilt: -0.15, delay: 1.2 },
]

function hero() {
  const dial = createDial()
  const object = new Group()
  const props = HERO_PROPS.map(({ create, ...place }) => ({ ...create(), ...place }))
  object.add(dial.object, ...props.map(p => p.object))

  return {
    object,
    distance: 9.4,
    update(state) {
      const { elapsed, pointer, scroll } = state
      dial.update(state)
      props.forEach((prop, i) => {
        const [x, y, z] = prop.at
        const float = Math.sin(elapsed * 1.1 + i * 2.1)
        prop.animate(elapsed)
        prop.object.scale.setScalar(Math.max(0.001, prop.scale * backOut(clamp01((elapsed - prop.delay) / 0.8))))
        // Nearer than the dial, so they shift further: that is the depth cue
        prop.object.position.set(x + pointer.x * 0.16, y + float * 0.1 - pointer.y * 0.12 - scroll * (0.8 + i * 0.5), z)
        prop.object.rotation.set(float * 0.12, pointer.x * 0.5 + Math.sin(elapsed * 0.7 + i) * 0.35, prop.tilt)
      })
    },
  }
}

export const SCENES = {
  hero,
  dial: createDial,
  book: () => solo(createBook, { distance: 6, turn: -0.3 }),
  headphones: () => solo(createHeadphones, { distance: 5.4, turn: 0.5 }),
  pen: () => solo(createPen, { distance: 6.2, turn: 0.2 }),
}

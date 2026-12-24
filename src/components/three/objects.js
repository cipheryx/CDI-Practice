import {
  BoxGeometry, CapsuleGeometry, CatmullRomCurve3, CubicBezierCurve3, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Group, LatheGeometry, Mesh, PlaneGeometry, Shape, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector2, Vector3,
} from 'three'
import { brass, graphite, lacquer, matte } from './materials'

const PAGE_TURN_SECONDS = 5

function mesh(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const m = new Mesh(geometry, material)
  m.position.set(...position)
  m.rotation.set(...rotation)
  return m
}

const pageCurve = (z, lift = 0) => new CubicBezierCurve3(
  new Vector3(0.05, 0.05 + lift, z), new Vector3(0.3, 0.3 + lift, z),
  new Vector3(0.85, 0.22 + lift, z), new Vector3(1.3, 0.1 + lift, z),
)

function textLine(z, length, material, radius) {
  const points = pageCurve(z, 0.012).getPoints(30).slice(4, Math.round(30 * length))
  return new Mesh(new TubeGeometry(new CatmullRomCurve3(points), 24, radius, 6), material)
}

function buildPageBlock() {
  const profile = new Shape()
  profile.moveTo(0, -0.06)
  profile.lineTo(0, 0.02)
  profile.bezierCurveTo(0.3, 0.3, 0.85, 0.22, 1.32, 0.1)
  profile.lineTo(1.32, -0.06)
  const geometry = new ExtrudeGeometry(profile, { depth: 1.8, bevelEnabled: false, curveSegments: 24 })
  geometry.translate(0, 0, -0.9)

  const half = new Group()
  half.add(new Mesh(geometry, matte('#f7f3e8')))
  const print = matte('#8d91ad')
  const marker = brass()
  ;[0.92, 0.84, 0.88, 0.94, 0.7].forEach((length, i) => {
    const isMarked = i === 2
    half.add(textLine(-0.62 + i * 0.3, length, isMarked ? marker : print, isMarked ? 0.034 : 0.014))
  })
  return half
}

export function createBook() {
  const object = new Group()
  const book = new Group()
  const right = buildPageBlock()
  const left = buildPageBlock()
  left.scale.x = -1
  const cover = mesh(new BoxGeometry(2.82, 0.08, 1.98), lacquer('#2b3170'), [0, -0.1, 0])

  const pageGeometry = new PlaneGeometry(1.26, 1.74)
  pageGeometry.rotateX(-Math.PI / 2)
  pageGeometry.translate(0.65, 0, 0)
  const page = new Mesh(pageGeometry, matte('#f7f3e8', { side: DoubleSide }))
  page.position.y = 0.14

  book.add(right, left, cover, page)
  book.rotation.x = 0.85
  object.add(book)

  return {
    object,
    animate(elapsed) {
      const cycle = (elapsed % PAGE_TURN_SECONDS) / PAGE_TURN_SECONDS
      const turn = Math.min(1, cycle * 2.4)
      page.visible = turn < 1
      page.rotation.z = Math.PI * (turn * turn * (3 - 2 * turn))
    },
  }
}

export function createHeadphones() {
  const object = new Group()
  const shell = graphite()
  const dark = matte('#1a1d33')
  object.add(mesh(new TorusGeometry(1, 0.07, 20, 72, Math.PI), shell, [0, 0.1, 0]))

  const cups = [-1, 1].map(side => {
    const cup = new Group()
    cup.add(
      mesh(new CapsuleGeometry(0.07, 0.3, 6, 16), dark, [0, 0.12, 0]),
      mesh(new CylinderGeometry(0.44, 0.38, 0.26, 48), shell, [side * 0.06, -0.3, 0], [0, 0, -side * Math.PI / 2]),
      mesh(new TorusGeometry(0.3, 0.14, 20, 48), dark, [-side * 0.14, -0.3, 0], [0, Math.PI / 2, 0]),
      mesh(new CylinderGeometry(0.2, 0.2, 0.04, 40), brass(), [side * 0.2, -0.3, 0], [0, 0, Math.PI / 2]),
    )
    cup.position.set(side, 0, 0)
    object.add(cup)
    return cup
  })

  return {
    object,
    // The cups breathe slightly, as if sound is playing
    animate(elapsed) {
      const beat = Math.max(0, Math.sin(elapsed * 3)) ** 4 * 0.025
      cups.forEach(cup => cup.scale.setScalar(1 + beat))
    },
  }
}

function buildNib() {
  const outline = new Shape()
  outline.moveTo(-0.13, 0)
  outline.bezierCurveTo(-0.17, -0.25, -0.06, -0.42, 0, -0.62)
  outline.bezierCurveTo(0.06, -0.42, 0.17, -0.25, 0.13, 0)
  const geometry = new ExtrudeGeometry(outline, { depth: 0.02, bevelSize: 0.01, bevelThickness: 0.015, bevelSegments: 3, curveSegments: 20 })
  const nib = new Group()
  nib.add(
    mesh(geometry, brass(), [0, -1.05, 0.02]),
    mesh(new CylinderGeometry(0.022, 0.022, 0.05, 20), matte('#1a1d33'), [0, -1.28, 0.05], [Math.PI / 2, 0, 0]),
    mesh(new BoxGeometry(0.008, 0.34, 0.03), matte('#1a1d33'), [0, -1.47, 0.045]),
  )
  return nib
}

const barrel = points => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 64)

export function createPen() {
  const object = new Group()
  const pen = new Group()
  const body = lacquer('#2b3170')
  pen.add(
    buildNib(),
    mesh(barrel([[0.12, -1.08], [0.15, -1.02], [0.17, -0.6]]), graphite()),
    mesh(new TorusGeometry(0.175, 0.022, 16, 64), brass(), [0, -0.59, 0], [Math.PI / 2, 0, 0]),
    mesh(barrel([[0.18, -0.58], [0.225, -0.2], [0.23, 0.5], [0.215, 1.1], [0.16, 1.42], [0, 1.5]]), body),
    mesh(new TorusGeometry(0.23, 0.018, 16, 64), brass(), [0, 0.42, 0], [Math.PI / 2, 0, 0]),
    mesh(new CapsuleGeometry(0.026, 0.72, 6, 16), brass(), [0, 0.9, 0.265]),
    mesh(new SphereGeometry(0.05, 24, 16), brass(), [0, 0.52, 0.265]),
  )
  pen.rotation.z = -0.55
  object.add(pen)

  return {
    object,
    // Slow, even strokes, as if writing
    animate(elapsed) {
      pen.position.x = Math.sin(elapsed * 2.4) * 0.05
      pen.position.y = Math.abs(Math.sin(elapsed * 1.2)) * 0.03
      pen.rotation.y = Math.sin(elapsed * 0.4) * 0.5
    },
  }
}

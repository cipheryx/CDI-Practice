import { CapsuleGeometry, ExtrudeGeometry, Group, Mesh, Shape } from 'three'
import { SEGMENTS, bandAngle, segmentFill } from '../../lib/bandDial'
import { brass, graphite, steel } from './materials'
import { backOut, clamp01, damp } from './motion'

const INNER = 1.28
const OUTER = 1.92
const MID = (INNER + OUTER) / 2
const GAP_DEG = 3.5
const TRACK_DEPTH = 0.2
const FILL_DEPTH = 0.4
// The fill wraps its track on every side; coplanar faces would flicker
const FILL_WRAP_DEG = 0.6
const LAND_SECONDS = 1.1
const STAGGER_SECONDS = 0.09

const rad = deg => (-deg * Math.PI) / 180

function wedge(fromDeg, toDeg, depth, grow = 0) {
  const shape = new Shape()
  shape.absarc(0, 0, OUTER + grow, rad(fromDeg), rad(toDeg), true)
  shape.absarc(0, 0, INNER - grow, rad(toDeg), rad(fromDeg), false)
  shape.closePath()
  const geometry = new ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 28,
  })
  geometry.translate(0, 0, -depth / 2)
  return geometry
}

function buildSegment(index, trackMaterial, fillMaterial) {
  const from = bandAngle(index) + GAP_DEG / 2
  const to = bandAngle(index + 1) - GAP_DEG / 2
  const track = new Mesh(wedge(from, to, TRACK_DEPTH), trackMaterial)
  const full = new Mesh(wedge(from - FILL_WRAP_DEG, to + FILL_WRAP_DEG, FILL_DEPTH, 0.03), fillMaterial)
  const half = new Mesh(wedge(from - FILL_WRAP_DEG, (from + to) / 2, FILL_DEPTH, 0.03), fillMaterial)
  const group = new Group()
  group.add(track, full, half)

  const angle = rad((from + to) / 2)
  return { group, full, half, angle, amount: 0, spin: index % 2 ? 1.2 : -1.1 }
}

function landSegment(segment, index, elapsed) {
  const t = clamp01((elapsed - index * STAGGER_SECONDS) / LAND_SECONDS)
  const away = 1 - backOut(t)
  segment.group.position.set(Math.cos(segment.angle) * away * 2.6, Math.sin(segment.angle) * away * 2.6, away * 3)
  segment.group.rotation.set(away * segment.spin, away * segment.spin * 0.7, 0)
  segment.group.scale.setScalar(clamp01(t * 3))
}

function fillSegment(segment, index, value, dt) {
  const fill = segmentFill(value, index)
  segment.amount = damp(segment.amount, fill > 0 ? 1 : 0, 7 - index * 0.45, dt)
  const isHalf = fill > 0 && fill < 1
  for (const [mesh, shown] of [[segment.full, !isHalf], [segment.half, isHalf]]) {
    mesh.visible = shown && segment.amount > 0.02
    mesh.scale.z = Math.max(segment.amount, 0.02)
  }
}

function buildTarget() {
  const needle = new Mesh(new CapsuleGeometry(0.03, 0.95, 6, 16), steel())
  needle.position.z = 0.5
  return needle
}

/** The band dial as a solid object. Reads `value` and `target` from the stage state. */
export function createDial() {
  const object = new Group()
  const trackMaterial = graphite()
  const fillMaterial = brass()
  const segments = SEGMENTS.map(i => buildSegment(i, trackMaterial, fillMaterial))
  const needle = buildTarget()
  object.add(...segments.map(s => s.group), needle)

  return {
    object,
    distance: 8.2,
    update({ elapsed, dt, pointer, scroll, value = 0, target = null }) {
      segments.forEach((segment, i) => {
        landSegment(segment, i, elapsed)
        // Hold the fill until its piece has landed, so the count reads clearly
        fillSegment(segment, i, elapsed > LAND_SECONDS ? value : 0, dt)
      })
      needle.visible = target != null && elapsed > LAND_SECONDS
      if (target != null) {
        const angle = rad(bandAngle(target))
        needle.position.x = Math.cos(angle) * MID
        needle.position.y = Math.sin(angle) * MID
        needle.rotation.z = angle - Math.PI / 2
      }
      object.rotation.y = damp(object.rotation.y, -0.3 + pointer.x * 0.35 + scroll * 0.9 + Math.sin(elapsed * 0.6) * 0.07, 4, dt)
      object.rotation.x = damp(object.rotation.x, 0.12 + pointer.y * 0.22 - scroll * 0.5 + Math.cos(elapsed * 0.5) * 0.05, 4, dt)
    },
  }
}

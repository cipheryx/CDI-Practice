import { BackSide, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, SphereGeometry } from 'three'

// What the metal reflects: a dark room with a few strip lights. Narrow lights
// leave bright lines on edges and bevels without bleaching whole faces.
const STRIPS = [
  { at: [-6, 5, 4], size: [2.2, 8], color: '#fff4de', power: 9 },
  { at: [6, 3, 3], size: [1.4, 9], color: '#c9d2ff', power: 7 },
  { at: [0, 8, -2], size: [10, 2], color: '#ffffff', power: 8 },
  { at: [0, -7, 5], size: [9, 1.4], color: '#8f9bff', power: 3 },
  { at: [2, 1, 10], size: [7, 7], color: '#ffe9c4', power: 0.9 },
]

export function createStudio() {
  const studio = new Scene()
  studio.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#2a2f55', side: BackSide })))
  for (const { at, size, color, power } of STRIPS) {
    const strip = new Mesh(new PlaneGeometry(...size), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }))
    strip.position.set(...at)
    strip.lookAt(0, 0, 0)
    studio.add(strip)
  }
  return studio
}

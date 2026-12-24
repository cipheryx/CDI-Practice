import {
  AmbientLight, DirectionalLight, NeutralToneMapping, PerspectiveCamera,
  PMREMGenerator, Scene, WebGLRenderer,
} from 'three'
import { SCENES } from './scenes'
import { createStudio } from './studio'

const MAX_PIXEL_RATIO = 1.75
const MAX_FRAME_SECONDS = 0.05

function disposeTree(root) {
  root.traverse(node => {
    node.geometry?.dispose()
    node.material?.dispose()
  })
}

function buildWorld(renderer) {
  const scene = new Scene()
  const studio = createStudio()
  const pmrem = new PMREMGenerator(renderer)
  const environment = pmrem.fromScene(studio, 0.03).texture
  disposeTree(studio)
  scene.environment = environment
  scene.environmentIntensity = 1
  pmrem.dispose()

  const key = new DirectionalLight(0xfff1dc, 2.4)
  key.position.set(-3, 5, 6)
  // From behind, so dark metal keeps an edge against the dark ground
  const rim = new DirectionalLight(0xaab4ff, 2.6)
  rim.position.set(4, 3, -4)
  scene.add(key, rim, new AmbientLight(0xffffff, 0.35))
  return { scene, environment }
}

/**
 * Mounts one of SCENES into a container and runs it only while on screen.
 * @returns {{setState: Function, dispose: Function}}
 */
export function createStage(container, sceneName, initialState) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true })
  renderer.toneMapping = NeutralToneMapping
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO))
  container.appendChild(renderer.domElement)

  const { scene, environment } = buildWorld(renderer)
  const model = SCENES[sceneName]()
  scene.add(model.object)
  const camera = new PerspectiveCamera(32, 1, 0.1, 50)
  camera.position.z = model.distance

  let state = initialState
  const pointer = { x: 0, y: 0 }
  let elapsed = 0
  let last = 0

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, MAX_FRAME_SECONDS) : 0
    last = now
    elapsed += dt
    const rect = container.getBoundingClientRect()
    // 0 when centred in the window, ±1 a full window away
    const scroll = (rect.top + rect.height / 2) / window.innerHeight - 0.5
    model.update({ ...state, elapsed, dt, pointer, scroll })
    renderer.render(scene, camera)
  }

  function onPointer(e) {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1
  }

  const resizer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect
    if (!width || !height) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  })
  const watcher = new IntersectionObserver(([entry]) => {
    last = 0
    renderer.setAnimationLoop(entry.isIntersecting ? frame : null)
  })
  resizer.observe(container)
  watcher.observe(container)
  window.addEventListener('pointermove', onPointer, { passive: true })

  return {
    setState(next) { state = next },
    dispose() {
      window.removeEventListener('pointermove', onPointer)
      resizer.disconnect()
      watcher.disconnect()
      renderer.setAnimationLoop(null)
      disposeTree(scene)
      environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}

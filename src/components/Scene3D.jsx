import { useEffect, useRef, useState } from 'react'
import './Scene3D.css'

function wantsStillness() {
  return document.documentElement.dataset.reduceMotion === 'on'
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * A WebGL scene that loads after the page. `fallback` is the flat version: it
 * shows while loading, without WebGL, and for anyone who prefers less motion.
 */
export function Scene3D({ scene, value, target, fallback, className = '' }) {
  const mountRef = useRef(null)
  const stageRef = useRef(null)
  const stateRef = useRef(null)
  const [isReady, setIsReady] = useState(false)
  stateRef.current = { value, target }

  useEffect(() => {
    if (wantsStillness()) return
    let cancelled = false
    import('./three/stage')
      .then(({ createStage }) => {
        if (cancelled) return
        stageRef.current = createStage(mountRef.current, scene, stateRef.current)
        setIsReady(true)
      })
      .catch(err => console.warn('[CDI] 3D scene unavailable, using the flat version:', err.message))
    return () => {
      cancelled = true
      stageRef.current?.dispose()
      stageRef.current = null
      setIsReady(false)
    }
  }, [scene])

  useEffect(() => { stageRef.current?.setState({ value, target }) }, [value, target])

  return (
    <div className={`scene3d${isReady ? ' is-ready' : ''}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <div className="scene3d-flat">{fallback}</div>
      <div className="scene3d-mount" ref={mountRef} />
    </div>
  )
}

import { useRef, useEffect, useState } from 'react'
import { WebGLRenderer } from 'three'
import { turntable } from './Turntable'
import { RotateCcw } from 'lucide-react'
export default function ProductViewer({ id, close }: { id: string; close: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null),
    reset = useRef(() => {})
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const canvas = ref.current!
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ canvas, antialias: true })
    } catch {
      setFailed(true)
      return
    }
    const table = turntable(renderer, id, false)
    reset.current = table.reset
    const resize = new ResizeObserver(() => {
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 1.8, 1600 / Math.max(canvas.clientWidth, 1)),
      )
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
      table.render(performance.now(), true)
    })
    resize.observe(canvas)
    let raf = 0,
      visible = true,
      x = 0,
      y = 0
    const view = new IntersectionObserver((items) => {
      visible = items[0].isIntersecting
    })
    view.observe(canvas)
    function tick(t: number) {
      if (visible) table.render(t)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    canvas.onpointerdown = (e) => {
      if (e.isPrimary) {
        canvas.setPointerCapture(e.pointerId)
        x = e.clientX
        y = e.clientY
      }
    }
    canvas.onpointermove = (e) => {
      if (!canvas.hasPointerCapture(e.pointerId)) return
      table.drag(((e.clientX - x) * 5) / canvas.clientWidth, ((e.clientY - y) * 5) / canvas.clientWidth)
      x = e.clientX
      y = e.clientY
    }
    canvas.onkeydown = (e) => {
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        table.drag(
          e.key === 'ArrowLeft' ? -0.18 : e.key === 'ArrowRight' ? 0.18 : 0,
          e.key === 'ArrowUp' ? -0.18 : e.key === 'ArrowDown' ? 0.18 : 0,
        )
      }
    }
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      view.disconnect()
      table.dispose()
      renderer.dispose()
    }
  }, [id])
  return (
    <div className="product-view">
      {!failed && (
        <canvas
          ref={ref}
          tabIndex={0}
          aria-label="Interactive 3D study. Drag or use the arrow keys to rotate."
        />
      )}
      <div className="product-controls mono">
        <span>{failed ? '3D unavailable' : '3D study · drag to rotate'}</span>
        {!failed && (
          <button onClick={() => reset.current()} aria-label="Reset rotation">
            <RotateCcw size={16} />
          </button>
        )}
        <button onClick={close}>Original image</button>
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { type Console, type Game, box, ivory, ribbon, text } from './arcade/display'
import { type GameId, menu } from './arcade/menu'
import { liftwell } from './arcade/liftwell'
import { race } from './arcade/race'
import { blackjack } from './arcade/blackjack'
import './arcade.css'

const games = { liftwell, race, blackjack }

function mount(canvas: HTMLCanvasElement, beep: Console['beep'], announce: Console['announce']) {
  const c = canvas.getContext('2d', { alpha: false })!
  const display: Console = { c, beep, announce, reduced: matchMedia('(prefers-reduced-motion: reduce)') }
  c.setTransform(canvas.width / 640, 0, 0, canvas.height / 480, 0, 0)
  c.imageSmoothingEnabled = false
  let active: GameId | 'menu' = 'menu',
    last: GameId = 'liftwell'
  let game: Game = menu(display, launch, last)
  const source = canvas as HTMLCanvasElement & { arcadeRevision?: number }
  let frame = 0,
    previous = 0,
    dirty = true
  document.fonts.ready.then(() => {
    dirty = true
  })
  function launch(id: GameId) {
    active = last = id
    game = games[id](display)
    beep('launch')
    render(0)
  }
  function back() {
    if (active === 'menu') return
    game.release?.()
    active = 'menu'
    game = menu(display, launch, last)
    beep('back')
    render(0)
  }
  function render(dt: number) {
    c.save()
    game.frame(dt)
    c.restore()
    if (active !== 'menu') {
      ribbon(c, 21, 16, 78, 40, '#071021cc')
      text(c, '‹ MENU', 59, 36, 17, ivory)
      if (game.pause && game.mode === 'playing') {
        ribbon(c, 565, 16, 50, 40, '#071021cc')
        for (const x of [581, 592]) box(c, ivory, x, 27, 6, 18)
      }
    }
    source.arcadeRevision = (source.arcadeRevision ?? 0) + 1
    dirty = false
    if (canvas.dataset.game !== active) canvas.dataset.game = active
    if (canvas.dataset.mode !== game.mode) canvas.dataset.mode = game.mode
  }
  function tick(now: number) {
    const elapsed = now - previous
    const fps = game.mode === 'playing' && game.pause ? 60 : 30
    if (elapsed >= 1000 / fps - 1) {
      if (dirty || game.animate !== false) render(Math.min(0.08, elapsed / 1000))
      previous = now
    }
    frame = requestAnimationFrame(tick)
  }
  function blur() {
    pressed = undefined
    game.release?.()
    game.pause?.()
    render(0)
  }
  function key(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const down = event.type === 'keydown'
    if (event.code === 'Escape') {
      if ((active === 'menu' && !event.repeat) || !down) return
      if (!event.repeat) back()
    } else {
      if (
        down &&
        event.target instanceof HTMLElement &&
        event.target !== canvas &&
        event.target.closest('a, button, input, select, textarea, [contenteditable]')
      )
        return
      if (!game.key(event.code, down, event.repeat)) return
    }
    dirty = true
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  let pressed: number | undefined
  function pointer(event: PointerEvent) {
    if (pressed !== undefined && event.pointerId !== pressed) return
    dirty = true
    if (
      event.type === 'pointerup' ||
      event.type === 'pointercancel' ||
      event.type === 'lostpointercapture'
    ) {
      pressed = undefined
      game.release?.()
      return
    }
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const x = ((event.clientX - rect.left) * 640) / rect.width
    const y = ((event.clientY - rect.top) * 480) / rect.height
    if (event.type === 'pointermove') {
      game.drag?.(x, y)
      return
    }
    if (event.button !== 0) return
    pressed = event.pointerId
    if (event.isTrusted) canvas.setPointerCapture(pressed)
    canvas.focus({ preventScroll: true })
    if (active !== 'menu' && y < 67) {
      if (x <= 104) {
        back()
        return
      }
      if (x >= 550 && game.pause && game.mode === 'playing') {
        game.pause()
        return
      }
    }
    game.press(x, y)
  }
  function refocus(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest('.utilities button'))
      canvas.focus({ preventScroll: true })
  }
  const controller = new AbortController()
  const { signal } = controller
  window.addEventListener('blur', blur, { signal })
  document.addEventListener('visibilitychange', blur, { signal })
  window.addEventListener('click', refocus, { signal })
  window.addEventListener('keydown', key, { capture: true, signal })
  window.addEventListener('keyup', key, { capture: true, signal })
  for (const name of [
    'pointerdown',
    'pointerup',
    'pointercancel',
    'pointermove',
    'lostpointercapture',
  ] as const)
    canvas.addEventListener(name, pointer, { signal })
  render(0)
  canvas.focus({ preventScroll: true })
  frame = requestAnimationFrame(tick)
  return () => {
    controller.abort()
    cancelAnimationFrame(frame)
  }
}

export function Arcade({ beep }: { beep: Console['beep'] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef<HTMLSpanElement>(null)
  const sound = useRef(beep)
  useEffect(() => {
    sound.current = beep
  }, [beep])
  useEffect(
    () =>
      mount(
        canvas.current!,
        (name) => sound.current(name),
        (message) => {
          if (live.current) live.current.textContent = message
        },
      ),
    [],
  )
  return (
    <>
      <canvas
        ref={canvas}
        tabIndex={0}
        width={960}
        height={720}
        className="ft-arcade"
        role="application"
        aria-label="FT Arcade. Arrow keys to select, Enter to play. Escape returns to the menu or leaves the arcade."
        aria-describedby="ft-game-status"
      />
      <span id="ft-game-status" className="ft-arcade-live" aria-live="polite" ref={live} />
    </>
  )
}

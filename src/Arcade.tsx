import { useEffect, useRef } from 'react'
import './arcade.css'

const W = 640,
  H = 480,
  WALL = 112,
  Y = 352
const FLIGHT = 0.46,
  REACH = 44,
  STEP = 224
const INK = '#090d0d',
  IVORY = '#f2e9cc',
  AMBER = '#ffa45d'
const STORAGE = 'ft.liftwell.ascent.best'
type Side = 1 | -1
type Spike = { y: number; side: Side }
type Spark = { x: number; y: number; vx: number; vy: number; life: number }
type Mode = 'intro' | 'playing' | 'over' | 'paused'

// Five-column glyphs for the cabinet marquee.
const letters: Record<string, number[]> = {
  L: [24, 24, 24, 24, 24, 24, 31],
  I: [31, 14, 14, 14, 14, 14, 31],
  F: [31, 24, 24, 30, 24, 24, 24],
  T: [31, 14, 14, 14, 14, 14, 14],
  W: [17, 17, 17, 21, 21, 31, 27],
  E: [31, 24, 24, 30, 24, 24, 31],
  G: [15, 24, 24, 27, 25, 25, 15],
  A: [14, 27, 27, 31, 27, 27, 27],
  M: [17, 27, 31, 21, 17, 17, 17],
  O: [14, 27, 27, 27, 27, 27, 14],
  V: [27, 27, 27, 27, 27, 14, 4],
  R: [30, 27, 27, 30, 28, 30, 27],
  P: [30, 27, 27, 30, 24, 24, 24],
  U: [27, 27, 27, 27, 27, 27, 14],
  S: [15, 24, 24, 14, 3, 3, 30],
  D: [30, 27, 27, 27, 27, 27, 30],
}

function mountGame(
  canvas: HTMLCanvasElement,
  beep: (frequency: number) => void,
  announce: (text: string) => void,
) {
  const c = canvas.getContext('2d', { alpha: false })!
  const limitedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  c.scale(canvas.width / W, canvas.height / H)
  let mode: Mode = 'intro',
    best = 0,
    score = 0,
    record = false
  let side: Side = -1,
    flight = 0,
    buffered = false,
    landedAt = -1
  let altitude = 0,
    time = 0,
    gameTime = 0,
    hitAt = 0
  let x = WALL + 15,
    y = Y
  let sparks: Spark[] = [],
    spikes: Spike[] = []
  try {
    best = Number(localStorage.getItem(STORAGE)) || 0
  } catch {
    /* Storage is optional. */
  }

  function burst(amount: number) {
    if (limitedMotion.matches) return
    for (let i = 0; i < amount; i++) {
      sparks.push({
        x,
        y: y + 6,
        vx: (Math.random() - 0.5) * 310,
        vy: Math.random() * -200,
        life: 0.16 + Math.random() * 0.3,
      })
    }
  }

  function jump() {
    burst(6)
    flight = FLIGHT
    buffered = false
    beep(side < 0 ? 590 : 690)
  }

  function input() {
    if (mode === 'paused') {
      mode = 'playing'
      announce('Resumed.')
      return
    }
    if (mode === 'over' && time - hitAt < 0.46) return
    if (mode !== 'playing') {
      side = -1
      x = WALL + 15
      y = Y
      spikes = [
        { y: 200, side: -1 },
        { y: 446, side: 1 },
      ]
      sparks = []
      altitude = score = gameTime = 0
      mode = 'playing'
      announce('Climbing. Jump between the walls to avoid the spikes.')
      jump()
    } else if (!flight) {
      jump()
    } else if (flight < 0.15) {
      buffered = true
    }
  }

  function pause() {
    if (mode !== 'playing') return
    mode = 'paused'
    announce('Paused. Press Space to resume.')
  }

  function update(dt: number) {
    if (mode === 'paused') return
    time += dt
    for (const p of sparks) {
      p.life -= dt
      p.vy += 820 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
    }
    if (sparks.length) sparks = sparks.filter((p) => p.life > 0)
    if (mode !== 'playing') return
    gameTime += dt
    // The fastest climb still leaves a full second between adjacent hazards.
    altitude += Math.min(204, 104 + altitude * 0.017) * dt
    const meters = Math.floor(altitude / 20)
    if (Math.floor(meters / 25) > Math.floor(score / 25)) beep(990)
    score = meters
    if (flight) {
      flight = Math.max(0, flight - dt)
      const p = 1 - flight / FLIGHT
      x = W / 2 + side * (W / 2 - WALL - 15) * (1 - 2 * p)
      y = Y - 4 * REACH * p * (1 - p)
      if (!flight) {
        side = side === 1 ? -1 : 1
        landedAt = gameTime
        burst(9)
        beep(275)
      }
    } else {
      y = Y + Math.sin(gameTime * 19) * 2
    }

    if (spikes[0].y < altitude - 170) spikes.shift()
    const last = spikes[spikes.length - 1]
    if (last.y - altitude < H) {
      const same = altitude > 560 && Math.random() < 0.34
      const nextSide = same ? last.side : last.side === 1 ? -1 : 1
      spikes.push({ y: last.y + STEP + Math.random() * 58, side: nextSide })
    }
    for (const spike of spikes) {
      const dx = spike.side < 0 ? x - WALL : W - WALL - x
      const dy = Math.abs(Y + altitude - spike.y - y)
      // Forgiving hitbox on the climber's torso. The scarf and limbs can graze spikes.
      if (dx >= 48 || dy >= 41 || dx + Math.max(0, dy - 31) * 3 >= 48) continue
      record = score > best
      if (record) {
        best = score
        try {
          localStorage.setItem(STORAGE, String(best))
        } catch {
          /* Keep session best. */
        }
      }
      hitAt = time
      mode = 'over'
      burst(34)
      beep(108)
      announce('Game over. ' + score + ' meters. Best ' + best + '. Press Space to retry.')
      return
    }
    if (!flight && buffered) jump()
  }

  function box(color: string, left: number, top: number, width: number, height: number) {
    c.fillStyle = color
    c.fillRect(Math.round(left), Math.round(top), width, height)
  }

  function line(color: string, width: number, ...points: number[]) {
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }

  function text(value: string, center: number, top: number, size: number, color: string) {
    c.font = '600 ' + size + 'px "IBM Plex Mono", monospace'
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(value, center, top)
  }

  function marquee(value: string, top: number, unit: number) {
    const origin = (W - (value.length * 6 - 1) * unit) / 2
    for (const offset of [4, 0]) {
      value.split('').forEach((glyph, i) => {
        letters[glyph]?.forEach((row, j) => {
          for (let k = 0; k < 5; k++)
            if (row & (16 >> k)) {
              box(offset ? '#95542f' : IVORY, origin + (i * 6 + k) * unit, top + 9 * j + offset, unit, 9)
            }
        })
      })
    }
  }

  function shaft() {
    // Recessed lift doors pass behind the foreground guides at a different speed.
    const shade = '#1d2624',
      beam = '#34403b'
    const travel = altitude * 0.72
    for (let i = -1; i < 2; i++) {
      const level = Math.floor(travel / 298) - i + 1
      const top = Math.round((travel % 298) + i * 298 + 74)
      box(shade, 208, top, 224, 242)
      box('#101614', 214, top + 7, 212, 228)
      box(shade, 318, top + 5, 4, 230)
      box(INK, 272, top + 36, 96, 48)
      text('F' + String(Math.max(level, 0)).padStart(2, '0'), 320, top + 60, 28, beam)
      box(beam, 290, top - 8, 60, 3)
      for (const post of [230, 406]) {
        box(shade, post, top + 20, 3, 206)
        for (let j = 0; j < 5; j++) box(beam, post, top + 33 + 34 * j, 3, 3)
      }
    }
    const rail = Math.round(altitude % 96)
    for (const flip of [false, true]) {
      c.save()
      if (flip) {
        c.translate(W, 0)
        c.scale(-1, 1)
      }
      box(shade, 174, 0, 2, H)
      box(shade, 184, 0, 2, H)
      box('#111815', 0, 0, WALL, H)
      box(shade, 18, 0, 40, H)
      box(beam, 22, 0, 2, H)
      box('#55594d', 74, 0, 4, H)
      box(beam, 92, 0, 8, H)
      box('#b9b8a2', 108, 0, 4, H)
      for (let top = rail - 96; top < H; top += 96) {
        line(beam, 4, 18, top, 60, top + 48, 18, top + 96)
        box(beam, 0, top, 71, 6)
        box('#727568', 60, top + 17, 42, 4)
        box('#727568', 60, top + 26, 42, 4)
        box(INK, 26, top + 15, 11, 26)
        box('#966242', 29, top + 18, 5, 20)
        box(INK, 98, top + 67, 14, 7)
        box(IVORY, 104, top + 66, 8, 2)
      }
      c.restore()
    }
  }

  function hazard({ y: height, side: edge }: Spike) {
    const top = Math.round(Y + altitude - height)
    if (top < -40 || top > H + 40) return
    c.save()
    c.translate(edge < 0 ? WALL : W - WALL, top)
    c.scale(-edge, 1)
    box('#513424', -23, -39, 26, 78)
    box(AMBER, -4, -39, 7, 78)
    for (let i = -32; i < 32; i += 16) line(AMBER, 5, -22, i + 9, -9, i - 1)
    for (let i = -24; i <= 24; i += 24) {
      c.fillStyle = '#704228'
      c.beginPath()
      c.moveTo(2, i - 11)
      c.lineTo(41, i)
      c.lineTo(2, i + 11)
      c.fill()
      line(AMBER, 3, 2, i - 11, 41, i, 2, i + 11)
    }
    c.restore()
  }

  function climber(t: number) {
    c.save()
    c.translate(Math.round(x), Math.round(y))
    const airborne = !!flight
    const run = Math.round(Math.sin(t * 19) * 7)
    const squash = Math.max(0, 1 - (gameTime - landedAt) * 8)
    c.scale(-side * (1 + squash * 0.15), 1 - squash * 0.24)
    if (airborne) {
      if (!limitedMotion.matches) {
        for (let i = 1; i <= 6; i++) {
          const past = 1 - flight / FLIGHT - i / 24
          if (past < 0) break
          const dy = Y - 4 * REACH * past * (1 - past) - y
          box(i < 3 ? '#bd8050' : '#544131', i * -16, dy, 9 - i, 3)
        }
      }
      c.rotate(0.42 * Math.sin((Math.PI * flight) / FLIGHT))
    }
    // Boots and gloved hands alternate their holds along the guide rail.
    line('#c2bca6', 6, 1, 4, 3, 12, -11, airborne ? 20 : 13 - run)
    line(IVORY, 6, 0, 4, -5, 11, -12, airborne ? 7 : 13 + run)
    box(INK, -10, -8, 19, 17)
    box(AMBER, -7, -6, 13, 13)
    box('#9c623e', -8, -2, 5, 9)
    line(IVORY, 5, 0, -4, -7, -5, -12, airborne ? 1 : -7 - run)
    line(IVORY, 5, 6, -4, 9, -1, airborne ? 20 : 2, airborne ? -8 : -3 + run)
    box(INK, -10, -22, 23, 18)
    box(IVORY, -8, -20, 18, 15)
    box(IVORY, -5, -23, 12, 4)
    box(INK, -1, -17, 12, 8)
    box(AMBER, 2, -16, 7, 3)
    box(AMBER, -9, -7, 18, 4)
    if (airborne) {
      line(AMBER, 4, -6, -5, -19, -1, -29, Math.round(Math.sin(t * 32) * 5))
    } else {
      box(AMBER, -8, -4, 4, 11)
    }
    c.restore()
  }

  function overlay(t: number) {
    const start = mode === 'intro',
      lost = mode === 'over'
    c.fillStyle = '#090d0dd6'
    c.fillRect(WALL + 1, 56, W - 2 * WALL - 2, 255)
    marquee(start ? 'LIFTWELL' : lost ? 'GAME OVER' : 'PAUSED', 103, lost ? 7 : 8)
    const subtitle = start ? 'A S C E N T' : lost ? score + ' M' : 'HOLD POSITION'
    line('#976541', 2, 176, 197, 222, 197)
    line('#976541', 2, 418, 197, 464, 197)
    text(subtitle, 320, 197, 24, AMBER)
    const hint = start ? 'Dodge the spikes' : record && lost ? 'New personal best' : 'Jump between walls'
    text(hint, 320, 242, 22, IVORY)
    const action = start ? 'JUMP' : lost ? 'RETRY' : 'RESUME'
    const pulse = limitedMotion.matches ? 0 : Math.sin(t * 4) * 3
    line(AMBER, 4, 154 + pulse, 275, 162 + pulse, 282, 154 + pulse, 289)
    text('TAP / SPACE TO ' + action, 320, 282, 22, AMBER)
    line(AMBER, 4, 486 - pulse, 275, 478 - pulse, 282, 486 - pulse, 289)
  }

  function draw() {
    const t = limitedMotion.matches && mode !== 'playing' ? 0 : time
    box(INK, 0, 0, W, H)
    c.save()
    const elapsed = time - hitAt
    if (mode === 'over' && elapsed < 0.24 && !limitedMotion.matches) {
      c.translate(Math.round(Math.sin(elapsed * 95) * (1 - elapsed / 0.24) * 6), 0)
    }
    shaft()
    if (mode === 'intro') {
      c.save()
      c.setLineDash([7, 8])
      c.lineDashOffset = -t * 42
      c.strokeStyle = '#acaa93'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(x + 21, y)
      c.quadraticCurveTo(W / 2, Y - 75, W - WALL - 35, Y)
      c.stroke()
      c.restore()
      line(IVORY, 3, 477, Y - 15, 496, Y + 1, 471, Y + 6)
    } else {
      for (const spike of spikes) hazard(spike)
    }
    if (mode !== 'over') climber(mode === 'intro' ? t * 0.35 : gameTime)
    for (const p of sparks) box(p.life > 0.22 ? IVORY : AMBER, p.x, p.y, 4, 4)
    c.restore()

    box(INK, 0, 0, W, 56)
    box('#514f43', 0, 54, W, 2)
    line(AMBER, 4, 57, 34, 66, 24, 75, 34)
    text(String(score).padStart(4, '0') + ' M', 150, 29, 26, IVORY)
    text('BEST', 425, 29, 21, AMBER)
    text(String(best).padStart(4, '0') + ' M', 532, 29, 24, IVORY)
    for (let i = -1; i <= 1; i++) box('#636453', 317 + 10 * i, 23, 4, 12)
    if (mode === 'intro' || mode === 'paused' || (mode === 'over' && elapsed >= 0.42)) overlay(t)
    if (mode === 'intro') {
      hazard({ y: 123, side: -1 })
      hazard({ y: -68, side: 1 })
    }
  }

  let frame = 0
  let previous = performance.now()
  let debt = 0
  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const idle = mode === 'intro' || mode === 'paused' || (mode === 'over' && time - hitAt > 0.5)
    if (idle && now - previous < 32) return
    debt += Math.min(0.08, (now - previous) / 1000)
    previous = now
    // Fixed, small steps keep collisions consistent on phones and high-refresh displays.
    while (debt >= 1 / 120) {
      update(1 / 120)
      debt -= 1 / 120
    }
    draw()
  }
  draw()
  frame = requestAnimationFrame(tick)
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', pause)
  return {
    input,
    destroy() {
      cancelAnimationFrame(frame)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', pause)
    },
  }
}

export function Arcade({ beep }: { beep: (freq: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef<HTMLSpanElement>(null)
  const game = useRef<ReturnType<typeof mountGame> | null>(null)
  const sound = useRef(beep)
  useEffect(() => {
    sound.current = beep
  }, [beep])

  useEffect(() => {
    const screen = canvas.current!
    const instance = mountGame(
      screen,
      (freq) => sound.current(freq),
      (status) => {
        if (live.current) live.current.textContent = status
      },
    )
    game.current = instance
    screen.parentElement?.focus({ preventScroll: true })
    return () => {
      game.current = null
      instance.destroy()
    }
  }, [])

  return (
    <button
      className="ft-arcade"
      type="button"
      aria-label="Liftwell Ascent. Tap or press Space to jump between walls and avoid the spikes."
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        event.currentTarget.focus({ preventScroll: true })
        game.current?.input()
      }}
      onClick={(event) => {
        if (event.detail === 0) game.current?.input()
      }}
      onKeyDown={(event) => {
        if (event.code !== 'Space' && event.key !== 'Enter') return
        event.preventDefault()
        event.stopPropagation()
        if (!event.repeat) game.current?.input()
      }}
    >
      <canvas aria-hidden="true" ref={canvas} width={1280} height={960} />
      <span className="ft-arcade-live" aria-live="polite" ref={live} />
    </button>
  )
}

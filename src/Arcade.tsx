import { useEffect, useRef, useState } from 'react'
import { Pause } from 'lucide-react'
import './arcade.css'

const W = 640,
  H = 480,
  WALL = 88,
  Y = 340
const FLIGHT = 0.48,
  REACH = 56
const INK = '#080f1b',
  IVORY = '#fff3d3',
  AMBER = '#ffad66',
  ICE = '#82f8f1'
const STORAGE = 'ft.liftwell.ascent.best'
type Side = 1 | -1
type Spike = { at: number; side: Side; shard: number; broken?: boolean }
type Spark = { x: number; y: number; vx: number; vy: number; life: number; color: string }
type Mode = 'intro' | 'playing' | 'over' | 'paused'
type Context = CanvasRenderingContext2D

const letters: Record<string, number[]> = {
  L: [24, 24, 24, 24, 24, 24, 31],
  I: [31, 14, 14, 14, 14, 14, 31],
  F: [31, 24, 24, 30, 24, 24, 24],
  T: [31, 6, 6, 6, 6, 6, 6],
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

function rectangle(c: Context, color: string, x: number, y: number, width: number, height: number) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), width, height)
}
function polygon(c: Context, color: string, ...v: number[]) {
  c.beginPath()
  c.moveTo(v[0], v[1])
  for (let i = 2; i < v.length; i += 2) c.lineTo(v[i], v[i + 1])
  c.fillStyle = color
  c.fill()
}
function glow(c: Context, x: number, y: number, r: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = light
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

// Paint the skyline and ironwork once at pixel-art resolution. The three planes
// move independently during the climb, including a slow rise above the city.
function scenery() {
  let seed = 2398
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  function layer(w: number, h: number) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    return canvas.getContext('2d')!
  }
  const sky = layer(320, 240)
  const gradient = sky.createLinearGradient(0, 0, 0, 210)
  gradient.addColorStop(0, '#09101f')
  gradient.addColorStop(0.36, '#183450')
  gradient.addColorStop(0.6, '#376584')
  gradient.addColorStop(0.76, '#ae8081')
  gradient.addColorStop(0.84, '#e69a74')
  gradient.addColorStop(1, '#212d48')
  sky.fillStyle = gradient
  sky.fillRect(0, 0, 320, 240)
  for (let i = 0; i < 165; i++) {
    rectangle(sky, i % 7 ? '#a3d9fc55' : IVORY, random() * 320, random() * 136, 1, 1)
  }
  glow(sky, 213, 119, 75, '#fcad7799')
  for (let y = -27; y <= 27; y++) {
    const half = Math.round(Math.sqrt(27 * 27 - y * y))
    rectangle(sky, y < 5 ? '#ffebc3' : '#ffd5aa', 213 - half, 119 + y, half * 2, 1)
  }
  for (let i = 0; i < 54; i++) {
    const x = random() * 330,
      y = 77 + random() * 83
    for (let j = 0; j < 7; j++) {
      rectangle(
        sky,
        j === 6 ? '#ffba893c' : '#382d4b21',
        x - random() * 40,
        y + j * 0.75,
        Math.ceil(random() * 52),
        1,
      )
    }
  }
  const town = layer(320, 240)
  for (let k = 0; k < 3; k++) {
    const shade = ['#4a4961', '#242e48', '#101d32'][k]
    for (let x = 0; x < 320; ) {
      const width = 6 + Math.floor(random() * 17)
      const y = 166 + k * 21 - Math.round(random() * 29 + Math.abs(x - 160) * random() * 0.27)
      rectangle(town, shade, x, y, width, 240 - y)
      rectangle(town, shade, x + 2, y - 3, Math.floor(width * 0.6), 3)
      rectangle(town, '#0a102431', x, y, Math.floor(width * 0.3), 240 - y)
      if (random() > 0.56) {
        const tip = y - 7 - Math.round(random() * 18)
        rectangle(town, shade, x + 5, tip, 1, y - tip)
        rectangle(town, '#ff876e', x + 5, tip, 1, 1)
      }
      for (let row = y + 3; row < 240; row += 4) {
        for (let col = x + 2; col < x + width - 1; col += 3) {
          if (random() < 0.32)
            rectangle(town, random() < 0.65 ? '#ffbb817a' : '#84bac77f', col, row, 1, 2)
        }
      }
      x += width + Math.floor(random() * 3)
    }
  }
  const rail = layer(44, 112)
  const box = rectangle.bind(null, rail)
  box('#091322', 0, 0, 44, 112)
  box('#21304a', 3, 0, 10, 112)
  box('#31445a', 6, 0, 1, 112)
  box('#0c1625', 8, 0, 3, 112)
  box('#172437', 16, 0, 6, 112)
  box('#3e5668', 21, 0, 1, 112)
  box('#283e51', 27, 0, 2, 112)
  box('#405b76', 34, 0, 5, 112)
  box('#111e33', 35, 0, 3, 112)
  box('#4d7388', 41, 0, 3, 112)
  box('#94afbb', 43, 0, 1, 112)
  for (let i = 0; i < 4; i++) {
    const top = 28 * i
    polygon(rail, '#0a1221', 0, top, 4, top, 29, top + 28, 20, top + 28, 0, top + 7)
    box('#0a1423', 0, top + 20, 34, 8)
    box('#354760', 0, top + 20, 34, 1)
    box('#192738', 0, top + 21, 26, 4)
    box('#73899a', 20, top + 22, 2, 1)
    box('#243952', 38, top + 8, 6, 5)
    box('#74a2b4', 40, top + 8, 4, 1)
  }
  box('#0e1926', 14, 6, 22, 33)
  box('#3b4d5f', 14, 6, 22, 1)
  for (let j = 0; j < 5; j++) {
    box('#26374b', 16, 9 + j * 3, 14, 1)
    box('#060e19', 16, 10 + j * 3, 14, 1)
  }
  glow(rail, 30, 30, 14, '#ff8b5280')
  box('#ffd598', 26, 30, 6, 1)
  box('#e59354', 26, 31, 6, 1)
  box('#94a8ab', 42, 62, 2, 16)
  return { sky: sky.canvas, town: town.canvas, rail: rail.canvas }
}

function mountGame(
  canvas: HTMLCanvasElement,
  beep: (id: number) => void,
  announce: (message: string) => void,
  setMode: (mode: Mode) => void,
) {
  const c = canvas.getContext('2d', { alpha: false })!
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  c.scale(canvas.width / W, canvas.height / H)
  c.imageSmoothingEnabled = false
  const world = scenery()
  const box = rectangle.bind(null, c)
  const poly = polygon.bind(null, c)
  let mode: Mode = 'intro',
    best = 0,
    score = 0,
    record = false
  let side: Side = -1,
    flight = 0,
    queued = false,
    landed = -1
  let altitude = 0,
    time = 0,
    played = 0,
    hit = -1,
    charge = 0,
    pickups = 0
  let notice = '',
    noticeAt = -3,
    shieldAt = -3
  let x = WALL + 17,
    y = Y
  let sparks: Spark[] = [],
    spikes: Spike[] = []
  try {
    best = Math.max(0, Number(localStorage.getItem(STORAGE)) || 0)
  } catch {
    /* private browsing */
  }

  function change(next: Mode, message: string) {
    mode = next
    setMode(next)
    announce(message)
  }

  function burst(amount: number, color: string, px = x, py = y) {
    if (reduced.matches) return
    for (let i = 0; i < amount; i++) {
      sparks.push({
        x: px,
        y: py,
        color: i % 3 ? color : IVORY,
        vx: (Math.random() - 0.5) * 350,
        vy: Math.random() * -233,
        life: 0.16 + Math.random() * 0.36,
      })
    }
  }

  function jump() {
    burst(8, AMBER, x, y + 9)
    flight = FLIGHT
    queued = false
    beep(side < 0 ? 590 : 690)
  }

  function input() {
    if (mode === 'paused') {
      change('playing', 'Resumed.')
      return
    }
    if (mode === 'over' && time - hit < 0.44) return
    if (mode !== 'playing') {
      side = -1
      x = WALL + 17
      y = Y
      spikes = [
        { at: 174, side: -1, shard: 82 },
        { at: 410, side: 1, shard: 362 },
        { at: 645, side: -1, shard: 597 },
      ]
      sparks = []
      altitude = score = played = charge = pickups = 0
      landed = noticeAt = shieldAt = -3
      change('playing', 'Climbing. Dodge the spikes. Collect three crystals for a shield.')
      jump()
    } else if (!flight) jump()
    else if (flight < 0.15) queued = true
  }
  function pause() {
    if (mode === 'playing') change('paused', 'Paused. Press Space to resume.')
  }
  function notify(message: string) {
    notice = message
    noticeAt = played
    announce(message)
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
    played += dt
    altitude += Math.min(218, 108 + altitude * 0.021) * dt
    const meters = Math.floor(altitude / 20)
    if (Math.floor(meters / 50) > Math.floor(score / 50) && played - noticeAt > 1) notify(meters + ' M')
    score = meters
    if (flight) {
      flight = Math.max(0, flight - dt)
      const p = 1 - flight / FLIGHT
      x = W / 2 + side * (W / 2 - WALL - 17) * (1 - 2 * p)
      y = Y - 4 * REACH * p * (1 - p)
      if (!flight) {
        side = side === 1 ? -1 : 1
        landed = played
        burst(8, AMBER)
        beep(275)
      }
    } else y = Y + Math.sin(played * 19) * 2
    if (spikes[0].at < altitude - 175) spikes.shift()
    const last = spikes[spikes.length - 1]
    if (last.at - altitude < H) {
      const same = altitude > 320 && Math.random() < 0.36
      const nextSide = same ? last.side : last.side === 1 ? -1 : 1
      const at = last.at + 216 + Math.random() * 52
      spikes.push({ at, side: nextSide, shard: at - 28 - Math.random() * 27 })
    }
    for (const spike of spikes) {
      // A well-timed dodge passes through the crystal at the apex of the arc.
      if (spike.shard && Math.abs(x - 320) < 32 && Math.abs(Y + altitude - spike.shard - y) < 32) {
        spike.shard = 0
        pickups++
        burst(18, ICE)
        if (charge < 3 && ++charge === 3) {
          notify('SHIELD ONLINE')
          beep(990)
        } else beep(720)
      }
      const dx = spike.side < 0 ? x - WALL : W - WALL - x
      const dy = Math.abs(Y + altitude - spike.at - y)
      if (spike.broken || dx >= 48 || dy >= 42 || dx + Math.max(0, dy - 30) * 3 >= 48) continue
      if (charge === 3) {
        charge = 0
        spike.broken = true
        shieldAt = played
        notify('SHIELD USED')
        burst(36, ICE)
        beep(275)
        continue
      }
      record = score > best
      if (record) {
        best = score
        try {
          localStorage.setItem(STORAGE, String(best))
        } catch {
          /* session best */
        }
      }
      hit = time
      burst(42, '#ff764a')
      beep(108)
      change('over', 'Game over. ' + score + ' meters. Best ' + best + '. Press Space to retry.')
      return
    }
    if (!flight && queued) jump()
  }

  function line(color: string, width: number, ...pts: number[]) {
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function text(value: string, cx: number, cy: number, size: number, color = IVORY) {
    c.font = 'bold ' + size + 'px Plex, monospace'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(value, cx, cy)
  }
  function fade(start: number, end: number, color: string) {
    const gradient = c.createLinearGradient(0, start, 0, end)
    gradient.addColorStop(0, '#050a1500')
    gradient.addColorStop(1, color)
    c.fillStyle = gradient
    c.fillRect(0, Math.min(start, end), W, Math.abs(end - start))
  }
  function marquee(value: string, top: number) {
    const step = value.length > 8 ? 7.4 : 8.65
    c.save()
    c.translate(320, top)
    c.transform(1, 0, -0.128, 1, 4, 0)
    for (const offset of [8, 4, 0]) {
      const color = offset === 8 ? '#080f1b' : offset === 4 ? '#ad6245' : IVORY
      const origin = (-(value.length * 6 - 1) * step) / 2
      value.split('').forEach((glyph, i) => {
        letters[glyph]?.forEach((row, j) => {
          for (let k = 0; k < 5; k++) {
            if (row & (16 >> k))
              box(color, origin + (i * 6 + k) * step, j * 11 + offset, Math.ceil(step), 11)
          }
        })
      })
    }
    c.restore()
  }
  function shaft(t: number) {
    const shift = Math.min(115, altitude * 0.052)
    c.drawImage(world.sky, 0, 0, W, H)
    c.drawImage(world.town, 0, Math.round(shift), W, H)
    // The elevator guide cables frame the changing skyline.
    for (const mirror of [false, true]) {
      c.save()
      if (mirror) {
        c.translate(W, 0)
        c.scale(-1, 1)
      }
      const off = Math.round((altitude * 0.48) % 296)
      for (let top = off - 296; top < H; top += 296) {
        poly('#132239a0', 80, top, 165, top + 46, 165, top + 53, 80, top + 17)
        box('#1b2c46', 88, top + 43, 85, 9)
        box('#45637a', 88, top + 43, 85, 2)
        box('#131e33', 124, top + 32, 27, 23)
        box('#6a8690', 129, top + 36, 17, 2)
        box('#384c61', 129, top + 41, 17, 2)
      }
      box('#15243bc0', 164, 0, 3, H)
      box('#112036ab', 172, 0, 1, H)
      box('#24374eaa', 179, 0, 2, H)
      const rail = Math.round(altitude % 224)
      for (let top = rail - 224; top < H; top += 224) c.drawImage(world.rail, 0, top, WALL, 224)
      c.restore()
    }
    if (!reduced.matches) {
      for (let i = 0; i < 48; i++) {
        const top = (i * 61 + altitude * 0.38 + t * (19 + (i % 19))) % H
        box(i % 7 ? '#e0f4ff55' : '#ffefbee6', WALL + ((i * 139) % 459) + Math.sin(t + i) * 6, top, 2, 2)
      }
    }
    fade(315, H, '#040917ed')
  }

  function hazard(edge: Side, top: number) {
    if (top < -42 || top > H + 42) return
    c.save()
    c.translate(edge < 0 ? WALL : W - WALL, Math.round(top))
    c.scale(-edge, 1)
    glow(c, 18, 0, 65, '#ff44265c')
    box(INK, -30, -43, 39, 86)
    box('#733542', -26, -39, 30, 78)
    box('#f05341', -5, -40, 9, 80)
    for (let i = -32; i <= 24; i += 16) line('#160f20', 8, -26, i + 9, -7, i - 1)
    for (let i = -24; i <= 24; i += 24) {
      poly('#170e20', 3, i - 14, 49, i, 3, i + 14)
      poly('#ff8052', 4, i - 10, 43, i, 4, i + 10)
      poly('#a93736', 4, i + 1, 43, i, 4, i + 10)
      line('#ffdab0', 2.5, 5, i - 10, 42, i)
    }
    box('#ffcb85', -4, -39, 3, 78)
    for (const q of [-35, 32]) box('#e9a475', -23, q, 4, 4)
    c.restore()
  }

  function crystal(cx: number, cy: number, size: number, active = true) {
    c.save()
    c.translate(cx, cy)
    c.scale(size, size)
    if (active) glow(c, 0, 0, 44, '#33fcffaa')
    poly(INK, -15, 0, 0, -20, 15, 0, 0, 20)
    poly(active ? '#10d3cf' : '#425567', -12, 0, 0, -16, 12, 0, 0, 16)
    poly(active ? '#eaffff' : '#10213b', -10, 0, 0, -13, 10, 0, 0, 13)
    if (active) poly('#49ebe7', 0, -11, 9, 0, 0, 12)
    c.restore()
  }

  function climber(t: number) {
    const run = Math.round(Math.sin(t * 19) * 8)
    const squash = Math.max(0, 1 - (played - landed) * 8)
    c.save()
    c.translate(Math.round(x), Math.round(y))
    c.scale(-side * (1 + squash * 0.16), 1 - squash * 0.22)
    if (charge === 3 || played - shieldAt < 0.35) {
      const progress = charge === 3 ? 0 : (played - shieldAt) / 0.35
      c.save()
      c.globalAlpha = 1 - progress
      c.beginPath()
      c.arc(0, 0, 36 + progress * 54, 0, 2 * Math.PI)
      c.fillStyle = '#60f3f426'
      c.fill()
      c.strokeStyle = ICE
      c.lineWidth = 2
      c.stroke()
      c.restore()
    }
    if (flight) c.rotate(0.35 * Math.sin((Math.PI * flight) / FLIGHT))
    // Work boots, handholds and the orange scarf move on separate cycles.
    const leg = (front: boolean, knee: number, foot: number) => {
      const offset = front ? -2 : 4
      line(INK, 10, offset, 3, knee, 13, -13, foot)
      line(front ? '#c1e0e2' : '#62869a', 6, offset, 3, knee, 13, -13, foot)
      box(INK, -17, foot - 4, 7, 10)
      box('#91b0ba', -16, foot - 3, 3, 6)
    }
    leg(false, 5, flight ? 22 : 14 - run)
    leg(true, -4, flight ? 8 : 14 + run)
    line(INK, 10, 6, -5, 12, -1, flight ? 21 : 1, flight ? -9 : -4 + run)
    line('#91b6c8', 6, 6, -5, 12, -1, flight ? 21 : 1, flight ? -9 : -4 + run)
    box(INK, -11, -10, 22, 20)
    box('#d3ddd9', -8, -6, 16, 13)
    box('#627e94', -8, 2, 16, 4)
    box('#ff7542', 3, -4, 4, 5)
    line(INK, 10, -2, -5, -10, -2, -14, flight ? 3 : -8 - run)
    line(IVORY, 6, -2, -5, -10, -2, -14, flight ? 3 : -8 - run)
    box(INK, -13, -25, 27, 20)
    box(INK, -9, -29, 19, 6)
    box('#9ebac1', -11, -23, 22, 16)
    box(IVORY, -8, -26, 17, 15)
    box(IVORY, -4, -23, 16, 13)
    box('#112033', -3, -21, 18, 10)
    box('#ff8d3c', 0, -19, 13, 5)
    box('#fff0a3', 6, -19, 6, 3)
    box('#2e485b', -12, -19, 5, 8)
    box('#ff6a37', -10, -9, 21, 5)
    box('#ffbe67', -5, -9, 15, 2)
    if (flight) {
      const flutter = Math.sin(t * 34) * 5
      line('#b13a2c', 7, -8, -6, -23, -1, -37, flutter, -54, 5 - flutter)
      line('#fe7735', 4, -9, -7, -23, -3, -37, flutter - 2, -54, 3 - flutter)
    } else line('#fb6530', 5, -6, -6, 4, 10, Math.sin(t * 9) * 5, 25)
    c.restore()
  }

  function hud() {
    fade(92, 0, '#040912f5')
    line(AMBER, 4, 26, 36, 35, 25, 44, 36)
    text(String(score).padStart(4, '0') + ' M', 113, 32, 26)
    for (let i = 0; i < 3; i++) crystal(281 + i * 32, 31, 0.74, i < charge)
    text('BEST', 421, 32, 16, AMBER)
    text(String(best).padStart(4, '0') + ' M', 514, 32, 21)
    if (played - noticeAt < 1.25) {
      c.save()
      c.globalAlpha = Math.min(1, (1.25 - (played - noticeAt)) * 4)
      text(notice, 320, 441, 22, ICE)
      c.restore()
    } else if (score < 18) {
      text(score < 9 ? 'Jump to dodge the spikes' : '3 crystals = 1 shield', 320, 441, 22)
    }
  }
  function overlay(t: number) {
    const intro = mode === 'intro',
      over = mode === 'over'
    if (intro) {
      hazard(-1, 203)
      hazard(1, 409)
      c.save()
      c.setLineDash([5, 9])
      c.lineDashOffset = -t * 34
      c.strokeStyle = '#fff5dcba'
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(x + 28, Y - 8)
      c.quadraticCurveTo(320, Y - 106, 522, Y)
      c.stroke()
      c.restore()
      line(IVORY, 3, 507, Y - 18, 522, Y, 501, Y + 3)
      crystal(320, Y - REACH + Math.sin(t * 3) * 3, 1.1)
      marquee('LIFTWELL', 54)
      text('A S C E N T', 320, 167, 25, AMBER)
      for (const x of [169, 423]) {
        for (let i = 0; i < 3; i++) box(AMBER, x + i * 6, 161 + i * 5, 48 - i * 12, 2)
      }
    } else {
      box('#040916bf', 0, 0, W, H)
      marquee(over ? 'GAME OVER' : 'PAUSED', 94)
      text(score + ' M', 320, 235, 48)
      text(record && over ? 'NEW PERSONAL BEST' : 'BEST  ' + best + ' M', 320, 286, 22, AMBER)
      crystal(292, 333, 0.8)
      text('× ' + pickups, 343, 334, 22, ICE)
    }
    fade(340, H, '#060c18')
    const label = intro ? 'JUMP' : over ? 'RETRY' : 'RESUME'
    const push = Math.sin(t * 3.4) * 3
    const margin = intro ? 166 : 147
    line(AMBER, 4, margin + push, 413, margin + 9 + push, 421, margin + push, 429)
    text('TAP / SPACE TO ' + label, 320, 422, 23)
    line(AMBER, 4, W - margin - push, 413, W - margin - 9 - push, 421, W - margin - push, 429)
  }

  function draw() {
    const t = reduced.matches ? 0 : time
    const elapsed = time - hit
    c.save()
    if (mode === 'over' && elapsed < 0.2 && !reduced.matches) {
      c.translate(Math.round(Math.sin(elapsed * 95) * (1 - elapsed / 0.2) * 5), 0)
    }
    shaft(t)
    for (const spike of spikes) {
      if (!spike.broken) hazard(spike.side, Y + altitude - spike.at)
      const cy = Y + altitude - spike.shard + Math.sin(t * 3) * 2
      if (mode === 'playing' && spike.shard && cy > 50 && cy < 375) {
        c.save()
        c.globalAlpha = Math.min(1, (cy - 50) / 50, (375 - cy) / 48)
        crystal(320, cy, 1)
        c.restore()
      }
    }
    if (mode !== 'over') climber(mode === 'intro' ? t * 0.33 : played)
    for (const p of sparks) box(p.color, p.x, p.y, p.life < 0.11 ? 2 : 4, 3)
    c.restore()
    if (mode === 'intro' || mode === 'paused' || (mode === 'over' && elapsed >= 0.42)) overlay(t)
    else hud()
  }

  let frame = 0,
    previous = performance.now(),
    debt = 0
  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const idle = mode === 'intro' || mode === 'paused' || (mode === 'over' && time - hit > 0.5)
    if (idle && now - previous < 33) return
    debt += Math.min(0.08, (now - previous) / 1000)
    previous = now
    // Fixed integration keeps collision windows independent of the display refresh rate.
    while (debt >= 1 / 120) {
      update(1 / 120)
      debt -= 1 / 120
    }
    draw()
  }
  function key(e: KeyboardEvent) {
    if (e.code !== 'KeyP' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
    if (mode === 'paused') input()
    else pause()
  }
  // Pointer interactions with the sound and fullscreen switches shouldn't steal
  // Space from the game. Tab navigation still keeps normal button semantics.
  function restoreFocus(e: MouseEvent) {
    if (e.detail > 0 && e.target instanceof Element && e.target.closest('.utilities button')) {
      canvas.parentElement?.focus({ preventScroll: true })
    }
  }
  draw()
  frame = requestAnimationFrame(tick)
  window.addEventListener('blur', pause)
  window.addEventListener('keydown', key)
  window.addEventListener('click', restoreFocus)
  document.addEventListener('visibilitychange', pause)
  return {
    input,
    pause,
    destroy() {
      cancelAnimationFrame(frame)
      window.removeEventListener('blur', pause)
      window.removeEventListener('keydown', key)
      window.removeEventListener('click', restoreFocus)
      document.removeEventListener('visibilitychange', pause)
    },
  }
}

export function Arcade({ beep }: { beep: (freq: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const live = useRef<HTMLSpanElement>(null)
  const game = useRef<ReturnType<typeof mountGame> | null>(null)
  const sound = useRef(beep)
  const [mode, setMode] = useState<Mode>('intro')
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
      setMode,
    )
    game.current = instance
    screen.parentElement?.focus({ preventScroll: true })
    return () => {
      game.current = null
      instance.destroy()
    }
  }, [])

  return (
    <>
      <button
        className="ft-arcade"
        type="button"
        data-mode={mode}
        aria-label="Liftwell Ascent. Tap or press Space to jump between walls and avoid the spikes. Collect three crystals for a shield. P pauses."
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
      {mode === 'playing' && (
        <button
          className="ft-pause"
          type="button"
          aria-label="Pause game"
          aria-keyshortcuts="P"
          onClick={() => {
            game.current?.pause()
            canvas.current?.parentElement?.focus({ preventScroll: true })
          }}
        >
          <Pause size={18} fill="currentColor" />
        </button>
      )}
    </>
  )
}

import {
  type Console,
  type Game,
  box,
  clamp,
  fade,
  gold,
  ink,
  ivory,
  keySelect,
  loadScore,
  poly,
  ribbon,
  saveScore,
  teal,
  text,
} from './display'
import { logo } from './menu'
import { road } from './road'

const STORAGE = 'ft.circuit.1km.best'
const finish = 1000
const format = (n: number) => n.toFixed(2) + ' s'
type Mode = 'intro' | 'playing' | 'paused' | 'over'

export function race({ c, beep, announce, reduced }: Console): Game {
  const scene = road(c)
  const keys = new Set<string>()
  let mode: Mode = 'intro',
    best = loadScore(STORAGE)
  let x = 0,
    steer = 0,
    touch = 0,
    speed = 0,
    distance = 0,
    time = 0,
    cooldown = 0,
    overtake = 0,
    passedAt = -1,
    preview = 0
  let traffic: { z: number; lane: number; color: number; passed: boolean }[] = []
  announce(
    'Night Circuit. Tap to start, then hold the left or right side to steer, or use arrows or A and D. Avoid traffic for the fastest kilometre. P pauses.',
  )
  function toggle() {
    if (mode === 'playing') return
    if (mode !== 'paused') {
      distance = time = x = steer = speed = touch = cooldown = overtake = 0
      passedAt = -1
      // Same starting grid on every attempt for comparable personal records.
      traffic = [0, 1, -1, 0, 1, -1, 1, 0, 1, 0, -1, 1, 0].map((lane, i) => ({
        z: 55 + i * 45,
        lane: lane * 182,
        color: (i % 3) + 1,
        passed: false,
      }))
    }
    mode = 'playing'
    beep('launch')
    announce('Go! Hold left or right to steer.')
  }
  function pause() {
    keys.clear()
    touch = 0
    if (mode !== 'playing') return
    mode = 'paused'
    beep('back')
    announce('Paused. Tap or press Space to resume.')
  }
  function update(dt: number) {
    if (mode === 'intro' && !reduced.matches) preview += dt
    if (mode !== 'playing') return
    time += dt
    cooldown = Math.max(0, cooldown - dt)
    const left = keys.has('ArrowLeft') || keys.has('KeyA')
    const right = keys.has('ArrowRight') || keys.has('KeyD')
    const input = touch || Number(right) - Number(left)
    steer += (input - steer) * (1 - Math.exp(-15 * dt))
    x = clamp(x + steer * 406 * dt, -229, 229)
    speed = clamp(speed + dt * (Math.abs(x) > 215 ? -29 : 19), 0, 60)
    if (Math.abs(x) > 215) speed = Math.max(speed, 24)
    const step = Math.min(finish - distance, speed * dt)
    distance += step
    for (const car of traffic) {
      car.z += 20 * dt - step
      if (car.passed || car.z > 5) continue
      if (car.z >= -5 && Math.abs(x - car.lane) < 121 && !cooldown) {
        car.passed = true
        car.z = -18
        speed = Math.max(20, speed * 0.36)
        cooldown = 0.86
        beep('crash')
        announce('Bump. Speed down.')
      } else if (car.z < -5) {
        car.passed = true
        overtake++
        passedAt = time
        beep(car.lane < x ? 'passLeft' : 'passRight')
      }
    }
    if (distance >= finish) {
      mode = 'over'
      if (!best || time < best) {
        best = time
        saveScore(STORAGE, best)
      }
      announce('Finish in ' + format(time) + '. Best ' + format(best) + '. Tap to retry.')
      beep('win')
    }
  }
  function frame(dt: number) {
    update(dt)
    const intro = mode === 'intro'
    const position = intro ? preview * 15 : distance
    const curve = Math.sin(position * 0.015 + 0.4) * 155 + Math.sin(position * 0.026) * 42
    scene.scenery(position, curve)
    if (intro) {
      scene.traffic(47, 182, curve, 1)
      scene.traffic(19, -182, curve, 3)
    }
    for (let i = traffic.length - 1; i >= 0; i--) {
      const car = traffic[i]
      if (car.z > 290 || car.z < -5) continue
      scene.traffic(car.z, car.lane, curve, car.color)
    }
    scene.driver(x, steer)
    for (const car of traffic)
      if (car.z < -5 && car.z > -17) scene.traffic(car.z, car.lane, curve, car.color)
    fade(c, 0, 0, 640, 94, '#0a0c23', '#0a0c2300')
    fade(c, 0, 354, 640, 126, '#0a0e2200', '#0a0e22')
    if (mode === 'playing') {
      text(c, Math.floor(distance) + ' M', 166, 36, 23, ivory)
      text(c, time.toFixed(2), 320, 36, 24, gold)
      text(c, Math.round(speed * 3.6) + ' KM/H', 467, 36, 22)
      box(c, '#9a88af', 121, 60, 398, 4)
      box(c, gold, 121, 60, (398 * distance) / finish, 4)
      const offroad = Math.abs(x) > 215
      if (cooldown > 0.24 || offroad) {
        ribbon(c, 230, 83, 180, 37, '#120e23bb')
        text(c, offroad ? 'OFF ROAD' : 'BUMP!', 320, 102, 24, gold, 'center', 'display')
      }
      for (const side of [-1, 1]) {
        const cx = 320 + side * 238
        const color = side * steer > 0.2 ? gold : ivory
        for (const d of [0, 19]) {
          const px = cx + side * d
          poly(
            c,
            color,
            px,
            405,
            px + side * 18,
            423,
            px,
            441,
            px - side * 10,
            441,
            px + side * 8,
            423,
            px - side * 10,
            405,
          )
        }
      }
      const passed = time - passedAt < 0.52
      text(
        c,
        time < 4 && !passed ? 'HOLD TO STEER' : overtake + ' PASSED',
        320,
        426,
        22,
        passed ? teal : ivory,
      )
      return
    }
    box(c, '#0a0e2244', 0, 0, 640, 480)
    const paused = mode === 'paused'
    logo(c, intro ? 'NIGHT CIRCUIT' : paused ? 'PAUSED' : 'FINISH', 320, 112, intro ? 60 : 75)
    ribbon(c, 146, 156, 348, 42, '#0a0e22dc')
    text(c, intro ? '1 KM  /  TIME TRIAL' : format(time) + '  /  ' + overtake + ' PASSED', 320, 178, 21)
    if (best) text(c, 'BEST  ' + format(best), 320, 224, 22, teal)
    ribbon(c, 170, 350, 300, 51, gold)
    text(
      c,
      intro ? 'START RACE' : paused ? 'RESUME' : 'RACE AGAIN',
      320,
      378,
      30,
      ink,
      'center',
      'display',
    )
    text(c, 'HOLD  ←  →  OR SCREEN SIDES TO STEER', 320, 431, 19)
  }
  return {
    get mode() {
      return mode
    },
    get animate() {
      return mode === 'playing' || (mode === 'intro' && !reduced.matches)
    },
    frame,
    pause,
    press(px) {
      if (mode === 'playing') touch = px < 320 ? -1 : 1
      else toggle()
    },
    drag(px) {
      if (touch) touch = px < 320 ? -1 : 1
    },
    release() {
      touch = 0
    },
    key(code, down, repeat) {
      if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)) {
        if (down) keys.add(code)
        else keys.delete(code)
        return true
      }
      if (keySelect(code) || code === 'KeyP') {
        if (down && !repeat) {
          if (mode === 'playing') pause()
          else toggle()
        }
        return true
      }
      return false
    },
  }
}

import {
  type Console,
  type Context,
  type Game,
  arrow,
  box,
  fade,
  gold,
  ink,
  ivory,
  keySelect,
  poly,
  ribbon,
  text,
} from './display'
import { road } from './road'

const entries = [
  ['liftwell', 'LIFTWELL'],
  ['race', 'NIGHT CIRCUIT'],
  ['blackjack', 'BLACKJACK'],
] as const
export type GameId = (typeof entries)[number][0]

export function logo(c: Context, title: string, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.transform(1, 0, -0.1, 1, 0, 0)
  c.font = 'italic 900 ' + size + 'px "Arial Black",Arial,sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.letterSpacing = -size * 0.046 + 'px'
  const gradient = c.createLinearGradient(0, -size * 0.4, 0, size * 0.34)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.5, '#fff2cd')
  gradient.addColorStop(0.51, '#ffaf46')
  gradient.addColorStop(1, '#f8651d')
  c.lineWidth = 5
  c.strokeStyle = ink
  c.strokeText(title, -2, 4)
  c.fillStyle = '#91252a'
  c.fillText(title, -1, 4)
  c.fillStyle = gradient
  c.fillText(title, 0, 0)
  c.restore()
}

export function menu(
  { c, beep, announce, reduced }: Console,
  launch: (id: GameId) => void,
  selected: GameId,
): Game {
  const touch = matchMedia('(pointer: coarse)')
  const scene = road(c)
  let time = 0,
    picked = -1,
    index = entries.findIndex((e) => e[0] === selected)
  announce(
    'FT Arcade. Select with arrows and Enter, or use 1 for Liftwell Ascent, 2 for Night Circuit, 3 for Blackjack. Escape returns to the studio.',
  )
  function pick(i: number) {
    if (i < 0 || i === index) return
    index = i
    picked = time
    announce(entries[index][1])
    beep('hover')
  }
  function hit(x: number, y: number) {
    if (x < 52 || x > 397 || y < 191 || y >= 383) return -1
    return Math.floor((y - 191) / 64)
  }
  return {
    mode: 'select',
    get animate() {
      return !reduced.matches
    },
    frame(dt) {
      if (!reduced.matches) time += dt
      const bend = -108 + Math.sin(time * 0.62) * 65
      scene.scenery(18 * time, bend)

      scene.driver(166 + Math.sin(time * 1.2) * 10, 0, 368, 1.39)
      fade(c, 0, 0, 560, 480, '#0c1027e8', '#0c102700', true)
      fade(c, 0, 340, 640, 140, '#0a0e2200', '#0a0e22')
      for (let i = 0; i < 3; i++)
        ribbon(c, 90 + i * 12, 55, 15, 16, i === 2 ? ivory : i === 1 ? gold : '#ff6732')
      text(c, 'SELECT GAME', 143, 64, 18, ivory, 'left')
      logo(c, 'FT ARCADE', 267, 126, 72)
      for (let i = 0; i < 3; i++) {
        const y = 194 + i * 64,
          x = 75 - i * 10
        const active = i === index
        ribbon(c, x, y, 318, 55, active ? gold : '#121729ee')
        if (active) {
          poly(c, ivory, x + 8, y, x + 318, y, x + 317, y + 4, x + 7, y + 4)
          poly(c, '#ff7033', x + 4, y + 29, x + 314, y + 29, x + 310, y + 55, x, y + 55)
          const tip = reduced.matches ? x : x - 12 * Math.max(0, 1 - (time - picked) / 0.18) ** 2
          poly(c, ivory, tip - 16, y + 17, tip - 4, y + 27, tip - 19, y + 37)
        }
        text(c, '0' + (i + 1), x + 35, y + 29, 20, active ? ink : gold)
        box(c, active ? '#91252a' : '#695e69', x + 57, y + 13, 2, 29)
        text(c, entries[i][1], x + 73, y + 30, 25, active ? ink : ivory, 'left', 'display')
      }
      box(c, '#ffb44d9f', 45, 408, 550, 1)
      text(
        c,
        touch.matches ? 'TAP A GAME TO PLAY' : '↑ ↓  SELECT   /   ENTER  PLAY   /   ESC  EXIT',
        320,
        435,
        18,
      )
    },
    drag(x, y) {
      pick(hit(x, y))
    },
    press(x, y) {
      const i = hit(x, y)
      if (i >= 0) launch(entries[i][0])
    },
    key(code, down, repeat) {
      const direct = ['Digit1', 'Digit2', 'Digit3'].indexOf(code)
      if (!keySelect(code) && !arrow(code) && direct < 0) return false
      if (down && !repeat) {
        if (arrow(code)) pick((index + arrow(code) + 3) % 3)
        else launch(entries[direct >= 0 ? direct : index][0])
      }
      return true
    },
  }
}

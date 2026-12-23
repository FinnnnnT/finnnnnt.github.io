import type { Cue } from '../sound'

export type Context = CanvasRenderingContext2D
export type Console = {
  c: Context
  beep: (id: Cue) => void
  announce: (s: string) => void
  reduced: MediaQueryList
}
export interface Game {
  readonly mode: string
  readonly animate?: boolean
  frame: (dt: number) => void
  press: (x: number, y: number) => void
  drag?: (x: number, y: number) => void
  release?: () => void
  key: (code: string, down: boolean, repeat: boolean) => boolean
  pause?: () => void
}
export const ivory = '#fff4d6',
  gold = '#ffb44d',
  ink = '#111123',
  teal = '#8be7db'
export function box(c: Context, fill: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = fill
  c.fillRect(x, y, w, h)
}
export function poly(c: Context, fill: string, ...points: number[]) {
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.fillStyle = fill
  c.fill()
}
export function text(
  c: Context,
  t: string,
  x: number,
  y: number,
  size: number,
  color = ivory,
  align: CanvasTextAlign = 'center',
  style: 'display' | 'mono' | 'serif' = 'mono',
) {
  c.fillStyle = color
  c.textBaseline = 'middle'
  c.textAlign = align
  c.font =
    (style === 'display' ? 'italic 900 ' : style === 'serif' ? 'bold ' : '500 ') +
    size +
    'px ' +
    (style === 'display'
      ? '"Arial Black",Arial,sans-serif'
      : style === 'serif'
        ? 'Georgia,serif'
        : 'Plex,monospace')
  c.fillText(t, x, y)
}
export function fade(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  from: string,
  to: string,
  horizontal = false,
) {
  const g = c.createLinearGradient(x, y, horizontal ? x + w : x, horizontal ? y : y + h)
  g.addColorStop(0, from)
  g.addColorStop(1, to)
  c.fillStyle = g
  c.fillRect(x, y, w, h)
}
export function layer(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
export function glow(c: Context, x: number, y: number, r: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = light
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
export function keySelect(code: string) {
  return code === 'Space' || code === 'Enter' || code === 'NumpadEnter'
}
export function arrow(code: string) {
  if (code === 'ArrowLeft' || code === 'ArrowUp') return -1
  if (code === 'ArrowRight' || code === 'ArrowDown') return 1
  return 0
}
export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
export function ribbon(c: Context, x: number, y: number, w: number, h: number, fill: string) {
  poly(c, fill, x + 8, y, x + w, y, x + w - 8, y + h, x, y + h)
}
export function loadScore(key: string, initial = 0) {
  try {
    const saved = localStorage.getItem(key)
    if (saved !== null && Number.isFinite(+saved)) return Math.max(+saved, 0)
  } catch {
    /* Private mode */
  }
  return initial
}
export function saveScore(key: string, value: number) {
  try {
    localStorage.setItem(key, String(value))
  } catch {
    /* Session-only score */
  }
}

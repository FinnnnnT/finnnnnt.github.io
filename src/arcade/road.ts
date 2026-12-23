import { type Context, box, fade, glow, ivory, layer, poly, teal } from './display'

// Reuse the distant, pixel-drawn layers as the camera pans with the bends.
function mountains() {
  const c = layer(420, 96)
  let state = 762
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647
  fade(c, 0, 0, 420, 60, '#121336', '#ab5667')
  fade(c, 0, 60, 420, 36, '#ab5667', '#ffa467')
  for (let k = 0; k < 80; k++)
    box(c, '#ffe3d2a0', Math.floor(rand() * 420), Math.floor(rand() * 42), 1, 1)
  glow(c, 278, 57, 74, '#ff8941f5')
  for (let y = -26; y <= 26; y++) {
    const w = Math.round(Math.sqrt(26 * 26 - y * y))
    if (y < 2 || y % 4) box(c, y < 1 ? '#fff6ba' : '#ffcd75', 278 - w, 57 + y, w * 2, 1)
  }
  for (let j = 0; j < 40; j++)
    box(
      c,
      '#fda58144',
      Math.floor(rand() * 420),
      Math.floor(rand() * 50) + 19,
      Math.floor(rand() * 43),
      1,
    )
  for (let i = 0; i < 3; i++) {
    const shade = ['#a45067', '#5e365c', '#221f43'][i]
    for (let x = 0; x < 420; x++) {
      const ridge = 60 + i * 10 + Math.sin(x * 0.035 + i) * 11 + Math.cos(x * 0.1 + i) * 3 + rand() * 3
      box(c, shade, x, Math.floor(ridge), 1, 96)
    }
  }
  for (let x = 0; x < 420; ) {
    const w = 3 + Math.floor(rand() * 8)
    const y = 86 - Math.floor(rand() * (10 + 10 * Math.sin(x * 0.061)))
    box(c, '#171934', x, y, w, 35)
    box(c, '#834063', x, y, w, 1)
    if (rand() < 0.19) {
      box(c, '#1a1b3c', x + 1, y - 7, 1, 8)
      box(c, '#ff5134', x + 1, y - 7, 1, 1)
    }
    for (let k = y + 2; k < 96; k += 3)
      for (let j = 0; j < w - 1; j += 2)
        if (rand() > 0.62) box(c, rand() > 0.4 ? '#f8a175' : '#9cabc3', x + j, k, 1, 1)
    x += w
  }
  return c.canvas
}

const paints = [
  ['#f73a24', '#9c1528', '#ff993c'],
  ['#37c5d6', '#235895', '#97fffc'],
  ['#ffb035', '#ce3d25', '#fff5a6'],
  ['#dbe8eb', '#657298', '#ffffff'],
]
// Sprites are drawn once at pixel resolution. The contact point is bottom-centre.
function car([paint, shade, glint]: string[]) {
  const c = layer(118, 48)
  const b = box.bind(null, c)
  const p = poly.bind(null, c)
  const dark = '#0e0d1f'
  p('#0a091ab0', 0, 44, 25, 40, 93, 40, 118, 44, 100, 48, 18, 48)
  b(dark, 21, 28, 13, 18)
  b(dark, 84, 28, 13, 18)
  p(shade, 20, 39, 18, 22, 29, 14, 39, 4, 46, 3, 72, 3, 79, 4, 89, 14, 100, 22, 98, 39)
  p(paint, 18, 22, 29, 13, 38, 3, 80, 3, 89, 13, 100, 22)
  p(glint, 30, 13, 38, 3, 80, 3, 88, 13, 79, 5, 39, 5)
  p(dark, 30, 15, 40, 5, 78, 5, 88, 15)
  p('#714264', 38, 12, 41, 6, 78, 6, 81, 12)
  p('#f69b75', 63, 6, 78, 6, 80, 9)
  for (let j = 0; j < 4; j++) b(dark, 38 - j * 2, 8 + j * 2, 42 + j * 4, 1)
  b(paint, 17, 14, 9, 3)
  b(paint, 92, 14, 9, 3)
  b(glint, 19, 20, 80, 2)
  b(dark, 24, 23, 70, 10)
  b(dark, 22, 11, 74, 3)
  b(glint, 22, 11, 74, 1)
  b(dark, 30, 14, 3, 6)
  b(dark, 85, 14, 3, 6)
  for (const x of [25, 74]) {
    glow(c, x + 9, 26, 20, '#ff3318e0')
    b('#ff3321', x, 24, 19, 6)
    b('#ffbc5d', x, 24, 19, 2)
    b('#fff8c2', x, 24, 19, 1)
    b(dark, x + 7, 24, 1, 6)
    b(dark, x + 9, 24, 1, 6)
    b('#fd7b32', x - 3, 33, 25, 1)
  }
  b('#3d273e', 22, 35, 74, 6)
  b(dark, 27, 37, 64, 5)
  b('#fbe5bd', 52, 31, 14, 6)
  b('#302738', 54, 33, 9, 2)
  for (const x of [28, 35, 77, 84]) {
    b('#8c7083', x, 38, 6, 4)
    b(dark, x + 1, 39, 4, 2)
  }
  return c.canvas
}

export function road(c: Context) {
  const sky = mountains()
  const fleet = paints.map(car)
  const horizon = 169
  const focal = 38
  const height = 208
  function vehicle(x: number, y: number, s: number, color: number) {
    c.drawImage(fleet[color], x - 100 * s, y - 40 * s * 2, 200 * s, 80 * s)
  }
  function scenery(distance: number, curve: number) {
    c.drawImage(sky, -100 + curve * 0.28, -22, 840, 192)
    // Paint the road in screen-space bands, using inverse depth for world markings.
    for (let y = horizon; y < 480; y += 2) {
      const s = (y - horizon + 1) / height
      const segment = Math.floor((distance + focal / s - focal) / 4)
      const x = 320 + curve * (1 - s) ** 2
      const w = 284 * s
      box(c, segment % 2 ? '#242443' : '#20213d', 0, y, 640, 2)
      box(c, segment % 2 ? '#404059' : '#3d3c56', x - w, y, w * 2, 2)
      for (const side of [-1, 1]) {
        const edge = x + w * side
        const rail = x + w * side * 1.13
        box(c, segment % 2 ? '#ff4d26' : '#ffefdc', edge, y, side * w * 0.105, 2)
        box(c, '#f2aec1', edge, y, -side * w * 0.022, 2)
        box(c, '#1c1c34', rail, y, side * w * 0.16, 2)
        box(c, '#c8867c', rail, y, side * w * 0.032, 2)
        if (segment % 3 === 0) box(c, '#f9dbbc', x + w * 0.32 * side, y, side * w * 0.02, 2)
      }
    }
    fade(c, 0, horizon, 640, 61, '#e8755777', '#e8755700')
    // Receding streetlights are occluded in depth order.
    for (let n = 14; n >= 0; n--) {
      const s = focal / (focal + 22 * n - (distance % 22))
      const y = horizon + s * height
      const center = 320 + curve * (1 - s) ** 2
      for (const side of [-1, 1]) {
        const x = center + side * 334 * s
        box(c, '#141327', x - 4 * s, y - 257 * s, 8 * s, 257 * s)
        box(c, '#ff8b6e', x - 3 * s, y - 257 * s, 2 * s, 257 * s)
        poly(
          c,
          '#141327',
          x,
          y - 249 * s,
          x,
          y - 257 * s,
          x - side * 34 * s,
          y - 270 * s,
          x - side * 71 * s,
          y - 270 * s,
          x - side * 71 * s,
          y - 263 * s,
          x - side * 34 * s,
          y - 263 * s,
        )
        box(c, '#ff7738', x - 8 * s, y - 44 * s, 16 * s, 29 * s)
        box(c, ivory, x - 8 * s, y - 44 * s, 16 * s, 6 * s)
        glow(c, x - side * 55 * s, y - 263 * s, 54 * s, '#ff8546bb')
        box(c, ivory, x - side * 38 * s, y - 265 * s, -side * 34 * s, 6 * s)
      }
    }
  }
  function traffic(z: number, lane: number, curve: number, color: number) {
    const s = focal / (focal + z)
    vehicle(320 + curve * (1 - s) ** 2 + lane * s, horizon + height * s, s, color)
  }
  function driver(x: number, steer: number, y = 377, scale = 1) {
    c.save()
    c.translate(320 + x, y)
    c.scale(scale, scale)
    c.rotate(0.028 * steer)
    glow(c, -51, 11, 53, '#fa361665')
    glow(c, 51, 11, 53, '#fa361665')
    vehicle(0, 0, 1, 0)
    c.restore()
  }
  return { scenery, traffic, driver }
}

import { useEffect, useRef, useLayoutEffect, type PointerEvent } from 'react'
import { cue } from './sound'
import './book.css'

const width = 1280
const height = 820
const half = width / 2
const pad = 104
const clamp = (n: number) => Math.max(0, Math.min(1, n))

// Each spread uses one existing widescreen artwork. The left page picks out
// details as individual ink panels. No scans or extra remote images are needed.
function print(image: HTMLImageElement, second: boolean) {
  const sheet = document.createElement('canvas')
  sheet.width = width
  sheet.height = height
  const c = sheet.getContext('2d')!
  c.fillStyle = '#eee9d9'
  c.fillRect(0, 0, width, height)
  function panel(
    x: number,
    y: number,
    w: number,
    h: number,
    cx: number,
    cy: number,
    extent: number,
    mono = false,
  ) {
    const sw = extent * image.naturalWidth
    const sh = (sw * h) / w
    const left = Math.max(0, Math.min(image.naturalWidth - sw, image.naturalWidth * cx - sw / 2))
    const top = Math.max(0, Math.min(image.naturalHeight - sh, image.naturalHeight * cy - sh / 2))
    c.save()
    c.fillStyle = '#141414'
    c.fillRect(x - 3, y - 3, w + 6, h + 6)
    if (mono) c.filter = 'grayscale(1) contrast(1.5) brightness(1.22)'
    c.drawImage(image, left, top, sw, sh, x, y, w, h)
    c.restore()
  }
  if (second) {
    panel(40, 42, 264, 350, 0.098, 0.23, 0.2, true)
    panel(326, 42, 264, 350, 0.9, 0.26, 0.22, true)
    panel(40, 414, 264, 360, 0.109, 0.805, 0.21, true)
    panel(326, 414, 264, 360, 0.91, 0.805, 0.224, true)
    panel(662, 24, 594, 772, 0.5, 0.5, 0.43)
  } else {
    panel(40, 42, 548, 236, 0.728, 0.653, 0.452, true)
    panel(40, 301, 238, 473, 0.91, 0.5, 0.25, true)
    panel(302, 301, 286, 473, 0.628, 0.39, 0.272, true)
    panel(662, 24, 594, 772, 0.757, 0.5, 0.43)
  }
  // Paper depth at the gutter, a little bounced light along the fold.
  const ink = c.createLinearGradient(0, 0, width, 0)
  for (const [x, color] of [
    [0, '#331b0924'],
    [0.05, '#ffffff06'],
    [0.37, '#fff1cf12'],
    [0.475, '#2d190838'],
    [0.5, '#180d04a1'],
    [0.51, '#140b0466'],
    [0.58, '#1f120800'],
    [0.83, '#fff5c808'],
    [1, '#391f111c'],
  ] as const)
    ink.addColorStop(x, color)
  c.fillStyle = ink
  c.fillRect(0, 0, width, height)
  return sheet
}

// Bend an inextensible sheet around its spine. Integrate the changing tangent
// along the paper, project each strip, and sample the back when it turns away.
function draw(c: CanvasRenderingContext2D, pages: HTMLCanvasElement[], t: number) {
  c.clearRect(0, -pad, width, height + pad * 2)
  if (t <= 0 || t >= 1) {
    c.drawImage(pages[t === 0 ? 0 : 1], 0, 0)
    return
  }
  c.drawImage(pages[0], 0, 0, half, height, 0, 0, half, height)
  c.drawImage(pages[1], half, 0, half, height, half, 0, half, height)
  const angle = t * Math.PI,
    lift = Math.sin(angle)
  const shadow = c.createLinearGradient(0, 0, width, 0)
  const edge = 0.5 + 0.44 * Math.cos(angle)
  shadow.addColorStop(Math.max(0, edge - 0.31), 'transparent')
  shadow.addColorStop(edge, 'rgba(12,8,3,' + 0.42 * lift + ')')
  shadow.addColorStop(Math.min(1, edge + 0.31), 'transparent')
  c.fillStyle = shadow
  c.fillRect(0, 0, width, height)
  const strips = 256,
    dx = half / strips
  let x = 0,
    z = 0,
    previous = half
  for (let i = 0; i < strips; i++) {
    const u = (i + 0.5) / strips
    const a = angle + lift * (u - 0.4) * 1.26
    x += dx * Math.cos(a)
    z += dx * Math.sin(a)
    const scale = 1 / (1 - z / 3560)
    const right = half + x * scale
    const front = right > previous
    const start = Math.min(previous, right)
    const w = Math.abs(right - previous) + 0.8
    const h = height * scale
    const y = (height - h) * 0.5
    const sx = front ? half + i * dx : half - (i + 1) * dx
    c.drawImage(pages[front ? 0 : 1], sx, 0, dx, height, start, y, w, h)
    const shade = lift * (0.45 * Math.pow(Math.sin(a), 4) - 0.08)
    c.fillStyle = shade > 0 ? 'rgba(25,12,3,' + shade + ')' : 'rgba(255,249,226,' + -shade + ')'
    c.fillRect(start, y, w, h)
    previous = right
  }
}

export function MangaBook({
  page,
  change,
  picks,
}: {
  page: number
  change: (index: number) => void
  picks: readonly (readonly [string, string])[]
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const pages = useRef<HTMLCanvasElement[]>([])
  const progress = useRef(page)
  const frame = useRef(0)
  const drag = useRef<{ start: number; from: number; width: number; moved: boolean } | null>(null)
  const preventClick = useRef(false)
  const reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches
  function render(value: number) {
    progress.current = value
    const canvas = ref.current?.querySelector('canvas')
    if (!canvas || pages.current.length < 2) return
    const c = canvas.getContext('2d')!
    c.setTransform(1, 0, 0, 1, 0, pad)
    draw(c, pages.current, value)
  }
  function settle(target: number) {
    cancelAnimationFrame(frame.current)
    const from = progress.current
    if (reduced() || from === target) return render(target)
    const start = performance.now()
    const duration = 260 + 494 * Math.abs(target - from)
    function turn(now: number) {
      const t = clamp((now - start) / duration)
      render(from + (target - from) * (t * t * (3 - 2 * t)))
      if (t < 1) frame.current = requestAnimationFrame(turn)
    }
    frame.current = requestAnimationFrame(turn)
  }
  useEffect(() => {
    let live = true
    const images = Array.from(ref.current!.querySelectorAll('img'))
    Promise.all(images.map((img) => img.decode()))
      .then(() => {
        if (!live) return
        pages.current = images.map((img, i) => print(img, i === 1))
        render(progress.current)
        ref.current!.classList.add('bound')
      })
      .catch(() => {
        /* Keep the source art visible if decoding isn't available. */
      })
    return () => {
      live = false
      cancelAnimationFrame(frame.current)
    }
  }, [])
  useLayoutEffect(() => {
    if (progress.current !== page) cue('book')
    settle(page)
  }, [page])
  function release(e: PointerEvent<HTMLButtonElement>, cancel = false) {
    const held = drag.current
    if (!held || !e.isPrimary) return
    drag.current = null
    if (!held.moved || cancel) {
      settle(page)
      return
    }
    preventClick.current = true
    const distance = (held.start - e.clientX) / held.width
    const next = Math.abs(distance) > 0.12 ? (distance > 0 ? 1 : 0) : page
    if (next === page) settle(page)
    else change(next)
  }
  return (
    <button
      ref={ref}
      className="paper-book"
      data-art={picks[page][1]}
      aria-label={'Turn page to ' + picks[1 - page][0]}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return
        e.stopPropagation()
        preventClick.current = false
        drag.current = {
          start: e.clientX,
          width: e.currentTarget.clientWidth,
          from: progress.current,
          moved: false,
        }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const held = drag.current
        if (!held || !e.isPrimary) return
        const delta = held.start - e.clientX
        if (!held.moved && Math.abs(delta) < 6) return
        held.moved = true
        cancelAnimationFrame(frame.current)
        if (!reduced())
          frame.current = requestAnimationFrame(() =>
            render(clamp(held.from + delta / (held.width * 0.76))),
          )
      }}
      onPointerUp={(e) => release(e)}
      onPointerCancel={(e) => release(e, true)}
      onClick={(e) => {
        if (!preventClick.current || !e.detail) change(1 - page)
      }}
    >
      {picks.map(([, id], i) => (
        <img key={id} draggable={false} src={'about/' + id + '.webp'} alt="" hidden={page !== i} />
      ))}
      <canvas aria-hidden="true" width={width} height={height + 2 * pad} />
      <i aria-hidden="true" />
    </button>
  )
}

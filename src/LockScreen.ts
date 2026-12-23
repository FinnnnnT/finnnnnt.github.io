import { CanvasTexture, SRGBColorSpace } from 'three'

// Sample the supplied silhouette on a 52-column grid. The dither and stepped
// phosphor colours are drawn at CRT resolution, never over the page itself.
function crest(source: HTMLImageElement) {
  const sprite = document.createElement('canvas')
  const w = (sprite.width = 52),
    h = (sprite.height = 52)
  const c = sprite.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(source, 0, 0, w, h)
  const pixels = c.getImageData(0, 0, w, h).data
  const ink = (x: number, y: number) =>
    x >= 0 && x < w && y >= 0 && y < h && pixels[(x + y * w) * 4] < 148
  c.clearRect(0, 0, w, h)
  const palette = ['#ffe6a9', '#ffc675', '#ff9f4e', '#f17936', '#c95829']
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!ink(x, y)) continue
      const band = (y + 0.14 * x + ((x + y) % 2) * 3) / 14
      const color = !ink(x, y - 1) || !ink(x - 1, y) ? 0 : !ink(x, y + 1) ? 4 : Math.floor(band)
      c.fillStyle = palette[Math.min(4, color)]
      c.fillRect(x, y, 1, 1)
    }
  }
  return sprite
}

// Wide lettering, drawn on a 100-unit cap height.
function wordmark(c: CanvasRenderingContext2D) {
  const letters: Record<string, [number, string]> = {
    F: [110, 'M0 0H110V24H31V42H101V65H31V100H0Z'],
    I: [31, 'M0 0H31V100H0Z'],
    N: [127, 'M0 100V0H39L98 63V0H127V100H89L29 36V100Z'],
    T: [119, 'M0 0H119V25H75V100H44V25H0Z'],
    A: [141, 'M0 100L53 0H89L141 100H107L99 83H42L34 100ZM53 61H88L70 25Z'],
    G: [
      128,
      'M126 35H94Q93 24 78 24H49Q31 24 31 40V61Q31 76 49 76H81Q98 76 98 63H62V44H128V64Q128 100 91 100H38Q0 100 0 63V37Q0 0 39 0H89Q126 0 126 35Z',
    ],
    ' ': [29, ''],
  }
  const line = Array.from('FINN TANG', (x) => letters[x])
  const width = line.reduce((sum, l) => sum + l[0] + 9, -9)
  c.save()
  c.translate(108, 367)
  c.scale(936 / width, 1.04)
  c.fillStyle = '#fff2d6'
  c.shadowBlur = 12
  c.shadowColor = '#ffd9a058'
  for (const [advance, path] of line) {
    c.fill(new Path2D(path), 'evenodd')
    c.translate(advance + 9, 0)
  }
  c.restore()
}

export function lockScreen() {
  const screen = document.createElement('canvas')
  screen.width = 1152
  screen.height = 864
  const c = screen.getContext('2d')!
  const texture = new CanvasTexture(screen)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  let badge: HTMLCanvasElement | undefined,
    lastSecond = -1,
    disposed = false
  const img = new Image()
  img.src = 'crest.jpg'
  const ready = Promise.allSettled([
    img.decode().then(() => {
      badge = crest(img)
    }),
    document.fonts.load('500 38px Plex'),
  ]).then(() => {
    if (!disposed) update(true)
  })
  const back = c.createRadialGradient(576, 350, 30, 576, 432, 670)
  back.addColorStop(0, '#191d19')
  back.addColorStop(1, '#060e0f')
  function dial() {
    c.save()
    c.fillStyle = back
    c.fillRect(0, 0, 1152, 864)
    c.imageSmoothingEnabled = false
    if (badge) {
      c.shadowColor = '#ff843451'
      c.shadowBlur = 17
      c.drawImage(badge, 446, 74, 260, 260)
    }
    wordmark(c)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.shadowBlur = 6
    c.shadowColor = '#ffdfa164'
    c.fillStyle = '#f5e9ce'
    c.font = '500 35px Plex,monospace'
    c.letterSpacing = '4px'
    c.fillText('GAME & INDUSTRIAL DESIGNER', 578, 535)
    c.fillStyle = '#bca987'
    c.fillRect(290, 626, 136, 3)
    c.fillRect(726, 626, 136, 3)
    c.fillStyle = '#ffa555'
    c.shadowColor = '#ff782980'
    c.font = '500 36px Plex,monospace'
    c.letterSpacing = '2px'
    c.fillText('EXPLORE WORK', 600, 742)
    c.fill(new Path2D('M416 726L440 741L416 756Z'))
    c.restore()
  }
  function update(force = false) {
    const second = Math.floor(Date.now() / 1000)
    if (second === lastSecond && !force) return
    lastSecond = second
    const date = new Date(second * 1000)
    const clock = [date.getHours(), date.getMinutes(), date.getSeconds()]
      .map((v) => String(v).padStart(2, '0'))
      .join(':')
    c.save()
    // Only the digits change when returning from a project or ticking at idle.
    if (force) dial()
    c.fillStyle = back
    c.fillRect(430, 582, 292, 90)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.letterSpacing = '4px'
    c.shadowBlur = 6
    c.shadowColor = '#ffdfa164'
    c.font = '500 44px Plex,monospace'
    c.fillStyle = '#fff0cf'
    c.fillText(clock, 578, 628)
    c.restore()
    texture.needsUpdate = true
  }
  update(true)
  return {
    texture,
    ready,
    update,
    dispose: () => {
      disposed = true
      texture.dispose()
    },
  }
}

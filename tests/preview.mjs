import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'

const url = new URL('#featured', process.env.SITE || 'http://127.0.0.1:5173/').href
const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width: 402, height: 694 },
    hasTouch: true,
    isMobile: true,
  })
  p.setDefaultTimeout(18000)
  p.on('pageerror', (err) => errors.push(err.message))
  const video = p.locator('.world video')
  const prompt = p.locator('.world .preview-action')
  const tapKey = (key) => p.tap('.world [data-key=' + key + ']')
  async function open() {
    await p.goto(url)
    await p.waitForSelector('.world[data-ready=true]')
    await p.waitForSelector('#boot', { state: 'detached' })
  }
  async function playing(id) {
    await p.waitForSelector('.reel h1[data-name=' + id + ']')
    await p.waitForFunction((slug) => {
      const v = document.querySelector('.world video')
      return v?.currentSrc.includes('/loops/' + slug + '.mp4') && !v.paused && v.readyState >= 2
    }, id)
    const start = await video.evaluate((v) => v.currentTime)
    await p.waitForFunction((time) => {
      const v = document.querySelector('.world video')
      return !v.paused && v.currentTime >= time + 0.2
    }, start)
  }
  // A progressing media clock can still produce a solid colour on the CRT.
  // Read the rendered glass, excluding the controls, bezel and desk.
  async function checkSignal() {
    await p.waitForFunction(
      () => {
        const src = document.querySelector('.world canvas')
        const sample = document.createElement('canvas')
        const ctx = sample.getContext('2d')
        ctx.drawImage(
          src,
          src.width * 0.19,
          src.height * 0.17,
          src.width * 0.61,
          src.height * 0.24,
          0,
          0,
          100,
          80,
        )
        const pixels = ctx.getImageData(0, 0, 100, 80).data
        let lo = 255,
          hi = 0
        for (let i = 1; i < pixels.length; i += 4) {
          lo = Math.min(lo, pixels[i])
          hi = Math.max(hi, pixels[i])
        }
        return hi - lo > 65
      },
      undefined,
      { polling: 300 },
    )
  }
  const stopped = () => p.waitForFunction(() => document.querySelector('.world video')?.paused)

  await open()
  await playing('liftwell')
  await checkSignal()
  assert.ok(await video.evaluate((v) => v.muted && v.playsInline && v.loop))
  const original = await video.elementHandle()
  await tapKey('next')
  await playing('zhulong')
  await checkSignal()
  await tapKey('previous')
  await playing('liftwell')
  await video.evaluate((v) => v.pause())
  await prompt.tap()
  await playing('liftwell')
  await tapKey('power')
  await p.waitForSelector('.world[data-power=off]')
  await stopped()
  await tapKey('power')
  await p.waitForSelector('.world[data-power=on]')
  await playing('liftwell')
  for (const [channel, id] of [
    [3, 'realityeater'],
    [4, 'monolith'],
    [5, 'tinyescape'],
    [6, 'tidebound'],
    [9, 'shmupformer'],
    [10, 'familyboard'],
  ]) {
    await p
      .locator('.tuner button')
      .nth(channel - 1)
      .tap()
    await playing(id)
    await checkSignal()
  }
  assert.ok(await video.evaluate((v, first) => v === first, original), 'Reuse the inline player')
  // A previous export kept advancing the clock over one frozen frame after 12 seconds.
  async function frame(time) {
    await video.evaluate((v, at) => (v.currentTime = at), time)
    await p.waitForFunction(() => !document.querySelector('.world video').seeking)
    return video.evaluate((v) => {
      const canvas = document.createElement('canvas')
      canvas.width = 64
      canvas.height = 36
      canvas.getContext('2d').drawImage(v, 0, 0, 64, 36)
      return canvas.toDataURL()
    })
  }
  assert.ok((await frame(16)) !== (await frame(27)), 'FamilyBoard should change after 12s')
  await p.locator('.tuner button').nth(6).tap()
  await p.waitForSelector('.reel h1[data-name=pleaseactnormal]')
  await stopped()
  assert.equal(await prompt.isVisible(), false)
  await p.evaluate(() => {
    const dial = document.querySelectorAll('.tuner button')
    for (const i of [3, 4, 7, 1, 14, 5, 2, 9, 8]) dial[i].click()
  })
  await playing('shmupformer')
  await p.tap('.reel .studio-return')
  await p.waitForSelector('.world.studio')

  // Emulate a browser rejecting automatic playback until a real tap reaches the page.
  await p.addInitScript(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let tapped = false
    document.addEventListener(
      'pointerup',
      (e) => {
        if (e.isTrusted) tapped = true
      },
      true,
    )
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (tapped) return play.call(this)
      return Promise.reject(new DOMException('Tap required', 'NotAllowedError'))
    }
  })
  for (const mode of ['no-preference', 'reduce']) {
    await p.emulateMedia({ reducedMotion: mode })
    await p.goto('about:blank')
    await open()
    await prompt.waitFor()
    await stopped()
    await prompt.tap()
    await playing('liftwell')
    await prompt.waitFor({ state: 'hidden' })
  }
  await p.goto('about:blank')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...args)
    }
  })
  await p.goto(url)
  await p.waitForSelector('.world[data-failed=true]', { state: 'attached' })
  await p.waitForSelector('.still-scene video[controls]')
  await p.locator('.tuner button').nth(8).tap()
  await p.locator('.still-scene video').evaluate((v) => v.play())
  await p.waitForFunction(() => document.querySelector('.still-scene video').currentTime > 0.2)
  await p.tap('.reel .button')
  await p.waitForSelector('.case .film video')
  await p.waitForFunction(() => !document.querySelector('.case .film video').paused)
  await p.tap('[aria-label="Pause preview"]')
  await p.tap('[aria-label="Play preview"]')
  await p.waitForFunction(() => !document.querySelector('.case .film video').paused)
  assert.deepEqual(errors, [])
  console.log(
    'Mobile CRT passed: 8 clips, panel keys, studio return, blocked autoplay and reduced motion',
  )
} finally {
  await browser.close()
}

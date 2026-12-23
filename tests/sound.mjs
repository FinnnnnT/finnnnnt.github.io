import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(18000)
  await p.addInitScript(() => {
    // Observe the native graph without replacing playback or the browser clock.
    const log = (window.soundLog = { contexts: [], notes: 0, effects: [], pauses: 0 })
    window.AudioContext = class extends AudioContext {
      constructor(...args) {
        super(...args)
        log.contexts.push(this)
        this.addEventListener('statechange', () => {
          if (this.state !== 'running') log.pauses++
        })
      }
    }
    const samples = new Map()
    const note = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      if (this.context === log.contexts[0]) log.notes++
      return note.apply(this, args)
    }
    const play = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (!samples.has(this.buffer)) samples.set(this.buffer, samples.size)
      // Support both individual files and clips within a shared audio sprite.
      log.effects.push([samples.get(this.buffer), args[1] ?? 0])
      return play.apply(this, args)
    }
  })
  const button = p.locator('button.sound:visible').first()
  const effects = () => p.evaluate(() => window.soundLog.effects)
  async function checkRoute(route) {
    await p.waitForSelector('.mode-' + route + ' button.sound[aria-pressed=true]')
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    const status = await p.evaluate(() => soundLog.contexts.map((ctx) => ctx.state))
    assert.deepEqual(status, ['running'], route)
  }
  await p.goto(new URL('#studio', base).href)
  await p.waitForSelector('.world[data-ready=true]')
  await p.waitForSelector('#boot', { state: 'detached' })
  assert.equal(await button.getAttribute('aria-pressed'), 'false')
  await button.click()
  await p.waitForFunction(() => soundLog.notes && soundLog.contexts[0].state === 'running')
  const initial = await effects()
  await p.mouse.move(260, 636)
  await p.waitForSelector('.world[data-hover^=tape]')
  await p.click('nav a[href="#about"]')
  await checkRoute('about')
  // Wait for a new musical phrase on About, beyond the notes scheduled in Studio.
  const notes = await p.evaluate(() => soundLog.notes)
  await p.waitForFunction((count) => soundLog.notes > count, notes)
  await p.click('nav a[href="#work"]')
  await checkRoute('work')
  await p.click('.items a[href="#project/liftwell"]')
  await checkRoute('project')
  await p.click('nav a[href="#contact"]')
  await checkRoute('contact')
  await p.goto(new URL('#featured', base).href)
  await p.waitForSelector('.world.featured[data-ready=true]')
  await checkRoute('featured')
  assert.deepEqual(await effects(), initial, 'Hover and navigation should be quiet')

  async function press(key) {
    const before = (await effects()).length
    await p.click('[data-key=' + key + ']')
    await p.waitForFunction((n) => soundLog.effects.length > n, before)
    // Space out intentional presses so the input debounce does not suppress a cue.
    await p.waitForTimeout(300)
    return (await effects()).slice(before)
  }
  const next = await press('next')
  const previous = await press('previous')
  const off = await press('power')
  await p.waitForSelector('.world[data-power=off]')
  const on = await press('power')
  await p.waitForSelector('.world[data-power=on]')
  assert.notDeepEqual(off, on)
  assert.notDeepEqual(next, off)
  assert.notDeepEqual(next, on)
  await p.click('.studio-return')
  await checkRoute('studio')
  await p.waitForTimeout(1500)
  const start = (await effects()).length
  await p.mouse.move(185, 205)
  await p.waitForSelector('.world[data-hover=lamp]')
  await p.mouse.click(185, 205)
  await p.waitForTimeout(380)
  await p.mouse.click(185, 205)
  await p.waitForTimeout(380)
  await p.click('[data-pin=book]')
  await checkRoute('work')
  await p.click('nav a[href="#studio"]')
  await p.waitForSelector('.world[data-ready=true]')
  await p.click('[data-pin=camera]')
  await checkRoute('about')
  await p.click('nav a[href="#studio"]')
  await p.waitForSelector('.world[data-ready=true]')
  await p.click('[data-pin=tape0]')
  await checkRoute('featured')
  const desk = (await effects()).slice(start)
  const cues = [...next, ...previous, ...off, ...on, ...desk]
  assert.equal(cues.length, 10, 'Single effect per action with separate pickup and insertion')
  assert.equal(
    new Set(cues.map((c) => JSON.stringify(c))).size,
    10,
    'Every physical action has a distinct sample',
  )
  await p.goto(new URL('#arcade', base).href)
  await p.waitForSelector('.ft-arcade')
  await checkRoute('arcade')
  assert.equal(await p.evaluate(() => soundLog.pauses), 0)
  await button.click()
  assert.equal(await button.getAttribute('aria-pressed'), 'false')
  await p.click('nav a[href="#about"]')
  await p.waitForSelector('.mode-about button.sound[aria-pressed=false]')
  await button.click()
  await p.waitForFunction(() => soundLog.contexts[0].state === 'running')
  await checkRoute('about')
  assert.deepEqual(errors, [])
  console.log('Continuous music, quiet navigation, ten distinct desk effects and sound toggle passed')
} finally {
  await browser.close()
}

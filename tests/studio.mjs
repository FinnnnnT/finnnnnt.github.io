import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const base = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []
await mkdir('.cache', { recursive: true })
const pages = [
  [1440, 900, 'desktop'],
  [390, 844, 'mobile'],
  [1366, 768, 'laptop'],
  [820, 1180, 'tablet'],
  [844, 390, 'landscape'],
  [1920, 840, 'wide'],
]
try {
  for (const [width, height, kind] of pages) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    page.setDefaultTimeout(18000)
    const click = async (sel) => page.locator(sel).first().click()
    async function capture(name, wait = 520) {
      await page.waitForTimeout(wait)
      await page.screenshot({ path: '.cache/' + kind + '-' + name + '.jpg', quality: 90 })
    }
    if (kind === 'desktop') {
      // Hold a required texture back. Skipping must never expose an unlit frame.
      let release
      const gate = new Promise((resolve) => {
        release = resolve
      })
      await page.route(
        '**/surface/bump.webp',
        async (route) => {
          await gate
          await route.continue()
        },
        { times: 1 },
      )
      await page.goto(base, { waitUntil: 'domcontentloaded' })
      await page.waitForSelector('#boot')
      assert.equal((await page.innerText('#post')).toLowerCase(), 'loading')
      await click('#skip')
      assert.equal(await page.locator('#root').evaluate((el) => el.inert), true)
      assert.equal(await page.isVisible('#boot'), true)
      release()
    } else await page.goto(base)
    await page.waitForSelector('.world[data-ready=true]')
    await page.waitForSelector('#boot', { state: 'detached' })
    assert.equal(await page.locator('#root').evaluate((el) => el.inert), false)
    await page.evaluate(() => document.fonts.ready)
    await capture('studio', 950)
    const bounds = await page.locator('.workstation').boundingBox()
    await page.mouse.click(width * 0.5, bounds.height * 0.465)
    await page.waitForSelector('.reel-copy')
    await capture('reel', 1150)
    await page.keyboard.press('ArrowRight')
    await page.waitForSelector('.reel h1:has-text("Zhulong")')
    await page.keyboard.press('ArrowLeft')
    await click('.reel .button')
    await page.waitForSelector('.case')
    await capture('case')
    await click('.gallery button')
    await page.waitForSelector('dialog[open]')
    await page.keyboard.press('ArrowRight')
    await click('[aria-label="Zoom in"]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog', { state: 'detached' })
    await click('nav a[href="#work"]')
    await page.waitForSelector('.items')
    assert.equal(await page.locator('.items a').count(), 15)
    await capture('work')
    await click('.filters button:has-text("Games")')
    await click('[aria-label="List view"]')
    await page.fill('input', 'Liftwell')
    assert.equal(await page.locator('.items a').count(), 1)
    await click('.items a')
    await click('.case-tools a')
    await page.waitForSelector('.items.list')
    assert.equal(await page.inputValue('input'), 'Liftwell')
    await click('[href="#about"]')
    await capture('about')
    await click('nav a[href="#contact"]')
    await capture('contact')
    await click('nav a[href="#studio"]')
    await page.waitForSelector('.studio[data-ready=true]')
    const gameLink = (await page.locator('[data-pin=pad]').isVisible())
      ? '[data-pin=pad]'
      : '.compact-game'
    if (await page.locator(gameLink).isVisible()) {
      await click(gameLink)
      await page.waitForSelector('.cabinet canvas')
      await capture('arcade')
      await page.keyboard.press('1')
      await page.waitForSelector('.ft-arcade[data-game=liftwell]')
      await page.keyboard.press('Space')
      await page.keyboard.press('Escape')
      await page.waitForSelector('.ft-arcade[data-game=menu]')
      await page.keyboard.press('Escape')
      await page.waitForSelector('.studio[data-ready=true]')
    }
    console.log(kind + ' passed')
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  console.log(errors)
  await browser.close()
}

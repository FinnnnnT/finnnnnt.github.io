import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const base = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
try {
  for (const [width, height, scale] of [
    [1440, 900, 1.36],
    [390, 844, 0.56],
    [844, 390, 0.59],
  ]) {
    const mobile = width < 900
    const p = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
    p.on('pageerror', (err) => errors.push(err.message))
    p.setDefaultTimeout(18000)
    const tap = (x, y) => {
      const pt = [width / 2 + (x - 320) * scale, height / 2 + (y - 240) * scale]
      return mobile ? p.touchscreen.tap(...pt) : p.mouse.click(...pt)
    }
    const wait = (game, mode) =>
      p.waitForSelector(
        '.ft-arcade[data-game=' + game + ']' + (mode ? '[data-mode=' + mode + ']' : ''),
        { state: 'attached' },
      )
    await p.goto(base + (width === 844 ? '#arcade' : ''))
    await p.waitForSelector('.world[data-ready=true]')
    await p.waitForSelector('#boot', { state: 'detached' })
    if (width === 390) await p.tap('.compact-game')
    if (!mobile) await p.click('[data-pin=pad]')
    await wait('menu')
    await p.waitForTimeout(1200)
    for (const [game, y, start] of [
      ['liftwell', 222, 420],
      ['race', 288, 378],
    ]) {
      await tap(218, y)
      await wait(game, 'intro')
      await tap(318, start)
      await wait(game, 'playing')
      await tap(591, 35)
      await wait(game, 'paused')
      await tap(318, start)
      await wait(game, 'playing')
      await tap(59, 36)
      await wait('menu')
    }
    await tap(214, 350)
    await wait('blackjack')
    await p.waitForSelector('.ft-arcade:is([data-mode=playing],[data-mode=over])')
    await tap(59, 36)
    await wait('menu')
    await p.click('.game-head button')
    await p.waitForSelector('.world.studio')
    await p.close()
    console.log('Arcade controls passed', width)
  }
  const p = await browser.newPage()
  p.on('pageerror', (err) => errors.push(err.message))
  await p.goto(base + '#project/familyboard')
  await p.waitForSelector('.family-film')
  const film = p.locator('.family-film')
  await film.evaluate((el) => el.play())
  assert.equal(await film.evaluate((el) => el.duration), 36)
  await p.evaluate(() =>
    Promise.all([...document.querySelectorAll('.device img')].map((img) => img.decode())),
  )
  await p.goto(new URL('familyboard/index.html', base).href)
  await p.fill('#message', 'Dinner on Sunday')
  await p.click('#send')
  await p.click('[data-page=books]')
  await p.locator('[data-card]').first().click()
  await p.locator('#book-progress').evaluate((el) => {
    el.value = '33'
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await p.click('#update-progress')
  await p.click('[data-person=mom]')
  await p.reload()
  await p.waitForSelector('.books .card')
  assert.deepEqual(
    await p
      .locator('.books .card')
      .first()
      .locator('progress')
      .evaluateAll((es) => es.map((e) => e.value)),
    [33, 68],
  )
  await p.click('#locale')
  await p.click('[data-page=today]')
  await p.waitForSelector('.thread')
  assert((await p.locator('.thread').innerText()).includes('Dinner on Sunday'))
  assert.deepEqual(errors, [])
  console.log('FamilyBoard film, mockups, bilingual thread and bookmarks passed')
} finally {
  await browser.close()
}

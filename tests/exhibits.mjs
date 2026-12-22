import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const base = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
await mkdir('.cache', { recursive: true })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true })
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(new URL(base).origin)) errors.push([r.status(), r.url()])
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 260))
  })
  p.setDefaultTimeout(18000)
  await p.clock.install({ time: new Date(2026, 11, 22, 6, 28) })
  const shot = async (name, ms = 620) => {
    await p.waitForTimeout(ms)
    await p.screenshot({ path: '.cache/gallery-' + name + '.jpg', quality: 93 })
  }
  for (const [phase, hour, minute] of [
    ['dawn', 6, 28],
    ['day', 13, 0],
    ['dusk', 18, 20],
    ['night', 23, 0],
  ]) {
    await p.clock.setSystemTime(new Date(2026, 11, 22, hour, minute))
    await p.goto(base)
    await p.reload()
    await p.waitForSelector('.world[data-ready=true][data-light=' + phase + ']')
    await shot(phase, 1150)
  }
  await p.mouse.click(970, 620)
  await p.waitForTimeout(700)
  await p.mouse.move(260, 697)
  assert.equal(await p.locator('.world').getAttribute('data-hover'), 'tape4')
  await p.mouse.click(260, 697)
  await shot('tape', 759)
  await p.waitForSelector('.reel-copy h1[data-name=tinyescape]')
  await shot('inserted', 1280)
  for (const [name, id] of [
    ['FamilyBoard', 'familyboard'],
    ['Please Act Normal', 'pleaseactnormal'],
    ['NASA HERC Wheel', 'nasa'],
    ['Float', 'float'],
    ['Dice Birdhouse', 'birdhouse'],
    ['Venom Pulse', 'venom'],
  ]) {
    await p.getByRole('button', { name: 'Show ' + name, exact: true }).click()
    await p.waitForSelector('.reel-copy h1[data-name=' + id + ']')
    if (!['familyboard', 'pleaseactnormal'].includes(id)) {
      await p.waitForSelector('.world[data-product=' + id + ']')
      await shot(id)
      await p.mouse.move(957, 381)
      await p.mouse.down()
      await p.mouse.move(1220, 565, { steps: 8 })
      await p.mouse.up()
      await shot(id + '-turned', 280)
      assert.equal(await p.locator('.world').getAttribute('data-product'), id)
    } else await shot(id, 890)
  }
  await p.goto(base + '#work')
  await p.waitForSelector('.items a')
  const urls = await p.locator('.items a').evaluateAll((els) => els.map((el) => el.href))
  assert.equal(urls.length, 15)
  let images = 0
  for (const url of urls) {
    await p.goto(url)
    await p.waitForSelector('.case')
    await p.evaluate(async () => {
      const pics = [...document.querySelectorAll('.case img')]
      for (const img of pics) img.loading = 'eager'
      await Promise.all(pics.map((img) => img.decode()))
    })
    images += await p.locator('.gallery button').count()
    if (url.includes('tinyescape') || url.includes('pleaseactnormal') || url.includes('nasa'))
      await shot(url.split('/').at(-1) + '-case')
  }
  assert.equal(images, 109)
  console.log('15 projects, 109 gallery images')
  await p.setViewportSize({ width: 375, height: 667 })
  await p.goto(base + '#studio')
  await p.waitForSelector('.world[data-ready=true]')
  await shot('phone')
  await p.locator('.explore').tap()
  await shot('feed')
  await p.locator('.stream .filters button:has-text("Objects")').tap()
  await p.locator('.stream a[href="#project/nasa"]').tap()
  await p.waitForSelector('.case')
  await p.locator('.gallery-heading').evaluate((h) => (h.closest('.case').scrollTop = h.offsetTop - 66))
  await shot('phone-gallery')
  assert.ok((await p.locator('.gallery img').first().boundingBox()).width > 320)
  await p.locator('.case-tools a').first().tap()
  await p.waitForSelector('.stream')
  assert.ok((await p.locator('#stage').evaluate((e) => e.scrollTop)) > 100)
  assert.equal(await p.locator('.stream button[aria-pressed=true]').first().textContent(), 'Objects')
  assert.deepEqual(errors, [])
  console.log('Day cycle, fifth tape, four draggable models, phone return and filters passed')
} finally {
  console.log(errors)
  await browser.close()
}

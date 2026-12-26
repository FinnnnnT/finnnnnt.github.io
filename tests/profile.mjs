import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const site = new URL('#about', process.env.SITE || 'http://127.0.0.1:5173/').href
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const groups = ['Games', 'Films', 'Manga', 'Sports']
const picks = [
  'silksong',
  'detroit',
  'substance',
  'best-offer',
  'claymore',
  'dorohedoro',
  'climbing',
  'boxing',
]

async function openProfile(options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.finn-photo')
  await page.waitForSelector('#boot', { state: 'detached' })
  return page
}

async function checkPick(page, index) {
  await page.locator('[data-art="' + picks[index] + '"]').waitFor()
  const group = groups[Math.floor(index / 2)]
  const tab = page.getByRole('tab', { selected: true, name: group })
  assert.equal(await tab.count(), 1)
  assert.equal(await page.getByRole('tab').and(page.locator('[tabindex="0"]')).count(), 1)
  const panel = page.getByRole('tabpanel', { name: group })
  assert.equal(await panel.locator('.showpiece [data-art]').getAttribute('data-art'), picks[index])
  if (group === 'Games') {
    const lit = panel.locator('.pocket-screen img.lit')
    assert.equal(await lit.getAttribute('src'), 'about/' + picks[index] + '.webp')
  }
  assert.equal(Number(await panel.locator('.shelf-dial b').textContent()), index + 1)
  const title = await panel.locator('[aria-live="polite"] h3').textContent()
  assert.ok(title?.trim())
  assert.ok(await panel.locator('.showpiece').getByRole('button', { name: /\S/ }).count())
  await panel.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())))
  // The rotated shell may extend into the margin, but must stay inside the viewport.
  const object = await panel.locator('.showpiece [data-art]').boundingBox()
  assert.ok(object.x >= 0 && object.x + object.width <= page.viewportSize().width)
  assert.ok(await page.locator('#stage').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
}

// Drive real browser pointer capture, including the synthetic click following a tap.
async function swipe(page, dx, dy = 0) {
  const client = await page.context().newCDPSession(page)
  const box = await page.locator('.showpiece').boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', [{ x, y }])
  await touch('touchMove', [{ x: x + dx, y: y + dy }])
  // Release at rest. A fling makes Chrome consume the next tap to stop inertia.
  await page.waitForTimeout(140)
  await touch('touchEnd', [])
  await client.detach()
}

try {
  const p = await openProfile({ viewport: { width: 1440, height: 900 } })
  const photo = p.locator('.finn-photo')
  const front = photo.locator('.front[aria-hidden="false"] img')
  assert.equal(await photo.locator('img').count(), 2)
  await photo.locator('img').evaluateAll((images) => Promise.all(images.map((image) => image.decode())))
  assert.match(await front.getAttribute('src'), /finn-tang\.jpg$/)
  await photo.click()
  assert.match(await front.getAttribute('alt'), /waterfall/i)
  await p.getByRole('button', { name: 'Previous photograph' }).click()
  assert.match(await front.getAttribute('src'), /finn-tang\.jpg$/)
  await p.locator('.jump-shelf').click()
  assert.equal(await p.locator('#shelf:focus').count(), 1)
  await p.keyboard.press('Tab')
  for (const [key, index] of [
    ['ArrowLeft', 6],
    ['Home', 0],
    ['ArrowRight', 2],
    ['End', 6],
  ]) {
    await p.keyboard.press(key)
    assert.equal(await p.locator('[role="tab"][aria-selected="true"]:focus').count(), 1)
    await checkPick(p, index)
  }
  await p.keyboard.press('Tab')
  await p.keyboard.press('Enter')
  await checkPick(p, 7)
  await p.keyboard.press('ArrowRight')
  for (let i = 0; i < picks.length; i++) {
    await checkPick(p, i)
    await p.getByRole('button', { name: 'Next favorite', exact: true }).click()
  }
  await checkPick(p, 0)
  // The handheld's own controls cycle inside Games. The shelf dial spans all categories.
  for (const [key, index] of [
    ['Previous game', 1],
    ['Next game', 0],
    ['Next game cover', 1],
    ['Previous game with B', 0],
    ['Next game', 1],
  ]) {
    await p.getByRole('button', { name: key, exact: true }).click()
    await checkPick(p, index)
  }
  await p.getByRole('tab', { name: 'Manga' }).click()
  const book = p.locator('.paper-book.bound')
  await book.waitFor()
  await book.click()
  await checkPick(p, 5)
  await book.press('Enter')
  await checkPick(p, 4)
  assert.equal(await p.locator('.shelf-caption p').count(), 0)
  await p.close()

  const mobile = await openProfile({
    viewport: { width: 375, height: 667 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  await mobile.locator('.jump-shelf').tap()
  await mobile.getByRole('button', { name: 'Next game', exact: true }).tap()
  await checkPick(mobile, 1)
  await mobile.getByRole('button', { name: 'Previous game', exact: true }).tap()
  await checkPick(mobile, 0)
  await mobile.getByRole('tab', { name: 'Films' }).tap()
  await checkPick(mobile, 2)
  await swipe(mobile, -90)
  await checkPick(mobile, 3)
  await swipe(mobile, 90)
  await checkPick(mobile, 2)
  await mobile.locator('.showpiece').tap()
  await checkPick(mobile, 3)
  await swipe(mobile, 0, -90)
  await checkPick(mobile, 3)
  assert.ok(
    await mobile
      .locator('.showpiece [data-art],.print.front')
      .evaluateAll((nodes) =>
        nodes.every((node) => parseFloat(getComputedStyle(node).animationDuration) < 0.001),
      ),
  )
  await mobile.getByRole('tab', { name: 'Manga' }).tap()
  await mobile.waitForSelector('.paper-book.bound')
  await swipe(mobile, -90)
  await checkPick(mobile, 5)
  await swipe(mobile, 90)
  await checkPick(mobile, 4)
  assert.deepEqual(errors, [])
  console.log(
    'Profile passed: portraits, handheld, eight favorites, keyboard, touch and reduced motion',
  )
} finally {
  await browser.close()
}

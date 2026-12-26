import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const site = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []

async function inspect(title, { expected, reduced }) {
  const glyphs = [...title.querySelectorAll('.glyph')]
  const issues = []
  const animations = title.getAnimations({ subtree: true })
  if (title.getAttribute('aria-label') !== expected) issues.push('incorrect accessible name')
  if (title.textContent.replace(/\.$/, '') !== expected) issues.push('incorrect title')
  if (glyphs.map((el) => el.textContent).join('') !== expected.replaceAll(' ', ''))
    issues.push('missing glyph')
  if (reduced && animations.length) issues.push('animated despite reduced motion')
  let previous = -1
  for (const glyph of glyphs) {
    const style = getComputedStyle(glyph)
    const delay = parseFloat(style.animationDelay)
    if (reduced) {
      if (style.animationName !== 'none') issues.push('unexpected motion')
    } else {
      if (
        style.animationName === 'none' ||
        style.animationPlayState !== 'running' ||
        !parseFloat(style.animationDuration)
      )
        issues.push('no cue')
      if (!(delay > previous)) issues.push('non-increasing delay')
      if (style.animationIterationCount !== '1') issues.push('repeating cue')
      previous = delay
    }
  }

  // Finish only the heading and its ancestors. Keep the stage and media clocks untouched.
  for (let el = title.parentElement; el; el = el.parentElement) animations.push(...el.getAnimations())
  for (const motion of animations) {
    if (Number.isFinite(motion.effect.getComputedTiming().endTime)) motion.finish()
  }
  await document.fonts.ready
  await new Promise(requestAnimationFrame)
  if (title.scrollWidth > title.clientWidth + 2) issues.push('heading overflow')
  for (const el of [title, ...glyphs]) {
    const r = el.getBoundingClientRect()
    if (
      !r.width ||
      !r.height ||
      !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      issues.push('hidden text')
    if (r.left < -1 || r.right > innerWidth + 1) issues.push('off screen')
  }
  return [...new Set(issues)]
}

try {
  const page = await browser.newPage({ viewport: { width: 320, height: 568 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(new URL('#work', site).href, { waitUntil: 'domcontentloaded' })
  const links = page.locator('.items a[href^="#project/"]')
  await links.first().waitFor()
  await page.waitForSelector('#boot', { state: 'detached' })
  const projects = await links.evaluateAll((els) =>
    els.map((a) => ({
      id: a.hash.split('/')[1],
      expected: a.querySelector('h2').textContent.trim(),
    })),
  )
  assert.equal(projects.length, 15)
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length)
  let checks = 0
  for (const view of ['case', 'reel']) {
    if (view === 'reel') {
      await page.evaluate(() => (location.hash = 'featured'))
      await page.waitForSelector('.tuner button')
    }
    for (const reduced of [false, true]) {
      await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
      for (const [i, { id, expected }] of projects.entries()) {
        if (view === 'case') await page.evaluate((id) => (location.hash = 'project/' + id), id)
        else
          await page
            .locator('.tuner button')
            .nth(i)
            .evaluate((el) => el.click())
        const title = page.locator('.' + view + ' h1[data-motion="' + id + '"]')
        const issues = await title.evaluate(inspect, { expected, reduced })
        if (issues.length) errors.push({ view, reduced, id, issues })
        checks++
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('Titles passed:', checks, 'small-screen checks including reduced motion')
} finally {
  await browser.close()
}

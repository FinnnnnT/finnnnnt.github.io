import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const base = process.env.SITE || 'http://127.0.0.1:5173/'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
await mkdir('.cache', { recursive: true })
const issues = []
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.setDefaultTimeout(10000)
  await p.goto(base)
  await p.waitForSelector('.world[data-ready=true]')
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(900)
  await p.mouse.move(260, 636)
  await p.waitForTimeout(1100)
  await p.screenshot({ path: '.cache/cartridge.jpg' })
  await p.mouse.click(260, 636)
  await p.waitForSelector('.reel h1:has-text("The Drowned Monolith")')
  for (const [width, height] of [
    [1440, 900],
    [1280, 720],
    [1010, 660],
    [390, 844],
    [375, 667],
    [402, 694],
    [844, 390],
    [320, 568],
    [820, 1180],
    [1920, 840],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(920)
    for (let i = 0; i < 15; i++) {
      const issue = await p.evaluate(() => {
        const title = document.querySelector('.reel-copy h1'),
          copy = document.querySelector('.reel-copy'),
          c = copy.getBoundingClientRect(),
          btn = document.querySelector('.tuner').getBoundingClientRect()
        const style = getComputedStyle(title)
        const ctx = document.createElement('canvas').getContext('2d')
        ctx.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily
        const longest = Math.max(
          ...title.innerText
            .toUpperCase()
            .split(' ')
            .map((str) => ctx.measureText(str).width + parseFloat(style.letterSpacing) * str.length),
        )
        if (
          c.bottom > btn.top ||
          longest > title.clientWidth + 1 ||
          c.top < document.querySelector('header').getBoundingClientRect().bottom - 10
        )
          return [title.innerText, longest, title.clientWidth, c.top, btn.top - c.bottom]
      })
      if (issue) issues.push([width, issue])
      await p.keyboard.press('ArrowRight')
      await p.waitForTimeout(55)
    }
  }
  console.log(issues)
  assert.equal(issues.length, 0)
} finally {
  await browser.close()
}

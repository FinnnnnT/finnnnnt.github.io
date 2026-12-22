import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const base = process.env.SITE || 'http://127.0.0.1:5173/'
await mkdir('.cache', { recursive: true })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.on('pageerror', (e) => console.log('ERROR', e))
  p.on('console', (m) => console.log(m.type(), m.text().slice(0, 700)))
  p.setDefaultTimeout(15000)
  await p.goto(base)
  await p.waitForSelector('.world[data-ready=true]')
  const shot = async (name) => {
    await p.waitForTimeout(1350)
    await p.screenshot({ path: '.cache/' + name + '.jpg', quality: 94 })
  }
  await shot('real')
  await p.waitForTimeout(3850)
  await p.mouse.move(625, 350)
  await p.mouse.down()
  await p.mouse.move(1030, 380, { steps: 6 })
  await shot('drag')
  await p.mouse.up()
  await p.waitForTimeout(1500)
  await p.mouse.move(720, 390)
  await p.mouse.click(720, 390)
  await p.waitForSelector('.reel-copy')
  await shot('real-reel')
  await p.keyboard.press('Escape')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('real-mobile')
  await p.mouse.click(195, 224)
  await p.waitForSelector('.reel-copy')
  await shot('real-mobile-reel')
} finally {
  await browser.close()
}

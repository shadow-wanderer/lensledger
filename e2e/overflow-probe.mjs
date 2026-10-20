// Finds which elements stick out past the right edge of a phone screen. node e2e/overflow-probe.mjs
import { createHarness } from './harness.mjs'

const h = await createHarness()
const { page, expectText } = h
try {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  await page.waitForTimeout(400)
  const report = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth
    const out = { vw, scrollWidth: document.documentElement.scrollWidth, offenders: [] }
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.right > vw + 1) {
        const inScroller = el.closest('[class*="overflow-x-auto"], [class*="overflow-y-auto"]')
        out.offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 4).join('.')} right=${Math.round(r.right)} w=${Math.round(r.width)}${inScroller ? ' (inside a scroller)' : ''}`)
      }
    }
    out.offenders = out.offenders.slice(0, 12)
    return out
  })
  console.log(JSON.stringify(report, null, 2))
} finally {
  await h.browser.close()
}

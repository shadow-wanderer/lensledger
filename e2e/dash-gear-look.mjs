// Screenshots the dashboard gear window in light, dark and phone width, with several kinds of gear.
// Needs the preview server on :4173.   node e2e/dash-gear-look.mjs  -> e2e/shots/look-*.png
import { mkdirSync } from 'node:fs'
import { createHarness } from './harness.mjs'

mkdirSync('e2e/shots', { recursive: true })
const h = await createHarness()
const { page, dialog, expectText, nav } = h
const shot = async (n) => {
  await page.waitForTimeout(350)
  await page.screenshot({ path: `e2e/shots/${n}.png` })
}
const addGear = async (name, category, extra = {}) => {
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  await dialog().getByLabel('Name', { exact: true }).fill(name)
  await dialog().getByLabel('Category').selectOption(category)
  if (extra.service) await dialog().getByLabel('Next service due').fill(extra.service)
  await dialog().getByRole('button', { name: 'Save' }).click()
  await page.getByText(extra.tag).first().waitFor()
}

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  h.step = 'seed'
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  await nav('Inventory')
  await addGear('Canon EOS R5', 'Camera body', { tag: 'G-0001' })
  await addGear('Sony A7 IV', 'Camera body', { tag: 'G-0002', service: '2026-01-15' })
  await addGear('RF 24-70mm f/2.8', 'Lens', { tag: 'G-0003' })
  await addGear('Godox AD600 Strobe', 'Flash / strobe', { tag: 'G-0004' })
  await addGear('DJI Mavic 3 Drone', 'Drone', { tag: 'G-0005' })
  await addGear('Manfrotto Tripod', 'Tripod / support', { tag: 'G-0006' })
  await addGear('Profoto B10', 'Flash / strobe', { tag: 'G-0007' })
  await addGear('Peak Design Bag', 'Bag / case', { tag: 'G-0008' })
  // one checked out, one in service
  await page.getByRole('link', { name: /Canon EOS R5/ }).click()
  await page.getByRole('button', { name: 'Check out' }).first().click()
  await dialog().getByRole('button', { name: 'Check out' }).click()
  await expectText('with Pat Owner')
  await nav('Inventory')
  await page.getByRole('link', { name: /Godox AD600/ }).click()
  await page.getByRole('button', { name: 'Send for service' }).click()
  await expectText('In service')

  h.step = 'light'
  await nav('Dashboard')
  await page.getByRole('region', { name: 'Gear inventory' }).waitFor()
  await shot('look-01-light')

  h.step = 'scroll'
  const list = page.getByRole('list', { name: 'Gear list' })
  const scrolls = await list.evaluate((el) => el.scrollHeight > el.clientHeight)
  console.log(`list scrolls internally: ${scrolls} (8 items)`)

  h.step = 'dark'
  await page.evaluate(() => localStorage.setItem('lensledger.mode', 'dark'))
  await page.reload()
  await page.getByRole('region', { name: 'Gear inventory' }).waitFor()
  await shot('look-02-dark')

  h.step = 'phone'
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('region', { name: 'Gear inventory' }).scrollIntoViewIfNeeded()
  await shot('look-03-phone-dark')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  if (overflow) {
    const who = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth
      return [...document.querySelectorAll('body *')]
        .filter((el) => el.getBoundingClientRect().right > vw + 1 && el.getBoundingClientRect().width > 0)
        .slice(0, 10)
        .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 5).join('.')} right=${Math.round(el.getBoundingClientRect().right)} w=${Math.round(el.getBoundingClientRect().width)}`)
    })
    throw new Error('the page scrolls sideways on a phone. Offenders:\n  ' + who.join('\n  '))
  }
  console.log('no sideways scrolling on a phone')
} catch (e) {
  console.error(`✘ FAILED at step "${h.step}": ${e.message}`)
  await page.screenshot({ path: 'e2e/failure.png', fullPage: true })
  h.errors.push(`FAIL ${h.step}`)
}
await h.browser.close()
if (h.errors.length) {
  console.error('\nProblems:\n' + h.errors.join('\n'))
  process.exit(1)
}
console.log('\nLook-and-feel captures done with no console errors.')

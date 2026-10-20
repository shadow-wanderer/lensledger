// Theme check: applies every accent and every light/dark background in real Chrome, verifies each
// one really changes the page, and saves screenshots to e2e/shots/ for a visual review.
// Needs the preview server on :4173.   node e2e/themes.mjs
import { mkdirSync } from 'node:fs'
import { createHarness } from './harness.mjs'

mkdirSync('e2e/shots', { recursive: true })
const h = await createHarness()
const { page } = h

const LIGHT = ['Clean', 'Paper', 'Mist', 'Sage', 'Blush', 'High contrast']
const DARK = ['Midnight', 'Charcoal', 'True black', 'Steel', 'Forest', 'Deep sea', 'Aubergine', 'Wine', 'Espresso']
const ACCENTS = ['Indigo', 'Ocean', 'Azure', 'Lagoon', 'Forest', 'Moss', 'Sunset', 'Crimson', 'Rose', 'Berry', 'Plum', 'Cocoa', 'Graphite']

// Names like "Forest" exist as both an accent and a dark background, so always search inside one group.
const group = (name) => page.getByRole('radiogroup', { name })
const pickIn = (g, label) => group(g).getByRole('radio', { name: new RegExp(`^(\\W\\s*)?${label}(?:[.\\s]|$)`) }).click()
const brightness = (b) => group('Brightness').getByRole('radio', { name: new RegExp(b) }).click()
const attr = (a) => page.evaluate((x) => document.documentElement.dataset[x], a)
const bodyBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const slug = (s) => s.toLowerCase().replace(/\s+/g, '-')
const shot = async (name) => {
  await page.waitForTimeout(350) // let the color transitions settle
  await page.screenshot({ path: `e2e/shots/${name}.png` })
}
const mode = (m) => page.waitForFunction((x) => document.documentElement.dataset.mode === x, m)

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  h.step = 'seed'
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByRole('button', { name: 'Get started' }).click()
  await h.expectText('Hi Pat')
  await h.nav('Settings')
  await h.expectText('Appearance')
  await brightness('Light')

  h.step = 'every accent'
  const colors = new Set()
  for (const name of ACCENTS) {
    await pickIn('Color theme', name)
    await page.waitForFunction((n) => document.documentElement.dataset.accent === n.toLowerCase(), name)
    colors.add(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--a-600').trim()))
  }
  if (colors.size !== ACCENTS.length) throw new Error(`only ${colors.size} distinct colors for ${ACCENTS.length} accents`)
  h.log(`all ${ACCENTS.length} accents apply with distinct colors`)

  h.step = 'every light background'
  await pickIn('Color theme', 'Azure')
  const lightBgs = new Set()
  for (const name of LIGHT) {
    await pickIn('Light background', name)
    await page.waitForTimeout(250)
    lightBgs.add(await bodyBg())
    await shot(`light-${slug(name)}-settings`)
  }
  if (lightBgs.size !== LIGHT.length) throw new Error(`only ${lightBgs.size} distinct page colors for ${LIGHT.length} light themes`)
  h.log(`all ${LIGHT.length} light backgrounds apply with distinct page colors`)

  h.step = 'every dark background'
  await brightness('Dark')
  await mode('dark')
  const darkBgs = new Set()
  for (const name of DARK) {
    await pickIn('Dark background', name)
    await page.waitForTimeout(250)
    darkBgs.add(await bodyBg())
    await shot(`dark-${slug(name)}-settings`)
  }
  if (darkBgs.size !== DARK.length) throw new Error(`only ${darkBgs.size} distinct page colors for ${DARK.length} dark themes`)
  h.log(`all ${DARK.length} dark backgrounds apply with distinct page colors`)

  h.step = 'light and dark are remembered separately'
  await pickIn('Dark background', 'Wine')
  await brightness('Light')
  await mode('light')
  if ((await attr('light')) !== 'contrast') throw new Error('light choice was lost: ' + (await attr('light')))
  await brightness('Dark')
  await page.waitForFunction(() => document.documentElement.dataset.dark === 'wine')
  h.log("switching brightness keeps each side's own theme")

  h.step = 'persistence'
  await page.reload()
  await page.getByRole('heading', { name: 'Settings' }).waitFor()
  const saved = `${await attr('mode')}/${await attr('dark')}/${await attr('accent')}`
  if (saved !== 'dark/wine/azure') throw new Error('not persisted: ' + saved)
  h.log('accent, brightness and both background choices survive a reload')

  h.step = 'full pages'
  await pickIn('Dark background', 'Espresso')
  await h.nav('Dashboard')
  await shot('dark-espresso-dashboard')
  await h.nav('Settings')
  await brightness('Light')
  await pickIn('Light background', 'Paper')
  await pickIn('Color theme', 'Cocoa')
  await h.nav('Dashboard')
  await shot('light-paper-cocoa-dashboard')

  h.step = 'print stays light'
  await h.nav('Settings')
  await brightness('Dark')
  await page.emulateMedia({ media: 'print' })
  const printBg = await bodyBg()
  await page.emulateMedia({ media: 'screen' })
  if (printBg !== 'rgb(248, 250, 252)') throw new Error('print background was ' + printBg)
  h.log('print output is unaffected by any dark theme')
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
console.log('\nTheme checks passed with no console errors.')

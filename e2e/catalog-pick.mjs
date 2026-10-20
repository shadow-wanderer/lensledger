// Catalog picker check, part 1: search a model, pick it, save, and confirm the photo, specs and credit
// land on the item. Part 2 is catalog-edit.mjs. Needs the preview server on :4173.   node e2e/catalog-pick.mjs
import { mkdirSync } from 'node:fs'
import { createHarness } from './harness.mjs'

mkdirSync('e2e/shots', { recursive: true })
const h = await createHarness()
const { page, dialog, expectText, nav, log } = h
const shot = async (n) => {
  await page.waitForTimeout(300)
  await page.screenshot({ path: `e2e/shots/${n}.png` })
}

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  h.step = 'seed'
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  await nav('Inventory')

  h.step = 'search'
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  const picker = dialog().getByLabel(/Start from the catalog/)
  const results = dialog().getByRole('list', { name: 'Catalog results' })
  await picker.fill('canon r5')
  await results.getByRole('button', { name: /^Canon EOS R5\b/ }).first().waitFor()
  await picker.fill('zzzzqq')
  await results.getByText('Not in the catalog').waitFor()
  log('catalog search finds models and says so when there is no match')

  h.step = 'pick'
  await picker.fill('canon r5')
  await results.getByRole('button', { name: /^Canon EOS R5\s*Camera body/ }).first().click()
  await page.waitForFunction(() => document.querySelector('[role=dialog] img[alt="Item"]'))
  const val = (label) => dialog().getByLabel(label, { exact: true }).inputValue()
  for (const [label, want] of [['Name', 'Canon EOS R5'], ['Brand', 'Canon'], ['Model', 'EOS R5'], ['Category', 'Camera body']]) {
    const got = await val(label)
    if (got !== want) throw new Error(`${label} should be "${want}", got "${got}"`)
  }
  await dialog().getByText(/Photo: .*CC BY-SA 4\.0/).waitFor()
  const img = dialog().locator('img[alt="Item"]')
  const src = await img.getAttribute('src')
  if (!src?.startsWith('data:image/')) throw new Error('photo should be stored inside the item, got ' + src?.slice(0, 30))
  const width = await img.evaluate((i) => i.naturalWidth)
  if (width < 100) throw new Error('photo did not load, width ' + width)
  log(`form filled from the catalog, with the photo (${width}px wide) and its credit`)
  await shot('catalog-01-form')

  h.step = 'save'
  await dialog().getByLabel('Serial number').fill('SN-R5-001')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('G-0001')
  await page.getByRole('link', { name: /Canon EOS R5/ }).click()

  h.step = 'item page'
  await page.getByRole('heading', { name: 'Canon EOS R5' }).waitFor()
  await page.getByRole('heading', { name: 'Specs' }).waitFor()
  await page.getByText('Lens mount').waitFor()
  await page.getByText('Canon RF', { exact: true }).waitFor()
  await page.getByText(/650 g/).waitFor()
  const credit = page.getByRole('link', { name: /Photo: .*Wikimedia Commons/ })
  await credit.waitFor()
  const href = await credit.getAttribute('href')
  if (!href?.startsWith('https://commons.wikimedia.org/')) throw new Error('credit should link to Commons, got ' + href)
  log('the item page shows the photo, specs and a credit that links to the source')
  await shot('catalog-02-item')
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
console.log('\nCatalog picker checks passed with no console errors.')

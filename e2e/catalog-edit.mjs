// Catalog picker check, part 2: editing keeps specs and credit, own photos drop the credit, and a
// model with no open photo still fills in. Needs the preview server on :4173.   node e2e/catalog-edit.mjs
import { createHarness } from './harness.mjs'

const h = await createHarness()
const { page, dialog, expectText, nav, log } = h
const credit = () => page.getByRole('link', { name: /Photo: .*Wikimedia Commons/ })

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  h.step = 'seed'
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  await nav('Inventory')
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  await dialog().getByLabel(/Start from the catalog/).fill('canon r5')
  await dialog().getByRole('list', { name: 'Catalog results' }).getByRole('button', { name: /^Canon EOS R5\s*Camera body/ }).first().click()
  await page.waitForFunction(() => document.querySelector('[role=dialog] img[alt="Item"]'))
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('G-0001')
  await page.getByRole('link', { name: /Canon EOS R5/ }).click()
  await page.getByRole('heading', { name: 'Specs' }).waitFor()

  h.step = 'edit keeps specs'
  await page.getByRole('button', { name: 'Edit' }).click()
  await dialog().getByLabel('Name', { exact: true }).waitFor()
  if ((await dialog().getByLabel(/Start from the catalog/).count()) !== 0) throw new Error('the picker should only show when adding')
  await dialog().getByLabel('Serial number').fill('SN-R5-002')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await page.getByText('SN-R5-002').waitFor()
  await page.getByRole('heading', { name: 'Specs' }).waitFor()
  await credit().waitFor()
  log('editing an item keeps its specs and credit, and the picker only appears when adding')

  h.step = 'own photo drops the credit'
  await page.getByRole('button', { name: 'Edit' }).click()
  await dialog().getByRole('button', { name: 'Remove photo' }).click()
  if ((await dialog().getByText(/Photo: .*CC BY-SA/).count()) !== 0) throw new Error('credit should disappear with the photo')
  await dialog().getByRole('button', { name: 'Save' }).click()
  // The serial was already SN-R5-002, so wait for the edit window to close instead: that means the save finished.
  await dialog().waitFor({ state: 'detached' })
  await page.getByText('Saved').first().waitFor()
  if ((await credit().count()) !== 0) throw new Error('credit is still on the page after the photo was removed')
  await page.getByRole('heading', { name: 'Specs' }).waitFor()
  log('removing the photo removes its credit, and the specs stay')

  h.step = 'no open photo'
  await nav('Inventory')
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  await dialog().getByLabel(/Start from the catalog/).fill('nikon z9')
  await dialog().getByRole('list', { name: 'Catalog results' }).getByRole('button', { name: /Nikon Z9/ }).click()
  await page.waitForFunction(() => document.querySelector('[role=dialog] input[aria-label="Item photo"]'))
  const name = await dialog().getByLabel('Name', { exact: true }).inputValue()
  if (name !== 'Nikon Z9') throw new Error('Z9 name not filled, got ' + name)
  if ((await dialog().locator('img[alt="Item"]').count()) !== 0) throw new Error('Z9 has no open photo, so none should be attached')
  if ((await dialog().getByText(/Photo: /).count()) !== 0) throw new Error('no credit should show without a photo')
  log('a model with no open photo still fills in its details, with no photo and no credit')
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
console.log('\nCatalog edit checks passed with no console errors.')

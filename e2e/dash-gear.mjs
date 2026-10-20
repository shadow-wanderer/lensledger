// Dashboard gear window check. Needs the preview server on :4173.   node e2e/dash-gear.mjs
import { mkdirSync } from 'node:fs'
import { createHarness } from './harness.mjs'
import { setupSteps } from './steps-setup.mjs'

mkdirSync('e2e/shots', { recursive: true })
const h = await createHarness()
const { page, dialog, expectText, nav, log } = h
const win = () => page.getByRole('region', { name: 'Gear inventory' })
const chip = (name) => win().getByRole('button', { name: new RegExp(`^${name}`) })
const shot = async (n) => {
  await page.waitForTimeout(300)
  await page.screenshot({ path: `e2e/shots/${n}.png` })
}

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')

  // Brand new company with no gear: the window explains itself instead of showing an empty box.
  h.step = 'empty state'
  await page.getByLabel('Business name').fill('Empty Co')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  await win().getByText('No gear yet').waitFor()
  log('empty inventory shows a helpful message')

  // A second company with gear: the window shows that company's gear only.
  h.step = 'seed a company with gear'
  await page.locator('#company-switch').selectOption('__new')
  await dialog().getByLabel('Business name').fill('Sunshine Photography')
  await dialog().getByLabel('Your name').fill('Pat Owner')
  await dialog().getByRole('button', { name: 'Create company' }).click()
  await page.locator('main').getByText('Sunshine Photography').first().waitFor()
  await nav('Inventory')
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  await dialog().getByLabel('Name', { exact: true }).fill('Canon R5')
  await dialog().getByLabel('Category').selectOption('Camera body')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('G-0001')
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  await dialog().getByLabel('Name', { exact: true }).fill('Godox Flash')
  await dialog().getByLabel('Category').selectOption('Flash / strobe')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('G-0002')

  h.step = 'window shows the gear'
  await nav('Dashboard')
  await win().waitFor()
  await win().getByText('Canon R5').waitFor()
  await win().getByText('Godox Flash').waitFor()
  await win().getByText('2 items · 0 out · 2 available').waitFor()
  log('the dashboard window lists the inventory with live counts')
  await shot('gear-01-dashboard')

  h.step = 'search and filter'
  await win().getByLabel('Search').fill('canon')
  await win().getByText('Godox Flash').waitFor({ state: 'detached' })
  await win().getByText('Canon R5').waitFor()
  await win().getByLabel('Search').fill('zzzz')
  await win().getByText('No gear matches').waitFor()
  await win().getByLabel('Search').fill('')
  await chip('Out').click()
  await win().getByText('No gear matches').waitFor()
  await chip('Available').click()
  await win().getByText('Canon R5').waitFor()
  log('search and the status chips filter the list')

  h.step = 'open an item'
  await chip('All').click()
  await win().getByRole('link', { name: /Canon R5/ }).click()
  await page.getByRole('heading', { name: 'Canon R5' }).waitFor()
  log('clicking a row opens that item')

  h.step = 'live update on check-out'
  await page.getByRole('button', { name: 'Check out' }).first().click()
  await dialog().getByRole('button', { name: 'Check out' }).click()
  await expectText('with Pat Owner')
  await nav('Dashboard')
  await win().getByText('2 items · 1 out · 1 available').waitFor()
  await chip('Out').click()
  await win().getByText('Canon R5').waitFor()
  await win().getByText('Pat Owner').waitFor()
  await win().getByText('Godox Flash').waitFor({ state: 'detached' })
  log('a check-out shows up in the window straight away, with who has it')
  await shot('gear-02-checked-out')

  h.step = 'companies stay separate'
  await page.locator('#company-switch').selectOption({ label: 'Empty Co' })
  await win().getByText('No gear yet').waitFor()
  log("another company's gear never appears")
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
console.log('\nGear window checks passed with no console errors.')

// Seeds real data through the full business flow, then screenshots the busy pages and modals in
// dark mode. Needs the preview server on :4173.   node e2e/dark-tour.mjs   -> e2e/shots/dark-*.png
import { mkdirSync } from 'node:fs'
import { createHarness } from './harness.mjs'
import { setupSteps } from './steps-setup.mjs'
import { moneySteps } from './steps-money.mjs'

mkdirSync('e2e/shots', { recursive: true })
const h = await createHarness()
const { page, nav, dialog } = h
const shot = async (name) => {
  await page.waitForTimeout(400) // let color transitions settle
  await page.screenshot({ path: `e2e/shots/dark-${name}.png` })
}
const closeModal = () => page.keyboard.press('Escape')

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  await setupSteps(h)
  await moneySteps(h)

  h.step = 'switch to dark'
  await page.evaluate(() => localStorage.setItem('lensledger.mode', 'dark'))
  await page.reload()
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'dark')

  h.step = 'dashboard'
  await nav('Dashboard')
  await shot('01-dashboard')

  h.step = 'jobs'
  await nav('Jobs')
  await shot('02-jobs')
  await page.getByRole('button', { name: '＋ New job' }).first().click()
  await shot('03-job-form-modal')
  await closeModal()
  await page.getByText('Smith Wedding').first().click()
  await shot('04-job-detail')

  h.step = 'inventory'
  await nav('Inventory')
  await shot('05-inventory')
  await page.getByRole('link', { name: /Canon R5/ }).first().click()
  await shot('06-item-detail')

  h.step = 'documents'
  await nav('Quotes & invoices')
  await shot('07-docs-list')
  await page.getByRole('link', { name: /Invoice INV-0001/ }).first().click()
  await shot('08-invoice')
  await page.getByRole('button', { name: /Record payment/ }).click()
  await shot('09-payment-modal')
  await closeModal()

  h.step = 'estimator and reports'
  await nav('Quote estimator')
  await shot('10-estimator')
  await nav('Reports')
  await shot('11-reports')
  await nav('Settings')
  await shot('12-settings')
  h.log('dark tour captured')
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
console.log('\nDark tour finished with no console errors.')

import { chromium } from 'playwright-core'

/** Shared browser setup for the end-to-end smoke test. Collects any page or console errors. */
export async function createHarness() {
  const errors = []
  const h = { errors, step: 'start' }
  h.browser = await chromium.launch({ channel: 'chrome', headless: true })
  h.page = await (await h.browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
  h.page.on('pageerror', (e) => errors.push(`[pageerror @ ${h.step}] ${e.message}`))
  h.page.on('console', (m) => m.type() === 'error' && errors.push(`[console @ ${h.step}] ${m.text()}`))
  // window.confirm -> accept; window.prompt -> answer ERASE
  h.page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'ERASE' : undefined))
  h.log = (m) => console.log(`✔ ${m}`)
  h.expectText = (text, timeout = 5000) => h.page.getByText(text).first().waitFor({ timeout })
  h.nav = (label) => h.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: label, exact: true }).click()
  h.dialog = () => h.page.getByRole('dialog')
  h.isoInDays = (n) => {
    const d = new Date(Date.now() + n * 864e5)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  return h
}

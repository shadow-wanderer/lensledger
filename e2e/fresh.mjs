import { chromium } from 'playwright-core'

/** Browser helpers for first-launch checks. Every `fresh()` is a brand-new profile with nothing saved. */
export const URL_UNDER_TEST = process.env.APP_URL ?? 'http://localhost:4173/'

export async function launch() {
  const errors = []
  const state = { step: 'start' }
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  /** colorScheme is the DEVICE setting under test, 'light' or 'dark'. */
  const fresh = async (colorScheme = 'light') => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(`[pageerror @ ${state.step}] ${e.message}`))
    page.on('console', (m) => {
      if (m.type() !== 'error') return
      // Blocking the app on purpose (blockApp) makes the browser log a failed load. Expected, so skip it
      // on those pages only. Every other console error, on every page, still fails the run.
      if (page.__appBlocked && /Failed to load resource: net::ERR_FAILED/.test(m.text())) return
      errors.push(`[console @ ${state.step}] ${m.text()}`)
    })
    return { ctx, page }
  }
  return { browser, fresh, errors, state }
}

export const attrs = (page) => page.evaluate(() => ({ ...document.documentElement.dataset }))
export const css = (page, v) => page.evaluate((x) => getComputedStyle(document.documentElement).getPropertyValue(x).trim(), v)
export const bodyBg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
/** Stops the app's JavaScript from loading, so only index.html and the CSS decide how the first paint looks. */
export const blockApp = (page) => {
  page.__appBlocked = true
  return page.route('**/assets/*.js', (r) => r.abort())
}
export const say = (m) => console.log(`✔ ${m}`)

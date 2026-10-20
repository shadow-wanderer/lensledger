// End-to-end smoke test: drives the built app in real Chrome through the whole business flow.
// Run:  npm run build && npx vite preview --port 4173   (another shell), then: node e2e/smoke.mjs
import { createHarness } from './harness.mjs'
import { setupSteps } from './steps-setup.mjs'
import { moneySteps } from './steps-money.mjs'
import { accessSteps } from './steps-access.mjs'

const h = await createHarness()
try {
  await h.page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  await setupSteps(h)
  await moneySteps(h)
  await accessSteps(h)
} catch (e) {
  console.error(`✘ FAILED at step "${h.step}": ${e.message}`)
  await h.page.screenshot({ path: 'e2e/failure.png', fullPage: true })
  h.errors.push(`FAIL ${h.step}`)
}
await h.browser.close()
if (h.errors.length) {
  console.error('\nProblems:\n' + h.errors.join('\n'))
  process.exit(1)
}
console.log('\nAll end-to-end checks passed with no console errors.')

// First-launch check: with nothing saved, the app must open dark, charcoal and forest, with no flash of
// another theme, and every earlier choice must still be respected. Needs the preview server on :4173.
//   node e2e/defaults.mjs
import { mkdirSync } from 'node:fs'
import { URL_UNDER_TEST as URL, attrs, blockApp, bodyBg, css, launch, say } from './fresh.mjs'

mkdirSync('e2e/shots', { recursive: true })
const { browser, fresh, errors, state } = await launch()

try {
  state.step = 'first paint'
  // A LIGHT device must still get dark on a first launch. The app is blocked, so this is purely index.html + CSS.
  const a = await fresh('light')
  await blockApp(a.page)
  await a.page.goto(URL)
  const early = await attrs(a.page)
  if (early.mode !== 'dark' || early.dark !== 'charcoal' || early.accent !== 'forest') throw new Error('pre-paint attrs: ' + JSON.stringify(early))
  if ((await bodyBg(a.page)) !== 'rgb(18, 18, 18)') throw new Error('first paint background was ' + (await bodyBg(a.page)))
  if ((await css(a.page, '--a-600')) !== '#15803d') throw new Error('first paint accent was ' + (await css(a.page, '--a-600')))
  say('before the app even loads, the page is already charcoal with the forest accent, even on a light-mode device')
  await a.ctx.close()

  state.step = 'onboarding'
  const b = await fresh('light')
  await b.page.goto(URL)
  await b.page.getByLabel('Business name').fill('Sunshine Photography')
  await b.page.getByLabel('Your name').fill('Pat Owner')
  await b.page.getByRole('button', { name: 'Get started' }).click()
  await b.page.getByText('Hi Pat').first().waitFor()
  await b.page.waitForTimeout(400)
  const live = await attrs(b.page)
  if (live.mode !== 'dark' || live.dark !== 'charcoal' || live.accent !== 'forest') throw new Error('after load: ' + JSON.stringify(live))
  if ((await bodyBg(b.page)) !== 'rgb(18, 18, 18)') throw new Error('page background ' + (await bodyBg(b.page)))
  const btn = await b.page.getByRole('button', { name: /Price a job/ }).evaluate((e) => getComputedStyle(e).backgroundColor)
  if (btn !== 'rgb(21, 128, 61)') throw new Error('primary button should be forest green, got ' + btn)
  say('a new company opens dark, charcoal and forest, with green buttons')
  await b.page.screenshot({ path: 'e2e/shots/default-01-dashboard.png' })

  state.step = 'settings'
  await b.page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Settings' }).click()
  await b.page.getByRole('heading', { name: 'Appearance' }).waitFor()
  const checked = async (group, name) =>
    (await b.page.getByRole('radiogroup', { name: group }).getByRole('radio', { name }).getAttribute('aria-checked')) === 'true'
  if (!(await checked('Color theme', /^Forest/))) throw new Error('Forest is not marked as the chosen accent')
  if (!(await checked('Brightness', /Dark/))) throw new Error('Dark is not marked as the chosen brightness')
  if (!(await checked('Dark background', /^(\W\s*)?Charcoal/))) throw new Error('Charcoal is not marked as the chosen dark background')
  say('Settings shows Forest, Dark and Charcoal as selected')
  await b.page.screenshot({ path: 'e2e/shots/default-02-settings.png' })
  await b.ctx.close()

  state.step = 'saved choices win'
  const c = await fresh('dark')
  await c.page.addInitScript(() => {
    localStorage.setItem('lensledger.mode', 'light')
    localStorage.setItem('lensledger.accent', 'rose')
    localStorage.setItem('lensledger.light', 'paper')
  })
  await blockApp(c.page)
  await c.page.goto(URL)
  const saved = await attrs(c.page)
  if (saved.mode !== 'light' || saved.accent !== 'rose' || saved.light !== 'paper') throw new Error('saved choices ignored: ' + JSON.stringify(saved))
  say('someone who chose light, Paper and Rose keeps exactly that, even on a dark-mode device')
  await c.ctx.close()

  state.step = 'match device kept'
  for (const scheme of ['dark', 'light']) {
    const d = await fresh(scheme)
    await d.page.addInitScript(() => localStorage.setItem('lensledger.mode', 'system'))
    await blockApp(d.page)
    await d.page.goto(URL)
    if ((await attrs(d.page)).mode !== scheme) throw new Error(`"Match device" on a ${scheme} device should be ${scheme}`)
    await d.ctx.close()
  }
  say('"Match device" still follows the device when someone chose it on purpose')

  state.step = 'print'
  const e = await fresh('light')
  await e.page.goto(URL)
  await e.page.emulateMedia({ media: 'print' })
  if ((await bodyBg(e.page)) === 'rgb(18, 18, 18)') throw new Error('printing would be dark')
  say('printing is still light')
  await e.ctx.close()
} catch (err) {
  console.error(`✘ FAILED at step "${state.step}": ${err.message}`)
  errors.push(`FAIL ${state.step}`)
}
await browser.close()
if (errors.length) {
  console.error('\nProblems:\n' + errors.join('\n'))
  process.exit(1)
}
console.log('\nDefault theme checks passed with no console errors.')

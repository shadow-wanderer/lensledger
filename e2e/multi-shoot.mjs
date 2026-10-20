// Multi-type quote check: a party plus drone shots on one quote, through to a won quote that
// teaches the estimator each rate separately. Needs the preview server on :4173.
//   node e2e/multi-shoot.mjs
import { mkdirSync } from 'node:fs'
import { createHarness } from './harness.mjs'

mkdirSync('e2e/shots', { recursive: true })
const h = await createHarness()
const { page, dialog, expectText, nav, log } = h
const money = (s) => Number(s.replace(/[^0-9.]/g, ''))
const total = async () => money(await page.getByText('Estimated total (before tax)').locator('xpath=following-sibling::span').innerText())
const shot = async (n) => {
  await page.waitForTimeout(300)
  await page.screenshot({ path: `e2e/shots/${n}.png` })
}

try {
  await page.goto(process.env.APP_URL ?? 'http://localhost:4173/')
  h.step = 'seed'
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByLabel('Home ZIP code').fill('33602')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  await nav('Client' + 's')
  await page.getByRole('button', { name: '＋ New client' }).first().click()
  await dialog().getByLabel('Name', { exact: true }).fill('Ana Smith')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('Ana Smith')

  h.step = 'one type'
  await nav('Quote estimator')
  await page.getByLabel('Type of shoot 1').selectOption('event')
  await page.getByLabel('Hours for shoot 1').fill('3')
  await expectText('Tampa Bay')
  const partyOnly = await total()
  if (!(partyOnly > 0)) throw new Error('party total was ' + partyOnly)
  if ((await page.getByRole('list', { name: 'Price by type of shoot' }).count()) !== 0) throw new Error('breakdown should be hidden for a single type')
  h.log(`single type works: party only = $${partyOnly}`)

  h.step = 'add drone'
  await page.getByRole('button', { name: '＋ Add another type of shoot' }).click()
  await page.getByLabel('Type of shoot 2').waitFor()
  const second = await page.getByLabel('Type of shoot 2').inputValue()
  if (second === 'event') throw new Error('the new row should suggest a different type, got ' + second)
  await page.getByLabel('Type of shoot 2').selectOption('aerial')
  await page.getByLabel('Hours for shoot 2').fill('1')
  const both = await total()
  if (!(both > partyOnly)) throw new Error(`adding drone did not raise the total: ${partyOnly} -> ${both}`)
  const list = page.getByRole('list', { name: 'Price by type of shoot' })
  await list.getByText('Party / social event').waitFor()
  await list.getByText('Aerial / drone').waitFor()
  h.log(`party + drone = $${both} (+$${(both - partyOnly).toFixed(2)} for the drone)`)
  await shot('multi-01-estimate')

  h.step = 'remove guard'
  await page.getByRole('button', { name: 'Remove Aerial / drone' }).click()
  await page.getByLabel('Type of shoot 2').waitFor({ state: 'detached' })
  if ((await page.getByRole('button', { name: /^Remove / }).first().isEnabled())) throw new Error('the last remaining shoot must not be removable')
  h.log('removing a type works, and the last one cannot be removed')
  await page.getByRole('button', { name: '＋ Add another type of shoot' }).click()
  await page.getByLabel('Type of shoot 2').selectOption('aerial')
  await page.getByLabel('Hours for shoot 2').fill('1')
  if ((await total()) !== both) throw new Error('re-adding the drone should give the same total')

  h.step = 'custom price splits'
  await page.getByRole('button', { name: 'Set my own price' }).click()
  await page.getByLabel('Total coverage price ($)').fill('1000')
  await list.waitFor()
  const parts = (await list.locator('li span.tabular-nums').allInnerTexts()).map(money)
  if (parts.length !== 2 || Math.abs(parts[0] + parts[1] - 1000) > 0.001) throw new Error('custom split does not add up: ' + parts)
  if (!(parts[0] > parts[1])) throw new Error('the party should take the larger share: ' + parts)
  h.log(`custom $1,000 splits as $${parts[0]} + $${parts[1]}`)

  h.step = 'create quote'
  await page.getByLabel('Client (optional)').selectOption({ label: 'Ana Smith' })
  await page.getByRole('button', { name: 'Create quote from this estimate' }).click()
  await expectText('Quote Q-0001')
  await page.getByText('Party / social event photography, 3 hr').first().waitFor()
  await page.getByText('Aerial / drone photography, 1 hr').first().waitFor()
  h.log('the quote has a separate coverage line for each type')
  await shot('multi-02-quote')

  h.step = 'win it and learn'
  await page.getByRole('button', { name: 'Convert to invoice' }).click()
  await expectText('Invoice INV-0001') // accepting a quote marks it won
  await nav('Quote estimator')
  await page.getByLabel('Type of shoot 1').selectOption('aerial')
  await page.getByLabel('Hours for shoot 1').fill('1')
  await page.getByText('Learning from 1 of your quotes').waitFor()
  h.log("the won quote taught the estimator, and a drone-only estimate sees it (1 sample)")
  await page.getByLabel('Type of shoot 1').selectOption('event')
  await page.getByText('Learning from 1 of your quotes').waitFor()
  h.log('the party rate was learned too, from the same quote')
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
console.log('\nMulti-type quote checks passed with no console errors.')

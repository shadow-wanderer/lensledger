/** Multi-company isolation, role-based views, and persistence across reloads. */
export async function accessSteps(h) {
  const { page, dialog, expectText, nav, log } = h

  h.step = 'second company'
  await page.locator('#company-switch').selectOption('__new')
  await dialog().getByLabel('Business name').fill('Second Studio')
  await dialog().getByRole('button', { name: 'Create company' }).click()
  await page.locator('main').getByText('Second Studio').first().waitFor({ timeout: 5000 })
  await nav('Clients')
  await expectText('No clients yet')
  await page.locator('#company-switch').selectOption({ label: 'Sunshine Photography' })
  await nav('Clients')
  await expectText('Ana Smith')
  log('multi-company isolation works')

  h.step = 'role view'
  await page.getByRole('button', { name: /Pat Owner/ }).click()
  await dialog().getByText('Lee Shooter').click()
  await expectText('Hi Lee')
  const navText = await page.getByRole('navigation', { name: 'Main' }).innerText()
  if (/Settings|Team|Reports|Expenses|Quotes/.test(navText)) throw new Error('photographer sees restricted nav: ' + navText)
  log('photographer role hides finance, team and settings')

  h.step = 'reload persistence'
  await page.reload()
  await expectText('Hi Lee')
  log('data and selected user persist after reload')
}

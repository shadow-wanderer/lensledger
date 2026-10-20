/** Onboarding, team, clients, gear, job, and gear check-out/in. */
export async function setupSteps(h) {
  const { page, dialog, expectText, nav, log } = h

  h.step = 'onboarding'
  await page.getByLabel('Business name').fill('Sunshine Photography')
  await page.getByLabel('Your name').fill('Pat Owner')
  await page.getByLabel('Home ZIP code').fill('33602')
  await page.getByRole('button', { name: 'Get started' }).click()
  await expectText('Hi Pat')
  log('company created, dashboard shown')

  h.step = 'team'
  await nav('Team')
  await page.getByRole('button', { name: '＋ Add team member' }).click()
  await dialog().getByLabel('Name').fill('Lee Shooter')
  await dialog().getByLabel('Role').selectOption('photographer')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('Lee Shooter')
  log('employee added')

  h.step = 'client'
  await nav('Clients')
  await page.getByRole('button', { name: '＋ New client' }).first().click()
  await dialog().getByLabel('Name', { exact: true }).fill('Ana Smith')
  await dialog().getByLabel('Email').fill('ana@example.com')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('Ana Smith')
  log('client added')

  h.step = 'gear'
  await nav('Inventory')
  await page.getByRole('button', { name: '＋ Add gear' }).first().click()
  await dialog().getByLabel('Name', { exact: true }).fill('Canon R5')
  await dialog().getByLabel('Serial number').fill('SN123')
  await dialog().getByLabel('Purchase price ($)').fill('3899')
  await dialog().getByRole('button', { name: 'Save' }).click()
  await expectText('G-0001')
  log('gear added with auto asset tag')

  h.step = 'job'
  await nav('Jobs')
  await page.getByRole('button', { name: '＋ New job' }).first().click()
  await dialog().getByLabel('Job title').fill('Smith Wedding')
  await dialog().getByLabel('Client').selectOption({ label: 'Ana Smith' })
  await dialog().getByLabel('Type').selectOption('wedding')
  await dialog().getByLabel('Date').fill(h.isoInDays(14))
  await dialog().getByText('Lee Shooter').click()
  await dialog().getByText('Canon R5').click()
  await dialog().getByRole('button', { name: 'Save job' }).click()
  await expectText('Smith Wedding')
  log('job created with staff and gear')

  h.step = 'check out to job'
  await page.getByText('Smith Wedding').first().click()
  await page.getByRole('button', { name: 'Check out all available' }).click()
  await expectText('Out · Smith Wedding')
  log('gear checked out to the job')

  h.step = 'check in'
  await page.getByRole('link', { name: /Canon R5/ }).click()
  await expectText('with Smith Wedding')
  await page.getByRole('button', { name: 'Check in' }).first().click()
  await dialog().getByRole('button', { name: 'Check in' }).click()
  await expectText('Available')
  await expectText('Returned from Smith Wedding')
  log('gear checked back in, history logged')
}

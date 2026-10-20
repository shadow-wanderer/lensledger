/** Estimator -> quote -> contract -> signature -> invoice -> payment -> receipt -> PDF. */
export async function moneySteps(h) {
  const { page, dialog, expectText, nav, log } = h

  h.step = 'estimate'
  await nav('Quote estimator')
  await page.getByLabel('Type of shoot').selectOption('wedding')
  await page.getByLabel('Shoot ZIP code').fill('33101')
  await expectText('Miami / Broward / Palm Beach')
  await page.getByLabel('Client (optional)').selectOption({ label: 'Ana Smith' })
  await page.getByRole('button', { name: 'Create quote from this estimate' }).click()
  await expectText('Quote Q-0001')
  log('estimator priced a Miami wedding and created Q-0001')

  h.step = 'contract'
  await page.getByRole('button', { name: 'Convert to contract' }).click()
  await expectText('Edit contract C-0001')
  await page.getByLabel('Start from a template').selectOption({ label: 'Wedding / event agreement' })
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expectText('Contract C-0001')
  await expectText('PHOTOGRAPHY SERVICES AGREEMENT')
  log('contract created from template with merged fields')

  h.step = 'sign'
  await page.getByRole('button', { name: 'Sign contract' }).first().click()
  const box = await page.getByLabel('Signature pad').boundingBox()
  await page.mouse.move(box.x + 20, box.y + 60)
  await page.mouse.down()
  await page.mouse.move(box.x + 90, box.y + 30, { steps: 6 })
  await page.mouse.move(box.x + 160, box.y + 80, { steps: 6 })
  await page.mouse.up()
  await dialog().getByRole('checkbox').check()
  await dialog().getByRole('button', { name: 'Sign contract' }).click()
  await expectText('Signed by Ana Smith')
  log('contract e-signed')

  h.step = 'invoice'
  await page.getByRole('button', { name: 'Convert to invoice' }).click()
  await expectText('Invoice INV-0001')
  log('invoice INV-0001 created')

  h.step = 'payment'
  await page.getByRole('button', { name: /Record payment/ }).click()
  await dialog().getByLabel('Amount ($)').fill('500')
  await dialog().getByRole('button', { name: /Record & issue receipt/ }).click()
  await expectText('Receipt R-0001')
  log('partial payment recorded, receipt R-0001 issued')
  await page.getByRole('link', { name: /Invoice INV-0001/ }).first().click()
  await expectText('Partially paid')
  log('invoice shows partially paid')

  h.step = 'pdf'
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PDF' }).click()])
  if (!dl.suggestedFilename().endsWith('.pdf')) throw new Error('unexpected file name ' + dl.suggestedFilename())
  log(`PDF downloaded: ${dl.suggestedFilename()}`)

  h.step = 'reports and dashboard'
  await nav('Reports')
  await expectText('Month by month')
  await nav('Dashboard')
  await expectText('Owed to you')
  log('reports and dashboard render')
}

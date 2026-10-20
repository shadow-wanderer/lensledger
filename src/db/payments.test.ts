import { beforeEach, describe, expect, it } from 'vitest'
import { freshWorld } from './testutil'
import { db } from './db'
import { blankDoc, saveDoc, voidDoc } from './accounting'
import { convertDoc } from './convert'
import { recordPayment } from './payments'
import { balanceDue, docTotals } from '../lib/docs'
import type { Company } from '../types'

let company: Company

beforeEach(async () => {
  ;({ company } = await freshWorld())
})

const invoice = async () => {
  const q = await saveDoc(
    blankDoc(company, 'quote', {
      lines: [
        { id: 'l1', description: 'Coverage', qty: 1, unitCents: 100000, taxable: true },
        { id: 'l2', description: 'Album', qty: 1, unitCents: 20000, taxable: false },
      ],
    }),
  )
  return convertDoc(q.id, 'invoice')
}

describe('payments and receipts', () => {
  it('handles partial then full payment, issuing a receipt each time', async () => {
    const inv = await invoice()
    const total = docTotals(inv).total
    const first = await recordPayment(inv.id, { amountCents: 50000, method: 'zelle', reference: 'ZL1' })
    expect(first.invoice.status).toBe('partial')
    expect(first.receipt.number).toBe('R-0001')
    expect(first.receipt.status).toBe('issued')
    expect(balanceDue(first.invoice)).toBe(total - 50000)
    const second = await recordPayment(inv.id, { amountCents: total - 50000, method: 'card' })
    expect(second.invoice.status).toBe('paid')
    expect(second.receipt.number).toBe('R-0002')
    expect(await db.payments.where('invoiceId').equals(inv.id).count()).toBe(2)
  })

  it('rejects overpayment, zero payment, and paying a paid or void invoice', async () => {
    const inv = await invoice()
    const total = docTotals(inv).total
    await expect(recordPayment(inv.id, { amountCents: total + 1, method: 'cash' })).rejects.toThrow(/more than/)
    await expect(recordPayment(inv.id, { amountCents: 0, method: 'cash' })).rejects.toThrow()
    await recordPayment(inv.id, { amountCents: total, method: 'cash' })
    await expect(recordPayment(inv.id, { amountCents: 1, method: 'cash' })).rejects.toThrow(/paid in full/)
    expect(await db.payments.count()).toBe(1)

    const inv2 = await invoice()
    await voidDoc(inv2.id)
    await expect(recordPayment(inv2.id, { amountCents: 100, method: 'cash' })).rejects.toThrow(/void/)
  })

  it('cannot void an invoice with payments, and locks it once paid', async () => {
    const inv = await invoice()
    await recordPayment(inv.id, { amountCents: 100, method: 'cash' })
    await expect(voidDoc(inv.id)).rejects.toThrow(/payments/)
    await recordPayment(inv.id, { amountCents: docTotals(inv).total - 100, method: 'cash' })
    await expect(saveDoc({ ...(await db.docs.get(inv.id))!, notes: 'sneaky' })).rejects.toThrow(/no longer be edited/)
  })

  it('does not let an edit overwrite the recorded paid amount', async () => {
    const inv = await invoice()
    await recordPayment(inv.id, { amountCents: 100, method: 'cash' })
    await saveDoc({ ...inv, paidCents: 0, notes: 'edit' })
    expect((await db.docs.get(inv.id))?.paidCents).toBe(100)
  })
})

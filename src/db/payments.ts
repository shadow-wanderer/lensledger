import { db } from './db'
import { nextNumber } from './company'
import { blankDoc } from './accounting'
import { newId } from '../lib/hash'
import { todayISO } from '../lib/dates'
import { fmtMoney } from '../lib/money'
import { balanceDue, invoiceStatusFor } from '../lib/docs'
import type { Doc, Payment, PaymentMethod } from '../types'

/**
 * Records a payment against an invoice and issues a matching receipt, all in
 * one transaction. Overpayment is rejected so balances can never go negative.
 */
export async function recordPayment(
  invoiceId: string,
  input: { amountCents: number; method: PaymentMethod; date?: string; reference?: string; note?: string },
): Promise<{ payment: Payment; receipt: Doc; invoice: Doc }> {
  return db.transaction('rw', db.docs, db.payments, db.companies, async () => {
    const invoice = await db.docs.get(invoiceId)
    if (!invoice || invoice.type !== 'invoice') throw new Error('Invoice not found')
    if (invoice.status === 'void') throw new Error('This invoice is void.')
    const amount = Math.round(input.amountCents)
    if (!(amount > 0)) throw new Error('Enter a payment amount greater than zero.')
    const due = balanceDue(invoice)
    if (due <= 0) throw new Error('This invoice is already paid in full.')
    if (amount > due) throw new Error(`Payment is more than the balance due (${fmtMoney(due)}).`)
    const company = await db.companies.get(invoice.companyId)
    if (!company) throw new Error('Company not found')

    const date = input.date || todayISO()
    const paid = invoice.paidCents + amount
    const remaining = due - amount
    const receipt = blankDoc(company, 'receipt', {
      clientId: invoice.clientId,
      jobId: invoice.jobId,
      sourceId: invoice.id,
      status: 'issued',
      issueDate: date,
      dueDate: date,
      taxRate: 0,
      depositPercent: 0,
      paidCents: amount,
      lines: [
        {
          id: newId(),
          description: `Payment received for ${invoice.number}`,
          qty: 1,
          unitCents: amount,
          taxable: false,
        },
      ],
      notes: `${remaining === 0 ? 'Paid in full.' : `Remaining balance: ${fmtMoney(remaining)}.`} ${input.note ?? ''}`.trim(),
    })
    receipt.number = await nextNumber(company.id, 'receipt')
    const payment: Payment = {
      id: newId(),
      companyId: invoice.companyId,
      invoiceId,
      clientId: invoice.clientId,
      jobId: invoice.jobId,
      amountCents: amount,
      method: input.method,
      date,
      reference: input.reference ?? '',
      note: input.note ?? '',
      receiptId: receipt.id,
      createdAt: new Date().toISOString(),
    }
    receipt.paymentId = payment.id
    const status = invoiceStatusFor(invoice, paid)
    await db.docs.add(receipt)
    await db.payments.add(payment)
    await db.docs.update(invoiceId, { paidCents: paid, status, updatedAt: new Date().toISOString() })
    return { payment, receipt, invoice: { ...invoice, paidCents: paid, status } }
  })
}

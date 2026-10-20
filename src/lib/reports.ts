import { docTotals } from './docs'
import type { Doc, Expense, Job, Payment } from '../types'

export interface MonthRow {
  month: string // YYYY-MM
  income: number
  expenses: number
  profit: number
}

/**
 * Cash-basis profit & loss: income is money actually received (payments, by
 * date received) and expenses are by date spent. Voided invoices never have
 * payments, so they cannot leak in.
 */
export function monthlyPnL(payments: Payment[], expenses: Expense[], year: string): MonthRow[] {
  const rows: MonthRow[] = Array.from({ length: 12 }, (_, i) => ({
    month: `${year}-${String(i + 1).padStart(2, '0')}`,
    income: 0,
    expenses: 0,
    profit: 0,
  }))
  for (const p of payments) {
    const r = rows.find((x) => x.month === p.date.slice(0, 7))
    if (r) r.income += p.amountCents
  }
  for (const e of expenses) {
    const r = rows.find((x) => x.month === e.date.slice(0, 7))
    if (r) r.expenses += e.amountCents
  }
  for (const r of rows) r.profit = r.income - r.expenses
  return rows
}

export interface TaxSummary {
  taxableSales: number
  taxBilled: number
  nonTaxable: number
}

/** Sales tax billed on non-void invoices issued in the year (accrual view; check your filing basis with your accountant). */
export function taxSummary(docs: Doc[], year: string): TaxSummary {
  let taxableSales = 0
  let taxBilled = 0
  let nonTaxable = 0
  for (const d of docs) {
    if (d.type !== 'invoice' || d.status === 'void' || !d.issueDate.startsWith(year)) continue
    const t = docTotals(d)
    taxableSales += t.taxableBase
    taxBilled += t.tax
    nonTaxable += t.subtotal - t.discount - t.taxableBase
  }
  return { taxableSales, taxBilled, nonTaxable }
}

export interface JobProfit {
  jobId: string
  title: string
  date: string
  collected: number
  spent: number
  profit: number
}

export function jobProfits(jobs: Job[], payments: Payment[], expenses: Expense[]): JobProfit[] {
  return jobs
    .map((j) => {
      const collected = payments.filter((p) => p.jobId === j.id).reduce((s, p) => s + p.amountCents, 0)
      const spent = expenses.filter((e) => e.jobId === j.id).reduce((s, e) => s + e.amountCents, 0)
      return { jobId: j.id, title: j.title, date: j.date, collected, spent, profit: collected - spent }
    })
    .filter((r) => r.collected > 0 || r.spent > 0)
    .sort((a, b) => b.profit - a.profit)
}

export interface Aging {
  current: number
  d1_30: number
  d31_60: number
  d60plus: number
}

/** Unpaid invoice balances bucketed by how late they are. */
export function receivablesAging(docs: Doc[], today: string): Aging {
  const out: Aging = { current: 0, d1_30: 0, d31_60: 0, d60plus: 0 }
  const day = 86_400_000
  for (const d of docs) {
    if (d.type !== 'invoice' || d.status === 'void') continue
    const bal = Math.max(0, docTotals(d).total - d.paidCents)
    if (bal === 0) continue
    const late = d.dueDate ? Math.floor((Date.parse(today) - Date.parse(d.dueDate)) / day) : 0
    if (late <= 0) out.current += bal
    else if (late <= 30) out.d1_30 += bal
    else if (late <= 60) out.d31_60 += bal
    else out.d60plus += bal
  }
  return out
}

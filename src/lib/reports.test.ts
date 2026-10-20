import { describe, expect, it } from 'vitest'
import { jobProfits, monthlyPnL, receivablesAging, taxSummary } from './reports'
import type { Doc, Expense, Job, Payment } from '../types'

const inv = (over: Partial<Doc>): Doc => ({
  id: Math.random().toString(), companyId: 'c', type: 'invoice', number: 'INV-1', status: 'sent',
  issueDate: '2026-03-01', dueDate: '2026-03-15',
  lines: [{ id: 'l', description: 'x', qty: 1, unitCents: 100000, taxable: true }],
  taxRate: 7, discountCents: 0, depositPercent: 0, paidCents: 0, notes: '', terms: '', body: '',
  createdAt: '', updatedAt: '', ...over,
})
const pay = (date: string, amountCents: number, jobId?: string): Payment => ({
  id: Math.random().toString(), companyId: 'c', invoiceId: 'i', jobId, amountCents, method: 'cash', date,
  reference: '', note: '', receiptId: 'r', createdAt: '',
})
const exp = (date: string, amountCents: number, jobId?: string): Expense => ({
  id: Math.random().toString(), companyId: 'c', jobId, date, vendor: '', category: 'Gear', amountCents, note: '', createdAt: '',
})

describe('monthlyPnL', () => {
  it('buckets cash received and money spent by month and ignores other years', () => {
    const rows = monthlyPnL([pay('2026-01-10', 5000), pay('2026-01-20', 2500), pay('2025-12-31', 999)], [exp('2026-01-05', 1000), exp('2026-02-01', 400)], '2026')
    expect(rows).toHaveLength(12)
    expect(rows[0]).toMatchObject({ income: 7500, expenses: 1000, profit: 6500 })
    expect(rows[1]).toMatchObject({ income: 0, expenses: 400, profit: -400 })
  })
})

describe('taxSummary', () => {
  it('sums tax on non-void invoices in the year only', () => {
    const t = taxSummary(
      [
        inv({}),
        inv({ status: 'void' }),
        inv({ issueDate: '2025-03-01' }),
        inv({ type: 'quote' }),
        inv({ lines: [{ id: 'l', description: 'x', qty: 1, unitCents: 20000, taxable: false }] }),
      ],
      '2026',
    )
    expect(t.taxBilled).toBe(7000)
    expect(t.taxableSales).toBe(100000)
    expect(t.nonTaxable).toBe(20000)
  })
})

describe('jobProfits', () => {
  it('computes profit per job and drops jobs with no money activity', () => {
    const jobs = [{ id: 'a', title: 'A', date: '' }, { id: 'b', title: 'B', date: '' }, { id: 'c', title: 'C', date: '' }] as Job[]
    const r = jobProfits(jobs, [pay('2026-01-01', 10000, 'a'), pay('2026-01-01', 3000, 'b')], [exp('2026-01-01', 4000, 'a'), exp('2026-01-01', 5000, 'b')])
    expect(r.map((x) => [x.jobId, x.profit])).toEqual([['a', 6000], ['b', -2000]])
  })
})

describe('receivablesAging', () => {
  it('buckets unpaid balances by days late and nets payments', () => {
    const a = receivablesAging(
      [
        inv({ dueDate: '2026-06-10' }),
        inv({ dueDate: '2026-05-20' }),
        inv({ dueDate: '2026-04-20' }),
        inv({ dueDate: '2026-01-01' }),
        inv({ dueDate: '2026-01-01', paidCents: 107000 }),
        inv({ dueDate: '2026-01-01', status: 'void' }),
      ],
      '2026-06-01',
    )
    expect(a).toEqual({ current: 107000, d1_30: 107000, d31_60: 107000, d60plus: 107000 })
  })
})

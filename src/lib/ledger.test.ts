import { describe, expect, it } from 'vitest'
import { ledgerRows } from './ledger'
import type { Expense, Payment } from '../types'

describe('ledgerRows', () => {
  it('merges income and expenses for the year in date order with signed amounts', () => {
    const pay = { date: '2026-02-10', amountCents: 5000, reference: 'CK1' } as Payment
    const old = { date: '2025-02-10', amountCents: 999, reference: '' } as Payment
    const exp = { date: '2026-01-05', amountCents: 1250, category: 'Gear', vendor: 'B&H' } as Expense
    expect(ledgerRows([pay, old], [exp], '2026')).toEqual([
      ['Date', 'Type', 'Description', 'Amount'],
      ['2026-01-05', 'Expense', 'Gear B&H', '-12.50'],
      ['2026-02-10', 'Income', 'Payment CK1', '50.00'],
    ])
  })
})

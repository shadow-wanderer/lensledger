import type { Expense, Payment } from '../types'

/** Rows for a simple income/expense ledger CSV for one year, oldest first. Expenses are negative. */
export function ledgerRows(payments: Payment[], expenses: Expense[], year: string): (string | number)[][] {
  const lines: { date: string; type: string; desc: string; cents: number }[] = [
    ...payments
      .filter((p) => p.date.startsWith(year))
      .map((p) => ({ date: p.date, type: 'Income', desc: `Payment ${p.reference}`.trim(), cents: p.amountCents })),
    ...expenses
      .filter((e) => e.date.startsWith(year))
      .map((e) => ({ date: e.date, type: 'Expense', desc: `${e.category} ${e.vendor}`.trim(), cents: -e.amountCents })),
  ]
  lines.sort((a, b) => a.date.localeCompare(b.date))
  return [['Date', 'Type', 'Description', 'Amount'], ...lines.map((l) => [l.date, l.type, l.desc, (l.cents / 100).toFixed(2)])]
}

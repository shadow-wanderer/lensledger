import type { LineItem } from '../types'

/**
 * Parse a user-entered money string ("1,234.5", "$20") into integer cents.
 * String parsing is done on the decimal digits so there is no float drift.
 */
export function toCents(value: string | number): number {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0
    return Math.round((value + Number.EPSILON) * 100)
  }
  const cleaned = value.replace(/[^0-9.\-]/g, '')
  if (!cleaned || cleaned === '-' || cleaned === '.') return 0
  const negative = cleaned.startsWith('-')
  const [whole = '0', frac = ''] = cleaned.replace(/-/g, '').split('.')
  const padded = (frac + '00').slice(0, 3)
  let cents = parseInt(whole || '0', 10) * 100 + parseInt(padded.slice(0, 2), 10)
  if (parseInt(padded[2] ?? '0', 10) >= 5) cents += 1
  return negative ? -cents : cents
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function fmtMoney(cents: number): string {
  return usd.format((cents || 0) / 100)
}

/** Value for an <input> showing dollars. */
export function centsToInput(cents: number): string {
  return ((cents || 0) / 100).toFixed(2)
}

export interface Totals {
  lineTotals: number[]
  subtotal: number
  discount: number
  taxableBase: number
  tax: number
  total: number
}

/**
 * Totals for a document. A flat discount is spread proportionally across
 * taxable and non-taxable lines so tax is only charged on what is really taxable.
 */
export function computeTotals(lines: LineItem[], taxRate: number, discountCents = 0): Totals {
  const lineTotals = lines.map((l) => Math.round((l.qty || 0) * (l.unitCents || 0)))
  const subtotal = lineTotals.reduce((a, b) => a + b, 0)
  const discount = Math.max(0, Math.min(discountCents || 0, Math.max(subtotal, 0)))
  const taxableGross = lines.reduce((sum, l, i) => sum + (l.taxable ? lineTotals[i] : 0), 0)
  const taxableBase =
    subtotal > 0 ? Math.round(taxableGross - (discount * taxableGross) / subtotal) : 0
  const tax = Math.round((taxableBase * (taxRate || 0)) / 100)
  return { lineTotals, subtotal, discount, taxableBase, tax, total: subtotal - discount + tax }
}

export function percentOf(cents: number, pct: number): number {
  return Math.round((cents * pct) / 100)
}

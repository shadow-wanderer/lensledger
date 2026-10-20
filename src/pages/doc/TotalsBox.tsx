import { computeTotals, fmtMoney } from '../../lib/money'
import type { LineItem } from '../../types'

export function TotalsBox({
  lines,
  taxRate,
  discountCents,
  depositPercent,
  paidCents = 0,
}: {
  lines: LineItem[]
  taxRate: number
  discountCents: number
  depositPercent?: number
  paidCents?: number
}) {
  const t = computeTotals(lines, taxRate, discountCents)
  const row = (label: string, value: string, strong = false) => (
    <div className={`flex justify-between ${strong ? 'border-t border-slate-300 pt-1 text-base font-semibold' : 'text-sm text-slate-600'}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
  return (
    <div className="ml-auto w-full max-w-xs space-y-1">
      {row('Subtotal', fmtMoney(t.subtotal))}
      {t.discount > 0 && row('Discount', `−${fmtMoney(t.discount)}`)}
      {row(`Tax (${taxRate}%)`, fmtMoney(t.tax))}
      {row('Total', fmtMoney(t.total), true)}
      {paidCents > 0 && row('Paid', `−${fmtMoney(paidCents)}`)}
      {paidCents > 0 && row('Balance due', fmtMoney(Math.max(0, t.total - paidCents)), true)}
      {!!depositPercent && paidCents === 0 && (
        <p className="pt-1 text-xs text-slate-500">
          Retainer ({depositPercent}%): {fmtMoney(Math.round((t.total * depositPercent) / 100))}
        </p>
      )}
    </div>
  )
}

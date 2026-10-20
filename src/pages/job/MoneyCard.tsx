import { balanceDue, docTotals, DOC_LABEL, STATUS_LABEL } from '../../lib/docs'
import { fmtMoney } from '../../lib/money'
import { Card } from '../../ui'
import { Link } from '../../router'
import type { Doc, Expense } from '../../types'

export function MoneyCard({ docs, expenses }: { docs: Doc[]; expenses: Expense[] }) {
  const invoices = docs.filter((d) => d.type === 'invoice' && d.status !== 'void')
  const billed = invoices.reduce((s, d) => s + docTotals(d).total, 0)
  const income = invoices.reduce((s, d) => s + d.paidCents, 0)
  const spent = expenses.reduce((s, e) => s + e.amountCents, 0)
  const profit = income - spent
  const ordered = [...docs].sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  return (
    <Card className="p-4">
      <h2 className="mb-2 font-semibold text-slate-900">Money</h2>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-slate-500">Invoiced</dt><dd>{fmtMoney(billed)}</dd></div>
        <div className="flex justify-between"><dt className="text-slate-500">Collected</dt><dd>{fmtMoney(income)}</dd></div>
        <div className="flex justify-between"><dt className="text-slate-500">Expenses</dt><dd>{fmtMoney(spent)}</dd></div>
        <div className="flex justify-between border-t pt-1 font-semibold">
          <dt>Profit so far</dt>
          <dd className={profit < 0 ? 'text-rose-600' : 'text-emerald-600'}>{fmtMoney(profit)}</dd>
        </div>
      </dl>
      <h3 className="mb-1 mt-4 text-xs font-medium uppercase text-slate-500">Documents</h3>
      {ordered.length === 0 ? (
        <p className="text-sm text-slate-500">None yet.</p>
      ) : (
        <ul className="space-y-1">
          {ordered.map((d) => (
            <li key={d.id} className="flex items-center justify-between text-sm">
              <Link to={`/docs/${d.id}`} className="text-indigo-700 hover:underline">
                {DOC_LABEL[d.type]} {d.number}
              </Link>
              <span className="text-xs text-slate-500">
                {d.type === 'invoice' && balanceDue(d) > 0 ? `${fmtMoney(balanceDue(d))} due` : STATUS_LABEL[d.status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

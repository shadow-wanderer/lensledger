import { DOC_LABEL } from '../../lib/docs'
import { fmtMoney } from '../../lib/money'
import { fmtDate } from '../../lib/dates'
import { Card } from '../../ui'
import { Link } from '../../router'
import { PAYMENT_METHODS, type Doc, type Payment } from '../../types'

export function TrailCards({ doc, source, children, payments }: { doc: Doc; source?: Doc; children: Doc[]; payments: Payment[] }) {
  return (
    <>
      {(source || children.length > 0) && (
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Paper trail</h2>
          <ul className="space-y-1 text-sm">
            {source && (
              <li>
                From{' '}
                <Link className="text-indigo-700 hover:underline" to={`/docs/${source.id}`}>
                  {DOC_LABEL[source.type]} {source.number}
                </Link>
              </li>
            )}
            {children.map((c) => (
              <li key={c.id}>
                →{' '}
                <Link className="text-indigo-700 hover:underline" to={`/docs/${c.id}`}>
                  {DOC_LABEL[c.type]} {c.number}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {doc.type === 'invoice' && (
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Payments</h2>
          {payments.length === 0 ? (
            <p className="text-sm text-slate-500">No payments yet.</p>
          ) : (
            <ul className="space-y-2">
              {payments.map((p) => (
                <li key={p.id} className="text-sm">
                  <div className="flex justify-between">
                    <span>{fmtMoney(p.amountCents)}</span>
                    <Link className="text-xs text-indigo-700 hover:underline" to={`/docs/${p.receiptId}`}>
                      Receipt
                    </Link>
                  </div>
                  <p className="text-xs text-slate-500">
                    {fmtDate(p.date)} · {PAYMENT_METHODS.find((m) => m.value === p.method)?.label}
                    {p.reference && ` · ${p.reference}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  )
}

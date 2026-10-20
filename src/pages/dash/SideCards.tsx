import { balanceDue, DOC_LABEL } from '../../lib/docs'
import { fmtMoney } from '../../lib/money'
import { Card } from '../../ui'
import { Link } from '../../router'
import type { Doc, Item, Job } from '../../types'

export function SideCards({
  finance,
  overdue,
  openQuotes,
  out,
  service,
  toDeliver,
}: {
  finance: boolean
  overdue: Doc[]
  openQuotes: Doc[]
  out: Item[]
  service: Item[]
  toDeliver: Job[]
}) {
  return (
    <div className="space-y-4">
      {finance && (overdue.length > 0 || openQuotes.length > 0) && (
        <Card className="p-4">
          <h2 className="mb-2 font-semibold text-slate-900">Needs follow-up</h2>
          <ul className="space-y-1.5 text-sm">
            {overdue.slice(0, 4).map((d) => (
              <li key={d.id}>
                <Link className="text-rose-700 hover:underline" to={`/docs/${d.id}`}>
                  {DOC_LABEL[d.type]} {d.number} · {fmtMoney(balanceDue(d))} overdue
                </Link>
              </li>
            ))}
            {openQuotes.slice(0, 4).map((d) => (
              <li key={d.id}>
                <Link className="text-indigo-700 hover:underline" to={`/docs/${d.id}`}>
                  Quote {d.number} awaiting answer
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {(out.length > 0 || service.length > 0) && (
        <Card className="p-4">
          <h2 className="mb-2 font-semibold text-slate-900">Gear watch</h2>
          <ul className="space-y-1.5 text-sm">
            {out.slice(0, 5).map((i) => (
              <li key={i.id}>
                <Link className="hover:underline" to={`/inventory/${i.id}`}>
                  {i.name} <span className="text-xs text-slate-500">with {i.holderLabel}</span>
                </Link>
              </li>
            ))}
            {service.slice(0, 4).map((i) => (
              <li key={i.id}>
                <Link className="text-amber-700 hover:underline" to={`/inventory/${i.id}`}>
                  {i.name} · {i.status === 'maintenance' ? 'in service' : 'service due'}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {toDeliver.length > 0 && finance && (
        <Card className="p-4">
          <h2 className="mb-2 font-semibold text-slate-900">To deliver ({toDeliver.length})</h2>
          <ul className="space-y-1.5 text-sm">
            {toDeliver.slice(0, 5).map((j) => (
              <li key={j.id}>
                <Link className="text-indigo-700 hover:underline" to={`/jobs/${j.id}`}>
                  {j.title}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

import { useMemo, useState } from 'react'
import { useCompany } from '../state'
import { byId, useClients, useDocs } from '../hooks'
import { balanceDue, DOC_LABEL, docTotals, isOverdue, STATUS_LABEL } from '../lib/docs'
import { fmtMoney } from '../lib/money'
import { fmtDate, todayISO } from '../lib/dates'
import { Badge, Button, Card, Empty, PageHeader, SearchBox, matches, type Tone } from '../ui'
import { Link, go } from '../router'
import { pill } from './jobUi'
import type { Doc, DocType } from '../types'

const TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'quote', label: 'Quotes' },
  { value: 'contract', label: 'Contracts' },
  { value: 'invoice', label: 'Invoices' },
  { value: 'receipt', label: 'Receipts' },
]

export function docTone(d: Doc, today: string): Tone {
  if (isOverdue(d, today)) return 'red'
  if (d.status === 'paid' || d.status === 'signed' || d.status === 'accepted' || d.status === 'issued') return 'green'
  if (d.status === 'partial' || d.status === 'sent') return 'amber'
  if (d.status === 'void' || d.status === 'declined') return 'red'
  return 'gray'
}

export function DocsPage({ filter }: { filter: string }) {
  const company = useCompany()
  const docs = useDocs(company.id)
  const clients = useClients(company.id)
  const [q, setQ] = useState('')
  const [openOnly, setOpenOnly] = useState(false)
  const clientMap = useMemo(() => byId(clients), [clients])
  const today = todayISO()

  const rows = useMemo(
    () =>
      docs
        .filter((d) => filter === 'all' || d.type === filter)
        .filter((d) => !openOnly || balanceDue(d) > 0)
        .filter((d) => matches(q, d.number, clientMap.get(d.clientId ?? '')?.name))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [docs, filter, openOnly, q, clientMap],
  )

  const outstanding = docs.reduce((s, d) => s + balanceDue(d), 0)
  const overdue = docs.filter((d) => isOverdue(d, today)).reduce((s, d) => s + balanceDue(d), 0)
  const newType: DocType = filter === 'all' || filter === 'receipt' ? 'quote' : (filter as DocType)

  return (
    <>
      <PageHeader
        title="Quotes, contracts & invoices"
        subtitle={`${fmtMoney(outstanding)} outstanding${overdue ? ` · ${fmtMoney(overdue)} overdue` : ''}`}
        actions={
          <>
            <Button onClick={() => go('/estimate')}>✨ Price a job</Button>
            <Button variant="primary" onClick={() => go(`/docs/new?type=${newType}`)}>＋ New {DOC_LABEL[newType].toLowerCase()}</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search number or client…" />
        <div className="flex flex-wrap gap-1">
          {TABS.map((t) => (
            <button key={t.value} onClick={() => go(t.value === 'all' ? '/docs' : `/docs?type=${t.value}`)} className={pill(filter === t.value)}>
              {t.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> Unpaid only
        </label>
      </div>
      {rows.length === 0 ? (
        <Empty
          title="Nothing here yet"
          hint="Start with a quote. When the client says yes, convert it to a contract, then an invoice, then record payments to issue receipts."
          action={<Button variant="primary" onClick={() => go('/docs/new?type=quote')}>＋ New quote</Button>}
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {rows.map((d) => (
            <Link key={d.id} to={`/docs/${d.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">
                  {DOC_LABEL[d.type]} {d.number}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {[clientMap.get(d.clientId ?? '')?.name ?? 'No client', fmtDate(d.issueDate), d.type === 'invoice' && d.dueDate && `due ${fmtDate(d.dueDate)}`].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {d.type === 'invoice' && balanceDue(d) > 0 && d.paidCents > 0 && (
                  <span className="text-xs text-slate-500">{fmtMoney(balanceDue(d))} left</span>
                )}
                <span className="font-semibold tabular-nums">{fmtMoney(docTotals(d).total)}</span>
                <Badge tone={docTone(d, today)}>{isOverdue(d, today) ? 'Overdue' : STATUS_LABEL[d.status]}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}
    </>
  )
}

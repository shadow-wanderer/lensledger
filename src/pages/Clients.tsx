import { useMemo, useState } from 'react'
import { db } from '../db/db'
import { blankClient } from '../db/clients'
import { useCompany } from '../state'
import { useClients, useDocs, useJobs } from '../hooks'
import { useToast } from '../toast'
import { docTotals, balanceDue } from '../lib/docs'
import { fmtMoney } from '../lib/money'
import { Badge, Button, Card, Empty, PageHeader, SearchBox, confirmAction, matches } from '../ui'
import { ClientForm, CLIENT_STATUS } from './ClientForm'
import { ImportClients } from './ImportClients'
import type { Client, ClientStatus } from '../types'

export function ClientsPage() {
  const company = useCompany()
  const clients = useClients(company.id)
  const jobs = useJobs(company.id)
  const docs = useDocs(company.id)
  const { run } = useToast()
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'all' | ClientStatus>('all')
  const [editing, setEditing] = useState<Client | null>(null)
  const [importing, setImporting] = useState(false)

  const rows = useMemo(
    () =>
      clients
        .filter((c) => (tab === 'all' ? c.status !== 'archived' : c.status === tab))
        .filter((c) => matches(q, c.name, c.organization, c.email, c.phone, c.zip))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [clients, q, tab],
  )

  const stats = (id: string) => {
    const mine = docs.filter((d) => d.clientId === id && d.type === 'invoice' && d.status !== 'void')
    return {
      jobs: jobs.filter((j) => j.clientId === id).length,
      billed: mine.reduce((s, d) => s + docTotals(d).total, 0),
      owed: mine.reduce((s, d) => s + balanceDue(d), 0),
    }
  }

  async function save(c: Client) {
    const ok = await run(() => db.clients.put(c), 'Client saved')
    if (ok !== undefined) setEditing(null)
  }

  async function remove(c: Client) {
    const linked = jobs.some((j) => j.clientId === c.id) || docs.some((d) => d.clientId === c.id)
    if (linked) {
      if (confirmAction(`${c.name} has jobs or documents, so it can't be deleted. Archive instead?`))
        await run(() => db.clients.update(c.id, { status: 'archived' }), 'Archived')
    } else if (confirmAction(`Delete ${c.name}?`)) await run(() => db.clients.delete(c.id), 'Deleted')
    setEditing(null)
  }

  const add = () => setEditing(blankClient(company.id))
  const tabs: { value: 'all' | ClientStatus; label: string }[] = [{ value: 'all', label: 'Active' }, ...CLIENT_STATUS]

  return (
    <>
      <PageHeader
        title="Clients"
        subtitle={`${clients.length} total`}
        actions={
          <>
            <Button onClick={() => setImporting(true)}>Import CSV</Button>
            <Button variant="primary" onClick={add}>＋ New client</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search name, email, phone, ZIP…" />
        <div className="flex flex-wrap gap-1">
          {tabs.map((s) => (
            <button
              key={s.value}
              onClick={() => setTab(s.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${tab === s.value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty
          title={clients.length ? 'No clients match' : 'No clients yet'}
          hint="Add your first client, or import a spreadsheet of contacts."
          action={<Button variant="primary" onClick={add}>＋ New client</Button>}
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {rows.map((c) => {
            const s = stats(c.id)
            const st = CLIENT_STATUS.find((x) => x.value === c.status)!
            return (
              <button key={c.id} onClick={() => setEditing(c)} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">
                    {c.name} {c.organization && <span className="font-normal text-slate-500">· {c.organization}</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">{[c.email, c.phone, c.zip].filter(Boolean).join(' · ') || 'No contact details'}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>{s.jobs} job{s.jobs === 1 ? '' : 's'}</span>
                  {s.owed > 0 && <Badge tone="red">{fmtMoney(s.owed)} due</Badge>}
                  <Badge tone={st.tone}>{st.label}</Badge>
                </div>
              </button>
            )
          })}
        </Card>
      )}

      {editing && (
        <ClientForm
          client={editing}
          isNew={!clients.some((c) => c.id === editing.id)}
          onSave={save}
          onDelete={() => remove(editing)}
          onClose={() => setEditing(null)}
        />
      )}
      {importing && <ImportClients onClose={() => setImporting(false)} />}
    </>
  )
}

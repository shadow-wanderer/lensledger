import { useEffect, useState } from 'react'
import { db } from '../db/db'
import { blankDoc, saveDoc } from '../db/accounting'
import { DEFAULT_TERMS } from '../db/defaults'
import { useCompany } from '../state'
import { useClients, useDocOne, useJobs, useTemplates } from '../hooks'
import { useToast } from '../toast'
import { centsToInput, toCents } from '../lib/money'
import { DOC_LABEL, isLocked } from '../lib/docs'
import { Button, Card, Empty, PageHeader, TextArea, TextInput } from '../ui'
import { go } from '../router'
import { LineEditor } from './doc/LineEditor'
import { TotalsBox } from './doc/TotalsBox'
import { HeaderFields } from './doc/HeaderFields'
import { ContractFields } from './doc/ContractFields'
import type { Doc, DocType } from '../types'

export function DocEditor({ editId, query }: { editId?: string; query: URLSearchParams }) {
  const existing = useDocOne(editId ?? '__none__')
  if (editId && existing === undefined) return <p className="text-slate-500">Loading…</p>
  if (editId && existing === null) return <Empty title="Document not found" action={<Button onClick={() => go('/docs')}>Back</Button>} />
  return <EditorBody initial={editId ? (existing as Doc) : undefined} query={query} />
}

function EditorBody({ initial, query }: { initial?: Doc; query: URLSearchParams }) {
  const company = useCompany()
  const clients = useClients(company.id)
  const jobs = useJobs(company.id)
  const templates = useTemplates(company.id)
  const { run, toast } = useToast()
  const q = query.get('type')
  const wantedType: DocType = q === 'contract' || q === 'invoice' ? q : 'quote'
  const [doc, setDoc] = useState<Doc>(
    () =>
      initial ??
      blankDoc(company, wantedType, {
        clientId: query.get('client') ?? undefined,
        jobId: query.get('job') ?? undefined,
        terms: DEFAULT_TERMS,
      }),
  )
  const [discount, setDiscount] = useState(centsToInput(doc.discountCents))
  const set = <K extends keyof Doc>(k: K, v: Doc[K]) => setDoc((p) => ({ ...p, [k]: v }))
  const locked = !!initial && isLocked(initial)

  useEffect(() => {
    if (locked && initial) toast(`${initial.number} is locked and can't be edited.`, 'error')
  }, [locked, initial, toast])

  async function save() {
    if (doc.type === 'contract' && !doc.body.trim()) return toast('Pick a template or write the contract text.', 'error')
    const saved = await run(() => saveDoc({ ...doc, discountCents: toCents(discount) }))
    if (!saved) return
    toast(`${DOC_LABEL[saved.type]} ${saved.number} saved`)
    if (saved.jobId && saved.type === 'quote') {
      const j = await db.jobs.get(saved.jobId)
      if (j && j.status === 'inquiry') await db.jobs.update(j.id, { status: 'quoted' })
    }
    go(`/docs/${saved.id}`)
  }

  return (
    <>
      <PageHeader
        title={`${initial ? 'Edit' : 'New'} ${DOC_LABEL[doc.type].toLowerCase()}${doc.number ? ` ${doc.number}` : ''}`}
        actions={
          <>
            <Button onClick={() => go(initial ? `/docs/${initial.id}` : '/docs')}>Cancel</Button>
            <Button variant="primary" disabled={locked} onClick={() => void save()}>Save</Button>
          </>
        }
      />
      <div className="space-y-4">
        <HeaderFields doc={doc} setDoc={setDoc} clients={clients} jobs={jobs} canPickType={!initial} />
        <Card className="space-y-4 p-4">
          <LineEditor lines={doc.lines} onChange={(l) => set('lines', l)} />
          <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
            <TextInput label="Sales tax rate (%)" type="number" step="0.01" min="0" value={doc.taxRate} onChange={(e) => set('taxRate', e.target.value === '' ? 0 : Number(e.target.value))} />
            <TextInput label="Discount ($)" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
            <TextInput label="Retainer (%)" type="number" min="0" max="100" value={doc.depositPercent} onChange={(e) => set('depositPercent', Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
          </div>
          <TotalsBox lines={doc.lines} taxRate={doc.taxRate} discountCents={toCents(discount)} depositPercent={doc.type !== 'invoice' ? doc.depositPercent : undefined} paidCents={doc.paidCents} />
        </Card>
        {doc.type === 'contract' && (
          <ContractFields
            doc={doc}
            onBody={(t) => set('body', t)}
            company={company}
            client={clients.find((c) => c.id === doc.clientId)}
            job={jobs.find((j) => j.id === doc.jobId)}
            templates={templates}
          />
        )}
        <Card className="grid gap-3 p-4 sm:grid-cols-2">
          <TextArea label="Notes shown to client" value={doc.notes} onChange={(e) => set('notes', e.target.value)} />
          <TextArea label="Payment terms" value={doc.terms} onChange={(e) => set('terms', e.target.value)} />
        </Card>
      </div>
    </>
  )
}

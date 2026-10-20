import { useState } from 'react'
import { useCompany } from '../state'
import { useClients, useDocOne, useDocs, usePayments } from '../hooks'
import { DOC_LABEL, STATUS_LABEL } from '../lib/docs'
import { todayISO } from '../lib/dates'
import { Badge, Button, Empty, PageHeader } from '../ui'
import { go } from '../router'
import { DocPaper } from './doc/DocPaper'
import { PaymentModal } from './doc/PaymentModal'
import { SignModal } from './doc/SignModal'
import { ActionBar } from './doc/ActionBar'
import { TrailCards } from './doc/TrailCards'
import { docTone } from './Docs'

export function DocView({ id }: { id: string }) {
  const company = useCompany()
  const doc = useDocOne(id)
  const clients = useClients(company.id)
  const allDocs = useDocs(company.id)
  const payments = usePayments(company.id)
  const [paying, setPaying] = useState(false)
  const [signing, setSigning] = useState(false)

  if (doc === undefined) return <p className="text-slate-500">Loading…</p>
  if (doc === null || doc.companyId !== company.id) {
    return <Empty title="Document not found" action={<Button onClick={() => go('/docs')}>Back</Button>} />
  }

  const client = clients.find((c) => c.id === doc.clientId)
  const source = allDocs.find((d) => d.id === doc.sourceId)
  const children = allDocs.filter((d) => d.sourceId === doc.id)
  const myPayments = payments.filter((p) => p.invoiceId === doc.id).sort((a, b) => a.date.localeCompare(b.date))

  return (
    <>
      <PageHeader
        title={`${DOC_LABEL[doc.type]} ${doc.number}`}
        subtitle={client?.name}
        actions={
          <>
            <Button onClick={() => go('/docs')}>← All documents</Button>
            <Badge tone={docTone(doc, todayISO())}>{STATUS_LABEL[doc.status]}</Badge>
          </>
        }
      />
      <ActionBar doc={doc} company={company} client={client} onPay={() => setPaying(true)} onSign={() => setSigning(true)} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DocPaper doc={doc} company={company} client={client} />
        </div>
        <div className="no-print space-y-4">
          <TrailCards doc={doc} source={source} children={children} payments={myPayments} />
        </div>
      </div>
      {paying && <PaymentModal invoice={doc} onClose={() => setPaying(false)} />}
      {signing && <SignModal doc={doc} client={client} onClose={() => setSigning(false)} />}
    </>
  )
}

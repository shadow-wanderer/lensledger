import { Card, Select, TextInput } from '../../ui'
import { DOC_LABEL } from '../../lib/docs'
import type { Client, Doc, DocType, Job } from '../../types'

const TYPES: DocType[] = ['quote', 'contract', 'invoice']

export function HeaderFields({
  doc,
  setDoc,
  clients,
  jobs,
  canPickType,
}: {
  doc: Doc
  setDoc: (fn: (p: Doc) => Doc) => void
  clients: Client[]
  jobs: Job[]
  canPickType: boolean
}) {
  const set = <K extends keyof Doc>(k: K, v: Doc[K]) => setDoc((p) => ({ ...p, [k]: v }))
  const jobChoices = jobs.filter((j) => !doc.clientId || !j.clientId || j.clientId === doc.clientId)

  return (
    <Card className="grid gap-3 p-4 sm:grid-cols-4">
      {canPickType && (
        <Select label="Type" value={doc.type} onChange={(e) => set('type', e.target.value as DocType)}>
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {DOC_LABEL[t]}
            </option>
          ))}
        </Select>
      )}
      <Select
        label="Client"
        value={doc.clientId ?? ''}
        onChange={(e) => setDoc((p) => ({ ...p, clientId: e.target.value || undefined, jobId: undefined }))}
      >
        <option value="">— none —</option>
        {clients
          .filter((c) => c.status !== 'archived' || c.id === doc.clientId)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
      </Select>
      <Select
        label="Job"
        value={doc.jobId ?? ''}
        onChange={(e) => {
          const j = jobs.find((x) => x.id === e.target.value)
          setDoc((p) => ({ ...p, jobId: j?.id, clientId: p.clientId ?? j?.clientId }))
        }}
      >
        <option value="">— none —</option>
        {jobChoices.map((j) => (
          <option key={j.id} value={j.id}>
            {j.title}
          </option>
        ))}
      </Select>
      <TextInput label="Issue date" type="date" value={doc.issueDate} onChange={(e) => set('issueDate', e.target.value)} />
      <TextInput
        label={doc.type === 'quote' ? 'Valid until' : 'Due date'}
        type="date"
        value={doc.dueDate}
        onChange={(e) => set('dueDate', e.target.value)}
      />
    </Card>
  )
}

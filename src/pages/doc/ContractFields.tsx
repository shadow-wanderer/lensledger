import { useState } from 'react'
import { mergeValues, renderContract } from '../../lib/contract'
import { useToast } from '../../toast'
import { Card, Select, TextArea } from '../../ui'
import type { Client, Company, ContractTemplate, Doc, Job } from '../../types'

export function ContractFields({
  doc,
  onBody,
  company,
  client,
  job,
  templates,
}: {
  doc: Doc
  onBody: (text: string) => void
  company: Company
  client?: Client
  job?: Job
  templates: ContractTemplate[]
}) {
  const { toast } = useToast()
  const [templateId, setTemplateId] = useState('')

  function apply(id: string) {
    setTemplateId(id)
    const t = templates.find((x) => x.id === id)
    if (!t) return
    const { text, missing } = renderContract(t.body, mergeValues(company, client, job, doc))
    onBody(text)
    if (missing.length) toast(`Unknown fields left as-is: ${missing.join(', ')}`, 'error')
  }

  return (
    <Card className="space-y-3 p-4">
      <Select
        label="Start from a template"
        value={templateId}
        onChange={(e) => apply(e.target.value)}
        hint="Client name, dates and totals are filled in for you. If you change the client or prices later, re-apply the template."
      >
        <option value="">— choose —</option>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </Select>
      <TextArea label="Contract text" rows={14} value={doc.body} onChange={(e) => onBody(e.target.value)} />
    </Card>
  )
}

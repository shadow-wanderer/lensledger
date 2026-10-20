import { useState } from 'react'
import { db } from '../db/db'
import { useCompany } from '../state'
import { useTemplates } from '../hooks'
import { useToast } from '../toast'
import { newId } from '../lib/hash'
import { MERGE_FIELDS } from '../lib/merge'
import { Button, Card, Modal, TextArea, TextInput, confirmAction } from '../ui'
import type { ContractTemplate } from '../types'

export function TemplatesEditor() {
  const company = useCompany()
  const templates = useTemplates(company.id)
  const { run } = useToast()
  const [editing, setEditing] = useState<ContractTemplate | null>(null)

  return (
    <Card className="space-y-3 p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">Contract templates</h2>
        <Button size="sm" onClick={() => setEditing({ id: newId(), companyId: company.id, name: '', body: '' })}>＋ New template</Button>
      </div>
      <ul className="divide-y divide-slate-100">
        {templates.map((t) => (
          <li key={t.id} className="flex items-center justify-between py-2">
            <span className="text-sm text-slate-800">{t.name}</span>
            <Button size="sm" variant="ghost" onClick={() => setEditing(t)}>Edit</Button>
          </li>
        ))}
        {templates.length === 0 && <li className="py-2 text-sm text-slate-500">No templates yet.</li>}
      </ul>
      {editing && (
        <Modal title={editing.name || 'New template'} wide onClose={() => setEditing(null)}>
          <div className="space-y-3">
            <TextInput label="Template name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            <TextArea label="Contract text" rows={14} value={editing.body} onChange={(e) => setEditing({ ...editing, body: e.target.value })} />
            <p className="text-xs text-slate-500">
              Fill-in fields (replaced automatically): {MERGE_FIELDS.map((f) => `{{${f}}}`).join('  ')}
            </p>
            <p className="rounded bg-amber-50 p-2 text-xs text-amber-800">
              Starter templates are general-purpose examples, not legal advice. Have an attorney review your contract before relying on it.
            </p>
            <div className="flex items-center justify-between">
              <div>
                {templates.some((t) => t.id === editing.id) && (
                  <Button variant="ghost" onClick={async () => {
                    if (!confirmAction('Delete this template?')) return
                    await run(() => db.templates.delete(editing.id), 'Deleted')
                    setEditing(null)
                  }}>Delete</Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setEditing(null)}>Cancel</Button>
                <Button variant="primary" disabled={!editing.name.trim() || !editing.body.trim()} onClick={async () => {
                  const ok = await run(async () => { await db.templates.put(editing); return true }, 'Template saved')
                  if (ok) setEditing(null)
                }}>Save</Button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </Card>
  )
}

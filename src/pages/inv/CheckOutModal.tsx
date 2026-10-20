import { useState } from 'react'
import { checkOutMany } from '../../db/inventory'
import { useApp } from '../../state'
import { useJobs } from '../../hooks'
import { useCompany } from '../../state'
import { useToast } from '../../toast'
import { todayISO } from '../../lib/dates'
import { Button, Modal, Select, TextInput } from '../../ui'
import type { Item } from '../../types'

/** Check one or more items out to a team member or a job. */
export function CheckOutModal({ items, onClose }: { items: Item[]; onClose: () => void }) {
  const company = useCompany()
  const { members, me, actor } = useApp()
  const jobs = useJobs(company.id)
  const { toast } = useToast()
  const [kind, setKind] = useState<'member' | 'job'>('member')
  const [target, setTarget] = useState(me?.id ?? '')
  const [note, setNote] = useState('')

  const today = todayISO()
  const activeJobs = jobs
    .filter((j) => j.status !== 'cancelled' && j.status !== 'completed' && (!j.date || j.date >= today))
    .sort((a, b) => a.date.localeCompare(b.date))
  const options = kind === 'member' ? members.filter((m) => m.active) : activeJobs
  const label = (id: string) => (kind === 'member' ? members.find((m) => m.id === id)?.name : jobs.find((j) => j.id === id)?.title) ?? ''

  async function submit() {
    if (!target) return toast('Choose who or what it is going to.', 'error')
    const r = await checkOutMany(items.map((i) => i.id), { type: kind, id: target, label: label(target) }, actor, note)
    if (r.skipped.length) toast(r.skipped.map((s) => s.reason).join(' '), 'error')
    if (r.done.length) toast(`Checked out ${r.done.length} item${r.done.length === 1 ? '' : 's'} to ${label(target)}`)
    onClose()
  }

  return (
    <Modal title={`Check out ${items.length === 1 ? items[0].name : `${items.length} items`}`} onClose={onClose}>
      <div className="space-y-3">
        <div className="flex gap-2">
          {(['member', 'job'] as const).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKind(k)
                setTarget(k === 'member' ? (me?.id ?? '') : '')
              }}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm ${kind === k ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-300 text-slate-600'}`}
            >
              {k === 'member' ? 'To a team member' : 'To a job'}
            </button>
          ))}
        </div>
        <Select label={kind === 'member' ? 'Team member' : 'Job'} value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="">— choose —</option>
          {kind === 'member'
            ? members.filter((m) => m.active).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)
            : activeJobs.map((j) => <option key={j.id} value={j.id}>{j.title}{j.date ? ` (${j.date})` : ''}</option>)}
        </Select>
        {options.length === 0 && <p className="text-xs text-slate-500">{kind === 'job' ? 'No upcoming jobs. Create one in Jobs first.' : 'No team members.'}</p>}
        <TextInput label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => void submit()}>Check out</Button>
        </div>
      </div>
    </Modal>
  )
}

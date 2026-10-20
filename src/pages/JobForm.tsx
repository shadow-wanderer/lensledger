import { useMemo, useState } from 'react'
import { SHOOT_TYPES } from '../data/florida'
import { findGearConflicts, findStaffConflicts } from '../lib/conflicts'
import { Button, Modal, Select, TextArea, TextInput } from '../ui'
import { JOB_STATUSES, type Client, type Item, type Job, type JobStatus, type Member, type ShootType } from '../types'

export function JobForm({
  job,
  isNew,
  clients,
  members,
  items,
  allJobs,
  onSave,
  onClose,
}: {
  job: Job
  isNew: boolean
  clients: Client[]
  members: Member[]
  items: Item[]
  allJobs: Job[]
  onSave: (j: Job) => void
  onClose: () => void
}) {
  const [j, setJ] = useState(job)
  const set = <K extends keyof Job>(k: K, v: Job[K]) => setJ((p) => ({ ...p, [k]: v }))
  const toggle = (k: 'memberIds' | 'gearIds', id: string) =>
    setJ((p) => ({ ...p, [k]: p[k].includes(id) ? p[k].filter((x) => x !== id) : [...p[k], id] }))

  const gearClash = useMemo(() => (j.date ? findGearConflicts(j, allJobs) : []), [j, allJobs])
  const staffClash = useMemo(() => (j.date ? findStaffConflicts(j, allJobs) : []), [j, allJobs])
  const nameOf = (id: string, list: { id: string; name: string }[]) => list.find((x) => x.id === id)?.name ?? 'Unknown'
  const activeMembers = members.filter((m) => m.active || j.memberIds.includes(m.id))
  const usableItems = items.filter((i) => i.status !== 'retired' || j.gearIds.includes(i.id))

  return (
    <Modal title={isNew ? 'New job' : j.title || 'Job'} onClose={onClose} wide>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (j.title.trim()) onSave({ ...j, title: j.title.trim() })
        }}
      >
        <TextInput label="Job title" required autoFocus value={j.title} onChange={(e) => set('title', e.target.value)} placeholder="Smith wedding" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Select label="Client" value={j.clientId ?? ''} onChange={(e) => set('clientId', e.target.value || undefined)}>
            <option value="">— none —</option>
            {clients.filter((c) => c.status !== 'archived' || c.id === j.clientId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="Type" value={j.type} onChange={(e) => set('type', e.target.value as ShootType)}>
            {Object.entries(SHOOT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
          <Select label="Status" value={j.status} onChange={(e) => set('status', e.target.value as JobStatus)}>
            {JOB_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <TextInput label="Date" type="date" value={j.date} onChange={(e) => set('date', e.target.value)} />
          <TextInput label="Start" type="time" value={j.startTime} onChange={(e) => set('startTime', e.target.value)} />
          <TextInput label="End" type="time" value={j.endTime} onChange={(e) => set('endTime', e.target.value)} />
        </div>
        {j.startTime && j.endTime && j.endTime <= j.startTime && (
          <p className="text-xs text-rose-600">End time must be after the start time.</p>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <TextInput className="sm:col-span-2" label="Location" value={j.location} onChange={(e) => set('location', e.target.value)} />
          <TextInput label="Location ZIP" inputMode="numeric" value={j.zip} onChange={(e) => set('zip', e.target.value)} />
        </div>

        <fieldset>
          <legend className="mb-1 text-xs font-medium text-slate-600">Assigned team</legend>
          <div className="flex flex-wrap gap-2">
            {activeMembers.map((m) => (
              <label key={m.id} className={`cursor-pointer rounded-full px-3 py-1 text-xs ring-1 ${j.memberIds.includes(m.id) ? 'bg-indigo-600 text-white ring-indigo-600' : 'bg-white text-slate-600 ring-slate-300'}`}>
                <input type="checkbox" className="sr-only" checked={j.memberIds.includes(m.id)} onChange={() => toggle('memberIds', m.id)} />
                {m.name}
              </label>
            ))}
          </div>
          {staffClash.map((c, i) => (
            <p key={i} className="mt-1 text-xs text-amber-700">⚠ {nameOf(c.refId, members)} is also booked on “{c.otherJobTitle}” that day.</p>
          ))}
        </fieldset>

        <fieldset>
          <legend className="mb-1 text-xs font-medium text-slate-600">Gear for this job ({j.gearIds.length})</legend>
          <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
            {usableItems.length === 0 && <p className="text-xs text-slate-500">No gear in inventory yet.</p>}
            {usableItems.map((i) => (
              <label key={i.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={j.gearIds.includes(i.id)} onChange={() => toggle('gearIds', i.id)} />
                <span>{i.name}</span>
                <span className="text-xs text-slate-400">{i.tag}</span>
                {i.status !== 'available' && <span className="text-xs text-amber-700">({i.status === 'out' ? `out with ${i.holderLabel}` : i.status})</span>}
              </label>
            ))}
          </div>
          {gearClash.map((c, i) => (
            <p key={i} className="mt-1 text-xs text-amber-700">⚠ {nameOf(c.refId, items)} is also reserved for “{c.otherJobTitle}” at the same time.</p>
          ))}
        </fieldset>

        <TextArea label="Notes" value={j.notes} onChange={(e) => set('notes', e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={!!j.startTime && !!j.endTime && j.endTime <= j.startTime}>Save job</Button>
        </div>
      </form>
    </Modal>
  )
}

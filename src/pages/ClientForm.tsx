import { useState } from 'react'
import { Link } from '../router'
import { Button, Modal, Select, TextArea, TextInput, type Tone } from '../ui'
import type { Client, ClientStatus } from '../types'

export const CLIENT_STATUS: { value: ClientStatus; label: string; tone: Tone }[] = [
  { value: 'lead', label: 'Lead', tone: 'amber' },
  { value: 'booked', label: 'Booked', tone: 'green' },
  { value: 'past', label: 'Past client', tone: 'gray' },
  { value: 'archived', label: 'Archived', tone: 'gray' },
]

export function ClientForm({
  client,
  isNew,
  onSave,
  onDelete,
  onClose,
}: {
  client: Client
  isNew: boolean
  onSave: (c: Client) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [c, setC] = useState(client)
  const set = <K extends keyof Client>(k: K, v: Client[K]) => setC((p) => ({ ...p, [k]: v }))
  return (
    <Modal title={isNew ? 'New client' : c.name || 'Client'} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (c.name.trim()) onSave({ ...c, name: c.name.trim() })
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Name" required autoFocus value={c.name} onChange={(e) => set('name', e.target.value)} />
          <TextInput label="Organization" value={c.organization} onChange={(e) => set('organization', e.target.value)} />
          <TextInput label="Email" type="email" value={c.email} onChange={(e) => set('email', e.target.value)} />
          <TextInput label="Phone" type="tel" value={c.phone} onChange={(e) => set('phone', e.target.value)} />
        </div>
        <TextInput label="Street address" value={c.address} onChange={(e) => set('address', e.target.value)} />
        <div className="grid grid-cols-3 gap-3">
          <TextInput label="City" value={c.city} onChange={(e) => set('city', e.target.value)} />
          <TextInput label="State" value={c.state} onChange={(e) => set('state', e.target.value)} />
          <TextInput label="ZIP" inputMode="numeric" value={c.zip} onChange={(e) => set('zip', e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Status" value={c.status} onChange={(e) => set('status', e.target.value as ClientStatus)}>
            {CLIENT_STATUS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
          <TextInput label="How they found you" value={c.source} onChange={(e) => set('source', e.target.value)} placeholder="Referral, Instagram…" />
        </div>
        <TextArea label="Notes" value={c.notes} onChange={(e) => set('notes', e.target.value)} />
        <div className="flex items-center justify-between pt-2">
          <div>
            {!isNew && (
              <Button variant="ghost" onClick={onDelete}>
                Delete
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {!isNew && (
              <Link
                to={`/docs/new?type=quote&client=${c.id}`}
                className="inline-flex items-center rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                onClick={onClose}
              >
                New quote
              </Link>
            )}
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit">
              Save
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

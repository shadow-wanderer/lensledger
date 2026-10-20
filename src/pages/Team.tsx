import { useState } from 'react'
import { blankMember, saveMember, setMemberActive } from '../db/company'
import { useApp, useCompany } from '../state'
import { useToast } from '../toast'
import { hashPin } from '../lib/hash'
import { centsToInput, fmtMoney, toCents } from '../lib/money'
import { Badge, Button, Card, Modal, PageHeader, Select, TextInput } from '../ui'
import { ROLES, type Member, type Role } from '../types'

export function TeamPage() {
  const company = useCompany()
  const { members } = useApp()
  const { run } = useToast()
  const [editing, setEditing] = useState<Member | null>(null)
  const sorted = [...members].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name))

  return (
    <>
      <PageHeader
        title="Team"
        subtitle="Add people as you hire. They can be assigned to jobs and gear right away."
        actions={<Button variant="primary" onClick={() => setEditing(blankMember(company.id, '', 'photographer'))}>＋ Add team member</Button>}
      />
      <Card className="divide-y divide-slate-100">
        {sorted.map((m) => (
          <button key={m.id} onClick={() => setEditing(m)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
            <div className="min-w-0">
              <p className={`truncate font-medium ${m.active ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{m.name}</p>
              <p className="truncate text-xs text-slate-500">{[m.email, m.phone].filter(Boolean).join(' · ') || 'No contact details'}</p>
            </div>
            <div className="flex items-center gap-2">
              {m.rateCents > 0 && <span className="text-xs text-slate-500">{fmtMoney(m.rateCents)}/hr</span>}
              {m.pinHash && <span title="PIN set">🔒</span>}
              <Badge tone={m.role === 'owner' || m.role === 'admin' ? 'indigo' : 'gray'}>{ROLES.find((r) => r.value === m.role)?.label}</Badge>
              {!m.active && <Badge tone="red">Inactive</Badge>}
            </div>
          </button>
        ))}
      </Card>
      <p className="mt-3 text-xs text-slate-500">
        Roles control which screens each person sees. This app stores data on this device, so roles keep things tidy
        rather than act as a security lock.
      </p>
      {editing && (
        <MemberForm
          member={editing}
          isNew={!members.some((m) => m.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={async (m, pin) => {
            const ok = await run(async () => {
              const toSave = { ...m }
              if (pin === null) delete toSave.pinHash
              else if (pin) toSave.pinHash = await hashPin(pin, m.id)
              await saveMember(toSave)
              return true
            }, 'Saved')
            if (ok) setEditing(null)
          }}
          onToggle={async (m) => {
            const ok = await run(async () => {
              await setMemberActive(m.id, !m.active)
              return true
            }, m.active ? 'Deactivated' : 'Reactivated')
            if (ok) setEditing(null)
          }}
        />
      )}
    </>
  )
}

function MemberForm({ member, isNew, onSave, onToggle, onClose }: {
  member: Member
  isNew: boolean
  /** pin: undefined = keep as is, null = remove, string = set new. */
  onSave: (m: Member, pin?: string | null) => void
  onToggle: (m: Member) => void
  onClose: () => void
}) {
  const [m, setM] = useState(member)
  const [rate, setRate] = useState(centsToInput(member.rateCents))
  const [pinText, setPinText] = useState('')
  const [removePin, setRemovePin] = useState(false)
  const pin: string | null | undefined = removePin ? null : pinText ? pinText : undefined
  const set = <K extends keyof Member>(k: K, v: Member[K]) => setM((p) => ({ ...p, [k]: v }))
  const roleInfo = ROLES.find((r) => r.value === m.role)

  return (
    <Modal title={isNew ? 'Add team member' : m.name} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (m.name.trim()) onSave({ ...m, name: m.name.trim(), rateCents: toCents(rate) }, pin)
        }}
      >
        <TextInput label="Name" required autoFocus value={m.name} onChange={(e) => set('name', e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Email" type="email" value={m.email} onChange={(e) => set('email', e.target.value)} />
          <TextInput label="Phone" type="tel" value={m.phone} onChange={(e) => set('phone', e.target.value)} />
          <Select label="Role" value={m.role} onChange={(e) => set('role', e.target.value as Role)} hint={roleInfo?.blurb}>
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </Select>
          <TextInput label="Hourly rate ($)" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
        <TextInput
          label={member.pinHash ? 'New PIN (leave blank to keep the current one)' : 'Optional PIN'}
          type="password"
          inputMode="numeric"
          maxLength={8}
          disabled={removePin}
          value={pinText}
          onChange={(e) => setPinText(e.target.value.replace(/\D/g, ''))}
          hint="A PIN is asked when someone switches to this person on a shared device."
        />
        {member.pinHash && (
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={removePin} onChange={(e) => setRemovePin(e.target.checked)} /> Remove this person's PIN
          </label>
        )}
        <div className="flex items-center justify-between pt-2">
          <div>{!isNew && <Button variant="ghost" onClick={() => onToggle(member)}>{member.active ? 'Deactivate' : 'Reactivate'}</Button>}</div>
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit">Save</Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

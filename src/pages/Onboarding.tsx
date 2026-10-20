import { useState } from 'react'
import { createCompany } from '../db/company'
import { useApp } from '../state'
import { useToast } from '../toast'
import { go } from '../router'
import { Button, Card, Modal, TextInput } from '../ui'
import { BrandMark } from '../components/BrandMark'

function Form({ first, onDone, onCancel }: { first?: boolean; onDone?: () => void; onCancel?: () => void }) {
  const { selectCompany } = useApp()
  const { run } = useToast()
  const [name, setName] = useState('')
  const [owner, setOwner] = useState('')
  const [email, setEmail] = useState('')
  const [zip, setZip] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    const r = await run(() => createCompany({ name, zip: zip.trim(), email: email.trim() }, { name: owner || 'Owner', email }), 'Company created')
    setBusy(false)
    if (r) {
      selectCompany(r.company.id)
      go('/dashboard')
      onDone?.()
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <TextInput label="Business name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunshine Photography" />
      <TextInput label="Your name" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="Owner" />
      <div className="grid gap-3 sm:grid-cols-2">
        <TextInput label="Business email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextInput label="Home ZIP code" inputMode="numeric" maxLength={10} value={zip} onChange={(e) => setZip(e.target.value)} hint="Used to price quotes for your area." />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        {!first && <Button onClick={onCancel}>Cancel</Button>}
        <Button variant="primary" type="submit" disabled={busy || !name.trim()}>
          {first ? 'Get started' : 'Create company'}
        </Button>
      </div>
    </form>
  )
}

export function Onboarding({ first, onDone, onCancel }: { first?: boolean; onDone?: () => void; onCancel?: () => void }) {
  if (!first) {
    return (
      <Modal title="Add a company" onClose={() => onCancel?.()}>
        <p className="mb-3 text-sm text-slate-500">Each company has its own clients, inventory, team and books.</p>
        <Form onDone={onDone} onCancel={onCancel} />
      </Modal>
    )
  }
  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <Card className="w-full max-w-md p-6">
        <div className="mb-5 text-center">
          <BrandMark className="mx-auto mb-3 h-14 w-14" />
          <h1 className="text-2xl font-semibold text-slate-900">Welcome to LensLedger</h1>
          <p className="mt-1 text-sm text-slate-500">
            Jobs, gear, quotes, contracts and invoices in one place. Everything stays on this device.
          </p>
        </div>
        <Form first />
      </Card>
    </div>
  )
}

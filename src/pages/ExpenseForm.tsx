import { useState } from 'react'
import { useCompany } from '../state'
import { useJobs } from '../hooks'
import { useToast } from '../toast'
import { newId } from '../lib/hash'
import { centsToInput, toCents } from '../lib/money'
import { todayISO } from '../lib/dates'
import { fileToDataUrl } from '../lib/image'
import { Button, Modal, Select, TextInput } from '../ui'
import { EXPENSE_CATEGORIES, type Expense } from '../types'

export function blankExpense(companyId: string, memberId?: string): Expense {
  return {
    id: newId(),
    companyId,
    memberId,
    date: todayISO(),
    vendor: '',
    category: 'Gear',
    amountCents: 0,
    note: '',
    createdAt: new Date().toISOString(),
  }
}

export function ExpenseForm({
  expense,
  isNew,
  onSave,
  onDelete,
  onClose,
}: {
  expense: Expense
  isNew: boolean
  onSave: (e: Expense) => void
  onDelete: () => void
  onClose: () => void
}) {
  const company = useCompany()
  const jobs = useJobs(company.id)
  const { run } = useToast()
  const [e, setE] = useState(expense)
  const [amount, setAmount] = useState(centsToInput(expense.amountCents))
  const [miles, setMiles] = useState(expense.miles ? String(expense.miles) : '')
  const set = <K extends keyof Expense>(k: K, v: Expense[K]) => setE((p) => ({ ...p, [k]: v }))
  const mileage = e.category === 'Mileage'
  const milesNum = Number(miles) || 0
  const cents = mileage && milesNum > 0 ? Math.round(milesNum * company.mileageRateCents) : toCents(amount)

  return (
    <Modal title={isNew ? 'Add expense' : 'Edit expense'} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (cents > 0) onSave({ ...e, amountCents: cents, miles: mileage && milesNum > 0 ? milesNum : undefined })
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Date" type="date" value={e.date} onChange={(ev) => set('date', ev.target.value)} />
          <Select label="Category" value={e.category} onChange={(ev) => set('category', ev.target.value)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <TextInput label="Vendor / payee" value={e.vendor} onChange={(ev) => set('vendor', ev.target.value)} autoFocus />
          {mileage ? (
            <TextInput
              label="Miles driven"
              type="number"
              min="0"
              step="0.1"
              value={miles}
              onChange={(ev) => setMiles(ev.target.value)}
              hint={`$${centsToInput(company.mileageRateCents)}/mile = $${centsToInput(cents)}`}
            />
          ) : (
            <TextInput label="Amount ($)" inputMode="decimal" value={amount} onChange={(ev) => setAmount(ev.target.value)} />
          )}
        </div>
        <Select label="Job (optional)" value={e.jobId ?? ''} onChange={(ev) => set('jobId', ev.target.value || undefined)}>
          <option value="">— not tied to a job —</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </Select>
        <TextInput label="Note" value={e.note} onChange={(ev) => set('note', ev.target.value)} />
        <div className="flex items-center gap-3 text-sm">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Receipt photo"
            onChange={(ev) => {
              const f = ev.target.files?.[0]
              if (f) void run(async () => set('receipt', await fileToDataUrl(f, 1000)))
            }}
          />
          {e.receipt && <img src={e.receipt} alt="Receipt" className="h-12 rounded border" />}
        </div>
        <div className="flex items-center justify-between pt-2">
          <div>{!isNew && <Button variant="ghost" onClick={onDelete}>Delete</Button>}</div>
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={cents <= 0}>
              Save
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

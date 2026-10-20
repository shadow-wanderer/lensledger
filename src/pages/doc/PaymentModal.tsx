import { useState } from 'react'
import { recordPayment } from '../../db/payments'
import { useToast } from '../../toast'
import { balanceDue } from '../../lib/docs'
import { centsToInput, fmtMoney, toCents } from '../../lib/money'
import { todayISO } from '../../lib/dates'
import { Button, Modal, Select, TextInput } from '../../ui'
import { go } from '../../router'
import { PAYMENT_METHODS, type Doc, type PaymentMethod } from '../../types'

/** Records a payment and issues a receipt in one step. */
export function PaymentModal({ invoice, onClose }: { invoice: Doc; onClose: () => void }) {
  const due = balanceDue(invoice)
  const { run } = useToast()
  const [amount, setAmount] = useState(centsToInput(due))
  const [method, setMethod] = useState<PaymentMethod>('card')
  const [date, setDate] = useState(todayISO())
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const cents = toCents(amount)
  const invalid = cents <= 0 || cents > due

  async function submit() {
    const r = await run(() => recordPayment(invoice.id, { amountCents: cents, method, date, reference, note }), 'Payment recorded')
    if (r) {
      onClose()
      go(`/docs/${r.receipt.id}`)
    }
  }

  return (
    <Modal title={`Record payment · ${invoice.number}`} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!invalid) void submit()
        }}
      >
        <p className="text-sm text-slate-600">Balance due: <b>{fmtMoney(due)}</b></p>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextInput label="Amount ($)" inputMode="decimal" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} />
          <TextInput label="Date received" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </Select>
          <TextInput label="Reference / check #" value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
        <TextInput label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        {cents > due && <p className="text-xs text-rose-600">That is more than the balance due.</p>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" disabled={invalid}>Record &amp; issue receipt</Button>
        </div>
      </form>
    </Modal>
  )
}

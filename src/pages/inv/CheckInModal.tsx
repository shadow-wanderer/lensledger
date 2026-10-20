import { useState } from 'react'
import { checkIn } from '../../db/inventory'
import { useApp } from '../../state'
import { useToast } from '../../toast'
import { Button, Modal, Select, TextInput } from '../../ui'
import type { Item, ItemCondition } from '../../types'

export function CheckInModal({ item, onClose }: { item: Item; onClose: () => void }) {
  const { actor } = useApp()
  const { run } = useToast()
  const [condition, setCondition] = useState<ItemCondition>(item.condition === 'new' ? 'good' : item.condition)
  const [note, setNote] = useState('')

  return (
    <Modal title={`Check in ${item.name}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-slate-600">Currently with <b>{item.holderLabel}</b>.</p>
        <Select label="Condition on return" value={condition} onChange={(e) => setCondition(e.target.value as ItemCondition)}>
          <option value="good">Good</option>
          <option value="fair">Fair, some wear</option>
          <option value="needs_repair">Needs repair (moves to maintenance)</option>
        </Select>
        <TextInput label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Scratch on hood, etc." />
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={async () => {
              const ok = await run(async () => { await checkIn(item.id, condition, actor, note); return true }, 'Checked in')
              if (ok) onClose()
            }}
          >
            Check in
          </Button>
        </div>
      </div>
    </Modal>
  )
}

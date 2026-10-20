import { useState } from 'react'
import { addNote } from '../../db/maintenance'
import { useApp } from '../../state'
import { useItemLog } from '../../hooks'
import { fmtDateTime } from '../../lib/dates'
import { Button, Card, TextInput } from '../../ui'
import type { LogAction } from '../../types'

const ACTION_TEXT: Record<LogAction, string> = {
  added: 'Added to inventory',
  checkout: 'Checked out',
  checkin: 'Checked in',
  service_start: 'Sent for service',
  service_done: 'Service completed',
  retired: 'Retired',
  restored: 'Restored',
  note: 'Note',
}

/** Append-only timeline of everything that has happened to an item. */
export function HistoryCard({ itemId }: { itemId: string }) {
  const { actor } = useApp()
  const log = useItemLog(itemId)
  const [note, setNote] = useState('')

  return (
    <Card className="p-4 lg:col-span-2">
      <h2 className="mb-3 font-semibold text-slate-900">History</h2>
      <form
        className="mb-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void addNote(itemId, actor, note)
          setNote('')
        }}
      >
        <div className="flex-1">
          <TextInput label="Add a note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Firmware updated, lens cap lost…" />
        </div>
        <Button type="submit" className="mt-5" disabled={!note.trim()}>
          Add
        </Button>
      </form>
      <ol className="space-y-3 border-l border-slate-200 pl-4">
        {log.map((l) => (
          <li key={l.id} className="relative">
            <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-indigo-400" />
            <p className="text-sm font-medium text-slate-800">
              {ACTION_TEXT[l.action]}
              {l.toLabel && l.action === 'checkout' && <span className="font-normal"> to {l.toLabel}</span>}
              {l.condition && l.action === 'checkin' && (
                <span className="font-normal text-slate-500"> · {l.condition.replace('_', ' ')}</span>
              )}
            </p>
            {l.note && <p className="text-sm text-slate-600">{l.note}</p>}
            <p className="text-xs text-slate-400">
              {fmtDateTime(l.at)}
              {l.byLabel && ` · ${l.byLabel}`}
            </p>
          </li>
        ))}
      </ol>
    </Card>
  )
}

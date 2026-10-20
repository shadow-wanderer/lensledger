import { useState } from 'react'
import { db } from '../../db/db'
import { SHOT_LIST_STARTERS, typeLabel } from '../../db/jobs'
import { useToast } from '../../toast'
import { newId } from '../../lib/hash'
import { Button, Card } from '../../ui'
import type { Job, ShotItem } from '../../types'

export function ShotListCard({ job, canEdit }: { job: Job; canEdit: boolean }) {
  const { run } = useToast()
  const [text, setText] = useState('')
  const save = (shotList: ShotItem[]) => run(() => db.jobs.update(job.id, { shotList }))
  const starter = SHOT_LIST_STARTERS[job.type]

  return (
    <Card className="p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">
          Shot list ({job.shotList.filter((s) => s.done).length}/{job.shotList.length})
        </h2>
        {canEdit && job.shotList.length === 0 && starter && (
          <Button size="sm" onClick={() => void save(starter.map((t) => ({ id: newId(), text: t, done: false })))}>
            Use {typeLabel(job.type).toLowerCase()} starter
          </Button>
        )}
      </div>
      <ul className="space-y-1">
        {job.shotList.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <input
              id={s.id}
              type="checkbox"
              checked={s.done}
              onChange={() => void save(job.shotList.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))}
            />
            <label htmlFor={s.id} className={`flex-1 text-sm ${s.done ? 'text-slate-400 line-through' : ''}`}>
              {s.text}
            </label>
            {canEdit && (
              <button
                aria-label={`Remove ${s.text}`}
                className="text-xs text-slate-400 hover:text-rose-600"
                onClick={() => void save(job.shotList.filter((x) => x.id !== s.id))}
              >
                ✕
              </button>
            )}
          </li>
        ))}
      </ul>
      {canEdit && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            void save([...job.shotList, { id: newId(), text: text.trim(), done: false }])
            setText('')
          }}
        >
          <input
            aria-label="New shot"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a shot…"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <Button type="submit" size="sm">
            Add
          </Button>
        </form>
      )}
    </Card>
  )
}

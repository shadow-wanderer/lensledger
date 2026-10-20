import { checkIn, checkOutMany } from '../../db/inventory'
import { useApp } from '../../state'
import { useToast } from '../../toast'
import { findGearConflicts } from '../../lib/conflicts'
import { Badge, Button, Card } from '../../ui'
import { Link } from '../../router'
import type { Item, Job } from '../../types'

export function GearCard({ job, items, allJobs, canEdit }: { job: Job; items: Item[]; allJobs: Job[]; canEdit: boolean }) {
  const { actor } = useApp()
  const { run, toast } = useToast()
  const gear = job.gearIds.map((g) => items.find((i) => i.id === g)).filter((i): i is Item => !!i)
  const clashes = findGearConflicts(job, allJobs)
  const holder = { type: 'job' as const, id: job.id, label: job.title }

  async function takeGear() {
    const ids = gear.filter((g) => g.status === 'available').map((g) => g.id)
    if (!ids.length) return toast('Nothing available to check out.', 'error')
    const r = await checkOutMany(ids, holder, actor, `For ${job.title}`)
    const msg = `Checked out ${r.done.length} item${r.done.length === 1 ? '' : 's'}${r.skipped.length ? `, skipped ${r.skipped.length}` : ''}`
    toast(msg, r.skipped.length ? 'error' : 'ok')
  }

  async function returnGear() {
    const out = gear.filter((g) => g.status === 'out' && g.holderId === job.id)
    if (!out.length) return toast('Nothing from this job is checked out.', 'error')
    await run(async () => {
      for (const g of out) await checkIn(g.id, g.condition === 'new' ? 'good' : g.condition, actor, `Back from ${job.title}`)
    }, `Returned ${out.length} item${out.length === 1 ? '' : 's'}`)
  }

  return (
    <Card className="p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-slate-900">Gear ({gear.length})</h2>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => void takeGear()}>
            Check out all available
          </Button>
          <Button size="sm" onClick={() => void returnGear()}>
            Return all
          </Button>
        </div>
      </div>
      {clashes.map((c, i) => (
        <p key={i} className="mb-1 text-xs text-amber-700">
          ⚠ {items.find((x) => x.id === c.refId)?.name} is also reserved for “{c.otherJobTitle}”.
        </p>
      ))}
      {gear.length === 0 ? (
        <p className="text-sm text-slate-500">No gear assigned. {canEdit && 'Use Edit to pick gear.'}</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {gear.map((g) => (
            <li key={g.id} className="flex items-center justify-between py-2 text-sm">
              <Link to={`/inventory/${g.id}`} className="text-indigo-700 hover:underline">
                {g.name} <span className="text-xs text-slate-400">{g.tag}</span>
              </Link>
              <Badge tone={g.status === 'available' ? 'green' : g.status === 'out' ? 'amber' : 'red'}>
                {g.status === 'out' ? `Out · ${g.holderLabel}` : g.status}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

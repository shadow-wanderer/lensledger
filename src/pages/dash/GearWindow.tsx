import { useMemo, useState } from 'react'
import { filterGear, gearCounts, serviceDue, type GearFilter } from '../../lib/gearView'
import { Badge, Button, Card, Empty, SearchBox } from '../../ui'
import { Link, go } from '../../router'
import { STATUS_TEXT, STATUS_TONE } from '../inv/ItemRow'
import { pill } from '../jobUi'
import type { Item } from '../../types'

const CHIPS: { value: GearFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'available', label: 'Available' },
  { value: 'out', label: 'Out' },
  { value: 'maintenance', label: 'In service' },
]

/**
 * A scrollable window on the dashboard listing the gear inventory, with search and a status
 * filter. Each row opens that item. The Inventory page is still where gear is added and edited.
 */
export function GearWindow({ items, today }: { items: Item[]; today: string }) {
  const [filter, setFilter] = useState<GearFilter>('all')
  const [q, setQ] = useState('')
  const counts = useMemo(() => gearCounts(items), [items])
  const rows = useMemo(() => filterGear(items, filter, q), [items, filter, q])

  return (
    <section aria-label="Gear inventory">
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-slate-900">Gear inventory</h2>
            <p className="text-xs text-slate-500">
              {counts.all} item{counts.all === 1 ? '' : 's'} · {counts.out} out · {counts.available} available
              {counts.maintenance > 0 && ` · ${counts.maintenance} in service`}
            </p>
          </div>
          <Link to="/inventory" className="text-xs text-indigo-700 hover:underline">
            Open inventory
          </Link>
        </div>

        {counts.all === 0 ? (
          <Empty
            title="No gear yet"
            hint="Add your cameras, lenses and lights in Inventory and they will show up here."
            action={<Button onClick={() => go('/inventory')}>Go to inventory</Button>}
          />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <SearchBox value={q} onChange={setQ} placeholder="Search gear, tag, serial, who has it…" />
              <div className="flex flex-wrap gap-1">
                {CHIPS.map((c) => (
                  <button key={c.value} type="button" aria-pressed={filter === c.value} onClick={() => setFilter(c.value)} className={pill(filter === c.value)}>
                    {c.label} <span className="opacity-70">{counts[c.value]}</span>
                  </button>
                ))}
              </div>
            </div>

            {rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No gear matches. Try a different filter or search.</p>
            ) : (
              <ul aria-label="Gear list" className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-100">
                {rows.map((i) => (
                  <li key={i.id}>
                    <Link to={`/inventory/${i.id}`} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50">
                      {i.photo ? (
                        <img src={i.photo} alt="" className="h-9 w-9 shrink-0 rounded object-cover" />
                      ) : (
                        <div aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-slate-100">
                          📷
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{i.name}</p>
                        <p className="truncate text-xs text-slate-500">{[i.tag, i.category].filter(Boolean).join(' · ')}</p>
                      </div>
                      {serviceDue(i, today) && <Badge tone="amber">Service due</Badge>}
                      <div className="text-right">
                        <Badge tone={STATUS_TONE[i.status]}>{STATUS_TEXT[i.status]}</Badge>
                        {i.status === 'out' && i.holderLabel && <p className="mt-0.5 text-xs text-slate-500">{i.holderLabel}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Card>
    </section>
  )
}

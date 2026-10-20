import { SHOOT_TYPES } from '../../data/florida'
import { bareInput, Button } from '../../ui'
import type { ShootType } from '../../types'

/** A type of shoot being priced, with its own hours. `key` only identifies the row while editing. */
export interface ShootRow {
  key: string
  type: ShootType
  hours: string
}

let seq = 0
export const newShootRow = (type: ShootType): ShootRow => ({
  key: `s${++seq}`,
  type,
  hours: String(SHOOT_TYPES[type].defaultHours),
})

/** A sensible next suggestion: the first type not already on the list. */
export function nextType(rows: ShootRow[]): ShootType {
  const used = new Set(rows.map((r) => r.type))
  return (Object.keys(SHOOT_TYPES) as ShootType[]).find((t) => !used.has(t)) ?? 'other'
}

/**
 * The list of shoot types for one job. Each has its own hours, so a 3-hour party and a
 * 1-hour drone flight are priced separately and added together.
 */
export function ShootList({ rows, onChange }: { rows: ShootRow[]; onChange: (rows: ShootRow[]) => void }) {
  const update = (key: string, patch: Partial<ShootRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-xs font-medium text-slate-600">Types of shoot</legend>
      {rows.map((r, i) => (
        <div key={r.key} className="grid grid-cols-12 items-center gap-2">
          <select
            aria-label={`Type of shoot ${i + 1}`}
            className={`${bareInput} col-span-7`}
            value={r.type}
            onChange={(e) => {
              const type = e.target.value as ShootType
              // A new type brings its own typical length, unless the user had already changed the hours.
              const untouched = r.hours === String(SHOOT_TYPES[r.type].defaultHours)
              update(r.key, { type, ...(untouched ? { hours: String(SHOOT_TYPES[type].defaultHours) } : {}) })
            }}
          >
            {Object.entries(SHOOT_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <input
            aria-label={`Hours for shoot ${i + 1}`}
            type="number"
            min="0"
            step="0.5"
            className={`${bareInput} col-span-3`}
            value={r.hours}
            onChange={(e) => update(r.key, { hours: e.target.value })}
          />
          <span className="col-span-1 text-xs text-slate-500">hrs</span>
          <button
            type="button"
            aria-label={`Remove ${SHOOT_TYPES[r.type].label}`}
            disabled={rows.length === 1}
            title={rows.length === 1 ? 'A quote needs at least one type of shoot' : 'Remove'}
            className="col-span-1 text-slate-400 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-slate-400"
            onClick={() => onChange(rows.filter((x) => x.key !== r.key))}
          >
            ✕
          </button>
        </div>
      ))}
      <Button size="sm" onClick={() => onChange([...rows, newShootRow(nextType(rows))])}>
        ＋ Add another type of shoot
      </Button>
    </fieldset>
  )
}

import { Badge } from '../../ui'
import { Link } from '../../router'
import type { Item, ItemStatus } from '../../types'

export const STATUS_TONE = { available: 'green', out: 'amber', maintenance: 'red', retired: 'gray' } as const
export const STATUS_TEXT: Record<ItemStatus, string> = {
  available: 'Available',
  out: 'Checked out',
  maintenance: 'In service',
  retired: 'Retired',
}

export function ItemRow({
  item: i,
  today,
  selected,
  onToggle,
}: {
  item: Item
  today: string
  selected: boolean
  onToggle: () => void
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
      {i.status === 'available' ? (
        <input type="checkbox" aria-label={`Select ${i.name}`} checked={selected} onChange={onToggle} />
      ) : (
        <span className="w-4" />
      )}
      {i.photo ? (
        <img src={i.photo} alt="" className="h-10 w-10 rounded object-cover" />
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-100">📷</div>
      )}
      <Link to={`/inventory/${i.id}`} className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900">{i.name}</p>
        <p className="truncate text-xs text-slate-500">
          {[i.tag, i.category, i.serial && `S/N ${i.serial}`].filter(Boolean).join(' · ')}
        </p>
      </Link>
      {i.nextServiceDate && i.nextServiceDate <= today && i.status !== 'retired' && <Badge tone="amber">Service due</Badge>}
      <div className="text-right">
        <Badge tone={STATUS_TONE[i.status]}>{STATUS_TEXT[i.status]}</Badge>
        {i.status === 'out' && <p className="mt-0.5 text-xs text-slate-500">{i.holderLabel}</p>}
      </div>
    </div>
  )
}

import type { Item, ItemStatus } from '../types'

/** What the dashboard gear window can show. Retired gear is history, so it never appears here. */
export type GearFilter = 'all' | Exclude<ItemStatus, 'retired'>

export interface GearCounts {
  all: number
  available: number
  out: number
  maintenance: number
}

export function gearCounts(items: Item[]): GearCounts {
  const c: GearCounts = { all: 0, available: 0, out: 0, maintenance: 0 }
  for (const i of items) {
    if (i.status === 'retired') continue
    c.all++
    c[i.status]++
  }
  return c
}

/** Service is due on or before today. Retired gear is never due. */
export function serviceDue(item: Item, today: string): boolean {
  return item.status !== 'retired' && !!item.nextServiceDate && item.nextServiceDate <= today
}

/** Live (non-retired) gear matching the status filter and the search text, sorted by name. */
export function filterGear(items: Item[], filter: GearFilter, query: string): Item[] {
  const q = query.trim().toLowerCase()
  return items
    .filter((i) => i.status !== 'retired')
    .filter((i) => filter === 'all' || i.status === filter)
    .filter(
      (i) =>
        !q ||
        [i.name, i.tag, i.serial, i.brand, i.model, i.category, i.holderLabel].some((f) => (f ?? '').toLowerCase().includes(q)),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
}

import { db } from './db'
import { nextNumber } from './company'
import { newId } from '../lib/hash'
import type { InventoryLog, Item, ItemCondition, LogAction } from '../types'

export interface Actor {
  id?: string
  label: string
}

export interface Holder {
  type: 'member' | 'job'
  id: string
  label: string
}

export function makeLog(
  item: Item,
  action: LogAction,
  by: Actor,
  note = '',
  extra: Partial<InventoryLog> = {},
): InventoryLog {
  return {
    id: newId(),
    companyId: item.companyId,
    itemId: item.id,
    action,
    byMemberId: by.id,
    byLabel: by.label,
    note,
    at: new Date().toISOString(),
    ...extra,
  }
}

export function blankItem(companyId: string): Item {
  return {
    id: newId(),
    companyId,
    tag: '',
    name: '',
    category: 'Camera body',
    brand: '',
    model: '',
    serial: '',
    purchaseDate: '',
    purchaseCents: 0,
    condition: 'good',
    status: 'available',
    nextServiceDate: '',
    notes: '',
    createdAt: new Date().toISOString(),
  }
}

/** Adds an item with a fresh asset tag and an "added" log entry. */
export async function addItem(item: Item, by: Actor): Promise<Item> {
  return db.transaction('rw', db.items, db.inventoryLog, db.companies, async () => {
    const saved = { ...item, tag: item.tag || (await nextNumber(item.companyId, 'item')), status: 'available' as const }
    await db.items.add(saved)
    await db.inventoryLog.add(makeLog(saved, 'added', by, 'Added to inventory'))
    return saved
  })
}

/** Edits descriptive fields only. Status and holder change through check-out/in so the log stays true. */
export async function updateItem(item: Item) {
  const cur = await db.items.get(item.id)
  if (!cur) throw new Error('Item not found')
  await db.items.put({
    ...item,
    status: cur.status,
    holderType: cur.holderType,
    holderId: cur.holderId,
    holderLabel: cur.holderLabel,
    tag: cur.tag,
    // The catalog fields are set when an item is added; an edit form that never touched them must not wipe them.
    specs: item.specs ?? cur.specs,
    photoCredit: item.photo === cur.photo ? (item.photoCredit ?? cur.photoCredit) : item.photoCredit,
    photoSourceUrl: item.photo === cur.photo ? (item.photoSourceUrl ?? cur.photoSourceUrl) : item.photoSourceUrl,
  })
}

export async function checkOut(itemId: string, to: Holder, by: Actor, note = ''): Promise<void> {
  await db.transaction('rw', db.items, db.inventoryLog, async () => {
    const item = await db.items.get(itemId)
    if (!item) throw new Error('Item not found')
    if (item.status !== 'available') {
      const where = item.status === 'out' ? `checked out to ${item.holderLabel ?? 'someone'}` : item.status
      throw new Error(`${item.name} is not available (${where}).`)
    }
    await db.items.update(itemId, {
      status: 'out',
      holderType: to.type,
      holderId: to.id,
      holderLabel: to.label,
    })
    await db.inventoryLog.add(makeLog(item, 'checkout', by, note, { toType: to.type, toId: to.id, toLabel: to.label }))
  })
}

/** Checks out many items. Unavailable ones are skipped and returned so the user can see why. */
export async function checkOutMany(
  itemIds: string[],
  to: Holder,
  by: Actor,
  note = '',
): Promise<{ done: string[]; skipped: { id: string; reason: string }[] }> {
  const done: string[] = []
  const skipped: { id: string; reason: string }[] = []
  for (const id of itemIds) {
    try {
      await checkOut(id, to, by, note)
      done.push(id)
    } catch (e) {
      skipped.push({ id, reason: e instanceof Error ? e.message : 'Failed' })
    }
  }
  return { done, skipped }
}

export async function checkIn(itemId: string, condition: ItemCondition, by: Actor, note = ''): Promise<void> {
  await db.transaction('rw', db.items, db.inventoryLog, async () => {
    const item = await db.items.get(itemId)
    if (!item) throw new Error('Item not found')
    if (item.status !== 'out') throw new Error(`${item.name} is not checked out.`)
    const from = item.holderLabel ? `Returned from ${item.holderLabel}. ` : ''
    const needsRepair = condition === 'needs_repair'
    await db.items.update(itemId, {
      status: needsRepair ? 'maintenance' : 'available',
      condition,
      holderType: undefined,
      holderId: undefined,
      holderLabel: undefined,
    })
    await db.inventoryLog.add(
      makeLog(item, 'checkin', by, `${from}${note}`.trim(), {
        condition,
        toType: item.holderType,
        toId: item.holderId,
        toLabel: item.holderLabel,
      }),
    )
    if (needsRepair) await db.inventoryLog.add(makeLog(item, 'service_start', by, 'Auto: returned needing repair'))
  })
}

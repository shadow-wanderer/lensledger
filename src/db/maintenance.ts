import { db } from './db'
import { makeLog, type Actor } from './inventory'

export async function startService(itemId: string, by: Actor, note = '') {
  await db.transaction('rw', db.items, db.inventoryLog, async () => {
    const item = await db.items.get(itemId)
    if (!item) throw new Error('Item not found')
    if (item.status === 'out') throw new Error('Check the item in before sending it for service.')
    if (item.status === 'retired') throw new Error('Restore the item before servicing it.')
    await db.items.update(itemId, { status: 'maintenance' })
    await db.inventoryLog.add(makeLog(item, 'service_start', by, note))
  })
}

export async function finishService(itemId: string, nextServiceDate: string, by: Actor, note = '') {
  await db.transaction('rw', db.items, db.inventoryLog, async () => {
    const item = await db.items.get(itemId)
    if (!item) throw new Error('Item not found')
    if (item.status !== 'maintenance') throw new Error('Item is not in service.')
    await db.items.update(itemId, { status: 'available', condition: 'good', nextServiceDate })
    await db.inventoryLog.add(makeLog(item, 'service_done', by, note, { condition: 'good' }))
  })
}

export async function retireItem(itemId: string, by: Actor, note = '') {
  await db.transaction('rw', db.items, db.inventoryLog, async () => {
    const item = await db.items.get(itemId)
    if (!item) throw new Error('Item not found')
    if (item.status === 'out') throw new Error('Check the item in before retiring it.')
    await db.items.update(itemId, { status: 'retired' })
    await db.inventoryLog.add(makeLog(item, 'retired', by, note))
  })
}

export async function restoreItem(itemId: string, by: Actor) {
  await db.transaction('rw', db.items, db.inventoryLog, async () => {
    const item = await db.items.get(itemId)
    if (!item) throw new Error('Item not found')
    if (item.status !== 'retired') return
    await db.items.update(itemId, { status: 'available' })
    await db.inventoryLog.add(makeLog(item, 'restored', by))
  })
}

export async function addNote(itemId: string, by: Actor, note: string) {
  const item = await db.items.get(itemId)
  if (!item || !note.trim()) return
  await db.inventoryLog.add(makeLog(item, 'note', by, note.trim()))
}

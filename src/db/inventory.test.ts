import { beforeEach, describe, expect, it } from 'vitest'
import { freshWorld } from './testutil'
import { db } from './db'
import { addItem, blankItem, checkIn, checkOut, checkOutMany } from './inventory'
import { finishService, retireItem, startService } from './maintenance'
import type { Company, Member } from '../types'

let company: Company
let owner: Member
let actor: { id: string; label: string }
const pat = () => ({ type: 'member' as const, id: owner.id, label: 'Pat' })

beforeEach(async () => {
  ;({ company, owner, actor } = await freshWorld())
})

describe('inventory', () => {
  it('tags items and logs the full check-out / check-in trail', async () => {
    const cam = await addItem({ ...blankItem(company.id), name: 'Canon R5' }, actor)
    expect(cam.tag).toBe('G-0001')
    await checkOut(cam.id, { type: 'job', id: 'j1', label: 'Smith Wedding' }, actor, 'main body')
    expect((await db.items.get(cam.id))?.status).toBe('out')
    await checkIn(cam.id, 'good', actor)
    const item = await db.items.get(cam.id)
    expect(item?.status).toBe('available')
    expect(item?.holderLabel).toBeUndefined()
    const log = await db.inventoryLog.where('itemId').equals(cam.id).toArray()
    expect(log.map((l) => l.action).sort()).toEqual(['added', 'checkin', 'checkout'])
  })

  it('blocks double check-out and check-in of something not out', async () => {
    const cam = await addItem({ ...blankItem(company.id), name: 'Canon R5' }, actor)
    await checkOut(cam.id, pat(), actor)
    await expect(checkOut(cam.id, { type: 'member', id: 'x', label: 'Lee' }, actor)).rejects.toThrow(/checked out to Pat/)
    await checkIn(cam.id, 'good', actor)
    await expect(checkIn(cam.id, 'good', actor)).rejects.toThrow(/not checked out/)
  })

  it('reports skipped items in bulk check-out', async () => {
    const a = await addItem({ ...blankItem(company.id), name: 'A' }, actor)
    const b = await addItem({ ...blankItem(company.id), name: 'B' }, actor)
    await checkOut(b.id, pat(), actor)
    const r = await checkOutMany([a.id, b.id], { type: 'job', id: 'j', label: 'J' }, actor)
    expect(r.done).toEqual([a.id])
    expect(r.skipped).toHaveLength(1)
  })

  it('routes gear returned broken into maintenance, then back after service', async () => {
    const lens = await addItem({ ...blankItem(company.id), name: '24-70' }, actor)
    await checkOut(lens.id, pat(), actor)
    await checkIn(lens.id, 'needs_repair', actor, 'dropped')
    expect((await db.items.get(lens.id))?.status).toBe('maintenance')
    await expect(checkOut(lens.id, pat(), actor)).rejects.toThrow()
    await finishService(lens.id, '2027-01-01', actor)
    const fixed = await db.items.get(lens.id)
    expect(fixed?.status).toBe('available')
    expect(fixed?.nextServiceDate).toBe('2027-01-01')
  })

  it('cannot service or retire gear that is out', async () => {
    const x = await addItem({ ...blankItem(company.id), name: 'Flash' }, actor)
    await checkOut(x.id, pat(), actor)
    await expect(startService(x.id, actor)).rejects.toThrow()
    await expect(retireItem(x.id, actor)).rejects.toThrow()
  })
})

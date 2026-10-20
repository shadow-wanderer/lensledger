import { describe, expect, it } from 'vitest'
import { filterGear, gearCounts, serviceDue } from './gearView'
import type { Item } from '../types'

const item = (over: Partial<Item>): Item => ({
  id: over.name ?? 'x', companyId: 'c', tag: 'G-0001', name: 'Item', category: 'Lens', brand: '', model: '', serial: '',
  purchaseDate: '', purchaseCents: 0, condition: 'good', status: 'available', nextServiceDate: '', notes: '', createdAt: '', ...over,
})

const gear = [
  item({ name: 'Sony A7', tag: 'G-0002', category: 'Camera body', serial: 'SN777' }),
  item({ name: 'Canon R5', tag: 'G-0001', category: 'Camera body', status: 'out', holderLabel: 'Lee Shooter' }),
  item({ name: 'Godox Flash', tag: 'G-0003', category: 'Flash / strobe', status: 'maintenance' }),
  item({ name: 'Old Tripod', tag: 'G-0004', category: 'Tripod / support', status: 'retired' }),
]

describe('gearCounts', () => {
  it('counts live gear by status and leaves retired gear out of every count', () => {
    expect(gearCounts(gear)).toEqual({ all: 3, available: 1, out: 1, maintenance: 1 })
  })
  it('handles an empty inventory', () => {
    expect(gearCounts([])).toEqual({ all: 0, available: 0, out: 0, maintenance: 0 })
  })
})

describe('filterGear', () => {
  it('shows all live gear sorted by name, never retired gear', () => {
    expect(filterGear(gear, 'all', '').map((i) => i.name)).toEqual(['Canon R5', 'Godox Flash', 'Sony A7'])
  })
  it('filters by status', () => {
    expect(filterGear(gear, 'out', '').map((i) => i.name)).toEqual(['Canon R5'])
    expect(filterGear(gear, 'maintenance', '').map((i) => i.name)).toEqual(['Godox Flash'])
    expect(filterGear(gear, 'available', '').map((i) => i.name)).toEqual(['Sony A7'])
  })
  it('searches name, tag, serial, category and who has it, ignoring case and spaces at the ends', () => {
    expect(filterGear(gear, 'all', '  canon ').map((i) => i.name)).toEqual(['Canon R5'])
    expect(filterGear(gear, 'all', 'g-0003').map((i) => i.name)).toEqual(['Godox Flash'])
    expect(filterGear(gear, 'all', 'sn777').map((i) => i.name)).toEqual(['Sony A7'])
    expect(filterGear(gear, 'all', 'camera body').map((i) => i.name)).toEqual(['Canon R5', 'Sony A7'])
    expect(filterGear(gear, 'all', 'lee').map((i) => i.name)).toEqual(['Canon R5'])
  })
  it('combines a status filter with a search', () => {
    expect(filterGear(gear, 'available', 'camera').map((i) => i.name)).toEqual(['Sony A7'])
    expect(filterGear(gear, 'out', 'flash')).toEqual([])
  })
  it('never shows retired gear, even when searched for by name', () => {
    expect(filterGear(gear, 'all', 'tripod')).toEqual([])
  })
  it('does not change the list it is given', () => {
    const copy = [...gear]
    filterGear(gear, 'all', '')
    expect(gear).toEqual(copy)
  })
})

describe('serviceDue', () => {
  it('is due on or before today, not after, and never for retired or undated gear', () => {
    expect(serviceDue(item({ nextServiceDate: '2026-10-18' }), '2026-10-18')).toBe(true)
    expect(serviceDue(item({ nextServiceDate: '2026-01-01' }), '2026-10-18')).toBe(true)
    expect(serviceDue(item({ nextServiceDate: '2026-10-19' }), '2026-10-18')).toBe(false)
    expect(serviceDue(item({ nextServiceDate: '' }), '2026-10-18')).toBe(false)
    expect(serviceDue(item({ nextServiceDate: '2026-01-01', status: 'retired' }), '2026-10-18')).toBe(false)
  })
})

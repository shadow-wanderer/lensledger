import { describe, expect, it } from 'vitest'
import { estimate, type EstimateInput } from './estimator'
import { lookupZip } from '../data/florida'

describe('florida zip lookup', () => {
  it('maps known Florida ZIPs to regions', () => {
    expect(lookupZip('33101').region.id).toBe('southeast')
    expect(lookupZip('33602').region.id).toBe('tampa')
    expect(lookupZip('32801').region.id).toBe('orlando')
    expect(lookupZip('32202').region.id).toBe('northeast')
    expect(lookupZip('32301').region.id).toBe('panhandle')
    expect(lookupZip('34102').region.id).toBe('southwest')
    expect(lookupZip('33101-1234').inFlorida).toBe(true)
  })
  it('flags invalid and out-of-state ZIPs', () => {
    expect(lookupZip('abc').valid).toBe(false)
    expect(lookupZip('1234').valid).toBe(false)
    const ny = lookupZip('10001')
    expect(ny.valid).toBe(true)
    expect(ny.inFlorida).toBe(false)
  })
})

describe('estimator with a single type of shoot', () => {
  const base: EstimateInput = { shoots: [{ type: 'portrait', hours: 1 }], zip: '33101', mileageRateCents: 70 }
  const withShoot = (type: 'portrait' | 'wedding', hours: number): EstimateInput => ({ ...base, shoots: [{ type, hours }] })

  it('prices higher in Miami than the panhandle', () => {
    const miami = estimate(base)
    const pan = estimate({ ...base, zip: '32501' })
    expect(miami.core.mid).toBeGreaterThan(pan.core.mid)
    expect(miami.core.low).toBeLessThan(miami.core.mid)
    expect(miami.core.mid).toBeLessThan(miami.core.high)
  })

  it('applies the minimum billable hours', () => {
    const e = estimate(withShoot('wedding', 2))
    expect(e.billedHours).toBe(6)
    expect(e.notes.join(' ')).toMatch(/minimum/)
  })

  it('falls back to the Florida average and explains why', () => {
    const e = estimate({ ...base, zip: '' })
    expect(e.zipValid).toBe(false)
    expect(e.region.factor).toBe(1)
    expect(e.notes.length).toBeGreaterThan(0)
    expect(estimate({ ...base, zip: '10001' }).inFlorida).toBe(false)
  })

  it('adds only billable travel beyond the free radius', () => {
    expect(estimate({ ...base, travelMilesOneWay: 20 }).addons).toHaveLength(0)
    const far = estimate({ ...base, travelMilesOneWay: 35 })
    expect(far.addons[0].qty).toBe(20)
    expect(far.addonsCents).toBe(20 * 70)
  })

  it('adds percentage add-ons and sums them into the total', () => {
    const e = estimate({ ...base, rush: true, commercialLicense: true, secondShooter: true })
    expect(e.addons.map((a) => a.description.split(' ')[0])).toEqual(['Second', 'Commercial', 'Rush'])
    expect(e.total.mid).toBe(e.core.mid + e.addonsCents)
  })

  it('moves toward the photographer’s own history as it grows', () => {
    const own = (n: number) => Array.from({ length: n }, () => ({ shootType: 'portrait' as const, hours: 1, coreCents: 50000 }))
    const none = estimate(base)
    const some = estimate({ ...base, history: own(2) })
    const lots = estimate({ ...base, history: own(20) })
    expect(some.core.mid).toBeGreaterThan(none.core.mid)
    expect(lots.core.mid).toBeGreaterThan(some.core.mid)
    expect(lots.historyWeight).toBeCloseTo(0.7)
    expect(lots.core.mid).toBeLessThan(50000)
  })

  it('ignores history for other shoot types', () => {
    const e = estimate({ ...base, history: [{ shootType: 'wedding', hours: 8, coreCents: 999999 }] })
    expect(e.historyCount).toBe(0)
  })

  it('honours the company pricing adjustment', () => {
    const up = estimate({ ...base, adjustPct: 10 })
    const plain = estimate(base)
    expect(Math.abs(up.core.mid - plain.core.mid * 1.1)).toBeLessThanOrEqual(1)
  })
})

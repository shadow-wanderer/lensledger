import { describe, expect, it } from 'vitest'
import { estimate } from './estimator'

const base = { zip: '33602', mileageRateCents: 70 }
const party = { type: 'event' as const, hours: 3 }
const drone = { type: 'aerial' as const, hours: 1 }

describe('estimating several types of shoot', () => {
  it('prices each type on its own hours and adds them up', () => {
    const both = estimate({ ...base, shoots: [party, drone] })
    const a = estimate({ ...base, shoots: [party] })
    const b = estimate({ ...base, shoots: [drone] })
    expect(both.parts).toHaveLength(2)
    expect(both.core.mid).toBe(a.core.mid + b.core.mid)
    expect(both.core.low).toBe(a.core.low + b.core.low)
    expect(both.core.high).toBe(a.core.high + b.core.high)
    expect(both.billedHours).toBe(a.billedHours + b.billedHours)
  })

  it('applies each type its own minimum hours', () => {
    const e = estimate({ ...base, shoots: [{ type: 'wedding', hours: 2 }, { type: 'aerial', hours: 0.25 }] })
    expect(e.parts.map((p) => p.billedHours)).toEqual([6, 1])
    expect(e.notes.filter((n) => /minimum/.test(n))).toHaveLength(2)
  })

  it('charges travel, rush and license once for the whole job, not once per type', () => {
    const one = estimate({ ...base, shoots: [party], travelMilesOneWay: 35, rush: true })
    const two = estimate({ ...base, shoots: [party, drone], travelMilesOneWay: 35, rush: true })
    const travel = (e: typeof one) => e.addons.find((x) => /Travel/.test(x.description))!
    expect(travel(two).qty).toBe(travel(one).qty)
    expect(two.addons.filter((x) => /Rush/.test(x.description))).toHaveLength(1)
  })

  it('scales the rush fee with the combined price', () => {
    const rush = (e: ReturnType<typeof estimate>) => e.addons.find((x) => /Rush/.test(x.description))!.unitCents
    const one = estimate({ ...base, shoots: [party], rush: true })
    const two = estimate({ ...base, shoots: [party, drone], rush: true })
    expect(rush(two)).toBeGreaterThan(rush(one))
    expect(rush(two)).toBe(Math.round(two.core.mid * 0.25))
  })

  it('bills a second photographer for the longest part, not the sum of hours', () => {
    const e = estimate({ ...base, shoots: [party, drone], secondShooter: true })
    const second = e.addons.find((x) => /Second/.test(x.description))!
    expect(second.qty).toBe(Math.max(...e.parts.map((p) => p.billedHours)))
  })

  it('lets the same type appear twice, such as two separate sessions', () => {
    const one = estimate({ ...base, shoots: [{ type: 'portrait', hours: 1 }] })
    const two = estimate({ ...base, shoots: [{ type: 'portrait', hours: 1 }, { type: 'portrait', hours: 1 }] })
    expect(two.core.mid).toBe(one.core.mid * 2)
  })

  it('returns a zero estimate and a hint when nothing is chosen', () => {
    const e = estimate({ ...base, shoots: [] })
    expect(e.core.mid).toBe(0)
    expect(e.parts).toEqual([])
    expect(e.addons).toEqual([])
    expect(e.notes.join(' ')).toMatch(/at least one type/)
  })

  it('learns each type from its own past quotes only', () => {
    const history = Array.from({ length: 8 }, () => ({ shootType: 'aerial' as const, hours: 1, coreCents: 90000 }))
    const e = estimate({ ...base, shoots: [party, drone], history })
    const plainParty = estimate({ ...base, shoots: [party] }).parts[0]
    const plainDrone = estimate({ ...base, shoots: [drone] }).parts[0]
    expect(e.parts[0].core.mid).toBe(plainParty.core.mid) // the party price is untouched
    expect(e.parts[1].historyCount).toBe(8)
    expect(e.parts[1].core.mid).toBeGreaterThan(plainDrone.core.mid)
    expect(e.historyCount).toBe(8)
  })
})

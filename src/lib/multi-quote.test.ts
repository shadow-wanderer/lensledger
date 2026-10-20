import { describe, expect, it } from 'vitest'
import { estimate } from './estimator'
import { buildQuoteLines, buildQuoteMeta, partPrices, sumCents } from './pricing'
import { wonSamples } from './history'
import type { Doc, LineItem } from '../types'

const base = { zip: '33602', mileageRateCents: 70 }
const party = { type: 'event' as const, hours: 3 }
const drone = { type: 'aerial' as const, hours: 1 }

describe('turning an estimate into a quote', () => {
  const e = estimate({ ...base, shoots: [party, drone], rush: true })

  it('writes one coverage line per type, tagged by type, then the add-ons', () => {
    const lines = buildQuoteLines(e, partPrices(e, 'mid', 0))
    expect(lines.map((l) => l.shoot)).toEqual(['event', 'aerial', undefined])
    expect(lines[0].description).toMatch(/Party \/ social event photography, 3 hr/)
    expect(lines[1].description).toMatch(/Aerial \/ drone photography, 1 hr/)
    expect(lines[2].description).toBe('Rush delivery')
  })

  it('rounds each type to a clean $5 for budget, typical and premium', () => {
    for (const tier of ['low', 'mid', 'high'] as const) {
      for (const c of partPrices(e, tier, 0)) expect(c % 500).toBe(0)
    }
  })

  it('splits a custom total across the types so they add up exactly', () => {
    for (const total of [100000, 123457, 1, 0]) {
      const prices = partPrices(e, 'custom', total)
      expect(prices).toHaveLength(2)
      expect(sumCents(prices)).toBe(total)
    }
    const [p, d] = partPrices(e, 'custom', 100000)
    expect(p).toBeGreaterThan(d) // the bigger job takes the bigger share
  })

  it('stores per-type learning data plus totals for older code', () => {
    const prices = partPrices(e, 'mid', 0)
    const meta = buildQuoteMeta(e, prices, '33602')!
    expect(meta.parts).toEqual([
      { shootType: 'event', hours: 3, coreCents: prices[0] },
      { shootType: 'aerial', hours: 1, coreCents: prices[1] },
    ])
    expect(meta.shootType).toBe('event')
    expect(meta.hours).toBe(4)
    expect(meta.coreCents).toBe(sumCents(prices))
    expect(buildQuoteMeta(estimate({ ...base, shoots: [] }), [], '33602')).toBeNull()
  })
})

const line = (shoot: LineItem['shoot'], cents: number): LineItem => ({
  id: Math.random().toString(), description: '', qty: 1, unitCents: cents, taxable: true, shoot,
})
const quote = (over: Partial<Doc>): Doc => ({
  id: 'q', companyId: 'c', type: 'quote', number: 'Q', status: 'accepted', issueDate: '', dueDate: '', lines: [],
  taxRate: 0, discountCents: 0, depositPercent: 0, paidCents: 0, notes: '', terms: '', body: '', createdAt: '', updatedAt: '', ...over,
})
const parts = [
  { shootType: 'event' as const, hours: 3, coreCents: 70000 },
  { shootType: 'aerial' as const, hours: 1, coreCents: 30000 },
]

describe('learning from won quotes', () => {
  it('reads the real charged price of each type from a multi-type quote', () => {
    const d = quote({
      lines: [line('event', 60000), line('aerial', 25000), line(undefined, 9999)],
      meta: { shootType: 'event', hours: 4, zip: '33602', coreCents: 80000, parts },
    })
    expect(wonSamples([d])).toEqual([
      { shootType: 'event', hours: 3, coreCents: 60000 },
      { shootType: 'aerial', hours: 1, coreCents: 25000 },
    ])
  })

  it('falls back to the suggested price when a coverage line was deleted', () => {
    const d = quote({ lines: [line('event', 60000)], meta: { shootType: 'event', hours: 4, zip: '', coreCents: 80000, parts } })
    expect(wonSamples([d]).map((s) => s.coreCents)).toEqual([60000, 30000])
  })

  it('still reads quotes saved before multi-type support (first line, no parts)', () => {
    const d = quote({
      lines: [line(undefined, 45000), line(undefined, 5000)],
      meta: { shootType: 'portrait', hours: 1, zip: '', coreCents: 40000 },
    })
    expect(wonSamples([d])).toEqual([{ shootType: 'portrait', hours: 1, coreCents: 45000 }])
  })

  it('ignores quotes that were not won', () => {
    const meta = { shootType: 'portrait' as const, hours: 1, zip: '', coreCents: 40000 }
    const lines = [line(undefined, 40000)]
    const ignored = [
      quote({ status: 'sent', meta, lines }),
      quote({ status: 'declined', meta, lines }),
      quote({ status: 'void', meta, lines }),
      quote({ type: 'invoice', meta, lines }),
    ]
    expect(wonSamples(ignored)).toEqual([])
  })
})

import { newId } from './hash'
import type { Estimate } from './estimator.types'
import type { DocMeta, LineItem } from '../types'

export type Tier = 'low' | 'mid' | 'high' | 'custom'

/** Round to a clean $5 so quotes read like real prices. */
export const roundPrice = (cents: number) => Math.round(cents / 500) * 500

/**
 * The coverage price, in cents, for each type of shoot.
 * Budget / typical / premium round each type to $5. A custom price is the TOTAL for all
 * types and is split by each type's share of the typical price; the last type takes the
 * remainder, so the parts always add up to exactly what was typed.
 */
export function partPrices(est: Estimate, tier: Tier, customCents: number): number[] {
  if (tier !== 'custom') return est.parts.map((p) => roundPrice(p.core[tier]))
  const n = est.parts.length
  if (n === 0) return []
  const total = Math.max(0, Math.round(customCents))
  const weightSum = est.parts.reduce((s, p) => s + p.core.mid, 0)
  const out: number[] = []
  let given = 0
  est.parts.forEach((p, i) => {
    const share = i === n - 1 ? total - given : Math.round(weightSum > 0 ? (total * p.core.mid) / weightSum : total / n)
    out.push(share)
    given += share
  })
  return out
}

export const sumCents = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Quote lines for an estimate: one coverage line per type of shoot, then the add-ons. */
export function buildQuoteLines(est: Estimate, prices: number[]): LineItem[] {
  const coverage: LineItem[] = est.parts.map((p, i) => ({
    id: newId(),
    description: `${p.label} photography, ${p.billedHours} hr coverage. ${p.includes}`,
    qty: 1,
    unitCents: prices[i] ?? 0,
    taxable: true,
    shoot: p.type,
  }))
  const addons: LineItem[] = est.addons.map((a) => ({
    id: newId(),
    description: a.description,
    qty: a.qty,
    unitCents: a.unitCents,
    taxable: true,
  }))
  return [...coverage, ...addons]
}

/** What gets stored on the quote so future estimates can learn from it. Null when there is nothing to price. */
export function buildQuoteMeta(est: Estimate, prices: number[], zip: string): DocMeta | null {
  if (est.parts.length === 0) return null
  return {
    shootType: est.parts[0].type,
    hours: est.billedHours,
    zip,
    coreCents: sumCents(prices),
    parts: est.parts.map((p, i) => ({ shootType: p.type, hours: p.billedHours, coreCents: prices[i] ?? 0 })),
  }
}

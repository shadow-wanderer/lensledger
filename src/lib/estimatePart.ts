import { SHOOT_TYPES } from '../data/florida'
import type { HistorySample, PartEstimate, Range, ShootPart } from './estimator.types'

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** Own history can account for at most this share of the estimate. */
const MAX_HISTORY_WEIGHT = 0.7
/** Samples needed to reach the maximum weight. */
const HISTORY_FULL_AT = 8

/**
 * Prices one type of shoot: the market band for the region (already multiplied by
 * `factor`), nudged toward the user's own past quotes of that same type.
 */
export function estimatePart(part: ShootPart, factor: number, history: HistorySample[], notes: string[]): PartEstimate {
  const band = SHOOT_TYPES[part.type]
  const hours = Math.max(0, part.hours || 0)
  const billedHours = Math.max(hours, band.minHours)
  if (hours < band.minHours) notes.push(`${band.label} has a ${band.minHours}-hour minimum, so it is billed at that.`)

  const market: Range = { low: band.low * factor, mid: band.mid * factor, high: band.high * factor }
  const samples = history.filter((h) => h.shootType === part.type && h.hours > 0 && h.coreCents > 0)
  const historyCount = samples.length
  const historyWeight = Math.min(historyCount / HISTORY_FULL_AT, 1) * MAX_HISTORY_WEIGHT
  let midRate = market.mid
  if (historyCount > 0) {
    const ownRate = median(samples.map((s) => s.coreCents / 100 / s.hours))
    midRate = market.mid * (1 - historyWeight) + ownRate * historyWeight
    notes.push(`Blended with ${historyCount} of your own past ${band.label.toLowerCase()} quote${historyCount === 1 ? '' : 's'}.`)
  }
  const scale = midRate / market.mid
  const cents = (rate: number) => Math.round(rate * billedHours * 100)
  return {
    type: part.type,
    label: band.label,
    includes: band.includes,
    billedHours,
    core: { low: cents(market.low * scale), mid: cents(midRate), high: cents(market.high * scale) },
    historyCount,
    historyWeight,
  }
}

export const sumRange = (parts: PartEstimate[]): Range => ({
  low: parts.reduce((s, p) => s + p.core.low, 0),
  mid: parts.reduce((s, p) => s + p.core.mid, 0),
  high: parts.reduce((s, p) => s + p.core.high, 0),
})

import { ADDONS, lookupZip } from '../data/florida'
import { estimatePart, sumRange } from './estimatePart'
import type { Estimate, EstimateInput, SuggestedLine } from './estimator.types'

export * from './estimator.types'

export function estimate(input: EstimateInput): Estimate {
  const zip = lookupZip(input.zip)
  const notes: string[] = []
  if (!zip.valid) notes.push('Enter a 5-digit ZIP code to localize the price. Using the Florida average.')
  else if (!zip.inFlorida)
    notes.push('This ZIP is outside Florida. Using the Florida average, so treat it as a rough guide.')
  if (input.shoots.length === 0) notes.push('Choose at least one type of shoot.')
  if (input.shoots.length > 1)
    notes.push('Each type of shoot is priced on its own hours and added together. Travel, rush and license are charged once for the whole job.')

  const factor = zip.region.factor * (1 + (input.adjustPct || 0) / 100)
  const history = input.history ?? []
  const parts = input.shoots.map((s) => estimatePart(s, factor, history, notes))
  const core = sumRange(parts)
  const billedHours = parts.reduce((s, p) => s + p.billedHours, 0)

  const addons: SuggestedLine[] = []
  // A second photographer works alongside the main coverage, which is the longest part of the job.
  const longest = Math.max(0, ...parts.map((p) => p.billedHours))
  if (input.secondShooter && longest > 0)
    addons.push({
      description: `Second photographer (${longest} hr)`,
      qty: longest,
      unitCents: ADDONS.secondShooterPerHour * 100,
    })
  if ((input.retouchImages ?? 0) > 0)
    addons.push({
      description: 'Additional retouched images',
      qty: Math.round(input.retouchImages ?? 0),
      unitCents: ADDONS.retouchPerImage * 100,
    })
  const miles = Math.max(0, input.travelMilesOneWay ?? 0)
  if (miles > ADDONS.freeTravelMiles) {
    const billable = (miles - ADDONS.freeTravelMiles) * 2
    addons.push({
      description: `Travel (${billable.toFixed(0)} round-trip miles beyond ${ADDONS.freeTravelMiles})`,
      qty: Math.round(billable),
      unitCents: input.mileageRateCents,
    })
  }

  // Percentage add-ons apply to the combined mid coverage price, so they scale with the job.
  if (input.commercialLicense)
    addons.push({
      description: 'Commercial usage license',
      qty: 1,
      unitCents: Math.round((core.mid * ADDONS.commercialLicensePercent) / 100),
    })
  if (input.rush)
    addons.push({
      description: 'Rush delivery',
      qty: 1,
      unitCents: Math.round((core.mid * ADDONS.rushPercent) / 100),
    })
  const addonsCents = addons.reduce((s, a) => s + a.qty * a.unitCents, 0)

  return {
    parts,
    billedHours,
    region: zip.region,
    zipValid: zip.valid,
    inFlorida: zip.inFlorida,
    core,
    addons,
    addonsCents,
    total: { low: core.low + addonsCents, mid: core.mid + addonsCents, high: core.high + addonsCents },
    historyCount: parts.reduce((s, p) => s + p.historyCount, 0),
    historyWeight: Math.max(0, ...parts.map((p) => p.historyWeight)),
    notes,
  }
}

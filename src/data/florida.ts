import type { ShootType } from '../types'

/**
 * STARTING-POINT pricing data for Florida.
 *
 * These are hand-assembled ballpark figures reflecting typical published
 * Florida photographer rate ranges. They are NOT pulled from a live source and
 * are not guaranteed accurate. The estimator is designed to move away from
 * them as the user wins real quotes, and every figure can be overridden.
 * Dollar figures are per hour of coverage.
 */
export interface RateBand {
  label: string
  low: number
  mid: number
  high: number
  /** Minimum billable hours, so a 1-hour real-estate job still covers setup and editing. */
  minHours: number
  defaultHours: number
  /** What's typically included, shown on the quote. */
  includes: string
}

export const SHOOT_TYPES: Record<ShootType, RateBand> = {
  wedding: {
    label: 'Wedding',
    low: 275,
    mid: 400,
    high: 650,
    minHours: 6,
    defaultHours: 8,
    includes: 'Full-day coverage, online gallery, edited high-resolution images.',
  },
  engagement: {
    label: 'Engagement',
    low: 200,
    mid: 300,
    high: 450,
    minHours: 1,
    defaultHours: 1.5,
    includes: 'On-location session, online gallery, edited images.',
  },
  portrait: {
    label: 'Portrait / family',
    low: 175,
    mid: 275,
    high: 450,
    minHours: 1,
    defaultHours: 1,
    includes: 'Session, online gallery, edited images.',
  },
  maternity_newborn: {
    label: 'Maternity / newborn',
    low: 200,
    mid: 300,
    high: 450,
    minHours: 2,
    defaultHours: 2,
    includes: 'Session, props, online gallery, edited images.',
  },
  headshot: {
    label: 'Headshots',
    low: 150,
    mid: 225,
    high: 400,
    minHours: 1,
    defaultHours: 1,
    includes: 'Studio or on-site headshots with retouched finals.',
  },
  real_estate: {
    label: 'Real estate',
    low: 100,
    mid: 160,
    high: 250,
    minHours: 1.5,
    defaultHours: 1.5,
    includes: 'Interior and exterior photos, MLS-ready delivery within 24-48 hours.',
  },
  commercial: {
    label: 'Commercial / brand',
    low: 200,
    mid: 350,
    high: 600,
    minHours: 4,
    defaultHours: 4,
    includes: 'Planned shoot, edited finals, standard commercial usage.',
  },
  corporate_event: {
    label: 'Corporate event',
    low: 150,
    mid: 225,
    high: 350,
    minHours: 2,
    defaultHours: 3,
    includes: 'Event coverage, online gallery, edited images.',
  },
  event: {
    label: 'Party / social event',
    low: 150,
    mid: 225,
    high: 350,
    minHours: 2,
    defaultHours: 3,
    includes: 'Event coverage, online gallery, edited images.',
  },
  sports: {
    label: 'Sports',
    low: 100,
    mid: 175,
    high: 300,
    minHours: 2,
    defaultHours: 3,
    includes: 'Game or team coverage, online gallery, edited images.',
  },
  food: {
    label: 'Food / restaurant',
    low: 150,
    mid: 250,
    high: 400,
    minHours: 2,
    defaultHours: 3,
    includes: 'Styled shoot, edited finals, menu / web usage.',
  },
  aerial: {
    label: 'Aerial / drone',
    low: 125,
    mid: 200,
    high: 350,
    minHours: 1,
    defaultHours: 1,
    includes: 'Licensed drone pilot, edited photo and video clips.',
  },
  other: {
    label: 'Other',
    low: 150,
    mid: 250,
    high: 450,
    minHours: 1,
    defaultHours: 2,
    includes: 'Coverage and edited images.',
  },
}

export interface Region {
  id: string
  name: string
  /** Multiplier on Florida-average pricing. */
  factor: number
}

export const REGIONS: Record<string, Region> = {
  southeast: { id: 'southeast', name: 'Miami / Broward / Palm Beach', factor: 1.18 },
  southwest: { id: 'southwest', name: 'Southwest Florida (Naples / Fort Myers / Sarasota)', factor: 1.1 },
  tampa: { id: 'tampa', name: 'Tampa Bay', factor: 1.05 },
  orlando: { id: 'orlando', name: 'Orlando / Central Florida', factor: 1.02 },
  treasure: { id: 'treasure', name: 'Treasure Coast / Space Coast', factor: 1.0 },
  northeast: { id: 'northeast', name: 'Jacksonville / Northeast Florida', factor: 0.98 },
  central: { id: 'central', name: 'Polk / Ocala / Inland Central', factor: 0.92 },
  northcentral: { id: 'northcentral', name: 'Gainesville / North Central', factor: 0.9 },
  panhandle: { id: 'panhandle', name: 'Panhandle (Tallahassee / Pensacola / Panama City)', factor: 0.9 },
  elsewhere: { id: 'elsewhere', name: 'Outside Florida (using Florida average)', factor: 1.0 },
}

/** First three ZIP digits -> region. Florida ZIPs run 320xx-349xx. */
const PREFIX_TO_REGION: Record<string, string> = {
  '320': 'northeast',
  '321': 'treasure',
  '322': 'northeast',
  '323': 'panhandle',
  '324': 'panhandle',
  '325': 'panhandle',
  '326': 'northcentral',
  '327': 'orlando',
  '328': 'orlando',
  '329': 'treasure',
  '330': 'southeast',
  '331': 'southeast',
  '332': 'southeast',
  '333': 'southeast',
  '334': 'southeast',
  '335': 'tampa',
  '336': 'tampa',
  '337': 'tampa',
  '338': 'central',
  '339': 'southwest',
  '341': 'southwest',
  '342': 'southwest',
  '344': 'central',
  '346': 'tampa',
  '347': 'orlando',
  '349': 'treasure',
}

export interface ZipLookup {
  valid: boolean
  inFlorida: boolean
  region: Region
}

export function lookupZip(zip: string): ZipLookup {
  const m = /^\s*(\d{5})(?:-\d{4})?\s*$/.exec(zip || '')
  if (!m) return { valid: false, inFlorida: false, region: REGIONS.elsewhere }
  const regionId = PREFIX_TO_REGION[m[1].slice(0, 3)]
  if (!regionId) return { valid: true, inFlorida: false, region: REGIONS.elsewhere }
  return { valid: true, inFlorida: true, region: REGIONS[regionId] }
}

/** Add-on assumptions (dollars). */
export const ADDONS = {
  secondShooterPerHour: 90,
  rushPercent: 25,
  commercialLicensePercent: 30,
  retouchPerImage: 8,
  /** Round-trip travel is free up to this many one-way miles. */
  freeTravelMiles: 25,
}

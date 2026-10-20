import type { Region } from '../data/florida'
import type { ShootType } from '../types'

export interface HistorySample {
  shootType: ShootType
  hours: number
  coreCents: number
}

/** One type of shoot inside a job, with its own hours. */
export interface ShootPart {
  type: ShootType
  hours: number
}

export interface EstimateInput {
  /** One or more types of shoot, e.g. a party plus drone shots. Each is priced on its own, then added up. */
  shoots: ShootPart[]
  zip: string
  secondShooter?: boolean
  rush?: boolean
  commercialLicense?: boolean
  retouchImages?: number
  travelMilesOneWay?: number
  mileageRateCents: number
  /** Company-wide nudge in percent, e.g. 10 = 10% above market. */
  adjustPct?: number
  history?: HistorySample[]
}

export interface Range {
  low: number
  mid: number
  high: number
}

export interface SuggestedLine {
  description: string
  qty: number
  unitCents: number
}

export interface PartEstimate {
  type: ShootType
  label: string
  /** What is typically included, shown on the quote line. */
  includes: string
  billedHours: number
  /** Coverage price for this type of shoot, in cents. */
  core: Range
  historyCount: number
  /** 0..1 share of this part's mid price that comes from the user's own history. */
  historyWeight: number
}

export interface Estimate {
  parts: PartEstimate[]
  /** Total billed hours across all types of shoot. */
  billedHours: number
  region: Region
  zipValid: boolean
  inFlorida: boolean
  /** Combined coverage price of every type of shoot, in cents. */
  core: Range
  addons: SuggestedLine[]
  addonsCents: number
  total: Range
  /** Number of the user's own past quotes that fed the estimate, summed over the types. */
  historyCount: number
  /** The strongest history influence on any one type (0..1). */
  historyWeight: number
  notes: string[]
}

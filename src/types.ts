export type Role = 'owner' | 'admin' | 'manager' | 'photographer' | 'assistant' | 'bookkeeper'

export const ROLES: { value: Role; label: string; blurb: string }[] = [
  { value: 'owner', label: 'Owner', blurb: 'Full access, including company settings and team.' },
  { value: 'admin', label: 'Admin', blurb: 'Full access, including company settings and team.' },
  { value: 'manager', label: 'Manager', blurb: 'Jobs, clients, inventory and all accounting.' },
  { value: 'bookkeeper', label: 'Bookkeeper', blurb: 'Clients and all accounting. No inventory editing.' },
  { value: 'photographer', label: 'Photographer', blurb: 'Sees their assigned jobs, clients and inventory check-out.' },
  { value: 'assistant', label: 'Assistant', blurb: 'Sees assigned jobs and can check gear in and out.' },
]

export type NumberKey = 'quote' | 'contract' | 'invoice' | 'receipt' | 'item'

export interface Company {
  id: string
  name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  zip: string
  website: string
  taxId: string
  /** Sales tax percent applied to taxable lines, e.g. 7 for 7%. */
  taxRate: number
  logo?: string
  paymentTermsDays: number
  defaultDepositPercent: number
  /** Cents per mile used for the mileage log. */
  mileageRateCents: number
  /** Percent nudge applied to estimator results, e.g. 10 or -5. */
  pricingAdjustPct: number
  invoiceFooter: string
  /** Accent color theme id (see src/theme/themes.ts). Missing on older data, which falls back to indigo. */
  accent?: string
  counters: Record<NumberKey, number>
  createdAt: string
}

export interface Member {
  id: string
  companyId: string
  name: string
  email: string
  phone: string
  role: Role
  /** Day or hourly rate in cents, informational. */
  rateCents: number
  active: boolean
  pinHash?: string
  createdAt: string
}

export type ClientStatus = 'lead' | 'booked' | 'past' | 'archived'

export interface Client {
  id: string
  companyId: string
  name: string
  organization: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  zip: string
  status: ClientStatus
  source: string
  notes: string
  createdAt: string
}

export type ShootType =
  | 'wedding'
  | 'engagement'
  | 'portrait'
  | 'maternity_newborn'
  | 'headshot'
  | 'real_estate'
  | 'commercial'
  | 'corporate_event'
  | 'event'
  | 'sports'
  | 'food'
  | 'aerial'
  | 'other'

export type JobStatus =
  | 'inquiry'
  | 'quoted'
  | 'booked'
  | 'shot'
  | 'editing'
  | 'delivered'
  | 'completed'
  | 'cancelled'

export const JOB_STATUSES: { value: JobStatus; label: string }[] = [
  { value: 'inquiry', label: 'Inquiry' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'booked', label: 'Booked' },
  { value: 'shot', label: 'Shot' },
  { value: 'editing', label: 'Editing' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export interface ShotItem {
  id: string
  text: string
  done: boolean
}

export interface Job {
  id: string
  companyId: string
  clientId?: string
  title: string
  type: ShootType
  status: JobStatus
  date: string
  startTime: string
  endTime: string
  location: string
  zip: string
  notes: string
  shotList: ShotItem[]
  memberIds: string[]
  gearIds: string[]
  createdAt: string
}

export type ItemCondition = 'new' | 'good' | 'fair' | 'needs_repair'
export type ItemStatus = 'available' | 'out' | 'maintenance' | 'retired'

export const ITEM_CATEGORIES = [
  'Camera body',
  'Lens',
  'Flash / strobe',
  'Light / modifier',
  'Tripod / support',
  'Drone',
  'Audio / video',
  'Bag / case',
  'Memory / storage',
  'Computer / editing',
  'Backdrop / props',
  'Accessory',
  'Other',
]

export interface Item {
  id: string
  companyId: string
  tag: string
  name: string
  category: string
  brand: string
  model: string
  serial: string
  purchaseDate: string
  purchaseCents: number
  condition: ItemCondition
  status: ItemStatus
  holderType?: 'member' | 'job'
  holderId?: string
  holderLabel?: string
  nextServiceDate: string
  notes: string
  photo?: string
  /** Spec sheet copied from the gear catalog when the item was added (label/value pairs). */
  specs?: { label: string; value: string }[]
  /** Credit line for a catalog photo, e.g. "Photo: Harrison Jones, CC BY-SA 4.0". Required by those licenses. */
  photoCredit?: string
  /** Where the catalog photo came from (its Wikimedia Commons page). */
  photoSourceUrl?: string
  createdAt: string
}

export interface Kit {
  id: string
  companyId: string
  name: string
  itemIds: string[]
  notes: string
}

export type LogAction =
  | 'added'
  | 'checkout'
  | 'checkin'
  | 'service_start'
  | 'service_done'
  | 'retired'
  | 'restored'
  | 'note'

export interface InventoryLog {
  id: string
  companyId: string
  itemId: string
  action: LogAction
  toType?: 'member' | 'job'
  toId?: string
  toLabel?: string
  byMemberId?: string
  byLabel?: string
  condition?: ItemCondition
  note: string
  at: string
}

export * from './types.accounting'

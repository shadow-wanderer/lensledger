import type { ShootType } from './types'

export type DocType = 'quote' | 'contract' | 'invoice' | 'receipt'
export type DocStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'declined'
  | 'signed'
  | 'partial'
  | 'paid'
  | 'void'
  | 'issued'

export interface LineItem {
  id: string
  description: string
  qty: number
  unitCents: number
  taxable: boolean
  /** Set on the coverage lines the estimator writes, so the right price is learned per type of shoot. */
  shoot?: ShootType
}

/** One type of shoot within an estimated quote. */
export interface DocMetaPart {
  shootType: ShootType
  hours: number
  coreCents: number
}

export interface DocMeta {
  /** For a multi-type quote this is the first type, and hours/coreCents are totals. Kept so older code and data keep working. */
  shootType: ShootType
  hours: number
  zip: string
  /** Price of the core coverage, used to learn from won quotes. */
  coreCents: number
  /** Each type of shoot on the quote. Missing on quotes made before multi-type support. */
  parts?: DocMetaPart[]
}

export interface Doc {
  id: string
  companyId: string
  type: DocType
  number: string
  clientId?: string
  jobId?: string
  sourceId?: string
  status: DocStatus
  issueDate: string
  dueDate: string
  lines: LineItem[]
  taxRate: number
  discountCents: number
  depositPercent: number
  paidCents: number
  notes: string
  terms: string
  body: string
  signature?: string
  signerName?: string
  signedAt?: string
  meta?: DocMeta
  paymentId?: string
  createdAt: string
  updatedAt: string
}

export type PaymentMethod = 'card' | 'cash' | 'check' | 'transfer' | 'zelle' | 'venmo' | 'other'

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'card', label: 'Card' },
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
  { value: 'transfer', label: 'Bank transfer / ACH' },
  { value: 'zelle', label: 'Zelle' },
  { value: 'venmo', label: 'Venmo / Cash App' },
  { value: 'other', label: 'Other' },
]

export interface Payment {
  id: string
  companyId: string
  invoiceId: string
  clientId?: string
  jobId?: string
  amountCents: number
  method: PaymentMethod
  date: string
  reference: string
  note: string
  receiptId: string
  createdAt: string
}

export const EXPENSE_CATEGORIES = [
  'Gear',
  'Software & subscriptions',
  'Travel',
  'Mileage',
  'Contractor / second shooter',
  'Marketing',
  'Insurance',
  'Education',
  'Props & supplies',
  'Studio / rent',
  'Fees (payment, bank)',
  'Printing & albums',
  'Other',
]

export interface Expense {
  id: string
  companyId: string
  jobId?: string
  memberId?: string
  date: string
  vendor: string
  category: string
  amountCents: number
  miles?: number
  note: string
  receipt?: string
  createdAt: string
}

export interface ContractTemplate {
  id: string
  companyId: string
  name: string
  body: string
}

export interface CatalogItem {
  id: string
  companyId: string
  name: string
  description: string
  unitCents: number
  taxable: boolean
}

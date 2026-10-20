import { computeTotals, percentOf } from './money'
import type { Doc, DocType } from '../types'

export const DOC_LABEL: Record<DocType, string> = {
  quote: 'Quote',
  contract: 'Contract',
  invoice: 'Invoice',
  receipt: 'Receipt',
}

export function docTotals(doc: Pick<Doc, 'lines' | 'taxRate' | 'discountCents'>) {
  return computeTotals(doc.lines, doc.taxRate, doc.discountCents)
}

export function depositDue(doc: Doc): number {
  return percentOf(docTotals(doc).total, doc.depositPercent)
}

/** Amount still owed on an invoice, never negative. */
export function balanceDue(doc: Doc): number {
  if (doc.type !== 'invoice' || doc.status === 'void') return 0
  return Math.max(0, docTotals(doc).total - doc.paidCents)
}

export function isOverdue(doc: Doc, todayISO: string): boolean {
  return doc.type === 'invoice' && doc.status !== 'void' && balanceDue(doc) > 0 && !!doc.dueDate && doc.dueDate < todayISO
}

/** Status of an invoice derived from what has been paid. */
export function invoiceStatusFor(doc: Doc, paidCents: number): Doc['status'] {
  if (doc.status === 'void') return 'void'
  const total = docTotals(doc).total
  if (paidCents > 0 && paidCents >= total) return 'paid'
  if (paidCents > 0) return 'partial'
  return 'sent'
}

export function isLocked(doc: Doc): boolean {
  return doc.type === 'receipt' || doc.status === 'signed' || doc.status === 'void' || doc.status === 'paid'
}

export const STATUS_LABEL: Record<Doc['status'], string> = {
  draft: 'Draft',
  sent: 'Sent',
  accepted: 'Accepted',
  declined: 'Declined',
  signed: 'Signed',
  partial: 'Partially paid',
  paid: 'Paid',
  void: 'Void',
  issued: 'Issued',
}

import { db } from './db'
import { nextNumber } from './company'
import { newId } from '../lib/hash'
import { addDays, todayISO } from '../lib/dates'
import { isLocked } from '../lib/docs'
import type { Company, Doc, DocType, LineItem } from '../types'

export function blankLine(): LineItem {
  return { id: newId(), description: '', qty: 1, unitCents: 0, taxable: true }
}

export function blankDoc(company: Company, type: DocType, init: Partial<Doc> = {}): Doc {
  const now = new Date().toISOString()
  const today = todayISO()
  return {
    id: newId(),
    companyId: company.id,
    type,
    number: '',
    status: 'draft',
    issueDate: today,
    dueDate: addDays(today, type === 'quote' ? 30 : company.paymentTermsDays),
    lines: [blankLine()],
    taxRate: company.taxRate,
    discountCents: 0,
    depositPercent: company.defaultDepositPercent,
    paidCents: 0,
    notes: '',
    terms: '',
    body: '',
    createdAt: now,
    updatedAt: now,
    ...init,
  }
}

/** Saves a new or existing document. Numbers are assigned on first save only. */
export async function saveDoc(doc: Doc): Promise<Doc> {
  return db.transaction('rw', db.docs, db.companies, async () => {
    const existing = await db.docs.get(doc.id)
    if (existing && isLocked(existing)) {
      throw new Error(`${existing.number} is ${existing.status} and can no longer be edited.`)
    }
    const number = doc.number || (await nextNumber(doc.companyId, doc.type))
    // paidCents is owned by recordPayment; never let an edit overwrite it.
    const saved = { ...doc, number, paidCents: existing?.paidCents ?? doc.paidCents, updatedAt: new Date().toISOString() }
    await db.docs.put(saved)
    return saved
  })
}

export async function setDocStatus(id: string, status: Doc['status']) {
  const doc = await db.docs.get(id)
  if (!doc) throw new Error('Document not found')
  if (doc.status === 'void') throw new Error('Void documents cannot change.')
  if (doc.type === 'invoice' && (status === 'paid' || status === 'partial')) {
    throw new Error('Record a payment to change an invoice to paid.')
  }
  await db.docs.update(id, { status, updatedAt: new Date().toISOString() })
}

export async function signContract(id: string, signerName: string, signature: string) {
  if (!signerName.trim()) throw new Error('Signer name is required.')
  if (!signature) throw new Error('Please sign before submitting.')
  const doc = await db.docs.get(id)
  if (!doc || doc.type !== 'contract') throw new Error('Contract not found')
  if (doc.status === 'signed') throw new Error('Already signed.')
  if (doc.status === 'void') throw new Error('This contract is void.')
  const now = new Date().toISOString()
  await db.docs.update(id, {
    status: 'signed',
    signature,
    signerName: signerName.trim(),
    signedAt: now,
    updatedAt: now,
  })
}

export async function voidDoc(id: string) {
  const doc = await db.docs.get(id)
  if (!doc) throw new Error('Document not found')
  if (doc.status === 'void') return
  if (doc.type === 'invoice' && doc.paidCents > 0) {
    throw new Error('This invoice has payments. Payments are kept on record, so it cannot be voided.')
  }
  await db.docs.update(id, { status: 'void', updatedAt: new Date().toISOString() })
}

/** Deletes a draft that has never been sent. Anything else should be voided to keep the paper trail. */
export async function deleteDraft(id: string) {
  const doc = await db.docs.get(id)
  if (!doc) return
  if (doc.status !== 'draft') throw new Error('Only drafts can be deleted. Void the document instead.')
  await db.docs.delete(id)
}

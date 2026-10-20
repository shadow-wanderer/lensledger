import { db } from './db'
import { nextNumber } from './company'
import { blankDoc } from './accounting'
import { newId } from '../lib/hash'
import { docTotals } from '../lib/docs'
import type { Doc, DocType } from '../types'

const NEXT: Record<DocType, DocType[]> = {
  quote: ['contract', 'invoice'],
  contract: ['invoice'],
  invoice: [],
  receipt: [],
}

export function canConvert(from: DocType, to: DocType): boolean {
  return NEXT[from].includes(to)
}

/**
 * Converts a document to the next stage, copying client, job and line items.
 * The source is marked accepted/signed-off so the pipeline is visible. With
 * `depositOnly`, an invoice is produced for just the retainer amount.
 */
export async function convertDoc(
  sourceId: string,
  to: DocType,
  opts: { body?: string; depositOnly?: boolean } = {},
): Promise<Doc> {
  return db.transaction('rw', db.docs, db.companies, db.jobs, async () => {
    const src = await db.docs.get(sourceId)
    if (!src) throw new Error('Document not found')
    if (src.status === 'void' || src.status === 'declined') throw new Error('This document is closed.')
    if (!canConvert(src.type, to)) throw new Error(`A ${src.type} cannot be converted to a ${to}.`)
    const company = await db.companies.get(src.companyId)
    if (!company) throw new Error('Company not found')

    const depositInvoice = to === 'invoice' && !!opts.depositOnly
    let lines = src.lines.map((l) => ({ ...l, id: newId() }))
    let discountCents = src.discountCents
    let notes = src.notes
    if (depositInvoice) {
      const deposit = Math.round((docTotals(src).total * src.depositPercent) / 100)
      lines = [
        {
          id: newId(),
          description: `Retainer / deposit (${src.depositPercent}%) for ${src.number}`,
          qty: 1,
          unitCents: deposit,
          taxable: false,
        },
      ]
      discountCents = 0
      notes = `Retainer toward total of ${src.number}. ${src.notes}`.trim()
    }

    const doc = blankDoc(company, to, {
      clientId: src.clientId,
      jobId: src.jobId,
      sourceId: src.id,
      lines,
      taxRate: depositInvoice ? 0 : src.taxRate,
      discountCents,
      depositPercent: src.depositPercent,
      notes,
      terms: src.terms,
      body: opts.body ?? '',
      meta: src.meta,
    })
    doc.number = await nextNumber(company.id, to)
    await db.docs.add(doc)
    if (src.status === 'draft' || src.status === 'sent') {
      await db.docs.update(src.id, { status: 'accepted', updatedAt: doc.createdAt })
    }
    if (src.jobId) {
      const job = await db.jobs.get(src.jobId)
      if (job && (job.status === 'inquiry' || job.status === 'quoted')) await db.jobs.update(job.id, { status: 'booked' })
    }
    return doc
  })
}

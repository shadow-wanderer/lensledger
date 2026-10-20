import { beforeEach, describe, expect, it } from 'vitest'
import { freshWorld } from './testutil'
import { db } from './db'
import { blankDoc, saveDoc, signContract, deleteDraft } from './accounting'
import { convertDoc } from './convert'
import { docTotals } from '../lib/docs'
import type { Company } from '../types'

let company: Company

beforeEach(async () => {
  ;({ company } = await freshWorld())
})

const quoteWith = () =>
  saveDoc(
    blankDoc(company, 'quote', {
      lines: [
        { id: 'l1', description: 'Coverage', qty: 1, unitCents: 100000, taxable: true },
        { id: 'l2', description: 'Album', qty: 1, unitCents: 20000, taxable: false },
      ],
    }),
  )

describe('document pipeline', () => {
  it('assigns a number once and keeps it across edits', async () => {
    const q = await quoteWith()
    expect(q.number).toBe('Q-0001')
    expect((await saveDoc({ ...q, notes: 'edited' })).number).toBe('Q-0001')
    expect(await db.docs.count()).toBe(1)
  })

  it('converts quote -> contract -> invoice, copying lines and linking the chain', async () => {
    const q = await quoteWith()
    const c = await convertDoc(q.id, 'contract', { body: 'terms' })
    const inv = await convertDoc(c.id, 'invoice')
    expect(c.number).toBe('C-0001')
    expect(inv.number).toBe('INV-0001')
    expect(inv.sourceId).toBe(c.id)
    expect(docTotals(inv).total).toBe(docTotals(q).total)
    expect(inv.lines[0].id).not.toBe(q.lines[0].id)
    expect((await db.docs.get(q.id))?.status).toBe('accepted')
  })

  it('rejects invalid conversions', async () => {
    const q = await quoteWith()
    const inv = await convertDoc(q.id, 'invoice')
    await expect(convertDoc(inv.id, 'quote')).rejects.toThrow()
    await expect(convertDoc(inv.id, 'receipt')).rejects.toThrow()
  })

  it('creates a deposit-only invoice from the deposit percent', async () => {
    const q = await quoteWith()
    // total = 120000 + 7% of 100000 = 127000; 25% = 31750
    const inv = await convertDoc(q.id, 'invoice', { depositOnly: true })
    expect(docTotals(inv).total).toBe(31750)
  })

  it('advances the linked job to booked when a quote is accepted', async () => {
    await db.jobs.add({
      id: 'job1', companyId: company.id, title: 'Shoot', type: 'portrait', status: 'quoted', date: '2026-06-01',
      startTime: '', endTime: '', location: '', zip: '', notes: '', shotList: [], memberIds: [], gearIds: [],
      createdAt: new Date().toISOString(),
    })
    const q = await saveDoc(blankDoc(company, 'quote', { jobId: 'job1' }))
    await convertDoc(q.id, 'invoice')
    expect((await db.jobs.get('job1'))?.status).toBe('booked')
  })

  it('signs a contract once and locks it', async () => {
    const c = await convertDoc((await quoteWith()).id, 'contract', { body: 'x' })
    await expect(signContract(c.id, '', 'data:img')).rejects.toThrow(/name/)
    await expect(signContract(c.id, 'Ana', '')).rejects.toThrow(/sign/)
    await signContract(c.id, 'Ana', 'data:img')
    const signed = (await db.docs.get(c.id))!
    expect(signed.status).toBe('signed')
    expect(signed.signedAt).toBeTruthy()
    await expect(signContract(c.id, 'Ana', 'data:img')).rejects.toThrow(/Already/)
    await expect(saveDoc({ ...signed, body: 'changed' })).rejects.toThrow()
  })

  it('only deletes drafts', async () => {
    const q = await quoteWith()
    await convertDoc(q.id, 'invoice')
    await expect(deleteDraft(q.id)).rejects.toThrow(/Only drafts/)
    const d = await saveDoc(blankDoc(company, 'quote'))
    await deleteDraft(d.id)
    expect(await db.docs.get(d.id)).toBeUndefined()
  })
})

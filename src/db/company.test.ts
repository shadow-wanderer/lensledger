import { beforeEach, describe, expect, it } from 'vitest'
import { freshWorld } from './testutil'
import { db } from './db'
import { createCompany, deleteCompany, nextNumber, setMemberActive, blankMember, saveMember } from './company'
import { addItem, blankItem } from './inventory'
import { exportBackup, restoreBackup, wipeEverything } from './backup'
import type { Company, Member } from '../types'

let company: Company
let owner: Member
let actor: { id: string; label: string }

beforeEach(async () => {
  ;({ company, owner, actor } = await freshWorld())
})

describe('companies', () => {
  it('seeds an owner and starter contract templates', async () => {
    expect(await db.members.where('companyId').equals(company.id).count()).toBe(1)
    expect(await db.templates.where('companyId').equals(company.id).count()).toBe(3)
  })

  it('numbers documents sequentially and per company', async () => {
    expect(await nextNumber(company.id, 'invoice')).toBe('INV-0001')
    expect(await nextNumber(company.id, 'invoice')).toBe('INV-0002')
    expect(await nextNumber(company.id, 'quote')).toBe('Q-0001')
    const other = await createCompany({ name: 'Other Co' }, { name: 'Sam' })
    expect(await nextNumber(other.company.id, 'invoice')).toBe('INV-0001')
  })

  it('issues unique numbers under concurrent saves', async () => {
    const nums = await Promise.all(Array.from({ length: 10 }, () => nextNumber(company.id, 'invoice')))
    expect(new Set(nums).size).toBe(10)
  })

  it('keeps companies isolated and deletes only the chosen one', async () => {
    const other = await createCompany({ name: 'Other Co' }, { name: 'Sam' })
    await addItem({ ...blankItem(company.id), name: 'A' }, actor)
    await addItem({ ...blankItem(other.company.id), name: 'B' }, { label: 'Sam' })
    await deleteCompany(company.id)
    expect(await db.companies.count()).toBe(1)
    expect(await db.items.count()).toBe(1)
    expect((await db.items.toArray())[0].companyId).toBe(other.company.id)
    expect(await db.members.where('companyId').equals(company.id).count()).toBe(0)
  })

  it('refuses to deactivate the last owner but allows it with a second', async () => {
    await expect(setMemberActive(owner.id, false)).rejects.toThrow(/at least one/)
    await saveMember(blankMember(company.id, 'Lee', 'owner'))
    await setMemberActive(owner.id, false)
    expect((await db.members.get(owner.id))?.active).toBe(false)
  })
})

describe('backup', () => {
  it('exports, wipes, and restores everything', async () => {
    await addItem({ ...blankItem(company.id), name: 'Canon' }, actor)
    const file = JSON.parse(JSON.stringify(await exportBackup()))
    await wipeEverything()
    expect(await db.companies.count()).toBe(0)
    const r = await restoreBackup(file)
    expect(r.companies).toBe(1)
    expect(await db.items.count()).toBe(1)
    expect(await db.members.count()).toBe(1)
  })

  it('exports a single company and merges without touching others', async () => {
    const other = await createCompany({ name: 'Other' }, { name: 'Sam' })
    const file = JSON.parse(JSON.stringify(await exportBackup(company.id)))
    expect((file.data.companies as unknown[]).length).toBe(1)
    await deleteCompany(company.id)
    await restoreBackup(file)
    expect(await db.companies.count()).toBe(2)
    expect(await db.members.where('companyId').equals(other.company.id).count()).toBe(1)
  })

  it('rejects files that are not backups', async () => {
    await expect(restoreBackup({ hello: 1 })).rejects.toThrow(/not a LensLedger/)
    await expect(restoreBackup(null)).rejects.toThrow()
  })
})

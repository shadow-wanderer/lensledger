import { db, TABLE_NAMES } from './db'
import { defaultTemplates, DEFAULT_TERMS } from './defaults'
import { newId } from '../lib/hash'
import type { Company, Member, NumberKey, Role } from '../types'

const PREFIX: Record<NumberKey, string> = { quote: 'Q', contract: 'C', invoice: 'INV', receipt: 'R', item: 'G' }

export function blankCompany(name: string): Company {
  return {
    id: newId(),
    name,
    email: '',
    phone: '',
    address: '',
    city: '',
    state: 'FL',
    zip: '',
    website: '',
    taxId: '',
    taxRate: 7,
    paymentTermsDays: 14,
    defaultDepositPercent: 30,
    mileageRateCents: 70,
    pricingAdjustPct: 0,
    invoiceFooter: 'Thank you for your business!',
    counters: { quote: 0, contract: 0, invoice: 0, receipt: 0, item: 0 },
    createdAt: new Date().toISOString(),
  }
}

export function blankMember(companyId: string, name: string, role: Role): Member {
  return {
    id: newId(),
    companyId,
    name,
    email: '',
    phone: '',
    role,
    rateCents: 0,
    active: true,
    createdAt: new Date().toISOString(),
  }
}

/** Creates a company, its first owner and starter contract templates in one transaction. */
export async function createCompany(
  fields: Partial<Company> & { name: string },
  owner: { name: string; email?: string },
): Promise<{ company: Company; owner: Member }> {
  const company = { ...blankCompany(fields.name.trim()), ...fields, id: newId() }
  company.name = fields.name.trim()
  const member = blankMember(company.id, owner.name.trim() || 'Owner', 'owner')
  member.email = owner.email?.trim() ?? ''
  await db.transaction('rw', db.companies, db.members, db.templates, async () => {
    await db.companies.add(company)
    await db.members.add(member)
    await db.templates.bulkAdd(defaultTemplates(company.id, newId))
  })
  return { company, owner: member }
}

/** Atomically allocates the next document / asset number, e.g. INV-0007. */
export async function nextNumber(companyId: string, key: NumberKey): Promise<string> {
  return db.transaction('rw', db.companies, async () => {
    const c = await db.companies.get(companyId)
    if (!c) throw new Error('Company not found')
    const n = (c.counters?.[key] ?? 0) + 1
    await db.companies.update(companyId, { [`counters.${key}`]: n })
    return `${PREFIX[key]}-${String(n).padStart(4, '0')}`
  })
}

export async function updateCompany(id: string, patch: Partial<Company>) {
  await db.companies.update(id, patch)
}

/** Permanently removes a company and everything belonging to it. */
export async function deleteCompany(companyId: string) {
  const tables = TABLE_NAMES.map((n) => db.table(n))
  await db.transaction('rw', tables, async () => {
    for (const name of TABLE_NAMES) {
      if (name === 'companies') await db.companies.delete(companyId)
      else await db.table(name).where('companyId').equals(companyId).delete()
    }
  })
}

export async function saveMember(m: Member) {
  await db.members.put(m)
}

/** Deactivate rather than delete so history (who checked out what) stays readable. */
export async function setMemberActive(id: string, active: boolean) {
  const m = await db.members.get(id)
  if (!m) return
  if (!active && m.role === 'owner') {
    const owners = await db.members
      .where('companyId')
      .equals(m.companyId)
      .filter((x) => x.role === 'owner' && x.active && x.id !== id)
      .count()
    if (owners === 0) throw new Error('A company needs at least one active owner.')
  }
  await db.members.update(id, { active })
}

export { DEFAULT_TERMS }

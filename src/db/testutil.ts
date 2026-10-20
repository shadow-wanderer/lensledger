import 'fake-indexeddb/auto'
import { LensDB, useDatabase } from './db'
import { createCompany } from './company'
import type { Company, Member } from '../types'

/** Fresh isolated in-memory database with one company and owner. For tests only. */
export async function freshWorld(): Promise<{ company: Company; owner: Member; actor: { id: string; label: string } }> {
  useDatabase(new LensDB(`test-${Math.random()}`))
  const r = await createCompany({ name: 'Sunshine Photo', taxRate: 7, defaultDepositPercent: 25 }, { name: 'Pat' })
  return { company: r.company, owner: r.owner, actor: { id: r.owner.id, label: r.owner.name } }
}

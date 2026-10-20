import Dexie, { type Table } from 'dexie'
import type {
  CatalogItem,
  Client,
  Company,
  ContractTemplate,
  Doc,
  Expense,
  InventoryLog,
  Item,
  Job,
  Kit,
  Member,
  Payment,
} from '../types'

/**
 * Single place that knows how data is stored. Every table carries companyId, so
 * a future sync or hosted backend only needs to replace this module and ops.ts.
 */
export class LensDB extends Dexie {
  companies!: Table<Company, string>
  members!: Table<Member, string>
  clients!: Table<Client, string>
  jobs!: Table<Job, string>
  items!: Table<Item, string>
  kits!: Table<Kit, string>
  inventoryLog!: Table<InventoryLog, string>
  docs!: Table<Doc, string>
  payments!: Table<Payment, string>
  expenses!: Table<Expense, string>
  templates!: Table<ContractTemplate, string>
  catalog!: Table<CatalogItem, string>

  constructor(name = 'lensledger') {
    super(name)
    this.version(1).stores({
      companies: 'id',
      members: 'id, companyId',
      clients: 'id, companyId, status',
      jobs: 'id, companyId, date, clientId, status',
      items: 'id, companyId, status, tag',
      kits: 'id, companyId',
      inventoryLog: 'id, companyId, itemId, at',
      docs: 'id, companyId, type, clientId, jobId, status, sourceId',
      payments: 'id, companyId, invoiceId',
      expenses: 'id, companyId, jobId, date',
      templates: 'id, companyId',
      catalog: 'id, companyId',
    })
  }
}

export const TABLE_NAMES = [
  'companies',
  'members',
  'clients',
  'jobs',
  'items',
  'kits',
  'inventoryLog',
  'docs',
  'payments',
  'expenses',
  'templates',
  'catalog',
] as const

export let db = new LensDB()

/** Swap the database (used by tests so they never touch real data). */
export function useDatabase(next: LensDB) {
  db = next
}

import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db/db'
import type { Client, Doc, Expense, InventoryLog, Item, Job, Kit, Member, Payment, ContractTemplate, CatalogItem } from './types'

/**
 * Live, company-scoped table reads. Each returns [] while loading, which is
 * fine for lists. Use the *One hooks for detail pages (null = not found).
 */
const empty: never[] = []

export const useClients = (cid: string): Client[] =>
  useLiveQuery(() => db.clients.where('companyId').equals(cid).toArray(), [cid]) ?? empty
export const useJobs = (cid: string): Job[] =>
  useLiveQuery(() => db.jobs.where('companyId').equals(cid).toArray(), [cid]) ?? empty
export const useItems = (cid: string): Item[] =>
  useLiveQuery(() => db.items.where('companyId').equals(cid).toArray(), [cid]) ?? empty
export const useKits = (cid: string): Kit[] =>
  useLiveQuery(() => db.kits.where('companyId').equals(cid).toArray(), [cid]) ?? empty
export const useDocs = (cid: string): Doc[] =>
  useLiveQuery(() => db.docs.where('companyId').equals(cid).toArray(), [cid]) ?? empty
export const usePayments = (cid: string): Payment[] =>
  useLiveQuery(() => db.payments.where('companyId').equals(cid).toArray(), [cid]) ?? empty
export const useExpenses = (cid: string): Expense[] =>
  useLiveQuery(() => db.expenses.where('companyId').equals(cid).toArray(), [cid]) ?? empty
/** Sorted by name: IndexedDB returns rows in random-UUID order, which would shuffle the list. */
export const useTemplates = (cid: string): ContractTemplate[] =>
  useLiveQuery(() => db.templates.where('companyId').equals(cid).toArray().then((r) => r.sort((a, b) => a.name.localeCompare(b.name))), [cid]) ?? empty
export const useCatalog = (cid: string): CatalogItem[] =>
  useLiveQuery(() => db.catalog.where('companyId').equals(cid).toArray().then((r) => r.sort((a, b) => a.name.localeCompare(b.name))), [cid]) ?? empty
export const useMembersOf = (cid: string): Member[] =>
  useLiveQuery(() => db.members.where('companyId').equals(cid).toArray(), [cid]) ?? empty

export const useItemLog = (itemId: string): InventoryLog[] =>
  useLiveQuery(
    () => db.inventoryLog.where('itemId').equals(itemId).toArray().then((r) => r.sort((a, b) => b.at.localeCompare(a.at))),
    [itemId],
  ) ?? empty

/** undefined = loading, null = not found. */
export const useJobOne = (id: string) => useLiveQuery(() => db.jobs.get(id).then((r) => r ?? null), [id])
export const useItemOne = (id: string) => useLiveQuery(() => db.items.get(id).then((r) => r ?? null), [id])
export const useDocOne = (id: string) => useLiveQuery(() => db.docs.get(id).then((r) => r ?? null), [id])

export function byId<T extends { id: string }>(rows: T[]): Map<string, T> {
  return new Map(rows.map((r) => [r.id, r]))
}

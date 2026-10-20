import { db, TABLE_NAMES } from './db'

export interface BackupFile {
  app: 'lensledger'
  version: 1
  exportedAt: string
  data: Record<string, unknown[]>
}

/** Export everything, or just one company, as a JSON-able object. */
export async function exportBackup(companyId?: string): Promise<BackupFile> {
  const data: Record<string, unknown[]> = {}
  for (const name of TABLE_NAMES) {
    const t = db.table(name)
    if (!companyId) data[name] = await t.toArray()
    else if (name === 'companies') data[name] = await t.where('id').equals(companyId).toArray()
    else data[name] = await t.where('companyId').equals(companyId).toArray()
  }
  return { app: 'lensledger', version: 1, exportedAt: new Date().toISOString(), data }
}

export function validateBackup(x: unknown): x is BackupFile {
  if (!x || typeof x !== 'object') return false
  const b = x as Partial<BackupFile>
  return b.app === 'lensledger' && b.version === 1 && !!b.data && typeof b.data === 'object'
}

export interface RestoreResult {
  companies: number
  records: number
}

/**
 * Merge a backup into the database. Records with the same id are overwritten,
 * everything else is untouched, so importing a single company never wipes others.
 */
export async function restoreBackup(file: unknown): Promise<RestoreResult> {
  if (!validateBackup(file)) throw new Error('This is not a LensLedger backup file.')
  const tables = TABLE_NAMES.map((n) => db.table(n))
  let records = 0
  await db.transaction('rw', tables, async () => {
    for (const name of TABLE_NAMES) {
      const rows = file.data[name]
      if (!Array.isArray(rows) || rows.length === 0) continue
      await db.table(name).bulkPut(rows)
      records += rows.length
    }
  })
  return { companies: file.data.companies?.length ?? 0, records }
}

export async function wipeEverything() {
  const tables = TABLE_NAMES.map((n) => db.table(n))
  await db.transaction('rw', tables, async () => {
    for (const t of tables) await t.clear()
  })
}

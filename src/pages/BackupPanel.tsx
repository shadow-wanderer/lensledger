import { deleteCompany } from '../db/company'
import { exportBackup, restoreBackup, wipeEverything } from '../db/backup'
import { useApp, useCompany } from '../state'
import { useToast } from '../toast'
import { downloadText, readFileText } from '../lib/image'
import { todayISO } from '../lib/dates'
import { Button, Card, confirmAction } from '../ui'

export function BackupPanel() {
  const company = useCompany()
  const { companies, selectCompany } = useApp()
  const { run, toast } = useToast()

  async function backup(all: boolean) {
    const file = await exportBackup(all ? undefined : company.id)
    const name = all ? 'all-companies' : company.name.replace(/[^\w]+/g, '-').toLowerCase()
    downloadText(`lensledger-${name}-${todayISO()}.json`, JSON.stringify(file), 'application/json')
    toast('Backup downloaded')
  }

  async function restore(file: File) {
    const r = await run(async () => restoreBackup(JSON.parse(await readFileText(file))))
    if (r) toast(`Restored ${r.records} records across ${r.companies} compan${r.companies === 1 ? 'y' : 'ies'}`)
  }

  async function removeCompany() {
    if (!confirmAction(`Permanently delete "${company.name}" and ALL of its data? Download a backup first. This cannot be undone.`)) return
    if (window.prompt('Type the company name to confirm:') !== company.name) {
      return toast('Name did not match. Nothing was deleted.', 'error')
    }
    const next = companies.find((x) => x.id !== company.id)
    await run(() => deleteCompany(company.id), 'Company deleted')
    if (next) selectCompany(next.id)
  }

  async function eraseAll() {
    if (!confirmAction('Erase EVERYTHING on this device, all companies included? Download a backup first.')) return
    if (window.prompt('Type ERASE to confirm') !== 'ERASE') return
    await wipeEverything()
    localStorage.clear()
    location.reload()
  }

  return (
    <>
      <Card className="space-y-3 p-5">
        <h2 className="font-semibold text-slate-900">Backup &amp; restore</h2>
        <p className="text-sm text-slate-600">
          Your data lives only in this browser on this device. Download a backup regularly and keep it somewhere safe.
          Restoring merges the file into what you have now, so it never wipes other companies.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void backup(false)}>Download this company</Button>
          <Button onClick={() => void backup(true)}>Download all companies</Button>
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Restore from file
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void restore(f)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </Card>
      <Card className="space-y-3 border-rose-200 p-5">
        <h2 className="font-semibold text-rose-700">Danger zone</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="danger" onClick={() => void removeCompany()}>Delete this company</Button>
          <Button variant="danger" onClick={() => void eraseAll()}>Erase all data</Button>
        </div>
      </Card>
    </>
  )
}

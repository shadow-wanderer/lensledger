import { useState } from 'react'
import { db } from '../db/db'
import { useCompany } from '../state'
import { useToast } from '../toast'
import { guessMapping, parseCSV, type FieldSpec } from '../lib/csv'
import { readFileText } from '../lib/image'
import { Button, Modal, Select } from '../ui'
import { blankClient } from '../db/clients'

const FIELDS: FieldSpec[] = [
  { key: 'name', label: 'Name', aliases: ['fullname', 'contact', 'clientname', 'customer'], required: true },
  { key: 'organization', label: 'Organization', aliases: ['company', 'business', 'org'] },
  { key: 'email', label: 'Email', aliases: ['emailaddress', 'mail'] },
  { key: 'phone', label: 'Phone', aliases: ['mobile', 'cell', 'telephone', 'phonenumber'] },
  { key: 'address', label: 'Street address', aliases: ['street', 'address1'] },
  { key: 'city', label: 'City', aliases: ['town'] },
  { key: 'state', label: 'State', aliases: ['st', 'province'] },
  { key: 'zip', label: 'ZIP', aliases: ['zipcode', 'postal', 'postalcode'] },
  { key: 'notes', label: 'Notes', aliases: ['comments', 'memo'] },
]

/** Guided CSV import: pick a file, check the auto-matched columns, import. */
export function ImportClients({ onClose }: { onClose: () => void }) {
  const company = useCompany()
  const { run, toast } = useToast()
  const [rows, setRows] = useState<string[][]>([])
  const [map, setMap] = useState<Record<string, number>>({})

  async function pick(file: File) {
    const parsed = parseCSV(await readFileText(file))
    if (parsed.length < 2) return toast('That file has no data rows.', 'error')
    setRows(parsed)
    setMap(guessMapping(parsed[0], FIELDS))
  }

  const headers = rows[0] ?? []
  const data = rows.slice(1)
  const cell = (r: string[], key: string) => (map[key] >= 0 ? (r[map[key]] ?? '').trim() : '')
  const valid = data.filter((r) => cell(r, 'name'))

  async function doImport() {
    const created = valid.map((r) => {
      const c = blankClient(company.id)
      for (const f of FIELDS) {
        const v = cell(r, f.key)
        if (v) (c as unknown as Record<string, string>)[f.key] = v
      }
      return c
    })
    const ok = await run(() => db.clients.bulkAdd(created), `Imported ${created.length} clients`)
    if (ok !== undefined) onClose()
  }

  return (
    <Modal title="Import clients from a spreadsheet" onClose={onClose} wide>
      {rows.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Export your Excel or Google Sheet as <b>CSV</b>, then choose it below. The first row should be column names.
          </p>
          <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && void pick(e.target.files[0])} />
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            We matched your columns automatically. Fix anything that looks off, then import. Rows without a name are skipped.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {FIELDS.map((f) => (
              <Select key={f.key} label={f.label + (f.required ? ' *' : '')} value={map[f.key]} onChange={(e) => setMap({ ...map, [f.key]: Number(e.target.value) })}>
                <option value={-1}>— skip —</option>
                {headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
              </Select>
            ))}
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>{FIELDS.filter((f) => map[f.key] >= 0).map((f) => <th key={f.key} className="px-2 py-1.5">{f.label}</th>)}</tr>
              </thead>
              <tbody>
                {valid.slice(0, 5).map((r, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    {FIELDS.filter((f) => map[f.key] >= 0).map((f) => <td key={f.key} className="px-2 py-1.5">{cell(r, f.key)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">{valid.length} of {data.length} rows will be imported</span>
            <div className="flex gap-2">
              <Button onClick={onClose}>Cancel</Button>
              <Button variant="primary" disabled={valid.length === 0} onClick={() => void doImport()}>Import {valid.length} clients</Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

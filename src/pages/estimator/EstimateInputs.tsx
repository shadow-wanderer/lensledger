import { Card, Select, TextInput } from '../../ui'
import { ShootList, type ShootRow } from './ShootList'
import type { Client, Job } from '../../types'

export interface EstForm {
  shoots: ShootRow[]
  zip: string
  travel: string
  retouch: string
  second: boolean
  rush: boolean
  license: boolean
  clientId: string
  jobId: string
}

export function EstimateInputs({
  form,
  onChange,
  clients,
  jobs,
}: {
  form: EstForm
  onChange: (f: EstForm) => void
  clients: Client[]
  jobs: Job[]
}) {
  const set = <K extends keyof EstForm>(k: K, v: EstForm[K]) => onChange({ ...form, [k]: v })
  const toggles: [string, 'second' | 'rush' | 'license'][] = [
    ['Second photographer', 'second'],
    ['Rush delivery (+25%)', 'rush'],
    ['Commercial usage license (+30%)', 'license'],
  ]

  return (
    <Card className="space-y-3 p-4 lg:col-span-2">
      <ShootList rows={form.shoots} onChange={(shoots) => set('shoots', shoots)} />
      <div className="grid grid-cols-2 gap-3">
        <TextInput label="Shoot ZIP code" inputMode="numeric" maxLength={10} value={form.zip} onChange={(e) => set('zip', e.target.value)} />
        <TextInput label="Miles one-way" type="number" min="0" value={form.travel} onChange={(e) => set('travel', e.target.value)} hint="Free within 25 mi" />
        <TextInput label="Extra retouched images" type="number" min="0" value={form.retouch} onChange={(e) => set('retouch', e.target.value)} />
      </div>
      <fieldset className="space-y-1 text-sm">
        {toggles.map(([label, key]) => (
          <label key={key} className="flex items-center gap-2">
            <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} /> {label}
          </label>
        ))}
      </fieldset>
      <Select label="Client (optional)" value={form.clientId} onChange={(e) => onChange({ ...form, clientId: e.target.value, jobId: '' })}>
        <option value="">— none —</option>
        {clients
          .filter((c) => c.status !== 'archived')
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
      </Select>
      <Select label="Job (optional)" value={form.jobId} onChange={(e) => set('jobId', e.target.value)}>
        <option value="">— none —</option>
        {jobs
          .filter((j) => !form.clientId || !j.clientId || j.clientId === form.clientId)
          .map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
      </Select>
    </Card>
  )
}

import { useState } from 'react'
import { updateCompany } from '../db/company'
import { useCompany } from '../state'
import { useToast } from '../toast'
import { centsToInput, toCents } from '../lib/money'
import { fileToDataUrl } from '../lib/image'
import { Button, Card, PageHeader, TextArea, TextInput } from '../ui'
import { TemplatesEditor } from './Templates'
import { BackupPanel } from './BackupPanel'
import { AppearanceCard } from '../theme/AppearanceCard'
import type { Company } from '../types'

export function SettingsPage() {
  const company = useCompany()
  const { run } = useToast()
  const [c, setC] = useState<Company>(company)
  const [mileage, setMileage] = useState(centsToInput(company.mileageRateCents))
  const set = <K extends keyof Company>(k: K, v: Company[K]) => setC((p) => ({ ...p, [k]: v }))
  const num = (v: string) => (v === '' ? 0 : Number(v))

  const save = () =>
    run(
      () =>
        updateCompany(company.id, {
          ...c,
          name: c.name.trim() || company.name,
          mileageRateCents: toCents(mileage),
          // Counters and accent are saved elsewhere; this form's copy could be stale and must not overwrite them.
          counters: company.counters,
          accent: company.accent,
        }),
      'Settings saved',
    )

  return (
    <>
      <PageHeader title="Settings" subtitle={company.name} actions={<Button variant="primary" onClick={() => void save()}>Save changes</Button>} />
      <div className="space-y-5">
        <Card className="space-y-3 p-5">
          <h2 className="font-semibold text-slate-900">Business profile</h2>
          <div className="flex items-center gap-4">
            {c.logo ? (
              <img src={c.logo} alt="Logo" className="h-16 w-16 rounded-lg border border-slate-200 object-contain" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">No logo</div>
            )}
            <div className="space-y-1">
              <input
                type="file"
                accept="image/*"
                aria-label="Upload logo"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void run(async () => set('logo', await fileToDataUrl(f, 400)))
                }}
              />
              {c.logo && <button className="block text-xs text-rose-600" onClick={() => set('logo', undefined)}>Remove logo</button>}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextInput label="Business name" value={c.name} onChange={(e) => set('name', e.target.value)} />
            <TextInput label="Email" type="email" value={c.email} onChange={(e) => set('email', e.target.value)} />
            <TextInput label="Phone" value={c.phone} onChange={(e) => set('phone', e.target.value)} />
            <TextInput label="Website" value={c.website} onChange={(e) => set('website', e.target.value)} />
            <TextInput label="Street address" value={c.address} onChange={(e) => set('address', e.target.value)} />
            <TextInput label="City" value={c.city} onChange={(e) => set('city', e.target.value)} />
            <TextInput label="State" value={c.state} onChange={(e) => set('state', e.target.value)} />
            <TextInput label="ZIP" inputMode="numeric" value={c.zip} onChange={(e) => set('zip', e.target.value)} />
            <TextInput label="Tax / EIN / sales-tax ID" value={c.taxId} onChange={(e) => set('taxId', e.target.value)} />
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="font-semibold text-slate-900">Money defaults</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <TextInput label="Sales tax rate (%)" type="number" step="0.01" min="0" max="25" value={c.taxRate} onChange={(e) => set('taxRate', num(e.target.value))} hint="Florida state rate is 6% plus county surtax (often 0.5–2%). Confirm with your accountant." />
            <TextInput label="Payment terms (days)" type="number" min="0" value={c.paymentTermsDays} onChange={(e) => set('paymentTermsDays', num(e.target.value))} />
            <TextInput label="Default retainer (%)" type="number" min="0" max="100" value={c.defaultDepositPercent} onChange={(e) => set('defaultDepositPercent', num(e.target.value))} />
            <TextInput label="Mileage rate ($/mile)" inputMode="decimal" value={mileage} onChange={(e) => setMileage(e.target.value)} hint="Update yearly to the current IRS business rate." />
            <TextInput label="Price adjustment (%)" type="number" step="1" min="-50" max="200" value={c.pricingAdjustPct} onChange={(e) => set('pricingAdjustPct', num(e.target.value))} hint="Nudges every estimate up or down vs. the built-in local average." />
          </div>
          <TextArea label="Invoice footer" value={c.invoiceFooter} onChange={(e) => set('invoiceFooter', e.target.value)} />
        </Card>

        <AppearanceCard />
        <TemplatesEditor />
        <BackupPanel />
      </div>
    </>
  )
}

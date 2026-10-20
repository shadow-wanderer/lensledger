import { useMemo, useState } from 'react'
import { db } from '../db/db'
import { blankDoc, saveDoc } from '../db/accounting'
import { DEFAULT_TERMS } from '../db/defaults'
import { useCompany } from '../state'
import { useClients, useDocs, useJobs } from '../hooks'
import { useToast } from '../toast'
import { estimate } from '../lib/estimator'
import { wonSamples } from '../lib/history'
import { buildQuoteLines, buildQuoteMeta, partPrices, sumCents, type Tier } from '../lib/pricing'
import { toCents } from '../lib/money'
import { Button, PageHeader } from '../ui'
import { go } from '../router'
import { EstimateInputs, type EstForm } from './estimator/EstimateInputs'
import { EstimateResult } from './estimator/EstimateResult'
import { newShootRow } from './estimator/ShootList'

export function QuoteBuilder({ query }: { query: URLSearchParams }) {
  const company = useCompany()
  const clients = useClients(company.id)
  const jobs = useJobs(company.id)
  const docs = useDocs(company.id)
  const { run, toast } = useToast()
  const job = jobs.find((j) => j.id === query.get('job'))
  const [form, setForm] = useState<EstForm>({
    shoots: [newShootRow(job?.type ?? 'portrait')],
    zip: job?.zip || company.zip,
    travel: '',
    retouch: '',
    second: false,
    rush: false,
    license: false,
    clientId: query.get('client') ?? job?.clientId ?? '',
    jobId: job?.id ?? '',
  })
  const [tier, setTier] = useState<Tier>('mid')
  const [custom, setCustom] = useState('')

  const history = useMemo(() => wonSamples(docs), [docs])
  const est = useMemo(
    () =>
      estimate({
        shoots: form.shoots.map((s) => ({ type: s.type, hours: Number(s.hours) || 0 })),
        zip: form.zip,
        secondShooter: form.second,
        rush: form.rush,
        commercialLicense: form.license,
        retouchImages: Number(form.retouch) || 0,
        travelMilesOneWay: Number(form.travel) || 0,
        mileageRateCents: company.mileageRateCents,
        adjustPct: company.pricingAdjustPct,
        history,
      }),
    [form, company.mileageRateCents, company.pricingAdjustPct, history],
  )
  const prices = useMemo(() => partPrices(est, tier, toCents(custom)), [est, tier, custom])

  async function create() {
    const doc = blankDoc(company, 'quote', {
      clientId: form.clientId || undefined,
      jobId: form.jobId || undefined,
      lines: buildQuoteLines(est, prices),
      terms: DEFAULT_TERMS,
      meta: buildQuoteMeta(est, prices, form.zip) ?? undefined,
    })
    const saved = await run(() => saveDoc(doc))
    if (!saved) return
    if (form.jobId) {
      const j = await db.jobs.get(form.jobId)
      if (j && j.status === 'inquiry') await db.jobs.update(j.id, { status: 'quoted' })
    }
    toast(`Quote ${saved.number} created. Review and send it.`)
    go(`/docs/${saved.id}`)
  }

  return (
    <>
      <PageHeader
        title="Quote estimator"
        subtitle="A fair price for your area, based on Florida market ranges and your own past wins. Add more than one type of shoot for a combined quote."
      />
      <div className="grid gap-4 lg:grid-cols-5">
        <EstimateInputs form={form} onChange={setForm} clients={clients} jobs={jobs} />
        <div className="space-y-4 lg:col-span-3">
          <EstimateResult est={est} tier={tier} onTier={setTier} custom={custom} onCustom={setCustom} prices={prices} />
          <div className="flex justify-end">
            <Button variant="primary" disabled={sumCents(prices) <= 0} onClick={() => void create()}>
              Create quote from this estimate
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}

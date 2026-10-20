import type { Estimate } from '../../lib/estimator'
import { sumCents, roundPrice, type Tier } from '../../lib/pricing'
import { fmtMoney, centsToInput } from '../../lib/money'
import { Badge, Card, TextInput } from '../../ui'

const TIERS: [Exclude<Tier, 'custom'>, string, string][] = [
  ['low', 'Budget-friendly', 'Competitive, fills the calendar'],
  ['mid', 'Typical', 'Fair local average'],
  ['high', 'Premium', 'Experienced / in demand'],
]

export function EstimateResult({
  est,
  tier,
  onTier,
  custom,
  onCustom,
  prices,
}: {
  est: Estimate
  tier: Tier
  onTier: (t: Tier) => void
  custom: string
  onCustom: (v: string) => void
  /** The coverage price in cents for each type of shoot, in the same order as est.parts. */
  prices: number[]
}) {
  const core = sumCents(prices)
  const total = core + est.addonsCents
  const multi = est.parts.length > 1
  const tierTotal = (t: Exclude<Tier, 'custom'>) => sumCents(est.parts.map((p) => roundPrice(p.core[t])))

  return (
    <>
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Badge tone={est.inFlorida ? 'indigo' : 'amber'}>{est.region.name}</Badge>
          {est.historyCount > 0 && <Badge tone="green">Learning from {est.historyCount} of your quotes</Badge>}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {TIERS.map(([t, label, hint]) => (
            <button
              key={t}
              onClick={() => onTier(t)}
              className={`flex-1 rounded-xl border p-3 text-left ${tier === t ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
            >
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-xl font-semibold text-slate-900">{fmtMoney(tierTotal(t))}</p>
              <p className="text-xs text-slate-500">{hint}</p>
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-end gap-2">
          <button
            onClick={() => {
              onTier('custom')
              if (!custom) onCustom(centsToInput(tierTotal('mid')))
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs ${tier === 'custom' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-300'}`}
          >
            Set my own price
          </button>
          {tier === 'custom' && (
            <div className="w-40">
              <TextInput
                label={multi ? 'Total coverage price ($)' : 'Coverage price ($)'}
                inputMode="decimal"
                value={custom}
                onChange={(e) => onCustom(e.target.value)}
                hint={multi ? 'Split across the types by size' : undefined}
              />
            </div>
          )}
        </div>

        {multi && (
          <ul aria-label="Price by type of shoot" className="mt-4 space-y-1 border-t pt-3 text-sm">
            {est.parts.map((p, i) => (
              <li key={i} className="flex justify-between">
                <span>
                  {p.label} <span className="text-slate-500">· {p.billedHours} hr</span>
                </span>
                <span className="tabular-nums">{fmtMoney(prices[i] ?? 0)}</span>
              </li>
            ))}
          </ul>
        )}
        {est.addons.length > 0 && (
          <ul className={`space-y-1 text-sm ${multi ? 'mt-1' : 'mt-4 border-t pt-3'}`}>
            {est.addons.map((a, i) => (
              <li key={i} className="flex justify-between">
                <span>{a.description}</span>
                <span className="tabular-nums">{fmtMoney(a.qty * a.unitCents)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex items-baseline justify-between border-t pt-3">
          <span className="text-sm text-slate-600">Estimated total (before tax)</span>
          <span className="text-3xl font-bold text-slate-900">{fmtMoney(total)}</span>
        </div>
        <p className="mt-1 text-right text-xs text-slate-500">
          {est.billedHours} billed hour{est.billedHours === 1 ? '' : 's'}
          {est.billedHours > 0 && ` · ${fmtMoney(Math.round(core / est.billedHours))}/hr for coverage`}
        </p>
      </Card>
      {est.notes.length > 0 && (
        <Card className="space-y-1 bg-amber-50 p-3 text-xs text-amber-900">
          {est.notes.map((n) => (
            <p key={n}>• {n}</p>
          ))}
        </Card>
      )}
      <Card className="p-3 text-xs text-slate-500">
        These figures are ballpark starting points for Florida, built from typical published photographer rate ranges. They are not
        live market data. Check them against your own costs and local competitors. Each quote you win makes future estimates more
        personal to you.
      </Card>
    </>
  )
}

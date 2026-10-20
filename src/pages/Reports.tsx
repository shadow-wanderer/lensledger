import { useMemo, useState } from 'react'
import { useCompany } from '../state'
import { useDocs, useExpenses, useJobs, usePayments } from '../hooks'
import { jobProfits, monthlyPnL, receivablesAging, taxSummary } from '../lib/reports'
import { ledgerRows } from '../lib/ledger'
import { fmtMoney } from '../lib/money'
import { MONTH_NAMES, todayISO } from '../lib/dates'
import { toCSV } from '../lib/csv'
import { downloadText } from '../lib/image'
import { Button, Card, PageHeader, Select, Stat } from '../ui'
import { JobProfitTable } from './report/JobProfitTable'

export function ReportsPage() {
  const company = useCompany()
  const payments = usePayments(company.id)
  const expenses = useExpenses(company.id)
  const docs = useDocs(company.id)
  const jobs = useJobs(company.id)
  const thisYear = String(new Date().getFullYear())
  const [year, setYear] = useState(thisYear)

  const years = useMemo(
    () => [...new Set([thisYear, ...payments.map((p) => p.date.slice(0, 4)), ...expenses.map((e) => e.date.slice(0, 4))])].sort().reverse(),
    [payments, expenses, thisYear],
  )
  const rows = useMemo(() => monthlyPnL(payments, expenses, year), [payments, expenses, year])
  const income = rows.reduce((s, r) => s + r.income, 0)
  const spent = rows.reduce((s, r) => s + r.expenses, 0)
  const tax = useMemo(() => taxSummary(docs, year), [docs, year])
  const aging = useMemo(() => receivablesAging(docs, todayISO()), [docs])
  const perJob = useMemo(
    () => jobProfits(jobs, payments.filter((p) => p.date.startsWith(year)), expenses.filter((e) => e.date.startsWith(year))).slice(0, 15),
    [jobs, payments, expenses, year],
  )
  const max = Math.max(1, ...rows.map((r) => Math.max(r.income, r.expenses)))
  const agingRows: [string, number, boolean][] = [
    ['Not yet due', aging.current, false],
    ['1–30 days late', aging.d1_30, true],
    ['31–60 days late', aging.d31_60, true],
    ['60+ days late', aging.d60plus, true],
  ]

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Cash basis: income counts when you are paid."
        actions={
          <>
            <div className="w-28">
              <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
                {years.map((y) => <option key={y}>{y}</option>)}
              </Select>
            </div>
            <Button
              className="mt-5"
              onClick={() => downloadText(`${company.name.replace(/\W+/g, '-').toLowerCase()}-${year}-ledger.csv`, toCSV(ledgerRows(payments, expenses, year)), 'text/csv')}
            >
              Export ledger CSV
            </Button>
          </>
        }
      />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Income" value={fmtMoney(income)} />
        <Stat label="Expenses" value={fmtMoney(spent)} />
        <Stat label="Profit" value={fmtMoney(income - spent)} tone={income - spent < 0 ? 'red' : 'green'} />
      </div>

      <Card className="mb-4 p-4">
        <h2 className="mb-3 font-semibold text-slate-900">Month by month</h2>
        <div className="space-y-1.5">
          {rows.map((r, i) => (
            <div key={r.month} className="grid grid-cols-[3rem_1fr_6rem] items-center gap-2 text-xs sm:grid-cols-[3rem_1fr_6rem_6rem]">
              <span className="text-slate-500">{MONTH_NAMES[i].slice(0, 3)}</span>
              <div className="space-y-0.5">
                <div className="h-2 rounded bg-emerald-500" style={{ width: `${(r.income / max) * 100}%` }} title={`Income ${fmtMoney(r.income)}`} />
                <div className="h-2 rounded bg-rose-400" style={{ width: `${(r.expenses / max) * 100}%` }} title={`Expenses ${fmtMoney(r.expenses)}`} />
              </div>
              <span className="hidden text-right text-slate-500 sm:block">{fmtMoney(r.income)}</span>
              <span className={`text-right font-medium ${r.profit < 0 ? 'text-rose-600' : 'text-slate-800'}`}>{fmtMoney(r.profit)}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          <span className="text-emerald-600">■</span> income <span className="ml-2 text-rose-500">■</span> expenses
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-2 font-semibold text-slate-900">Who owes you</h2>
          <dl className="space-y-1 text-sm">
            {agingRows.map(([label, v, late]) => (
              <div key={label} className="flex justify-between">
                <dt className="text-slate-500">{label}</dt>
                <dd className={late && v > 0 ? 'font-medium text-rose-600' : ''}>{fmtMoney(v)}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card className="p-4">
          <h2 className="mb-2 font-semibold text-slate-900">Sales tax billed in {year}</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Taxable sales</dt><dd>{fmtMoney(tax.taxableSales)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Non-taxable sales</dt><dd>{fmtMoney(tax.nonTaxable)}</dd></div>
            <div className="flex justify-between border-t pt-1 font-semibold"><dt>Tax billed</dt><dd>{fmtMoney(tax.taxBilled)}</dd></div>
          </dl>
          <p className="mt-2 text-xs text-slate-500">Based on invoices issued, not cash received. Use as a worksheet, not a filing.</p>
        </Card>
      </div>
      <JobProfitTable rows={perJob} />
    </>
  )
}

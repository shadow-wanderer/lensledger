import { useMemo, useState } from 'react'
import { db } from '../db/db'
import { useApp, useCompany } from '../state'
import { useExpenses, useJobs } from '../hooks'
import { useToast } from '../toast'
import { fmtMoney } from '../lib/money'
import { fmtDate } from '../lib/dates'
import { Button, Card, Empty, PageHeader, SearchBox, Select, confirmAction, matches } from '../ui'
import { ExpenseForm, blankExpense } from './ExpenseForm'
import type { Expense } from '../types'

export function ExpensesPage() {
  const company = useCompany()
  const { me } = useApp()
  const expenses = useExpenses(company.id)
  const jobs = useJobs(company.id)
  const { run } = useToast()
  const [q, setQ] = useState('')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [editing, setEditing] = useState<Expense | null>(null)

  const years = useMemo(
    () => [...new Set([...expenses.map((e) => e.date.slice(0, 4)), String(new Date().getFullYear())])].sort().reverse(),
    [expenses],
  )
  const rows = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(year))
        .filter((e) => matches(q, e.vendor, e.category, e.note))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [expenses, year, q],
  )
  const total = rows.reduce((s, e) => s + e.amountCents, 0)
  const byCat = new Map<string, number>()
  rows.forEach((e) => byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amountCents))
  const add = () => setEditing(blankExpense(company.id, me?.id))

  return (
    <>
      <PageHeader title="Expenses" subtitle={`${fmtMoney(total)} in ${year}`} actions={<Button variant="primary" onClick={add}>＋ Add expense</Button>} />
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search vendor, category, note…" />
        <div className="w-28">
          <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
            {years.map((y) => <option key={y}>{y}</option>)}
          </Select>
        </div>
      </div>
      {byCat.size > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {[...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([c, v]) => (
            <span key={c} className="rounded-full bg-white px-3 py-1 text-xs ring-1 ring-slate-200">
              {c}: <b>{fmtMoney(v)}</b>
            </span>
          ))}
        </div>
      )}
      {rows.length === 0 ? (
        <Empty
          title="No expenses"
          hint="Log gear purchases, mileage, software and more. Tag a job to see profit per job."
          action={<Button variant="primary" onClick={add}>＋ Add expense</Button>}
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {rows.map((e) => (
            <button key={e.id} onClick={() => setEditing(e)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{e.vendor || e.category}</p>
                <p className="truncate text-xs text-slate-500">
                  {[fmtDate(e.date), e.category, jobs.find((j) => j.id === e.jobId)?.title, e.miles && `${e.miles} mi`].filter(Boolean).join(' · ')}
                </p>
              </div>
              <span className="font-semibold tabular-nums">{fmtMoney(e.amountCents)}</span>
            </button>
          ))}
        </Card>
      )}
      {editing && (
        <ExpenseForm
          expense={editing}
          isNew={!expenses.some((e) => e.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={async (e) => {
            const ok = await run(async () => { await db.expenses.put(e); return true }, 'Saved')
            if (ok) setEditing(null)
          }}
          onDelete={async () => {
            if (!confirmAction('Delete this expense?')) return
            await run(() => db.expenses.delete(editing.id), 'Deleted')
            setEditing(null)
          }}
        />
      )}
    </>
  )
}

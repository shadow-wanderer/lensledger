import { useMemo } from 'react'
import { useApp, useCompany } from '../state'
import { byId, useClients, useDocs, useItems, useJobs, usePayments } from '../hooks'
import { typeLabel } from '../db/jobs'
import { balanceDue, isOverdue } from '../lib/docs'
import { fmtMoney } from '../lib/money'
import { addDays, fmtDate, fmtTime, monthKey, todayISO } from '../lib/dates'
import { can, seesOnlyOwnJobs } from '../lib/perms'
import { Badge, Button, Card, Empty, PageHeader, Stat } from '../ui'
import { Link, go } from '../router'
import { JOB_TONE } from './jobUi'
import { SideCards } from './dash/SideCards'
import { GearWindow } from './dash/GearWindow'
import { JOB_STATUSES } from '../types'

export function Dashboard() {
  const company = useCompany()
  const { me, members } = useApp()
  const jobs = useJobs(company.id)
  const clients = useClients(company.id)
  const items = useItems(company.id)
  const docs = useDocs(company.id)
  const payments = usePayments(company.id)
  const today = todayISO()
  const finance = can(me?.role, 'finance')
  const clientMap = useMemo(() => byId(clients), [clients])

  const mine = seesOnlyOwnJobs(me?.role) ? jobs.filter((j) => me && j.memberIds.includes(me.id)) : jobs
  const upcoming = mine
    .filter((j) => j.date >= today && j.status !== 'cancelled' && j.status !== 'completed')
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
  const next7 = upcoming.filter((j) => j.date <= addDays(today, 7)).length
  const toDeliver = mine.filter((j) => j.status === 'shot' || j.status === 'editing')
  const live = items.filter((i) => i.status !== 'retired')
  const out = live.filter((i) => i.status === 'out')
  const soon = addDays(today, 14)
  const service = live.filter((i) => (i.nextServiceDate && i.nextServiceDate <= soon) || i.status === 'maintenance')
  const owed = docs.reduce((s, d) => s + balanceDue(d), 0)
  const overdue = docs.filter((d) => isOverdue(d, today))
  const overdueSum = overdue.reduce((s, d) => s + balanceDue(d), 0)
  const monthIncome = payments.filter((p) => monthKey(p.date) === monthKey(today)).reduce((s, p) => s + p.amountCents, 0)
  const openQuotes = docs.filter((d) => d.type === 'quote' && (d.status === 'draft' || d.status === 'sent'))
  const who = (ids: string[]) => ids.map((id) => members.find((m) => m.id === id)?.name.split(' ')[0]).filter(Boolean).join(', ')

  return (
    <>
      <PageHeader
        title={`Hi ${me?.name.split(' ')[0] ?? ''} 👋`}
        subtitle={company.name}
        actions={
          <>
            {can(me?.role, 'editJobs') && <Button onClick={() => go('/jobs')}>＋ Job</Button>}
            {finance && <Button variant="primary" onClick={() => go('/estimate')}>✨ Price a job</Button>}
          </>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Shoots this week" value={next7} sub={`${upcoming.length} upcoming`} />
        <Stat label="Gear out" value={out.length} sub={`${live.length} items total`} />
        {finance ? (
          <>
            <Stat label="Owed to you" value={fmtMoney(owed)} sub={overdueSum > 0 ? `${fmtMoney(overdueSum)} overdue` : 'Nothing overdue'} tone={overdueSum > 0 ? 'red' : undefined} />
            <Stat label="Collected this month" value={fmtMoney(monthIncome)} />
          </>
        ) : (
          <>
            <Stat label="To deliver" value={toDeliver.length} sub="shot or editing" />
            <Stat label="Service due soon" value={service.length} />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Coming up</h2>
            <Link to="/jobs" className="text-xs text-indigo-700 hover:underline">All jobs</Link>
          </div>
          {upcoming.length === 0 ? (
            <Empty title="Nothing scheduled" hint="Add a job and it will show up here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.slice(0, 6).map((j) => (
                <li key={j.id}>
                  <Link to={`/jobs/${j.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:bg-slate-50">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{j.title}</p>
                      <p className="truncate text-xs text-slate-500">
                        {[j.date === today ? 'Today' : fmtDate(j.date), fmtTime(j.startTime), clientMap.get(j.clientId ?? '')?.name, who(j.memberIds)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge>{typeLabel(j.type)}</Badge>
                      <Badge tone={JOB_TONE[j.status]}>{JOB_STATUSES.find((s) => s.value === j.status)?.label}</Badge>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <GearWindow items={items} today={today} />
        </div>
        <SideCards finance={finance} overdue={overdue} openQuotes={openQuotes} out={out} service={service} toDeliver={toDeliver} />
      </div>
    </>
  )
}

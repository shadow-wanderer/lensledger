import { useMemo, useState } from 'react'
import { db } from '../db/db'
import { blankJob, typeLabel } from '../db/jobs'
import { useApp, useCompany } from '../state'
import { byId, useClients, useItems, useJobs } from '../hooks'
import { useToast } from '../toast'
import { seesOnlyOwnJobs } from '../lib/perms'
import { buildICS } from '../lib/ics'
import { downloadText } from '../lib/image'
import { fmtDate, fmtTime, todayISO } from '../lib/dates'
import { Badge, Button, Card, Empty, PageHeader, SearchBox, matches } from '../ui'
import { Link } from '../router'
import { Calendar } from './Calendar'
import { JobForm } from './JobForm'
import { JOB_TONE, pill } from './jobUi'
import { JOB_STATUSES, type Job } from '../types'

export function JobsPage() {
  const company = useCompany()
  const { me, members } = useApp()
  const allJobs = useJobs(company.id)
  const clients = useClients(company.id)
  const items = useItems(company.id)
  const { run } = useToast()
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [q, setQ] = useState('')
  const [show, setShow] = useState<'upcoming' | 'past' | 'all'>('upcoming')
  const [editing, setEditing] = useState<Job | null>(null)
  const clientMap = useMemo(() => byId(clients), [clients])
  const today = todayISO()
  const canEdit = !seesOnlyOwnJobs(me?.role)

  const visible = useMemo(
    () => (canEdit ? allJobs : allJobs.filter((j) => me && j.memberIds.includes(me.id))),
    [allJobs, me, canEdit],
  )
  const rows = useMemo(
    () =>
      visible
        .filter((j) => (show === 'all' ? true : show === 'upcoming' ? !j.date || j.date >= today : j.date && j.date < today))
        .filter((j) => matches(q, j.title, j.location, clientMap.get(j.clientId ?? '')?.name, typeLabel(j.type)))
        .sort((a, b) => (show === 'past' ? b.date.localeCompare(a.date) : (a.date || '9999').localeCompare(b.date || '9999'))),
    [visible, show, q, today, clientMap],
  )

  async function save(j: Job) {
    const ok = await run(async () => { await db.jobs.put(j); return true }, 'Job saved')
    if (ok) setEditing(null)
  }

  function exportCalendar() {
    const events = visible
      .filter((j) => j.date && j.status !== 'cancelled')
      .map((j) => {
        const client = clientMap.get(j.clientId ?? '')
        return {
          uid: j.id, title: j.title, date: j.date, startTime: j.startTime, endTime: j.endTime, location: j.location,
          description: `${typeLabel(j.type)}${client ? ` for ${client.name}` : ''}`,
        }
      })
    downloadText(`${company.name.replace(/\W+/g, '-').toLowerCase()}-jobs.ics`, buildICS(events, `${company.name} jobs`), 'text/calendar')
  }

  const add = () => setEditing(blankJob(company.id))
  const who = (j: Job) => j.memberIds.map((id) => members.find((m) => m.id === id)?.name.split(' ')[0]).filter(Boolean).join(', ')

  return (
    <>
      <PageHeader
        title="Jobs"
        subtitle={canEdit ? `${allJobs.length} total` : 'Jobs you are assigned to'}
        actions={
          <>
            <Button onClick={exportCalendar}>Export to calendar (.ics)</Button>
            {canEdit && <Button variant="primary" onClick={add}>＋ New job</Button>}
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Search jobs, clients, places…" />
        <div className="flex gap-1">
          {(['list', 'calendar'] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={pill(view === v)}>{v}</button>
          ))}
        </div>
        {view === 'list' && (
          <div className="flex gap-1">
            {(['upcoming', 'past', 'all'] as const).map((v) => (
              <button key={v} onClick={() => setShow(v)} className={pill(show === v, true)}>{v}</button>
            ))}
          </div>
        )}
      </div>

      {view === 'calendar' ? (
        <Calendar jobs={visible} onPickDay={(iso) => canEdit && setEditing(blankJob(company.id, { date: iso }))} />
      ) : rows.length === 0 ? (
        <Empty
          title="No jobs here"
          hint="Create a job to track the shoot, assign staff and gear, and link quotes and invoices."
          action={canEdit ? <Button variant="primary" onClick={add}>＋ New job</Button> : undefined}
        />
      ) : (
        <Card className="divide-y divide-slate-100">
          {rows.map((j) => (
            <Link key={j.id} to={`/jobs/${j.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-slate-50">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{j.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {[j.date ? fmtDate(j.date) : 'No date', fmtTime(j.startTime), clientMap.get(j.clientId ?? '')?.name, j.location].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{who(j)}</span>
                <Badge>{typeLabel(j.type)}</Badge>
                <Badge tone={JOB_TONE[j.status]}>{JOB_STATUSES.find((s) => s.value === j.status)?.label}</Badge>
              </div>
            </Link>
          ))}
        </Card>
      )}

      {editing && (
        <JobForm
          job={editing}
          isNew={!allJobs.some((j) => j.id === editing.id)}
          clients={clients}
          members={members}
          items={items}
          allJobs={allJobs}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}

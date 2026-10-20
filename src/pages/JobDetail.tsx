import { useState } from 'react'
import { db } from '../db/db'
import { typeLabel } from '../db/jobs'
import { useApp, useCompany } from '../state'
import { byId, useClients, useDocs, useExpenses, useItems, useJobOne, useJobs } from '../hooks'
import { useToast } from '../toast'
import { fmtDate, fmtTime } from '../lib/dates'
import { can, seesOnlyOwnJobs } from '../lib/perms'
import { Badge, Button, Card, Empty, PageHeader, Select, confirmAction } from '../ui'
import { go } from '../router'
import { JobForm } from './JobForm'
import { ShotListCard } from './job/ShotListCard'
import { GearCard } from './job/GearCard'
import { MoneyCard } from './job/MoneyCard'
import { JOB_STATUSES, type JobStatus } from '../types'

export function JobDetail({ id }: { id: string }) {
  const company = useCompany()
  const { me, members } = useApp()
  const job = useJobOne(id)
  const allJobs = useJobs(company.id)
  const clients = useClients(company.id)
  const items = useItems(company.id)
  const docs = useDocs(company.id)
  const expenses = useExpenses(company.id)
  const { run } = useToast()
  const [editing, setEditing] = useState(false)

  if (job === undefined) return <p className="text-slate-500">Loading…</p>
  if (job === null || job.companyId !== company.id) {
    return <Empty title="Job not found" action={<Button onClick={() => go('/jobs')}>Back to jobs</Button>} />
  }

  const finance = can(me?.role, 'finance')
  const manage = !seesOnlyOwnJobs(me?.role)
  const client = byId(clients).get(job.clientId ?? '')
  const time = fmtTime(job.startTime) && `${fmtTime(job.startTime)}–${fmtTime(job.endTime)}`
  const teamNames = job.memberIds.map((m) => members.find((x) => x.id === m)?.name).filter(Boolean).join(', ')

  return (
    <>
      <PageHeader
        title={job.title}
        subtitle={[fmtDate(job.date), time, job.location].filter(Boolean).join(' · ')}
        actions={
          <>
            <Button onClick={() => go('/jobs')}>← Jobs</Button>
            {manage && <Button onClick={() => setEditing(true)}>Edit</Button>}
            {finance && (
              <Button variant="primary" onClick={() => go(`/docs/new?type=quote&job=${job.id}${job.clientId ? `&client=${job.clientId}` : ''}`)}>
                New quote
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge>{typeLabel(job.type)}</Badge>
              {client && (
                <span className="text-sm text-slate-700">
                  Client: <b>{client.name}</b>
                  {client.phone && ` · ${client.phone}`}
                </span>
              )}
              <div className="ml-auto w-40">
                <Select
                  label="Status"
                  value={job.status}
                  disabled={!manage}
                  onChange={(e) => void run(() => db.jobs.update(job.id, { status: e.target.value as JobStatus }))}
                >
                  {JOB_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </Select>
              </div>
            </div>
            {job.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{job.notes}</p>}
            <p className="mt-2 text-xs text-slate-500">Team: {teamNames || 'nobody assigned'}</p>
          </Card>
          <ShotListCard job={job} canEdit={manage} />
          <GearCard job={job} items={items} allJobs={allJobs} canEdit={manage} />
        </div>
        <div className="space-y-4">
          {finance && <MoneyCard docs={docs.filter((d) => d.jobId === job.id)} expenses={expenses.filter((e) => e.jobId === job.id)} />}
          {manage && (
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                if (!confirmAction(`Delete "${job.title}"? Documents linked to it are kept.`)) return
                await db.jobs.delete(job.id)
                go('/jobs')
              }}
            >
              Delete job
            </Button>
          )}
        </div>
      </div>
      {editing && (
        <JobForm
          job={job}
          isNew={false}
          clients={clients}
          members={members}
          items={items}
          allJobs={allJobs}
          onSave={async (j) => {
            await run(() => db.jobs.put(j), 'Job saved')
            setEditing(false)
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}

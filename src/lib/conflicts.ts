import { timesOverlap } from './dates'
import type { Job } from '../types'

type JobWindow = Pick<Job, 'id' | 'date' | 'startTime' | 'endTime' | 'gearIds' | 'memberIds' | 'status' | 'title'>

export interface Conflict {
  /** Item id or member id that is double-booked. */
  refId: string
  otherJobId: string
  otherJobTitle: string
}

function clashes(job: JobWindow, others: JobWindow[], pick: 'gearIds' | 'memberIds'): Conflict[] {
  const out: Conflict[] = []
  for (const o of others) {
    if (o.id === job.id || o.date !== job.date) continue
    if (o.status === 'cancelled' || o.status === 'completed') continue
    if (!timesOverlap(job.startTime, job.endTime, o.startTime, o.endTime)) continue
    for (const ref of job[pick]) {
      if (o[pick].includes(ref)) out.push({ refId: ref, otherJobId: o.id, otherJobTitle: o.title })
    }
  }
  return out
}

/** Gear assigned to this job that is also assigned to an overlapping job. */
export function findGearConflicts(job: JobWindow, others: JobWindow[]): Conflict[] {
  return clashes(job, others, 'gearIds')
}

/** Team members assigned to this job who are also on an overlapping job. */
export function findStaffConflicts(job: JobWindow, others: JobWindow[]): Conflict[] {
  return clashes(job, others, 'memberIds')
}

import type { Tone } from '../ui'
import type { JobStatus } from '../types'

export const JOB_TONE: Record<JobStatus, Tone> = {
  inquiry: 'gray',
  quoted: 'amber',
  booked: 'blue',
  shot: 'indigo',
  editing: 'indigo',
  delivered: 'green',
  completed: 'green',
  cancelled: 'red',
}

/** Class names for the small filter pills used across list pages. */
export const pill = (on: boolean, dark = false) =>
  `rounded-full px-3 py-1 text-xs font-medium capitalize ${
    on ? (dark ? 'bg-slate-800 text-white' : 'bg-indigo-600 text-white') : 'bg-white text-slate-600 ring-1 ring-slate-200'
  }`

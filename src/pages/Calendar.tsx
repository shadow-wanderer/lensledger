import { useState } from 'react'
import { MONTH_NAMES, monthMatrix, todayISO } from '../lib/dates'
import { go } from '../router'
import { Button, Card } from '../ui'
import type { Job } from '../types'

export function Calendar({ jobs, onPickDay }: { jobs: Job[]; onPickDay?: (iso: string) => void }) {
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const weeks = monthMatrix(ym.y, ym.m)
  const today = todayISO()
  const shift = (d: number) => {
    const next = new Date(ym.y, ym.m + d, 1)
    setYm({ y: next.getFullYear(), m: next.getMonth() })
  }
  const byDate = new Map<string, Job[]>()
  for (const j of jobs) {
    if (!j.date || j.status === 'cancelled') continue
    byDate.set(j.date, [...(byDate.get(j.date) ?? []), j])
  }

  return (
    <Card className="p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">{MONTH_NAMES[ym.m]} {ym.y}</h2>
        <div className="flex gap-1">
          <Button size="sm" aria-label="Previous month" onClick={() => shift(-1)}>‹</Button>
          <Button size="sm" onClick={() => setYm({ y: now.getFullYear(), m: now.getMonth() })}>Today</Button>
          <Button size="sm" aria-label="Next month" onClick={() => shift(1)}>›</Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg bg-slate-200 text-xs">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="bg-slate-50 py-1 text-center font-medium text-slate-500">{d}</div>
        ))}
        {weeks.flat().map((iso) => {
          const inMonth = Number(iso.slice(5, 7)) - 1 === ym.m
          const list = byDate.get(iso) ?? []
          return (
            <div
              key={iso}
              onClick={() => onPickDay?.(iso)}
              className={`min-h-[4.5rem] cursor-pointer p-1 ${inMonth ? 'bg-white' : 'bg-slate-50 text-slate-400'} hover:bg-indigo-50`}
            >
              <div className={`mb-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${iso === today ? 'bg-indigo-600 font-semibold text-white' : ''}`}>
                {Number(iso.slice(8))}
              </div>
              {list.slice(0, 2).map((j) => (
                <button
                  key={j.id}
                  onClick={(e) => { e.stopPropagation(); go(`/jobs/${j.id}`) }}
                  className="mb-0.5 block w-full truncate rounded bg-indigo-100 px-1 text-left text-[11px] text-indigo-800 hover:bg-indigo-200"
                  title={j.title}
                >
                  {j.startTime && <span className="mr-1 opacity-70">{j.startTime}</span>}
                  {j.title}
                </button>
              ))}
              {list.length > 2 && <span className="text-[10px] text-slate-500">+{list.length - 2} more</span>}
            </div>
          )
        })}
      </div>
    </Card>
  )
}

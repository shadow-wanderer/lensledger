import { fmtMoney, percentOf } from './money'
import { docTotals } from './docs'
import { fmtDate, fmtTime, todayISO } from './dates'
import { mergeFields } from './merge'
import { SHOOT_TYPES } from '../data/florida'
import type { Client, Company, Doc, Job } from '../types'

const join = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(', ')

/** Values for {{placeholders}} in a contract template. */
export function mergeValues(company: Company, client: Client | undefined, job: Job | undefined, doc: Pick<Doc, 'lines' | 'taxRate' | 'discountCents' | 'depositPercent'>): Record<string, string> {
  const total = docTotals(doc).total
  const deposit = percentOf(total, doc.depositPercent)
  const time = job?.startTime ? `${fmtTime(job.startTime)}${job.endTime ? ` – ${fmtTime(job.endTime)}` : ''}` : ''
  return {
    'company.name': company.name,
    'company.address': join(company.address, company.city, `${company.state} ${company.zip}`.trim()),
    'company.email': company.email,
    'company.phone': company.phone,
    'client.name': client?.name ?? '',
    'client.email': client?.email ?? '',
    'client.phone': client?.phone ?? '',
    'client.address': client ? join(client.address, client.city, `${client.state} ${client.zip}`.trim()) : '',
    'job.title': job?.title ?? '',
    'job.type': job ? SHOOT_TYPES[job.type].label : '',
    'job.date': job?.date ? fmtDate(job.date) : '',
    'job.time': time,
    'job.location': job?.location ?? '',
    total: fmtMoney(total),
    deposit: fmtMoney(deposit),
    balance: fmtMoney(total - deposit),
    today: fmtDate(todayISO()),
  }
}

export function renderContract(template: string, values: Record<string, string>) {
  return mergeFields(template, values)
}

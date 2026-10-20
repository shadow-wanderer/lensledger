import { describe, expect, it } from 'vitest'
import { computeTotals, fmtMoney, toCents } from './money'
import { guessMapping, parseCSV, toCSV } from './csv'
import { buildICS } from './ics'
import { mergeFields } from './merge'
import { addDays, monthMatrix, timesOverlap, todayISO } from './dates'
import { can, seesOnlyOwnJobs } from './perms'
import type { LineItem } from '../types'

const line = (qty: number, unitCents: number, taxable = true): LineItem => ({
  id: Math.random().toString(),
  description: 'x',
  qty,
  unitCents,
  taxable,
})

describe('money', () => {
  it('parses user input to cents without float drift', () => {
    expect(toCents('1,234.56')).toBe(123456)
    expect(toCents('$20')).toBe(2000)
    expect(toCents('19.99')).toBe(1999)
    expect(toCents('0.1')).toBe(10)
    expect(toCents('1.005')).toBe(101)
    expect(toCents('-5.50')).toBe(-550)
    expect(toCents('')).toBe(0)
    expect(toCents('abc')).toBe(0)
    expect(toCents(19.99)).toBe(1999)
  })

  it('formats cents as USD', () => {
    expect(fmtMoney(123456)).toBe('$1,234.56')
    expect(fmtMoney(0)).toBe('$0.00')
  })

  it('computes totals with tax on taxable lines only', () => {
    const t = computeTotals([line(1, 100000), line(2, 5000, false)], 7)
    expect(t.subtotal).toBe(110000)
    expect(t.tax).toBe(7000)
    expect(t.total).toBe(117000)
  })

  it('spreads a discount proportionally before tax', () => {
    const t = computeTotals([line(1, 100000), line(1, 100000, false)], 10, 50000)
    expect(t.taxableBase).toBe(75000)
    expect(t.tax).toBe(7500)
    expect(t.total).toBe(200000 - 50000 + 7500)
  })

  it('never lets a discount exceed the subtotal', () => {
    const t = computeTotals([line(1, 10000)], 7, 999999)
    expect(t.total).toBe(0)
    expect(t.tax).toBe(0)
  })

  it('handles empty documents', () => {
    expect(computeTotals([], 7).total).toBe(0)
  })
})

describe('csv', () => {
  it('round-trips quotes, commas and newlines', () => {
    const rows = [
      ['name', 'note'],
      ['Smith, Jo', 'said "hi"\nthere'],
    ]
    expect(parseCSV(toCSV(rows))).toEqual(rows)
  })

  it('handles BOM, CRLF and blank lines', () => {
    expect(parseCSV('\uFEFFa,b\r\n1,2\r\n\r\n')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ])
  })

  it('auto-maps headers using aliases', () => {
    const map = guessMapping(
      ['Full Name', 'E-mail', 'Cell'],
      [
        { key: 'name', label: 'Name', aliases: ['fullname'] },
        { key: 'email', label: 'Email', aliases: [] },
        { key: 'phone', label: 'Phone', aliases: ['cell', 'mobile'] },
      ],
    )
    expect(map).toEqual({ name: 0, email: 1, phone: 2 })
  })
})

describe('ics', () => {
  it('builds timed and all-day events and escapes text', () => {
    const ics = buildICS([
      { uid: '1', title: 'Smith, Wedding', date: '2026-05-02', startTime: '14:00', endTime: '22:30', location: 'Tampa; FL' },
      { uid: '2', title: 'Allday', date: '2026-12-31' },
    ])
    expect(ics).toContain('SUMMARY:Smith\\, Wedding')
    expect(ics).toContain('DTSTART:20260502T140000')
    expect(ics).toContain('DTEND:20260502T223000')
    expect(ics).toContain('LOCATION:Tampa\\; FL')
    expect(ics).toContain('DTSTART;VALUE=DATE:20261231')
    expect(ics).toContain('DTEND;VALUE=DATE:20270101')
    expect(ics.endsWith('\r\n')).toBe(true)
  })
})

describe('merge', () => {
  it('fills fields and reports unknown ones', () => {
    const r = mergeFields('Hi {{client.name}} from {{company.name}} {{nope}}', {
      'client.name': 'Ana',
      'company.name': 'Lens Co',
    })
    expect(r.text).toBe('Hi Ana from Lens Co {{nope}}')
    expect(r.missing).toEqual(['nope'])
  })

  it('blanks known-but-empty fields', () => {
    expect(mergeFields('{{job.location}}', { 'job.location': '' }).text).toBe('________')
  })
})

describe('dates', () => {
  it('adds days across month boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('formats local date', () => {
    expect(todayISO(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
  it('builds a 6x7 month grid starting on Sunday', () => {
    const m = monthMatrix(2026, 1)
    expect(m).toHaveLength(6)
    expect(m[0][0]).toBe('2026-02-01')
    expect(m.every((r) => r.length === 7)).toBe(true)
  })
  it('detects overlapping time windows, assuming a clash if times are missing', () => {
    expect(timesOverlap('09:00', '12:00', '11:00', '14:00')).toBe(true)
    expect(timesOverlap('09:00', '12:00', '12:00', '14:00')).toBe(false)
    expect(timesOverlap('', '', '12:00', '14:00')).toBe(true)
  })
})

describe('permissions', () => {
  it('limits finance and team access by role', () => {
    expect(can('owner', 'team')).toBe(true)
    expect(can('manager', 'team')).toBe(false)
    expect(can('bookkeeper', 'finance')).toBe(true)
    expect(can('photographer', 'finance')).toBe(false)
    expect(can(undefined, 'clients')).toBe(false)
    expect(seesOnlyOwnJobs('assistant')).toBe(true)
    expect(seesOnlyOwnJobs('manager')).toBe(false)
  })
})

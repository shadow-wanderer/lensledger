export interface IcsEvent {
  uid: string
  title: string
  /** YYYY-MM-DD */
  date: string
  /** HH:MM, optional. Without times the event is all-day. */
  startTime?: string
  endTime?: string
  location?: string
  description?: string
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Fold long lines at 75 characters as required by RFC 5545. */
function fold(line: string): string {
  if (line.length <= 75) return line
  const parts = [line.slice(0, 75)]
  for (let i = 75; i < line.length; i += 74) parts.push(' ' + line.slice(i, i + 74))
  return parts.join('\r\n')
}

const compactDate = (d: string) => d.replace(/-/g, '')
const compactTime = (t: string) => t.replace(':', '') + '00'

function nextDay(d: string): string {
  const [y, m, day] = d.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, day + 1))
  return dt.toISOString().slice(0, 10)
}

export function buildICS(events: IcsEvent[], calendarName = 'LensLedger'): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LensLedger//Jobs//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${esc(calendarName)}`,
  ]
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.uid}@lensledger`, `DTSTAMP:${stamp}`)
    if (e.startTime && e.endTime) {
      lines.push(`DTSTART:${compactDate(e.date)}T${compactTime(e.startTime)}`)
      lines.push(`DTEND:${compactDate(e.date)}T${compactTime(e.endTime)}`)
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate(e.date)}`)
      lines.push(`DTEND;VALUE=DATE:${compactDate(nextDay(e.date))}`)
    }
    lines.push(`SUMMARY:${esc(e.title)}`)
    if (e.location) lines.push(`LOCATION:${esc(e.location)}`)
    if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

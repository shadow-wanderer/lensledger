/** Parse CSV text (RFC 4180 style: quotes, escaped quotes, CRLF, BOM). */
export function parseCSV(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (inQuotes) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else inQuotes = false
      } else field += c
    } else if (c === '"') inQuotes = true
    else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else field += c
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''))
}

function escapeCell(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCSV(rows: unknown[][]): string {
  return rows.map((r) => r.map(escapeCell).join(',')).join('\r\n')
}

export interface FieldSpec {
  key: string
  label: string
  /** Lowercase header names that should auto-map to this field. */
  aliases: string[]
  required?: boolean
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Guess which CSV column feeds which field. Returns field key -> column index (or -1). */
export function guessMapping(headers: string[], fields: FieldSpec[]): Record<string, number> {
  const used = new Set<number>()
  const result: Record<string, number> = {}
  for (const f of fields) {
    const candidates = [f.key, f.label, ...f.aliases].map(norm)
    let idx = headers.findIndex((h, i) => !used.has(i) && candidates.includes(norm(h)))
    if (idx === -1) {
      idx = headers.findIndex(
        (h, i) => !used.has(i) && norm(h) !== '' && candidates.some((c) => c.length > 3 && norm(h).includes(c)),
      )
    }
    result[f.key] = idx
    if (idx >= 0) used.add(idx)
  }
  return result
}

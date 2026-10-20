import type { Doc } from '../types'
import type { HistorySample } from './estimator.types'

/**
 * Past quotes the client said yes to become training data for the estimator.
 * A quote counts as "won" once it was accepted or converted into a contract/invoice.
 * Declined, void and still-open quotes are ignored so they can't drag prices around.
 *
 * Each type of shoot on a quote is learned from separately, so a "party plus drone"
 * quote teaches the party rate and the drone rate, not one blended number. We read what
 * was really charged on each coverage line (after any manual edits), and fall back to the
 * price originally suggested if that line was deleted.
 */
export function wonSamples(docs: Doc[]): HistorySample[] {
  const out: HistorySample[] = []
  for (const d of docs) {
    if (d.type !== 'quote' || d.status !== 'accepted' || !d.meta) continue
    const m = d.meta
    // Quotes made before multi-type support have no parts: they are one type, priced on the first line.
    const parts = m.parts ?? [{ shootType: m.shootType, hours: m.hours, coreCents: m.coreCents }]
    const legacy = !m.parts
    for (const p of parts) {
      const line = legacy ? d.lines[0] : d.lines.find((l) => l.shoot === p.shootType)
      const charged = line ? Math.round(line.qty * line.unitCents) : 0
      const core = charged > 0 ? charged : p.coreCents
      if (p.hours > 0 && core > 0) out.push({ shootType: p.shootType, hours: p.hours, coreCents: core })
    }
  }
  return out
}

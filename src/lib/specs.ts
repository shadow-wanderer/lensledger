// The .ts extension lets plain Node run this file directly (scripts/buildCatalog.mjs) as well as Vite.
import { cleanWikiValue, parseInfobox } from './wikitext.ts'

export interface Spec {
  label: string
  value: string
}

/** Which infobox fields to show, per infobox type, in display order. The first field that has a value wins. */
const SPEC_FIELDS: Record<string, [string, string[]][]> = {
  camera: [
    ['Type', ['type']],
    ['Sensor', ['sensor_size', 'sensor']],
    ['Resolution', ['res', 'resolution', 'maxres']],
    ['Lens mount', ['lens_mount']],
    ['ISO range', ['speedrange']],
    ['Weight', ['weight']],
    ['Dimensions', ['dimensions']],
    ['Battery', ['battery']],
  ],
  'photographic lens': [
    ['Mount', ['mount']],
    ['Focal length', ['flength']],
    ['Aperture', ['aperture', 'maxaperture']],
    ['Min. focus', ['minfocus', 'min-focus']],
    ['Filter', ['filter', 'filter-diameter']],
    ['Weight', ['weight']],
    ['Length', ['length']],
    ['Diameter', ['diameter']],
  ],
}

/**
 * Cleaned, human-readable specs for cameras and lenses. Any other kind of page (a drone
 * is filed as an "aircraft", a tripod maker as a "company") gives no specs, so we never
 * show specs that belong to something else.
 */
export function extractSpecs(wikitext: string): { kind: string; specs: Spec[] } {
  const box = parseInfobox(wikitext)
  if (!box) return { kind: '', specs: [] }
  const wanted = Object.entries(SPEC_FIELDS).find(([k]) => box.kind.startsWith(k))?.[1]
  if (!wanted) return { kind: box.kind, specs: [] }
  const specs: Spec[] = []
  for (const [label, keys] of wanted) {
    for (const k of keys) {
      // Battery fields append battery-life figures after a line break; the model list is the spec.
      const raw = label === 'Battery' ? (box.fields[k] ?? '').split(/<br\s*\/?>|\n/i)[0] : (box.fields[k] ?? '')
      const value = cleanWikiValue(raw)
      if (value) {
        specs.push({ label, value })
        break
      }
    }
  }
  return { kind: box.kind, specs }
}

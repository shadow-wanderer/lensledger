/**
 * Small, dependency-free helpers for reading Wikipedia infoboxes.
 * Used by scripts/buildCatalog.mjs (Node runs the compiled copy) and covered by tests.
 */

/** Splits on `|` that are not inside {{ }} or [[ ]]. */
export function splitTopLevel(s: string): string[] {
  const out: string[] = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < s.length; i++) {
    const two = s.slice(i, i + 2)
    if (two === '{{' || two === '[[') {
      depth++
      cur += two
      i++
    } else if (two === '}}' || two === ']]') {
      depth--
      cur += two
      i++
    } else if (s[i] === '|' && depth === 0) {
      out.push(cur)
      cur = ''
    } else cur += s[i]
  }
  out.push(cur)
  return out
}

/** Finds the first {{Infobox ...}} in wikitext and returns its kind and raw fields. */
export function parseInfobox(wikitext: string): { kind: string; fields: Record<string, string> } | null {
  const start = wikitext.search(/\{\{\s*infobox/i)
  if (start < 0) return null
  let depth = 0
  let end = -1
  for (let i = start; i < wikitext.length - 1; i++) {
    const two = wikitext.slice(i, i + 2)
    if (two === '{{') {
      depth++
      i++
    } else if (two === '}}') {
      depth--
      i++
      if (depth === 0) {
        end = i + 1
        break
      }
    }
  }
  if (end < 0) return null
  const parts = splitTopLevel(wikitext.slice(start + 2, end - 2))
  const kind = (parts.shift() ?? '').replace(/^\s*infobox\s*/i, '').trim().toLowerCase()
  const fields: Record<string, string> = {}
  for (const p of parts) {
    const eq = p.indexOf('=')
    if (eq < 0) continue
    fields[p.slice(0, eq).trim().toLowerCase()] = p.slice(eq + 1).trim()
  }
  return { kind, fields }
}

const isNum = (t: string) => /^[\d.,]+$/.test(t)

function template(inner: string): string {
  const parts = splitTopLevel(inner).map((p) => p.trim())
  const name = parts[0].toLowerCase()
  const named = (k: string) => parts.slice(1).find((p) => p.toLowerCase().startsWith(`${k}=`))?.split('=')[1]?.trim()
  const pos = parts.slice(1).filter((p) => !/^[\w-]+\s*=/.test(p))
  switch (name) {
    case 'val':
      return [pos[0], named('u') ?? named('ul')].filter(Boolean).join(' ')
    case 'convert':
    case 'cvt': {
      // {{convert|134|*|101|*|70|mm|in}} -> "134 × 101 × 70 mm"; {{convert|615|g|oz}} -> "615 g"
      const nums: string[] = []
      let unit = ''
      for (const t of pos) {
        // Wikipedia often packs a whole size into one value: "138 x 97.5 x 88"
        if (/^[\d.,]+(\s*[x*×]\s*[\d.,]+)+$/i.test(t)) nums.push(t.replace(/\s*[x*×]\s*/gi, ' × '))
        else if (isNum(t)) nums.push(t)
        else if (/^(\*|x|×)$/i.test(t)) nums.push('×')
        else if (/^(-|–|to)$/i.test(t)) nums.push('–')
        else if (/^[a-z]/i.test(t)) {
          unit = t
          break
        }
      }
      const joined = nums.join(' ')
      return unit ? `${joined} ${unit}` : joined
    }
    case 'resx':
      return pos.join(' × ')
    case 'nowrap':
    case 'nobr':
    case 'small':
    case 'abbr':
    case 'ill':
      return pos[0] ?? ''
    case 'lang':
      return pos[pos.length - 1] ?? ''
    case 'unbulleted list':
    case 'ubl':
    case 'plainlist':
    case 'indented plainlist':
    case 'flatlist':
    case 'hlist':
    case 'bulleted list':
      return pos.map((p) => p.replace(/^\*\s*/gm, '')).join(', ')
    case 'start date':
    case 'start date and age':
      return pos.filter(isNum).join('-')
    default:
      return '' // citations, footnotes and layout helpers add nothing to a spec value
  }
}

/** Turns a raw wikitext value into plain text, or '' if it is empty or too messy to trust. */
export function cleanWikiValue(raw: string): string {
  let s = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, '')
  for (let guard = 0; guard < 20 && /\{\{[^{}]*\}\}/.test(s); guard++) {
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, inner: string) => template(inner))
  }
  s = s
    .replace(/\[\[(?:File|Image|Category):[^\]]*\]\]/gi, '')
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2')
    .replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/<br\s*\/?>/gi, ', ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&times;/g, '×')
    .replace(/&amp;/g, '&')
    .replace(/'{2,}/g, '')
    .replace(/^\s*[*#]\s*/gm, '')
    .replace(/\s*\n+\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/[,;\s]+$/g, '')
    .replace(/;(?=,|$)/g, '')
    .replace(/^[,\s]+/, '')
    .trim()
  if (!s || s.length > 140 || /[{}[\]|]|=/.test(s)) return ''
  return s
}

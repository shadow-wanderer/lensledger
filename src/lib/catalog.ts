import raw from '../data/gearCatalog.json'
import { norm } from './gearMatch'
import type { Item } from '../types'

/** One known model from the gear catalog (built by scripts/buildCatalog.mjs). */
export interface CatalogEntry {
  id: string
  name: string
  brand: string
  model: string
  category: string
  status: 'matched' | 'partial' | 'unmatched'
  specs: { label: string; value: string }[]
  image?: { localFile: string; license: string; author: string; sourceUrl: string }
}

export const CATALOG = (raw as unknown as { items: CatalogEntry[] }).items

/**
 * Finds catalog models for what the user has typed. Every typed word has to appear somewhere
 * in the name or category, so "r5" and "canon r5" both find the Canon EOS R5. Names that start
 * with what was typed come first, then names with a word that starts with it, then the rest.
 */
export function searchCatalog(query: string, entries: CatalogEntry[] = CATALOG, limit = 8): CatalogEntry[] {
  const q = norm(query)
  if (!q) return []
  const words = q.split(' ')
  const rank = (e: CatalogEntry) => {
    const name = norm(e.name)
    if (name.startsWith(q)) return 0
    if (name.split(' ').some((w) => w.startsWith(words[0]))) return 1
    return 2
  }
  return entries
    .filter((e) => {
      const hay = norm(`${e.name} ${e.brand} ${e.model} ${e.category}`)
      return words.every((w) => hay.includes(w))
    })
    .sort((a, b) => rank(a) - rank(b) || Number(!!b.image) - Number(!!a.image) || a.name.localeCompare(b.name))
    .slice(0, limit)
}

/** The item fields a catalog model fills in. The photo itself is added separately because it has to be downloaded. */
export function entryToItemPatch(e: CatalogEntry): Partial<Item> {
  return {
    name: e.name,
    brand: e.brand,
    model: e.model,
    category: e.category,
    specs: e.specs.length ? e.specs.map((s) => ({ ...s })) : undefined,
    photoCredit: e.image ? `Photo: ${e.image.author}, ${e.image.license} (Wikimedia Commons)` : undefined,
    photoSourceUrl: e.image?.sourceUrl,
  }
}

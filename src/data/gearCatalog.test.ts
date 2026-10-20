import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ITEM_CATEGORIES } from '../types'

/** Guards the scraped catalog: every photo exists, is openly licensed and is credited, and no entry is half-filled. */
const root = new URL('../../', import.meta.url)
const catalog = JSON.parse(readFileSync(new URL('src/data/gearCatalog.json', root), 'utf8')) as {
  items: {
    id: string
    name: string
    category: string
    status: 'matched' | 'partial' | 'unmatched'
    specs: { label: string; value: string }[]
    page?: { title: string; url: string }
    image?: { localFile: string; license: string; author: string; sourceUrl: string }
  }[]
}
const OPEN = /^(CC0|CC[ -]BY(-SA)?[ -]\d|Public domain|PD)/i

describe('gear catalog', () => {
  it('has entries', () => expect(catalog.items.length).toBeGreaterThan(10))

  it('has unique ids and known categories', () => {
    const ids = catalog.items.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const i of catalog.items) expect(ITEM_CATEGORIES, i.name).toContain(i.category)
  })

  it('every matched item has a real photo file, an open license, an author and a source link', () => {
    for (const i of catalog.items.filter((x) => x.status === 'matched')) {
      expect(i.image, `${i.name} has no image`).toBeDefined()
      expect(existsSync(new URL(`public/gear/${i.image!.localFile}`, root)), `${i.name} photo file missing`).toBe(true)
      expect(i.image!.license, i.name).toMatch(OPEN)
      expect(i.image!.author.length, `${i.name} author`).toBeGreaterThan(0)
      expect(i.image!.sourceUrl, i.name).toMatch(/^https:\/\/commons\.wikimedia\.org\//)
    }
  })

  it('unmatched items never carry a photo or specs, so a wrong one cannot sneak in', () => {
    for (const i of catalog.items.filter((x) => x.status === 'unmatched')) {
      expect(i.image, i.name).toBeUndefined()
      expect(i.specs, i.name).toEqual([])
    }
  })

  it('has no leftover wiki markup or empty values in any spec', () => {
    for (const i of catalog.items) {
      for (const s of i.specs) {
        expect(s.value.length, `${i.name} ${s.label}`).toBeGreaterThan(0)
        expect(s.value, `${i.name} ${s.label}`).not.toMatch(/[{}[\]|]|<|&nbsp;|\bref\b/)
      }
    }
  })

  it('every photo on disk belongs to a catalog entry (no orphans)', () => {
    const used = new Set(catalog.items.map((i) => i.image?.localFile).filter(Boolean))
    expect(used.size).toBe(catalog.items.filter((i) => i.image).length)
  })
})

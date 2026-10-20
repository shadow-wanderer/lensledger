import { describe, expect, it } from 'vitest'
import { CATALOG, entryToItemPatch, searchCatalog, type CatalogEntry } from './catalog'
import { ITEM_CATEGORIES } from '../types'

const e = (over: Partial<CatalogEntry>): CatalogEntry => ({
  id: 'x', name: 'Canon EOS R5', brand: 'Canon', model: 'EOS R5', category: 'Camera body', status: 'matched', specs: [], ...over,
})

describe('searchCatalog', () => {
  const list = [
    e({ id: 'a', name: 'Canon EOS R5', image: { localFile: 'a.jpg', license: 'CC0', author: 'A', sourceUrl: 'https://commons.wikimedia.org/x' } }),
    e({ id: 'b', name: 'Canon EOS R5 Mark II', model: 'EOS R5 Mark II' }),
    e({ id: 'c', name: 'Sony A7 IV', brand: 'Sony', model: 'A7 IV' }),
    e({ id: 'd', name: 'RF 24-70mm', brand: 'Canon', model: 'RF 24-70mm', category: 'Lens' }),
  ]

  it('returns nothing for an empty or blank search', () => {
    expect(searchCatalog('', list)).toEqual([])
    expect(searchCatalog('   ', list)).toEqual([])
  })
  it('finds by a partial word, in any case', () => {
    expect(searchCatalog('r5', list).map((x) => x.id)).toEqual(['a', 'b'])
    expect(searchCatalog('SONY', list).map((x) => x.id)).toEqual(['c'])
  })
  it('needs every typed word to match, in any order', () => {
    expect(searchCatalog('canon r5', list).map((x) => x.id)).toEqual(['a', 'b'])
    expect(searchCatalog('r5 canon', list).map((x) => x.id)).toEqual(['a', 'b'])
    expect(searchCatalog('canon sony', list)).toEqual([])
  })
  it('can search by category', () => {
    expect(searchCatalog('lens', list).map((x) => x.id)).toEqual(['d'])
  })
  it('puts names that start with the search first, then ones that have a photo', () => {
    expect(searchCatalog('canon', list).map((x) => x.id)).toEqual(['a', 'b', 'd'])
  })
  it('limits the number of results', () => {
    const many = Array.from({ length: 30 }, (_, i) => e({ id: `m${i}`, name: `Canon Model ${i}` }))
    expect(searchCatalog('canon', many, 5)).toHaveLength(5)
  })
  it('finds a real catalog model', () => {
    expect(searchCatalog('canon eos r5').map((x) => x.name)).toContain('Canon EOS R5')
  })
})

describe('entryToItemPatch', () => {
  it('fills the descriptive fields and the photo credit', () => {
    const patch = entryToItemPatch(
      e({ specs: [{ label: 'Weight', value: '650 g' }], image: { localFile: 'a.jpg', license: 'CC BY-SA 4.0', author: 'Harrison Jones', sourceUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg' } }),
    )
    expect(patch).toMatchObject({ name: 'Canon EOS R5', brand: 'Canon', model: 'EOS R5', category: 'Camera body' })
    expect(patch.specs).toEqual([{ label: 'Weight', value: '650 g' }])
    expect(patch.photoCredit).toBe('Photo: Harrison Jones, CC BY-SA 4.0 (Wikimedia Commons)')
    expect(patch.photoSourceUrl).toBe('https://commons.wikimedia.org/wiki/File:A.jpg')
  })
  it('gives no specs or credit when the catalog has none, and never touches status or tag', () => {
    const patch = entryToItemPatch(e({ status: 'unmatched', specs: [] }))
    expect(patch.specs).toBeUndefined()
    expect(patch.photoCredit).toBeUndefined()
    expect(patch).not.toHaveProperty('status')
    expect(patch).not.toHaveProperty('tag')
  })
  it('copies the specs so editing an item cannot change the catalog', () => {
    const entry = e({ specs: [{ label: 'Weight', value: '650 g' }] })
    const patch = entryToItemPatch(entry)
    patch.specs![0].value = 'changed'
    expect(entry.specs[0].value).toBe('650 g')
  })
})

describe('the real catalog', () => {
  it('only uses categories the inventory form offers', () => {
    for (const c of CATALOG) expect(ITEM_CATEGORIES, c.name).toContain(c.category)
  })
})

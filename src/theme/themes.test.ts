import { describe, expect, it } from 'vitest'
import { contrast, definedIds, lum, themeVars } from './cssModel'
import {
  ACCENTS,
  DARK_THEMES,
  DEFAULT_ACCENT,
  DEFAULT_DARK,
  DEFAULT_LIGHT,
  LIGHT_THEMES,
  normalizeAccent,
  normalizeDark,
  normalizeLight,
  resolveMode,
} from './themes'

const accentIds = ACCENTS.map((a) => a.id)
const lightIds = LIGHT_THEMES.map((t) => t.id)
const darkIds = DARK_THEMES.map((t) => t.id)
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]
const GREYS = SHADES.map((s) => `color-slate-${s}`)
const a = (id: string, shade: number) => themeVars('accent', id)[`a-${shade}`]

describe('theme lists match the stylesheets exactly', () => {
  it.each([
    ['accent', accentIds],
    ['light', lightIds],
    ['dark', darkIds],
  ] as const)('%s', (attr, ids) => {
    expect(definedIds(attr).sort()).toEqual([...ids].sort())
  })
})

describe('accent palettes', () => {
  it.each(accentIds)('%s has ten shades that get steadily darker', (id) => {
    const l = SHADES.map((s) => lum(a(id, s)))
    expect(l.every((x) => !Number.isNaN(x))).toBe(true)
    for (let i = 1; i < l.length; i++) expect(l[i]).toBeLessThan(l[i - 1])
  })

  it.each(accentIds)('%s: white text on a button (shade 600) is readable', (id) => {
    expect(contrast('#ffffff', a(id, 600))).toBeGreaterThanOrEqual(4.5)
  })
})

describe.each([
  ['light', lightIds],
  ['dark', darkIds],
] as const)('%s background themes', (kind, ids) => {
  it.each(ids)('%s defines every color the app needs', (id) => {
    const v = themeVars(kind, id)
    for (const key of ['page-bg', 'surface', ...GREYS]) expect(v[key], `${id} is missing ${key}`).toBeDefined()
  })

  it.each(ids)('%s: all text sizes are readable on the page and on cards', (id) => {
    const v = themeVars(kind, id)
    for (const bg of [v['page-bg'], v['surface']]) {
      // 400 = faint hints and placeholders, 500-700 = labels and secondary text
      for (const n of [400, 500, 600, 700]) {
        expect(contrast(v[`color-slate-${n}`], bg), `slate-${n} on ${bg}`).toBeGreaterThanOrEqual(4.5)
      }
      // 800/900 = body text and headings, held to the stricter AAA standard
      for (const n of [800, 900]) {
        expect(contrast(v[`color-slate-${n}`], bg), `slate-${n} on ${bg}`).toBeGreaterThanOrEqual(7)
      }
    }
  })

  it.each(ids)('%s: text stays readable on filled bars and table headers', (id) => {
    const v = themeVars(kind, id)
    for (const bg of [v['color-slate-50'], v['color-slate-100']]) {
      for (const n of [500, 600, 700]) {
        expect(contrast(v[`color-slate-${n}`], bg), `slate-${n} on ${bg}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })

  it.each(ids)('%s: text shades get steadily stronger', (id) => {
    const v = themeVars(kind, id)
    const bg = lum(v['surface'])
    const gaps = [400, 500, 600, 700, 800, 900].map((n) => Math.abs(lum(v[`color-slate-${n}`]) - bg))
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1])
  })
})

describe('helpers', () => {
  it('fall back to the defaults for missing or unknown ids', () => {
    for (const bad of [undefined, null, 'hotpink', '']) {
      expect(normalizeAccent(bad)).toBe(DEFAULT_ACCENT)
      expect(normalizeLight(bad)).toBe(DEFAULT_LIGHT)
      expect(normalizeDark(bad)).toBe(DEFAULT_DARK)
    }
    expect(normalizeAccent('rose')).toBe('rose')
    expect(normalizeLight('paper')).toBe('paper')
    expect(normalizeDark('wine')).toBe('wine')
  })
  it('does not mix up ids between the lists', () => {
    expect(normalizeLight('midnight')).toBe(DEFAULT_LIGHT)
    expect(normalizeDark('paper')).toBe(DEFAULT_DARK)
  })
  it('resolves the displayed mode', () => {
    expect(resolveMode('system', true)).toBe('dark')
    expect(resolveMode('system', false)).toBe('light')
    expect(resolveMode('light', true)).toBe('light')
    expect(resolveMode('dark', false)).toBe('dark')
  })
})

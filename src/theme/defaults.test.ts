import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contrast, themeVars } from './cssModel'
import { DEFAULT_ACCENT, DEFAULT_DARK, DEFAULT_LIGHT, DEFAULT_MODE, DARK_THEMES, normalizeAccent, normalizeDark, normalizeLight, normalizeMode } from './themes'

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const html = read('../../index.html')
const manifest = JSON.parse(read('../../public/manifest.webmanifest')) as { background_color: string; theme_color: string }
const icon = read('../../public/icon.svg')
const palettes = read('./palettes.css').replace(/\/\*[\s\S]*?\*\//g, '')
const darkA = read('./dark-a.css').replace(/\/\*[\s\S]*?\*\//g, '')

describe('the default theme is dark, charcoal and forest', () => {
  it('has those defaults in the app', () => {
    expect(DEFAULT_MODE).toBe('dark')
    expect(DEFAULT_DARK).toBe('charcoal')
    expect(DEFAULT_ACCENT).toBe('forest')
    expect(DEFAULT_LIGHT).toBe('clean')
  })

  it('lists the default dark background first in the picker', () => {
    expect(DARK_THEMES[0].id).toBe(DEFAULT_DARK)
  })

  it('the pre-paint script in index.html uses the same defaults, so there is no flash of another theme', () => {
    expect(html).toContain(`r.dataset.mode = '${DEFAULT_MODE}'`)
    expect(html).toContain(`r.dataset.dark = '${DEFAULT_DARK}'`)
    expect(html).toContain(`r.dataset.light = '${DEFAULT_LIGHT}'`)
    expect(html).toContain(`r.dataset.accent = '${DEFAULT_ACCENT}'`)
  })

  it('the pre-paint script goes dark when nothing is saved, and follows the device only for an explicit "system"', () => {
    expect(html).toContain("m === 'light' ? false : m === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true")
  })

  it('the CSS fallbacks (used before any theme is applied) are the default accent and dark background', () => {
    // palettes.css: the fallback sits on the same block as the default accent...
    expect(palettes).toMatch(new RegExp(`:where\\(:root\\),\\s*\\[data-accent="${DEFAULT_ACCENT}"\\]`))
    expect(palettes).not.toMatch(/:where\(:root\),\s*\[data-accent="(?!forest)/)
    // ...and must have zero priority. A plain :root ties with [data-accent] and the later block wins, which once
    // made Indigo, Ocean and Lagoon all show Forest green.
    expect(palettes).not.toMatch(/(^|[\s,}]):root\s*[,{]/m)
    // dark-a.css: the bare [data-mode="dark"] fallback sits on the default dark theme
    expect(darkA).toMatch(new RegExp(`\\[data-mode="dark"\\],\\s*\\[data-mode="dark"\\]\\[data-dark="${DEFAULT_DARK}"\\]`))
    expect(darkA).not.toMatch(/\[data-mode="dark"\],\s*\[data-mode="dark"\]\[data-dark="(?!charcoal)/)
  })

  it('the installed-app colors and the icon match the default theme', () => {
    const page = themeVars('dark', DEFAULT_DARK)['page-bg']
    expect(html).toContain(`<meta name="theme-color" content="${page}" />`)
    expect(manifest.background_color).toBe(page)
    expect(manifest.theme_color).toBe(page)
    expect(icon).toContain(`fill="${themeVars('accent', DEFAULT_ACCENT)['a-600']}"`)
  })

  it('is easy to read: Charcoal with Forest passes the same contrast bars as every other pairing', () => {
    const v = themeVars('dark', DEFAULT_DARK)
    const forest = themeVars('accent', DEFAULT_ACCENT)
    expect(contrast('#ffffff', forest['a-600'])).toBeGreaterThanOrEqual(4.5) // button text
    for (const bg of [v['page-bg'], v['surface']]) expect(contrast(forest['a-200'], bg)).toBeGreaterThanOrEqual(4.5) // links
    expect(contrast(v['color-slate-800'], v['page-bg'])).toBeGreaterThanOrEqual(7) // body text
  })
})

describe('reading saved choices', () => {
  it('a new install (nothing saved) is dark, and bad values fall back to the defaults', () => {
    for (const none of [undefined, null, '', 'nonsense']) {
      expect(normalizeMode(none)).toBe('dark')
      expect(normalizeAccent(none)).toBe('forest')
      expect(normalizeDark(none)).toBe('charcoal')
      expect(normalizeLight(none)).toBe('clean')
    }
  })

  it('keeps every choice a person made on purpose, including "match device" and light', () => {
    expect(normalizeMode('light')).toBe('light')
    expect(normalizeMode('dark')).toBe('dark')
    expect(normalizeMode('system')).toBe('system')
    expect(normalizeAccent('indigo')).toBe('indigo')
    expect(normalizeDark('midnight')).toBe('midnight')
  })
})

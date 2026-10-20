/** Accent colors: buttons, links, active menu item, logo. Stored per company. */
export const ACCENTS = [
  { id: 'indigo', label: 'Indigo' },
  { id: 'ocean', label: 'Ocean' },
  { id: 'azure', label: 'Azure' },
  { id: 'lagoon', label: 'Lagoon' },
  { id: 'forest', label: 'Forest' },
  { id: 'moss', label: 'Moss' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'crimson', label: 'Crimson' },
  { id: 'rose', label: 'Rose' },
  { id: 'berry', label: 'Berry' },
  { id: 'plum', label: 'Plum' },
  { id: 'cocoa', label: 'Cocoa' },
  { id: 'graphite', label: 'Graphite' },
] as const

/** Light backgrounds. Stored per device. Palettes live in light.css and light-tinted.css. */
export const LIGHT_THEMES = [
  { id: 'clean', label: 'Clean', blurb: 'Crisp white. The original.' },
  { id: 'paper', label: 'Paper', blurb: 'Warm cream, gentle on the eyes.' },
  { id: 'mist', label: 'Mist', blurb: 'Soft cool blue-grey.' },
  { id: 'sage', label: 'Sage', blurb: 'Calm green-grey.' },
  { id: 'blush', label: 'Blush', blurb: 'Soft warm pink.' },
  { id: 'contrast', label: 'High contrast', blurb: 'Pure white and black, strongest borders.' },
] as const

/** Dark backgrounds. Stored per device. Palettes live in dark-a.css and dark-b.css. */
export const DARK_THEMES = [
  { id: 'charcoal', label: 'Charcoal', blurb: 'Neutral dark grey. The default.' },
  { id: 'midnight', label: 'Midnight', blurb: 'Deep navy.' },
  { id: 'black', label: 'True black', blurb: 'Pure black, best for OLED screens.' },
  { id: 'steel', label: 'Steel', blurb: 'Cool blue-grey, softer than navy.' },
  { id: 'forest', label: 'Forest', blurb: 'Deep green.' },
  { id: 'ocean', label: 'Deep sea', blurb: 'Dark teal.' },
  { id: 'aubergine', label: 'Aubergine', blurb: 'Deep violet.' },
  { id: 'wine', label: 'Wine', blurb: 'Deep burgundy.' },
  { id: 'espresso', label: 'Espresso', blurb: 'Warm dark brown.' },
] as const

export type AccentId = (typeof ACCENTS)[number]['id']
export type LightId = (typeof LIGHT_THEMES)[number]['id']
export type DarkId = (typeof DARK_THEMES)[number]['id']

// A fresh install is dark, with the Charcoal background and the Forest accent.
// The same defaults live in index.html (pre-paint script) and as the CSS fallbacks in
// palettes.css, light.css and dark-a.css. defaults.test.ts fails if any of them drift apart.
export const DEFAULT_ACCENT: AccentId = 'forest'
export const DEFAULT_LIGHT: LightId = 'clean'
export const DEFAULT_DARK: DarkId = 'charcoal'

/** What the user picked: a fixed brightness, or follow the device. */
export type ModePref = 'light' | 'dark' | 'system'
/** What is actually shown. */
export type Mode = 'light' | 'dark'

export const DEFAULT_MODE: ModePref = 'dark'

/**
 * Reads a saved brightness choice. Nothing saved (a new install) gives the default, dark.
 * An explicit "system" is kept, so anyone who chose Match device still gets it.
 */
export function normalizeMode(raw?: string | null): ModePref {
  return raw === 'light' || raw === 'dark' || raw === 'system' ? raw : DEFAULT_MODE
}

const pick = <T extends { id: string }>(list: readonly T[], id: string | null | undefined, fallback: T['id']) =>
  (list.find((x) => x.id === id)?.id ?? fallback) as T['id']

/** Unknown or missing ids (old backups, hand-edited data) fall back to the default. */
export const normalizeAccent = (id?: string | null): AccentId => pick(ACCENTS, id, DEFAULT_ACCENT)
export const normalizeLight = (id?: string | null): LightId => pick(LIGHT_THEMES, id, DEFAULT_LIGHT)
export const normalizeDark = (id?: string | null): DarkId => pick(DARK_THEMES, id, DEFAULT_DARK)

export function resolveMode(pref: ModePref, systemDark: boolean): Mode {
  if (pref === 'system') return systemDark ? 'dark' : 'light'
  return pref
}

// index.html reads the same keys before the app loads. Keep them in step.
export const ACCENT_STORAGE_KEY = 'lensledger.accent'
export const MODE_STORAGE_KEY = 'lensledger.mode'
export const LIGHT_STORAGE_KEY = 'lensledger.light'
export const DARK_STORAGE_KEY = 'lensledger.dark'

export interface ThemeChoice {
  accent: AccentId
  mode: Mode
  light: LightId
  dark: DarkId
}

/** Applies the theme to the page and remembers the choices so the next load paints correctly. */
export function applyTheme({ accent, mode, light, dark }: ThemeChoice): void {
  const root = document.documentElement
  root.dataset.accent = accent
  root.dataset.mode = mode
  root.dataset.light = light
  root.dataset.dark = dark
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, accent)
  } catch {
    /* private browsing: the theme still applies for this session */
  }
  // Tint the phone / installed-app title bar: page color in dark, accent in light.
  const style = getComputedStyle(root)
  const color = (mode === 'dark' ? style.getPropertyValue('--page-bg') : style.getPropertyValue('--a-600')).trim()
  if (color) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
}

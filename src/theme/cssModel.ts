import { readFileSync } from 'node:fs'

/** Test helper: reads the theme stylesheets so tests check the real colors, never a copy. */
const FILES = ['palettes.css', 'accents-more.css', 'light.css', 'light-tinted.css', 'dark-a.css', 'dark-b.css']

export type Vars = Record<string, string>

function parseAll(): { selector: string; vars: Vars }[] {
  const out: { selector: string; vars: Vars }[] = []
  for (const f of FILES) {
    const css = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const vars: Vars = {}
      for (const v of m[2].matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[v[1]] = v[2]
      if (Object.keys(vars).length) out.push({ selector: m[1], vars })
    }
  }
  return out
}

const blocks = parseAll()

/** Variables defined for `[data-<attr>="<id>"]`, merged if the id appears in more than one block. */
export function themeVars(attr: 'accent' | 'light' | 'dark', id: string): Vars {
  const re = new RegExp(`data-${attr}="${id}"`)
  return Object.assign({}, ...blocks.filter((b) => re.test(b.selector)).map((b) => b.vars))
}

/** Every id that has a block for this attribute. */
export function definedIds(attr: 'accent' | 'light' | 'dark'): string[] {
  const re = new RegExp(`data-${attr}="(\\w+)"`, 'g')
  return [...new Set(blocks.flatMap((b) => [...b.selector.matchAll(re)].map((m) => m[1])))]
}

const channel = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two #rrggbb colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const lum = luminance

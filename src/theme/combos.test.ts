import { describe, expect, it } from 'vitest'
import { contrast, themeVars } from './cssModel'
import { ACCENTS, DARK_THEMES, LIGHT_THEMES } from './themes'

/**
 * Every accent has to work on every background, because the user can mix them freely.
 * That is 13 x 6 light and 13 x 9 dark combinations, all checked here.
 */
const accentIds = ACCENTS.map((a) => a.id)
const lightIds = LIGHT_THEMES.map((t) => t.id)
const darkIds = DARK_THEMES.map((t) => t.id)
const a = (id: string, shade: number) => themeVars('accent', id)[`a-${shade}`]

describe('light backgrounds with every accent', () => {
  const pairs = lightIds.flatMap((l) => accentIds.map((c) => [l, c] as const))

  it.each(pairs)('%s + %s: link text and the active menu item', (light, accent) => {
    const v = themeVars('light', light)
    for (const bg of [v['page-bg'], v['surface'], a(accent, 50), a(accent, 100)]) {
      expect(contrast(a(accent, 700), bg), `shade 700 on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(lightIds)('%s: error and success text', (light) => {
    const v = themeVars('light', light)
    // These two colors are defined once, in the base light block, and shared by every light theme.
    const shared = themeVars('light', 'clean')
    for (const bg of [v['page-bg'], v['surface']]) {
      expect(contrast('#be123c', bg), 'rose-700').toBeGreaterThanOrEqual(4.5)
      expect(contrast(shared['color-rose-600'], bg), 'rose-600 error text').toBeGreaterThanOrEqual(4.5)
      expect(contrast(shared['color-emerald-600'], bg), 'profit text').toBeGreaterThanOrEqual(4.5)
    }
  })

  it('white text on the danger button is readable', () => {
    expect(contrast('#ffffff', themeVars('light', 'clean')['color-rose-600'])).toBeGreaterThanOrEqual(4.5)
  })

  it('the high-contrast theme has borders you can see (3:1) and near-black text', () => {
    const v = themeVars('light', 'contrast')
    expect(contrast(v['color-slate-300'], v['surface'])).toBeGreaterThanOrEqual(3)
    expect(contrast(v['color-slate-900'], v['surface'])).toBeGreaterThanOrEqual(19)
  })
})

describe('dark backgrounds with every accent', () => {
  const pairs = darkIds.flatMap((d) => accentIds.map((c) => [d, c] as const))

  it.each(pairs)('%s + %s: links and the active menu item', (dark, accent) => {
    const v = themeVars('dark', dark)
    // dark mode shows links in shade 200; the active menu item sits on shade 800 (accent-100 flips to it)
    for (const bg of [v['page-bg'], v['surface'], a(accent, 800)]) {
      expect(contrast(a(accent, 200), bg), `shade 200 on ${bg}`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(pairs)('%s + %s: heading text on the active menu item', (dark, accent) => {
    const v = themeVars('dark', dark)
    expect(contrast(v['color-slate-900'], a(accent, 800))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(darkIds)('%s: error, warning and success text', (dark) => {
    const v = themeVars('dark', dark)
    for (const bg of [v['page-bg'], v['surface']]) {
      expect(contrast('#fb7185', bg), 'error').toBeGreaterThanOrEqual(4.5)
      expect(contrast('#34d399', bg), 'profit').toBeGreaterThanOrEqual(4.5)
      expect(contrast('#fbbf24', bg), 'warning').toBeGreaterThanOrEqual(4.5)
    }
  })
})

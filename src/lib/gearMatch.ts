/**
 * Decides whether a Wikipedia page title is really the piece of gear we asked for.
 * A wrong photo or wrong specs on a camera is worse than none, so this errs on saying "no".
 * Used by scripts/catalogLookup.mjs and covered by tests.
 */

/** Lower-cases, strips accents, and turns anything that is not a letter or digit into a space. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/(\d)\s+mm\b/g, '$1mm') // "24-70 mm" and "24-70mm" are the same thing
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9α-ω]+/g, ' ')
    .trim()

const tokens = (s: string) => norm(s).split(' ').filter(Boolean)

/**
 * Words that mean "a different generation or variant". If the page title has one that we did not ask
 * for, it is a different product: asking for "EOS R6" must not accept "EOS R6 Mark III".
 */
const VARIANT = /^(mark|ii|iii|iv|v|vi|vii|viii|ix|x|plus|pro|ultra|max|mini|lite|se)$/

/** True when `title` is the product described by the required words `must`, and not a sibling model. */
export function titleMatches(title: string, must: string[]): boolean {
  const have = tokens(title)
  const need = must.flatMap(tokens)
  if (need.length === 0) return false
  if (!need.every((w) => have.includes(w))) return false
  return !have.some((w) => !need.includes(w) && VARIANT.test(w))
}

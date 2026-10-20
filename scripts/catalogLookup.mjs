// Finds the Wikipedia page, an openly licensed photo and the specs for ONE piece of gear.
// Prefers saying "no match" over guessing: a wrong photo or wrong specs on a camera is worse than none.
import { politeFetch, wikiApi } from './wikiClient.mjs'
import { extractSpecs } from '../src/lib/specs.ts'
import { titleMatches } from '../src/lib/gearMatch.ts'

/** Licenses we will copy into the project. Anything else (fair use, all rights reserved) is skipped. */
const OK_LICENSE = /^(CC0|CC[ -]BY(-SA)?[ -]\d|Public domain|PD)/i
const OK_EXT = /\.(jpe?g|png|webp)$/i

const stripHtml = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim()

async function findImage(fileName) {
  if (!fileName || !OK_EXT.test(fileName)) return { reason: 'page has no usable photo' }
  const c = await wikiApi('commons.wikimedia.org', {
    action: 'query', prop: 'imageinfo', iiprop: 'url|extmetadata|size|mime', iiurlwidth: '640', titles: `File:${fileName}`,
  })
  const page = c.query.pages[0]
  const ii = page?.imageinfo?.[0]
  if (!ii || page.missing) return { reason: 'photo is not on Wikimedia Commons (likely a restricted fair-use image)' }
  const m = ii.extmetadata ?? {}
  const license = stripHtml(m.LicenseShortName?.value ?? '')
  if (!OK_LICENSE.test(license)) return { reason: `photo license not open enough (${license || 'unknown'})` }
  return {
    image: {
      file: fileName,
      thumbUrl: ii.thumburl ?? ii.url,
      license,
      licenseUrl: stripHtml(m.LicenseUrl?.value ?? ''),
      author: stripHtml(m.Artist?.value ?? '') || 'Unknown',
      sourceUrl: ii.descriptionurl,
    },
  }
}

/** Returns { status, reason?, page?, summary?, specs, image? }. status: matched | partial | unmatched. */
export async function lookup(item) {
  const s = await wikiApi('en.wikipedia.org', { action: 'query', list: 'search', srsearch: item.query, srlimit: '5' })
  const titles = s.query.search.map((h) => h.title)
  const title = titles.find((t) => titleMatches(t, item.must))
  if (!title) return { status: 'unmatched', reason: titles.length ? `no page title contains ${item.must.join(' + ')} (closest: ${titles[0]})` : 'no Wikipedia page found', specs: [] }

  const info = await wikiApi('en.wikipedia.org', {
    action: 'query', prop: 'pageimages|extracts|info', exintro: '1', explaintext: '1', exsentences: '2', piprop: 'name', inprop: 'url', titles: title, redirects: '1',
  })
  const page = info.query.pages[0]
  // Wikipedia silently redirects old names to newer pages ("EOS R6" now lands on "EOS R6 Mark III"),
  // so the page we actually landed on has to match too, not only the name we searched for.
  if (!titleMatches(page.title, item.must)) {
    return { status: 'unmatched', reason: `"${title}" redirects to "${page.title}", which is a different model`, specs: [] }
  }
  const wt = await wikiApi('en.wikipedia.org', { action: 'parse', page: page.title, prop: 'wikitext', section: '0', redirects: '1' })
  const { kind, specs } = extractSpecs(wt.parse.wikitext)

  // A page about the wrong KIND of thing (a lens page for a camera, a company page for a tripod) is not a match.
  const wantKind = item.category === 'Camera body' ? 'camera' : item.category === 'Lens' ? 'photographic lens' : null
  if (wantKind && !kind.startsWith(wantKind)) {
    return { status: 'unmatched', reason: `page "${page.title}" is a ${kind || 'non-product'} page, not a ${wantKind}`, specs: [] }
  }
  const out = {
    page: { title: page.title, url: page.fullurl },
    summary: (page.extract ?? '').replace(/\s+/g, ' ').trim().slice(0, 300),
    specs,
  }
  const img = await findImage(page.pageimage)
  if (img.image) return { status: 'matched', ...out, image: img.image }
  return { status: 'partial', reason: img.reason, ...out }
}

export { politeFetch }

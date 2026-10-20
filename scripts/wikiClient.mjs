// Polite client for the Wikipedia / Wikimedia Commons APIs.
// - Identifies itself with a descriptive User-Agent, as Wikimedia asks.
// - One request at a time, with a pause between requests.
// - On HTTP 429/503 it waits (honouring Retry-After) and retries instead of hammering the server.
export const UA = 'LensLedgerCatalogBuilder/0.1 (personal photography business app; one-off low-volume lookups)'

const PAUSE_MS = Number(process.env.WIKI_PAUSE_MS ?? 1500)
const MAX_TRIES = 6
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let last = 0

/** Fetch with throttling and backoff. `kind` is 'json' or 'buffer'. */
export async function politeFetch(url, kind = 'json') {
  for (let attempt = 1; attempt <= MAX_TRIES; attempt++) {
    const wait = last + PAUSE_MS - Date.now()
    if (wait > 0) await sleep(wait)
    last = Date.now()
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } })
    if (res.ok) return kind === 'buffer' ? Buffer.from(await res.arrayBuffer()) : res.json()
    if (res.status === 429 || res.status === 503) {
      const retryAfter = Number(res.headers.get('retry-after'))
      const backoff = (Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0) || Math.min(60000, 4000 * 2 ** (attempt - 1))
      console.log(`  (rate limited, waiting ${Math.round(backoff / 1000)}s, try ${attempt}/${MAX_TRIES})`)
      await sleep(backoff)
      continue
    }
    throw new Error(`HTTP ${res.status} for ${url}`)
  }
  throw new Error(`gave up after ${MAX_TRIES} tries: ${url}`)
}

export const wikiApi = (host, params) =>
  politeFetch(`https://${host}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`)

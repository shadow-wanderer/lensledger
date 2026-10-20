// Minimal offline cache: network-first for pages, cache-first for static assets.
const CACHE = 'lensledger-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './icon.svg'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  const isPage = req.mode === 'navigate'
  event.respondWith(
    isPage
      ? fetch(req)
          .then((res) => {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
            return res
          })
          .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
      : caches.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              const copy = res.clone()
              caches.open(CACHE).then((c) => c.put(req, copy))
              return res
            }),
        ),
  )
})

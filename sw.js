// Keeps the app's own files on the device so it opens with no signal (on the course).
// Only the app's pages, code, fonts and icons are cached here. Rounds and photos are
// handled by the app itself (saved on the device, then sent to GitHub).
// Change this name whenever a file without a changing name (icons, manifest) is replaced,
// so devices drop their saved copies and fetch the new ones.
const CACHE = 'golf-stats-v5'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  // Only this site's own files; never GitHub's data API.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (req.mode === 'navigate') {
    // The page itself: newest when online, the saved copy when not.
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res })
      .catch(() => caches.match('./index.html')))
    return
  }
  // Code, fonts, icons: their names change when they change, so the saved copy is always right.
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)) }
    return res
  })))
})

// Primero la red, para tener siempre la última versión; sin conexión, la copia guardada.
const CACHE = 'auditor-nocturno-1'
const ARCHIVOS = ['./', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png']

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)))
})
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) {
          const copia = r.clone()
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copia)))
        }
        return r
      })
      .catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ||
        (e.request.mode === 'navigate' ? caches.match('./') : Response.error())),
  )
})

// The build injects a content fingerprint and the exact list of local assets.
const version = 'beat-hunter-__REVISION__'
const core = __CORE__
const media = __MEDIA__
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(version).then((cache) => cache.addAll(core))),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('beat-hunter-') && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  const path = url.pathname === '/index.html' ? '/' : url.pathname
  if (!core.includes(path) && !media.includes(path)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(version)
      const existing = await cache.match(path)
      if (existing) return existing
      const response = await fetch(event.request)
      if (response.ok && response.headers.get('content-type')?.startsWith('image/'))
        await cache.put(path, response.clone()).catch(() => {})
      return response
    })(),
  )
})
self.addEventListener('message', (event) => {
  if (event.data !== 'download' && event.data !== 'check') return
  event.waitUntil(
    (async () => {
      const port = event.ports[0]
      try {
        const cache = await caches.open(version)
        const queue = media.slice()
        let count = 0
        async function work() {
          while (queue.length) {
            const path = queue.shift()
            if (!(await cache.match(path))) {
              if (event.data === 'check') continue
              const response = await fetch(path)
              if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw Error()
              await cache.put(path, response)
            }
            count++
            if (event.data === 'download') port.postMessage({ count, total: media.length })
          }
        }
        await Promise.all(Array.from({ length: 4 }, work))
        port.postMessage({ done: true, count, total: media.length })
      } catch {
        port.postMessage({ error: true })
      }
    })(),
  )
})

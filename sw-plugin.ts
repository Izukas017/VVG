import type { Plugin } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * Genera dist/sw.js con la lista de todos los archivos del build, para que la web
 * funcione sin conexión una vez abierta (y se pueda instalar como app en el móvil).
 */
export function serviceWorker(): Plugin {
  return {
    name: 'vvg-service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => {
        const p = join(dir, f)
        return statSync(p).isDirectory() ? walk(p) : [relative('public', p).split('\\').join('/')]
      })
      // Los .html los emite Vite después de este plugin: se añaden a mano
      const files = [...new Set([...Object.keys(bundle), 'index.html', 'mapmaker.html', ...walk('public')])].filter(f => f !== 'sw.js').sort()
      const version = createHash('sha1').update(files.join('\n') + Object.values(bundle).map(c => 'code' in c ? c.code.length : 0).join()).digest('hex').slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `// Generado en el build: no editar
const CACHE = 'vvg-${version}'
const FILES = ${JSON.stringify(['./', ...files])}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vvg-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  if (req.mode === 'navigate') {
    // Páginas: primero la red (para tener siempre la última versión), si no, la copia guardada
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r })
      .catch(() => caches.match(req, { ignoreSearch: true, ignoreVary: true }).then(r => r || caches.match('./', { ignoreVary: true }))))
    return
  }
  // Recursos con hash: primero la caché
  e.respondWith(caches.match(req, { ignoreVary: true }).then(r => r || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
    return res
  })))
})
`,
      })
    },
  }
}

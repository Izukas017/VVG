// Puente con Gato MapMaker. Los dos viven en el mismo origen y comparten su
// biblioteca de mapas (IndexedDB "gato_mapmaker_library"), así que VVG puede
// listar los mapas, dibujarlos con el mismo motor y abrirlos para editarlos.
import { getMap, listMaps, type MapSummary } from '../mapmaker/src/store/mapLibrary'

export type { MapSummary }
export const listGatoMaps = () => listMaps().catch(() => [] as MapSummary[])

const cache = new Map<string, string>()

/** Dibuja el mapa completo (con luces) y devuelve una URL de imagen. Carga el motor solo cuando hace falta. */
export async function renderGatoMap(id: string, updatedAt: number, maxPx = 3200): Promise<{ url: string; width: number; height: number } | null> {
  const doc = await getMap(id).catch(() => undefined)
  if (!doc) return null
  const key = `${id}:${updatedAt}`
  const ppg = Math.max(8, Math.min(96, Math.floor(maxPx / Math.max(doc.width, doc.height))))
  const size = { width: Math.round(doc.width * ppg), height: Math.round(doc.height * ppg) }
  const hit = cache.get(key)
  if (hit) return { url: hit, ...size }

  const [{ renderMapScene }, { texturesSettled }] = await Promise.all([
    import('../mapmaker/src/engine/renderer'),
    import('../mapmaker/src/engine/textures'),
  ])
  // Primera pasada para pedir todas las texturas; la buena espera a que estén pintadas.
  const probe = document.createElement('canvas')
  probe.width = probe.height = 64
  renderMapScene(probe.getContext('2d')!, doc, { ppg: 2, showGrid: false, showLighting: false, overlay: false })
  await texturesSettled()

  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  renderMapScene(canvas.getContext('2d')!, doc, { ppg, showGrid: false, showLighting: true, selection: null, showLightHandles: false })
  const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/webp', 0.9))
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  for (const [k, v] of cache) if (k.startsWith(`${id}:`)) { URL.revokeObjectURL(v); cache.delete(k) }
  cache.set(key, url)
  return { url, ...size }
}

/** Enlace a Gato MapMaker con vuelta a la ruta actual de VVG. */
export function mapmakerUrl(opts: { mapId?: string | null; newMap?: boolean; returnHash: string }) {
  const p = new URLSearchParams()
  if (opts.mapId) p.set('map', opts.mapId)
  if (opts.newMap) p.set('new', '1')
  p.set('return', `./#${opts.returnHash}`)
  return `./mapmaker.html?${p.toString()}`
}

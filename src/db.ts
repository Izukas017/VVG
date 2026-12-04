import Dexie, { type EntityTable } from 'dexie'
import { nanoid } from 'nanoid'
import type { Entry, EntryType, Folder, World } from './types'

/** Archivo vinculado a un mundo para sincronizar (File System Access API). */
export interface SyncLink { worldId: string; handle: FileSystemFileHandle; savedAt: number }

export const db = new Dexie('vvg') as Dexie & {
  worlds: EntityTable<World, 'id'>
  folders: EntityTable<Folder, 'id'>
  entries: EntityTable<Entry, 'id'>
  sync: EntityTable<SyncLink, 'worldId'>
}

db.version(1).stores({
  worlds: 'id, updatedAt',
  folders: 'id, worldId, parentId',
  entries: 'id, worldId, folderId, type, updatedAt, *links, *tags',
})
db.version(2).stores({ sync: 'worldId' })

const COLORS = ['#7c5cff', '#ff6b8b', '#2bc4a6', '#f5a524', '#3b9eff', '#e05cff']

export async function createWorld(name: string, description = ''): Promise<string> {
  const now = Date.now()
  const id = nanoid(10)
  await db.worlds.add({
    id, name, description,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    createdAt: now, updatedAt: now,
  })
  return id
}

export async function deleteWorld(id: string) {
  await db.transaction('rw', db.worlds, db.folders, db.entries, async () => {
    await db.entries.where('worldId').equals(id).delete()
    await db.folders.where('worldId').equals(id).delete()
    await db.worlds.delete(id)
  })
  await db.sync.delete(id)
}

export async function createFolder(worldId: string, name: string, parentId: string | null = null) {
  const id = nanoid(10)
  const order = await db.folders.where('worldId').equals(worldId).count()
  await db.folders.add({ id, worldId, parentId, name, order })
  return id
}

export async function deleteFolder(id: string) {
  // Las entradas y subcarpetas suben al nivel del padre
  const f = await db.folders.get(id)
  if (!f) return
  await db.transaction('rw', db.folders, db.entries, async () => {
    await db.entries.where('folderId').equals(id).modify({ folderId: f.parentId })
    await db.folders.where('parentId').equals(id).modify({ parentId: f.parentId })
    await db.folders.delete(id)
  })
}

export async function createEntry(
  worldId: string,
  data: Partial<Pick<Entry, 'title' | 'type' | 'folderId' | 'infobox' | 'content' | 'statblock' | 'date'>> = {},
) {
  const now = Date.now()
  const id = nanoid(10)
  await db.entries.add({
    id, worldId,
    folderId: data.folderId ?? null,
    title: data.title ?? 'Sin título',
    type: data.type ?? 'character',
    summary: '', image: null, infobox: data.infobox ?? [], tags: [],
    content: data.content ?? null, links: [],
    statblock: data.statblock ?? null, date: data.date ?? null,
    createdAt: now, updatedAt: now,
  })
  touchedThisSession.add(id)
  await db.worlds.update(worldId, { updatedAt: now })
  return id
}

export async function updateEntry(id: string, patch: Partial<Entry>) {
  const now = Date.now()
  touchedThisSession.add(id)
  await db.entries.update(id, { ...patch, updatedAt: now })
  const e = await db.entries.get(id)
  if (e) await db.worlds.update(e.worldId, { updatedAt: now })
}

export async function deleteEntry(id: string) {
  const e = await db.entries.get(id)
  await db.entries.delete(id)
  // Quita las relaciones que apuntaban a esta entrada
  if (e) await db.entries.where('worldId').equals(e.worldId)
    .filter(x => !!x.relations?.some(r => r.target === id))
    .modify(x => { x.relations = x.relations!.filter(r => r.target !== id) })
}

/** Exporta un mundo completo a JSON (copia de seguridad / compartir). */
export async function exportWorld(worldId: string) {
  const world = await db.worlds.get(worldId)
  const folders = await db.folders.where('worldId').equals(worldId).toArray()
  const entries = await db.entries.where('worldId').equals(worldId).toArray()
  return { format: 'vvg-world', version: 1, world, folders, entries }
}

export type WorldFile = Awaited<ReturnType<typeof exportWorld>>

export function isWorldFile(data: unknown): data is WorldFile {
  return !!data && (data as WorldFile).format === 'vvg-world' && !!(data as WorldFile).world
}

/**
 * Sustituye un mundo por la versión de un archivo, conservando los ids.
 * Se usa para sincronizar el mismo mundo entre equipos.
 */
export async function replaceWorld(data: WorldFile) {
  if (!isWorldFile(data)) throw new Error('Archivo no válido')
  const w = data.world!
  await db.transaction('rw', db.worlds, db.folders, db.entries, async () => {
    await db.entries.where('worldId').equals(w.id).delete()
    await db.folders.where('worldId').equals(w.id).delete()
    await db.worlds.put(w)
    await db.folders.bulkAdd(data.folders)
    await db.entries.bulkAdd(data.entries)
  })
  return w.id
}

/** Importa un mundo exportado con ids nuevos, así no pisa nada existente. */
export async function importWorld(data: WorldFile) {
  if (!isWorldFile(data)) throw new Error('Archivo no válido')
  const map = new Map<string, string>()
  const nid = (old: string | null | undefined) => {
    if (!old) return null
    if (!map.has(old)) map.set(old, nanoid(10))
    return map.get(old)!
  }
  const worldId = nid(data.world!.id)!
  const remapContent = (c: unknown): unknown => {
    if (Array.isArray(c)) return c.map(remapContent)
    if (c && typeof c === 'object') {
      const o = { ...(c as Record<string, unknown>) }
      if (o.type === 'mention' && o.attrs && typeof o.attrs === 'object') {
        const a = o.attrs as Record<string, unknown>
        o.attrs = { ...a, id: nid(a.id as string) }
      }
      if (o.content) o.content = remapContent(o.content)
      return o
    }
    return c
  }
  await db.transaction('rw', db.worlds, db.folders, db.entries, async () => {
    await db.worlds.add({ ...data.world!, id: worldId, updatedAt: Date.now() })
    await db.folders.bulkAdd(data.folders.map(f => ({
      ...f, id: nid(f.id)!, worldId, parentId: nid(f.parentId),
    })))
    await db.entries.bulkAdd(data.entries.map(e => ({
      ...e, id: nid(e.id)!, worldId, folderId: nid(e.folderId),
      links: e.links.map(l => nid(l)!),
      content: remapContent(e.content) as Entry['content'],
      pins: e.pins?.map(p => ({ ...p, entryId: nid(p.entryId)! })),
      relations: e.relations?.map(r => ({ ...r, target: nid(r.target)! })),
    })))
  })
  return worldId
}

export const TYPE_META: Record<EntryType, { label: string; plural: string; code: string }> = {
  character: { label: 'Personaje', plural: 'Personajes', code: 'PJ' },
  place: { label: 'Lugar', plural: 'Lugares', code: 'LU' },
  thing: { label: 'Objeto', plural: 'Objetos', code: 'OB' },
  group: { label: 'Grupo', plural: 'Grupos', code: 'GR' },
  event: { label: 'Evento', plural: 'Eventos', code: 'EV' },
  lore: { label: 'Lore', plural: 'Lore', code: 'LO' },
  map: { label: 'Mapa', plural: 'Mapas', code: 'MA' },
  session: { label: 'Sesión', plural: 'Sesiones', code: 'SE' },
}

export const TYPES = Object.keys(TYPE_META) as EntryType[]

/** Código de catálogo estable: prefijo del tipo + orden de creación dentro del tipo. */
export function callNumber(entry: Pick<Entry, 'id' | 'type'>, all: Pick<Entry, 'id' | 'type' | 'createdAt'>[]) {
  const same = all.filter(e => e.type === entry.type).sort((a, b) => a.createdAt - b.createdAt)
  const n = same.findIndex(e => e.id === entry.id) + 1
  return `${TYPE_META[entry.type].code}·${String(Math.max(n, 1)).padStart(3, '0')}`
}

/** Entradas tocadas en esta sesión: llevan la marca de agujero relleno hasta cerrar la app. */
export const touchedThisSession = new Set<string>()

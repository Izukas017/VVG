import Dexie, { type EntityTable } from 'dexie'
import { nanoid } from 'nanoid'
import type { Entry, EntryType, Folder, World } from './types'

export const db = new Dexie('vvg') as Dexie & {
  worlds: EntityTable<World, 'id'>
  folders: EntityTable<Folder, 'id'>
  entries: EntityTable<Entry, 'id'>
}

db.version(1).stores({
  worlds: 'id, updatedAt',
  folders: 'id, worldId, parentId',
  entries: 'id, worldId, folderId, type, updatedAt, *links, *tags',
})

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
  data: Partial<Pick<Entry, 'title' | 'type' | 'folderId'>> = {},
) {
  const now = Date.now()
  const id = nanoid(10)
  await db.entries.add({
    id, worldId,
    folderId: data.folderId ?? null,
    title: data.title ?? 'Sin título',
    type: data.type ?? 'character',
    summary: '', image: null, infobox: [], tags: [],
    content: null, links: [],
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
  await db.entries.delete(id)
}

/** Exporta un mundo completo a JSON (copia de seguridad / compartir). */
export async function exportWorld(worldId: string) {
  const world = await db.worlds.get(worldId)
  const folders = await db.folders.where('worldId').equals(worldId).toArray()
  const entries = await db.entries.where('worldId').equals(worldId).toArray()
  return { format: 'vvg-world', version: 1, world, folders, entries }
}

/** Importa un mundo exportado con ids nuevos, así no pisa nada existente. */
export async function importWorld(data: Awaited<ReturnType<typeof exportWorld>>) {
  if (data?.format !== 'vvg-world' || !data.world) throw new Error('Archivo no válido')
  const map = new Map<string, string>()
  const nid = (old: string | null) => {
    if (!old) return null
    if (!map.has(old)) map.set(old, nanoid(10))
    return map.get(old)!
  }
  const worldId = nid(data.world.id)!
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
    })))
  })
  return worldId
}

/** Cada tipo es una división del manual: su cartón, su pestaña y su prefijo de código. */
export const TYPE_META: Record<EntryType, { label: string; plural: string; color: string; onColor: string; code: string }> = {
  character: { label: 'Personaje', plural: 'Personajes', color: '#de6329', onColor: '#151310', code: 'PJ' },
  place: { label: 'Lugar', plural: 'Lugares', color: '#4f9a3a', onColor: '#151310', code: 'LU' },
  thing: { label: 'Objeto', plural: 'Objetos', color: '#f2c12e', onColor: '#151310', code: 'OB' },
  group: { label: 'Grupo', plural: 'Grupos', color: '#2a4db5', onColor: '#f4efe4', code: 'GR' },
  event: { label: 'Evento', plural: 'Eventos', color: '#6f45b6', onColor: '#f4efe4', code: 'EV' },
  lore: { label: 'Lore', plural: 'Lore', color: '#12978d', onColor: '#151310', code: 'LO' },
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

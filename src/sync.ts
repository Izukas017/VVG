import { db, exportWorld, isWorldFile, replaceWorld, type WorldFile } from './db'

// La API de acceso a archivos aún no está en lib.dom de TypeScript
type PickerOpts = { suggestedName?: string; types?: { description: string; accept: Record<string, string[]> }[] }
type PermHandle = FileSystemFileHandle & {
  queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState>
}
const w = window as unknown as {
  showSaveFilePicker?: (o: PickerOpts) => Promise<FileSystemFileHandle>
  showOpenFilePicker?: (o: PickerOpts) => Promise<FileSystemFileHandle[]>
}
const TYPES = [{ description: 'Mundo de VVG', accept: { 'application/json': ['.json'] } }]

/** Chrome, Edge y la app de Windows lo tienen; Firefox, Safari y la app de Mac no. */
export const syncSupported = typeof w.showSaveFilePicker === 'function'

async function write(handle: FileSystemFileHandle, data: WorldFile) {
  const s = await handle.createWritable()
  await s.write(JSON.stringify(data))
  await s.close()
}

/** Elige dónde guardar el mundo (p. ej. una carpeta de Dropbox o Drive) y lo vincula. */
export async function linkWorldToFile(worldId: string) {
  const world = await db.worlds.get(worldId)
  const handle = await w.showSaveFilePicker!({ suggestedName: `${world?.name ?? 'mundo'}.vvg.json`, types: TYPES })
  await write(handle, await exportWorld(worldId))
  await db.sync.put({ worldId, handle, savedAt: Date.now() })
}

/**
 * Abre un archivo vinculado de otro equipo. Si el mundo ya existe aquí, lo sustituye
 * por la versión del archivo cuando esta es más nueva; si no, lo crea con los mismos ids.
 */
export async function openLinkedFile(): Promise<{ worldId: string; result: 'created' | 'updated' | 'kept' }> {
  const [handle] = await w.showOpenFilePicker!({ types: TYPES })
  const data = JSON.parse(await (await handle.getFile()).text())
  if (!isWorldFile(data)) throw new Error('No es un mundo de VVG')
  const local = await db.worlds.get(data.world!.id)
  let result: 'created' | 'updated' | 'kept' = 'created'
  if (!local) await replaceWorld(data)
  else if (data.world!.updatedAt > local.updatedAt) { await replaceWorld(data); result = 'updated' }
  else result = 'kept'
  await db.sync.put({ worldId: data.world!.id, handle, savedAt: Date.now() })
  return { worldId: data.world!.id, result }
}

export async function unlink(worldId: string) { await db.sync.delete(worldId) }

/** 'granted' si se puede escribir sin preguntar; 'prompt' si hay que pulsar «Reanudar». */
export async function syncState(worldId: string): Promise<'none' | 'granted' | 'prompt'> {
  const link = await db.sync.get(worldId)
  if (!link) return 'none'
  const st = await (link.handle as PermHandle).queryPermission({ mode: 'readwrite' })
  return st === 'granted' ? 'granted' : 'prompt'
}

export async function resumeSync(worldId: string) {
  const link = await db.sync.get(worldId)
  if (!link) return false
  return (await (link.handle as PermHandle).requestPermission({ mode: 'readwrite' })) === 'granted'
}

/** Guarda el mundo en su archivo vinculado, si lo hay y hay permiso. */
export async function pushIfLinked(worldId: string) {
  if ((await syncState(worldId)) !== 'granted') return false
  const link = (await db.sync.get(worldId))!
  // Marca la hora del cambio para que el otro equipo sepa que esta versión es más nueva
  await db.worlds.update(worldId, { updatedAt: Date.now() })
  await write(link.handle, await exportWorld(worldId))
  await db.sync.update(worldId, { savedAt: Date.now() })
  return true
}

/** ¿El archivo tiene una versión más nueva que la local (editada en otro equipo)? */
export async function remoteIsNewer(worldId: string) {
  if ((await syncState(worldId)) !== 'granted') return false
  const link = (await db.sync.get(worldId))!
  try {
    const data = JSON.parse(await (await link.handle.getFile()).text())
    const local = await db.worlds.get(worldId)
    return isWorldFile(data) && !!local && data.world!.updatedAt > local.updatedAt ? data : false
  } catch { return false }
}


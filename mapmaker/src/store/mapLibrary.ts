// Every map the user has worked on, kept in IndexedDB (room for many large maps, unlike
// localStorage). Listing reads only the small summaries; a map's document loads when opened.
import type { MapDocument } from '../types/map';

export interface MapSummary {
  id: string;
  name: string;
  width: number;
  height: number;
  updatedAt: number;
  thumb?: string; // small JPEG data URL
}

const DB_NAME = 'gato_mapmaker_library';
const META = 'meta';
const DOCS = 'docs';
let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(META, { keyPath: 'id' });
        req.result.createObjectStore(DOCS);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    dbPromise.catch(() => (dbPromise = null));
  }
  return dbPromise;
}

function run<T>(stores: string[], mode: IDBTransactionMode, work: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction(stores, mode);
        const req = work(t);
        t.oncomplete = () => resolve(req ? req.result : undefined);
        t.onerror = () => reject(t.error);
        t.onabort = () => reject(t.error);
      })
  );
}

export async function listMaps(): Promise<MapSummary[]> {
  const all = (await run<MapSummary[]>([META], 'readonly', (t) => t.objectStore(META).getAll())) ?? [];
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getMap(id: string): Promise<MapDocument | undefined> {
  return run<MapDocument>([DOCS], 'readonly', (t) => t.objectStore(DOCS).get(id));
}

export async function saveMap(id: string, doc: MapDocument, thumb?: string): Promise<void> {
  const previous = thumb ? undefined : await run<MapSummary>([META], 'readonly', (t) => t.objectStore(META).get(id));
  const summary: MapSummary = {
    id,
    name: doc.name || 'Mapa sin nombre',
    width: doc.width,
    height: doc.height,
    updatedAt: Date.now(),
    thumb: thumb ?? previous?.thumb,
  };
  await run([META, DOCS], 'readwrite', (t) => {
    t.objectStore(META).put(summary);
    t.objectStore(DOCS).put(doc, id);
  });
}

// New picture only: the map does not count as edited.
export async function updateThumb(id: string, thumb: string): Promise<void> {
  const meta = await run<MapSummary>([META], 'readonly', (t) => t.objectStore(META).get(id));
  if (!meta) return;
  await run([META], 'readwrite', (t) => {
    t.objectStore(META).put({ ...meta, thumb });
  });
}

export async function deleteMap(id: string): Promise<void> {
  await run([META, DOCS], 'readwrite', (t) => {
    t.objectStore(META).delete(id);
    t.objectStore(DOCS).delete(id);
  });
}

// Small picture of what is on screen now (the editor canvas), for the map list.
export function snapshotCanvas(): string | undefined {
  const canvas = document.querySelector<HTMLCanvasElement>('.canvas-stage canvas');
  if (!canvas || !canvas.width || !canvas.height) return undefined;
  const scale = Math.min(1, 320 / Math.max(canvas.width, canvas.height));
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round(canvas.width * scale));
  small.height = Math.max(1, Math.round(canvas.height * scale));
  const ctx = small.getContext('2d')!;
  ctx.fillStyle = '#1d2027';
  ctx.fillRect(0, 0, small.width, small.height);
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  // Not drawn yet (page still loading): no picture rather than a black one.
  const px = ctx.getImageData(0, 0, small.width, small.height).data;
  let lit = 0;
  for (let i = 0; i < px.length; i += 16) if (px[i] + px[i + 1] + px[i + 2] > 120) lit++;
  if (lit < px.length / 16 / 20) return undefined;
  try {
    return small.toDataURL('image/jpeg', 0.72);
  } catch {
    return undefined;
  }
}

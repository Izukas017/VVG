import type {
  FloorPatternId,
  RoofStyleId,
  TerrainMaterialId,
  WallStyleId,
} from '../types/map';
import { paintTexture, TEXTURE_SIZE, type TextureKind } from './textureGen';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export interface MaterialMeta<T extends string> {
  id: T;
  name: string;
  baseColor: string;
}

export const TERRAIN_MATERIALS: MaterialMeta<TerrainMaterialId>[] = [
  { id: 'dirt', name: 'Tierra Batida', baseColor: '#7b684d' },
  { id: 'grass', name: 'Hierba Bosque', baseColor: '#4c633c' },
  { id: 'cobblestone', name: 'Adoquín Urbano', baseColor: '#6d6963' },
  { id: 'flagstone', name: 'Losa de Patio', baseColor: '#7a756c' },
  { id: 'moss', name: 'Musgo Húmedo', baseColor: '#3f573a' },
  { id: 'sand', name: 'Arena Cálida', baseColor: '#bfa67a' },
  { id: 'mud', name: 'Barro Oscuro', baseColor: '#4d3e2e' },
  { id: 'snow', name: 'Nieve Compacta', baseColor: '#d4dde6' },
  { id: 'gravel', name: 'Grava Ceniza', baseColor: '#63666b' },
  { id: 'volcanic', name: 'Basalto Volcánico', baseColor: '#323036' },
  { id: 'lava_crust', name: 'Grietas de Magma', baseColor: '#5c2414' },
  { id: 'ice', name: 'Hielo Glaciar', baseColor: '#8dc1d9' },
  { id: 'swamp', name: 'Ciénaga Pantano', baseColor: '#3e4a30' },
  { id: 'desert_cracked', name: 'Desierto Agrietado', baseColor: '#a87d51' },
  { id: 'autumn_leaves', name: 'Hojarasca Otoñal', baseColor: '#945229' },
  { id: 'arcane_ground', name: 'Suelo Corrompido', baseColor: '#432e54' },
];

export const FLOOR_PATTERNS: MaterialMeta<FloorPatternId>[] = [
  { id: 'wood_planks', name: 'Tablones Roble', baseColor: '#8d6442' },
  { id: 'dark_wood', name: 'Nogal Taberna', baseColor: '#5c3f2b' },
  { id: 'herringbone', name: 'Parqué Espiga', baseColor: '#b38c59' },
  { id: 'temple_teal', name: 'Mosaico Templo', baseColor: '#3a6c64' },
  { id: 'slate_tile', name: 'Pizarra Mazmorra', baseColor: '#505863' },
  { id: 'rough_cobble', name: 'Piedra Rústica', baseColor: '#5c5854' },
  { id: 'marble_check', name: 'Mármol Clásico', baseColor: '#c9c4b8' },
  { id: 'marble_white_gold', name: 'Mármol Blanco y Oro', baseColor: '#e3ddd1' },
  { id: 'dungeon_cracked', name: 'Losa Agrietada', baseColor: '#46494f' },
  { id: 'brick_herringbone', name: 'Ladrillo en Espiga', baseColor: '#8a4a3b' },
  { id: 'bamboo_tatami', name: 'Tatami Bambú', baseColor: '#a89f68' },
  { id: 'obsidian_hex', name: 'Hexágonos Obsidiana', baseColor: '#282633' },
  { id: 'sandstone_tile', name: 'Losa Arenisca', baseColor: '#bf9b6b' },
  { id: 'copper_plate', name: 'Forja Enana Bronce', baseColor: '#7a593e' },
  { id: 'castle_flagstone', name: 'Sillería Castillo', baseColor: '#6c7078' },
  { id: 'checkered_black_white', name: 'Damero Imperial', baseColor: '#888888' },
  { id: 'carpet_crimson', name: 'Tapiz Carmesí', baseColor: '#7a2c2f' },
  { id: 'carpet_royal_blue', name: 'Tapiz Azul Real', baseColor: '#264373' },
];

export const WALL_STYLES: MaterialMeta<WallStyleId>[] = [
  { id: 'stone_hewn', name: 'Piedra Labrada', baseColor: '#6e685f' },
  { id: 'timber_frame', name: 'Madera y Vigas', baseColor: '#6b472b' },
  { id: 'rough_masonry', name: 'Mampostería', baseColor: '#55514c' },
  { id: 'brick_aged', name: 'Ladrillo Antiguo', baseColor: '#7b493b' },
  { id: 'temple_gold', name: 'Muro Dorado', baseColor: '#8d7344' },
  { id: 'obsidian_black', name: 'Obsidiana Oscura', baseColor: '#292733' },
  { id: 'marble_white', name: 'Mármol Blanco', baseColor: '#cfc9bc' },
  { id: 'sandstone_wall', name: 'Muro Arenisca', baseColor: '#b59264' },
  { id: 'cave_rock', name: 'Roca de Caverna', baseColor: '#4a433d' },
  { id: 'iron_fortress', name: 'Hierro Forjado', baseColor: '#3f4652' },
  { id: 'hedge_wall', name: 'Seto Vivo', baseColor: '#2f5934' },
  { id: 'palisade_wood', name: 'Empalizada Troncos', baseColor: '#593c23' },
];

export const ROOF_STYLES: MaterialMeta<RoofStyleId>[] = [
  { id: 'slate_blue', name: 'Teja Pizarra Azul', baseColor: '#3d586e' },
  { id: 'terracotta', name: 'Teja Terracota', baseColor: '#8f4733' },
  { id: 'thatch', name: 'Paja Medieval', baseColor: '#9e8450' },
  { id: 'dark_shingle', name: 'Teja Oscura', baseColor: '#383c44' },
  { id: 'copper_verdigris', name: 'Cobre Oxidado', baseColor: '#3c7a6c' },
  { id: 'crimson_tile', name: 'Teja Imperial Roja', baseColor: '#7d262b' },
  { id: 'wood_planks_roof', name: 'Tablones Rústicos', baseColor: '#634329' },
  { id: 'gold_dome', name: 'Teja Dorada', baseColor: '#a6853c' },
];

// ------------------------------------------------------------------ texture store
// Textures are painted pixel by pixel, which takes a while on an old computer. When the browser
// can, they are painted by background workers (and kept in the browser cache for next time); a
// flat colour stands in until each one arrives, then the map redraws by itself.
type Texture = HTMLCanvasElement | ImageBitmap;
const ready = new Map<string, Texture>();
const placeholders = new Map<string, HTMLCanvasElement>();
const queued: { key: string; kind: TextureKind; id: string }[] = [];
const inFlight = new Set<string>();
const listeners = new Set<() => void>();
let epoch = 0;
let placeholderServes = 0;
let notifyTimer = 0;
let idleWaiters: (() => void)[] = [];

const BASE_COLORS = new Map<string, string>(
  [...TERRAIN_MATERIALS, ...FLOOR_PATTERNS, ...ROOF_STYLES].map((m) => [m.id, m.baseColor] as const),
);

interface Painter {
  worker: Worker;
  busy: string | null;
}
let painters: Painter[] | null = null;

function startPainters(): Painter[] {
  if (painters) return painters;
  painters = [];
  try {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return painters;
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 2 : 2;
    const count = Math.max(1, Math.min(2, cores - 1));
    for (let i = 0; i < count; i++) {
      const worker = new Worker(new URL('./textureWorker.ts', import.meta.url), { type: 'module' });
      const painter: Painter = { worker, busy: null };
      worker.onmessage = (e: MessageEvent<{ kind: TextureKind; id: string; bitmap?: ImageBitmap }>) => {
        const key = `${e.data.kind}:${e.data.id}`;
        painter.busy = null;
        inFlight.delete(key);
        if (e.data.bitmap) ready.set(key, e.data.bitmap);
        else ready.set(key, paintHere(e.data.kind, e.data.id));
        textureArrived();
        pump();
      };
      worker.onerror = () => {
        // No worker painting here (old browser): paint on the page from now on.
        painters = [];
        for (const k of [...inFlight]) {
          const [kind, id] = k.split(':') as [TextureKind, string];
          ready.set(k, paintHere(kind, id));
        }
        inFlight.clear();
        textureArrived();
      };
      painters.push(painter);
    }
  } catch {
    painters = [];
  }
  return painters;
}

function paintHere(kind: TextureKind, id: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(TEXTURE_SIZE, TEXTURE_SIZE);
  paintTexture(ctx, kind, id);
  return canvas;
}

function pump() {
  for (const p of painters ?? []) {
    if (p.busy) continue;
    const job = queued.shift();
    if (!job) break;
    p.busy = job.key;
    inFlight.add(job.key);
    p.worker.postMessage({ kind: job.kind, id: job.id });
  }
}

function textureArrived() {
  epoch++;
  if (!notifyTimer) {
    // Several textures often land together: one redraw for all of them.
    notifyTimer = window.setTimeout(() => {
      notifyTimer = 0;
      for (const l of listeners) l();
    }, 60);
  }
  if (!queued.length && !inFlight.size) {
    const waiters = idleWaiters;
    idleWaiters = [];
    for (const w of waiters) w();
  }
}

function getTexture(kind: TextureKind, id: string, urgent = true): Texture {
  const key = `${kind}:${id}`;
  const done = ready.get(key);
  if (done) return done;
  if (!startPainters().length) {
    const canvas = paintHere(kind, id);
    ready.set(key, canvas);
    return canvas;
  }
  if (!inFlight.has(key)) {
    const at = queued.findIndex((q) => q.key === key);
    if (at >= 0 && urgent && at > 0) queued.unshift(...queued.splice(at, 1));
    else if (at < 0) {
      const job = { key, kind, id };
      if (urgent) queued.unshift(job);
      else queued.push(job);
    }
    pump();
  }
  placeholderServes++;
  let flat = placeholders.get(key);
  if (!flat) {
    [flat] = makeCanvas(8, 8);
    const c = flat.getContext('2d')!;
    c.fillStyle = BASE_COLORS.get(id) ?? (kind === 'road' ? '#96794f' : kind === 'ripples' ? 'rgba(0,0,0,0)' : '#44464c');
    c.fillRect(0, 0, 8, 8);
    placeholders.set(key, flat);
  }
  return flat;
}

export function isTextureReady(kind: TextureKind, id: string): boolean {
  return ready.has(`${kind}:${id}`);
}

// Changes every time a texture arrives (part of the keys of cached map layers).
export function getTextureEpoch(): number {
  return epoch;
}

// Grows each time a flat stand-in is handed out: a drawing made while it grew is incomplete
// and should be redrawn when textures arrive.
export function getPlaceholderServes(): number {
  return placeholderServes;
}

export function onTexturesChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Resolves once every texture asked for so far is painted (used before exporting).
export function texturesSettled(): Promise<void> {
  if (!queued.length && !inFlight.size) return Promise.resolve();
  return new Promise((resolve) => idleWaiters.push(resolve));
}

// Asks for a texture ahead of time, behind the ones the map needs now.
export function prefetchTexture(kind: 'terrain' | 'floor' | 'roof', id: string) {
  getTexture(kind, id, false);
}

export function getTextureCanvas(kind: 'terrain' | 'floor' | 'roof', id: string): Texture {
  return getTexture(kind, id);
}

const patternCache = new WeakMap<CanvasRenderingContext2D, Map<string, { src: Texture; pattern: CanvasPattern }>>();

function patternFor(ctx: CanvasRenderingContext2D, key: string, src: Texture, scale: number): CanvasPattern | null {
  let ctxMap = patternCache.get(ctx);
  if (!ctxMap) {
    ctxMap = new Map();
    patternCache.set(ctx, ctxMap);
  }
  const hit = ctxMap.get(key);
  if (hit && hit.src === src) return hit.pattern;
  const created = ctx.createPattern(src, 'repeat');
  if (!created) return null;
  if (scale !== 1 && typeof DOMMatrix !== 'undefined') created.setTransform(new DOMMatrix().scale(scale, scale));
  ctxMap.set(key, { src, pattern: created });
  return created;
}

export function getTexturePattern(
  ctx: CanvasRenderingContext2D,
  kind: 'terrain' | 'floor' | 'roof',
  id: string,
  scale = 1
): CanvasPattern | null {
  return patternFor(ctx, `${kind}:${id}:${scale.toFixed(3)}`, getTexture(kind, id), scale);
}

// Packed earth for dirt roads.
export function getRoadPattern(ctx: CanvasRenderingContext2D, scale: number): CanvasPattern | null {
  const pattern = patternFor(ctx, 'road', getTexture('road', 'road'), 1);
  pattern?.setTransform(new DOMMatrix().scale(scale, scale));
  return pattern;
}

// Light ripples drawn over water.
export function getRipplePattern(ctx: CanvasRenderingContext2D, scale: number): CanvasPattern | null {
  const pattern = patternFor(ctx, 'ripples', getTexture('ripples', 'ripples'), 1);
  pattern?.setTransform(new DOMMatrix().scale(scale, scale));
  return pattern;
}

const thumbCache = new Map<string, string>();

// Small preview for the panels; empty until the texture is painted.
export function getTextureThumbnail(kind: 'terrain' | 'floor' | 'roof', id: string): string {
  const key = `${kind}:${id}`;
  let url = thumbCache.get(key);
  if (!url) {
    const src = getTexture(kind, id, false);
    if (!ready.has(key)) return '';
    const [thumb, tctx] = makeCanvas(64, 64);
    tctx.drawImage(src, 0, 0, 128, 128, 0, 0, 64, 64);
    url = thumb.toDataURL('image/png');
    thumbCache.set(key, url);
  }
  return url;
}

import type {
  BrushShape,
  CustomAsset,
  MapDocument,
  MapLevel,
  MapObject,
  PathItem,
  Point,
  PortalItem,
  RoofShape,
  RoomShape,
  SelectionRef,
  TerrainStroke,
  WallPolyline,
  WaterStroke,
} from '../types/map';
import {
  getCachedOccluders,
  getCachedVisibilityPolygon,
  hexToRgb,
} from './lighting';
import {
  bendHandles,
  offsetLine,
  pathSegments,
  samplePath,
  spacedAlong,
} from './paths';
import {
  getCustomImage,
  getPropDefinition,
  getPropSprite,
} from './props';
import { drawPortals, drawWallStroke } from './structures';
import { cyberPathLayers, STREET_TIER, streetBody, ZEBRA_ROADS } from './cyber/paths';
import { getPlaceholderServes, getRipplePattern, getRoadPattern, getTextureEpoch, getTexturePattern } from './textures';
import { colorize } from './variants';

export interface RenderOptions {
  ppg: number; // pixels per grid tile
  showGrid?: boolean;
  showLighting?: boolean;
  selection?: SelectionRef | null;
  selectedItems?: SelectionRef[];
  showLightHandles?: boolean;
  previewTerrainStroke?: TerrainStroke | null;
  previewWaterStroke?: WaterStroke | null;
  onAssetLoaded?: () => void;
  overlay?: boolean; // false = leave out selection and light handles (drawn separately)
  maxLayerSize?: number; // cap in px for soft offscreen layers; unset = full resolution (export)
  objectShadows?: boolean; // false = leave out object and roof shadows (editor speed setting)
  lightQuality?: 'full' | 'simple'; // simple = no wall shadows or glow (editor speed setting)
}

// Terrain/water bitmap size in the editor; the lightmap, being blurry, uses half of it.
export const EDITOR_LAYER_LIMIT = 2048;

// Reusable offscreen canvases for lighting, terrain feathering & water compositing
let lightCanvas: HTMLCanvasElement | null = null;
let waterCanvas: HTMLCanvasElement | null = null;
let strokeMaskCanvas: HTMLCanvasElement | null = null;
let terrainCacheCanvas: HTMLCanvasElement | null = null;
let terrainCacheState: {
  levelId: string;
  width: number;
  height: number;
  ppg: number;
  terrainBase: string;
  terrainStrokes: MapLevel['terrainStrokes'];
  showTerrain: boolean;
  epoch: number | null; // texture epoch when built with stand-in textures, else null
} | null = null;
let waterCacheCanvas: HTMLCanvasElement | null = null;
let waterCacheState: {
  levelId: string;
  width: number;
  height: number;
  ppg: number;
  strokes: MapLevel['waterStrokes'];
  epoch: number | null;
} | null = null;

function getOffscreen(
  existing: HTMLCanvasElement | null,
  w: number,
  h: number
): HTMLCanvasElement {
  const c = existing ?? document.createElement('canvas');
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  return c;
}

// Recoloured copies of object sprites, one per colour (built once, reused every frame).
const tintedSprites = new WeakMap<object, Map<string, HTMLCanvasElement>>();
const TINT_AMOUNT = 0.85;

function tintedSprite(src: HTMLCanvasElement | HTMLImageElement, tint: string): HTMLCanvasElement {
  let byColor = tintedSprites.get(src);
  if (!byColor) tintedSprites.set(src, (byColor = new Map()));
  let out = byColor.get(tint);
  if (!out) {
    const w = (src as HTMLImageElement).naturalWidth || src.width;
    const h = (src as HTMLImageElement).naturalHeight || src.height;
    out = document.createElement('canvas');
    out.width = Math.max(1, w);
    out.height = Math.max(1, h);
    const c = out.getContext('2d')!;
    c.drawImage(src, 0, 0, out.width, out.height);
    colorize(c, out.width, out.height, tint, TINT_AMOUNT);
    byColor.set(tint, out);
  }
  return out;
}

let tintLayer: HTMLCanvasElement | null = null;

// Draws something recoloured with the tint (light, shade and outline kept). The box is in the
// current drawing units; the layer follows the current zoom so it stays sharp.
function drawTinted(
  ctx: CanvasRenderingContext2D,
  tint: string,
  box: { x0: number; y0: number; x1: number; y1: number },
  draw: (c: CanvasRenderingContext2D) => void
) {
  const t = ctx.getTransform();
  let scale = Math.min(4, Math.hypot(t.a, t.b) || 1);
  let w = Math.ceil((box.x1 - box.x0) * scale);
  let h = Math.ceil((box.y1 - box.y0) * scale);
  if (w < 1 || h < 1) return;
  const fit = Math.min(1, 4096 / Math.max(w, h));
  scale *= fit;
  w = Math.max(1, Math.ceil(w * fit));
  h = Math.max(1, Math.ceil(h * fit));
  tintLayer = getOffscreen(tintLayer, w, h);
  const c = tintLayer.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  c.setTransform(scale, 0, 0, scale, -box.x0 * scale, -box.y0 * scale);
  draw(c);
  c.setTransform(1, 0, 0, 1, 0, 0);
  colorize(c, w, h, tint, TINT_AMOUNT);
  ctx.drawImage(tintLayer, 0, 0, w, h, box.x0, box.y0, w / scale, h / scale);
}

function boxOf(points: Point[], ppg: number, pad: number) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of points) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  return { x0: x0 * ppg - pad, y0: y0 * ppg - pad, x1: x1 * ppg + pad, y1: y1 * ppg + pad };
}

function tracePolygon(ctx: CanvasRenderingContext2D, points: Point[], ppg: number) {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x * ppg, points[0].y * ppg);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x * ppg, points[i].y * ppg);
  }
  ctx.closePath();
}

const frac = (v: number) => v - Math.floor(v);
const pick = <T,>(r: number, list: T[]): T => list[Math.floor(frac(r) * list.length)];

function tracePolyline(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  ppg: number,
  smooth = false,
  closed = false
) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x * ppg, points[0].y * ppg);
  if (smooth && points.length > 2) {
    for (let i = 1; i < points.length - 1; i++) {
      const xc = ((points[i].x + points[i + 1].x) * 0.5) * ppg;
      const yc = ((points[i].y + points[i + 1].y) * 0.5) * ppg;
      ctx.quadraticCurveTo(points[i].x * ppg, points[i].y * ppg, xc, yc);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x * ppg, last.y * ppg);
  } else {
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x * ppg, points[i].y * ppg);
    }
  }
  if (closed) ctx.closePath();
}

export function traceBrushShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radiusPx: number,
  shape: BrushShape = 'circle',
  angleDeg = 0,
  rectRatio = 2.0
) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
    return;
  }

  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  if (shape === 'square' || shape === 'rectangle') {
    const hw = radiusPx;
    const hh = shape === 'rectangle' ? radiusPx / Math.max(1.1, rectRatio) : radiusPx;
    const corners = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    corners.forEach(([x, y], idx) => {
      const rx = cx + x * cos - y * sin;
      const ry = cy + x * sin + y * cos;
      if (idx === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    });
    ctx.closePath();
    return;
  }

  const sides = shape === 'diamond' ? 4 : shape === 'hexagon' ? 6 : 8;
  const baseOffset = shape === 'octagon' ? Math.PI / 8 : 0;
  for (let i = 0; i < sides; i++) {
    const a = rad + baseOffset + (i * Math.PI * 2) / sides;
    const vx = cx + Math.cos(a) * radiusPx;
    const vy = cy + Math.sin(a) * radiusPx;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
}

function drawTerrainStrokeFeathered(
  ctx: CanvasRenderingContext2D,
  stroke: TerrainStroke,
  mapW: number,
  mapH: number,
  ppg: number,
  texScale: number
) {
  if (stroke.points.length === 0) return;

  const shape = stroke.shape ?? 'circle';
  const angleDeg = stroke.shapeAngle ?? 0;
  const rectRatio = stroke.rectRatio ?? 2.0;
  const r = Math.max(4, stroke.radius * ppg);
  const pad = Math.ceil(r * 1.45 + 6);

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of stroke.points) {
    const px = p.x * ppg;
    const py = p.y * ppg;
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
  }

  const bx = Math.max(0, Math.floor(minX - pad));
  const by = Math.max(0, Math.floor(minY - pad));
  const bx2 = Math.min(Math.ceil(mapW), Math.ceil(maxX + pad));
  const by2 = Math.min(Math.ceil(mapH), Math.ceil(maxY + pad));
  const bw = bx2 - bx;
  const bh = by2 - by;
  if (bw <= 0 || bh <= 0) return;

  strokeMaskCanvas = getOffscreen(strokeMaskCanvas, bw, bh);
  const mctx = strokeMaskCanvas.getContext('2d')!;
  mctx.clearRect(0, 0, bw, bh);

  // 1. Paint soft radial or geometric dabs along the interpolated path
  const innerFrac = Math.max(0.1, 1 - stroke.softness * 0.72);
  const step = Math.max(2, r * 0.25);

  const dab = document.createElement('canvas');
  dab.width = dab.height = pad * 2;
  const dctx = dab.getContext('2d')!;
  if (shape === 'circle') {
    const grad = dctx.createRadialGradient(pad, pad, r * innerFrac, pad, pad, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    dctx.fillStyle = grad;
    dctx.beginPath();
    dctx.arc(pad, pad, r, 0, Math.PI * 2);
    dctx.fill();
  } else {
    dctx.fillStyle = '#ffffff';
    if (stroke.softness > 0.05) {
      dctx.shadowColor = '#ffffff';
      dctx.shadowBlur = r * stroke.softness * 0.55;
      traceBrushShape(dctx, pad, pad, r * innerFrac, shape, angleDeg, rectRatio);
    } else {
      traceBrushShape(dctx, pad, pad, r, shape, angleDeg, rectRatio);
    }
    dctx.fill();
  }
  const stampDab = (wx: number, wy: number) => {
    mctx.drawImage(dab, wx - bx - pad, wy - by - pad);
  };

  mctx.globalCompositeOperation = 'source-over';
  if (stroke.points.length === 1) {
    stampDab(stroke.points[0].x * ppg, stroke.points[0].y * ppg);
  } else {
    for (let i = 0; i < stroke.points.length - 1; i++) {
      const ax = stroke.points[i].x * ppg;
      const ay = stroke.points[i].y * ppg;
      const cx = stroke.points[i + 1].x * ppg;
      const cy = stroke.points[i + 1].y * ppg;
      const dist = Math.hypot(cx - ax, cy - ay);
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        stampDab(ax + (cx - ax) * t, ay + (cy - ay) * t);
      }
    }
  }

  // 2. Fill mask with world-aligned sharp terrain texture
  const pat = getTexturePattern(mctx, 'terrain', stroke.material, texScale);
  if (!pat) return;
  mctx.save();
  mctx.globalCompositeOperation = 'source-in';
  mctx.translate(-bx, -by);
  mctx.fillStyle = pat;
  mctx.fillRect(bx, by, bw, bh);
  mctx.restore();

  // 3. Composite onto main scene
  ctx.save();
  ctx.globalAlpha = stroke.opacity;
  ctx.drawImage(strokeMaskCanvas, bx, by);
  ctx.restore();
}

function drawTerrain(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  level: MapLevel,
  ppg: number,
  previewStroke?: TerrainStroke | null
) {
  const mapW = doc.width * ppg;
  const mapH = doc.height * ppg;
  const texScale = ppg / 128;

  // Base terrain fill
  const basePat = getTexturePattern(ctx, 'terrain', level.terrainBase, texScale);
  ctx.fillStyle = basePat ?? '#6e5e46';
  ctx.fillRect(0, 0, mapW, mapH);

  // Feathered sharp-texture strokes
  for (const stroke of level.terrainStrokes) {
    drawTerrainStrokeFeathered(ctx, stroke, mapW, mapH, ppg, texScale);
  }
  if (previewStroke) {
    drawTerrainStrokeFeathered(ctx, previewStroke, mapW, mapH, ppg, texScale);
  }
}

function drawWater(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  level: MapLevel,
  ppg: number,
  previewStroke?: WaterStroke | null
) {
  const allStrokes = previewStroke
    ? [...level.waterStrokes, previewStroke]
    : level.waterStrokes;
  if (allStrokes.length === 0) return;

  const mapW = Math.max(1, Math.round(doc.width * ppg));
  const mapH = Math.max(1, Math.round(doc.height * ppg));
  const wc = getOffscreen(waterCanvas, mapW, mapH);
  waterCanvas = wc;
  const wctx = wc.getContext('2d')!;

  // Only the rectangle that holds water is cleared and composited.
  let left = mapW;
  let top = mapH;
  let right = 0;
  let bottom = 0;
  for (const s of allStrokes) {
    const pad = (s.radius * 1.5 + 0.3) * ppg;
    for (const p of s.points) {
      left = Math.min(left, p.x * ppg - pad);
      top = Math.min(top, p.y * ppg - pad);
      right = Math.max(right, p.x * ppg + pad);
      bottom = Math.max(bottom, p.y * ppg + pad);
    }
  }
  const bx = Math.max(0, Math.floor(left));
  const by = Math.max(0, Math.floor(top));
  const bw = Math.min(mapW, Math.ceil(right)) - bx;
  const bh = Math.min(mapH, Math.ceil(bottom)) - by;
  if (bw <= 0 || bh <= 0) return;

  const renderWaterPass = (
    radiusFn: (rPx: number) => number,
    colorFn: (s: WaterStroke) => string,
    removes: (s: WaterStroke) => boolean = (s) => Boolean(s.erase),
    alpha = 1
  ) => {
    wctx.clearRect(bx, by, bw, bh);
    for (const s of allStrokes) {
      if (s.points.length === 0) continue;
      const rPx = Math.max(2, radiusFn(s.radius * ppg));
      wctx.save();
      const cut = removes(s);
      wctx.globalCompositeOperation = cut ? 'destination-out' : 'source-over';
      wctx.lineCap = 'round';
      wctx.lineJoin = 'round';
      const col = cut ? '#000' : colorFn(s);
      wctx.fillStyle = col;
      wctx.strokeStyle = col;
      drawStrokeShape(
        wctx,
        s.points,
        rPx,
        ppg,
        s.shape ?? 'circle',
        s.shapeAngle ?? 0,
        s.rectRatio ?? 2.0
      );
      wctx.restore();
    }
    // Translucency is applied once to the whole pass, so overlapping strokes never stack it.
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.drawImage(wc, bx, by, bw, bh, bx, by, bw, bh);
    ctx.restore();
  };

  // Unified multi-pass water so overlapping strokes merge seamlessly
  renderWaterPass((r) => r + ppg * 0.18, () => 'rgb(26, 50, 56)', undefined, 0.55);
  renderWaterPass((r) => r + ppg * 0.06, (s) => s.shallowColor);
  renderWaterPass((r) => r * 0.94, () => 'rgb(218, 246, 252)', undefined, 0.26);
  renderWaterPass(
    (r) => r * 0.72,
    (s) => s.deepColor,
    (s) => Boolean(s.erase) || s.deep === false
  );
  // Reflections wait until the brush is lifted.
  if (!previewStroke) drawRipples(ctx, wc, allStrokes, ppg, [bx, by, bw, bh]);
}

// Light caustics laid only where there is water.
function drawRipples(
  ctx: CanvasRenderingContext2D,
  wc: HTMLCanvasElement,
  strokes: WaterStroke[],
  ppg: number,
  [x, y, w, h]: [number, number, number, number]
) {
  const wctx = wc.getContext('2d')!;
  wctx.clearRect(x, y, w, h);
  for (const s of strokes) {
    if (s.points.length === 0) continue;
    wctx.save();
    wctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    wctx.lineCap = 'round';
    wctx.lineJoin = 'round';
    wctx.fillStyle = wctx.strokeStyle = '#000';
    drawStrokeShape(wctx, s.points, s.radius * ppg, ppg, s.shape ?? 'circle', s.shapeAngle ?? 0, s.rectRatio ?? 2.0);
    wctx.restore();
  }
  const ripples = getRipplePattern(wctx, ppg / 128);
  if (!ripples) return;
  wctx.save();
  wctx.globalCompositeOperation = 'source-in';
  wctx.fillStyle = ripples;
  wctx.fillRect(x, y, w, h);
  wctx.restore();
  ctx.drawImage(wc, x, y, w, h, x, y, w, h);
}

function drawStrokeShape(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  radiusPx: number,
  ppg: number,
  shape: BrushShape = 'circle',
  angleDeg = 0,
  rectRatio = 2.0
) {
  if (shape === 'circle') {
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(points[0].x * ppg, points[0].y * ppg, radiusPx, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = radiusPx * 2;
      tracePolyline(ctx, points, ppg, true, false);
      ctx.stroke();
    }
    return;
  }

  const step = Math.max(2, radiusPx * 0.4);
  if (points.length === 1) {
    traceBrushShape(ctx, points[0].x * ppg, points[0].y * ppg, radiusPx, shape, angleDeg, rectRatio);
    ctx.fill();
  } else {
    for (let i = 0; i < points.length - 1; i++) {
      const ax = points[i].x * ppg;
      const ay = points[i].y * ppg;
      const cx = points[i + 1].x * ppg;
      const cy = points[i + 1].y * ppg;
      const dist = Math.hypot(cx - ax, cy - ay);
      const steps = Math.max(1, Math.ceil(dist / step));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        traceBrushShape(
          ctx,
          ax + (cx - ax) * t,
          ay + (cy - ay) * t,
          radiusPx,
          shape,
          angleDeg,
          rectRatio
        );
        ctx.fill();
      }
    }
  }
}

function drawRoomFloors(
  ctx: CanvasRenderingContext2D,
  rooms: RoomShape[],
  ppg: number
) {
  const texScale = ppg / 128;
  for (const room of rooms) {
    if (room.points.length < 3) continue;
    ctx.save();
    tracePolygon(ctx, room.points, ppg);
    ctx.clip();

    if (room.floorRotation) {
      const cx =
        (room.points.reduce((s, p) => s + p.x, 0) / room.points.length) * ppg;
      const cy =
        (room.points.reduce((s, p) => s + p.y, 0) / room.points.length) * ppg;
      ctx.translate(cx, cy);
      ctx.rotate((room.floorRotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    const pat = getTexturePattern(ctx, 'floor', room.floor, texScale);
    ctx.fillStyle = pat ?? '#826040';
    ctx.fill();

    if (room.floorTint) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = room.floorTint;
      ctx.globalAlpha = 0.35;
      ctx.fill();
    }

    // Inner ambient occlusion shadow along room perimeter (makes floors feel recessed inside walls!)
    if (room.wallStyle) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(10, 8, 6, 0.36)';
      ctx.lineWidth = Math.max(6, room.wallThickness * ppg * 1.9);
      ctx.lineJoin = 'round';
      tracePolygon(ctx, room.points, ppg);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawPaths(
  ctx: CanvasRenderingContext2D,
  paths: PathItem[],
  ppg: number
) {
  // Same-style paths share layers (all borders, then all fills) so crossings merge.
  // Recoloured paths only merge with paths of the same colour.
  const byStyle = new Map<string, PathItem[]>();
  // CyberGato streets of any kind join each other (see drawStreets), so they go first as a whole.
  const streets = new Map<string, PathItem[]>();
  for (const path of paths) {
    if (path.points.length < 2 || STREET_TIER[path.style] === undefined) continue;
    const key = path.tint ?? '';
    streets.set(key, [...(streets.get(key) ?? []), path]);
  }
  for (const group of streets.values()) {
    const tint = group[0].tint;
    if (!tint) drawStreets(ctx, group, ppg);
    else {
      const width = Math.max(...group.map((p) => p.width));
      const points = group.flatMap((p) => samplePath(p));
      drawTinted(ctx, tint, boxOf(points, ppg, width * ppg * 1.5 + ppg), (c) => drawStreets(c, group, ppg));
    }
  }
  for (const path of paths) {
    if (path.points.length < 2 || STREET_TIER[path.style] !== undefined) continue;
    const key = path.style + '|' + (path.tint ?? '');
    byStyle.set(key, [...(byStyle.get(key) ?? []), path]);
  }
  for (const group of byStyle.values()) {
    const paint = (c: CanvasRenderingContext2D) => {
      const layered = group.map((path) => pathLayers(c, path, ppg));
      const depth = Math.max(...layered.map((layers) => layers.length));
      for (let i = 0; i < depth; i++) {
        for (const layers of layered) layers[i]?.();
      }
    };
    const tint = group[0].tint;
    if (!tint) paint(ctx);
    else {
      const width = Math.max(...group.map((p) => p.width));
      const points = group.flatMap((p) => samplePath(p));
      drawTinted(ctx, tint, boxOf(points, ppg, width * ppg * 1.5 + ppg), paint);
    }
  }
}

let streetLayer: HTMLCanvasElement | null = null;

// Draws into a scratch bitmap over `box` (current drawing units), lets `cut` erase or keep parts
// of it, then lays it on `ctx`. Used to stop road markings at junctions.
function drawMasked(
  ctx: CanvasRenderingContext2D,
  box: { x0: number; y0: number; x1: number; y1: number },
  draw: (c: CanvasRenderingContext2D) => void,
  cut: (c: CanvasRenderingContext2D) => void
) {
  const t = ctx.getTransform();
  let scale = Math.min(4, Math.hypot(t.a, t.b) || 1);
  let w = Math.ceil((box.x1 - box.x0) * scale);
  let h = Math.ceil((box.y1 - box.y0) * scale);
  if (w < 1 || h < 1) return;
  const fit = Math.min(1, 4096 / Math.max(w, h));
  scale *= fit;
  w = Math.max(1, Math.ceil(w * fit));
  h = Math.max(1, Math.ceil(h * fit));
  streetLayer = getOffscreen(streetLayer, w, h);
  const c = streetLayer.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  c.setTransform(scale, 0, 0, scale, -box.x0 * scale, -box.y0 * scale);
  draw(c);
  cut(c);
  c.globalCompositeOperation = 'source-over';
  c.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(streetLayer, 0, 0, w, h, box.x0, box.y0, w / scale, h / scale);
}

// The ground a street covers, as a thick stroke (used to cut or keep markings).
function strokeStreetBody(c: CanvasRenderingContext2D, path: PathItem, line: Point[], ppg: number, grow = 1) {
  c.lineCap = path.fadeEnds ? 'round' : 'butt';
  c.lineJoin = 'round';
  c.lineWidth = path.width * ppg * streetBody(path.style) * grow;
  c.setLineDash([]);
  tracePolyline(c, line, ppg);
  c.stroke();
}

/**
 * CyberGato streets that cross or meet join into one clean junction: the ground of every street
 * is painted first, then each street's markings (edge lines, lanes, rails…) stop where another
 * street's ground starts. Pavements go under roads, and a road cutting a pavement gets a zebra.
 */
function drawStreets(ctx: CanvasRenderingContext2D, paths: PathItem[], ppg: number) {
  const lines = new Map(paths.map((p) => [p, samplePath(p)] as const));
  const boxes = new Map(paths.map((p) => [p, boxOf(lines.get(p)!, ppg, p.width * ppg * 0.8 + 2)] as const));
  const touch = (a: PathItem, b: PathItem) => {
    const A = boxes.get(a)!;
    const B = boxes.get(b)!;
    return A.x0 < B.x1 && B.x0 < A.x1 && A.y0 < B.y1 && B.y0 < A.y1;
  };
  for (const tier of [0, 1] as const) {
    const group = paths.filter((p) => STREET_TIER[p.style] === tier);
    if (!group.length) continue;
    // Ground: the steps of every street lined up by their last one, so all asphalt lands together.
    const layered = group.map((p) => pathLayers(ctx, p, ppg));
    const depth = Math.max(...layered.map((l) => l.base ?? l.length));
    for (let d = 0; d < depth; d++) {
      for (const l of layered) l[d - (depth - (l.base ?? l.length))]?.();
    }
    // Markings: stopped by the ground of the other streets they touch.
    group.forEach((path, i) => {
      const base = layered[i].base ?? layered[i].length;
      if (base >= layered[i].length) return;
      const others = group.filter((o) => o !== path && touch(o, path));
      // A road leaves its zebra crossings clear of lane lines.
      if (ZEBRA_ROADS.has(path.style)) {
        others.push(...paths.filter((o) => o.style === 'cy_sidewalk_path' && touch(o, path)));
      }
      if (!others.length) {
        for (const step of layered[i].slice(base)) step();
        return;
      }
      drawMasked(
        ctx,
        boxes.get(path)!,
        (c) => {
          for (const step of pathLayers(c, path, ppg).slice(base)) step();
        },
        (c) => {
          c.globalCompositeOperation = 'destination-out';
          c.strokeStyle = '#000';
          for (const o of others) strokeStreetBody(c, o, lines.get(o)!, ppg);
        }
      );
    });
  }
  // Zebra crossings where a road cuts a pavement.
  for (const walk of paths) {
    if (walk.style !== 'cy_sidewalk_path') continue;
    const roads = paths.filter((r) => ZEBRA_ROADS.has(r.style) && touch(r, walk));
    if (!roads.length) continue;
    const line = lines.get(walk)!;
    const stripes = spacedAlong(line, Math.max(0.12, walk.width * 0.22));
    for (const road of roads) drawMasked(
      ctx,
      boxes.get(walk)!,
      (c) => {
        c.strokeStyle = 'rgba(238,238,234,0.92)';
        c.lineCap = 'butt';
        c.lineWidth = walk.width * ppg * 0.11;
        c.beginPath();
        for (const { at, normal } of stripes) {
          c.moveTo((at.x - normal.x * walk.width * 0.42) * ppg, (at.y - normal.y * walk.width * 0.42) * ppg);
          c.lineTo((at.x + normal.x * walk.width * 0.42) * ppg, (at.y + normal.y * walk.width * 0.42) * ppg);
        }
        c.stroke();
      },
      (c) => {
        // Keep the stripes only on the road, a little in from its edges.
        c.globalCompositeOperation = 'destination-in';
        c.strokeStyle = '#000';
        strokeStreetBody(c, road, lines.get(road)!, ppg, 0.84);
      }
    );
  }
}

// Paint steps of one path, bottom to top. `base` (CyberGato streets) is how many of them are
// ground; the rest are markings.
function pathLayers(
  ctx: CanvasRenderingContext2D,
  path: PathItem,
  ppg: number
): (() => void)[] & { base?: number } {
  const w = path.width * ppg;
  const line = samplePath(path);
  const layers: (() => void)[] & { base?: number } = [];
  const paint = (
    style: string | CanvasPattern,
    width: number,
    dash: number[] = [],
    points: Point[] = line
  ) => {
    layers.push(() => {
      ctx.save();
      ctx.lineCap = path.fadeEnds ? 'round' : 'butt';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      tracePolyline(ctx, points, ppg);
      ctx.stroke();
      ctx.restore();
    });
  };

  // Decorations placed every `spacing` tiles; `rand` is stable between redraws.
  type Mark = ReturnType<typeof spacedAlong>[number];
  const marks = (spacing: number, draw: (mark: Mark, rand: number, index: number) => void) => {
    const list = spacedAlong(line, spacing);
    layers.push(() => {
      ctx.save();
      list.forEach((mark, i) => draw(mark, frac(Math.sin((i + 1) * 12.9898) * 43758.5453), i));
      ctx.restore();
    });
  };
  // Positions across the path are given as a fraction of its width.
  const spot = (at: Point, normal: Point, side: number) =>
    [(at.x + normal.x * side * path.width) * ppg, (at.y + normal.y * side * path.width) * ppg] as const;
  const across = (at: Point, normal: Point, from: number, to: number, color: string, thick: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w * thick;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(...spot(at, normal, from));
    ctx.lineTo(...spot(at, normal, to));
    ctx.stroke();
  };
  const dab = (at: Point, normal: Point, side: number, radius: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(...spot(at, normal, side), w * radius, 0, Math.PI * 2);
    ctx.fill();
  };
  const diamond = (at: Point, normal: Point, radius: number, color: string) => {
    const [x, y] = spot(at, normal, 0);
    const ax = normal.x * w * radius;
    const ay = normal.y * w * radius;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + ax, y + ay);
    ctx.lineTo(x - ay, y + ax);
    ctx.lineTo(x - ax, y - ay);
    ctx.lineTo(x + ay, y - ax);
    ctx.closePath();
    ctx.fill();
  };
  const rock = (at: Point, normal: Point, side: number, radius: number, color: string, rand: number) => {
    const [x, y] = spot(at, normal, side);
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * Math.PI * 2 + rand * 6;
      const d = w * radius * (0.7 + frac(rand * (k + 3) * 7.7) * 0.6);
      if (k === 0) ctx.moveTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
      else ctx.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,8,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  if (path.style.startsWith('cy_')) {
    cyberPathLayers({
      path, line, w, paint, marks, across, dab, offsetLine,
      base: () => {
        layers.base = layers.length;
      },
    });
  } else if (path.style === 'dirt_road') {
    const earth = getRoadPattern(ctx, ppg / 128) ?? '#96794f';
    paint('rgba(74, 56, 32, 0.22)', w * 1.34);
    paint('rgba(84, 64, 38, 0.4)', w * 1.16);
    // Ragged edges: small lobes of earth spilling over both sides.
    const lobes = spacedAlong(line, Math.max(0.07, path.width * 0.09));
    layers.push(() => {
      ctx.save();
      ctx.fillStyle = earth;
      ctx.beginPath();
      lobes.forEach(({ at, normal }, i) => {
        for (const side of [-1, 1]) {
          // Repeatable pseudo-random value, so edges stay put between redraws.
          const seed = Math.sin((i + 1) * 12.9898 + side * 4.1) * 43758.5453;
          const noise = seed - Math.floor(seed);
          const out = side * path.width * (0.445 + noise * 0.06);
          const x = (at.x + normal.x * out) * ppg;
          const y = (at.y + normal.y * out) * ppg;
          const radius = w * (0.03 + noise * noise * 0.075);
          ctx.moveTo(x + radius, y);
          ctx.arc(x, y, radius, 0, Math.PI * 2);
        }
      });
      ctx.fill();
      ctx.restore();
    });
    paint(earth, w);
    // Trodden middle and two wheel ruts
    paint('rgba(226, 196, 140, 0.13)', w * 0.62);
    for (const side of [-1, 1]) {
      const rut = offsetLine(line, side * path.width * 0.22);
      paint('rgba(66, 46, 24, 0.2)', w * 0.15, [], rut);
      paint('rgba(60, 40, 20, 0.24)', w * 0.06, [], rut);
    }
  } else if (path.style === 'cobble_path') {
    const pat = getTexturePattern(ctx, 'terrain', 'cobblestone', ppg / 140);
    paint('rgba(30,24,16,0.25)', w * 1.28);
    paint('#2f2a23', w * 1.12);
    // Kerb stones along both sides
    paint('#9a9284', w * 1.08, [w * 0.34, 2]);
    paint('#3a342b', w * 0.86);
    paint(pat ?? '#78746e', w * 0.8);
  } else if (path.style === 'wood_bridge') {
    paint('rgba(0,0,0,0.38)', w * 1.28);
    paint('#241406', w * 1.04);
    marks(0.22, ({ at, normal }, rand) => {
      across(at, normal, -0.5, 0.5, '#2a1708', 0.215);
      across(at, normal, -0.48, 0.48, pick(rand, ['#9a6b3c', '#885a30', '#a87846', '#7d522c']), 0.18);
      across(at, normal, -0.44, 0.44, 'rgba(255,225,180,0.16)', 0.03);
      for (const side of [-0.38, 0.38]) dab(at, normal, side, 0.022, '#2b2118');
    });
    for (const side of [-1, 1]) {
      const beam = offsetLine(line, side * path.width * 0.52);
      paint('#1d1005', w * 0.17, [], beam);
      paint('#6d4524', w * 0.11, [], beam);
      paint('#b1834f', w * 0.03, [], beam);
    }
  } else if (path.style === 'rope_bridge') {
    marks(0.3, ({ at, normal }, rand) => {
      const skew = (rand - 0.5) * 0.06;
      across(at, normal, -0.46 + skew, 0.46 + skew, '#26170a', 0.2);
      across(at, normal, -0.43 + skew, 0.43 + skew, pick(rand, ['#8d6a42', '#76552f', '#9c784c']), 0.15);
    });
    for (const side of [-1, 1]) {
      for (const [offset, width] of [[0.34, 0.05], [0.55, 0.1]]) {
        const rope = offsetLine(line, side * path.width * offset);
        paint('#2a1c0c', w * width + 2, [], rope);
        paint('#c2a069', w * width, [], rope);
        paint('#7d6038', w * width, [3, 4], rope);
      }
    }
    marks(1.2, ({ at, normal }) => {
      for (const side of [-0.55, 0.55]) {
        dab(at, normal, side, 0.11, '#231507');
        dab(at, normal, side, 0.07, '#8c6538');
      }
    });
  } else if (path.style === 'carpet_teal' || path.style === 'carpet_crimson') {
    const teal = path.style === 'carpet_teal';
    paint('rgba(0,0,0,0.3)', w * 1.12);
    paint(teal ? '#143c39' : '#40101a', w * 1.02);
    paint('#d9b45c', w * 0.94);
    paint(teal ? '#174a45' : '#561620', w * 0.84);
    paint('#d9b45c', w * 0.7);
    paint(teal ? '#2f7d74' : '#8f2833', w * 0.65);
    paint('rgba(255,255,255,0.06)', w * 0.5, [2, 3]);
    marks(0.75, ({ at, normal }) => {
      diamond(at, normal, 0.22, '#e2c06a');
      diamond(at, normal, 0.13, teal ? '#174a45' : '#561620');
      diamond(at, normal, 0.05, '#f6e2a4');
    });
  } else if (path.style === 'hedge') {
    paint('rgba(0,0,0,0.32)', w * 1.2);
    paint('#16301a', w);
    marks(0.1, ({ at, normal }, rand, i) => {
      for (let k = 0; k < 5; k++) {
        const r = frac(rand * (13 + k * 7) + i * 0.17);
        const side = frac(r * 9.7) - 0.5;
        dab(at, normal, side * 0.95, 0.07 + r * 0.05, pick(frac(r * 31), ['#2f6030', '#417a3a', '#528f45', '#27502a']));
      }
      if (rand > 0.9) dab(at, normal, rand * 3 - 2.85, 0.035, '#f1d4dd');
    });
  } else if (path.style === 'rail_tracks') {
    // Gravel bed, wooden sleepers, then two steel rails. Sizes follow the path width (in tiles).
    paint('#3d3933', w * 1.08);
    paint('#6a645a', w * 0.94);
    paint('#827b6f', w * 0.9, [2, 5]);
    const sleepers = spacedAlong(line, Math.max(0.28, path.width * 0.3));
    const half = path.width * 0.42;
    const sleeper = (color: string, thickness: number) => {
      layers.push(() => {
        ctx.save();
        ctx.lineCap = 'butt';
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        for (const { at, normal } of sleepers) {
          ctx.moveTo((at.x - normal.x * half) * ppg, (at.y - normal.y * half) * ppg);
          ctx.lineTo((at.x + normal.x * half) * ppg, (at.y + normal.y * half) * ppg);
        }
        ctx.stroke();
        ctx.restore();
      });
    };
    sleeper('#26180d', w * 0.17);
    sleeper('#6e4a2a', w * 0.12);
    const rails = [-1, 1].map((side) => offsetLine(line, side * path.width * 0.25));
    for (const [color, width] of [
      ['#1b1d21', 0.12],
      ['#7d8794', 0.075],
      ['#d5dbe3', 0.025],
    ] as const) {
      for (const rail of rails) paint(color, Math.max(1, w * width), [], rail);
    }
  } else if (path.style === 'stream_brook') {
    paint('rgba(52,40,22,0.35)', w * 1.42);
    paint('#6b5a3a', w * 1.22);
    paint('#a9c9c4', w * 1.04);
    paint('#3c93a8', w * 0.94);
    paint('#26748f', w * 0.68);
    paint('#1a5b78', w * 0.36);
    paint('rgba(214,245,250,0.55)', Math.max(1, w * 0.035), [w * 0.5, w * 0.7], offsetLine(line, path.width * 0.18));
    paint('rgba(214,245,250,0.4)', Math.max(1, w * 0.025), [w * 0.3, w * 0.9], offsetLine(line, -path.width * 0.24));
    marks(0.28, ({ at, normal }, rand) => {
      if (rand < 0.5) return;
      const side = rand < 0.75 ? -1 : 1;
      dab(at, normal, side * (0.55 + frac(rand * 17) * 0.1), 0.06 + frac(rand * 29) * 0.07, pick(frac(rand * 41), ['#8b8271', '#6d6656', '#a39a86']));
    });
  } else if (path.style === 'lava_stream') {
    paint('rgba(255,110,20,0.18)', w * 1.7);
    paint('#1c0d09', w * 1.32);
    paint('#4a1b0e', w * 1.14);
    paint('#c63a08', w * 0.92);
    paint('#f4720f', w * 0.68);
    paint('#ffb21f', w * 0.38);
    paint('#ffe478', w * 0.14, [w * 0.6, w * 0.35]);
    marks(0.17, ({ at, normal }, rand, i) => {
      // Floating crust and dark rocks along the banks
      const side = i % 2 ? -1 : 1;
      dab(at, normal, side * (0.57 + rand * 0.08), 0.08 + frac(rand * 23) * 0.07, pick(frac(rand * 5), ['#2b1712', '#3c2018', '#190c09']));
      if (rand > 0.72) dab(at, normal, frac(rand * 11) * 0.6 - 0.3, 0.05 + frac(rand * 7) * 0.06, 'rgba(58,20,10,0.85)');
      if (rand < 0.12) dab(at, normal, rand * 3 - 0.18, 0.05, '#fff2b0');
    });
  } else if (path.style === 'stone_wall_low') {
    const bends = [line[0], ...spacedAlong(line, 1.6).map((m) => m.at), line[line.length - 1]];
    layers.push(() => drawWallStroke(ctx, bends, false, 'rough_masonry', path.width * 0.8, ppg, true));
  } else if (
    path.style === 'fence_wood' ||
    path.style === 'fence_picket' ||
    path.style === 'fence_iron'
  ) {
    const isIron = path.style === 'fence_iron';
    const isPicket = path.style === 'fence_picket';
    const railW = Math.max(3, Math.min(w * 0.42, ppg * 0.22));
    // Ground shadow, outer dark stroke, rail core
    paint('rgba(0, 0, 0, 0.38)', railW + 5);
    paint(isIron ? '#12151c' : '#26160a', railW + 2.5);
    paint(isIron ? '#475569' : isPicket ? '#ded6c3' : '#8c5e35', railW);
    paint(isIron ? '#94a3b8' : isPicket ? '#fffaf0' : '#b98b58', Math.max(1, railW * 0.22));
    if (!isIron && !isPicket) paint('rgba(38,20,8,0.7)', Math.max(1, railW * 0.16), [11, 5]);
    if (isPicket || isIron) {
      marks(isIron ? 0.18 : 0.24, ({ at, normal }) => {
        if (isIron) {
          dab(at, normal, 0, 0.1, '#0f172a');
          dab(at, normal, 0, 0.055, '#cbd5e1');
        } else {
          across(at, normal, -0.28, 0.28, '#26160a', 0.17);
          across(at, normal, -0.24, 0.24, '#f5efe2', 0.12);
        }
      });
    }
    // Posts at piece ends and every ~1 tile, following the curve
    const postSize = Math.max(5, railW * 1.75);
    const drawPost = (px: number, py: number) => {
      ctx.fillStyle = isIron ? '#334155' : isPicket ? '#e7dfd0' : '#6e4726';
      ctx.strokeStyle = isIron ? '#0f172a' : '#241408';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      if (isIron) {
        ctx.arc(px, py, postSize * 0.55, 0, Math.PI * 2);
      } else {
        ctx.rect(px - postSize * 0.5, py - postSize * 0.5, postSize, postSize);
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isIron ? '#cbd5e1' : isPicket ? '#fffaf0' : '#c3996a';
      ctx.beginPath();
      ctx.arc(px - postSize * 0.1, py - postSize * 0.1, postSize * 0.18, 0, Math.PI * 2);
      ctx.fill();
    };
    layers.push(() => {
      ctx.save();
      for (const seg of pathSegments(path)) {
        const lengths = seg.slice(1).map((b, i) => Math.hypot(b.x - seg[i].x, b.y - seg[i].y));
        const total = lengths.reduce((sum, len) => sum + len, 0);
        const count = Math.max(1, Math.round(total));
        let piece = 0;
        let before = 0;
        for (let k = 0; k < count; k++) {
          const at = (total * k) / count;
          while (piece < lengths.length - 1 && before + lengths[piece] < at) {
            before += lengths[piece++];
          }
          const t = lengths[piece] ? (at - before) / lengths[piece] : 0;
          const a = seg[piece];
          const b = seg[piece + 1];
          drawPost((a.x + (b.x - a.x) * t) * ppg, (a.y + (b.y - a.y) * t) * ppg);
        }
      }
      const last = line[line.length - 1];
      drawPost(last.x * ppg, last.y * ppg);
      ctx.restore();
    });
  } else {
    // cliff_edge: a rocky drop, darker towards one side
    paint('rgba(0,0,0,0.3)', w * 0.9, [], offsetLine(line, path.width * 0.34));
    paint('#2a241e', w * 0.72);
    marks(0.14, ({ at, normal }, rand, i) => {
      for (let k = 0; k < 3; k++) {
        const r = frac(rand * (11 + k * 13) + i * 0.31);
        const side = -0.32 + k * 0.3 + (r - 0.5) * 0.18;
        const tones = k === 0 ? ['#a09482', '#8b8070'] : k === 1 ? ['#756a5c', '#675d50'] : ['#4b433a', '#3d362f'];
        rock(at, normal, side, 0.11 + r * 0.1, pick(frac(r * 19), tones), r);
      }
    });
  }

  return layers;
}

const pathThumbs = new Map<PathItem['style'], string>();

// Preview of a path style, drawn with the same code as the map.
export function getPathThumbnail(style: PathItem['style']): string {
  let url = pathThumbs.get(style);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#4c633c';
    ctx.fillRect(0, 0, 64, 64);
    const points = [{ x: -0.5, y: 0.5 }, { x: 1.5, y: 0.5 }];
    drawPaths(
      ctx,
      [{ id: 'thumb', points, style, width: 0.7, smooth: false, fadeEnds: false }],
      64
    );
    url = canvas.toDataURL('image/png');
    pathThumbs.set(style, url);
  }
  return url;
}

const structureThumbs = new Map<string, string>();

function thumbnail(key: string, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
  let url = structureThumbs.get(key);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 80;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = getTexturePattern(ctx, 'floor', 'wood_planks', 0.5) ?? '#826040';
    ctx.fillRect(0, 0, 80, 80);
    draw(ctx, 80);
    url = canvas.toDataURL('image/png');
    structureThumbs.set(key, url);
  }
  return url;
}

// Previews drawn with the same code as the map, so they match what gets placed.
export function getWallThumbnail(style: WallPolyline['style']): string {
  return thumbnail(`wall:${style}`, (ctx, size) => {
    const points = [{ x: -0.5, y: 0.5 }, { x: 1.5, y: 0.5 }];
    drawWallStroke(ctx, points, false, style, 0.42, size, true);
  });
}

export function getPortalThumbnail(kind: PortalItem['kind']): string {
  return thumbnail(`portal:${kind}`, (ctx, size) => {
    // A stretch of wall with the door or window set into it, zoomed in on the opening.
    drawWallStroke(ctx, [{ x: -0.5, y: 0.5 }, { x: 0.08, y: 0.5 }], false, 'stone_hewn', 0.26, size, false);
    drawWallStroke(ctx, [{ x: 0.92, y: 0.5 }, { x: 1.5, y: 0.5 }], false, 'stone_hewn', 0.26, size, false);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(1.6, 1.6);
    ctx.translate(-size / 4, -size / 4);
    drawPortals(
      ctx,
      [{ id: 'thumb', x: 0.5, y: 0.5, angle: 0, width: 0.9, kind, open: false, blocksLight: true }],
      size / 2
    );
    ctx.restore();
  });
}

// Copies of a sprite at half, quarter… size: drawing a big sprite small is slow and grainy, so
// each object is drawn from the smallest copy still at least as large as it appears on screen.
const spriteLevels = new WeakMap<object, CanvasImageSource[]>();

function spriteForSize(src: HTMLCanvasElement | HTMLImageElement, devW: number): CanvasImageSource {
  const srcW = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
  const srcH = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
  if (devW * 2 > srcW || srcW < 32) return src;
  let levels = spriteLevels.get(src);
  if (!levels) spriteLevels.set(src, (levels = [src]));
  let i = 0;
  let w = srcW;
  let h = srcH;
  while (w / 2 >= devW && w >= 32) {
    w = Math.max(1, Math.round(w / 2));
    h = Math.max(1, Math.round(h / 2));
    i++;
    if (!levels[i]) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(levels[i - 1], 0, 0, w, h);
      levels[i] = c;
    }
  }
  return levels[i];
}

// Soft drop shadow of a sprite, blurred once and reused (canvas shadows blur on every draw).
// `pad` is the margin around the sprite, in sprite pixels.
const bakedShadows = new WeakMap<object, Map<number, { canvas: HTMLCanvasElement; pad: number }>>();

function shadowOf(src: HTMLCanvasElement | HTMLImageElement, blur: number) {
  let byBlur = bakedShadows.get(src);
  if (!byBlur) bakedShadows.set(src, (byBlur = new Map()));
  let baked = byBlur.get(blur);
  if (!baked) {
    const srcW = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
    const srcH = src instanceof HTMLImageElement ? src.naturalHeight : src.height;
    const pad = Math.ceil(blur * 1.2) + 2;
    const canvas = document.createElement('canvas');
    canvas.width = srcW + pad * 2;
    canvas.height = srcH + pad * 2;
    const g = canvas.getContext('2d')!;
    // Only the shadow lands on the canvas: the sprite itself is drawn off to the left.
    g.shadowColor = 'rgba(0, 0, 0, 0.52)';
    g.shadowBlur = blur;
    g.shadowOffsetX = canvas.width;
    g.drawImage(src, pad - canvas.width, pad);
    baked = { canvas, pad };
    byBlur.set(blur, baked);
  }
  return baked;
}

function drawObjectsLayer(
  ctx: CanvasRenderingContext2D,
  objects: MapObject[],
  layer: MapObject['layer'],
  ppg: number,
  drawShadows: boolean,
  customAssets: CustomAsset[],
  onAssetLoaded?: () => void
) {
  const toScreen = ctx.getTransform();
  const scaleDev = Math.hypot(toScreen.a, toScreen.b) || 1;
  for (const obj of objects) {
    if (obj.layer !== layer) continue;
    const def = getPropDefinition(obj.propId, customAssets);
    if (!def) continue;

    const w = def.widthTiles * ppg * Math.abs(obj.scaleX);
    const h = def.heightTiles * ppg * Math.abs(obj.scaleY);

    // Off-screen objects cost nothing (shadows reach about half a tile further).
    const centre = toScreen.transformPoint({ x: obj.x * ppg, y: obj.y * ppg });
    const reach = (Math.hypot(w, h) / 2 + ppg * 0.5) * Math.hypot(toScreen.a, toScreen.b);
    if (
      centre.x < -reach ||
      centre.y < -reach ||
      centre.x > ctx.canvas.width + reach ||
      centre.y > ctx.canvas.height + reach
    ) {
      continue;
    }

    ctx.save();
    ctx.translate(obj.x * ppg, obj.y * ppg);
    ctx.rotate(obj.rotation);
    ctx.scale(obj.scaleX < 0 ? -1 : 1, obj.scaleY < 0 ? -1 : 1);
    ctx.globalAlpha = obj.opacity;

    let drawSource: HTMLCanvasElement | HTMLImageElement | null = null;
    if (obj.propId.startsWith('custom:')) {
      const cid = obj.propId.slice('custom:'.length);
      const asset = customAssets.find((a) => a.id === cid);
      if (asset) {
        const img = getCustomImage(asset, onAssetLoaded);
        if (img.complete && img.naturalWidth > 0) {
          drawSource = img;
        }
      }
    } else {
      drawSource = getPropSprite(obj.propId);
    }

    if (drawSource) {
      const src = obj.tint ? tintedSprite(drawSource, obj.tint) : drawSource;
      const srcW = src instanceof HTMLImageElement ? src.naturalWidth : src.width;
      if (drawShadows && obj.castShadow && srcW > 0) {
        // Same look as a canvas shadow: blur of about 0.14 tiles, cast down-right whatever the
        // object's rotation, so the offset is turned back into the object's own frame.
        const blur = Math.max(2, Math.round((0.14 * srcW) / Math.max(0.1, def.widthTiles)));
        const { canvas: shadow, pad } = shadowOf(src, blur);
        const off = Math.max(3 / scaleDev, ppg * 0.09 * (obj.shadowOffset || 1));
        const cos = Math.cos(obj.rotation);
        const sin = Math.sin(obj.rotation);
        const lx = (off * cos + off * 1.2 * sin) * (obj.scaleX < 0 ? -1 : 1);
        const ly = (-off * sin + off * 1.2 * cos) * (obj.scaleY < 0 ? -1 : 1);
        const k = w / srcW;
        const sw = w + pad * 2 * k;
        const sh = h + pad * 2 * (h / (src instanceof HTMLImageElement ? src.naturalHeight : src.height));
        ctx.drawImage(spriteForSize(shadow, sw * scaleDev), -sw / 2 + lx, -sh / 2 + ly, sw, sh);
      }
      ctx.drawImage(spriteForSize(src, w * scaleDev), -w / 2, -h / 2, w, h);
    }

    ctx.restore();
  }
}

function drawRoofs(
  ctx: CanvasRenderingContext2D,
  level: MapLevel,
  ppg: number,
  drawShadows: boolean
) {
  for (const roof of level.roofs) {
    if (roof.points.length < 3) continue;
    if (roof.tint) drawTinted(ctx, roof.tint, boxOf(roof.points, ppg, ppg * 1.2), (c) => drawRoof(c, roof, ppg, drawShadows));
    else drawRoof(ctx, roof, ppg, drawShadows);
  }
}

function drawRoof(ctx: CanvasRenderingContext2D, roof: RoofShape, ppg: number, drawShadows: boolean) {
  const texScale = ppg / 128;
  {
    ctx.save();
    ctx.globalAlpha = roof.opacity;

    if (drawShadows) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = ppg * 0.45;
      ctx.shadowOffsetX = ppg * 0.25;
      ctx.shadowOffsetY = ppg * 0.35;
      ctx.fillStyle = '#000';
      tracePolygon(ctx, roof.points, ppg);
      ctx.fill();
      ctx.restore();
    }

    tracePolygon(ctx, roof.points, ppg);
    ctx.clip();

    const pat = getTexturePattern(ctx, 'roof', roof.style, texScale);
    ctx.fillStyle = pat ?? '#3e5468';
    ctx.fill();

    // Pitched ridge highlight across bounding box center
    const xs = roof.points.map((p) => p.x * ppg);
    const ys = roof.points.map((p) => p.y * ppg);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const grad = ctx.createLinearGradient(minX, minY, maxX, maxY);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.02)');
    grad.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

    // Ridge beam line
    ctx.strokeStyle = 'rgba(20,25,30,0.65)';
    ctx.lineWidth = Math.max(3, ppg * 0.08);
    ctx.beginPath();
    if (maxX - minX >= maxY - minY) {
      ctx.moveTo(minX, cy);
      ctx.lineTo(maxX, cy);
    } else {
      ctx.moveTo(cx, minY);
      ctx.lineTo(cx, maxY);
    }
    ctx.stroke();

    ctx.restore();

    // Roof eaves outline
    ctx.save();
    ctx.globalAlpha = roof.opacity;
    ctx.strokeStyle = '#181c22';
    ctx.lineWidth = 2.5;
    tracePolygon(ctx, roof.points, ppg);
    ctx.stroke();
    ctx.restore();
  }
}

function drawLighting(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  level: MapLevel,
  ppg: number,
  maxSize?: number,
  quality: 'full' | 'simple' = 'full'
) {
  const objectLights = level.objects
    .filter((o) => o.light?.enabled)
    .map((o) => ({
      id: `obj_${o.id}`,
      x: o.x,
      y: o.y,
      color: o.light!.color,
      radius: o.light!.radius,
      intensity: o.light!.intensity,
      castShadows: o.light!.castShadows,
    }));

  const allLights = [...level.lights, ...objectLights];
  if (!doc.ambient.enabled && allLights.length === 0) return;

  const mapW = Math.max(1, Math.round(doc.width * ppg));
  const mapH = Math.max(1, Math.round(doc.height * ppg));
  // Light is soft, so in the editor its bitmap has a fixed size whatever the zoom: zooming
  // stretches it instead of rebuilding it.
  const lightPpg = maxSize ? Math.min(48, maxSize / Math.max(doc.width, doc.height)) : ppg;
  const lightW = Math.max(1, Math.round(doc.width * lightPpg));
  const lightH = Math.max(1, Math.round(doc.height * lightPpg));
  const key = [
    level.rooms,
    level.walls,
    level.portals,
    lightW,
    lightH,
    quality,
    JSON.stringify([allLights, doc.ambient, doc.width, doc.height]),
  ];
  if (!lightCanvas || !bloomCanvas || key.some((value, i) => value !== lightKey[i])) {
    lightKey = key;
    buildLightmaps(doc, level, allLights, lightPpg, lightW, lightH, quality);
  }

  // Multiply lightmap over the scene for rich shadows & warm pools of light,
  // then a soft warm bloom on top for glowing torches and braziers.
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(lightCanvas!, 0, 0, mapW, mapH);
  if (quality === 'full') {
    ctx.globalCompositeOperation = 'screen';
    ctx.drawImage(bloomCanvas!, 0, 0, mapW, mapH);
  }
  ctx.restore();
}

let bloomCanvas: HTMLCanvasElement | null = null;
let lightKey: unknown[] = [];

function buildLightmaps(
  doc: MapDocument,
  level: MapLevel,
  allLights: MapLevel['lights'],
  ppg: number,
  lightW: number,
  lightH: number,
  quality: 'full' | 'simple' = 'full'
) {
  const mapW = Math.max(1, Math.round(doc.width * ppg));
  const mapH = Math.max(1, Math.round(doc.height * ppg));
  lightCanvas = getOffscreen(lightCanvas, lightW, lightH);
  bloomCanvas = getOffscreen(bloomCanvas, lightW, lightH);
  const lctx = lightCanvas.getContext('2d')!;
  lctx.setTransform(lightW / mapW, 0, 0, lightH / mapH, 0, 0);

  const ambRgb = hexToRgb(doc.ambient.color);
  // Ambient brightness: intensity 1 = bright daylight, 0 = dark night
  const ambIntensity = Math.max(0.05, Math.min(1, doc.ambient.intensity));
  const baseR = Math.round(ambRgb.r * ambIntensity);
  const baseG = Math.round(ambRgb.g * ambIntensity);
  const baseB = Math.round(ambRgb.b * ambIntensity);

  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
  lctx.fillRect(0, 0, mapW, mapH);

  const strictWalls = doc.ambient.strictWallBlocking ?? true;
  const occluders = getCachedOccluders(level);

  // Additive light accumulation onto lightmap
  lctx.globalCompositeOperation = 'lighter';

  const lightPolys: (Point[] | null)[] = [];

  for (const light of allLights) {
    const rgb = hexToRgb(light.color);
    const rPx = light.radius * ppg;
    const lx = light.x * ppg;
    const ly = light.y * ppg;

    let poly: Point[] | null = null;
    if (quality === 'full' && (strictWalls || light.castShadows) && occluders.length > 0) {
      poly = getCachedVisibilityPolygon(light, occluders);
    }
    lightPolys.push(poly);

    lctx.save();
    if (poly && poly.length >= 3) {
      tracePolygon(lctx, poly, ppg);
      lctx.clip();
    }

    const grad = lctx.createRadialGradient(lx, ly, rPx * 0.04, lx, ly, rPx);
    const peak = Math.min(1, 0.85 * light.intensity);
    const mid = Math.min(1, 0.42 * light.intensity);
    grad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${peak})`);
    grad.addColorStop(0.45, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${mid})`);
    grad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);

    lctx.fillStyle = grad;
    lctx.beginPath();
    lctx.arc(lx, ly, rPx, 0, Math.PI * 2);
    lctx.fill();
    lctx.restore();
  }

  if (quality === 'simple') return; // no glow in the simple mode

  // Bloom pass (clipped to walls when strictWalls is on)
  const ctx = bloomCanvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, lightW, lightH);
  ctx.setTransform(lightW / mapW, 0, 0, lightH / mapH, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  allLights.forEach((light, idx) => {
    const poly = lightPolys[idx];
    const rgb = hexToRgb(light.color);
    const rPx = light.radius * ppg * 0.55;
    const lx = light.x * ppg;
    const ly = light.y * ppg;
    ctx.save();
    if (strictWalls && poly && poly.length >= 3) {
      tracePolygon(ctx, poly, ppg);
      ctx.clip();
    }
    const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, rPx);
    grad.addColorStop(0, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${Math.min(0.42, 0.25 * light.intensity)})`);
    grad.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, rPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  ppg: number
) {
  if (!doc.grid.visible) return;
  const mapW = doc.width * ppg;
  const mapH = doc.height * ppg;

  ctx.save();
  ctx.strokeStyle = doc.grid.color;
  ctx.globalAlpha = doc.grid.opacity;
  ctx.lineWidth = 1;

  if (doc.grid.type === 'square') {
    ctx.beginPath();
    for (let x = 0; x <= doc.width; x++) {
      const px = Math.round(x * ppg) + 0.5;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, mapH);
    }
    for (let y = 0; y <= doc.height; y++) {
      const py = Math.round(y * ppg) + 0.5;
      ctx.moveTo(0, py);
      ctx.lineTo(mapW, py);
    }
    ctx.stroke();
  } else {
    // Pointy-top hex grid
    const r = ppg * 0.577;
    const hexW = Math.sqrt(3) * r;
    const hexH = 1.5 * r;
    ctx.beginPath();
    for (let row = 0; row * hexH <= mapH + r; row++) {
      for (let col = 0; col * hexW <= mapW + hexW; col++) {
        const cx = col * hexW + (row % 2 === 1 ? hexW / 2 : 0);
        const cy = row * hexH;
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 180) * (60 * i - 30);
          const vx = cx + r * Math.cos(a);
          const vy = cy + r * Math.sin(a);
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawSelectionAndHandles(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  level: MapLevel,
  ppg: number,
  selection: SelectionRef | null | undefined,
  selectedItems: SelectionRef[] | undefined,
  showLightHandles: boolean | undefined
) {
  const items =
    selectedItems && selectedItems.length > 0
      ? selectedItems
      : selection
        ? [selection]
        : [];
  const isSelected = (kind: SelectionRef['kind'], id: string) =>
    items.some((it) => it.kind === kind && it.id === id);

  if (showLightHandles) {
    for (const light of level.lights) {
      const isSel = isSelected('light', light.id);
      const lx = light.x * ppg;
      const ly = light.y * ppg;
      ctx.save();
      if (isSel) {
        ctx.strokeStyle = 'rgba(232, 159, 75, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(lx, ly, light.radius * ppg, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = light.color;
      ctx.strokeStyle = isSel ? '#ffffff' : '#181a20';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly, isSel ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  for (const sel of items) {
    ctx.save();
    ctx.strokeStyle = '#f0a848';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);

    if (sel.kind === 'object') {
      const obj = level.objects.find((o) => o.id === sel.id);
      if (obj) {
        const def = getPropDefinition(obj.propId, doc.customAssets);
        const w = (def?.widthTiles ?? 1) * ppg * Math.abs(obj.scaleX);
        const h = (def?.heightTiles ?? 1) * ppg * Math.abs(obj.scaleY);
        ctx.translate(obj.x * ppg, obj.y * ppg);
        ctx.rotate(obj.rotation);
        ctx.strokeRect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6);
        if (items.length === 1) {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(0, -h / 2 - 3);
          ctx.lineTo(0, -h / 2 - 18);
          ctx.stroke();
          ctx.fillStyle = '#f0a848';
          ctx.beginPath();
          ctx.arc(0, -h / 2 - 18, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (sel.kind === 'portal') {
      const p = level.portals.find((it) => it.id === sel.id);
      if (p) {
        ctx.translate(p.x * ppg, p.y * ppg);
        ctx.rotate(p.angle);
        ctx.strokeRect((-p.width * ppg) / 2 - 4, -ppg * 0.25, p.width * ppg + 8, ppg * 0.5);
      }
    } else if (sel.kind === 'room') {
      const r = level.rooms.find((it) => it.id === sel.id);
      if (r) {
        tracePolygon(ctx, r.points, ppg);
        ctx.stroke();
      }
    } else if (sel.kind === 'wall') {
      const w = level.walls.find((it) => it.id === sel.id);
      if (w) {
        tracePolyline(ctx, w.points, ppg, false, w.closed);
        ctx.stroke();
      }
    } else if (sel.kind === 'path') {
      const p = level.paths.find((it) => it.id === sel.id);
      if (p) {
        tracePolyline(ctx, samplePath(p), ppg);
        ctx.stroke();
        if (!p.smooth && items.length === 1) {
          ctx.setLineDash([]);
          ctx.fillStyle = '#f0a848';
          ctx.strokeStyle = '#ffffff';
          for (const h of bendHandles(p)) {
            ctx.beginPath();
            ctx.arc(h.x * ppg, h.y * ppg, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
    } else if (sel.kind === 'roof') {
      const r = level.roofs.find((it) => it.id === sel.id);
      if (r) {
        tracePolygon(ctx, r.points, ppg);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

function drawWalls(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  level: MapLevel,
  ppg: number
) {
  const wall = (points: Point[], closed: boolean, style: WallPolyline['style'], thickness: number, shadows: boolean, tint?: string) => {
    const paint = (c: CanvasRenderingContext2D) => drawWallStroke(c, points, closed, style, thickness, ppg, shadows);
    if (tint) drawTinted(ctx, tint, boxOf(points, ppg, thickness * ppg * 2 + ppg), paint);
    else paint(ctx);
  };
  for (const room of level.rooms) {
    if (!room.wallStyle || room.points.length < 3) continue;
    wall(room.points, true, room.wallStyle, room.wallThickness, doc.layers.shadows && room.castShadows, room.wallTint);
  }
  for (const w of level.walls) {
    wall(w.points, w.closed, w.style, w.thickness, doc.layers.shadows && w.castShadows, w.tint);
  }
}

let wallCacheCanvas: HTMLCanvasElement | null = null;
let wallCacheKey: unknown[] = [];

// Walls only change when they are edited, so panning or moving things reuses their bitmap.
function drawCachedWalls(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  level: MapLevel,
  ppg: number,
  maxSize: number
) {
  if (level.walls.length === 0 && !level.rooms.some((r) => r.wallStyle)) return;
  const longest = Math.max(doc.width, doc.height);
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  const wallPpg = Math.min(ppg * dpr, (maxSize * 1.25) / longest);
  const cw = Math.max(1, Math.round(doc.width * wallPpg));
  const ch = Math.max(1, Math.round(doc.height * wallPpg));
  const key = [level.id, doc.width, doc.height, level.rooms, level.walls, doc.layers.shadows, wallPpg];
  if (!wallCacheCanvas || key.some((value, i) => value !== wallCacheKey[i])) {
    wallCacheCanvas = getOffscreen(wallCacheCanvas, cw, ch);
    const wctx = wallCacheCanvas.getContext('2d')!;
    wctx.clearRect(0, 0, cw, ch);
    drawWalls(wctx, doc, level, wallPpg);
    wallCacheKey = key;
  }
  ctx.drawImage(wallCacheCanvas, 0, 0, doc.width * ppg, doc.height * ppg);
}

export function renderMapScene(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  options: RenderOptions
) {
  const level =
    doc.levels.find((l) => l.id === doc.activeLevelId) ?? doc.levels[0];
  if (!level) return;

  const { ppg } = options;
  const shadows = doc.layers.shadows && options.objectShadows !== false;
  const mapW = doc.width * ppg;
  const mapH = doc.height * ppg;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, mapW, mapH);
  ctx.clip();

  // 1 & 2. Terrain and water, each in its own cached bitmap (a size cap keeps them from
  // growing with the zoom). Painting water therefore never redraws the terrain.
  const limit = options.maxLayerSize;
  const longest = Math.max(doc.width, doc.height);
  const layerPpg = limit ? Math.min(ppg, limit / longest) : ppg;
  const cacheW = Math.max(1, Math.round(doc.width * layerPpg));
  const cacheH = Math.max(1, Math.round(doc.height * layerPpg));
  const waterPreview = options.previewWaterStroke ?? null;
  const cached = Boolean(limit) || (cacheW <= 4096 && cacheH <= 4096);

  if (!doc.layers.terrain) {
    ctx.fillStyle = '#1d2027';
    ctx.fillRect(0, 0, mapW, mapH);
  } else if (cached) {
    const valid =
      terrainCacheCanvas &&
      terrainCacheState &&
      terrainCacheState.levelId === level.id &&
      terrainCacheState.width === doc.width &&
      terrainCacheState.height === doc.height &&
      Math.abs(terrainCacheState.ppg - layerPpg) < 0.001 &&
      terrainCacheState.terrainBase === level.terrainBase &&
      terrainCacheState.terrainStrokes === level.terrainStrokes &&
      terrainCacheState.showTerrain === doc.layers.terrain &&
      (terrainCacheState.epoch === null || terrainCacheState.epoch === getTextureEpoch());
    if (!valid) {
      const tc = getOffscreen(terrainCacheCanvas, cacheW, cacheH);
      terrainCacheCanvas = tc;
      const tctx = tc.getContext('2d')!;
      tctx.clearRect(0, 0, cacheW, cacheH);
      const serves = getPlaceholderServes();
      drawTerrain(tctx, doc, level, layerPpg, null);
      terrainCacheState = {
        epoch: getPlaceholderServes() !== serves ? getTextureEpoch() : null,
        levelId: level.id,
        width: doc.width,
        height: doc.height,
        ppg: layerPpg,
        terrainBase: level.terrainBase,
        terrainStrokes: level.terrainStrokes,
        showTerrain: doc.layers.terrain,
      };
    }
    ctx.drawImage(terrainCacheCanvas!, 0, 0, mapW, mapH);
    if (options.previewTerrainStroke) {
      drawTerrainStrokeFeathered(ctx, options.previewTerrainStroke, mapW, mapH, ppg, ppg / 128);
    }
  } else {
    drawTerrain(ctx, doc, level, ppg, options.previewTerrainStroke);
  }

  if (doc.layers.water && (level.waterStrokes.length > 0 || waterPreview)) {
    if (!limit) {
      drawWater(ctx, doc, level, ppg, waterPreview);
    } else {
      // Water is soft, so it needs fewer pixels, and fewer still while the brush is moving.
      const waterPpg = Math.min(ppg, (limit * (waterPreview ? 0.375 : 0.625)) / longest);
      const valid =
        !waterPreview &&
        waterCacheState &&
        waterCacheState.levelId === level.id &&
        waterCacheState.width === doc.width &&
        waterCacheState.height === doc.height &&
        Math.abs(waterCacheState.ppg - waterPpg) < 0.001 &&
        waterCacheState.strokes === level.waterStrokes &&
        (waterCacheState.epoch === null || waterCacheState.epoch === getTextureEpoch());
      if (!valid) {
        const w = Math.max(1, Math.round(doc.width * waterPpg));
        const h = Math.max(1, Math.round(doc.height * waterPpg));
        waterCacheCanvas = getOffscreen(waterCacheCanvas, w, h);
        const wctx = waterCacheCanvas.getContext('2d')!;
        wctx.clearRect(0, 0, w, h);
        const serves = getPlaceholderServes();
        drawWater(wctx, doc, level, waterPpg, waterPreview);
        const epoch = getPlaceholderServes() !== serves ? getTextureEpoch() : null;
        // A bitmap holding a half-painted stroke is never reused.
        waterCacheState = waterPreview
          ? null
          : {
              levelId: level.id,
              width: doc.width,
              height: doc.height,
              ppg: waterPpg,
              strokes: level.waterStrokes,
              epoch,
            };
      }
      ctx.drawImage(waterCacheCanvas!, 0, 0, mapW, mapH);
    }
  }

  // 3. Objects below floor
  if (doc.layers.objects) {
    drawObjectsLayer(
      ctx,
      level.objects,
      'below_floor',
      ppg,
      shadows,
      doc.customAssets,
      options.onAssetLoaded
    );
  }

  // 4. Room Floors
  if (doc.layers.floors) {
    drawRoomFloors(ctx, level.rooms, ppg);
  }

  // 5. Paths
  if (doc.layers.paths) {
    drawPaths(ctx, level.paths, ppg);
  }

  // 6. Objects above floor (rugs first, then furniture/props)
  if (doc.layers.objects) {
    const rugs = level.objects.filter(
      (o) => o.layer === 'above_floor' && o.propId.startsWith('rug_')
    );
    const props = level.objects.filter(
      (o) => o.layer === 'above_floor' && !o.propId.startsWith('rug_')
    );
    drawObjectsLayer(ctx, rugs, 'above_floor', ppg, false, doc.customAssets, options.onAssetLoaded);
    drawObjectsLayer(
      ctx,
      props,
      'above_floor',
      ppg,
      shadows,
      doc.customAssets,
      options.onAssetLoaded
    );
  }

  // 7. Walls (from rooms + freeform walls)
  if (doc.layers.walls) {
    if (limit) drawCachedWalls(ctx, doc, level, ppg, limit);
    else drawWalls(ctx, doc, level, ppg);
  }

  // 8. Portals (doors & windows)
  if (doc.layers.portals) {
    drawPortals(ctx, level.portals.filter((p) => !p.tint), ppg);
    for (const p of level.portals) {
      if (!p.tint) continue;
      const r = (p.width / 2 + 1) * ppg;
      drawTinted(ctx, p.tint, { x0: p.x * ppg - r, y0: p.y * ppg - r, x1: p.x * ppg + r, y1: p.y * ppg + r }, (c) => drawPortals(c, [p], ppg));
    }
  }

  // 9. Objects above walls (trees, canopies, torches)
  if (doc.layers.objects) {
    drawObjectsLayer(
      ctx,
      level.objects,
      'above_walls',
      ppg,
      shadows,
      doc.customAssets,
      options.onAssetLoaded
    );
  }

  // 10. Roofs & Roof objects
  if (doc.layers.roofs) {
    drawRoofs(ctx, level, ppg, shadows);
    if (doc.layers.objects) {
      drawObjectsLayer(
        ctx,
        level.objects,
        'roof',
        ppg,
        shadows,
        doc.customAssets,
        options.onAssetLoaded
      );
    }
  }

  // 11. Dynamic Lighting & Ambient Shadows
  if ((options.showLighting ?? true) && doc.layers.lighting) {
    drawLighting(ctx, doc, level, ppg, limit && limit / 2, options.lightQuality ?? 'full');
  }

  // 12. Grid
  if ((options.showGrid ?? true) && doc.layers.grid) {
    drawGrid(ctx, doc, ppg);
  }

  // 13. Selection & Light Handles (editor only)
  if (options.overlay !== false) drawEditorOverlay(ctx, doc, options);

  ctx.restore();
}

export function drawEditorOverlay(
  ctx: CanvasRenderingContext2D,
  doc: MapDocument,
  options: RenderOptions
) {
  const level =
    doc.levels.find((l) => l.id === doc.activeLevelId) ?? doc.levels[0];
  if (!level) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, doc.width * options.ppg, doc.height * options.ppg);
  ctx.clip();
  drawSelectionAndHandles(
    ctx,
    doc,
    level,
    options.ppg,
    options.selection,
    options.selectedItems,
    options.showLightHandles
  );
  ctx.restore();
}

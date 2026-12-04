// Paints the procedural textures. Runs on the page or inside the texture worker (OffscreenCanvas),
// so it only uses the 2D canvas API.
import { paintRipples, paintSurface, SURFACE_SIZE, tileNoise } from './surfaces';
import { CYBER_SURFACES } from './cyber/surfaces';

export type TextureKind = 'terrain' | 'floor' | 'roof' | 'road' | 'ripples';
export const TEXTURE_SIZE = SURFACE_SIZE;

// Deterministic PRNG for repeatable procedural textures
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Seamless packed earth with soil patches, grain and half-buried pebbles.
function paintRoad(ctx: CanvasRenderingContext2D) {
  const size = TEXTURE_SIZE;
  const rand = mulberry32(4271);
  const patches = tileNoise(rand, size, 5);
  const clumps = tileNoise(rand, size, 20);
  const grain = tileNoise(rand, size, 112);
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const mix = patches(x, y);
      const shade = (clumps(x, y) - 0.5) * 30 + (grain(x, y) - 0.5) * 34;
      const o = (y * size + x) * 4;
      image.data[o] = 128 + mix * 34 + shade;
      image.data[o + 1] = 101 + mix * 29 + shade * 0.9;
      image.data[o + 2] = 67 + mix * 22 + shade * 0.7;
      image.data[o + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);

  for (let i = 0; i < 150; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * rand() * 5;
    const tilt = rand() * Math.PI;
    const tone = 112 + Math.floor(rand() * 55);
    // Repeat at the borders so pebbles cross the tile edge without being cut.
    for (let dx = -size; dx <= size; dx += size) {
      for (let dy = -size; dy <= size; dy += size) {
        const pebble = (ox: number, oy: number, grow: number, color: string) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(x + dx + ox, y + dy + oy, r * grow, r * 0.75 * grow, tilt, 0, Math.PI * 2);
          ctx.fill();
        };
        pebble(1, 1.4, 1.1, 'rgba(45, 30, 15, 0.4)');
        pebble(0, 0, 1, `rgb(${tone + 12},${tone},${tone - 22})`);
        pebble(-r * 0.25, -r * 0.25, 0.45, 'rgba(255, 240, 210, 0.28)');
      }
    }
  }
}

export function paintTexture(ctx: CanvasRenderingContext2D, kind: TextureKind, id: string) {
  if (kind === 'road') return paintRoad(ctx);
  if (kind === 'ripples') return paintRipples(ctx, mulberry32(913));
  const rand = mulberry32(id.split('').reduce((acc, c) => acc * 31 + c.charCodeAt(0), 17));
  const cyber = CYBER_SURFACES[id];
  if (cyber) cyber(ctx, rand);
  else paintSurface(ctx, kind, id, rand);
}

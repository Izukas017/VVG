// Generated model variants. Each one draws the model it comes from and gives it a new finish
// (colour, wear, weather, material…), so a few hand-drawn painters yield many models.
import type { PropDefinition } from '../types/map';

export type VariantGroup = 'color' | 'wear' | 'season' | 'finish' | 'magic' | 'cyber';

export const VARIANT_GROUPS: { id: VariantGroup; label: string }[] = [
  { id: 'color', label: 'Color' },
  { id: 'wear', label: 'Desgaste' },
  { id: 'season', label: 'Clima y Estación' },
  { id: 'finish', label: 'Acabado' },
  { id: 'magic', label: 'Mágico' },
  { id: 'cyber', label: 'Cibernético' },
];

type Rand = () => number;
type Effect = (ctx: CanvasRenderingContext2D, w: number, h: number, rand: Rand) => void;

export interface VariantStyle {
  id: string;
  label: string; // appended to the model name; worded so it fits any noun
  group: VariantGroup;
  cyber: boolean;
  tags: string;
  fits: (def: PropDefinition) => boolean;
  apply: Effect;
}

// ---------------------------------------------------------------- pixel helpers
const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

// Per-pixel colour change: hue shift (turns), saturation and lightness factors, lift towards white.
function adjust(ctx: CanvasRenderingContext2D, w: number, h: number, o: { hue?: number; sat?: number; light?: number; lift?: number; alpha?: number }) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    let [hh, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    hh = (hh + (o.hue ?? 0) + 1) % 1;
    s = Math.min(1, s * (o.sat ?? 1));
    l = Math.min(1, l * (o.light ?? 1));
    if (o.lift) l += (1 - l) * o.lift;
    const [r, g, b] = hslToRgb(hh, s, l);
    d[i] = clamp(r);
    d[i + 1] = clamp(g);
    d[i + 2] = clamp(b);
    if (o.alpha !== undefined) d[i + 3] *= o.alpha;
  }
  ctx.putImageData(img, 0, 0);
}

function copyOf(canvas: HTMLCanvasElement) {
  const c = document.createElement('canvas');
  c.width = canvas.width;
  c.height = canvas.height;
  c.getContext('2d')!.drawImage(canvas, 0, 0);
  return c;
}

// Hue and saturation of `color`, light and shade of the sprite, same outline.
export function colorize(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, amount = 1) {
  const mask = copyOf(ctx.canvas);
  ctx.save();
  ctx.globalCompositeOperation = 'color';
  ctx.globalAlpha = amount;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.globalAlpha = 1;
  ctx.drawImage(mask, 0, 0);
  ctx.restore();
}

// Paints only over the solid body of the sprite (not its soft drop shadow).
function overlay(ctx: CanvasRenderingContext2D, w: number, h: number, draw: (o: CanvasRenderingContext2D, m: number) => void) {
  const solid = copyOf(ctx.canvas);
  const sctx = solid.getContext('2d')!;
  const img = sctx.getImageData(0, 0, w, h);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 200 ? 255 : 0;
  sctx.putImageData(img, 0, 0);
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  const lctx = layer.getContext('2d')!;
  draw(lctx, Math.min(w, h));
  lctx.globalCompositeOperation = 'destination-in';
  lctx.drawImage(solid, 0, 0);
  ctx.drawImage(layer, 0, 0);
}

function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

function blob(o: CanvasRenderingContext2D, x: number, y: number, r: number, hex: string, a: number) {
  const g = o.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, a));
  g.addColorStop(0.6, rgba(hex, a * 0.7));
  g.addColorStop(1, rgba(hex, 0));
  o.fillStyle = g;
  o.beginPath();
  o.arc(x, y, r, 0, Math.PI * 2);
  o.fill();
}

const area = (w: number, h: number, per: number) => Math.max(4, Math.round((w * h) / per));

function scatterBlobs(o: CanvasRenderingContext2D, w: number, h: number, rand: Rand, hex: string, a: number, per: number, size: [number, number], m: number, topBias = 1) {
  for (let i = 0; i < area(w, h, per); i++) {
    blob(o, rand() * w, Math.pow(rand(), topBias) * h, m * (size[0] + rand() * (size[1] - size[0])), hex, a);
  }
}

function dots(o: CanvasRenderingContext2D, w: number, h: number, rand: Rand, colors: string[], per: number, r: number) {
  for (let i = 0; i < area(w, h, per); i++) {
    o.fillStyle = colors[Math.floor(rand() * colors.length)];
    o.beginPath();
    o.arc(rand() * w, rand() * h, r * (0.5 + rand()), 0, Math.PI * 2);
    o.fill();
  }
}

function cracks(o: CanvasRenderingContext2D, w: number, h: number, rand: Rand, color: string, count: number, m: number) {
  o.strokeStyle = color;
  o.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    let x = rand() * w;
    let y = rand() * h;
    o.lineWidth = Math.max(0.8, m * 0.012);
    o.beginPath();
    o.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rand() - 0.5) * m * 0.25;
      y += (rand() - 0.5) * m * 0.25;
      o.lineTo(x, y);
    }
    o.stroke();
  }
}

function sparkles(o: CanvasRenderingContext2D, w: number, h: number, rand: Rand, color: string, per: number, m: number) {
  o.strokeStyle = color;
  o.lineWidth = Math.max(1, m * 0.01);
  for (let i = 0; i < area(w, h, per); i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = m * (0.02 + rand() * 0.03);
    o.beginPath();
    o.moveTo(x - r, y);
    o.lineTo(x + r, y);
    o.moveTo(x, y - r);
    o.lineTo(x, y + r);
    o.stroke();
  }
}

function scanlines(o: CanvasRenderingContext2D, w: number, h: number, color: string, gap: number) {
  o.fillStyle = color;
  for (let y = 0; y < h; y += gap) o.fillRect(0, y, w, 1);
}

function drips(o: CanvasRenderingContext2D, w: number, h: number, rand: Rand, hex: string, count: number, m: number) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.7;
    const len = m * (0.08 + rand() * 0.2);
    o.fillStyle = rgba(hex, 0.85);
    o.fillRect(x - m * 0.012, y, m * 0.024, len);
    o.beginPath();
    o.arc(x, y + len, m * 0.022, 0, Math.PI * 2);
    o.fill();
  }
}

function glitch(ctx: CanvasRenderingContext2D, w: number, h: number, rand: Rand) {
  const src = copyOf(ctx.canvas);
  ctx.clearRect(0, 0, w, h);
  let y = 0;
  while (y < h) {
    const band = Math.max(2, Math.round(h * (0.04 + rand() * 0.12)));
    const dx = rand() < 0.35 ? Math.round((rand() - 0.5) * w * 0.08) : 0;
    ctx.drawImage(src, 0, y, w, band, dx, y, w, band);
    y += band;
  }
  const img = ctx.getImageData(0, 0, w, h);
  const base = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const shift = Math.max(2, Math.round(w * 0.025));
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const i = (py * w + px) * 4;
      const j = (py * w + Math.max(0, px - shift)) * 4;
      if (img.data[i + 3] || base[j + 3]) {
        img.data[i] = base[j];
        img.data[i + 3] = Math.max(img.data[i + 3], base[j + 3] * 0.6);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function rainbow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const i = (py * w + px) * 4;
      if (!d[i + 3]) continue;
      const [, , l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      const [r, g, b] = hslToRgb((px / w) * 0.8 + (py / h) * 0.3, 0.85, 0.35 + l * 0.5);
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] *= 0.82;
    }
  }
  ctx.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------- where each style fits
const OUTDOOR = new Set(['village', 'fences', 'camp', 'nature', 'temple', 'dungeon', 'storage']);
const CY_OUTSIDE = new Set(['cy_vehicles', 'cy_street', 'cy_industrial', 'cy_security', 'cy_nature', 'cy_transit']);
const isAnimal = (d: PropDefinition) => d.category === 'animals';
const thing = (d: PropDefinition) => !isAnimal(d);
const outdoor = (d: PropDefinition) => OUTDOOR.has(d.category);
const any = () => true;
const cyOutside = (d: PropDefinition) => CY_OUTSIDE.has(d.category);
const cyHard = (d: PropDefinition) => d.category !== 'cy_signs' && d.category !== 'cy_lighting';

const tint = (id: string, label: string, color: string, cyber: boolean, fits: (d: PropDefinition) => boolean, tags: string): VariantStyle => ({
  id, label, group: 'color', cyber, tags, fits,
  apply: (ctx, w, h) => {
    colorize(ctx, w, h, color, cyber ? 0.7 : 0.62);
    if (cyber) adjust(ctx, w, h, { light: 1.08 });
  },
});

// Order is part of the saved ids' meaning: only ever append to these lists.
export const CLASSIC_STYLES: VariantStyle[] = [
  tint('crimson', 'Carmesí', '#b0262a', false, thing, 'rojo carmesi'),
  tint('royal', 'Azul Real', '#2a50c0', false, thing, 'azul'),
  tint('emerald', 'Esmeralda', '#22904a', false, thing, 'verde esmeralda'),
  tint('violet', 'Violeta', '#7a36c0', false, thing, 'morado violeta'),
  {
    id: 'aged', label: 'con Pátina', group: 'wear', cyber: false, tags: 'viejo antiguo desgastado', fits: thing,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.5, light: 0.9 });
      colorize(ctx, w, h, '#a88a5a', 0.3);
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#2a1e12', 0.35, 900, [0.05, 0.14], m);
        cracks(o, w, h, rand, 'rgba(30,20,10,0.55)', 6, m);
      });
    },
  },
  {
    id: 'burnt', label: 'con Quemaduras', group: 'wear', cyber: false, tags: 'quemado calcinado fuego', fits: thing,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.3, light: 0.45 });
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#000000', 0.7, 700, [0.06, 0.16], m);
        for (let i = 0; i < area(w, h, 1500); i++) {
          const x = rand() * w;
          const y = rand() * h;
          blob(o, x, y, m * 0.05, '#ff6a1a', 0.6);
          o.fillStyle = '#ffb04a';
          o.fillRect(x - 1, y - 1, 2, 2);
        }
      });
    },
  },
  {
    id: 'blood', label: 'con Sangre', group: 'wear', cyber: false, tags: 'sangre ensangrentado', fits: any,
    apply: (ctx, w, h, rand) =>
      overlay(ctx, w, h, (o, m) => {
        for (let i = 0; i < 3 + Math.floor(rand() * 3); i++) {
          const x = rand() * w;
          const y = rand() * h;
          blob(o, x, y, m * (0.08 + rand() * 0.1), '#7a0a0a', 0.9);
          for (let k = 0; k < 6; k++) blob(o, x + (rand() - 0.5) * m * 0.4, y + (rand() - 0.5) * m * 0.4, m * 0.02, '#8a0c0c', 0.9);
        }
      }),
  },
  {
    id: 'snow', label: 'con Nieve', group: 'season', cyber: false, tags: 'nieve invierno nevado', fits: outdoor,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.8, lift: 0.08 });
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#f4f8ff', 0.9, 260, [0.05, 0.13], m, 1.6);
        dots(o, w, h, rand, ['#ffffff'], 120, m * 0.008);
      });
    },
  },
  {
    id: 'moss', label: 'con Musgo', group: 'season', cyber: false, tags: 'musgo verde humedad', fits: outdoor,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.85, light: 0.92 });
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#4a7a2a', 0.75, 420, [0.05, 0.12], m);
        dots(o, w, h, rand, ['#6a9a3a', '#3a6a22'], 90, m * 0.012);
      });
    },
  },
  {
    id: 'autumn', label: 'con Hojas Otoñales', group: 'season', cyber: false, tags: 'otoño hojas', fits: outdoor,
    apply: (ctx, w, h, rand) =>
      overlay(ctx, w, h, (o, m) => {
        for (let i = 0; i < area(w, h, 230); i++) {
          o.fillStyle = ['#c8501a', '#e0901c', '#a02a1a', '#d8b02a'][Math.floor(rand() * 4)];
          o.beginPath();
          o.ellipse(rand() * w, rand() * h, m * 0.03, m * 0.016, rand() * Math.PI, 0, Math.PI * 2);
          o.fill();
        }
      }),
  },
  {
    id: 'frost', label: 'con Escarcha', group: 'season', cyber: false, tags: 'hielo congelado escarcha', fits: any,
    apply: (ctx, w, h, rand) => {
      colorize(ctx, w, h, '#a8e0ff', 0.6);
      adjust(ctx, w, h, { lift: 0.22 });
      overlay(ctx, w, h, (o, m) => {
        cracks(o, w, h, rand, 'rgba(255,255,255,0.75)', 10, m);
        sparkles(o, w, h, rand, 'rgba(255,255,255,0.9)', 900, m);
      });
    },
  },
  {
    id: 'dark', label: 'Tono Oscuro', group: 'finish', cyber: false, tags: 'oscuro ebano negro', fits: any,
    apply: (ctx, w, h) => adjust(ctx, w, h, { light: 0.6, sat: 0.95 }),
  },
  {
    id: 'pale', label: 'Tono Claro', group: 'finish', cyber: false, tags: 'claro blanco palido', fits: any,
    apply: (ctx, w, h) => adjust(ctx, w, h, { sat: 0.55, lift: 0.28 }),
  },
  {
    id: 'gilded', label: 'en Oro', group: 'finish', cyber: false, tags: 'oro dorado lujo', fits: thing,
    apply: (ctx, w, h, rand) => {
      colorize(ctx, w, h, '#d4a63a', 0.75);
      adjust(ctx, w, h, { light: 1.08 });
      overlay(ctx, w, h, (o, m) => sparkles(o, w, h, rand, 'rgba(255,250,210,0.9)', 1100, m));
    },
  },
  {
    id: 'ghost', label: 'Espectral', group: 'magic', cyber: false, tags: 'fantasma espectral magia', fits: any,
    apply: (ctx, w, h) => {
      adjust(ctx, w, h, { sat: 0.2 });
      colorize(ctx, w, h, '#7ae8ff', 0.6);
      adjust(ctx, w, h, { lift: 0.15, alpha: 0.72 });
    },
  },
  {
    id: 'cursed', label: 'con Maldición', group: 'magic', cyber: false, tags: 'maldito oscuro magia', fits: any,
    apply: (ctx, w, h, rand) => {
      colorize(ctx, w, h, '#7a2ab0', 0.55);
      adjust(ctx, w, h, { light: 0.8 });
      overlay(ctx, w, h, (o, m) => {
        cracks(o, w, h, rand, 'rgba(40,0,60,0.8)', 8, m);
        scatterBlobs(o, w, h, rand, '#b14bff', 0.25, 1600, [0.08, 0.16], m);
      });
    },
  },
];

const neonTint = (id: string, label: string, color: string) => tint(id, `Neón ${label}`, color, true, any, `neon ${label.toLowerCase()}`);

export const CYBER_STYLES: VariantStyle[] = [
  neonTint('neon_pink', 'Rosa', '#ff3fb0'),
  neonTint('neon_cyan', 'Cian', '#2fe8ff'),
  neonTint('neon_green', 'Verde', '#3fff8a'),
  neonTint('neon_amber', 'Ámbar', '#ffb02f'),
  neonTint('neon_violet', 'Violeta', '#b14bff'),
  {
    id: 'rusty', label: 'con Óxido', group: 'wear', cyber: true, tags: 'oxido oxidado viejo', fits: cyHard,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.7 });
      colorize(ctx, w, h, '#8a4a22', 0.5);
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#5a2208', 0.55, 600, [0.04, 0.12], m);
        dots(o, w, h, rand, ['#c07030', '#7a3a14'], 80, m * 0.01);
      });
    },
  },
  {
    id: 'wrecked', label: 'con Daños', group: 'wear', cyber: true, tags: 'dañado roto destrozado', fits: cyHard,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { light: 0.72, sat: 0.7 });
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#000000', 0.55, 900, [0.06, 0.14], m);
        cracks(o, w, h, rand, 'rgba(220,235,255,0.6)', 7, m);
      });
    },
  },
  {
    id: 'graffiti', label: 'con Grafitis', group: 'wear', cyber: true, tags: 'grafiti pintadas spray', fits: cyOutside,
    apply: (ctx, w, h, rand) =>
      overlay(ctx, w, h, (o, m) => {
        o.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          o.strokeStyle = ['#ff3fb0', '#2fe8ff', '#ffe12f', '#3fff8a', '#ff8a2f'][Math.floor(rand() * 5)];
          o.lineWidth = m * (0.03 + rand() * 0.03);
          o.beginPath();
          o.moveTo(rand() * w, rand() * h);
          o.quadraticCurveTo(rand() * w, rand() * h, rand() * w, rand() * h);
          o.stroke();
        }
        drips(o, w, h, rand, '#ff3fb0', 3, m);
      }),
  },
  {
    id: 'snow', label: 'con Nieve', group: 'season', cyber: true, tags: 'nieve invierno', fits: cyOutside,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.8, lift: 0.06 });
      overlay(ctx, w, h, (o, m) => scatterBlobs(o, w, h, rand, '#f4f8ff', 0.9, 260, [0.05, 0.12], m, 1.6));
    },
  },
  {
    id: 'chrome', label: 'en Cromo', group: 'finish', cyber: true, tags: 'cromo plateado metal', fits: any,
    apply: (ctx, w, h, rand) => {
      adjust(ctx, w, h, { sat: 0.05, lift: 0.1 });
      overlay(ctx, w, h, (o) => {
        o.strokeStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 5; i++) {
          const x = rand() * w;
          o.lineWidth = 2 + rand() * Math.min(w, h) * 0.05;
          o.beginPath();
          o.moveTo(x, h);
          o.lineTo(x + h, 0);
          o.stroke();
        }
      });
    },
  },
  {
    id: 'stealth', label: 'Modo Sigilo', group: 'finish', cyber: true, tags: 'negro mate sigilo', fits: any,
    apply: (ctx, w, h) => adjust(ctx, w, h, { sat: 0.15, light: 0.4 }),
  },
  {
    id: 'luxury', label: 'de Lujo', group: 'finish', cyber: true, tags: 'oro lujo dorado', fits: any,
    apply: (ctx, w, h, rand) => {
      colorize(ctx, w, h, '#e0b040', 0.7);
      adjust(ctx, w, h, { light: 1.1 });
      overlay(ctx, w, h, (o, m) => sparkles(o, w, h, rand, 'rgba(255,250,210,0.9)', 1100, m));
    },
  },
  {
    id: 'glitch', label: 'con Glitch', group: 'cyber', cyber: true, tags: 'glitch error digital', fits: any,
    apply: (ctx, w, h, rand) => {
      glitch(ctx, w, h, rand);
      overlay(ctx, w, h, (o) => scanlines(o, w, h, 'rgba(0,0,0,0.22)', 3));
    },
  },
  {
    id: 'holo', label: 'en Holograma', group: 'cyber', cyber: true, tags: 'holograma holografico arcoiris', fits: any,
    apply: (ctx, w, h) => {
      rainbow(ctx, w, h);
      overlay(ctx, w, h, (o) => scanlines(o, w, h, 'rgba(180,255,255,0.25)', 3));
    },
  },
  {
    id: 'toxic', label: 'con Residuo Tóxico', group: 'cyber', cyber: true, tags: 'toxico radiactivo verde', fits: cyHard,
    apply: (ctx, w, h, rand) => {
      colorize(ctx, w, h, '#3fff8a', 0.4);
      overlay(ctx, w, h, (o, m) => {
        scatterBlobs(o, w, h, rand, '#3fff8a', 0.45, 1200, [0.05, 0.12], m);
        drips(o, w, h, rand, '#3fff8a', 4, m);
      });
    },
  },
];

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// Each model gets `count` styles, picked from those that fit it starting at a spot set by its id,
// so adding models never changes the variants of the others.
export function makeVariants(bases: PropDefinition[], styles: VariantStyle[], count: number): PropDefinition[] {
  const out: PropDefinition[] = [];
  for (const base of bases) {
    const fitting = styles.filter((s) => s.fits(base));
    if (!fitting.length) continue;
    const start = hash(base.id) % fitting.length;
    for (let i = 0; i < Math.min(count, fitting.length); i++) {
      const style = fitting[(start + i) % fitting.length];
      out.push({
        ...base,
        id: `${base.id}__${style.id}`,
        name: `${base.name} ${style.label}`,
        tags: [...base.tags, ...style.tags.split(' ')],
        family: base.id,
        variant: style.id,
      });
    }
  }
  return out;
}

const STYLE_BY_KEY = new Map<string, VariantStyle>([
  ...CLASSIC_STYLES.map((s) => [`c:${s.id}`, s] as const),
  ...CYBER_STYLES.map((s) => [`y:${s.id}`, s] as const),
]);

export function getVariantStyle(def: PropDefinition): VariantStyle | undefined {
  if (!def.variant) return undefined;
  return STYLE_BY_KEY.get(`${def.id.startsWith('cy_') ? 'y' : 'c'}:${def.variant}`);
}

export function seededRand(seed: string): Rand {
  let state = (hash(seed) % 2147483646) + 1;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

// Colour words at the end of an id mark models of one family (bed_teal, bed_crimson…).
const COLOR_WORDS = new Set([
  'red', 'blue', 'black', 'white', 'purple', 'green', 'yellow', 'orange', 'pink', 'cyan', 'silver',
  'teal', 'crimson', 'gold', 'grey', 'gray', 'rust', 'brown', 'walnut', 'glass', 'amber', 'magenta',
  'violet', 'warm', 'neon', 'dark', 'light', 'pale', 'wood', 'iron', 'stone', 'small', 'large', 'big',
]);

export function familyRoot(id: string): string {
  const parts = id.split('_');
  const min = id.startsWith('cy_') ? 2 : 1;
  while (parts.length > min && (COLOR_WORDS.has(parts[parts.length - 1]) || /^\d+$/.test(parts[parts.length - 1]))) parts.pop();
  return parts.join('_');
}

// Words that only tell one version of an object from another (colour, material, wood, gem,
// size, number…). Dropping them from a name leaves the object itself: "Valla Larga de Hierro"
// and "Valla Larga de Abedul" are both a "valla larga".
const VERSION_WORDS = new Set(`
  cian rosa rosas verde verdes morado morada moradas rojo roja rojas amarillo amarilla amarillas azul azules
  blanco blanca blancas negro negra neón naranja naranjas ocre púrpura turquesa carmesí gris marrón marrones
  lila lilas violeta celeste beige crema magenta ámbar granate índigo añil rosado rosada coral
  dorado dorada plateado plateada rojizo rojiza azulado azulada amarillento amarillenta cálidas
  roble nogal pino ébano abedul caoba teca madera piedra mármol granito arenisca obsidiana ónice
  cristal bambú mimbre cuero plástico hormigón ladrillo papel hierro acero bronce cobre latón oro plata
  rubí zafiro esmeralda amatista topacio aguamarina perla jade marfil
  castaño castaña pardo parda oxidado oxidada oscuro oscura claro clara
  grande joven pequeño pequeña 1 2 3 4 5 6
  hueso tela seda lana paja arcilla cerámica vidrio metal metálico metálica pizarra basalto musgosa musgoso
  asfalto chatarra amarillos rojos blancos negros
  atigrado siamés calicó pinto tordo palomino sabueso dálmata pastor
`.trim().split(/\s+/));
const LINK_WORDS = new Set(['de', 'del', 'con', 'en', 'y']);
// Objects whose versions only change what they hold or their pose: "Caja de Uvas" and
// "Caja de Pan" are both a crate, "Esqueleto Sentado" and "Esqueleto Caído" both a skeleton.
const KIND_PREFIXES = [
  'caja de', 'saco de', 'letrero de taberna', 'tabla de cortar con', 'charco de', 'bandeja de', 'carro de',
  'fardo de', 'armero de', 'estante de', 'estantería de', 'flecha de carril', 'esqueleto', 'olla de sopa',
  'puesto de', 'máquina de', 'dron', 'roca de', 'rocas de', 'escombros de',
];

// Key shared by every model that is the same object: same version (classic / CyberGato), same
// category and same name once the version words are gone.
export function objectKey(def: { id: string; name: string; category: string }): string {
  const words = def.name
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !VERSION_WORDS.has(w));
  while (words.length && LINK_WORDS.has(words[words.length - 1])) words.pop();
  let base = words.join(' ') || def.name.toLowerCase();
  const kind = KIND_PREFIXES.find((k) => base === k || base.startsWith(`${k} `));
  if (kind) base = kind;
  return `${def.id.startsWith('cy_') ? 'y' : 'c'}|${def.category}|${base}`;
}

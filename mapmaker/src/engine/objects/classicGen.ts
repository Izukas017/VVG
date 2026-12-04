// Gato MapMaker, third wave: 500 models built from drawn families (shape × material × colour).
import type { PropCategory, PropDefinition, PropLayer } from '../../types/map';
import {
  cloth, COPPER, DARKSTONE, DARKWOOD, gold, GOLD, GRANITE, IRON, type Kit, LINEN, liquid, MARBLE, metal, OAK,
  PALEWOOD, type Mat, type Painter, plain, STEEL, stone, straw, WATER, wood,
} from './kit';

type P = [number, number];
const TAU = Math.PI * 2;

export const CLASSIC_GEN_PROPS: PropDefinition[] = [];
export const CLASSIC_GEN: Record<string, Painter> = {};
export const CLASSIC_GEN_LIGHTS: Record<string, { color: string; radius: number; intensity: number }> = {};

function add(
  id: string, name: string, category: PropCategory, w: number, h: number, tags: string, paint: Painter,
  layer: PropLayer = 'above_floor', light?: [string, number, number?]
) {
  const full = `g_${id}`;
  if (CLASSIC_GEN[full]) throw new Error(`Duplicate classic object ${full}`);
  CLASSIC_GEN_PROPS.push({
    id: full, name, category, widthTiles: w, heightTiles: h, defaultLayer: layer,
    defaultShadow: layer !== 'below_floor', tags: tags.split(' '),
  });
  CLASSIC_GEN[full] = paint;
  if (light) CLASSIC_GEN_LIGHTS[full] = { color: light[0], radius: light[1], intensity: light[2] ?? 1 };
}

const around = (n: number, r: number, cx: number, cy: number, draw: (x: number, y: number, a: number, i: number) => void, from = 0) => {
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU;
    draw(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, i);
  }
};
const shade = (hex: string, d: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + d)));
  return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};

const WOODS: [string, string, string][] = [
  ['oak', 'Roble', '#8a5c34'], ['walnut', 'Nogal', '#573721'], ['pine', 'Pino', '#b48a58'], ['ebony', 'Ébano', '#2e2018'],
];
const CLOTHS: [string, string, string][] = [
  ['red', 'Rojo', '#8e2424'], ['blue', 'Azul', '#2a4878'], ['green', 'Verde', '#2e5e34'], ['ochre', 'Ocre', '#b07a2a'],
  ['purple', 'Púrpura', '#5a2a6a'], ['teal', 'Turquesa', '#2a7a7a'], ['black', 'Negro', '#2a2a2e'], ['white', 'Blanco', '#e8e0cc'],
];
const GEMS: [string, string, string][] = [
  ['ruby', 'Rubí', '#e0304a'], ['sapphire', 'Zafiro', '#3a6ae0'], ['emerald', 'Esmeralda', '#2ac06a'], ['amethyst', 'Amatista', '#a04ae0'],
  ['topaz', 'Topacio', '#f0b030'], ['aqua', 'Aguamarina', '#30d0d0'], ['onyx', 'Ónice', '#4a4a5a'], ['pearl', 'Perla', '#e8e4f0'],
];

// ============================== Furniture (60) ==============================
const plate = (k: Kit, x: number, y: number, food: string) => {
  k.disc(x, y, 0.07, MARBLE, { shadow: true });
  k.dot(x, y, 0.04, food);
};
const TABLES: [string, string][] = [['round', 'Redonda'], ['square', 'Cuadrada'], ['long', 'Larga'], ['oval', 'Ovalada']];
for (const [shape, sname] of TABLES) {
  for (const [wid, wname, hex] of WOODS) {
    for (const [set, setName] of [['bare', ''], ['set', ' Servida']] as const) {
      const long = shape === 'long' || shape === 'oval';
      add(`table_${shape}_${wid}_${set}`, `Mesa ${sname} de ${wname}${setName}`, 'furniture', long ? 2.6 : 1.6, long ? 1.3 : 1.6, 'mesa comedor', (k) => {
        const m = wood(hex);
        if (shape === 'round') { k.disc(0.5, 0.5, 0.46, wood(shade(hex, -25)), { shadow: true }); k.disc(0.5, 0.5, 0.41, m); }
        else if (shape === 'oval') { k.oval(0.5, 0.5, 0.47, 0.44, wood(shade(hex, -25)), { shadow: true }); k.oval(0.5, 0.5, 0.43, 0.39, m); }
        else { k.rect(0.04, 0.06, 0.92, 0.88, wood(shade(hex, -25)), 0.05, { shadow: true }); k.boards(0.07, 0.1, 0.86, 0.8, m, shape === 'long' ? 6 : 4); }
        if (set === 'set') {
          const spots: P[] = long ? [[0.2, 0.3], [0.4, 0.3], [0.6, 0.3], [0.8, 0.3], [0.2, 0.7], [0.4, 0.7], [0.6, 0.7], [0.8, 0.7]] : [[0.32, 0.32], [0.68, 0.32], [0.32, 0.68], [0.68, 0.68]];
          spots.forEach(([x, y], i) => plate(k, x, y, ['#9c5a2c', '#c8a040', '#7a9a3a', '#c86a4a'][i % 4]));
          k.disc(0.5, 0.5, 0.05, plain('#f2ecd8'));
          k.flame(0.5, 0.5, 0.035);
        }
      });
    }
  }
}
for (const [style, sname] of [['simple', 'Sencilla'], ['tall', 'de Respaldo Alto'], ['padded', 'Acolchada']] as const) {
  for (const [wid, wname, hex] of WOODS) {
    add(`chair_${style}_${wid}`, `Silla ${sname} de ${wname}`, 'furniture', 0.7, 0.7, 'silla asiento', (k) => {
      for (const [x, y] of [[0.18, 0.2], [0.82, 0.2], [0.18, 0.85], [0.82, 0.85]] as P[]) k.disc(x, y, 0.06, wood(shade(hex, -30)));
      k.rect(0.14, 0.26, 0.72, 0.62, wood(hex), 0.08, { shadow: true });
      if (style === 'padded') k.rect(0.2, 0.32, 0.6, 0.5, cloth('#8e2424'), 0.12);
      k.rect(0.1, style === 'tall' ? 0.02 : 0.08, 0.8, style === 'tall' ? 0.22 : 0.14, wood(shade(hex, -12)), 0.05, { shadow: true });
      if (style === 'tall') for (const x of [0.3, 0.5, 0.7]) k.stroke([[x, 0.05], [x, 0.22]], shade(hex, -40), 0.02, false);
    });
  }
}
for (const [cid, cname, hex] of CLOTHS) {
  add(`bed_single_${cid}`, `Cama Individual ${cname}`, 'furniture', 1.1, 2, 'cama dormitorio', (k) => {
    k.rect(0.04, 0.02, 0.92, 0.96, DARKWOOD, 0.06, { shadow: true });
    k.rect(0.1, 0.08, 0.8, 0.86, LINEN, 0.06);
    k.rect(0.2, 0.1, 0.6, 0.15, cloth('#f6f0e0'), 0.14, { shadow: true });
    k.rect(0.08, 0.34, 0.84, 0.62, cloth(hex), 0.08, { shadow: true });
    k.rect(0.08, 0.34, 0.84, 0.08, cloth(shade(hex, 30)), 0.04);
    k.stroke([[0.1, 0.62], [0.9, 0.62]], shade(hex, -40), 0.015, false);
  });
}
for (const [wid, wname, hex] of WOODS) {
  for (const [fill, fname] of [['full', 'Llena'], ['half', 'a Medias']] as const) {
    add(`bookcase_${wid}_${fill}`, `Librería de ${wname} ${fname}`, 'furniture', 2, 0.6, 'libreria estanteria libros', (k) => {
      k.rect(0.02, 0.06, 0.96, 0.88, wood(shade(hex, -20)), 0.03, { shadow: true });
      const n = fill === 'full' ? 22 : 11;
      for (let i = 0; i < n; i++) {
        const x = 0.04 + (i % 11) * 0.085;
        k.rect(x, i < 11 ? 0.12 : 0.54, 0.07, 0.34, cloth(k.pick(['#8e2424', '#2a4878', '#2e5e34', '#5a2a6a', '#b07a2a', '#3a2a1a'])), 0.01);
      }
      k.stroke([[0.02, 0.5], [0.98, 0.5]], shade(hex, -40), 0.04, false);
    });
  }
}

// ============================== Bathroom (20) ==============================
for (const [id, name, m] of [['wood', 'de Madera', OAK], ['copper', 'de Cobre', COPPER], ['marble', 'de Mármol', MARBLE], ['iron', 'de Hierro', IRON]] as const) {
  add(`tub_${id}`, `Bañera ${name}`, 'bathroom', 1.2, 2, 'bañera baño', (k) => {
    k.oval(0.5, 0.5, 0.46, 0.47, m, { shadow: true });
    k.oval(0.5, 0.52, 0.36, 0.39, WATER);
    for (let i = 0; i < 6; i++) k.disc(k.between(0.3, 0.7), k.between(0.3, 0.7), 0.06, plain('rgba(255,255,255,0.45)'), { edge: false });
  });
}
for (const [id, name, hex] of [['white', 'Blanca', '#f2f0ea'], ['blue', 'Azul', '#7ab0d8'], ['green', 'Verde', '#8ac0a0'], ['pink', 'Rosa', '#e0a8b8']] as const) {
  add(`basin_${id}`, `Palangana ${name}`, 'bathroom', 0.7, 0.7, 'palangana lavabo', (k) => {
    k.rect(0.08, 0.08, 0.84, 0.84, OAK, 0.08, { shadow: true });
    k.disc(0.5, 0.5, 0.34, plain(hex));
    k.disc(0.5, 0.5, 0.24, WATER);
  });
}
for (const [cid, cname, hex] of CLOTHS.slice(0, 6)) {
  add(`towels_${cid}`, `Toallas ${cname}`, 'bathroom', 0.8, 0.6, 'toallas baño', (k) => {
    for (let i = 0; i < 3; i++) k.rect(0.1 + i * 0.04, 0.12 + i * 0.1, 0.7, 0.5, cloth(shade(hex, i * 15)), 0.08, { shadow: true });
    k.stroke([[0.2, 0.45], [0.86, 0.45]], shade(hex, 50), 0.02, false);
  });
}
for (const [wid, wname, hex] of WOODS.slice(0, 3)) {
  add(`commode_${wid}`, `Silla Retrete de ${wname}`, 'bathroom', 0.8, 0.8, 'retrete orinal', (k) => {
    k.rect(0.08, 0.08, 0.84, 0.84, wood(hex), 0.1, { shadow: true });
    k.oval(0.5, 0.55, 0.24, 0.28, wood(shade(hex, -30)));
    k.oval(0.5, 0.55, 0.14, 0.18, plain('#1a120c'));
  });
}
for (const [id, name, m] of [['gold', 'Dorado', GOLD], ['silver', 'Plateado', STEEL], ['wood', 'de Madera', OAK]] as const) {
  add(`mirror_${id}`, `Espejo ${name}`, 'bathroom', 1, 0.3, 'espejo pared', (k) => {
    k.rect(0.04, 0.1, 0.92, 0.8, m, 0.3, { shadow: true });
    k.rect(0.1, 0.25, 0.8, 0.5, liquid('#b8d8e8'), 0.3);
  }, 'above_walls');
}

// ============================== Village (50) ==============================
const GOODS: [string, string, string, number][] = [
  ['apples', 'Manzanas', '#c8202a', 0.07], ['oranges', 'Naranjas', '#f08a1c', 0.07], ['cabbages', 'Coles', '#7aa040', 0.12],
  ['fish', 'Pescado', '#8a9aa8', 0.08], ['bread', 'Pan', '#c8903a', 0.09], ['flowers', 'Flores', '#e05a9a', 0.05],
  ['potatoes', 'Patatas', '#a8845a', 0.07], ['grapes', 'Uvas', '#6a2a8a', 0.05], ['eggs', 'Huevos', '#f2ecd8', 0.05], ['carrots', 'Zanahorias', '#e8701a', 0.05],
];
for (const [id, name, hex, r] of GOODS) {
  add(`crate_${id}`, `Caja de ${name}`, 'village', 1, 0.8, 'caja mercado comida', (k) => {
    k.rect(0.04, 0.06, 0.92, 0.88, wood('#9a7244'), 0.03, { shadow: true });
    k.rect(0.1, 0.14, 0.8, 0.72, plain('#3a2a1a'), 0.02);
    const n = Math.round(0.36 / (r * r * 3.5));
    for (let i = 0; i < n; i++) {
      const x = k.between(0.18, 0.82);
      const y = k.between(0.22, 0.78);
      if (id === 'fish' || id === 'carrots') k.oval(x, y, r * 1.6, r * 0.6, plain(hex), { shadow: true });
      else if (id === 'cabbages') k.foliage(x, y, r, ['#7aa040', '#9ac060'], 5, 0.08);
      else k.stud(x, y, r, hex);
    }
  });
}
for (const [id, name, hex] of [['water', 'Agua', '#3f9cc0'], ['wine', 'Vino', '#6a1a2a'], ['ale', 'Cerveza', '#c8902a'], ['oil', 'Aceite', '#b8a030'], ['pickles', 'Encurtidos', '#6a8a3a']] as const) {
  for (const [wid, wname, whex] of WOODS.slice(0, 2)) {
    add(`barrel_${id}_${wid}`, `Barril de ${name} (${wname})`, 'village', 0.8, 0.8, 'barril tonel', (k) => {
      k.disc(0.5, 0.5, 0.44, wood(whex), { shadow: true });
      for (const r of [0.4, 0.3]) k.ring(0.5, 0.5, r, '#3a3e46', 0.035);
      k.disc(0.5, 0.5, 0.24, liquid(hex));
      k.dot(0.42, 0.42, 0.04, 'rgba(255,255,255,0.5)');
    });
  }
}
for (const [id, name, hex] of [['grain', 'Grano', '#d8b860'], ['flour', 'Harina', '#f2ecd8'], ['beans', 'Judías', '#7a3a2a'], ['rice', 'Arroz', '#ece8dc'], ['coffee', 'Café', '#4a2a14']] as const) {
  add(`sack_${id}`, `Saco de ${name}`, 'village', 0.8, 0.8, 'saco mercado', (k) => {
    k.lump(0.5, 0.5, 0.44, cloth('#b09a70'), 10, 0.18, { shadow: true });
    k.lump(0.5, 0.5, 0.28, plain(hex), 10, 0.2);
    for (let i = 0; i < 14; i++) k.dot(k.between(0.32, 0.68), k.between(0.32, 0.68), 0.015, shade(hex, k.rand() > 0.5 ? 30 : -30));
  });
}
for (const [id, name, m] of [['stone', 'de Piedra', GRANITE], ['brick', 'de Ladrillo', stone('#9a4a32')], ['wood', 'de Madera', OAK]] as const) {
  add(`well_${id}`, `Pozo ${name}`, 'village', 1.4, 1.4, 'pozo agua', (k) => {
    k.disc(0.5, 0.5, 0.46, m, { shadow: true });
    k.disc(0.5, 0.5, 0.32, plain('#0e1418'));
    k.disc(0.5, 0.5, 0.26, WATER);
    k.stroke([[0.08, 0.5], [0.92, 0.5]], '#4a2e18', 0.06);
    k.disc(0.5, 0.5, 0.07, OAK);
  });
}
const CART_LOADS: [string, string, (k: Kit) => void][] = [
  ['hay', 'Heno', (k) => k.rect(0.16, 0.12, 0.68, 0.7, straw('#d8b860'), 0.1)],
  ['logs', 'Troncos', (k) => { for (let i = 0; i < 6; i++) k.rect(0.16, 0.14 + i * 0.11, 0.68, 0.1, wood('#7a5230'), 0.4); }],
  ['barrels', 'Barriles', (k) => { for (const [x, y] of [[0.33, 0.3], [0.67, 0.3], [0.33, 0.62], [0.67, 0.62]] as P[]) { k.disc(x, y, 0.15, OAK, { shadow: true }); k.ring(x, y, 0.11, '#3a3e46', 0.02); } }],
  ['crates', 'Cajas', (k) => { for (const [x, y] of [[0.2, 0.15], [0.5, 0.15], [0.2, 0.47], [0.5, 0.47]] as P[]) k.rect(x, y, 0.28, 0.28, wood('#a07a4a'), 0.03, { shadow: true }); }],
  ['pumpkins', 'Calabazas', (k) => { for (let i = 0; i < 7; i++) k.stud(k.between(0.25, 0.75), k.between(0.2, 0.75), 0.12, '#e0701a'); }],
];
for (const [id, name, load] of CART_LOADS) {
  add(`cart_${id}`, `Carro de ${name}`, 'village', 1.4, 2.2, 'carro carreta transporte', (k) => {
    for (const y of [0.25, 0.7]) for (const x of [0.06, 0.94]) k.rect(x - 0.05, y - 0.1, 0.1, 0.2, DARKWOOD, 0.04);
    k.rect(0.12, 0.08, 0.76, 0.78, OAK, 0.03, { shadow: true });
    k.stroke([[0.5, 0.86], [0.5, 0.99]], '#4a2e18', 0.05);
    load(k);
  });
}
for (const [cid, cname, hex] of CLOTHS) {
  add(`awning_${cid}`, `Toldo de Mercado ${cname}`, 'village', 2, 1.2, 'toldo mercado puesto', (k) => {
    for (let i = 0; i < 6; i++) k.rect(0.02 + i * 0.16, 0.04, 0.16, 0.92, cloth(i % 2 ? '#f2ecd8' : hex), 0.01, { shadow: i === 0, edge: i === 0 });
    k.stroke([[0.02, 0.96], [0.98, 0.96]], shade(hex, -40), 0.04, false);
  }, 'above_walls');
}
for (const [id, name, hex] of [['iron', 'de Hierro', '#3a3e46'], ['bronze', 'de Bronce', '#8a5a2a'], ['wood', 'de Madera', '#5a3a22']] as const) {
  add(`lamppost_${id}`, `Farola ${name}`, 'village', 0.8, 0.8, 'farola luz calle', (k) => {
    k.glow(0.5, 0.5, 0.5, '#ffd27a', 0.6);
    k.disc(0.5, 0.5, 0.18, metal(hex), { shadow: true });
    k.rect(0.36, 0.36, 0.28, 0.28, plain('#ffe8b0'), 0.06);
  }, 'above_walls', ['#ffd27a', 6]);
}
for (const [i, name] of ['Poste Indicador Doble', 'Poste Indicador Triple', 'Poste de Pueblo'].entries()) {
  add(`signpost_${i + 1}`, name, 'village', 1, 1, 'poste cartel camino', (k) => {
    k.disc(0.5, 0.5, 0.08, DARKWOOD, { shadow: true });
    for (let j = 0; j < i + 2; j++) {
      const a = (j / (i + 2)) * TAU + 0.4;
      k.poly([[0.5, 0.5], [0.5 + Math.cos(a) * 0.44, 0.5 + Math.sin(a) * 0.44], [0.5 + Math.cos(a + 0.25) * 0.4, 0.5 + Math.sin(a + 0.25) * 0.4]], wood('#a07a4a'), { shadow: true });
    }
  }, 'above_walls');
}
for (const [id, name, m] of [['stone', 'de Piedra', GRANITE], ['wood', 'Rústico', OAK], ['iron', 'de Forja', IRON]] as const) {
  add(`bench_${id}`, `Banco ${name}`, 'village', 2, 0.6, 'banco asiento plaza', (k) => {
    k.rect(0.02, 0.12, 0.96, 0.76, m, 0.08, { shadow: true });
    if (id === 'iron') for (let x = 0.08; x < 0.95; x += 0.06) k.stroke([[x, 0.15], [x, 0.85]], '#22252a', 0.02, false);
    else k.boards(0.03, 0.15, 0.94, 0.7, m, 3, false);
  });
}

// ============================== Fences (30) ==============================
const FENCE_MATS: [string, string, Mat, string][] = [
  ['wood', 'Madera', OAK, '#8a5c34'], ['darkwood', 'Madera Oscura', DARKWOOD, '#573721'], ['birch', 'Abedul', wood('#e0d8c8'), '#e0d8c8'],
  ['iron', 'Hierro', IRON, '#3a3e46'], ['bronze', 'Bronce', COPPER, '#8a5a2a'], ['stone', 'Piedra', GRANITE, '#8b877e'],
  ['brick', 'Ladrillo', stone('#9a4a32'), '#9a4a32'], ['bamboo', 'Bambú', plain('#c8b060'), '#c8b060'], ['wicker', 'Mimbre', straw('#a08050'), '#a08050'],
  ['bone', 'Hueso', plain('#e8e0c8'), '#e8e0c8'],
];
for (const [id, name, m, hex] of FENCE_MATS) {
  const solid = id === 'stone' || id === 'brick';
  const post = (k: Kit, x: number) => k.rect(x - 0.025, 0.1, 0.05, 0.8, m, 0.02, { shadow: true });
  const run = (k: Kit) => {
    if (solid) for (let x = 0.01; x < 0.99; x += 0.12) k.rect(x, 0.22, 0.11, 0.56, m, 0.02, { shadow: true });
    else if (id === 'wicker') k.rect(0.01, 0.25, 0.98, 0.5, m, 0.2, { shadow: true });
    else for (const y of [0.35, 0.65]) k.rect(0.01, y - 0.06, 0.98, 0.12, metal(shade(hex, -15)), 0.02);
  };
  add(`fence_${id}_long`, `Valla Larga de ${name}`, 'fences', 4, 0.5, 'valla cerca', (k) => { run(k); if (!solid) for (let x = 0.03; x < 1; x += 0.12) post(k, x); });
  add(`fence_${id}_short`, `Valla Corta de ${name}`, 'fences', 1.5, 0.5, 'valla cerca', (k) => { run(k); if (!solid) for (const x of [0.06, 0.5, 0.94]) post(k, x); });
  add(`fence_${id}_gate`, `Puerta de Valla de ${name}`, 'fences', 2, 0.5, 'valla puerta cancela', (k) => {
    for (const x of [0.05, 0.95]) k.rect(x - 0.05, 0.05, 0.1, 0.9, m, 0.04, { shadow: true });
    for (const x of [0.12, 0.52]) k.rect(x, 0.25, 0.36, 0.5, solid ? IRON : m, 0.03, { shadow: true });
    k.stud(0.5, 0.5, 0.05, '#3a3e46');
  });
}

// ============================== Tavern (35) ==============================
const DISHES: [string, string, (k: Kit) => void][] = [
  ['chicken', 'Pollo Asado', (k) => { k.oval(0.5, 0.5, 0.22, 0.17, plain('#b8682a')); for (const x of [0.3, 0.7]) k.oval(x, 0.62, 0.07, 0.05, plain('#a85a20')); }],
  ['fish', 'Pescado al Horno', (k) => { k.oval(0.5, 0.5, 0.26, 0.1, metal('#a8b0b8')); k.poly([[0.74, 0.5], [0.86, 0.4], [0.86, 0.6]], metal('#a8b0b8')); }],
  ['bread', 'Hogazas', (k) => { for (const x of [0.38, 0.62]) k.oval(x, 0.5, 0.11, 0.16, plain('#c8903a')); }],
  ['stew', 'Estofado', (k) => { k.disc(0.5, 0.5, 0.24, plain('#7a4a22')); for (let i = 0; i < 7; i++) k.dot(k.between(0.35, 0.65), k.between(0.35, 0.65), 0.03, k.pick(['#e8701a', '#a8845a', '#7aa040'])); }],
  ['cheese', 'Tabla de Quesos', (k) => { for (let i = 0; i < 5; i++) k.poly([[0.3 + i * 0.1, 0.4], [0.38 + i * 0.1, 0.4], [0.34 + i * 0.1, 0.6]], plain('#e8c050')); }],
  ['fruit', 'Frutero', (k) => { for (let i = 0; i < 8; i++) k.stud(k.between(0.32, 0.68), k.between(0.32, 0.68), 0.06, k.pick(['#c8202a', '#f08a1c', '#7ac83a', '#6a2a8a'])); }],
  ['pie', 'Empanada', (k) => { k.disc(0.5, 0.5, 0.24, plain('#c8903a')); for (let i = 0; i < 4; i++) k.stroke([[0.32, 0.36 + i * 0.09], [0.68, 0.36 + i * 0.09]], '#a8702a', 0.015, false); }],
  ['ham', 'Jamón', (k) => { k.oval(0.5, 0.5, 0.25, 0.16, plain('#a03a2a')); k.oval(0.5, 0.5, 0.15, 0.08, plain('#d8907a')); }],
];
for (const [id, name, food] of DISHES) {
  add(`dish_${id}`, `Bandeja de ${name}`, 'tavern', 0.8, 0.8, 'comida bandeja plato', (k) => {
    k.disc(0.5, 0.5, 0.42, metal('#b8c0c8'), { shadow: true });
    k.disc(0.5, 0.5, 0.36, MARBLE);
    food(k);
  });
}
for (const [size, sname, s] of [['small', 'Pequeño', 0.8], ['large', 'Grande', 1.2]] as const) {
  for (const [wid, wname, hex] of WOODS.slice(0, 2)) {
    add(`keg_${size}_${wid}`, `Tonel ${sname} de ${wname}`, 'tavern', s, s * 1.4, 'tonel barril cerveza', (k) => {
      k.rect(0.1, 0.02, 0.8, 0.96, DARKWOOD, 0.04);
      k.oval(0.5, 0.5, 0.42, 0.46, wood(hex), { shadow: true });
      for (const y of [0.2, 0.8]) k.stroke([[0.12, y], [0.88, y]], '#3a3e46', 0.05, false);
      k.disc(0.5, 0.5, 0.06, COPPER);
    });
  }
}
for (const [cid, cname, hex] of CLOTHS.slice(0, 4)) {
  add(`barstool_${cid}`, `Taburete de Barra ${cname}`, 'tavern', 0.55, 0.55, 'taburete barra', (k) => {
    k.disc(0.5, 0.5, 0.44, DARKWOOD, { shadow: true });
    k.disc(0.5, 0.5, 0.34, cloth(hex));
    around(6, 0.34, 0.5, 0.5, (x, y) => k.dot(x, y, 0.025, '#d8b66c'));
  });
}
for (const [id, name, m] of [['grey', 'de Piedra Gris', GRANITE], ['brick', 'de Ladrillo', stone('#9a4a32')], ['dark', 'de Piedra Oscura', DARKSTONE]] as const) {
  add(`hearth_${id}`, `Hogar ${name}`, 'tavern', 1.8, 1, 'hogar chimenea fuego cocina', (k) => {
    k.rect(0.02, 0.06, 0.96, 0.88, m, 0.05, { shadow: true });
    k.rect(0.2, 0.3, 0.6, 0.6, plain('#1a0e08'), 0.04);
    k.glow(0.5, 0.6, 0.35, '#ff8c2e', 0.7);
    k.flame(0.5, 0.62, 0.18);
  }, 'above_floor', ['#ff8c2e', 5]);
}
for (const [id, name, hex] of [['green', 'Verde', '#6a8a3a'], ['red', 'Roja', '#a0382a'], ['brown', 'de Carne', '#7a4a22'], ['white', 'de Leche', '#e8e0cc']] as const) {
  add(`soup_cauldron_${id}`, `Olla de Sopa ${name}`, 'tavern', 0.9, 0.9, 'olla sopa cocina', (k) => {
    k.disc(0.5, 0.5, 0.44, IRON, { shadow: true });
    k.disc(0.5, 0.5, 0.34, liquid(hex));
    for (let i = 0; i < 4; i++) k.disc(k.between(0.35, 0.65), k.between(0.35, 0.65), 0.08, plain('rgba(230,230,235,0.3)'), { edge: false });
  });
}
for (const [i, name] of ['Escurreplatos', 'Alacena de Vajilla'].entries()) {
  add(`dishrack_${i + 1}`, name, 'tavern', 1.6, 0.5, 'platos vajilla cocina', (k) => {
    k.rect(0.02, 0.08, 0.96, 0.84, OAK, 0.03, { shadow: true });
    for (let j = 0; j < 10; j++) k.disc(0.07 + j * 0.095, 0.5, 0.17, i ? plain('#e8e4dc') : metal('#a8b0b8'));
  });
}
const EMBLEMS: [string, string, (k: Kit, c: string) => void][] = [
  ['mug', 'Jarra', (k, c) => { k.rect(0.38, 0.35, 0.2, 0.3, plain(c), 0.03); k.ring(0.62, 0.5, 0.06, c, 0.03); }],
  ['boar', 'Jabalí', (k, c) => { k.oval(0.5, 0.52, 0.18, 0.12, plain(c)); k.poly([[0.32, 0.5], [0.26, 0.44], [0.3, 0.56]], plain(c)); }],
  ['crown', 'Corona', (k, c) => k.poly([[0.32, 0.62], [0.32, 0.4], [0.41, 0.5], [0.5, 0.36], [0.59, 0.5], [0.68, 0.4], [0.68, 0.62]], plain(c))],
  ['moon', 'Luna', (k, c) => k.ring(0.5, 0.5, 0.14, c, 0.06, 1, 5.3)],
  ['star', 'Estrella', (k, c) => k.poly(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * TAU; const r = i % 2 ? 0.07 : 0.17; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r] as P; }), plain(c))],
  ['dragon', 'Dragón', (k, c) => { k.stroke([[0.32, 0.6], [0.42, 0.42], [0.55, 0.55], [0.68, 0.38]], c, 0.05, false, true); k.poly([[0.68, 0.38], [0.6, 0.32], [0.72, 0.3]], plain(c)); }],
];
for (const [id, name, emblem] of EMBLEMS) {
  add(`tavern_sign_${id}`, `Letrero de Taberna ${name}`, 'tavern', 1, 0.7, 'letrero taberna cartel', (k) => {
    k.stroke([[0.1, 0.1], [0.9, 0.1]], '#3a3e46', 0.04);
    k.rect(0.14, 0.18, 0.72, 0.72, wood('#7a5230'), 0.06, { shadow: true });
    k.rect(0.2, 0.24, 0.6, 0.6, wood('#5a3a22'), 0.04);
    emblem(k, '#d8b66c');
  }, 'above_walls');
}
for (const [id, name, food] of [['meat', 'Carne', '#a03a2a'], ['veg', 'Verduras', '#7aa040'], ['fishb', 'Pescado', '#a8b0b8'], ['breadb', 'Pan', '#c8903a']] as const) {
  add(`board_${id}`, `Tabla de Cortar con ${name}`, 'tavern', 0.9, 0.6, 'tabla cortar cocina cuchillo', (k) => {
    k.rect(0.06, 0.1, 0.88, 0.8, wood('#b48a58'), 0.1, { shadow: true });
    for (let i = 0; i < 5; i++) k.lump(k.between(0.2, 0.6), k.between(0.3, 0.7), 0.08, plain(food), 7, 0.3);
    k.stroke([[0.66, 0.3], [0.9, 0.7]], '#c8d0da', 0.04);
    k.stroke([[0.62, 0.22], [0.68, 0.32]], '#4a2e18', 0.05);
  });
}

// ============================== Shop (35) ==============================
const WARES: [string, string, (k: Kit, x: number, y: number) => void][] = [
  ['potions', 'Pociones', (k, x, y) => k.disc(x, y, 0.03, liquid(k.pick(['#c8202a', '#3a6ae0', '#2ac06a', '#a04ae0'])))],
  ['books', 'Libros', (k, x, y) => k.rect(x - 0.025, y - 0.15, 0.05, 0.3, cloth(k.pick(['#8e2424', '#2a4878', '#2e5e34'])), 0.01)],
  ['cloth', 'Telas', (k, x, y) => k.rect(x - 0.035, y - 0.15, 0.07, 0.3, cloth(k.pick(['#8e2424', '#b07a2a', '#5a2a6a', '#e8e0cc'])), 0.02)],
  ['pottery', 'Cerámica', (k, x, y) => k.disc(x, y, 0.035, plain(k.pick(['#b8643a', '#a85a30', '#d8c8a0'])))],
  ['weapons', 'Armas', (k, x, y) => k.stroke([[x, y - 0.16], [x, y + 0.16]], '#c8d0da', 0.025)],
  ['armor', 'Armaduras', (k, x, y) => k.disc(x, y, 0.04, STEEL)],
  ['herbs', 'Hierbas', (k, x, y) => k.foliage(x, y, 0.04, ['#4a7a2a', '#6a9a3a'], 4, 0.04)],
  ['candles', 'Velas', (k, x, y) => { k.disc(x, y, 0.02, plain('#f2ecd8')); k.dot(x, y, 0.01, '#ffb04a'); }],
  ['maps', 'Mapas', (k, x, y) => k.disc(x, y, 0.03, plain('#e8dcb8'))],
  ['toys', 'Juguetes', (k, x, y) => k.stud(x, y, 0.03, k.pick(['#c8202a', '#3a6ae0', '#e0b020', '#2ac06a']))],
];
for (const [id, name, ware] of WARES) {
  add(`shelf_${id}`, `Estante de ${name}`, 'shop', 2, 0.6, 'estante tienda', (k) => {
    k.rect(0.01, 0.06, 0.98, 0.88, DARKWOOD, 0.03, { shadow: true });
    k.stroke([[0.02, 0.5], [0.98, 0.5]], '#3a2414', 0.03, false);
    for (let i = 0; i < 12; i++) ware(k, 0.06 + (i % 12) * 0.08, i % 2 ? 0.3 : 0.7);
    for (let i = 0; i < 12; i++) ware(k, 0.1 + (i % 12) * 0.08, i % 2 ? 0.7 : 0.3);
  });
}
for (const [id, name, ware] of [['jewels', 'Joyas', '#d0a53f'], ['fruit', 'Fruta', '#c8202a'], ['fabric', 'Tejidos', '#5a2a6a'], ['spices', 'Especias', '#c03018'], ['trinkets', 'Baratijas', '#3a9ae0']] as const) {
  add(`display_${id}`, `Mesa de ${name}`, 'shop', 1.6, 1, 'mesa mercado venta', (k) => {
    k.rect(0.03, 0.06, 0.94, 0.88, OAK, 0.04, { shadow: true });
    k.rect(0.08, 0.14, 0.84, 0.72, cloth('#6a2a1a'), 0.03);
    for (let i = 0; i < 16; i++) k.stud(k.between(0.15, 0.85), k.between(0.22, 0.78), 0.045, i % 3 ? ware : shade(ware, 40));
  });
}
for (const [cid, cname, hex] of CLOTHS.slice(0, 6)) {
  add(`mannequin_${cid}`, `Maniquí con Vestido ${cname}`, 'shop', 0.8, 0.8, 'maniqui vestido sastre', (k) => {
    k.disc(0.5, 0.5, 0.42, cloth(hex), { shadow: true });
    k.disc(0.5, 0.5, 0.26, cloth(shade(hex, 25)));
    k.disc(0.5, 0.5, 0.1, wood('#c8a878'));
  });
}
for (const [id, name, c] of [['gold', 'Oro', '#e0b830'], ['silver', 'Plata', '#d8dce2'], ['gems', 'Gemas', '#e0304a']] as const) {
  add(`treasure_chest_${id}`, `Cofre de ${name}`, 'shop', 1.2, 0.8, 'cofre tesoro', (k) => {
    k.rect(0.05, 0.1, 0.9, 0.8, OAK, 0.06, { shadow: true });
    k.rect(0.1, 0.18, 0.8, 0.64, plain('#2a1a10'), 0.04);
    for (let i = 0; i < 30; i++) k.stud(k.between(0.15, 0.85), k.between(0.24, 0.76), 0.04, id === 'gems' ? k.pick(GEMS.map((g) => g[2])) : c);
    for (const x of [0.05, 0.95]) k.rect(x - 0.03, 0.1, 0.06, 0.8, IRON, 0.01);
  });
}
for (const [wid, wname, hex] of WOODS.slice(0, 3)) {
  add(`counter_${wid}`, `Mostrador de ${wname}`, 'shop', 3, 1, 'mostrador tienda', (k) => {
    k.rect(0.01, 0.06, 0.98, 0.88, wood(shade(hex, -20)), 0.04, { shadow: true });
    k.boards(0.02, 0.1, 0.96, 0.4, wood(hex), 2, false);
    k.rect(0.7, 0.2, 0.16, 0.2, metal('#c8a040'), 0.03);
  });
}
for (const [cid, cname, hex] of CLOTHS) {
  add(`shop_banner_${cid}`, `Estandarte de Tienda ${cname}`, 'shop', 0.8, 0.4, 'estandarte cartel tienda', (k) => {
    k.stroke([[0.05, 0.15], [0.95, 0.15]], '#4a2e18', 0.06);
    k.poly([[0.15, 0.2], [0.85, 0.2], [0.85, 0.85], [0.5, 0.7], [0.15, 0.85]], cloth(hex), { shadow: true });
    k.stud(0.5, 0.45, 0.06, '#d8b66c');
  }, 'above_walls');
}

// ============================== Dungeon (35) ==============================
for (const [id, name, hex] of [['iron', 'de Hierro', '#3a3e46'], ['rust', 'Oxidada', '#7a4a26'], ['gold', 'Dorada', '#c8a040']] as const) {
  add(`cell_${id}`, `Celda ${name}`, 'dungeon', 2, 2, 'celda jaula prision', (k) => {
    k.rect(0.04, 0.04, 0.92, 0.92, plain('rgba(0,0,0,0.25)'), 0.02, { edge: false });
    for (let x = 0.04; x < 0.97; x += 0.08) for (const y of [0.04, 0.96]) k.dot(x, y, 0.02, hex);
    for (let y = 0.04; y < 0.97; y += 0.08) for (const x of [0.04, 0.96]) k.dot(x, y, 0.02, hex);
    k.rect(0.6, 0.6, 0.3, 0.3, straw('#a08a50'), 0.04);
    k.stud(0.25, 0.3, 0.04, '#e8e0c8');
  }, 'above_walls');
}
for (const [i, name] of ['Mesa de Interrogatorio', 'Banco de Tortura'].entries()) {
  add(`torture_table_${i + 1}`, name, 'dungeon', 1.2, 2, 'tortura mesa mazmorra', (k) => {
    k.rect(0.08, 0.02, 0.84, 0.96, DARKWOOD, 0.04, { shadow: true });
    for (const y of [0.15, 0.85]) for (const x of [0.2, 0.8]) k.ring(x, y, 0.06, '#3a3e46', 0.03);
    k.lump(0.5, 0.55, 0.12, plain('#6a0a0a'), 8, 0.4);
    if (i) for (let j = 0; j < 4; j++) k.stroke([[0.15, 0.3 + j * 0.15], [0.85, 0.3 + j * 0.15]], '#3a3e46', 0.02, false);
  });
}
for (let v = 1; v <= 3; v++) {
  add(`bones_${v}`, `Restos Óseos ${v}`, 'dungeon', 1.2, 1.2, 'huesos restos', (k) => {
    for (let i = 0; i < 6 + v * 4; i++) {
      const x = k.between(0.15, 0.85);
      const y = k.between(0.15, 0.85);
      const a = k.between(0, TAU);
      k.stroke([[x - Math.cos(a) * 0.1, y - Math.sin(a) * 0.1], [x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1]], '#e8e0c8', 0.04);
    }
    if (v > 1) k.disc(0.5, 0.45, 0.1, plain('#e8e0c8'), { shadow: true });
  });
}
for (const [id, name, pose] of [['lying', 'Tumbado', 0], ['sitting', 'Sentado', 1], ['chained', 'Encadenado', 2], ['curled', 'Encogido', 3]] as const) {
  add(`skeleton_${id}`, `Esqueleto ${name}`, 'dungeon', 1, 1.6, 'esqueleto muerto', (k) => {
    const bone = '#e8e0c8';
    k.disc(0.5, 0.15, 0.1, plain(bone), { shadow: true });
    k.stroke([[0.5, 0.25], [0.5, pose === 3 ? 0.55 : 0.65]], bone, 0.04);
    for (let r = 0; r < 4; r++) k.stroke([[0.38, 0.3 + r * 0.06], [0.62, 0.3 + r * 0.06]], bone, 0.02, false);
    const arm = pose === 2 ? -0.15 : 0.15;
    k.stroke([[0.5, 0.3], [0.25, 0.3 + arm]], bone, 0.03);
    k.stroke([[0.5, 0.3], [0.75, 0.3 + arm]], bone, 0.03);
    k.stroke([[0.5, 0.65], [0.35, pose === 1 ? 0.75 : 0.95]], bone, 0.035);
    k.stroke([[0.5, 0.65], [0.65, pose === 1 ? 0.75 : 0.95]], bone, 0.035);
    if (pose === 2) for (const x of [0.25, 0.75]) k.ring(x, 0.15, 0.05, '#3a3e46', 0.02);
  });
}
const TRAPS: [string, string, (k: Kit) => void][] = [
  ['spikepit', 'Foso de Pinchos', (k) => { k.rect(0.05, 0.05, 0.9, 0.9, plain('#0e0c0a'), 0.04); for (let i = 0; i < 16; i++) k.poly([[0.12 + (i % 4) * 0.22, 0.2 + Math.floor(i / 4) * 0.2], [0.18 + (i % 4) * 0.22, 0.08 + Math.floor(i / 4) * 0.2], [0.24 + (i % 4) * 0.22, 0.2 + Math.floor(i / 4) * 0.2]], STEEL); }],
  ['beartrap', 'Cepo', (k) => { k.ring(0.5, 0.5, 0.3, '#5a606a', 0.05); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; k.poly([[0.5 + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3], [0.5 + Math.cos(a + 0.13) * 0.2, 0.5 + Math.sin(a + 0.13) * 0.2], [0.5 + Math.cos(a + 0.26) * 0.3, 0.5 + Math.sin(a + 0.26) * 0.3]], STEEL); } k.disc(0.5, 0.5, 0.08, IRON); }],
  ['plate', 'Placa de Presión', (k) => { k.rect(0.15, 0.15, 0.7, 0.7, DARKSTONE, 0.03); k.rect(0.22, 0.22, 0.56, 0.56, stone('#4a4740'), 0.02); }],
  ['saw', 'Sierra Giratoria', (k) => { k.rect(0.02, 0.44, 0.96, 0.12, plain('#0e0c0a'), 0.02); around(16, 0.3, 0.5, 0.5, (x, y) => k.dot(x, y, 0.04, '#c8d0da')); k.disc(0.5, 0.5, 0.28, STEEL); k.disc(0.5, 0.5, 0.06, IRON); }],
  ['arrows', 'Trampa de Flechas', (k) => { k.rect(0.05, 0.4, 0.9, 0.2, DARKSTONE, 0.02); for (let x = 0.12; x < 0.9; x += 0.13) k.disc(x, 0.5, 0.035, plain('#0e0c0a')); }],
];
for (const [id, name, draw] of TRAPS) add(`trap_${id}`, name, 'dungeon', 1, 1, 'trampa mazmorra', draw, 'below_floor');
for (const [id, name, m, lid] of [['stone', 'de Piedra', GRANITE, '#8b877e'], ['gold', 'Dorado', GOLD, '#d0a53f'], ['obsidian', 'de Obsidiana', DARKSTONE, '#2a2830'], ['jade', 'de Jade', stone('#3a8a6a'), '#3a8a6a']] as const) {
  add(`coffin_${id}`, `Sarcófago ${name}`, 'dungeon', 1.2, 2.4, 'sarcofago tumba', (k) => {
    k.poly([[0.5, 0.02], [0.92, 0.2], [0.85, 0.98], [0.15, 0.98], [0.08, 0.2]], m, { shadow: true });
    k.poly([[0.5, 0.08], [0.84, 0.22], [0.78, 0.92], [0.22, 0.92], [0.16, 0.22]], plain(shade(lid, 15)));
    k.oval(0.5, 0.24, 0.12, 0.08, plain(shade(lid, 30)));
    k.stroke([[0.5, 0.35], [0.5, 0.8]], shade(lid, -40), 0.03, false);
  });
}
for (const [i, name] of ['Mímico', 'Mímico Despierto'].entries()) {
  add(`mimic_${i + 1}`, name, 'dungeon', 1.2, 0.9, 'mimico cofre monstruo', (k) => {
    k.rect(0.05, 0.1, 0.9, 0.8, OAK, 0.06, { shadow: true });
    if (i) {
      k.rect(0.1, 0.3, 0.8, 0.4, plain('#5a0a1a'), 0.04);
      for (let j = 0; j < 8; j++) k.poly([[0.12 + j * 0.1, 0.3], [0.17 + j * 0.1, 0.42], [0.22 + j * 0.1, 0.3]], plain('#f2ecd8'));
      k.stroke([[0.3, 0.55], [0.5, 0.75], [0.7, 0.6]], '#c84a6a', 0.06, false, true);
    } else {
      k.rect(0.08, 0.45, 0.84, 0.06, IRON, 0.01);
      for (const x of [0.4, 0.6]) k.dot(x, 0.3, 0.03, '#e0b020');
    }
  });
}
for (const [id, name, hex] of [['blood', 'Sangre', '#6a0a0a'], ['slime', 'Limo', '#5ac03a'], ['acid', 'Ácido', '#c8e03a'], ['tar', 'Brea', '#1a1410']] as const) {
  add(`pool_${id}`, `Charco de ${name}`, 'dungeon', 1.4, 1.2, 'charco liquido suelo', (k) => {
    k.lump(0.5, 0.5, 0.45, liquid(hex), 12, 0.3, { edge: false });
    k.lump(0.45, 0.45, 0.2, liquid(shade(hex, 25)), 9, 0.3, { edge: false });
    if (id !== 'tar') k.glow(0.5, 0.5, 0.3, id === 'blood' ? '#6a0a0a' : hex, 0.3);
  }, 'below_floor');
}
for (let v = 1; v <= 2; v++) {
  add(`chainpile_${v}`, `Montón de Cadenas ${v}`, 'dungeon', 1, 1, 'cadenas grilletes', (k) => {
    for (let i = 0; i < 10 + v * 6; i++) k.ring(k.between(0.2, 0.8), k.between(0.2, 0.8), 0.05, '#5a606a', 0.025);
  });
}
for (const [id, name, hex] of [['black', 'Negro', '#1a1414'], ['blood', 'Sangriento', '#5a0a0a'], ['bone', 'de Huesos', '#e8e0c8']] as const) {
  add(`dark_altar_${id}`, `Altar ${name}`, 'dungeon', 1.6, 1, 'altar oscuro sacrificio', (k) => {
    k.rect(0.04, 0.08, 0.92, 0.84, DARKSTONE, 0.04, { shadow: true });
    k.rect(0.1, 0.16, 0.8, 0.68, plain(hex), 0.03);
    for (const x of [0.15, 0.85]) { k.disc(x, 0.3, 0.05, plain('#e8e0c8')); k.flame(x, 0.3, 0.04, ['#3a1a5a', '#7a3ab0', '#c08aff', '#ffffff']); }
  }, 'above_floor', ['#9a5ae0', 3, 0.6]);
}
for (let v = 1; v <= 3; v++) {
  add(`stalagmites_${v}`, `Estalagmitas ${v}`, 'dungeon', 1.2, 1.2, 'estalagmitas cueva roca', (k) => {
    for (let i = 0; i < 2 + v * 2; i++) {
      const x = k.between(0.2, 0.8);
      const y = k.between(0.2, 0.8);
      const r = k.between(0.08, 0.16);
      k.disc(x, y, r, stone('#6a665e'), { shadow: true });
      k.disc(x - r * 0.2, y - r * 0.2, r * 0.45, stone('#8a867e'));
    }
  }, 'above_walls');
}

// ============================== Temple (40) ==============================
const STATUE_MATS: [string, string, Mat][] = [['marble', 'de Mármol', MARBLE], ['bronze', 'de Bronce', COPPER], ['gold', 'de Oro', GOLD], ['jade', 'de Jade', stone('#4a9a7a')], ['obsidian', 'de Obsidiana', DARKSTONE]];
for (const [id, name, m] of STATUE_MATS) {
  for (const [pose, pname] of [['stand', 'Guardián'], ['pray', 'Orante']] as const) {
    add(`statue_${pose}_${id}`, `Estatua ${pname} ${name}`, 'temple', 1.2, 1.2, 'estatua templo', (k) => {
      k.rect(0.08, 0.08, 0.84, 0.84, GRANITE, 0.05, { shadow: true });
      k.oval(0.5, 0.56, 0.24, 0.22, m, { shadow: true });
      k.disc(0.5, 0.34, 0.12, m, { shadow: true });
      if (pose === 'stand') { k.stroke([[0.3, 0.5], [0.22, 0.2]], '#6a6e74', 0.04); k.poly([[0.22, 0.2], [0.18, 0.08], [0.26, 0.08]], STEEL); }
      else k.oval(0.5, 0.5, 0.08, 0.06, m);
    }, 'above_walls');
  }
}
for (const [gid, gname, hex] of GEMS) {
  add(`altar_${gid}`, `Altar de ${gname}`, 'temple', 1.8, 1, 'altar templo ofrenda', (k) => {
    k.rect(0.03, 0.08, 0.94, 0.84, MARBLE, 0.04, { shadow: true });
    k.rect(0.08, 0.16, 0.84, 0.68, cloth(shade(hex, -60)), 0.03);
    k.glow(0.5, 0.5, 0.3, hex, 0.5);
    k.stud(0.5, 0.5, 0.08, hex);
    for (const x of [0.2, 0.8]) { k.disc(x, 0.5, 0.05, plain('#f2ecd8')); k.flame(x, 0.5, 0.04); }
  }, 'above_floor', [hex, 3, 0.6]);
}
for (const [id, name, m] of [['marble', 'de Mármol', MARBLE], ['granite', 'de Granito', GRANITE], ['gold', 'Dorado', GOLD], ['jade', 'de Jade', stone('#4a9a7a')], ['obsidian', 'de Obsidiana', DARKSTONE], ['sandstone', 'de Arenisca', stone('#d8b880')]] as const) {
  add(`column_${id}`, `Columna ${name}`, 'temple', 1, 1, 'columna pilar templo', (k) => {
    k.rect(0.06, 0.06, 0.88, 0.88, m, 0.06, { shadow: true });
    k.disc(0.5, 0.5, 0.36, m, { shadow: true });
    around(12, 0.3, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], 'rgba(0,0,0,0.15)', 0.01, false));
  }, 'above_walls');
}
for (let v = 1; v <= 4; v++) {
  add(`candle_rack_${v}`, `Candelero de Ofrendas ${v}`, 'temple', 1.2, 0.6, 'velas candelero templo', (k) => {
    k.rect(0.03, 0.1, 0.94, 0.8, IRON, 0.04, { shadow: true });
    for (let i = 0; i < 4 + v * 2; i++) {
      const x = 0.08 + (i % (2 + v)) * (0.84 / (1 + v));
      const y = i < 2 + v ? 0.35 : 0.68;
      k.disc(x, y, 0.06, plain('#f2ecd8'));
      k.flame(x, y, 0.045);
    }
  }, 'above_floor', ['#ffc66e', 3, 0.8]);
}
for (const [gid, gname, hex] of GEMS) {
  add(`mosaic_${gid}`, `Mosaico Sagrado ${gname}`, 'temple', 2, 2, 'mosaico suelo templo', (k) => {
    k.disc(0.5, 0.5, 0.48, MARBLE);
    around(16, 0.4, 0.5, 0.5, (x, y, _, i) => k.disc(x, y, 0.05, plain(i % 2 ? hex : '#d8b66c'), { edge: false }));
    around(8, 0.22, 0.5, 0.5, (x, y) => k.poly([[0.5, 0.5], [x, y], [0.5 + (x - 0.5) * 0.6 + (y - 0.5) * 0.3, 0.5 + (y - 0.5) * 0.6 - (x - 0.5) * 0.3]], plain(shade(hex, -30)), { edge: false }));
    k.disc(0.5, 0.5, 0.08, plain('#d8b66c'), { edge: false });
  }, 'below_floor');
}
for (let v = 1; v <= 4; v++) {
  add(`tomb_niche_${v}`, `Nicho Funerario ${v}`, 'temple', 2, 0.6, 'nicho tumba cripta', (k) => {
    k.rect(0.01, 0.05, 0.98, 0.9, DARKSTONE, 0.03, { shadow: true });
    for (let i = 0; i < 4; i++) {
      k.rect(0.04 + i * 0.24, 0.15, 0.2, 0.7, plain('#1a1816'), 0.03);
      if ((i + v) % 2) k.disc(0.14 + i * 0.24, 0.5, 0.12, plain('#e8e0c8'));
    }
  });
}

// ============================== Magic (40) ==============================
for (const [gid, gname, hex] of GEMS) {
  add(`crystals_${gid}`, `Cristales de ${gname}`, 'magic', 1, 1, 'cristales magia gema', (k) => {
    k.glow(0.5, 0.5, 0.5, hex, 0.5);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const x = 0.5 + Math.cos(a) * 0.18;
      const y = 0.5 + Math.sin(a) * 0.18;
      k.poly([[x, y - 0.14], [x + 0.06, y], [x, y + 0.08], [x - 0.06, y]], liquid(i % 2 ? hex : shade(hex, 40)), { shadow: true });
    }
  }, 'above_floor', [hex, 3, 0.7]);
  add(`potion_set_${gid}`, `Pociones de ${gname}`, 'magic', 0.8, 0.6, 'pociones alquimia', (k) => {
    k.rect(0.04, 0.1, 0.92, 0.8, OAK, 0.06, { shadow: true });
    for (let i = 0; i < 5; i++) { const x = 0.14 + i * 0.18; k.disc(x, 0.5, 0.09, liquid(i % 2 ? hex : shade(hex, -40))); k.dot(x - 0.03, 0.46, 0.02, '#ffffff'); }
  });
  add(`rune_circle_${gid}`, `Círculo Arcano de ${gname}`, 'magic', 2, 2, 'circulo magia runas', (k) => {
    k.glow(0.5, 0.5, 0.5, hex, 0.35);
    for (const r of [0.44, 0.36]) k.ring(0.5, 0.5, r, hex, 0.012);
    around(12, 0.4, 0.5, 0.5, (x, y) => k.stroke([[x - 0.02, y - 0.02], [x + 0.02, y + 0.02]], hex, 0.01, false));
    const pts: P[] = Array.from({ length: 7 }, (_, i) => { const a = -Math.PI / 2 + (i * 3 * TAU) / 7; return [0.5 + Math.cos(a) * 0.33, 0.5 + Math.sin(a) * 0.33]; });
    k.stroke([...pts, pts[0]], hex, 0.01, false);
  }, 'below_floor', [hex, 3, 0.5]);
}
for (const [cid, cname, hex] of CLOTHS.slice(0, 4)) {
  add(`tome_stack_${cid}`, `Pila de Tomos ${cname}`, 'magic', 0.8, 0.8, 'libros tomos magia', (k) => {
    for (let i = 0; i < 4; i++) k.rect(0.15 + i * 0.03, 0.15 + i * 0.06, 0.6, 0.45, cloth(shade(hex, i * 12 - 20)), 0.04, { shadow: true, turn: (i - 1.5) * 0.08 });
    k.stud(0.5, 0.5, 0.04, '#d8b66c');
  });
}
for (const [gid, gname, hex] of GEMS.slice(0, 6)) {
  add(`orb_pedestal_${gid}`, `Orbe de ${gname}`, 'magic', 0.9, 0.9, 'orbe pedestal magia', (k) => {
    k.poly(Array.from({ length: 6 }, (_, i) => [0.5 + Math.cos((i / 6) * TAU) * 0.44, 0.5 + Math.sin((i / 6) * TAU) * 0.44] as P), MARBLE, { shadow: true });
    k.glow(0.5, 0.5, 0.4, hex, 0.7);
    k.disc(0.5, 0.5, 0.2, liquid(hex));
    k.dot(0.44, 0.44, 0.05, 'rgba(255,255,255,0.7)');
  }, 'above_floor', [hex, 3, 0.7]);
  add(`enchanted_sword_${gid}`, `Espada Encantada de ${gname}`, 'magic', 0.6, 1.4, 'espada encantada arma', (k) => {
    k.glow(0.5, 0.45, 0.6, hex, 0.5);
    k.poly([[0.5, 0.02], [0.58, 0.12], [0.56, 0.72], [0.44, 0.72], [0.42, 0.12]], STEEL, { shadow: true });
    k.stroke([[0.5, 0.08], [0.5, 0.7]], hex, 0.03, false);
    k.rect(0.2, 0.72, 0.6, 0.05, GOLD, 0.02);
    k.rect(0.45, 0.77, 0.1, 0.16, cloth('#3a2a1a'), 0.02);
    k.stud(0.5, 0.95, 0.04, hex);
  }, 'above_floor', [hex, 2, 0.5]);
}

// ============================== Storage (40) ==============================
for (const n of [1, 2, 3]) {
  for (const [wid, wname, hex] of [['oak', 'Roble', '#9a7244'], ['pine', 'Pino', '#c8a068'], ['dark', 'Oscura', '#5a3a22']] as const) {
    add(`crates_${n}_${wid}`, `${['Caja', 'Dos Cajas', 'Tres Cajas'][n - 1]} de ${wname}`, 'storage', n === 1 ? 0.9 : 1.6, n === 3 ? 1.6 : 0.9, 'caja almacen', (k) => {
      const spots: [number, number, number][] = n === 1 ? [[0.05, 0.05, 0.9]] : n === 2 ? [[0.02, 0.05, 0.48], [0.5, 0.05, 0.48]] : [[0.02, 0.5, 0.48], [0.5, 0.5, 0.48], [0.26, 0.04, 0.48]];
      for (const [x, y, s] of spots) {
        const h = n === 2 ? 0.9 : n === 3 ? 0.46 : s;
        k.rect(x, y, s, h, wood(hex), 0.03, { shadow: true });
        k.stroke([[x, y], [x + s, y + h]], shade(hex, -40), 0.02, false);
        k.stroke([[x + s, y], [x, y + h]], shade(hex, -40), 0.02, false);
      }
    });
  }
}
for (const [shape, sname] of [['pyramid', 'en Pirámide'], ['row', 'en Fila']] as const) {
  for (const [wid, wname, hex] of WOODS.slice(0, 3)) {
    add(`barrels_${shape}_${wid}`, `Barriles ${sname} (${wname})`, 'storage', 2, 1.2, 'barriles almacen', (k) => {
      const spots: P[] = shape === 'row' ? [[0.13, 0.5], [0.38, 0.5], [0.63, 0.5], [0.88, 0.5]] : [[0.2, 0.68], [0.5, 0.68], [0.8, 0.68], [0.35, 0.3], [0.65, 0.3]];
      for (const [x, y] of spots) { k.disc(x, y, 0.2, wood(hex), { shadow: true }); k.ring(x, y, 0.15, '#3a3e46', 0.02); }
    });
  }
}
for (const [id, name, m, band] of [['wood', 'de Madera', OAK, '#3a3e46'], ['iron', 'de Hierro', IRON, '#8a8e94'], ['gold', 'Dorado', GOLD, '#8a6a20'], ['red', 'Rojo', wood('#8e2424'), '#d8b66c'], ['blue', 'Azul', wood('#2a4878'), '#d8b66c']] as const) {
  add(`chest_${id}`, `Arcón ${name}`, 'storage', 1.2, 0.8, 'arcon baul cofre', (k) => {
    k.rect(0.05, 0.1, 0.9, 0.8, m, 0.08, { shadow: true });
    for (const x of [0.25, 0.75]) k.rect(x - 0.04, 0.1, 0.08, 0.8, plain(band), 0.01);
    k.rect(0.44, 0.4, 0.12, 0.2, plain(band), 0.02);
  });
}
for (const [id, name, ware] of [['tools', 'Herramientas', '#8a8e94'], ['jars', 'Tarros', '#b8643a'], ['sacks', 'Sacos', '#c8b080']] as const) {
  add(`storage_shelf_${id}`, `Estantería de ${name}`, 'storage', 2, 0.6, 'estanteria almacen', (k) => {
    k.rect(0.01, 0.06, 0.98, 0.88, wood('#7a5230'), 0.03, { shadow: true });
    for (let i = 0; i < 10; i++) {
      const x = 0.06 + i * 0.097;
      if (id === 'sacks') k.lump(x, 0.5, 0.15, cloth(ware), 7, 0.2);
      else if (id === 'jars') k.disc(x, 0.5, 0.13, plain(ware));
      else k.rect(x - 0.025, 0.2, 0.05, 0.6, metal(ware), 0.02);
    }
  });
}
for (const [id, name, draw] of [
  ['swords', 'Espadas', (k: Kit, x: number) => k.stroke([[x, 0.15], [x, 0.85]], '#c8d0da', 0.035)],
  ['spears', 'Lanzas', (k: Kit, x: number) => { k.stroke([[x, 0.08], [x, 0.92]], '#7a5230', 0.025); k.poly([[x, 0.02], [x + 0.025, 0.1], [x - 0.025, 0.1]], STEEL); }],
  ['axes', 'Hachas', (k: Kit, x: number) => { k.stroke([[x, 0.2], [x, 0.9]], '#7a5230', 0.03); k.poly([[x, 0.18], [x + 0.06, 0.12], [x + 0.06, 0.32], [x, 0.28]], STEEL); }],
  ['bows', 'Arcos', (k: Kit, x: number) => { k.ring(x, 0.5, 0.35, '#7a5230', 0.025, -1.2, 1.2); k.stroke([[x + 0.13, 0.17], [x + 0.13, 0.83]], '#e8e0c8', 0.006, false); }],
] as const) {
  add(`rack_${id}`, `Armero de ${name}`, 'storage', 1.6, 0.6, 'armero armas', (k) => {
    k.rect(0.02, 0.4, 0.96, 0.2, DARKWOOD, 0.03, { shadow: true });
    for (let i = 0; i < 5; i++) draw(k, 0.12 + i * 0.18);
  });
}
for (const [id, name, m] of [['iron', 'de Hierro', IRON], ['steel', 'de Acero', STEEL], ['gold', 'Dorada', GOLD], ['leather', 'de Cuero', cloth('#6a4a2a')]] as const) {
  add(`armor_${id}`, `Armadura ${name}`, 'storage', 0.9, 0.9, 'armadura soporte', (k) => {
    k.disc(0.5, 0.5, 0.42, DARKWOOD, { shadow: true });
    k.oval(0.5, 0.55, 0.3, 0.24, m, { shadow: true });
    k.disc(0.5, 0.3, 0.14, m, { shadow: true });
    for (const x of [0.2, 0.8]) k.disc(x, 0.45, 0.1, m);
  });
}
for (const [id, name, hex] of [['iron', 'Hierro', '#6a5a4a'], ['gold', 'Oro', '#d0a53f'], ['copper', 'Cobre', '#b56a3c'], ['coal', 'Carbón', '#1e1e22'], ['silver', 'Plata', '#c8ccd2'], ['crystal', 'Cristal', '#7ad0f0']] as const) {
  add(`ore_${id}`, `Mineral de ${name}`, 'storage', 1, 0.9, 'mineral mina roca', (k) => {
    for (let i = 0; i < 12; i++) k.lump(k.between(0.2, 0.8), k.between(0.2, 0.8), k.between(0.07, 0.13), stone(i % 3 ? '#5a564e' : hex), 6, 0.3, { shadow: i < 3 });
    for (let i = 0; i < 8; i++) k.dot(k.between(0.25, 0.75), k.between(0.25, 0.75), 0.02, hex);
  });
}
for (const [id, name, m] of [['iron', 'de Hierro', IRON], ['black', 'Negro', metal('#24272d')], ['bronze', 'de Bronce', COPPER]] as const) {
  add(`anvil_${id}`, `Yunque ${name}`, 'storage', 1, 0.6, 'yunque herreria', (k) => {
    k.rect(0.3, 0.2, 0.4, 0.6, OAK, 0.04, { shadow: true });
    k.poly([[0.02, 0.3], [0.85, 0.3], [0.98, 0.5], [0.85, 0.7], [0.02, 0.7]], m, { shadow: true });
  });
}

// ============================== Camp (30) ==============================
for (const [cid, cname, hex] of CLOTHS) {
  add(`round_tent_${cid}`, `Tienda Redonda ${cname}`, 'camp', 2.2, 2.2, 'tienda campamento', (k) => {
    around(10, 0.46, 0.5, 0.5, (x, y, a, i) => k.poly([[0.5, 0.5], [x, y], [0.5 + Math.cos(a + TAU / 10) * 0.46, 0.5 + Math.sin(a + TAU / 10) * 0.46]], cloth(i % 2 ? hex : shade(hex, 22)), { shadow: i === 0 }));
    k.disc(0.5, 0.5, 0.05, DARKWOOD);
  }, 'above_walls');
}
for (const [cid, cname, hex] of CLOTHS.slice(0, 6)) {
  add(`bedroll_${cid}`, `Saco de Dormir ${cname}`, 'camp', 0.9, 1.8, 'saco dormir campamento', (k) => {
    k.rect(0.1, 0.04, 0.8, 0.92, cloth(hex), 0.3, { shadow: true });
    k.rect(0.16, 0.06, 0.68, 0.18, cloth('#e8e0cc'), 0.3);
    k.stroke([[0.12, 0.5], [0.88, 0.5]], shade(hex, -40), 0.015, false);
  });
}
for (const [id, name, size, embers] of [['small', 'Pequeña', 0.18, false], ['large', 'Grande', 0.3, false], ['embers', 'de Brasas', 0.22, true], ['cooking', 'con Espetón', 0.22, false]] as const) {
  add(`campfire_${id}`, `Hoguera ${name}`, 'camp', 1.4, 1.4, 'hoguera fuego campamento', (k) => {
    around(9, 0.34, 0.5, 0.5, (x, y) => k.lump(x, y, 0.08, GRANITE, 7, 0.25, { shadow: true }));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; k.stroke([[0.5 - Math.cos(a) * 0.2, 0.5 - Math.sin(a) * 0.2], [0.5 + Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2]], '#4a2e18', 0.06); }
    if (embers) { k.glow(0.5, 0.5, 0.3, '#ff5a1a', 0.7); for (let i = 0; i < 10; i++) k.dot(k.between(0.38, 0.62), k.between(0.38, 0.62), 0.02, '#ff8a2a'); }
    else k.flame(0.5, 0.5, size);
    if (id === 'cooking') { k.stroke([[0.1, 0.5], [0.9, 0.5]], '#3a3e46', 0.03); k.oval(0.5, 0.5, 0.14, 0.07, plain('#a85a20')); }
  }, 'above_floor', ['#ff8c2e', embers ? 3 : 4 + size * 10, embers ? 0.7 : 1]);
}
for (let v = 1; v <= 2; v++) {
  add(`log_bench_${v}`, `Tronco Asiento ${v}`, 'camp', 2, 0.6, 'tronco asiento', (k) => {
    k.rect(0.02, 0.15, 0.96, 0.7, wood(v === 1 ? '#7a5230' : '#5a3a22'), 0.4, { shadow: true });
    for (const x of [0.04, 0.96]) k.ring(x, 0.5, 0.18, '#b08a5a', 0.03);
  });
}
for (const [id, name, hex] of [['furs', 'Pieles', '#7a5a3a'], ['food', 'Provisiones', '#c8a060'], ['arrows', 'Flechas', '#a07a4a'], ['rope', 'Cuerdas', '#b89a60']] as const) {
  add(`bundle_${id}`, `Fardo de ${name}`, 'camp', 0.9, 0.7, 'fardo provisiones viaje', (k) => {
    k.lump(0.5, 0.5, 0.4, cloth(hex), 9, 0.2, { shadow: true });
    k.stroke([[0.15, 0.5], [0.85, 0.5]], '#4a2e18', 0.04, false);
    k.stroke([[0.5, 0.15], [0.5, 0.85]], '#4a2e18', 0.04, false);
  });
}
for (const [cid, cname, hex] of CLOTHS.slice(0, 6)) {
  add(`war_banner_${cid}`, `Estandarte de Guerra ${cname}`, 'camp', 0.8, 0.8, 'estandarte bandera campamento', (k) => {
    k.disc(0.5, 0.5, 0.07, DARKWOOD, { shadow: true });
    k.poly([[0.5, 0.45], [0.95, 0.3], [0.9, 0.5], [0.95, 0.7], [0.5, 0.55]], cloth(hex), { shadow: true });
    k.stud(0.72, 0.5, 0.05, '#d8b66c');
  }, 'above_walls');
}

// ============================== Nature (60) ==============================
const TREES: [string, string, string[], number][] = [
  ['oak', 'Roble', ['#2e5a22', '#3a6a2a', '#4a7a32'], 0.1], ['maple', 'Arce Rojo', ['#a02a1a', '#c8401e', '#e05a2a'], 0.1],
  ['birch', 'Abedul', ['#7a9a3a', '#8aaa4a', '#a0c060'], 0.08], ['pinedark', 'Abeto Oscuro', ['#1a3a2a', '#24503a', '#2e6046'], 0.06],
  ['cherry', 'Cerezo', ['#e8a0b8', '#f0b8c8', '#d888a8'], 0.09], ['jungle', 'Árbol Tropical', ['#1a6a2a', '#2a8a3a', '#3aa04a'], 0.14],
  ['aspen', 'Álamo Dorado', ['#c8a020', '#e0b830', '#a88a1a'], 0.08], ['olive', 'Olivo', ['#6a7a4a', '#7a8a5a', '#8a9a6a'], 0.07],
  ['cypress', 'Ciprés', ['#2a4a2a', '#345a34', '#1e3a1e'], 0.05], ['snowfir', 'Abeto Nevado', ['#e8eef2', '#2e5040', '#f6f8fa'], 0.07],
  ['purple', 'Jacarandá', ['#7a4ab0', '#9a6ad0', '#6a3aa0'], 0.08], ['willowg', 'Sauce Dorado', ['#a0a03a', '#b8b84a', '#8a8a2a'], 0.07],
];
for (const [id, name, colors, leaf] of TREES) {
  for (const [size, sname, s] of [['big', 'Grande', 3], ['small', 'Joven', 1.6]] as const) {
    add(`tree_${id}_${size}`, `${name} ${sname}`, 'nature', s, s, 'arbol bosque', (k) => {
      k.disc(0.5, 0.5, 0.48, plain('rgba(0,0,0,0.18)'), { edge: false });
      k.foliage(0.5, 0.5, 0.46, colors, size === 'big' ? 46 : 26, leaf);
      if (id === 'snowfir') for (let i = 0; i < 10; i++) k.disc(k.between(0.25, 0.75), k.between(0.25, 0.75), 0.06, plain('#ffffff'), { edge: false });
    }, 'above_walls');
  }
}
for (const [cid, cname, hex] of [['green', 'Verde', '#3a6a2a'], ['dark', 'Oscuro', '#24401e'], ['lime', 'Lima', '#7aa040'], ['red', 'Rojizo', '#8a3a2a'], ['blue', 'Azulado', '#3a6a6a'], ['silver', 'Plateado', '#8a9a8a'], ['yellow', 'Amarillento', '#a8a03a'], ['purple', 'Morado', '#5a3a6a']] as const) {
  add(`shrub_${cid}`, `Matorral ${cname}`, 'nature', 1.2, 1.2, 'arbusto matorral', (k) => k.foliage(0.5, 0.5, 0.44, [hex, shade(hex, 25), shade(hex, -20)], 24, 0.12));
}
for (const [cid, cname, hex] of [['red', 'Rojas', '#d02030'], ['yellow', 'Amarillas', '#f0d030'], ['blue', 'Azules', '#3a6ae0'], ['white', 'Blancas', '#f2f0ea'], ['pink', 'Rosas', '#f080b0'], ['purple', 'Lilas', '#a060d0'], ['orange', 'Naranjas', '#f08a1c'], ['mixed', 'Variadas', '']] as const) {
  add(`flowers_${cid}`, `Flores ${cname}`, 'nature', 1.2, 1.2, 'flores jardin', (k) => {
    k.foliage(0.5, 0.5, 0.42, ['#3a6a2a', '#4a7a32'], 14, 0.08);
    for (let i = 0; i < 26; i++) k.stud(k.between(0.15, 0.85), k.between(0.15, 0.85), 0.035, hex || k.pick(['#d02030', '#f0d030', '#3a6ae0', '#f080b0']));
  });
}
for (const [id, name, hex] of [['granite', 'Granito', '#8b877e'], ['sandstone', 'Arenisca', '#c8a878'], ['slate', 'Pizarra', '#4a525a'], ['basalt', 'Basalto', '#2e2e32'], ['mossy', 'Musgosa', '#6a7a5a']] as const) {
  add(`rock_${id}`, `Roca de ${name}`, 'nature', 1.2, 1, 'roca piedra', (k) => {
    k.lump(0.5, 0.5, 0.44, stone(hex), 9, 0.2, { shadow: true });
    k.lump(0.44, 0.42, 0.24, stone(shade(hex, 20)), 8, 0.25);
    if (id === 'mossy') k.lump(0.6, 0.6, 0.15, plain('#4a7a2a'), 8, 0.4);
  });
  add(`rocks_${id}`, `Rocas de ${name}`, 'nature', 1.6, 1.2, 'rocas piedras', (k) => {
    for (let i = 0; i < 6; i++) k.lump(k.between(0.2, 0.8), k.between(0.2, 0.8), k.between(0.1, 0.18), stone(shade(hex, k.between(-15, 15))), 8, 0.25, { shadow: true });
  });
}
for (const [cid, cname, hex] of [['red', 'Rojas', '#c8202a'], ['brown', 'Marrones', '#8a5a3a'], ['blue', 'Azules', '#3a7ae0'], ['glow', 'Luminosas', '#5af0c0'], ['purple', 'Moradas', '#9a4ad0']] as const) {
  add(`mushrooms_${cid}`, `Setas ${cname}`, 'nature', 1, 1, 'setas hongos bosque', (k) => {
    if (cid === 'glow') k.glow(0.5, 0.5, 0.45, hex, 0.5);
    for (let i = 0; i < 7; i++) { const x = k.between(0.2, 0.8); const y = k.between(0.2, 0.8); k.disc(x, y, k.between(0.07, 0.12), plain(hex), { shadow: true }); k.dot(x - 0.02, y - 0.02, 0.015, '#f2f0ea'); }
  }, 'above_floor', cid === 'glow' ? [hex, 2.5, 0.6] : undefined);
}
for (const [id, name, hex, long] of [['stump_oak', 'Tocón de Roble', '#7a5230', false], ['stump_birch', 'Tocón de Abedul', '#e0d8c8', false], ['log_mossy', 'Tronco Musgoso', '#5a4a2a', true], ['log_birch', 'Tronco de Abedul', '#e0d8c8', true], ['log_dark', 'Tronco Podrido', '#3a2a1a', true]] as const) {
  add(id, name, 'nature', long ? 2.4 : 1, long ? 0.8 : 1, 'tronco madera bosque', (k) => {
    if (long) { k.rect(0.02, 0.15, 0.96, 0.7, wood(hex), 0.45, { shadow: true }); k.ring(0.06, 0.5, 0.22, shade(hex, 40), 0.04); if (id === 'log_mossy') k.lump(0.5, 0.4, 0.2, plain('#4a7a2a'), 9, 0.4); }
    else { k.disc(0.5, 0.5, 0.4, wood(hex), { shadow: true }); for (const r of [0.3, 0.2, 0.1]) k.ring(0.5, 0.5, r, shade(hex, -30), 0.015); }
  });
}

// ============================== Rugs (25) ==============================
const RUG_PATTERNS: [string, string, (k: Kit, a: string, b: string) => void][] = [
  ['stripes', 'a Rayas', (k, a, b) => { for (let i = 0; i < 7; i++) k.rect(0.06, 0.1 + i * 0.115, 0.88, 0.06, cloth(i % 2 ? a : b), 0, { edge: false }); }],
  ['border', 'con Cenefa', (k, a, b) => { k.rect(0.12, 0.2, 0.76, 0.6, cloth(b), 0.02, { edge: false }); k.rect(0.18, 0.28, 0.64, 0.44, cloth(a), 0.02, { edge: false }); }],
  ['medallion', 'con Medallón', (k, a, b) => { k.oval(0.5, 0.5, 0.25, 0.3, cloth(b), { edge: false }); k.oval(0.5, 0.5, 0.15, 0.18, cloth(a), { edge: false }); }],
  ['diamonds', 'de Rombos', (k, a, b) => { for (let i = 0; i < 4; i++) k.poly([[0.2 + i * 0.2, 0.3], [0.28 + i * 0.2, 0.5], [0.2 + i * 0.2, 0.7], [0.12 + i * 0.2, 0.5]], cloth(i % 2 ? b : '#e8d8b0'), { edge: false }); void a; }],
  ['checker', 'Ajedrezada', (k, a, b) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2) k.rect(0.06 + c * 0.1467, 0.1 + r * 0.2, 0.1467, 0.2, cloth(b), 0, { edge: false }); void a; }],
];
for (const [pid, pname, pattern] of RUG_PATTERNS) {
  for (const [cid, cname, hex] of CLOTHS.slice(0, 5)) {
    add(`rug_${pid}_${cid}`, `Alfombra ${pname} ${cname}`, 'rugs', 2.2, 1.5, 'alfombra tapiz', (k) => {
      k.rect(0.02, 0.04, 0.96, 0.92, cloth('#d8c8a0'), 0.03);
      k.rect(0.06, 0.1, 0.88, 0.8, cloth(hex), 0.02);
      pattern(k, hex, shade(hex, 50));
    }, 'below_floor');
  }
}

void [gold, PALEWOOD, metal];

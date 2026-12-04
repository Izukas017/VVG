// Gato MapMaker, second wave of hand-drawn classic models (one painter each).
import type { PropCategory, PropDefinition, PropLayer } from '../../types/map';
import {
  cloth, COPPER, DARKSTONE, DARKWOOD, GOLD, GRANITE, IRON, type Kit, LINEN, liquid, MARBLE, metal, OAK,
  PALEWOOD, type Painter, plain, STEEL, stone, straw, WATER, wood,
} from './kit';

type P = [number, number];
const TAU = Math.PI * 2;

export const CLASSIC_MORE_PROPS: PropDefinition[] = [];
export const CLASSIC_MORE: Record<string, Painter> = {};
export const CLASSIC_MORE_LIGHTS: Record<string, { color: string; radius: number; intensity: number }> = {};

function add(
  id: string, name: string, category: PropCategory, w: number, h: number, tags: string, paint: Painter,
  layer: PropLayer = 'above_floor', light?: [string, number, number?]
) {
  if (CLASSIC_MORE[id]) throw new Error(`Duplicate classic object ${id}`);
  CLASSIC_MORE_PROPS.push({
    id, name, category, widthTiles: w, heightTiles: h, defaultLayer: layer,
    defaultShadow: layer !== 'below_floor', tags: tags.split(' '),
  });
  CLASSIC_MORE[id] = paint;
  if (light) CLASSIC_MORE_LIGHTS[id] = { color: light[0], radius: light[1], intensity: light[2] ?? 1 };
}

const around = (n: number, r: number, cx: number, cy: number, draw: (x: number, y: number, a: number) => void) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    draw(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a);
  }
};

// ======================= Furniture =======================
for (const [id, name, c] of [['red', 'Rojo', '#8e2424'], ['green', 'Verde', '#2e5e34'], ['blue', 'Azul', '#2a4878'], ['ochre', 'Ocre', '#b07a2a']] as const) {
  add(`armchair_${id}`, `Sillón ${name}`, 'furniture', 1, 1, 'sillon butaca asiento', (k) => {
    k.rect(0.06, 0.06, 0.88, 0.88, DARKWOOD, 0.18, { shadow: true });
    k.rect(0.1, 0.08, 0.8, 0.28, cloth(c), 0.16);
    for (const x of [0.1, 0.74]) k.rect(x, 0.3, 0.16, 0.6, cloth(c), 0.1);
    k.rect(0.26, 0.36, 0.48, 0.54, cloth(c), 0.12, { shadow: true });
    for (const x of [0.3, 0.5, 0.7]) k.stud(x, 0.18, 0.02, '#d8b66c');
  });
}
for (const [id, name, m] of [['oak', 'Roble', OAK], ['dark', 'Nogal', DARKWOOD]] as const) {
  add(`dresser_${id}`, `Cómoda de ${name}`, 'furniture', 1.6, 0.7, 'comoda cajones mueble', (k) => {
    k.rect(0.02, 0.06, 0.96, 0.88, m, 0.05, { shadow: true });
    k.rect(0.06, 0.12, 0.88, 0.76, wood('#a07444'), 0.03);
    for (let i = 0; i < 3; i++) k.stud(0.25 + i * 0.25, 0.5, 0.035, '#d8b66c');
    k.disc(0.2, 0.3, 0.07, cloth('#e8dcc0'));
    k.rect(0.68, 0.22, 0.16, 0.16, liquid('#9ac8d8'), 0.02);
  });
}
add('bunk_bed', 'Litera', 'furniture', 1.2, 2.1, 'litera cama cuartel', (k) => {
  k.rect(0.03, 0.02, 0.94, 0.96, DARKWOOD, 0.06, { shadow: true });
  k.rect(0.09, 0.08, 0.82, 0.84, LINEN, 0.06);
  k.rect(0.18, 0.1, 0.64, 0.15, cloth('#f6f0e0'), 0.12, { shadow: true });
  k.rect(0.07, 0.32, 0.86, 0.62, cloth('#6a5a3a'), 0.08, { shadow: true });
  for (const [x, y] of [[0.05, 0.04], [0.95, 0.04], [0.05, 0.96], [0.95, 0.96]] as P[]) k.disc(x, y, 0.05, OAK);
  k.stroke([[0.95, 0.3], [0.95, 0.7]], '#4a2e18', 0.04);
});
add('cradle', 'Cuna de Madera', 'furniture', 0.8, 1.2, 'cuna bebe', (k) => {
  k.oval(0.5, 0.5, 0.46, 0.47, OAK, { shadow: true });
  k.oval(0.5, 0.52, 0.36, 0.4, LINEN);
  k.oval(0.5, 0.2, 0.2, 0.1, cloth('#f6f0e0'));
  k.oval(0.5, 0.62, 0.32, 0.28, cloth('#c87a8a'));
});
add('coat_rack', 'Perchero', 'furniture', 0.6, 0.6, 'perchero capa sombrero', (k) => {
  k.disc(0.5, 0.5, 0.18, DARKWOOD, { shadow: true });
  around(4, 0.28, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], '#4a2e18', 0.05));
  k.lump(0.32, 0.36, 0.17, cloth('#5a2a2a'), 8, 0.3, { shadow: true });
  k.disc(0.7, 0.66, 0.14, cloth('#3a3a2a'));
});
add('clock_tall', 'Reloj de Pie', 'furniture', 0.8, 0.6, 'reloj pendulo', (k) => {
  k.rect(0.08, 0.08, 0.84, 0.84, DARKWOOD, 0.08, { shadow: true });
  k.disc(0.5, 0.42, 0.26, MARBLE);
  k.ring(0.5, 0.42, 0.26, '#c8a040', 0.03);
  k.stroke([[0.5, 0.42], [0.5, 0.26]], '#222', 0.025, false);
  k.stroke([[0.5, 0.42], [0.62, 0.48]], '#222', 0.02, false);
  k.disc(0.5, 0.8, 0.07, GOLD);
});
add('harp', 'Arpa', 'furniture', 0.9, 1.2, 'arpa musica instrumento', (k) => {
  k.poly([[0.15, 0.95], [0.2, 0.05], [0.85, 0.3], [0.3, 0.95]], wood('#b48a3a'), { shadow: true });
  k.poly([[0.28, 0.85], [0.3, 0.18], [0.72, 0.34]], plain('#2a1a10'));
  for (let i = 0; i < 9; i++) k.stroke([[0.3 + i * 0.045, 0.2 + i * 0.016], [0.3 + i * 0.01, 0.85]], '#f0e0a0', 0.008, false);
});
add('globe_stand', 'Globo Terráqueo', 'furniture', 0.8, 0.8, 'globo mapa mundo estudio', (k) => {
  k.disc(0.5, 0.5, 0.44, DARKWOOD, { shadow: true });
  k.disc(0.5, 0.5, 0.34, liquid('#3a7aa0'));
  for (let i = 0; i < 4; i++) k.lump(0.3 + i * 0.13, 0.4 + (i % 2) * 0.2, 0.08, plain('#6a8a3a'), 7, 0.4);
  k.ring(0.5, 0.5, 0.38, '#c8a040', 0.025);
});
for (const [id, name, c] of [['red', 'Rojo', '#8e2424'], ['green', 'Verde', '#2e5e34']] as const) {
  add(`footstool_${id}`, `Escabel ${name}`, 'furniture', 0.6, 0.5, 'escabel reposapies', (k) => {
    k.rect(0.06, 0.08, 0.88, 0.84, DARKWOOD, 0.2, { shadow: true });
    k.rect(0.12, 0.16, 0.76, 0.68, cloth(c), 0.22);
    k.stud(0.5, 0.5, 0.04, '#d8b66c');
  });
}
add('canopy_bed', 'Cama con Dosel', 'furniture', 2.2, 2.6, 'cama dosel noble', (k) => {
  k.rect(0.04, 0.02, 0.92, 0.96, DARKWOOD, 0.04, { shadow: true });
  k.rect(0.09, 0.07, 0.82, 0.86, LINEN, 0.04);
  for (const x of [0.15, 0.5]) k.rect(x, 0.09, 0.32, 0.13, cloth('#f6f0e0'), 0.12, { shadow: true });
  k.rect(0.07, 0.3, 0.86, 0.66, cloth('#5a1e3a'), 0.06, { shadow: true });
  k.stroke([[0.1, 0.42], [0.9, 0.42]], '#d8b66c', 0.02, false);
  for (const x of [0.02, 0.98]) k.rect(x - 0.03, 0.02, 0.06, 0.96, cloth('#7a2a4a'), 0.02, { shadow: true });
  for (const [x, y] of [[0.05, 0.03], [0.95, 0.03], [0.05, 0.97], [0.95, 0.97]] as P[]) k.disc(x, y, 0.045, GOLD);
});
add('side_table', 'Mesita Auxiliar', 'furniture', 0.6, 0.6, 'mesita auxiliar noche', (k) => {
  k.disc(0.5, 0.5, 0.44, OAK, { shadow: true });
  k.ring(0.5, 0.5, 0.36, '#c49a5e', 0.02);
  k.disc(0.38, 0.42, 0.1, plain('#e8dcc0'));
  k.flame(0.38, 0.42, 0.05);
  k.rect(0.52, 0.5, 0.22, 0.16, cloth('#6a2a1a'), 0.02);
});

// ======================= Village =======================
add('produce_cart', 'Carro de Verduras', 'village', 1.6, 1.2, 'carro verduras mercado', (k) => {
  for (const x of [0.04, 0.96]) k.rect(x - 0.04, 0.35, 0.08, 0.3, DARKWOOD, 0.03);
  k.rect(0.1, 0.08, 0.8, 0.84, OAK, 0.04, { shadow: true });
  k.boards(0.12, 0.1, 0.76, 0.8, wood('#8a5c34'), 5);
  for (let i = 0; i < 24; i++) k.stud(k.between(0.18, 0.82), k.between(0.18, 0.82), 0.05, k.pick(['#c8202a', '#e08a1c', '#7ac83a', '#d8c04a', '#6a2a8a']));
});
add('water_pump', 'Bomba de Agua', 'village', 0.8, 0.8, 'bomba agua pozo', (k) => {
  k.rect(0.1, 0.4, 0.8, 0.5, stone('#7a766e'), 0.1, { shadow: true });
  k.rect(0.18, 0.48, 0.64, 0.34, WATER, 0.08);
  k.disc(0.5, 0.25, 0.14, IRON, { shadow: true });
  k.stroke([[0.5, 0.25], [0.85, 0.12]], '#3a3e46', 0.05);
});
add('laundry_basket', 'Cesto de Ropa', 'village', 0.7, 0.7, 'cesto ropa colada', (k) => {
  k.disc(0.5, 0.5, 0.44, straw('#c8a060'), { shadow: true });
  k.ring(0.5, 0.5, 0.38, '#8a6a3a', 0.03);
  for (let i = 0; i < 6; i++) k.lump(k.between(0.32, 0.68), k.between(0.32, 0.68), 0.13, cloth(k.pick(['#e8e0cc', '#8aa0c0', '#c87a6a', '#f2f0ea'])), 7, 0.3);
});
add('flower_pots', 'Macetas con Flores', 'village', 1.2, 0.5, 'macetas flores', (k) => {
  for (let i = 0; i < 3; i++) {
    const x = 0.18 + i * 0.32;
    k.disc(x, 0.5, 0.36, plain('#b8643a'), { shadow: true });
    k.foliage(x, 0.5, 0.28, ['#3a7a3a', '#4a8a4a'], 8, 0.1);
    for (let j = 0; j < 4; j++) k.stud(x + k.between(-0.1, 0.1), k.between(0.35, 0.65), 0.05, ['#e03a5a', '#f0d030', '#b04ad0'][i]);
  }
});
add('milk_churns', 'Lecheras', 'village', 1, 0.6, 'lechera leche granja', (k) => {
  for (const x of [0.25, 0.55, 0.8]) {
    k.disc(x, 0.5, 0.32, STEEL, { shadow: true });
    k.disc(x, 0.5, 0.15, metal('#6a727e'));
  }
});
add('sacks_stack', 'Pila de Sacos', 'village', 1.4, 1, 'sacos grano harina', (k) => {
  for (const [x, y] of [[0.25, 0.65], [0.55, 0.68], [0.8, 0.62], [0.4, 0.35], [0.68, 0.36]] as P[]) {
    k.lump(x, y, 0.22, cloth('#c8b080'), 9, 0.15, { shadow: true });
    k.stroke([[x - 0.06, y - 0.12], [x + 0.06, y - 0.12]], '#8a7040', 0.02, false);
  }
});
add('bench_wood', 'Banco de Madera', 'village', 2, 0.6, 'banco madera asiento', (k) => {
  k.rect(0.02, 0.12, 0.96, 0.76, OAK, 0.05, { shadow: true });
  k.boards(0.03, 0.14, 0.94, 0.72, wood('#9a6a3a'), 3, false);
});
add('town_bell', 'Campana del Pueblo', 'village', 1, 1, 'campana pueblo alarma', (k) => {
  for (const x of [0.12, 0.88]) k.rect(x - 0.06, 0.1, 0.12, 0.8, DARKWOOD, 0.03, { shadow: true });
  k.rect(0.06, 0.1, 0.88, 0.12, DARKWOOD, 0.03);
  k.disc(0.5, 0.55, 0.26, COPPER, { shadow: true });
  k.disc(0.5, 0.55, 0.12, metal('#5a3a1e'));
});
add('fountain_small', 'Fuente Pequeña', 'village', 1.4, 1.4, 'fuente agua plaza', (k) => {
  k.disc(0.5, 0.5, 0.46, GRANITE, { shadow: true });
  k.disc(0.5, 0.5, 0.38, WATER);
  k.disc(0.5, 0.5, 0.12, MARBLE, { shadow: true });
  around(8, 0.22, 0.5, 0.5, (x, y) => k.dot(x, y, 0.02, 'rgba(255,255,255,0.7)'));
});
add('firewood_rack', 'Leñero', 'village', 1.6, 0.6, 'leña troncos', (k) => {
  k.rect(0.02, 0.06, 0.96, 0.88, DARKWOOD, 0.03, { shadow: true });
  for (let i = 0; i < 14; i++) k.disc(0.08 + (i % 7) * 0.14, i < 7 ? 0.32 : 0.68, 0.14, wood(k.pick(['#9a6a3a', '#8a5c34', '#a87a4a'])));
});
add('haystack_square', 'Paca de Heno', 'village', 1.2, 0.8, 'heno paja granja', (k) => {
  k.rect(0.04, 0.06, 0.92, 0.88, straw('#d8b860'), 0.06, { shadow: true });
  for (const y of [0.35, 0.65]) k.stroke([[0.04, y], [0.96, y]], '#8a6a2a', 0.025, false);
});
add('barrel_rain', 'Barril de Lluvia', 'village', 0.8, 0.8, 'barril agua lluvia', (k) => {
  k.disc(0.5, 0.5, 0.44, OAK, { shadow: true });
  k.ring(0.5, 0.5, 0.4, '#3a3e46', 0.04);
  k.disc(0.5, 0.5, 0.32, WATER);
  k.dot(0.42, 0.42, 0.04, 'rgba(255,255,255,0.6)');
});

// ======================= Tavern =======================
add('table_square', 'Mesa Cuadrada', 'tavern', 1.4, 1.4, 'mesa taberna cuadrada', (k) => {
  for (const [x, y] of [[0.5, 0.06], [0.5, 0.94], [0.06, 0.5], [0.94, 0.5]] as P[]) k.disc(x, y, 0.1, OAK, { shadow: true });
  k.rect(0.14, 0.14, 0.72, 0.72, DARKWOOD, 0.04, { shadow: true });
  k.boards(0.16, 0.16, 0.68, 0.68, OAK, 4);
  for (const [x, y] of [[0.35, 0.35], [0.65, 0.62]] as P[]) { k.disc(x, y, 0.07, metal('#8f9aa8')); k.dot(x, y, 0.045, '#d99a2a'); }
});
add('dice_table', 'Mesa de Dados', 'tavern', 1.4, 1, 'dados juego apuestas', (k) => {
  k.rect(0.04, 0.06, 0.92, 0.88, DARKWOOD, 0.08, { shadow: true });
  k.rect(0.1, 0.14, 0.8, 0.72, cloth('#2a5a34'), 0.06);
  for (const [x, y] of [[0.4, 0.45], [0.5, 0.55]] as P[]) { k.rect(x - 0.04, y - 0.05, 0.08, 0.1, plain('#f2f0ea'), 0.02); k.dot(x, y, 0.012, '#111'); }
  for (let i = 0; i < 8; i++) k.stud(k.between(0.2, 0.8), k.between(0.25, 0.75), 0.025, '#d8b040');
});
add('bread_oven', 'Horno de Pan', 'tavern', 1.4, 1.4, 'horno pan panaderia', (k) => {
  k.disc(0.5, 0.5, 0.46, stone('#9a6a4a'), { shadow: true });
  k.disc(0.5, 0.5, 0.32, stone('#7a4a32'));
  k.rect(0.36, 0.8, 0.28, 0.16, plain('#1a0a04'), 0.06);
  k.glow(0.5, 0.88, 0.25, '#ff8a2f', 0.7);
  k.flame(0.5, 0.9, 0.06);
}, 'above_floor', ['#ff8a2f', 3, 0.8]);
add('cheese_wheels', 'Ruedas de Queso', 'tavern', 1, 0.7, 'queso comida', (k) => {
  for (const [x, y] of [[0.28, 0.5], [0.72, 0.5], [0.5, 0.35]] as P[]) {
    k.disc(x, y, 0.28, plain('#e8c050'), { shadow: true });
    k.ring(x, y, 0.22, '#c89a30', 0.02);
  }
  k.poly([[0.5, 0.35], [0.7, 0.3], [0.68, 0.45]], plain('#f6dc7a'));
});
add('hanging_hams', 'Jamones Colgados', 'tavern', 1.4, 0.5, 'jamon embutido despensa', (k) => {
  k.stroke([[0.02, 0.15], [0.98, 0.15]], '#4a2e18', 0.06);
  for (let i = 0; i < 4; i++) {
    const x = 0.14 + i * 0.24;
    k.stroke([[x, 0.15], [x, 0.3]], '#c8b080', 0.02, false);
    k.oval(x, 0.6, 0.09, 0.3, plain('#9a3a2a'), { shadow: true });
    k.oval(x, 0.6, 0.05, 0.22, plain('#c86a5a'));
  }
}, 'above_walls');
add('serving_tray', 'Bandeja con Jarras', 'tavern', 0.7, 0.7, 'bandeja jarras cerveza', (k) => {
  k.disc(0.5, 0.5, 0.44, metal('#a0a8b2'), { shadow: true });
  around(4, 0.2, 0.5, 0.5, (x, y) => { k.disc(x, y, 0.12, OAK); k.dot(x, y, 0.08, '#e8c060'); });
});
add('ale_casks', 'Barricas de Cerveza', 'tavern', 2, 1, 'barricas cerveza bodega', (k) => {
  k.rect(0.02, 0.08, 0.96, 0.84, DARKWOOD, 0.03, { shadow: true });
  for (let i = 0; i < 3; i++) {
    const x = 0.18 + i * 0.32;
    k.oval(x, 0.5, 0.15, 0.38, OAK, { shadow: true });
    for (const y of [0.25, 0.75]) k.stroke([[x - 0.14, y], [x + 0.14, y]], '#3a3e46', 0.03, false);
    k.disc(x, 0.5, 0.04, COPPER);
  }
});
add('bench_long', 'Banco Corrido', 'tavern', 3, 0.5, 'banco taberna', (k) => {
  k.rect(0.01, 0.12, 0.98, 0.76, DARKWOOD, 0.06, { shadow: true });
  k.boards(0.02, 0.15, 0.96, 0.7, OAK, 2, false);
});

// ======================= Shop =======================
add('merchant_scales', 'Balanza de Mercader', 'shop', 0.9, 0.6, 'balanza pesar comercio', (k) => {
  k.rect(0.08, 0.1, 0.84, 0.8, DARKWOOD, 0.06, { shadow: true });
  k.stroke([[0.15, 0.4], [0.85, 0.4]], '#c8a040', 0.04);
  for (const x of [0.2, 0.8]) k.disc(x, 0.55, 0.16, GOLD, { shadow: true });
  k.disc(0.5, 0.4, 0.06, GOLD);
});
add('carpet_rolls', 'Rollos de Alfombra', 'shop', 1.6, 1, 'alfombras rollos tienda', (k) => {
  for (let i = 0; i < 4; i++) {
    const y = 0.18 + i * 0.22;
    k.rect(0.04, y - 0.09, 0.92, 0.18, cloth(['#8e2424', '#2a4878', '#b07a2a', '#2e5e34'][i]), 0.08, { shadow: true });
    k.disc(0.06, y, 0.08, cloth('#d8c8a0'));
  }
});
add('apothecary_jars', 'Tarros de Boticario', 'shop', 1.4, 0.5, 'tarros botica hierbas', (k) => {
  k.rect(0.01, 0.06, 0.98, 0.88, DARKWOOD, 0.03, { shadow: true });
  for (let i = 0; i < 7; i++) {
    const x = 0.08 + i * 0.14;
    k.disc(x, 0.5, 0.2, liquid(k.pick(['#9ac8a0', '#c8a0c8', '#c8c89a', '#9ab8d8'])));
    k.dot(x, 0.5, 0.07, '#5a3a22');
  }
});
add('spice_stall', 'Puesto de Especias', 'shop', 2, 1.4, 'especias mercado puesto', (k) => {
  k.rect(0.02, 0.02, 0.96, 0.4, cloth('#b0302a'), 0.03, { shadow: true });
  for (let i = 0; i < 6; i++) k.rect(0.02 + i * 0.16, 0.02, 0.08, 0.4, cloth('#e8d8b0'), 0, { edge: false });
  k.rect(0.04, 0.45, 0.92, 0.5, OAK, 0.04, { shadow: true });
  for (let i = 0; i < 6; i++) { const x = 0.12 + i * 0.15; k.disc(x, 0.7, 0.14, straw('#c8a060')); k.dot(x, 0.7, 0.1, ['#c03018', '#e0a020', '#4a7a2a', '#8a4a2a', '#d8c070', '#6a2a6a'][i]); }
});
add('bookstall', 'Puesto de Libros', 'shop', 2, 1, 'libros puesto mercado', (k) => {
  k.rect(0.02, 0.06, 0.96, 0.88, OAK, 0.04, { shadow: true });
  for (let i = 0; i < 12; i++) k.rect(0.06 + (i % 6) * 0.15, i < 6 ? 0.14 : 0.54, 0.12, 0.3, cloth(k.pick(['#6a2a1a', '#2a4878', '#2e5e34', '#5a3a6a', '#8a6a2a'])), 0.02, { shadow: true });
});
add('jewelry_case', 'Vitrina de Joyas', 'shop', 1.2, 0.6, 'joyas vitrina tienda', (k) => {
  k.rect(0.03, 0.08, 0.94, 0.84, DARKWOOD, 0.05, { shadow: true });
  k.rect(0.08, 0.16, 0.84, 0.68, cloth('#3a1a3a'), 0.03);
  for (let i = 0; i < 8; i++) k.stud(0.16 + (i % 4) * 0.22, i < 4 ? 0.35 : 0.65, 0.04, k.pick(['#d0a53f', '#e03a5a', '#3a9ae0', '#3ae08a', '#f2f2f2']));
  k.rect(0.08, 0.16, 0.84, 0.68, liquid('rgba(180,220,240,0.25)'), 0.03, { edge: false });
});
add('hat_stand', 'Sombrerería', 'shop', 1.2, 0.6, 'sombreros tienda', (k) => {
  k.rect(0.04, 0.1, 0.92, 0.8, OAK, 0.05, { shadow: true });
  for (let i = 0; i < 4; i++) {
    const x = 0.16 + i * 0.23;
    k.disc(x, 0.5, 0.16, cloth(['#2a2a2a', '#8e2424', '#4a3a2a', '#2a4878'][i]), { shadow: true });
    k.disc(x, 0.5, 0.09, cloth(['#3a3a3a', '#a03030', '#5a4a3a', '#3a5888'][i]));
  }
});
add('weapon_display', 'Expositor de Armas', 'shop', 1.8, 0.6, 'armas espadas tienda', (k) => {
  k.rect(0.02, 0.08, 0.96, 0.84, DARKWOOD, 0.04, { shadow: true });
  for (let i = 0; i < 5; i++) {
    const x = 0.12 + i * 0.19;
    k.stroke([[x, 0.18], [x, 0.78]], '#c8d0da', 0.04);
    k.stroke([[x - 0.05, 0.7], [x + 0.05, 0.7]], '#8a6a2a', 0.03);
  }
});

// ======================= Dungeon =======================
add('iron_maiden', 'Doncella de Hierro', 'dungeon', 0.9, 0.7, 'tortura doncella hierro', (k) => {
  k.oval(0.5, 0.5, 0.42, 0.44, IRON, { shadow: true });
  k.oval(0.5, 0.5, 0.32, 0.34, metal('#3a3e46'));
  for (let i = 0; i < 10; i++) k.dot(k.between(0.3, 0.7), k.between(0.3, 0.7), 0.025, '#c8d0da');
  k.disc(0.5, 0.25, 0.1, metal('#6a727e'));
});
add('prison_bunk', 'Catre de Prisión', 'dungeon', 0.8, 1.8, 'catre prision celda', (k) => {
  k.rect(0.06, 0.02, 0.88, 0.96, IRON, 0.04, { shadow: true });
  k.rect(0.12, 0.06, 0.76, 0.88, straw('#a08a50'), 0.04);
  k.rect(0.18, 0.4, 0.64, 0.5, cloth('#5a4a3a'), 0.06);
});
add('bone_pile', 'Montón de Huesos', 'dungeon', 1, 1, 'huesos restos', (k) => {
  for (let i = 0; i < 12; i++) {
    const x = k.between(0.2, 0.8);
    const y = k.between(0.2, 0.8);
    const a = k.between(0, TAU);
    const dx = Math.cos(a) * 0.15;
    const dy = Math.sin(a) * 0.15;
    k.stroke([[x - dx, y - dy], [x + dx, y + dy]], '#e8e0c8', 0.05);
    k.dot(x - dx, y - dy, 0.035, '#f2ecd8');
    k.dot(x + dx, y + dy, 0.035, '#f2ecd8');
  }
});
add('skull_pile', 'Pila de Calaveras', 'dungeon', 1, 1, 'calaveras craneos', (k) => {
  for (const [x, y] of [[0.3, 0.6], [0.55, 0.65], [0.75, 0.55], [0.42, 0.38], [0.65, 0.35]] as P[]) {
    k.disc(x, y, 0.15, plain('#e8e0c8'), { shadow: true });
    for (const dx of [-0.05, 0.05]) k.dot(x + dx, y - 0.01, 0.035, '#2a2218');
    k.dot(x, y + 0.06, 0.02, '#2a2218');
  }
});
add('trapdoor', 'Trampilla', 'dungeon', 1, 1, 'trampilla suelo secreto', (k) => {
  k.rect(0.06, 0.06, 0.88, 0.88, DARKWOOD, 0.03);
  k.boards(0.08, 0.08, 0.84, 0.84, OAK, 4);
  for (const y of [0.25, 0.75]) k.rect(0.08, y - 0.04, 0.84, 0.08, IRON, 0.01);
  k.ring(0.5, 0.5, 0.08, '#3a3e46', 0.03);
}, 'below_floor');
add('drain_grate', 'Rejilla de Desagüe', 'dungeon', 0.8, 0.8, 'rejilla desague cloaca', (k) => {
  k.rect(0.06, 0.06, 0.88, 0.88, IRON, 0.04);
  for (let x = 0.14; x < 0.9; x += 0.1) k.rect(x, 0.12, 0.05, 0.76, plain('#0a0a0c'), 0.01);
}, 'below_floor');
add('cage_hanging', 'Jaula Colgante', 'dungeon', 1, 1, 'jaula colgante prisionero', (k) => {
  k.disc(0.5, 0.5, 0.42, plain('rgba(0,0,0,0.25)'), { edge: false });
  around(12, 0.38, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], '#3a3e46', 0.02, false));
  k.ring(0.5, 0.5, 0.38, '#3a3e46', 0.04);
  k.disc(0.5, 0.5, 0.08, IRON);
  k.lump(0.45, 0.55, 0.12, plain('#e8e0c8'), 7, 0.3);
}, 'above_walls');
add('rack_stretch', 'Potro de Tortura', 'dungeon', 1, 2, 'potro tortura', (k) => {
  k.rect(0.1, 0.02, 0.8, 0.96, DARKWOOD, 0.04, { shadow: true });
  k.boards(0.14, 0.1, 0.72, 0.8, OAK, 3);
  for (const y of [0.06, 0.94]) { k.disc(0.5, y, 0.1, IRON); k.stroke([[0.2, y], [0.8, y]], '#3a3e46', 0.04); }
});

// ======================= Temple =======================
add('prayer_mats', 'Alfombrillas de Oración', 'temple', 2, 1, 'oracion alfombrillas templo', (k) => {
  for (let i = 0; i < 3; i++) {
    const x = 0.04 + i * 0.33;
    k.rect(x, 0.1, 0.28, 0.8, cloth(['#8e2424', '#2a4878', '#2e5e34'][i]), 0.04);
    k.rect(x + 0.04, 0.18, 0.2, 0.64, cloth('#d8b66c'), 0.03, { edge: false });
    k.rect(x + 0.06, 0.22, 0.16, 0.56, cloth(['#8e2424', '#2a4878', '#2e5e34'][i]), 0.03, { edge: false });
  }
}, 'below_floor');
add('incense_burner', 'Incensario', 'temple', 0.7, 0.7, 'incienso humo templo', (k) => {
  k.disc(0.5, 0.5, 0.3, COPPER, { shadow: true });
  k.disc(0.5, 0.5, 0.18, metal('#5a3a1e'));
  for (let i = 0; i < 5; i++) k.disc(k.between(0.3, 0.7), k.between(0.2, 0.6), 0.12, plain('rgba(220,220,230,0.25)'), { edge: false });
});
add('offering_bowl', 'Cuenco de Ofrendas', 'temple', 0.8, 0.8, 'ofrenda cuenco altar', (k) => {
  k.disc(0.5, 0.5, 0.42, GOLD, { shadow: true });
  k.disc(0.5, 0.5, 0.32, metal('#a07a2a'));
  for (let i = 0; i < 9; i++) k.stud(k.between(0.32, 0.68), k.between(0.32, 0.68), 0.04, k.pick(['#e8c050', '#c8202a', '#7ac83a', '#f2f0ea']));
});
add('holy_font', 'Pila Bautismal', 'temple', 1, 1, 'pila agua bendita', (k) => {
  k.poly(Array.from({ length: 8 }, (_, i) => [0.5 + Math.cos((i / 8) * TAU) * 0.46, 0.5 + Math.sin((i / 8) * TAU) * 0.46] as P), MARBLE, { shadow: true });
  k.disc(0.5, 0.5, 0.32, liquid('#7ac0e0'));
  k.glow(0.5, 0.5, 0.3, '#bfe8ff', 0.4);
});
add('tomb_slab', 'Losa Funeraria', 'temple', 1.2, 2.2, 'tumba losa cripta', (k) => {
  k.rect(0.05, 0.03, 0.9, 0.94, GRANITE, 0.04, { shadow: true });
  k.rect(0.12, 0.08, 0.76, 0.84, stone('#9a968e'), 0.03);
  k.stroke([[0.5, 0.2], [0.5, 0.6]], '#5a564e', 0.05, false);
  k.stroke([[0.32, 0.32], [0.68, 0.32]], '#5a564e', 0.05, false);
}, 'below_floor');
add('reliquary', 'Relicario', 'temple', 0.8, 0.6, 'relicario reliquia oro', (k) => {
  k.rect(0.08, 0.1, 0.84, 0.8, GOLD, 0.08, { shadow: true });
  k.rect(0.2, 0.25, 0.6, 0.5, cloth('#8e2424'), 0.06);
  for (const [x, y] of [[0.14, 0.16], [0.86, 0.16], [0.14, 0.84], [0.86, 0.84]] as P[]) k.stud(x, y, 0.04, '#3a9ae0');
  k.glow(0.5, 0.5, 0.3, '#ffe8a0', 0.4);
});
add('statue_goddess', 'Estatua de Diosa', 'temple', 1.2, 1.2, 'estatua diosa templo', (k) => {
  k.rect(0.08, 0.08, 0.84, 0.84, GRANITE, 0.06, { shadow: true });
  k.oval(0.5, 0.55, 0.26, 0.3, MARBLE, { shadow: true });
  k.disc(0.5, 0.32, 0.13, MARBLE, { shadow: true });
  for (const x of [0.25, 0.75]) k.oval(x, 0.45, 0.08, 0.16, MARBLE);
  k.ring(0.5, 0.32, 0.17, '#d0a53f', 0.02);
}, 'above_walls');
add('temple_gong', 'Gong del Templo', 'temple', 1.2, 0.8, 'gong templo', (k) => {
  for (const x of [0.08, 0.92]) k.rect(x - 0.05, 0.1, 0.1, 0.8, wood('#8a2a1a'), 0.03, { shadow: true });
  k.rect(0.04, 0.1, 0.92, 0.1, wood('#8a2a1a'), 0.03);
  k.disc(0.5, 0.55, 0.3, COPPER, { shadow: true });
  k.ring(0.5, 0.55, 0.2, '#8a5a2a', 0.02);
  k.disc(0.5, 0.55, 0.08, metal('#d8a060'));
});

// ======================= Magic =======================
add('scroll_rack', 'Estante de Pergaminos', 'magic', 1.6, 0.6, 'pergaminos estante biblioteca', (k) => {
  k.rect(0.02, 0.06, 0.96, 0.88, DARKWOOD, 0.03, { shadow: true });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    const x = 0.08 + c * 0.12;
    const y = 0.3 + r * 0.4;
    k.disc(x, y, 0.07, plain('#e8dcb8'));
    k.ring(x, y, 0.04, '#a08a5a', 0.01);
  }
});
add('crystal_ball', 'Bola de Cristal', 'magic', 0.7, 0.7, 'bola cristal adivina', (k) => {
  k.disc(0.5, 0.5, 0.44, DARKWOOD, { shadow: true });
  k.glow(0.5, 0.5, 0.45, '#b06aff', 0.6);
  k.disc(0.5, 0.5, 0.32, liquid('#8a5ad0'));
  k.dot(0.4, 0.4, 0.07, 'rgba(255,255,255,0.7)');
}, 'above_floor', ['#b06aff', 2.5, 0.7]);
add('rune_stones', 'Piedras Rúnicas', 'magic', 1.4, 1.4, 'runas piedras circulo', (k) => {
  around(7, 0.36, 0.5, 0.5, (x, y) => {
    k.lump(x, y, 0.09, DARKSTONE, 7, 0.2, { shadow: true });
    k.stroke([[x - 0.03, y - 0.03], [x + 0.02, y], [x - 0.02, y + 0.04]], '#4de3e8', 0.012, false);
  });
  k.glow(0.5, 0.5, 0.3, '#4de3e8', 0.3);
}, 'above_floor', ['#4de3e8', 3, 0.6]);
add('summoning_candles', 'Círculo de Velas', 'magic', 1.6, 1.6, 'velas invocacion ritual', (k) => {
  k.ring(0.5, 0.5, 0.38, '#8a1a1a', 0.015);
  k.poly(Array.from({ length: 5 }, (_, i) => [0.5 + Math.cos(-Math.PI / 2 + (i * 2 * TAU) / 5) * 0.36, 0.5 + Math.sin(-Math.PI / 2 + (i * 2 * TAU) / 5) * 0.36] as P), plain('rgba(0,0,0,0)'), { edge: false });
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * TAU) / 5;
    const b = -Math.PI / 2 + ((i + 1) * 2 * TAU) / 5;
    k.stroke([[0.5 + Math.cos(a) * 0.36, 0.5 + Math.sin(a) * 0.36], [0.5 + Math.cos(b) * 0.36, 0.5 + Math.sin(b) * 0.36]], '#8a1a1a', 0.012, false);
  }
  around(5, 0.42, 0.5, 0.5, (x, y) => { k.disc(x, y, 0.04, plain('#e8e0c8')); k.flame(x, y, 0.035); });
}, 'below_floor', ['#ff9a3c', 3, 0.7]);
add('spellbook_open', 'Grimorio Abierto', 'magic', 0.9, 0.7, 'grimorio libro hechizos', (k) => {
  k.rect(0.04, 0.1, 0.92, 0.8, cloth('#3a1a3a'), 0.06, { shadow: true });
  for (const x of [0.08, 0.5]) k.rect(x, 0.14, 0.42, 0.72, plain('#efe4c8'), 0.02);
  for (let i = 0; i < 5; i++) for (const x of [0.12, 0.54]) k.stroke([[x, 0.25 + i * 0.1], [x + 0.3, 0.25 + i * 0.1]], 'rgba(60,40,20,0.5)', 0.012, false);
  k.glow(0.5, 0.5, 0.3, '#b06aff', 0.35);
}, 'above_floor', ['#b06aff', 1.5, 0.5]);
add('mana_fountain', 'Fuente de Maná', 'magic', 1.4, 1.4, 'fuente mana magia', (k) => {
  k.disc(0.5, 0.5, 0.46, MARBLE, { shadow: true });
  k.disc(0.5, 0.5, 0.36, liquid('#3a6ad0'));
  k.glow(0.5, 0.5, 0.45, '#5aa0ff', 0.6);
  k.disc(0.5, 0.5, 0.1, MARBLE);
}, 'above_floor', ['#5aa0ff', 4, 0.8]);
add('enchant_anvil', 'Yunque Encantado', 'magic', 1, 0.7, 'yunque encantado runas', (k) => {
  k.rect(0.2, 0.25, 0.6, 0.5, DARKSTONE, 0.06, { shadow: true });
  k.poly([[0.05, 0.3], [0.95, 0.3], [0.85, 0.7], [0.15, 0.7]], IRON, { shadow: true });
  k.stroke([[0.3, 0.5], [0.45, 0.42], [0.6, 0.55], [0.72, 0.45]], '#4de3e8', 0.02, false);
  k.glow(0.5, 0.5, 0.35, '#4de3e8', 0.4);
}, 'above_floor', ['#4de3e8', 2, 0.5]);

// ======================= Storage =======================
add('tool_rack', 'Estante de Herramientas', 'storage', 1.6, 0.5, 'herramientas taller', (k) => {
  k.rect(0.02, 0.08, 0.96, 0.84, DARKWOOD, 0.03, { shadow: true });
  for (let i = 0; i < 6; i++) {
    const x = 0.1 + i * 0.16;
    k.stroke([[x, 0.2], [x, 0.8]], '#8a5c34', 0.03);
    k.rect(x - 0.05, 0.18, 0.1, 0.12, IRON, 0.02);
  }
});
add('rope_coils', 'Rollos de Cuerda', 'storage', 1, 0.7, 'cuerda soga', (k) => {
  for (const [x, y] of [[0.3, 0.5], [0.7, 0.5]] as P[]) {
    k.disc(x, y, 0.28, straw('#b89a60'), { shadow: true });
    for (const r of [0.2, 0.13, 0.06]) k.ring(x, y, r, '#8a6a3a', 0.015);
  }
});
add('lumber_stack', 'Pila de Tablones', 'storage', 2.2, 1, 'tablones madera carpinteria', (k) => {
  for (let i = 0; i < 5; i++) k.rect(0.02, 0.06 + i * 0.18, 0.96, 0.16, wood(k.pick(['#b48a58', '#a07a4a', '#c89a68'])), 0.02, { shadow: i === 0 });
});
add('ore_pile', 'Montón de Mineral', 'storage', 1.2, 1, 'mineral mina hierro', (k) => {
  for (let i = 0; i < 14; i++) k.lump(k.between(0.2, 0.8), k.between(0.2, 0.8), k.between(0.08, 0.14), stone(k.pick(['#5a564e', '#6a5a4a', '#4a463e'])), 7, 0.3, { shadow: i < 3 });
  for (let i = 0; i < 6; i++) k.dot(k.between(0.25, 0.75), k.between(0.25, 0.75), 0.02, '#d0a53f');
});
add('grindstone', 'Piedra de Afilar', 'storage', 1, 0.8, 'afilar piedra herrero', (k) => {
  k.rect(0.1, 0.2, 0.8, 0.6, OAK, 0.04, { shadow: true });
  k.oval(0.5, 0.5, 0.14, 0.38, GRANITE, { shadow: true });
  k.stroke([[0.64, 0.5], [0.92, 0.5]], '#3a3e46', 0.04);
});
add('workbench', 'Banco de Carpintero', 'storage', 2, 0.9, 'banco trabajo carpintero', (k) => {
  k.rect(0.02, 0.06, 0.96, 0.88, OAK, 0.03, { shadow: true });
  k.boards(0.03, 0.08, 0.94, 0.84, wood('#a87a4a'), 3, false);
  k.rect(0.6, 0.2, 0.3, 0.1, IRON, 0.02);
  for (let i = 0; i < 12; i++) k.dot(k.between(0.1, 0.5), k.between(0.4, 0.85), 0.012, '#e8d0a0');
  k.stroke([[0.15, 0.3], [0.4, 0.3]], '#c8d0da', 0.03);
});
add('shield_rack', 'Estante de Escudos', 'storage', 1.8, 0.6, 'escudos armeria', (k) => {
  k.rect(0.02, 0.1, 0.96, 0.8, DARKWOOD, 0.03, { shadow: true });
  for (let i = 0; i < 4; i++) {
    const x = 0.14 + i * 0.24;
    k.disc(x, 0.5, 0.26, wood(['#8e2424', '#2a4878', '#2e5e34', '#b07a2a'][i]), { shadow: true });
    k.disc(x, 0.5, 0.08, IRON);
  }
});
add('coal_pile', 'Montón de Carbón', 'storage', 1, 0.9, 'carbon combustible forja', (k) => {
  for (let i = 0; i < 18; i++) k.lump(k.between(0.2, 0.8), k.between(0.2, 0.8), k.between(0.06, 0.11), stone('#1e1e22'), 6, 0.3, { shadow: i < 3 });
});

// ======================= Camp =======================
add('tent_green', 'Tienda Verde', 'camp', 2.2, 2.6, 'tienda campamento', (k) => {
  k.poly([[0.04, 0.96], [0.5, 0.04], [0.96, 0.96]], cloth('#3a5a2a'), { shadow: true });
  k.stroke([[0.5, 0.04], [0.5, 0.96]], '#263a1a', 0.025, false);
  k.poly([[0.38, 0.96], [0.5, 0.7], [0.62, 0.96]], plain('#1a1a12'));
}, 'above_walls');
add('lean_to', 'Refugio de Ramas', 'camp', 2, 1.6, 'refugio ramas cobijo', (k) => {
  k.rect(0.04, 0.06, 0.92, 0.88, wood('#6a4a2a'), 0.03, { shadow: true });
  for (let i = 0; i < 10; i++) k.stroke([[0.06 + i * 0.1, 0.08], [0.06 + i * 0.1, 0.92]], '#4a2e18', 0.03, false);
  k.foliage(0.5, 0.3, 0.3, ['#3a6a2a', '#4a7a3a'], 16, 0.1);
}, 'above_walls');
add('cooking_tripod', 'Olla en Trípode', 'camp', 1, 1, 'olla tripode fuego campamento', (k) => {
  around(3, 0.38, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], '#4a2e18', 0.05));
  k.flame(0.5, 0.5, 0.2);
  k.disc(0.5, 0.5, 0.18, IRON, { shadow: true });
  k.disc(0.5, 0.5, 0.12, plain('#8a6a2a'));
}, 'above_floor', ['#ff8c2e', 4, 0.9]);
add('log_seats', 'Troncos Asiento', 'camp', 2, 2, 'troncos asiento hoguera', (k) => {
  for (const [x, y, a] of [[0.5, 0.12, 0], [0.5, 0.88, 0], [0.12, 0.5, 1], [0.88, 0.5, 1]] as const) {
    if (a) k.rect(x - 0.08, y - 0.3, 0.16, 0.6, wood('#7a5230'), 0.4, { shadow: true });
    else k.rect(x - 0.3, y - 0.08, 0.6, 0.16, wood('#7a5230'), 0.4, { shadow: true });
  }
});
add('backpack', 'Mochila de Viaje', 'camp', 0.6, 0.7, 'mochila viaje aventurero', (k) => {
  k.rect(0.1, 0.1, 0.8, 0.8, cloth('#6a4a2a'), 0.2, { shadow: true });
  k.rect(0.18, 0.5, 0.64, 0.32, cloth('#5a3a1e'), 0.12);
  k.oval(0.5, 0.18, 0.3, 0.1, cloth('#8a2a2a'));
  k.stud(0.5, 0.62, 0.04, '#c8a040');
});
add('fish_drying_rack', 'Secadero de Pescado', 'camp', 1.6, 0.8, 'pescado secadero', (k) => {
  for (const x of [0.05, 0.95]) k.disc(x, 0.5, 0.08, DARKWOOD, { shadow: true });
  k.stroke([[0.05, 0.5], [0.95, 0.5]], '#4a2e18', 0.04);
  for (let i = 0; i < 6; i++) k.oval(0.16 + i * 0.14, 0.58, 0.04, 0.18, metal('#8a9aa8'));
}, 'above_walls');
add('hammock', 'Hamaca', 'camp', 1, 2.4, 'hamaca descanso', (k) => {
  for (const y of [0.03, 0.97]) k.disc(0.5, y, 0.08, DARKWOOD);
  k.oval(0.5, 0.5, 0.36, 0.42, cloth('#d8c8a0'), { shadow: true });
  for (let i = 0; i < 4; i++) k.stroke([[0.2, 0.25 + i * 0.16], [0.8, 0.25 + i * 0.16]], '#a8906a', 0.015, false);
}, 'above_walls');
add('map_table', 'Mesa de Mapas', 'camp', 1.8, 1.2, 'mapa mesa guerra', (k) => {
  k.rect(0.03, 0.05, 0.94, 0.9, DARKWOOD, 0.04, { shadow: true });
  k.rect(0.1, 0.12, 0.8, 0.76, plain('#e8dcb8'), 0.02);
  k.stroke([[0.2, 0.7], [0.4, 0.4], [0.6, 0.5], [0.8, 0.25]], '#8a1a1a', 0.015, false);
  for (const [x, y, c] of [[0.3, 0.3, '#2a4878'], [0.65, 0.65, '#8e2424'], [0.75, 0.35, '#2e5e34']] as const) k.stud(x, y, 0.035, c);
});

// ======================= Nature =======================
add('bush_berry', 'Arbusto de Bayas', 'nature', 1.2, 1.2, 'arbusto bayas', (k) => {
  k.foliage(0.5, 0.5, 0.44, ['#2a5a2a', '#3a6a2a', '#4a7a3a'], 26, 0.12);
  for (let i = 0; i < 18; i++) k.stud(k.between(0.2, 0.8), k.between(0.2, 0.8), 0.035, k.pick(['#3a3aa0', '#8a1a3a']));
}, 'above_floor');
add('bush_flower', 'Arbusto en Flor', 'nature', 1.2, 1.2, 'arbusto flores', (k) => {
  k.foliage(0.5, 0.5, 0.44, ['#2a5a2a', '#3a6a2a', '#4a7a3a'], 26, 0.12);
  for (let i = 0; i < 20; i++) k.stud(k.between(0.2, 0.8), k.between(0.2, 0.8), 0.035, k.pick(['#f0a0c0', '#f2f0ea']));
});
add('tree_birch', 'Abedul', 'nature', 2.2, 2.2, 'abedul arbol', (k) => {
  k.foliage(0.5, 0.5, 0.46, ['#7a9a3a', '#8aaa4a', '#9aba5a'], 40, 0.1);
  k.disc(0.5, 0.5, 0.05, plain('#f2f0ea'));
}, 'above_walls');
add('tree_willow', 'Sauce Llorón', 'nature', 2.8, 2.8, 'sauce arbol rio', (k) => {
  k.foliage(0.5, 0.5, 0.47, ['#5a8a3a', '#6a9a4a', '#4a7a2a'], 46, 0.08);
  around(16, 0.4, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], 'rgba(60,100,40,0.5)', 0.012, false));
}, 'above_walls');
add('tree_orange', 'Naranjo', 'nature', 2.2, 2.2, 'naranjo arbol fruta', (k) => {
  k.foliage(0.5, 0.5, 0.45, ['#2a6a2a', '#3a7a3a', '#2a5a22'], 40, 0.11);
  for (let i = 0; i < 16; i++) k.stud(k.between(0.15, 0.85), k.between(0.15, 0.85), 0.035, '#f08a1c');
}, 'above_walls');
add('reeds', 'Juncos', 'nature', 1.2, 1.2, 'juncos agua orilla', (k) => {
  for (let i = 0; i < 30; i++) {
    const x = k.between(0.15, 0.85);
    const y = k.between(0.15, 0.85);
    k.stroke([[x, y], [x + k.between(-0.08, 0.08), y - 0.12]], '#5a7a3a', 0.015, false);
    if (k.rand() > 0.7) k.oval(x, y - 0.1, 0.015, 0.04, plain('#6a4a2a'));
  }
});
add('boulder_large', 'Peñasco', 'nature', 2, 1.6, 'roca grande peñasco', (k) => {
  k.lump(0.5, 0.5, 0.46, GRANITE, 10, 0.2, { shadow: true });
  k.lump(0.45, 0.42, 0.3, stone('#9a968e'), 9, 0.25);
  k.lump(0.7, 0.68, 0.1, plain('#4a7a2a'), 8, 0.4);
});
add('rocks_small', 'Piedras Sueltas', 'nature', 1.2, 1, 'piedras guijarros', (k) => {
  for (let i = 0; i < 9; i++) k.lump(k.between(0.15, 0.85), k.between(0.15, 0.85), k.between(0.06, 0.12), stone(k.pick(['#8b877e', '#6a665e', '#a09a8e'])), 7, 0.25, { shadow: true });
});
add('mushroom_ring', 'Corro de Setas', 'nature', 1.4, 1.4, 'setas hadas circulo', (k) => {
  around(11, 0.38, 0.5, 0.5, (x, y) => {
    k.disc(x, y, 0.07, plain('#c8202a'), { shadow: true });
    k.dot(x - 0.02, y - 0.02, 0.015, '#f2f0ea');
  });
});
add('fern', 'Helecho', 'nature', 1, 1, 'helecho planta bosque', (k) => {
  around(7, 0.38, 0.5, 0.5, (x, y) => {
    k.stroke([[0.5, 0.5], [x, y]], '#3a6a2a', 0.03, false);
    for (let t = 0.3; t < 1; t += 0.15) k.oval(0.5 + (x - 0.5) * t, 0.5 + (y - 0.5) * t, 0.05, 0.05, plain('#4a8a3a'), { edge: false });
  });
});

// ======================= Rugs =======================
const rug = (id: string, name: string, base: string, trim: string, pattern: (k: Kit) => void) =>
  add(id, name, 'rugs', 2, 1.4, 'alfombra tapiz', (k) => {
    k.rect(0.02, 0.04, 0.96, 0.92, cloth(trim), 0.03);
    k.rect(0.06, 0.1, 0.88, 0.8, cloth(base), 0.02);
    pattern(k);
    for (let x = 0.04; x < 0.98; x += 0.04) for (const y of [0.02, 0.98]) k.stroke([[x, y - 0.02], [x, y + 0.02]], trim, 0.008, false);
  }, 'below_floor');
rug('rug_checker', 'Alfombra a Cuadros', '#8e2424', '#d8c8a0', (k) => {
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2) k.rect(0.06 + c * 0.1467, 0.1 + r * 0.2, 0.1467, 0.2, cloth('#d8c8a0'), 0, { edge: false });
});
for (const [id, name, base] of [['red', 'Roja', '#7a1e24'], ['blue', 'Azul', '#1e3a6a']] as const) {
  rug(`rug_oriental_${id}`, `Alfombra Oriental ${name}`, base, '#d8b66c', (k) => {
    k.poly([[0.5, 0.2], [0.75, 0.5], [0.5, 0.8], [0.25, 0.5]], cloth('#d8b66c'));
    k.poly([[0.5, 0.3], [0.65, 0.5], [0.5, 0.7], [0.35, 0.5]], cloth(base));
    for (const x of [0.15, 0.85]) k.disc(x, 0.5, 0.06, cloth('#d8b66c'));
  });
}
add('rug_hide_wolf', 'Piel de Lobo', 'rugs', 1.6, 2, 'piel lobo alfombra', (k) => {
  k.poly([[0.5, 0.04], [0.62, 0.15], [0.9, 0.3], [0.8, 0.6], [0.95, 0.9], [0.6, 0.85], [0.5, 0.98], [0.4, 0.85], [0.05, 0.9], [0.2, 0.6], [0.1, 0.3], [0.38, 0.15]], cloth('#8a8a8a'));
  k.oval(0.5, 0.5, 0.25, 0.3, cloth('#a8a8a8'), { edge: false });
}, 'below_floor');
add('rug_circle_gold', 'Alfombra Redonda Dorada', 'rugs', 2, 2, 'alfombra redonda oro', (k) => {
  k.disc(0.5, 0.5, 0.48, cloth('#d8b66c'));
  k.disc(0.5, 0.5, 0.42, cloth('#5a1e3a'));
  around(12, 0.32, 0.5, 0.5, (x, y) => k.dot(x, y, 0.03, '#d8b66c'));
  k.disc(0.5, 0.5, 0.14, cloth('#d8b66c'));
}, 'below_floor');
rug('rug_runner_green', 'Alfombra Pasillo Verde', '#2e5e34', '#d8b66c', (k) => {
  for (let i = 0; i < 5; i++) k.disc(0.15 + i * 0.175, 0.5, 0.06, cloth('#d8b66c'));
});

// ======================= Lighting =======================
add('lamp_oil', 'Lámpara de Aceite', 'lighting', 0.5, 0.5, 'lampara aceite luz', (k) => {
  k.glow(0.5, 0.5, 0.6, '#ffc66e', 0.6);
  k.oval(0.5, 0.55, 0.3, 0.22, COPPER, { shadow: true });
  k.flame(0.5, 0.3, 0.1);
}, 'above_floor', ['#ffc66e', 3, 0.9]);
add('torch_standing', 'Antorcha de Pie', 'lighting', 0.7, 0.7, 'antorcha fuego luz', (k) => {
  k.glow(0.5, 0.5, 0.6, '#ffae42', 0.6);
  around(3, 0.3, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], '#3a3e46', 0.04));
  k.disc(0.5, 0.5, 0.14, IRON);
  k.flame(0.5, 0.5, 0.16);
}, 'above_walls', ['#ffae42', 5, 1]);
add('lantern_hanging', 'Farol Colgante', 'lighting', 0.6, 0.6, 'farol colgante luz', (k) => {
  k.glow(0.5, 0.5, 0.6, '#ffd27a', 0.6);
  k.rect(0.25, 0.25, 0.5, 0.5, IRON, 0.08, { shadow: true });
  k.rect(0.33, 0.33, 0.34, 0.34, plain('#ffe0a0'), 0.04);
  k.flame(0.5, 0.5, 0.08);
}, 'above_walls', ['#ffd27a', 4.5, 1]);
add('candle_tall', 'Velón', 'lighting', 0.4, 0.4, 'vela velon altar', (k) => {
  k.glow(0.5, 0.5, 0.6, '#ffc66e', 0.6);
  k.disc(0.5, 0.5, 0.3, GOLD, { shadow: true });
  k.disc(0.5, 0.5, 0.18, plain('#f2ecd8'));
  k.flame(0.5, 0.5, 0.1);
}, 'above_floor', ['#ffc66e', 2.5, 0.8]);
add('brazier_hanging', 'Brasero Colgante', 'lighting', 1, 1, 'brasero colgante fuego', (k) => {
  k.glow(0.5, 0.5, 0.55, '#ff9a3c', 0.6);
  around(4, 0.42, 0.5, 0.5, (x, y) => k.stroke([[0.5, 0.5], [x, y]], '#3a3e46', 0.02, false));
  k.disc(0.5, 0.5, 0.26, IRON, { shadow: true });
  k.flame(0.5, 0.5, 0.2);
}, 'above_walls', ['#ff9a3c', 5, 1]);
add('fire_pit_stone', 'Fogata de Piedras', 'lighting', 1.4, 1.4, 'fogata hoguera piedras', (k) => {
  around(10, 0.38, 0.5, 0.5, (x, y) => k.lump(x, y, 0.09, GRANITE, 7, 0.25, { shadow: true }));
  k.disc(0.5, 0.5, 0.3, plain('#2a1a10'));
  k.flame(0.5, 0.5, 0.24);
}, 'above_floor', ['#ff8c2e', 6, 1]);

// ======================= Bathroom =======================
add('basin_jug', 'Jofaina y Jarra', 'bathroom', 0.8, 0.6, 'jofaina jarra aseo', (k) => {
  k.rect(0.05, 0.08, 0.9, 0.84, OAK, 0.06, { shadow: true });
  k.disc(0.38, 0.5, 0.26, MARBLE);
  k.disc(0.38, 0.5, 0.18, WATER);
  k.disc(0.78, 0.4, 0.12, plain('#e8e4dc'), { shadow: true });
});
add('soap_shelf', 'Estante de Jabones', 'bathroom', 1, 0.4, 'jabones estante baño', (k) => {
  k.rect(0.02, 0.1, 0.96, 0.8, PALEWOOD, 0.04, { shadow: true });
  for (let i = 0; i < 5; i++) k.rect(0.08 + i * 0.18, 0.28, 0.13, 0.44, plain(k.pick(['#f2e0c8', '#d8a0c0', '#a0d0b0', '#e8d080'])), 0.06);
});
add('wash_bucket', 'Cubo de Agua', 'bathroom', 0.5, 0.5, 'cubo agua', (k) => {
  k.disc(0.5, 0.5, 0.42, OAK, { shadow: true });
  k.ring(0.5, 0.5, 0.38, '#3a3e46', 0.04);
  k.disc(0.5, 0.5, 0.3, WATER);
});
add('mirror_round', 'Espejo Redondo', 'bathroom', 0.8, 0.3, 'espejo redondo', (k) => {
  k.oval(0.5, 0.5, 0.46, 0.42, GOLD, { shadow: true });
  k.oval(0.5, 0.5, 0.38, 0.3, liquid('#b8d8e8'));
}, 'above_walls');

// ======================= Fences =======================
const fence = (id: string, name: string, paint: (k: Kit) => void) => add(id, name, 'fences', 3, 0.5, 'valla cerca muro', paint);
fence('fence_stone_low', 'Muro de Piedra Bajo', (k) => {
  for (let i = 0; i < 9; i++) k.lump(0.06 + i * 0.11, 0.5, 0.16, stone(k.pick(['#8b877e', '#7a766e', '#9a968e'])), 7, 0.15, { shadow: true });
});
fence('fence_hedge', 'Seto', (k) => {
  k.rect(0.01, 0.15, 0.98, 0.7, plain('#2a4a22'), 0.3, { shadow: true });
  for (let i = 0; i < 13; i++) k.foliage(0.04 + i * 0.077, 0.5, 0.48, ['#2a5a2a', '#3a6a2a', '#2a4a22'], 7, 0.18);
});
fence('fence_bamboo', 'Valla de Bambú', (k) => {
  for (let x = 0.02; x < 0.99; x += 0.04) k.rect(x, 0.15, 0.035, 0.7, plain('#c8b060'), 0.3);
  k.stroke([[0, 0.5], [1, 0.5]], '#6a5a2a', 0.04, false);
});
fence('fence_wattle', 'Valla de Mimbre', (k) => {
  k.rect(0.01, 0.25, 0.98, 0.5, straw('#a08050'), 0.2, { shadow: true });
  for (let x = 0.05; x < 1; x += 0.1) k.disc(x, 0.5, 0.12, DARKWOOD);
});
fence('fence_wood_dark', 'Valla de Madera Oscura', (k) => {
  for (let x = 0.03; x < 1; x += 0.19) k.rect(x, 0.15, 0.06, 0.7, DARKWOOD, 0.02, { shadow: true });
  for (const y of [0.35, 0.65]) k.rect(0.01, y - 0.06, 0.98, 0.12, wood('#4a2e18'), 0.02);
});
fence('fence_ruined', 'Muro en Ruinas', (k) => {
  for (let i = 0; i < 7; i++) if (i !== 3) k.rect(0.02 + i * 0.14, 0.2, 0.13, 0.6, DARKSTONE, 0.03, { shadow: true });
  k.lump(0.48, 0.55, 0.15, stone('#55534f'), 7, 0.3);
});

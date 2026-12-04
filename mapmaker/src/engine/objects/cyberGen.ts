// CyberGato, fourth wave: 500+ models built from drawn families (shape × colour).
import { cloth, type Kit, liquid, metal, plain, stone } from './kit';
import { add as addCy, NEONS, neon, neonLoop, PAINTS, tint } from './cyberRegistry';
import { type Car, lightbar, vehicle } from './cyberVehicles';

type P = [number, number];
const TAU = Math.PI * 2;
const DARK = metal('#24272d');
const STEEL = metal('#6a7280');
const CHROME = metal('#b4bcc6');
const BLACK = plain('#111214');
const N4 = NEONS.slice(0, 4);
const N6 = NEONS.slice(0, 6);
const P8 = PAINTS.filter((p) => p[0] !== 'silver' && p[0] !== 'orange' && p[0] !== 'green');

const add: typeof addCy = (id, ...rest) => addCy(`g_${id}`, ...rest);

function screen(k: Kit, x: number, y: number, w: number, h: number, color: string, lines = 3) {
  k.rect(x, y, w, h, liquid(tint(color, -120)), 0.02);
  k.glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.7, color, 0.45);
  for (let i = 0; i < lines; i++) {
    const ly = y + h * (0.25 + (i * 0.5) / Math.max(1, lines - 1));
    k.stroke([[x + w * 0.15, ly], [x + w * (0.4 + k.rand() * 0.45), ly]], color, Math.min(w, h) * 0.08, false);
  }
}

// ============================== Vehicles (80) ==============================
const SHAPES: [string, string, number, number, Omit<Car, 'body'>][] = [
  ['saloon', 'Berlina', 1, 2.2, { hood: 0.2, cabin: 0.55, round: 0.14 }],
  ['ecoupe', 'Cupé Eléctrico', 1, 1.9, { hood: 0.3, cabin: 0.36, round: 0.36, underglow: '#2fe8ff' }],
  ['cybervan', 'Furgón Cyber', 1.2, 2.4, { hood: 0.06, cabin: 0.88, round: 0.04 }],
  ['armored', 'Todoterreno Blindado', 1.2, 2.2, { hood: 0.2, cabin: 0.58, round: 0.03, extra: (k) => { for (let y = 0.3; y < 0.8; y += 0.1) k.rect(0.1, y, 0.04, 0.06, metal('#5a606a'), 0.01); } }],
  ['hyper', 'Superdeportivo', 1, 2, { hood: 0.36, cabin: 0.22, round: 0.42, extra: (k) => k.rect(0.1, 0.88, 0.8, 0.06, plain('#15161a'), 0.02) }],
  ['flytaxi', 'Aerotaxi Ligero', 1.1, 1.9, { hood: 0.24, cabin: 0.5, round: 0.44, hover: '#ffe12f', underglow: '#ffe12f' }],
  ['ute', 'Pickup Urbana', 1.1, 2.1, { hood: 0.18, cabin: 0.3, round: 0.1, bed: '#2a2d33' }],
  ['bubble', 'Burbuja Urbana', 0.9, 1.3, { hood: 0.1, cabin: 0.8, round: 0.5, wheels: [0.25, 0.75] }],
  ['lowrider', 'Lowrider', 1.1, 2.3, { hood: 0.3, cabin: 0.4, round: 0.2, underglow: '#ff3fb0', stripes: '#ffe12f' }],
  ['gunship', 'Patrullera Aérea', 1.3, 2.4, { hood: 0.18, cabin: 0.5, round: 0.3, hover: '#ff3b4a', underglow: '#ff3b4a', extra: lightbar(0.44) }],
];
for (const [id, name, w, h, spec] of SHAPES) {
  for (const [cid, cname, hex] of P8) {
    add(`car_${id}_${cid}`, `${name} ${cname}`, 'cy_vehicles', w, h, `coche vehiculo ${cname.toLowerCase()}`, (k) => vehicle(k, { ...spec, body: hex }));
  }
}

// ============================== Neon signs (60) ==============================
const ICONS: [string, string, (k: Kit, c: string) => void][] = [
  ['planet', 'Planeta', (k, c) => { k.ring(0.5, 0.5, 0.2, c, 0.03); neon(k, [[0.15, 0.62], [0.85, 0.38]], c); }],
  ['rocket', 'Cohete', (k, c) => { neonLoop(k, [[0.5, 0.12], [0.62, 0.4], [0.62, 0.72], [0.38, 0.72], [0.38, 0.4]], c); neon(k, [[0.38, 0.6], [0.26, 0.8]], c); neon(k, [[0.62, 0.6], [0.74, 0.8]], c); }],
  ['arrowup', 'Flecha Arriba', (k, c) => { neon(k, [[0.5, 0.85], [0.5, 0.18]], c); neon(k, [[0.3, 0.38], [0.5, 0.18], [0.7, 0.38]], c); }],
  ['triangle', 'Triángulo', (k, c) => neonLoop(k, [[0.5, 0.15], [0.82, 0.8], [0.18, 0.8]], c)],
  ['hexagon', 'Hexágono', (k, c) => neonLoop(k, Array.from({ length: 6 }, (_, i) => [0.5 + Math.cos((i / 6) * TAU) * 0.32, 0.5 + Math.sin((i / 6) * TAU) * 0.32] as P), c)],
  ['target', 'Diana', (k, c) => { k.ring(0.5, 0.5, 0.3, c, 0.03); k.ring(0.5, 0.5, 0.15, c, 0.03); k.dot(0.5, 0.5, 0.04, c); }],
  ['spiral', 'Espiral', (k, c) => neon(k, Array.from({ length: 40 }, (_, i) => { const a = i * 0.4; const r = 0.02 + i * 0.008; return [0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r] as P; }), c)],
  ['wave', 'Onda', (k, c) => neon(k, Array.from({ length: 24 }, (_, i) => [0.1 + i * 0.035, 0.5 + Math.sin(i * 0.6) * 0.18] as P), c)],
  ['zigzag', 'Zigzag', (k, c) => neon(k, [[0.1, 0.65], [0.25, 0.35], [0.4, 0.65], [0.55, 0.35], [0.7, 0.65], [0.85, 0.35]], c)],
  ['katana', 'Katana', (k, c) => { neon(k, [[0.2, 0.8], [0.82, 0.18]], c); neon(k, [[0.28, 0.62], [0.38, 0.72]], c); }],
  ['coffee', 'Taza de Café', (k, c) => { neonLoop(k, [[0.3, 0.38], [0.66, 0.38], [0.62, 0.78], [0.34, 0.78]], c); k.ring(0.7, 0.55, 0.08, c, 0.025, -1.5, 1.5); neon(k, [[0.42, 0.28], [0.46, 0.18]], c, 0.02); neon(k, [[0.54, 0.28], [0.58, 0.18]], c, 0.02); }],
  ['gamepad', 'Mando de Juego', (k, c) => { neonLoop(k, [[0.2, 0.4], [0.8, 0.4], [0.86, 0.68], [0.68, 0.7], [0.32, 0.7], [0.14, 0.68]], c); neon(k, [[0.3, 0.55], [0.4, 0.55]], c, 0.02); neon(k, [[0.35, 0.5], [0.35, 0.6]], c, 0.02); k.dot(0.66, 0.52, 0.025, c); k.dot(0.72, 0.58, 0.025, c); }],
  ['wifi', 'Señal', (k, c) => { for (const r of [0.12, 0.22, 0.32]) k.ring(0.5, 0.72, r, c, 0.03, Math.PI * 1.2, Math.PI * 1.8); k.dot(0.5, 0.72, 0.035, c); }],
  ['paw', 'Huella de Gato', (k, c) => { k.disc(0.5, 0.6, 0.13, plain(c), { edge: false }); for (const [x, y] of [[0.3, 0.38], [0.42, 0.28], [0.58, 0.28], [0.7, 0.38]] as P[]) k.disc(x, y, 0.06, plain(c), { edge: false }); k.glow(0.5, 0.5, 0.4, c, 0.4); }],
  ['fish', 'Pez', (k, c) => { neonLoop(k, [[0.2, 0.5], [0.45, 0.3], [0.7, 0.5], [0.45, 0.7]], c); neonLoop(k, [[0.7, 0.5], [0.85, 0.35], [0.85, 0.65]], c); }],
];
for (const [id, name, draw] of ICONS) {
  for (const [cid, cname, c] of N4) {
    add(`neon_${id}_${cid}`, `Neón ${name} ${cname}`, 'cy_signs', 1, 1, 'neon cartel letrero', (k) => {
      k.rect(0.04, 0.04, 0.92, 0.92, plain('rgba(12,10,18,0.75)'), 0.1, { shadow: true });
      draw(k, c);
    }, [c, 3, 0.7], 'above_walls');
  }
}

// ============================== Street (50) ==============================
const VENDING: [string, string, (k: Kit, c: string) => void][] = [
  ['snacks', 'de Snacks', (k) => { for (let i = 0; i < 12; i++) k.rect(0.14 + (i % 4) * 0.12, 0.2 + Math.floor(i / 4) * 0.22, 0.08, 0.12, plain(k.pick(['#e0b020', '#c8202a', '#2350a8'])), 0.01); }],
  ['drinks', 'de Bebidas', (k) => { for (let i = 0; i < 12; i++) k.disc(0.18 + (i % 4) * 0.12, 0.26 + Math.floor(i / 4) * 0.22, 0.05, plain(k.pick(['#c8202a', '#2fe8ff', '#3fff8a']))); }],
  ['ramen', 'de Ramen', (k) => { for (let i = 0; i < 6; i++) { k.disc(0.2 + (i % 3) * 0.16, 0.3 + Math.floor(i / 3) * 0.3, 0.07, plain('#f2f0ea')); k.dot(0.2 + (i % 3) * 0.16, 0.3 + Math.floor(i / 3) * 0.3, 0.04, '#d8a050'); } }],
  ['tech', 'de Tecnología', (k, c) => { for (let i = 0; i < 6; i++) k.rect(0.14 + (i % 3) * 0.16, 0.2 + Math.floor(i / 3) * 0.32, 0.12, 0.2, plain('#2a2d33'), 0.02); k.glow(0.38, 0.5, 0.3, c, 0.3); }],
  ['cigs', 'de Cigarrillos', (k) => { for (let i = 0; i < 15; i++) k.rect(0.14 + (i % 5) * 0.1, 0.22 + Math.floor(i / 5) * 0.22, 0.07, 0.14, plain(k.pick(['#f2f0ea', '#c8202a', '#e0b020'])), 0.01); }],
];
for (const [id, name, wares] of VENDING) {
  for (const [cid, cname, c] of N4) {
    add(`vend_${id}_${cid}`, `Máquina ${name} ${cname}`, 'cy_street', 0.9, 0.7, 'maquina expendedora', (k) => {
      k.rect(0.04, 0.06, 0.92, 0.88, metal('#1c1d22'), 0.06, { shadow: true });
      k.rect(0.1, 0.12, 0.6, 0.76, liquid(tint(c, -120)), 0.03);
      wares(k, c);
      neonLoop(k, [[0.1, 0.12], [0.7, 0.12], [0.7, 0.88], [0.1, 0.88]], c, 0.025);
      k.rect(0.76, 0.3, 0.14, 0.3, CHROME, 0.02);
    }, [c, 2, 0.5]);
  }
}
for (const [cid, cname, c] of N6) {
  add(`bollard_neon_${cid}`, `Bolardo Neón ${cname}`, 'cy_street', 0.4, 0.4, 'bolardo pivote neon', (k) => {
    k.glow(0.5, 0.5, 0.55, c, 0.6);
    k.disc(0.5, 0.5, 0.36, DARK, { shadow: true });
    k.ring(0.5, 0.5, 0.26, c, 0.08);
  }, [c, 1, 0.4]);
  add(`kiosk_holo_${cid}`, `Quiosco Holográfico ${cname}`, 'cy_street', 1.4, 1.4, 'quiosco holograma', (k) => {
    k.rect(0.06, 0.06, 0.88, 0.88, DARK, 0.14, { shadow: true });
    k.glow(0.5, 0.5, 0.4, c, 0.6);
    neonLoop(k, Array.from({ length: 8 }, (_, i) => [0.5 + Math.cos((i / 8) * TAU) * 0.3, 0.5 + Math.sin((i / 8) * TAU) * 0.3] as P), c, 0.03);
    k.disc(0.5, 0.5, 0.1, liquid(tint(c, -60)));
  }, [c, 2.5, 0.5]);
  add(`bench_cyber_${cid}`, `Banco Cyber ${cname}`, 'cy_street', 2, 0.6, 'banco asiento', (k) => {
    k.rect(0.02, 0.15, 0.96, 0.7, metal('#2a2d33'), 0.25, { shadow: true });
    for (let x = 0.1; x < 0.95; x += 0.1) k.stroke([[x, 0.2], [x, 0.8]], '#1a1b1f', 0.02, false);
    neon(k, [[0.04, 0.84], [0.96, 0.84]], c, 0.05);
  }, [c, 1.5, 0.3]);
  add(`lamppost_cyber_${cid}`, `Farola Cyber ${cname}`, 'cy_street', 0.9, 0.9, 'farola luz calle', (k) => {
    k.glow(0.5, 0.5, 0.5, c, 0.6);
    k.disc(0.5, 0.5, 0.12, DARK, { shadow: true });
    k.stroke([[0.5, 0.5], [0.85, 0.2]], '#3a3e46', 0.06);
    neon(k, [[0.72, 0.18], [0.92, 0.28]], c, 0.07);
  }, [c, 6, 0.9], 'above_walls');
  add(`puddle_oil_${cid}`, `Charco Aceitoso ${cname}`, 'cy_street', 1.2, 0.9, 'charco aceite reflejo', (k) => {
    k.lump(0.5, 0.5, 0.44, plain('rgba(14,18,26,0.8)'), 12, 0.3, { edge: false });
    k.glow(0.5, 0.5, 0.35, c, 0.4);
    k.stroke([[0.3, 0.45], [0.55, 0.42], [0.7, 0.5]], c, 0.02, false, true);
  }, undefined, 'below_floor');
}

// ============================== Home (50) ==============================
const COLS8 = NEONS.slice(0, 8);
for (const [cid, cname, c] of COLS8) {
  add(`modsofa_${cid}`, `Sofá Modular ${cname}`, 'cy_home', 2.4, 1.4, 'sofa modular salon', (k) => {
    k.poly([[0.02, 0.05], [0.98, 0.05], [0.98, 0.5], [0.4, 0.5], [0.4, 0.95], [0.02, 0.95]], cloth('#2a2d33'), { shadow: true });
    k.poly([[0.06, 0.15], [0.94, 0.15], [0.94, 0.42], [0.32, 0.42], [0.32, 0.88], [0.06, 0.88]], cloth(tint(c, -110)));
    neon(k, [[0.03, 0.06], [0.97, 0.06]], c, 0.03);
  });
  add(`neonbed_${cid}`, `Cama Flotante ${cname}`, 'cy_home', 1.8, 2.2, 'cama dormitorio', (k) => {
    k.glow(0.5, 0.5, 0.65, c, 0.5);
    k.rect(0.04, 0.02, 0.92, 0.96, DARK, 0.06, { shadow: true });
    k.rect(0.1, 0.06, 0.8, 0.88, cloth('#e8e6e0'), 0.05);
    for (const x of [0.16, 0.52]) k.rect(x, 0.08, 0.32, 0.14, cloth('#f6f6f2'), 0.12);
    k.rect(0.08, 0.32, 0.84, 0.62, cloth(tint(c, -90)), 0.06);
  }, [c, 2, 0.4]);
  add(`podchair_${cid}`, `Sillón Huevo ${cname}`, 'cy_home', 1, 1, 'sillon huevo asiento', (k) => {
    k.disc(0.5, 0.5, 0.46, metal('#e4e6ea'), { shadow: true });
    k.disc(0.5, 0.56, 0.34, cloth(tint(c, -80)));
    k.ring(0.5, 0.5, 0.44, c, 0.015, Math.PI * 0.9, Math.PI * 2.1);
  });
}
for (const [id, name, m] of [['glass', 'de Cristal', liquid('#7ab0c8')], ['steel', 'de Acero', STEEL], ['black', 'Negra', DARK], ['white', 'Blanca', metal('#e4e6ea')], ['carbon', 'de Carbono', metal('#1a1b1f')], ['marble', 'de Mármol Sintético', stone('#e8e8ee')]] as const) {
  add(`table_${id}`, `Mesa ${name}`, 'cy_home', 1.6, 1, 'mesa comedor', (k) => {
    k.rect(0.04, 0.08, 0.92, 0.84, m, 0.1, { shadow: true });
    k.disc(0.3, 0.5, 0.08, plain('#f2f0ea'));
    k.rect(0.6, 0.38, 0.2, 0.24, DARK, 0.02);
    k.glow(0.7, 0.5, 0.15, '#2fe8ff', 0.3);
  });
}
for (const [cid, cname, c] of N6) {
  add(`floorlamp_${cid}`, `Lámpara de Pie ${cname}`, 'cy_home', 0.6, 0.6, 'lampara pie luz', (k) => {
    k.glow(0.5, 0.5, 0.6, c, 0.6);
    k.disc(0.5, 0.5, 0.3, DARK, { shadow: true });
    k.ring(0.5, 0.5, 0.2, c, 0.06);
  }, [c, 3, 0.7]);
  add(`wallscreen_${cid}`, `Pantalla Mural ${cname}`, 'cy_home', 2.2, 0.3, 'pantalla tele mural', (k) => {
    k.rect(0.01, 0.08, 0.98, 0.84, DARK, 0.04, { shadow: true });
    screen(k, 0.03, 0.18, 0.94, 0.64, c, 2);
  }, [c, 2, 0.4], 'above_walls');
}
for (const [cid, cname, c] of COLS8) {
  add(`planter_${cid}`, `Maceta Inteligente ${cname}`, 'cy_home', 0.7, 0.7, 'maceta planta', (k) => {
    k.rect(0.1, 0.1, 0.8, 0.8, metal('#2a2d33'), 0.2, { shadow: true });
    k.foliage(0.5, 0.5, 0.32, ['#2a7a3a', '#3a9a4a', '#4ab05a'], 14, 0.09);
    k.ring(0.5, 0.5, 0.42, c, 0.02);
  });
}

// ============================== Tech (50) ==============================
for (const [cid, cname, c] of N6) {
  add(`rack_${cid}`, `Rack de Datos ${cname}`, 'cy_tech', 1, 0.6, 'servidor rack datos', (k) => {
    k.rect(0.04, 0.06, 0.92, 0.88, DARK, 0.04, { shadow: true });
    for (let y = 0.14; y < 0.86; y += 0.12) { k.rect(0.1, y, 0.8, 0.08, metal('#2e3138'), 0.01); k.dot(0.8, y + 0.04, 0.025, c); k.dot(0.7, y + 0.04, 0.02, k.rand() > 0.5 ? c : '#ff3b4a'); }
  }, [c, 1.5, 0.3]);
}
const ROBOTS: [string, string, (k: Kit, c: string) => void][] = [
  ['dog', 'Perro Robot', (k, c) => { k.oval(0.5, 0.55, 0.2, 0.3, CHROME, { shadow: true }); k.disc(0.5, 0.2, 0.12, CHROME); for (const [x, y] of [[0.28, 0.35], [0.72, 0.35], [0.28, 0.8], [0.72, 0.8]] as P[]) k.disc(x, y, 0.06, DARK); k.dot(0.5, 0.18, 0.04, c); }],
  ['spider', 'Araña Robot', (k, c) => { around(8, 0.4, (x, y) => k.stroke([[0.5, 0.5], [x, y]], '#3a3e46', 0.04)); k.disc(0.5, 0.5, 0.2, DARK, { shadow: true }); k.dot(0.5, 0.5, 0.06, c); }],
  ['humanoid', 'Androide de Servicio', (k, c) => { k.oval(0.5, 0.55, 0.26, 0.18, metal('#e4e6ea'), { shadow: true }); k.disc(0.5, 0.5, 0.14, metal('#d8dce2')); k.rect(0.42, 0.46, 0.16, 0.06, plain(c), 0.02, { edge: false }); for (const x of [0.2, 0.8]) k.disc(x, 0.6, 0.07, metal('#c8ccd2')); }],
  ['cleaner', 'Robot Limpiador', (k, c) => { k.disc(0.5, 0.5, 0.42, metal('#e4e6ea'), { shadow: true }); k.ring(0.5, 0.5, 0.3, '#9aa2ac', 0.02); k.dot(0.5, 0.3, 0.04, c); }],
  ['guard', 'Robot Vigilante', (k, c) => { k.rect(0.2, 0.2, 0.6, 0.6, metal('#3a3d44'), 0.1, { shadow: true }); k.disc(0.5, 0.5, 0.14, DARK); k.glow(0.5, 0.5, 0.18, c, 0.7); k.dot(0.5, 0.5, 0.05, c); for (const x of [0.12, 0.88]) k.rect(x - 0.06, 0.3, 0.12, 0.4, DARK, 0.04); }],
];
const around = (n: number, r: number, draw: (x: number, y: number) => void) => {
  for (let i = 0; i < n; i++) draw(0.5 + Math.cos((i / n) * TAU) * r, 0.5 + Math.sin((i / n) * TAU) * r);
};
for (const [id, name, draw] of ROBOTS) {
  for (const [cid, cname, c] of N4) add(`robot_${id}_${cid}`, `${name} ${cname}`, 'cy_tech', 1, 1, 'robot', (k) => draw(k, c), [c, 1, 0.3]);
}
for (const [cid, cname, c] of N6) {
  add(`terminal_${cid}`, `Consola ${cname}`, 'cy_tech', 1.2, 0.8, 'consola terminal ordenador', (k) => {
    k.rect(0.04, 0.06, 0.92, 0.88, DARK, 0.06, { shadow: true });
    screen(k, 0.1, 0.12, 0.8, 0.4, c, 3);
    for (let i = 0; i < 18; i++) k.rect(0.1 + (i % 9) * 0.09, 0.6 + Math.floor(i / 9) * 0.14, 0.07, 0.1, plain('#3a3d44'), 0.01, { edge: false });
  }, [c, 1.5, 0.4]);
  add(`drone_${cid}`, `Dron ${cname}`, 'cy_tech', 0.9, 0.9, 'dron volador', (k) => {
    for (const [x, y] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]] as P[]) { k.stroke([[0.5, 0.5], [x, y]], '#3a3e46', 0.04); k.disc(x, y, 0.13, plain('rgba(150,160,175,0.35)'), { edge: false }); k.ring(x, y, 0.13, '#2a2d33', 0.015); }
    k.disc(0.5, 0.5, 0.16, DARK, { shadow: true });
    k.glow(0.5, 0.5, 0.2, c, 0.6);
    k.dot(0.5, 0.5, 0.05, c);
  }, [c, 1, 0.4]);
  add(`holoproj_${cid}`, `Proyector de Mapas ${cname}`, 'cy_tech', 1.4, 1.4, 'proyector holograma mapa', (k) => {
    k.disc(0.5, 0.5, 0.46, DARK, { shadow: true });
    k.glow(0.5, 0.5, 0.42, c, 0.5);
    for (let i = 0; i < 6; i++) k.rect(0.25 + k.between(0, 0.4), 0.25 + k.between(0, 0.4), 0.1, 0.1, plain(c + '66'), 0.01, { edge: false });
    k.ring(0.5, 0.5, 0.36, c, 0.012);
  }, [c, 2.5, 0.5]);
  add(`powercell_${cid}`, `Pila de Energía ${cname}`, 'cy_tech', 0.6, 0.9, 'bateria energia', (k) => {
    k.rect(0.12, 0.05, 0.76, 0.9, DARK, 0.1, { shadow: true });
    k.rect(0.22, 0.15, 0.56, 0.7, liquid(tint(c, -80)), 0.06);
    k.glow(0.5, 0.5, 0.35, c, 0.6);
    for (let y = 0.2; y < 0.8; y += 0.15) k.stroke([[0.26, y], [0.74, y]], c, 0.02, false);
  }, [c, 1.2, 0.5]);
}

// ============================== Nightlife (40) ==============================
for (const [cid, cname, c] of N4) {
  add(`djdeck_${cid}`, `Mesa de DJ ${cname}`, 'cy_nightlife', 2, 0.9, 'dj mesa musica', (k) => {
    k.rect(0.02, 0.08, 0.96, 0.84, DARK, 0.05, { shadow: true });
    for (const x of [0.22, 0.78]) { k.disc(x, 0.5, 0.18, BLACK); k.ring(x, 0.5, 0.12, c, 0.015); }
    for (let i = 0; i < 8; i++) k.rect(0.42 + (i % 4) * 0.04, 0.3 + Math.floor(i / 4) * 0.25, 0.025, 0.15, plain(c), 0.01, { edge: false });
    neon(k, [[0.03, 0.9], [0.97, 0.9]], c, 0.04);
  }, [c, 2.5, 0.6]);
}
for (const [cid, cname, c] of N6) {
  add(`roundsofa_${cid}`, `Sofá Circular ${cname}`, 'cy_nightlife', 2, 2, 'sofa circular club', (k) => {
    k.ring(0.5, 0.5, 0.36, '#2a2d33', 0.2, Math.PI * 0.2, Math.PI * 1.8);
    k.ring(0.5, 0.5, 0.36, tint(c, -100), 0.14, Math.PI * 0.22, Math.PI * 1.78);
    k.disc(0.5, 0.5, 0.15, liquid('#1e2a3a'), { shadow: true });
    k.glow(0.5, 0.5, 0.2, c, 0.4);
  }, [c, 2, 0.5]);
  add(`clubstool_${cid}`, `Taburete de Club ${cname}`, 'cy_nightlife', 0.5, 0.5, 'taburete club bar', (k) => {
    k.disc(0.5, 0.5, 0.42, CHROME, { shadow: true });
    k.disc(0.5, 0.5, 0.32, cloth(tint(c, -90)));
    k.ring(0.5, 0.5, 0.4, c, 0.04);
  });
  add(`cocktailtable_${cid}`, `Mesa de Cócteles ${cname}`, 'cy_nightlife', 0.9, 0.9, 'mesa cocteles bar', (k) => {
    k.disc(0.5, 0.5, 0.44, liquid('#1e2a3a'), { shadow: true });
    k.ring(0.5, 0.5, 0.42, c, 0.025);
    for (const [x, y] of [[0.35, 0.4], [0.62, 0.55]] as P[]) { k.disc(x, y, 0.07, liquid(c)); k.dot(x, y, 0.03, '#ffffff'); }
  }, [c, 1.2, 0.4]);
  add(`lightrig_${cid}`, `Rampa de Focos ${cname}`, 'cy_nightlife', 3, 0.5, 'focos escenario luces', (k) => {
    k.rect(0.01, 0.35, 0.98, 0.3, DARK, 0.04, { shadow: true });
    for (let i = 0; i < 7; i++) { const x = 0.07 + i * 0.143; k.glow(x, 0.5, 0.25, c, 0.6); k.disc(x, 0.5, 0.18, BLACK); k.dot(x, 0.5, 0.1, c); }
  }, [c, 4, 0.6], 'above_walls');
}
for (const [cid, cname, c] of COLS8) {
  add(`arcade2_${cid}`, `Arcade Retro ${cname}`, 'cy_nightlife', 0.9, 0.9, 'arcade maquina videojuego', (k) => {
    k.rect(0.06, 0.06, 0.88, 0.88, metal(tint(c, -110)), 0.06, { shadow: true });
    screen(k, 0.16, 0.12, 0.68, 0.42, c, 2);
    k.disc(0.32, 0.72, 0.07, BLACK);
    for (const x of [0.58, 0.7]) k.dot(x, 0.72, 0.04, k.pick(['#ff3b4a', '#ffe12f', '#2fe8ff']));
  }, [c, 1.5, 0.5]);
}
for (const [cid, cname, c] of N4.slice(0, 2)) {
  add(`subwoofer_${cid}`, `Subwoofer ${cname}`, 'cy_nightlife', 1, 1, 'altavoz subwoofer musica', (k) => {
    k.rect(0.05, 0.05, 0.9, 0.9, DARK, 0.06, { shadow: true });
    k.disc(0.5, 0.5, 0.34, BLACK);
    k.ring(0.5, 0.5, 0.3, c, 0.02);
    k.disc(0.5, 0.5, 0.12, metal('#2a2d33'));
  }, [c, 1, 0.3]);
}

// ============================== Industrial (40) ==============================
for (const [size, sname, w, h] of [['small', 'Pequeño', 2, 1.2], ['medium', 'Mediano', 3, 1.4]] as const) {
  for (const [cid, cname, hex] of P8.slice(0, 6)) {
    add(`container_${size}_${cid}`, `Contenedor ${sname} ${cname}`, 'cy_industrial', w, h, 'contenedor carga puerto', (k) => {
      k.rect(0.01, 0.04, 0.98, 0.92, metal(hex), 0.02, { shadow: true });
      for (let x = 0.04; x < 0.98; x += 0.05) k.stroke([[x, 0.06], [x, 0.94]], tint(hex, -40), 0.02, false);
      k.rect(0.02, 0.4, 0.2, 0.2, plain('#f2f2ee'), 0.01, { edge: false });
    });
  }
}
for (const [cid, cname, hex] of P8.slice(0, 6)) {
  add(`pipejunction_${cid}`, `Cruce de Tuberías ${cname}`, 'cy_industrial', 1.6, 1.6, 'tuberias industria', (k) => {
    k.rect(0.02, 0.4, 0.96, 0.2, metal(hex), 0.1, { shadow: true });
    k.rect(0.4, 0.02, 0.2, 0.96, metal(hex), 0.1, { shadow: true });
    k.disc(0.5, 0.5, 0.18, metal(tint(hex, -30)));
    k.disc(0.5, 0.5, 0.08, DARK);
  });
  add(`silo_${cid}`, `Silo ${cname}`, 'cy_industrial', 1.6, 1.6, 'silo deposito tanque', (k) => {
    k.disc(0.5, 0.5, 0.46, metal(hex), { shadow: true });
    for (const r of [0.36, 0.24]) k.ring(0.5, 0.5, r, tint(hex, -40), 0.02);
    k.disc(0.5, 0.5, 0.08, DARK);
  }, undefined, 'above_walls');
  add(`techcrate_${cid}`, `Caja Técnica ${cname}`, 'cy_industrial', 1, 0.8, 'caja carga tecnologia', (k) => {
    k.rect(0.05, 0.08, 0.9, 0.84, metal(hex), 0.06, { shadow: true });
    k.rect(0.12, 0.16, 0.76, 0.68, metal(tint(hex, -25)), 0.04);
    k.rect(0.6, 0.22, 0.2, 0.12, plain('#3fff8a'), 0.02, { edge: false });
    for (const [x, y] of [[0.1, 0.12], [0.9, 0.12], [0.1, 0.88], [0.9, 0.88]] as P[]) k.dot(x, y, 0.025, '#2a2d33');
  });
  add(`indfan_${cid}`, `Extractor ${cname}`, 'cy_industrial', 1.2, 1.2, 'ventilador extractor', (k) => {
    k.rect(0.04, 0.04, 0.92, 0.92, metal(hex), 0.06, { shadow: true });
    k.disc(0.5, 0.5, 0.38, BLACK);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.poly([[0.5, 0.5], [0.5 + Math.cos(a) * 0.34, 0.5 + Math.sin(a) * 0.34], [0.5 + Math.cos(a + 0.6) * 0.34, 0.5 + Math.sin(a + 0.6) * 0.34]], metal('#5a606a')); }
    k.disc(0.5, 0.5, 0.06, DARK);
  });
}
for (const [cid, cname, c] of N4) {
  add(`genset_${cid}`, `Generador Compacto ${cname}`, 'cy_industrial', 1.4, 1, 'generador energia', (k) => {
    k.rect(0.04, 0.08, 0.92, 0.84, metal('#3a3d44'), 0.06, { shadow: true });
    for (let x = 0.1; x < 0.6; x += 0.06) k.stroke([[x, 0.2], [x, 0.8]], '#24272d', 0.02, false);
    k.disc(0.75, 0.5, 0.15, DARK);
    k.glow(0.75, 0.5, 0.2, c, 0.6);
    k.dot(0.75, 0.5, 0.05, c);
  }, [c, 1.5, 0.4]);
}

// ============================== Security (30) ==============================
for (const [tid, tname] of [['twin', 'Torreta Doble'], ['heavy', 'Torreta Pesada'], ['laser', 'Torreta Láser']] as const) {
  for (const [cid, cname, c] of [NEONS[5], NEONS[1], NEONS[0]]) {
    add(`turret_${tid}_${cid}`, `${tname} ${cname}`, 'cy_security', 1.1, 1.1, 'torreta defensa', (k) => {
      k.disc(0.5, 0.5, 0.42, metal('#3a3d44'), { shadow: true });
      k.disc(0.5, 0.5, 0.24, DARK);
      const xs = tid === 'twin' ? [0.42, 0.58] : [0.5];
      for (const x of xs) k.stroke([[x, 0.5], [x, 0.04]], tid === 'laser' ? c : '#5a606a', tid === 'heavy' ? 0.12 : 0.05);
      k.glow(0.5, 0.5, 0.18, c, 0.7);
    }, [c, 1.5, 0.5]);
  }
}
for (const [cid, cname, c] of N6) {
  add(`cam_dome_${cid}`, `Cámara Cúpula ${cname}`, 'cy_security', 0.6, 0.6, 'camara vigilancia', (k) => {
    k.disc(0.5, 0.5, 0.42, metal('#e4e6ea'), { shadow: true });
    k.disc(0.5, 0.5, 0.26, liquid('#1a1a2a'));
    k.dot(0.5, 0.5, 0.06, c);
  }, undefined, 'above_walls');
  add(`barrier_cyber_${cid}`, `Barrera de Seguridad ${cname}`, 'cy_security', 2, 0.5, 'barrera seguridad', (k) => {
    k.rect(0.02, 0.2, 0.96, 0.6, metal('#3a3d44'), 0.1, { shadow: true });
    for (let x = 0.06; x < 0.95; x += 0.14) k.poly([[x, 0.22], [x + 0.06, 0.22], [x + 0.1, 0.78], [x + 0.04, 0.78]], plain(c), { edge: false });
  }, [c, 1.2, 0.3]);
}
for (const [cid, cname, c] of N4.slice(0, 3)) {
  add(`shieldgen_${cid}`, `Generador de Escudo ${cname}`, 'cy_security', 1.2, 1.2, 'escudo energia generador', (k) => {
    k.glow(0.5, 0.5, 0.5, c, 0.4);
    k.ring(0.5, 0.5, 0.44, c, 0.015);
    k.disc(0.5, 0.5, 0.22, DARK, { shadow: true });
    k.disc(0.5, 0.5, 0.1, liquid(c));
  }, [c, 2.5, 0.5]);
}
for (const [cid, cname, c] of [NEONS[5], NEONS[3], NEONS[4]]) {
  add(`mine_${cid}`, `Mina de Proximidad ${cname}`, 'cy_security', 0.5, 0.5, 'mina explosivo trampa', (k) => {
    k.disc(0.5, 0.5, 0.4, metal('#3a3d44'), { shadow: true });
    k.ring(0.5, 0.5, 0.26, '#24272d', 0.04);
    k.glow(0.5, 0.5, 0.2, c, 0.8);
    k.dot(0.5, 0.5, 0.07, c);
  }, [c, 0.8, 0.5], 'below_floor');
}

// ============================== Nature (30) ==============================
for (const [cid, cname, c] of COLS8) {
  add(`glowtree_${cid}`, `Árbol Luminoso ${cname}`, 'cy_nature', 2.4, 2.4, 'arbol neon luminoso', (k) => {
    k.glow(0.5, 0.5, 0.5, c, 0.4);
    k.foliage(0.5, 0.5, 0.45, [tint(c, -70), tint(c, -30), c], 36, 0.09);
  }, [c, 3, 0.5], 'above_walls');
  add(`citybed_${cid}`, `Jardinera Urbana ${cname}`, 'cy_nature', 2, 0.8, 'jardinera plantas', (k) => {
    k.rect(0.02, 0.08, 0.96, 0.84, stone('#4a4d52'), 0.06, { shadow: true });
    k.foliage(0.5, 0.5, 0.42, ['#2a6a2a', '#3a8a3a'], 24, 0.07);
    neon(k, [[0.03, 0.9], [0.97, 0.9]], c, 0.04);
  });
  add(`neonflowers_${cid}`, `Flores Neón ${cname}`, 'cy_nature', 1, 1, 'flores neon', (k) => {
    k.foliage(0.5, 0.5, 0.4, ['#1a4a2a', '#2a5a3a'], 12, 0.08);
    k.glow(0.5, 0.5, 0.4, c, 0.4);
    for (let i = 0; i < 16; i++) k.stud(k.between(0.2, 0.8), k.between(0.2, 0.8), 0.04, c);
  }, [c, 1.2, 0.4]);
}
for (const [id, name, hex] of [['concrete', 'Hormigón', '#8a8e94'], ['asphalt', 'Asfalto', '#2a2a2e'], ['rebar', 'Hormigón con Varillas', '#7a7e84'], ['brick', 'Ladrillo', '#8a4a32'], ['glass', 'Cristal', '#7ab0c8'], ['scrap', 'Chatarra', '#6a5a4a']] as const) {
  add(`debris_${id}`, `Escombros de ${name}`, 'cy_nature', 1.4, 1.2, 'escombros ruinas', (k) => {
    for (let i = 0; i < 10; i++) k.lump(k.between(0.2, 0.8), k.between(0.2, 0.8), k.between(0.06, 0.14), id === 'glass' ? liquid(hex) : stone(hex), 6, 0.35, { shadow: i < 3 });
    if (id === 'rebar') for (let i = 0; i < 4; i++) k.stroke([[k.between(0.2, 0.8), k.between(0.2, 0.8)], [k.between(0.2, 0.8), k.between(0.2, 0.8)]], '#6a3a1a', 0.02, false);
  });
}

// ============================== Lighting (30) ==============================
for (const [cid, cname, c] of COLS8) {
  add(`lightpillar_${cid}`, `Pilar de Luz ${cname}`, 'cy_lighting', 0.6, 0.6, 'pilar luz lampara', (k) => {
    k.glow(0.5, 0.5, 0.6, c, 0.7);
    k.rect(0.25, 0.25, 0.5, 0.5, DARK, 0.1, { shadow: true });
    k.rect(0.32, 0.32, 0.36, 0.36, plain(c), 0.08, { edge: false });
  }, [c, 3.5, 0.8]);
  add(`ceilpanel_${cid}`, `Panel de Techo ${cname}`, 'cy_lighting', 1.6, 1, 'panel luz techo', (k) => {
    k.glow(0.5, 0.5, 0.6, c, 0.5);
    k.rect(0.04, 0.08, 0.92, 0.84, DARK, 0.06);
    for (let i = 0; i < 3; i++) neon(k, [[0.1, 0.25 + i * 0.25], [0.9, 0.25 + i * 0.25]], c, 0.05);
  }, [c, 4.5, 0.8], 'above_walls');
}
for (const [shape, sname] of [['l', 'en L'], ['u', 'en U'], ['ring', 'en Anillo']] as const) {
  for (const [cid, cname, c] of N4) {
    add(`neontube_${shape}_${cid}`, `Tubo Neón ${sname} ${cname}`, 'cy_lighting', 1.4, 1.4, 'tubo neon luz', (k) => {
      if (shape === 'ring') k.ring(0.5, 0.5, 0.36, c, 0.05);
      else neon(k, shape === 'l' ? [[0.15, 0.15], [0.15, 0.85], [0.85, 0.85]] : [[0.15, 0.15], [0.15, 0.85], [0.85, 0.85], [0.85, 0.15]], c, 0.05);
      k.glow(0.5, 0.5, 0.45, c, 0.35);
    }, [c, 3, 0.7], 'above_walls');
  }
}
for (const [cid, cname, c] of [NEONS[1], NEONS[4]]) {
  add(`searchlight_${cid}`, `Reflector ${cname}`, 'cy_lighting', 1, 1, 'reflector foco', (k) => {
    k.poly([[0.5, 0.5], [0.1, 0.02], [0.9, 0.02]], plain(c + '44'), { edge: false });
    k.disc(0.5, 0.6, 0.2, DARK, { shadow: true });
    k.disc(0.5, 0.55, 0.1, plain(c));
  }, [c, 6, 0.9]);
}

// ============================== Food (20) ==============================
for (const [fid, fname, food] of [['tacos', 'Tacos', '#e0a030'], ['skewers', 'Brochetas', '#a03a2a'], ['dumplings', 'Dumplings', '#f2ecd8'], ['burgers', 'Hamburguesas', '#8a5a2a'], ['noodles', 'Fideos', '#e8c060']] as const) {
  for (const [cid, cname, c] of N4) {
    add(`stall_${fid}_${cid}`, `Puesto de ${fname} ${cname}`, 'cy_food', 1.8, 1.2, 'puesto comida callejera', (k) => {
      k.rect(0.02, 0.02, 0.96, 0.34, plain(tint(c, -100)), 0.03, { shadow: true });
      neon(k, [[0.04, 0.34], [0.96, 0.34]], c, 0.04);
      k.rect(0.04, 0.4, 0.92, 0.55, metal('#3a3d44'), 0.04, { shadow: true });
      for (let i = 0; i < 6; i++) k.disc(0.14 + i * 0.145, 0.66, 0.08, plain(food));
      screen(k, 0.3, 0.06, 0.4, 0.22, c, 2);
    }, [c, 2.5, 0.6]);
  }
}

// ============================== Medical (10) ==============================
for (const [cid, cname, c] of N6.slice(0, 5)) {
  add(`medbay_${cid}`, `Camilla Médica ${cname}`, 'cy_medical', 1, 2, 'camilla medica clinica', (k) => {
    k.rect(0.08, 0.02, 0.84, 0.96, metal('#e4e6ea'), 0.1, { shadow: true });
    k.rect(0.14, 0.06, 0.72, 0.88, cloth('#d8eef4'), 0.08);
    neon(k, [[0.1, 0.05], [0.1, 0.95]], c, 0.02);
    screen(k, 0.3, 0.02, 0.4, 0.08, c, 1);
  }, [c, 1.5, 0.4]);
  add(`stimrack_${cid}`, `Estante de Estimulantes ${cname}`, 'cy_medical', 1.4, 0.5, 'estimulantes medicina inyecciones', (k) => {
    k.rect(0.02, 0.08, 0.96, 0.84, metal('#e4e6ea'), 0.04, { shadow: true });
    for (let i = 0; i < 10; i++) { const x = 0.07 + i * 0.095; k.rect(x - 0.02, 0.2, 0.04, 0.6, liquid(c), 0.02); k.dot(x, 0.2, 0.02, '#c8ccd2'); }
  }, [c, 1, 0.3]);
}

// ============================== Transit (10) ==============================
for (const [cid, cname, c] of N6.slice(0, 5)) {
  add(`metro_sign_${cid}`, `Señal de Metro ${cname}`, 'cy_transit', 1.2, 0.4, 'señal metro estacion', (k) => {
    k.rect(0.02, 0.08, 0.96, 0.84, DARK, 0.1, { shadow: true });
    k.disc(0.16, 0.5, 0.3, plain(c), { edge: false });
    for (let i = 0; i < 3; i++) k.stroke([[0.35, 0.3 + i * 0.2], [0.35 + k.between(0.3, 0.55), 0.3 + i * 0.2]], '#e8e6e0', 0.08, false);
  }, [c, 1.5, 0.4], 'above_walls');
  add(`charge_bay_${cid}`, `Bahía de Carga ${cname}`, 'cy_transit', 2.6, 1.4, 'carga coche electrico aparcamiento', (k) => {
    k.stroke([[0.02, 0.98], [0.02, 0.02], [0.98, 0.02], [0.98, 0.98]], c, 0.03, false);
    k.rect(0.4, 0.05, 0.2, 0.18, DARK, 0.04, { shadow: true });
    k.poly([[0.52, 0.08], [0.46, 0.15], [0.5, 0.15], [0.48, 0.2], [0.54, 0.13], [0.5, 0.13]], plain(c));
    k.glow(0.5, 0.5, 0.4, c, 0.12);
  }, [c, 2, 0.3], 'below_floor');
}

// ============================== Office (10) ==============================
for (const [cid, cname, c] of N6.slice(0, 5)) {
  add(`officedesk_${cid}`, `Puesto de Trabajo ${cname}`, 'cy_office', 1.6, 1.2, 'escritorio oficina puesto', (k) => {
    k.poly([[0.02, 0.05], [0.98, 0.05], [0.98, 0.5], [0.45, 0.5], [0.45, 0.95], [0.02, 0.95]], metal('#e4e6ea'), { shadow: true });
    screen(k, 0.1, 0.1, 0.3, 0.16, c, 2);
    screen(k, 0.5, 0.1, 0.3, 0.16, c, 2);
    k.disc(0.7, 0.75, 0.14, cloth('#2a2d33'), { shadow: true });
  }, [c, 1.2, 0.3]);
  add(`meetpod_${cid}`, `Cabina de Reuniones ${cname}`, 'cy_office', 2, 2, 'cabina reuniones oficina', (k) => {
    k.rect(0.04, 0.04, 0.92, 0.92, plain(c + '22'), 0.1, { shadow: true });
    neonLoop(k, [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]], c, 0.015);
    k.disc(0.5, 0.5, 0.2, liquid('#3a5a6a'));
    for (const [x, y] of [[0.5, 0.18], [0.5, 0.82], [0.18, 0.5], [0.82, 0.5]] as P[]) k.disc(x, y, 0.08, cloth('#2a2d33'));
  }, [c, 2, 0.3]);
}

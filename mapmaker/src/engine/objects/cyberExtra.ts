// CyberGato, third wave of hand-drawn models.
import { cloth, type Kit, liquid, metal, plain, stone } from './kit';
import { add, NEONS, neon, neonLoop, PAINTS, tint } from './cyberRegistry';
import { lightbar, vehicle } from './cyberVehicles';

type P = [number, number];
const STEEL = metal('#6a7280');
const DARK = metal('#24272d');
const CHROME = metal('#b4bcc6');
const BLACK = plain('#111214');
const glowOf = (id: string) => NEONS.find((n) => n[0] === id)!;
const paintOf = (id: string) => PAINTS.find((p) => p[0] === id)!;
const N3 = NEONS.slice(0, 3);
const N4 = NEONS.slice(0, 4);

function screen(k: Kit, x: number, y: number, w: number, h: number, color: string, lines = 3) {
  k.rect(x, y, w, h, liquid(tint(color, -120)), 0.02);
  k.glow(x + w / 2, y + h / 2, Math.max(w, h) * 0.7, color, 0.45);
  for (let i = 0; i < lines; i++) {
    const ly = y + h * (0.25 + (i * 0.5) / Math.max(1, lines - 1));
    k.stroke([[x + w * 0.15, ly], [x + w * (0.4 + k.rand() * 0.45), ly]], color, Math.min(w, h) * 0.08, false);
  }
}

// ======================= Vehicles =======================
for (const cid of ['white', 'yellow', 'black']) {
  const [, cname, hex] = paintOf(cid);
  add(`hover_truck_${cid}`, `Aerocamión ${cname}`, 'cy_vehicles', 1.4, 3.4, 'camion volador carga', (k) =>
    vehicle(k, { body: hex, hood: 0.06, cabin: 0.2, round: 0.12, hover: '#2fe8ff', underglow: '#2fe8ff', extra: (kk) => {
      kk.rect(0.12, 0.3, 0.76, 0.64, metal('#5a606a'), 0.04);
      for (let y = 0.36; y < 0.9; y += 0.1) kk.stroke([[0.14, y], [0.86, y]], '#3a3d44', 0.015, false);
    } })
  );
}
add('police_bike', 'Moto Policial', 'cy_vehicles', 0.7, 1.8, 'moto policia patrulla', (k) => {
  k.glow(0.5, 0.5, 0.6, '#3f7bff', 0.4);
  for (const y of [0.02, 0.8]) k.rect(0.36, y, 0.28, 0.18, BLACK, 0.08, { shadow: true });
  k.stroke([[0.5, 0.1], [0.5, 0.9]], '#2a2d33', 0.14);
  k.oval(0.5, 0.42, 0.24, 0.16, metal('#eef0f4'), { shadow: true });
  k.oval(0.5, 0.64, 0.15, 0.11, cloth('#1a1414'));
  for (const [x, c] of [[0.3, '#ff2a3a'], [0.7, '#2a6aff']] as const) { k.glow(x, 0.28, 0.15, c, 0.8); k.dot(x, 0.28, 0.05, c); }
}, ['#3a6aff', 2, 0.5]);
for (const cid of ['pink', 'cyan', 'white', 'yellow']) {
  const [, cname, hex] = paintOf(cid);
  add(`pod_car_${cid}`, `Cápsula Autónoma ${cname}`, 'cy_vehicles', 0.9, 1.3, 'capsula coche autonomo', (k) =>
    vehicle(k, { body: hex, hood: 0.08, cabin: 0.84, round: 0.48, wheels: [0.24, 0.76], extra: (kk) => kk.rect(0.2, 0.2, 0.6, 0.6, liquid('#1e3448'), 0.4) })
  );
}
add('cargo_mech', 'Mecha de Carga', 'cy_vehicles', 1.6, 1.6, 'mecha carga industrial', (k) => {
  for (const [x, y] of [[0.15, 0.2], [0.85, 0.2], [0.15, 0.8], [0.85, 0.8]] as P[]) k.rect(x - 0.1, y - 0.12, 0.2, 0.24, metal('#3a3d44'), 0.06, { shadow: true });
  k.rect(0.25, 0.25, 0.5, 0.5, metal('#e0b020'), 0.08, { shadow: true });
  k.rect(0.35, 0.3, 0.3, 0.18, liquid('#1e3448'), 0.05);
  for (const x of [0.3, 0.7]) k.stroke([[x, 0.25], [x, 0.02]], '#5a606a', 0.06);
  lightbar(0.7, '#ffb02f', '#ffb02f')(k);
});
add('garbage_drone', 'Dron Basurero', 'cy_vehicles', 1.2, 1.2, 'dron basura limpieza', (k) => {
  for (const [x, y] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]] as P[]) {
    k.disc(x, y, 0.14, plain('rgba(150,160,175,0.35)'), { edge: false });
    k.ring(x, y, 0.14, '#2a2d33', 0.02);
  }
  k.rect(0.28, 0.28, 0.44, 0.44, metal('#2a6a3a'), 0.06, { shadow: true });
  k.rect(0.34, 0.34, 0.32, 0.32, plain('#1a1a1a'), 0.04);
  k.dot(0.5, 0.5, 0.04, '#3fff8a');
});

// ======================= Street =======================
for (const [cid, cname, g] of N4) {
  add(`ad_pillar_${cid}`, `Columna Publicitaria ${cname}`, 'cy_street', 1, 1, 'columna anuncios publicidad', (k) => {
    k.glow(0.5, 0.5, 0.5, g, 0.5);
    k.disc(0.5, 0.5, 0.44, DARK, { shadow: true });
    k.ring(0.5, 0.5, 0.38, g, 0.04);
    k.disc(0.5, 0.5, 0.26, liquid(tint(g, -110)));
    neon(k, [[0.36, 0.5], [0.64, 0.5]], g, 0.04);
  }, [g, 2.5, 0.6]);
}
add('public_toilet', 'Aseo Público Automático', 'cy_street', 1.4, 1.4, 'aseo publico baño', (k) => {
  k.rect(0.05, 0.05, 0.9, 0.9, metal('#9aa2ac'), 0.2, { shadow: true });
  k.rect(0.3, 0.75, 0.4, 0.2, DARK, 0.06);
  k.dot(0.5, 0.3, 0.08, '#3fff8a');
});
for (const [cid, cname, g] of [glowOf('red'), glowOf('orange')]) {
  add(`street_shrine_${cid}`, `Altar Callejero ${cname}`, 'cy_street', 1, 0.7, 'altar velas callejero', (k) => {
    k.rect(0.05, 0.08, 0.9, 0.84, plain('#5a1e1e'), 0.04, { shadow: true });
    k.rect(0.3, 0.15, 0.4, 0.3, liquid('#2a1a10'), 0.04);
    neonLoop(k, [[0.3, 0.15], [0.7, 0.15], [0.7, 0.45], [0.3, 0.45]], g, 0.025);
    for (let i = 0; i < 5; i++) { const x = 0.15 + i * 0.17; k.disc(x, 0.72, 0.05, plain('#f2ecd8')); k.flame(x, 0.72, 0.04); }
  }, [g, 1.8, 0.6]);
}

// ======================= Signs =======================
for (const [cid, cname, g] of N4) {
  add(`kanji_panel_${cid}`, `Panel de Caracteres ${cname}`, 'cy_signs', 2, 0.6, 'cartel caracteres neon', (k) => {
    k.rect(0.02, 0.06, 0.96, 0.88, plain('rgba(12,10,18,0.85)'), 0.06, { shadow: true });
    for (let i = 0; i < 5; i++) {
      const x = 0.1 + i * 0.19;
      for (let s = 0; s < 3; s++) neon(k, [[x + k.between(-0.06, 0.06), k.between(0.2, 0.8)], [x + k.between(-0.06, 0.06), k.between(0.2, 0.8)]], g, 0.05);
    }
  }, [g, 2.5, 0.6], 'above_walls');
}

// ======================= Home =======================
for (const [cid, cname, g] of N3) {
  add(`futon_${cid}`, `Futón ${cname}`, 'cy_home', 1.2, 2, 'futon cama suelo', (k) => {
    k.rect(0.04, 0.02, 0.92, 0.96, cloth('#2a2d33'), 0.08, { shadow: true });
    k.rect(0.16, 0.05, 0.68, 0.14, cloth('#e8e6e0'), 0.1);
    k.rect(0.06, 0.3, 0.88, 0.66, cloth(tint(g, -90)), 0.06);
    neon(k, [[0.08, 0.32], [0.92, 0.32]], g, 0.02);
  });
}
for (const [cid, cname, g] of [glowOf('orange'), glowOf('blue')]) {
  add(`holo_fireplace_${cid}`, `Chimenea Holográfica ${cname}`, 'cy_home', 1.6, 0.6, 'chimenea holograma', (k) => {
    k.rect(0.02, 0.08, 0.96, 0.84, DARK, 0.04, { shadow: true });
    k.rect(0.08, 0.2, 0.84, 0.6, liquid('#0a0a10'), 0.03);
    k.glow(0.5, 0.5, 0.5, g, 0.7);
    for (let i = 0; i < 5; i++) k.flame(0.2 + i * 0.15, 0.5, 0.1, [tint(g, -60), g, tint(g, 60), '#ffffff']);
  }, [g, 3, 0.7]);
}
add('robot_vacuum_dock', 'Base de Robot Aspirador', 'cy_home', 0.6, 0.6, 'robot aspirador limpieza', (k) => {
  k.rect(0.1, 0.05, 0.8, 0.3, DARK, 0.06, { shadow: true });
  k.disc(0.5, 0.62, 0.32, metal('#e4e6ea'), { shadow: true });
  k.ring(0.5, 0.62, 0.22, '#9aa2ac', 0.02);
  k.dot(0.5, 0.62, 0.05, '#2fe8ff');
});
add('capsule_kitchen', 'Cocina Cápsula', 'cy_home', 2, 0.8, 'cocina compacta', (k) => {
  k.rect(0.01, 0.06, 0.98, 0.88, metal('#e4e6ea'), 0.04, { shadow: true });
  k.rect(0.06, 0.2, 0.3, 0.6, DARK, 0.03);
  for (const [x, y] of [[0.14, 0.38], [0.28, 0.38], [0.14, 0.62], [0.28, 0.62]] as P[]) k.ring(x, y, 0.05, '#ff3b4a', 0.015);
  k.rect(0.45, 0.25, 0.25, 0.5, CHROME, 0.06);
  screen(k, 0.76, 0.25, 0.18, 0.5, '#2fe8ff', 2);
});
for (const [cid, cname, g] of N3) {
  add(`mini_fridge_${cid}`, `Mininevera ${cname}`, 'cy_home', 0.6, 0.6, 'nevera mini bebidas', (k) => {
    k.rect(0.08, 0.08, 0.84, 0.84, metal('#1c1d22'), 0.08, { shadow: true });
    k.rect(0.16, 0.16, 0.68, 0.68, liquid(tint(g, -120)), 0.04);
    for (let i = 0; i < 6; i++) k.dot(0.27 + (i % 3) * 0.23, i < 3 ? 0.36 : 0.64, 0.05, k.pick(['#e8e6e0', g, '#ff3b4a']));
  }, [g, 1, 0.3]);
}

// ======================= Tech =======================
for (const [cid, cname, g] of N3) {
  add(`mainframe_${cid}`, `Superordenador ${cname}`, 'cy_tech', 2.4, 1, 'superordenador mainframe', (k) => {
    k.rect(0.01, 0.05, 0.98, 0.9, DARK, 0.03, { shadow: true });
    for (let i = 0; i < 6; i++) {
      const x = 0.03 + i * 0.16;
      k.rect(x, 0.1, 0.14, 0.8, metal('#2e3138'), 0.02);
      for (let j = 0; j < 8; j++) k.dot(x + 0.03 + (j % 2) * 0.08, 0.18 + Math.floor(j / 2) * 0.18, 0.02, k.rand() > 0.3 ? g : '#ff3b4a');
    }
  }, [g, 2.5, 0.5]);
}
add('neural_chair', 'Silla de Conexión Neural', 'cy_tech', 1, 1.4, 'silla neural conexion', (k) => {
  k.rect(0.12, 0.05, 0.76, 0.9, cloth('#2a2d33'), 0.25, { shadow: true });
  k.disc(0.5, 0.15, 0.18, CHROME, { shadow: true });
  for (let i = 0; i < 4; i++) k.stroke([[0.5, 0.15], [0.1 + i * 0.27, -0.02]], '#2fe8ff', 0.015, false, true);
  k.glow(0.5, 0.15, 0.25, '#2fe8ff', 0.5);
}, ['#2fe8ff', 1.5, 0.5]);
add('drone_workbench', 'Banco de Drones', 'cy_tech', 2, 1, 'taller drones reparacion', (k) => {
  k.rect(0.02, 0.06, 0.96, 0.88, STEEL, 0.03, { shadow: true });
  k.rect(0.3, 0.25, 0.4, 0.5, DARK, 0.04);
  for (const [x, y] of [[0.3, 0.25], [0.7, 0.25], [0.3, 0.75], [0.7, 0.75]] as P[]) k.ring(x, y, 0.08, '#9aa2ac', 0.015);
  for (let i = 0; i < 8; i++) k.dot(k.between(0.05, 0.25), k.between(0.15, 0.85), 0.02, k.pick(['#e0b020', '#c8d0da', '#ff3b4a']));
  screen(k, 0.78, 0.2, 0.16, 0.6, '#3fff8a', 3);
});
for (const [cid, cname, g] of N3) {
  add(`hacking_rig_${cid}`, `Equipo de Hackeo ${cname}`, 'cy_tech', 1.8, 1, 'hacker pantallas equipo', (k) => {
    k.rect(0.02, 0.06, 0.96, 0.88, DARK, 0.04, { shadow: true });
    for (let i = 0; i < 3; i++) screen(k, 0.06 + i * 0.31, 0.12, 0.27, 0.4, g, 3);
    k.rect(0.3, 0.62, 0.4, 0.2, plain('#2a2d33'), 0.02);
    for (let i = 0; i < 6; i++) k.stroke([[k.between(0.05, 0.95), 0.9], [k.between(0.05, 0.95), 0.55]], '#111', 0.01, false, true);
  }, [g, 2, 0.5]);
}

// ======================= Nightlife =======================
add('bartender_robot', 'Robot Camarero', 'cy_nightlife', 1, 1, 'robot camarero bar', (k) => {
  k.disc(0.5, 0.5, 0.3, metal('#c8ccd2'), { shadow: true });
  k.disc(0.5, 0.5, 0.15, liquid('#1e3448'));
  k.dot(0.5, 0.5, 0.05, '#ff3fb0');
  for (const a of [0.5, 2.6]) k.stroke([[0.5, 0.5], [0.5 + Math.cos(a) * 0.42, 0.5 + Math.sin(a) * 0.42]], '#9aa2ac', 0.06);
  k.disc(0.5 + Math.cos(0.5) * 0.42, 0.5 + Math.sin(0.5) * 0.42, 0.06, liquid('#e8a030'));
});
for (const [cid, cname, g] of N3) {
  add(`neon_pole_${cid}`, `Barra de Baile ${cname}`, 'cy_nightlife', 1.2, 1.2, 'barra baile escenario', (k) => {
    k.disc(0.5, 0.5, 0.46, DARK, { shadow: true });
    k.ring(0.5, 0.5, 0.4, g, 0.025);
    k.glow(0.5, 0.5, 0.3, g, 0.6);
    k.disc(0.5, 0.5, 0.06, CHROME);
  }, [g, 2, 0.6]);
}
for (const [cid, cname, g] of N3) {
  add(`holo_dancer_${cid}`, `Bailarina Holográfica ${cname}`, 'cy_nightlife', 1, 1, 'holograma bailarina', (k) => {
    k.disc(0.5, 0.5, 0.25, DARK, { shadow: true });
    k.glow(0.5, 0.5, 0.45, g, 0.6);
    k.disc(0.5, 0.36, 0.08, plain(g + 'aa'), { edge: false });
    k.stroke([[0.5, 0.42], [0.5, 0.62], [0.4, 0.78]], g + 'aa', 0.05, false);
    k.stroke([[0.5, 0.62], [0.62, 0.76]], g + 'aa', 0.05, false);
    k.stroke([[0.38, 0.4], [0.5, 0.48], [0.66, 0.34]], g + 'aa', 0.04, false);
  }, [g, 2, 0.6]);
}

// ======================= Industrial =======================
add('conveyor_belt', 'Cinta Transportadora', 'cy_industrial', 4, 1, 'cinta transportadora fabrica', (k) => {
  k.rect(0.005, 0.1, 0.99, 0.8, STEEL, 0.1, { shadow: true });
  k.rect(0.02, 0.2, 0.96, 0.6, plain('#1a1b1f'), 0.06);
  for (let x = 0.03; x < 0.98; x += 0.03) k.stroke([[x, 0.22], [x, 0.78]], '#2a2d33', 0.01, false);
  for (const x of [0.2, 0.45, 0.75]) k.rect(x, 0.28, 0.1, 0.44, plain('#b08a5a'), 0.03, { shadow: true });
});
add('robot_welder', 'Robot Soldador', 'cy_industrial', 1.4, 1.4, 'robot soldador fabrica', (k) => {
  k.disc(0.5, 0.5, 0.22, metal('#e0661c'), { shadow: true });
  k.stroke([[0.5, 0.5], [0.75, 0.3], [0.85, 0.55]], '#e0661c', 0.08);
  k.glow(0.86, 0.58, 0.18, '#bfe8ff', 0.9);
  k.dot(0.86, 0.58, 0.04, '#ffffff');
}, ['#bfe8ff', 1.5, 0.7]);
for (const [cid, cname, hex] of [['yellow', 'Amarillos', '#e0b020'], ['blue', 'Azules', '#2350a8'], ['red', 'Rojos', '#b82230']] as const) {
  add(`chem_barrels_${cid}`, `Bidones Químicos ${cname}`, 'cy_industrial', 1.2, 1.2, 'bidones quimicos', (k) => {
    for (const [x, y] of [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]] as P[]) {
      k.disc(x, y, 0.21, metal(hex), { shadow: true });
      k.ring(x, y, 0.15, tint(hex, -50), 0.02);
      k.dot(x + 0.06, y - 0.06, 0.03, '#2a2d33');
    }
  });
}
add('cooling_tower', 'Torre de Refrigeración', 'cy_industrial', 2.4, 2.4, 'refrigeracion torre vapor', (k) => {
  k.disc(0.5, 0.5, 0.47, stone('#8a8e94'), { shadow: true });
  k.disc(0.5, 0.5, 0.36, plain('#2a2d33'));
  for (let i = 0; i < 7; i++) k.disc(k.between(0.3, 0.7), k.between(0.3, 0.7), k.between(0.12, 0.2), plain('rgba(225,230,238,0.3)'), { edge: false });
}, undefined, 'above_walls');

// ======================= Security =======================
for (const [cid, cname, g] of [glowOf('red'), glowOf('cyan')]) {
  add(`drone_turret_${cid}`, `Torreta Dron ${cname}`, 'cy_security', 1, 1, 'torreta dron defensa', (k) => {
    k.disc(0.5, 0.5, 0.4, DARK, { shadow: true });
    k.disc(0.5, 0.5, 0.22, metal('#4a4d54'));
    for (const x of [0.42, 0.58]) k.stroke([[x, 0.5], [x, 0.08]], '#3a3d44', 0.06);
    k.glow(0.5, 0.5, 0.2, g, 0.7);
    k.dot(0.5, 0.5, 0.06, g);
  }, [g, 1.5, 0.5]);
}
for (const [cid, cname, g] of [glowOf('cyan'), glowOf('purple'), glowOf('red')]) {
  add(`forcefield_${cid}`, `Campo de Fuerza ${cname}`, 'cy_security', 3, 0.4, 'campo fuerza barrera energia', (k) => {
    for (const x of [0.04, 0.96]) k.rect(x - 0.035, 0.1, 0.07, 0.8, DARK, 0.04, { shadow: true });
    k.rect(0.07, 0.3, 0.86, 0.4, plain(g + '55'), 0.1, { edge: false });
    k.glow(0.5, 0.5, 0.45, g, 0.35);
    for (let i = 0; i < 5; i++) neon(k, [[0.07, k.between(0.32, 0.68)], [0.93, k.between(0.32, 0.68)]], g, 0.01);
  }, [g, 2, 0.5]);
}
add('blast_door_frame', 'Compuerta Blindada', 'cy_security', 2.4, 0.6, 'compuerta blindada puerta', (k) => {
  k.rect(0.01, 0.06, 0.98, 0.88, metal('#4a4d54'), 0.04, { shadow: true });
  for (let x = 0.05; x < 0.96; x += 0.1) k.poly([[x, 0.12], [x + 0.05, 0.12], [x + 0.1, 0.88], [x + 0.05, 0.88]], plain('#e0b020'), { edge: false });
  k.rect(0.47, 0.06, 0.06, 0.88, DARK, 0);
}, undefined, 'above_walls');

// ======================= Nature =======================
for (const [cid, cname, g] of N3) {
  add(`bonsai_neon_${cid}`, `Bonsái Neón ${cname}`, 'cy_nature', 0.7, 0.7, 'bonsai neon planta', (k) => {
    k.rect(0.12, 0.25, 0.76, 0.5, DARK, 0.06, { shadow: true });
    k.glow(0.5, 0.45, 0.35, g, 0.5);
    k.foliage(0.45, 0.4, 0.24, [tint(g, -40), g, tint(g, 40)], 16, 0.08);
  }, [g, 1.2, 0.4]);
}
add('vertical_farm', 'Granja Vertical', 'cy_nature', 2, 1, 'granja vertical cultivo', (k) => {
  k.rect(0.01, 0.05, 0.98, 0.9, CHROME, 0.03, { shadow: true });
  k.glow(0.5, 0.5, 0.6, '#ff3fb0', 0.35);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) k.foliage(0.07 + c * 0.123, 0.2 + r * 0.3, 0.06, ['#3a8a3a', '#5aa04a'], 5, 0.05);
}, ['#ff3fb0', 2, 0.4]);
for (const [cid, cname, g] of [glowOf('green'), glowOf('cyan')]) {
  add(`algae_tank_${cid}`, `Tanque de Algas ${cname}`, 'cy_nature', 1, 1, 'algas tanque biocombustible', (k) => {
    k.rect(0.08, 0.08, 0.84, 0.84, STEEL, 0.1, { shadow: true });
    k.rect(0.15, 0.15, 0.7, 0.7, liquid(tint(g, -100)), 0.08);
    k.glow(0.5, 0.5, 0.4, g, 0.5);
    for (let i = 0; i < 10; i++) k.dot(k.between(0.2, 0.8), k.between(0.2, 0.8), 0.025, tint(g, 60));
  }, [g, 1.5, 0.4]);
}

// ======================= Lighting =======================
for (const [cid, cname, g] of N4) {
  add(`pendant_lamp_${cid}`, `Lámpara Colgante ${cname}`, 'cy_lighting', 0.8, 0.8, 'lampara colgante techo', (k) => {
    k.glow(0.5, 0.5, 0.55, g, 0.6);
    k.poly([[0.5, 0.15], [0.82, 0.5], [0.5, 0.85], [0.18, 0.5]], DARK, { shadow: true });
    neonLoop(k, [[0.5, 0.22], [0.75, 0.5], [0.5, 0.78], [0.25, 0.5]], g, 0.04);
  }, [g, 3.5, 0.8], 'above_walls');
}

// ======================= Food =======================
for (const [cid, cname, g] of N3) {
  add(`bubble_tea_${cid}`, `Puesto de Té de Burbujas ${cname}`, 'cy_food', 1.4, 0.9, 'te burbujas bebida puesto', (k) => {
    k.rect(0.03, 0.08, 0.94, 0.84, metal('#e4e6ea'), 0.08, { shadow: true });
    for (let i = 0; i < 4; i++) {
      const x = 0.18 + i * 0.21;
      k.disc(x, 0.55, 0.1, liquid('#d8b890'));
      for (let j = 0; j < 4; j++) k.dot(x + k.between(-0.05, 0.05), 0.55 + k.between(-0.05, 0.05), 0.015, '#2a1a10');
    }
    neon(k, [[0.06, 0.18], [0.94, 0.18]], g, 0.04);
  }, [g, 1.8, 0.5]);
}
add('vending_noodles', 'Máquina de Fideos', 'cy_food', 1, 0.7, 'fideos maquina comida', (k) => {
  k.rect(0.04, 0.06, 0.92, 0.88, metal('#b82230'), 0.06, { shadow: true });
  screen(k, 0.1, 0.12, 0.5, 0.4, '#ffe12f', 2);
  k.disc(0.78, 0.35, 0.12, plain('#f2f0ea'));
  k.rect(0.2, 0.62, 0.6, 0.2, DARK, 0.03);
}, ['#ffe12f', 1.2, 0.4]);
add('synth_coffee_cart', 'Carrito de Café Sintético', 'cy_food', 1.2, 0.8, 'cafe carrito', (k) => {
  for (const x of [0.06, 0.94]) k.disc(x, 0.85, 0.08, BLACK);
  k.rect(0.08, 0.1, 0.84, 0.7, metal('#5a3a22'), 0.08, { shadow: true });
  k.rect(0.6, 0.18, 0.26, 0.5, CHROME, 0.05);
  for (let i = 0; i < 3; i++) { k.disc(0.2 + i * 0.13, 0.45, 0.06, plain('#f2f0ea')); k.dot(0.2 + i * 0.13, 0.45, 0.035, '#3a2010'); }
});

// ======================= Medical =======================
add('med_drone', 'Dron Médico', 'cy_medical', 1, 1, 'dron medico emergencia', (k) => {
  for (const [x, y] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]] as P[]) {
    k.disc(x, y, 0.14, plain('rgba(150,160,175,0.35)'), { edge: false });
    k.ring(x, y, 0.14, '#2a2d33', 0.02);
  }
  k.disc(0.5, 0.5, 0.22, metal('#f2f2f0'), { shadow: true });
  k.rect(0.46, 0.38, 0.08, 0.24, plain('#d02030'), 0.01, { edge: false });
  k.rect(0.38, 0.46, 0.24, 0.08, plain('#d02030'), 0.01, { edge: false });
});
add('gene_pod', 'Cápsula Genética', 'cy_medical', 1.2, 2, 'capsula genetica regeneracion', (k) => {
  k.rect(0.06, 0.02, 0.88, 0.96, metal('#e4e6ea'), 0.45, { shadow: true });
  k.rect(0.16, 0.1, 0.68, 0.8, liquid('#1a5a40'), 0.4);
  k.glow(0.5, 0.5, 0.5, '#3fff8a', 0.5);
  k.oval(0.5, 0.55, 0.12, 0.3, plain('#0e3a2a'));
  k.disc(0.5, 0.25, 0.08, plain('#0e3a2a'));
}, ['#3fff8a', 2, 0.5]);

// ======================= Transit =======================
add('monorail_pylon', 'Pilar de Monorraíl', 'cy_transit', 1.4, 1.4, 'monorrail pilar', (k) => {
  k.disc(0.5, 0.5, 0.3, stone('#8a8e94'), { shadow: true });
  k.rect(0.02, 0.4, 0.96, 0.2, metal('#5a606a'), 0.03, { shadow: true });
  neon(k, [[0.03, 0.5], [0.97, 0.5]], '#2fe8ff', 0.02);
}, ['#2fe8ff', 1.5, 0.3], 'above_walls');
add('maglev_track', 'Vía Maglev', 'cy_transit', 4, 1, 'via maglev tren', (k) => {
  k.rect(0.005, 0.25, 0.99, 0.5, metal('#3a3d44'), 0.05);
  for (const y of [0.35, 0.65]) neon(k, [[0.01, y], [0.99, y]], '#b14bff', 0.03);
  for (let x = 0.03; x < 0.98; x += 0.06) k.rect(x, 0.42, 0.02, 0.16, CHROME, 0.01);
}, ['#b14bff', 2, 0.3], 'below_floor');
for (const [cid, cname, g] of [glowOf('cyan'), glowOf('pink')]) {
  add(`bus_shelter_holo_${cid}`, `Marquesina Holográfica ${cname}`, 'cy_transit', 3, 1.2, 'marquesina parada autobus', (k) => {
    k.rect(0.02, 0.05, 0.96, 0.9, plain(g + '33'), 0.04, { shadow: true });
    neonLoop(k, [[0.02, 0.05], [0.98, 0.05], [0.98, 0.95], [0.02, 0.95]], g, 0.02);
    screen(k, 0.7, 0.25, 0.24, 0.5, g, 4);
    k.rect(0.08, 0.6, 0.55, 0.2, CHROME, 0.04);
  }, [g, 2.5, 0.5]);
}

// ======================= Office =======================
for (const [cid, cname, hex] of [['white', 'Blanco', '#e4e6ea'], ['black', 'Negro', '#25272d']] as const) {
  add(`standing_desk_${cid}`, `Escritorio de Pie ${cname}`, 'cy_office', 1.6, 0.8, 'escritorio pie oficina', (k) => {
    k.rect(0.03, 0.08, 0.94, 0.84, metal(hex), 0.06, { shadow: true });
    for (const x of [0.22, 0.5]) k.rect(x, 0.15, 0.24, 0.12, DARK, 0.02);
    k.glow(0.48, 0.21, 0.25, '#2fe8ff', 0.3);
    k.rect(0.35, 0.5, 0.3, 0.12, plain('#2a2d33'), 0.02);
  });
}
add('ergonomic_pod', 'Cápsula de Trabajo', 'cy_office', 1.4, 1.4, 'capsula trabajo oficina', (k) => {
  k.disc(0.5, 0.5, 0.46, metal('#e4e6ea'), { shadow: true });
  k.disc(0.5, 0.5, 0.36, cloth('#2a2d33'));
  k.ring(0.5, 0.5, 0.42, '#2fe8ff', 0.015, Math.PI * 0.2, Math.PI * 1.8);
  screen(k, 0.32, 0.12, 0.36, 0.16, '#2fe8ff', 1);
});
add('holo_whiteboard', 'Pizarra Holográfica', 'cy_office', 2, 0.3, 'pizarra holograma', (k) => {
  k.rect(0.02, 0.08, 0.96, 0.84, plain('#2fe8ff33'), 0.03, { shadow: true });
  neon(k, [[0.08, 0.7], [0.3, 0.3], [0.5, 0.55], [0.8, 0.2]], '#2fe8ff', 0.06);
  neon(k, [[0.08, 0.85], [0.92, 0.85]], '#ff3fb0', 0.04);
}, ['#2fe8ff', 1.5, 0.4], 'above_walls');


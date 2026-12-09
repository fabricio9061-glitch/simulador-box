// Moscas: cada una es un individuo con su vida (nace de un huevo, come, pone huevos, se muere de vieja, de frío, de
// hambre o porque alguien se la come). Nada de enjambres de números.
// · Dónde viven: sobre un cadáver (comen la carne y ponen ahí los huevos), alrededor del ganado (le chupan sudor y
//   sangre) y en la orilla de las lagunas, donde sus larvas crecen en el agua comiendo algas (son las nubecitas de
//   mosquitos que cazan las ranas, las golondrinas y los murciélagos).
// · Comen solo lo que hay: carne de un cadáver (se gasta), néctar de una flor (se gasta) o la sangre de un animal.
// · En invierno los adultos se mueren de frío; los huevos puestos en otoño pasan el frío como pupas y salen en primavera.
import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS } from './seasons.js';
import { fed } from './vitals.js';
import { die } from './critter-mind.js';
import { ringOf } from './critters.js';
import { eatAlgae } from './algae.js';

const DAY = TICKS_PER_DAY, YEAR = SEASON_DAYS * 4 * DAY;
const GRAZERS = new Set(['cow', 'sheep', 'goat', 'deer', 'boar', 'pig']);
const sexOf = rng => (rng() < 0.5 ? 'M' : 'F');
const nextSpring = (tick, rng) => (Math.floor(tick / YEAR) + 1) * YEAR + Math.floor((0.5 + rng() * 2) * DAY);

export function newFly(x, y, tick, rng, home = null, extra = {}) {
  return { k: 'fly', x, y, z: 0.5, s: 'buzz', t: 0, home, sex: sexOf(rng), born: tick, dies: tick + (4 + rng() * 4) * DAY, ph: rng() * 6, ox: 0, oy: 0, oz: 0.5, ...extra };
}

// Cuántas caben (lo que da de comer el lugar): cada cadáver, cada laguna según su orilla, un poco por cada animal de pastoreo.
function room(w, grid) {
  let n = 0;
  for (const e of w.query('Carcass')) n += w.get(e, 'Carcass').meat > 5 ? 14 : 6;
  for (const e of w.query('Species')) if (GRAZERS.has(w.get(e, 'Species').id)) n += 1.5;
  for (const L of grid.lakes ?? []) if (!L.sea && L.level > 8) n += Math.min(80, ringOf(grid, L).tiles.length / 1.5);
  return Math.min(500, n);
}

// Dónde está ahora su lugar (o null si ya no existe).
function homePos(w, grid, h) {
  if (!h) return null;
  if (h.t === 'carcass' || h.t === 'herd') {
    if (!w.has(h.e, 'Position') || (h.t === 'carcass' && !(w.get(h.e, 'Carcass')?.meat > 0.3)) || (h.t === 'herd' && w.has(h.e, 'Carcass'))) return null;
    const p = w.get(h.e, 'Position'); return [p.x, p.y - (h.t === 'herd' ? 0.6 : 0)];
  }
  if (h.t === 'shore') { const L = grid.lakes?.[h.L]; if (!L || L.level <= 4) return null; return [h.x, h.y]; }
  return null;
}
// Busca un lugar nuevo: el cadáver más cercano, si no ganado, si no la orilla de una laguna.
function findHome(w, grid, b, rng, far = 30) {
  let best = null, bd = far;
  for (const e of w.query('Carcass', 'Position')) { if (w.get(e, 'Carcass').meat <= 1) continue; const p = w.get(e, 'Position'), d = Math.hypot(p.x - b.x, p.y - b.y); if (d < bd) { bd = d; best = { t: 'carcass', e }; } }
  if (best) return best;
  bd = far === 30 ? 18 : far;
  for (const e of w.query('Species', 'Position')) {
    if (!GRAZERS.has(w.get(e, 'Species').id) || w.has(e, 'Carcass')) continue;
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - b.x, p.y - b.y) * (0.8 + rng() * 0.4); if (d < bd) { bd = d; best = { t: 'herd', e }; }
  }
  let sd = far, shore = null;
  for (const L of grid.lakes ?? []) {
    if (L.sea || L.level <= 8) continue;
    const ring = ringOf(grid, L).tiles; if (!ring.length) continue;
    for (let k = 0; k < 6; k++) { const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - b.x, y - b.y); if (d < sd) { sd = d; shore = { t: 'shore', L: L.id, x, y }; } }
  }
  if (shore && (!best || sd < bd * 1.3 || rng() < 0.5)) return shore;
  return best;
}
const near = (w, grid, b, h) => {
  if (h?.t !== 'shore') return null;
  for (const e of w.query('Species', 'Position')) { const p = w.get(e, 'Position'); if (Math.abs(p.x - b.x) < 3 && Math.abs(p.y - b.y) < 3) return e; }
  return null;
};
// Un bocado de lo que hay donde está. Devuelve si comió.
function eat(w, grid, b, rng) {
  const h = b.home;
  if (h?.t === 'carcass') { const c = w.get(h.e, 'Carcass'); if (c?.meat > 0.3) { c.meat -= 0.01; fed(b, 0.2); return true; } return false; }
  if (h?.t === 'herd' && w.has(h.e, 'Health')) { fed(b, 0.15); return true; }   // sudor y una gotita de sangre del animal
  // en la orilla: néctar de una flor cerca, o la sangre de un animal que vino a tomar agua
  const fx = Math.floor(b.x), fy = Math.floor(b.y);
  for (let k = 0; k < 6; k++) {
    const x = fx + Math.floor((rng() - 0.5) * 7), y = fy + Math.floor((rng() - 0.5) * 7), i = y * grid.w + x;
    if (grid.inside(x, y) && grid.flower?.[i] && grid.nectar[i] >= 1) { grid.nectar[i] -= 1; fed(b, 0.2); b.sipped = i; return true; }
  }
  if (near(w, grid, b, h) != null) { fed(b, 0.15); return true; }
  const g = fy * grid.w + fx;                                            // o el jugo de los pastos y juncos de la orilla (se gasta un poquito)
  if (grid.inside(fx, fy) && (grid.grass?.[g] ?? 0) > 0.2) { grid.grass[g] -= 0.002; fed(b, 0.1); return true; }
  for (const c of grid.critters ?? []) if (!c.gone && (c.k === 'duck' || c.k === 'caiman' || c.k === 'frog' || c.k === 'monkey') && Math.abs(c.x - b.x) < 2.5 && Math.abs(c.y - b.y) < 2.5) { fed(b, 0.12); return true; }
  return false;
}
const move = (b, tx, ty, tz, v) => {
  const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { b.x = tx; b.y = ty; b.z = tz; return true; }
  b.x += dx / d * v; b.y += dy / d * v; b.z += dz / d * v; return false;
};

// Cada tick, cada mosca.
export function flyStep(w, grid, rng, b, tick, env) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (env.season === 3 && rng() < 0.003) { die(b, 'frío'); return; }
  const shore = b.home?.t === 'shore';
  const awake = !env.wet && (shore ? true : env.hour >= 6.5 && env.hour < 21);   // las de la orilla andan también de noche (como los mosquitos)
  let pos = homePos(w, grid, b.home);
  if (!pos && (tick + Math.floor(b.ph * 100)) % 30 === 0) { b.home = findHome(w, grid, b, rng); pos = homePos(w, grid, b.home); }
  if (!awake) {                                                          // posada quieta (de noche o con lluvia)
    if (b.s !== 'rest') { b.s = 'rest'; b.t = 0; }
    if (pos) move(b, pos[0] + b.ox, pos[1] + b.oy + 0.4, 0.02, 0.05); else b.z = Math.max(0.02, b.z - 0.02);
    return;
  }
  if (b.s === 'rest') b.s = 'buzz';
  if (!pos) {                                                            // sin lugar: vaga buscando
    if (--b.t <= 0) { b.ox = (rng() - 0.5) * 6; b.oy = (rng() - 0.5) * 6; b.t = 30 + Math.floor(rng() * 40); b.tx = b.x + b.ox; b.ty = b.y + b.oy; }
    move(b, b.tx ?? b.x, b.ty ?? b.y, 0.8, 0.08);
    return;
  }
  if (--b.t <= 0) {                                                      // cambia de rumbo cada tanto; sobre la carne se posa a ratos
    const land = b.home.t === 'carcass' && rng() < 0.35;
    const r = shore ? 1.8 : b.home.t === 'carcass' ? 1.1 : 1.4;
    b.ox = (rng() - 0.5) * r; b.oy = (rng() - 0.5) * r * 0.6 - (b.home.t === 'herd' ? 0.2 : 0); b.oz = land ? 0.05 : shore ? 0.25 + rng() * 0.6 : 0.2 + rng() * 0.8;
    b.t = land ? 30 + Math.floor(rng() * 50) : 3 + Math.floor(rng() * 12);
    if (shore && rng() < 0.01) { b.home.x += (rng() - 0.5) * 3; b.home.y += (rng() - 0.5) * 2; }   // la nubecita se corre por la orilla
  }
  move(b, pos[0] + b.ox, pos[1] + b.oy, b.oz, shore ? 0.09 : 0.16);
  if ((tick + Math.floor(b.ph * 100)) % 20 === 0 && (b.vf ?? 1) < 0.85) eat(w, grid, b, rng);
}

// Cada 50 ticks: las hembras bien comidas ponen huevos donde comen (en la carne o en el agua de la orilla) y nacen las
// moscas de los huevos que ya están listos. Si el lugar está lleno de moscas, sobreviven pocas larvas.
export function flyLife(w, grid, rng, tick, env) {
  const bl = grid.bugLife, bugs = grid.bugs;
  if (!bl) return;
  const eggs = bl.flyEggs ??= [];
  if (!bl.flyInit) {                                                     // primera vez (o partida vieja): las moscas que ya había, ahora una por una
    bl.flyInit = true;
    const n = Math.round(Math.min(150, Math.max(40, room(w, grid) * 0.5)));
    for (let k = 0; k < n; k++) {
      const p = { x: rng() * grid.w, y: rng() * grid.h }, h = findHome(w, grid, p, rng, 1e9), at = homePos(w, grid, h);
      if (!at) continue;
      bugs.push(newFly(at[0] + (rng() - 0.5) * 2, at[1] + (rng() - 0.5) * 2, tick, rng, h, { dies: tick + (1 + rng() * 6) * DAY }));
    }
    bl.flies = 0;
  }
  const flies = bugs.filter(b => b.k === 'fly' && !b.gone), cap = room(w, grid);
  if (env.season !== 3) for (const b of flies) {
    if (b.sex !== 'F' || (b.vf ?? 0) < 0.45 || tick - b.born < DAY * 0.5 || tick < (b.layAt ?? 0) || !b.home || b.home.t === 'herd') continue;   // (las del ganado van a poner a un cadáver o al agua)
    if (rng() > 0.12) continue;
    let dad = null; for (const o of flies) if (o.sex === 'M' && o.home && o.home.t === b.home.t && (b.home.t === 'shore' ? o.home.L === b.home.L : Math.hypot(o.x - b.x, o.y - b.y) < 10)) { dad = o; break; }
    if (!dad) continue;
    const snap = o => (o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null), late = env.season === 2 && Math.floor(tick / DAY) % SEASON_DAYS >= 3;
    eggs.push({ x: b.x, y: b.y, n: 10 + Math.floor(rng() * 12), home: b.home.t === 'shore' ? { ...b.home } : { t: b.home.t, e: b.home.e }, at: late ? nextSpring(tick, rng) : tick + Math.floor((0.7 + rng() * 0.6) * DAY), par: [snap(b), snap(dad) ?? snap(b)].filter(Boolean) });
    b.layAt = tick + Math.floor(0.8 * DAY); b.vf -= 0.15;
  }
  if (env.season <= 2 && !flies.length && !eggs.length && tick - (bl.flyCame ?? -1e9) > 2 * DAY) {   // no queda ninguna: llegan algunas de los campos de alrededor
    bl.flyCame = tick;
    for (let k = 0; k < 10; k++) { const p = { x: rng() * grid.w, y: rng() * grid.h }, h = findHome(w, grid, p, rng, 1e9), at = homePos(w, grid, h); if (at) bugs.push(newFly(at[0], at[1], tick, rng, h, { sex: k % 2 ? 'M' : 'F' })); }
  }
  if (env.season === 3 || !eggs.length) return;
  let have = flies.length;
  for (const e of eggs) {
    if (e.done || e.at > tick) continue;
    e.done = true;
    let food = 1;                                                        // las larvas comen: la carne del cadáver o las algas del agua
    if (e.home.t === 'carcass') { const c = w.has(e.home.e, 'Carcass') ? w.get(e.home.e, 'Carcass') : null; if (c) c.meat = Math.max(0, c.meat - e.n * 0.05); else food = 0.5; }   // se comieron la carne (o ya se pudrió y se enterraron como pupas)
    else if (e.home.t === 'shore') { const L = grid.lakes?.[e.home.L]; food = L && eatAlgae(grid, L, e.n * 0.02) ? 1 : 0.2; }
    const crowd = have / Math.max(1, cap), n = Math.round(e.n * food * (crowd >= 1 ? 0.05 : 1 - crowd * 0.8));
    for (let q = 0; q < n; q++) {
      const f = newFly(e.x + (rng() - 0.5) * 1.5, e.y + (rng() - 0.5), tick, rng, e.home.t !== 'shore' && !w.has(e.home.e, 'Position') ? null : { ...e.home });
      if (e.par?.length) f.par = e.par;
      bugs.push(f); have++;
    }
  }
  bl.flyEggs = eggs.filter(e => !e.done);
}

// Soltadas por el jugador: unas cuantas moscas de verdad donde hizo clic (después buscan su lugar solas).
export function releaseFlies(grid, x, y, tick, rng = Math.random) {
  for (let k = 0; k < 12; k++) grid.bugs.push(newFly(x + 0.5 + (rng() - 0.5) * 2, y + 0.5 + (rng() - 0.5) * 2, tick, rng, null));
  return 'Soltaste moscas: buscan un cadáver, ganado o la orilla de una laguna para comer y poner huevos';
}
// Para guardar: su lugar sin referencias al mundo (las de cadáver o ganado lo vuelven a buscar al cargar).
export const packFlyHome = h => (h?.t === 'shore' ? { t: 'shore', L: h.L, x: Math.round(h.x * 10) / 10, y: Math.round(h.y * 10) / 10 } : undefined);

// Moscas: cada una es un individuo con su vida (nace de un huevo, come, pone huevos, se muere de vieja, de
// hambre o porque alguien se la come). Nada de enjambres de números.
// · Dónde viven: donde hay algo pudriéndose (rot.js): un cadáver, la bosta de los que pastan o la fruta caída. Lo huelen de lejos. También van atrás
//   del ganado, a chuparle el sudor. Solo pueden tragar líquido: escupen sobre la comida, la ablandan y la chupan.
// · Andan de día; de noche y con lluvia se posan quietas en una planta.
// · La hembra se aparea una sola vez y guarda el esperma para todas sus posturas. Pone los huevos en lo podrido y húmedo, que es lo que van a comer sus
//   larvas (maggots.js). Antes prueba: si ya está lleno de larvas, busca otra cosa que huela a podrido. Nunca en el agua: ahí crían los mosquitos (mosquitoes.js).
import { being } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die } from './critter-mind.js';
import { newMaggot, rehome } from './maggots.js';
import { organicAt, eachOrganic, keyOf, dungLife } from './rot.js';
import { coldTile } from './bug-cold.js';
import { visits, shuns } from './swat.js';
import { settle, takesCover, rainHit, shelter, overWater } from './fly-water.js';
import { hatchable } from './egg-fate.js';

const DAY = TICKS_PER_DAY, NOSE = 30;                                   // de cuán lejos huele lo podrido
const GRAZERS = new Set(['gorilla', 'cow', 'elephant', 'sheep', 'goat', 'deer', 'moose', 'unicorn', 'boar', 'pig', 'cerdoli']);
const sexOf = rng => (rng() < 0.5 ? 'M' : 'F');

export function newFly(x, y, tick, rng, home = null, extra = {}) {
  return being({ k: 'fly', x, y, z: 0.5, s: 'buzz', t: 0, home, sex: sexOf(rng), born: tick, dies: tick + (2 + rng() * 1.4) * DAY, ph: rng() * 6, ox: 0, oy: 0, oz: 0.5, ...extra });
}

const homeKey = h => (h?.t === 'herd' ? 'h' + h.e : keyOf(h));
// Dónde está ahora su lugar (o null si ya no existe). En la nieve no se queda: ni en un cadáver ni atrás del ganado.
function homePos(w, grid, h) {
  let p = null;
  if (h?.t === 'herd') { if (w.has(h.e, 'Position') && !w.has(h.e, 'Carcass') && !(w.has(h.e, 'Person') && w.get(h.e, 'Brain')?.inside)) { const q = w.get(h.e, 'Position'); p = [q.x, q.y - 0.6]; } }
  else if (h) { const o = organicAt(w, grid, h); if (o) p = [o.x, o.y]; }
  return p && !coldTile(grid, p[0], p[1]) ? p : null;
}
// Lo podrido que más le llama: lo cercano y lo que más huele. full(lugar): el que ya probó y está lleno.
function sniff(w, grid, b, rng, far = NOSE, full = null) {
  let best = null, bd = 1e9;
  eachOrganic(w, grid, b.x, b.y, far, (h, d, x, y) => { const s = (d + 2) * (h.t === 'carcass' ? 0.7 : h.t === 'dung' ? 0.85 : 1.2) * (0.7 + rng() * 0.6); if (s < bd && !coldTile(grid, x, y) && !full?.(h)) { bd = s; best = h; } });
  return best;
}
// Busca un lugar nuevo: algo podrido y, si no huele nada, el ganado (que tarde o temprano deja algo).
function findHome(w, grid, b, rng, far = NOSE, tick = 0) {
  const rot = sniff(w, grid, b, rng, far); if (rot) return rot;
  let best = null, bd = far;
  for (const e of w.query('Species', 'Position')) {
    if (!(GRAZERS.has(w.get(e, 'Species').id) || w.has(e, 'Person') && !w.get(e, 'Brain')?.inside && !shuns(b, e, tick)) || w.has(e, 'Carcass')) continue;   // y la gente, que también transpira (menos la que ya la corrió: swat.js)
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - b.x, p.y - b.y) * (0.8 + rng() * 0.4); if (d < bd && !coldTile(grid, p.x, p.y)) { bd = d; best = { t: 'herd', e }; }
  }
  return best;
}
// Un bocado de lo que hay donde está. Devuelve si comió.
function eat(w, grid, b) {
  const h = b.home;
  if (h?.t === 'herd') { if (!w.has(h.e, 'Health')) return false; const q = w.get(h.e, 'Position'); if (Math.abs(b.x - q.x) > 0.7 || Math.abs(b.y - q.y + 0.3) > 0.7) return false; fed(b, 0.15); return true; }   // el sudor y las lágrimas del animal
  const o = h && organicAt(w, grid, h);
  if (o && Math.abs(b.x - o.x) < 0.7 && Math.abs(b.y - o.y) < 0.6) { o.take(0.01); fed(b, 0.2); return true; }
  const i = Math.floor(b.y) * grid.w + Math.floor(b.x);                   // de paso, el néctar de una flor
  if (grid.inside(Math.floor(b.x), Math.floor(b.y)) && grid.flower?.[i] && grid.nectar[i] >= 1) { grid.nectar[i] -= 1; fed(b, 0.2); return true; }
  return false;
}
export const move = (b, tx, ty, tz, v) => {
  const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { b.x = tx; b.y = ty; b.z = tz; return true; }
  b.x += dx / d * v; b.y += dy / d * v; b.z += dz / d * v; return false;
};

// Cada tick, cada mosca.
export function flyStep(w, grid, rng, b, tick, env) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (!env.wet) b.rainAt = null;
  if (env.rain) rainHit(b, rng);
  if (b.dryAt > tick) { b.s = 'rest'; b.z = 0.02; return; }               // salió del agua: se seca y se limpia las alas antes de volar
  const awake = !(env.wet && takesCover(b, tick)) && env.hour >= 6 && env.hour < 20.5;
  if (!awake && b.s === 'rest' && b.perch) { settle(grid, b, tick, rng, null, move); return; }
  if ((tick + Math.floor(b.ph * 100)) % 30 === 0 || b._at === undefined || (b._at && !b.home)) { let p = homePos(w, grid, b.home); if (!p) { b.home = findHome(w, grid, b, rng, NOSE, tick); p = homePos(w, grid, b.home); } b._at = p; }   // se fija cada tanto: su comida se termina, y el ganado camina. Si el frío o un susto la sacó de su lugar (bug-cold.js, bug-exit.js), busca otro enseguida
  const pos = b._at;
  if (!awake) {                                                          // posada quieta (de noche o con lluvia)
    settle(grid, b, tick, rng, overWater(grid, b) ? null : pos, move);   // si la agarra sobre el agua, al reparo más cercano; si no, cerca de su lugar (fly-water.js)
    return;
  }
  // Con la panza llena pasa casi todo el rato posada, limpiándose las patas. Si no hay otras zumbando con ella, los que cazan de lejos no la notan (lone).
  if ((b.vf ?? 1) > 0.7 && !(b.sp && tick >= (b.layAt ?? 0)) && !overWater(grid, b) && (tick + Math.floor(b.ph * 1000)) % 240 < (b.lone ? 200 : 110)) { settle(grid, b, tick, rng, pos, move); return; }
  if (b.s === 'rest') b.s = 'buzz';
  b.perch = null;
  if ((b.ve ?? 1) < 0.12 && overWater(grid, b)) {                         // siente que no le da el cuerpo para seguir sobre el agua: se va a la orilla
    if (!b.bank || tick % 40 === 0) b.bank = shelter(grid, b, b.x, b.y, tick, rng, 10);
    if (b.bank) { move(b, b.bank[0], b.bank[1], 0.35, 0.09); return; }
  } else b.bank = null;
  if (visits(w, rng, b, tick, move)) return;                             // le da vueltas a alguien, por el sudor (swat.js)
  if (!pos) {                                                            // no huele nada: vaga buscando
    if (--b.t <= 0) { b.ox = (rng() - 0.5) * 9; b.oy = (rng() - 0.5) * 9; b.t = 50 + Math.floor(rng() * 60); b.tx = b.x + b.ox; b.ty = b.y + b.oy; }
    move(b, Math.max(1, Math.min(grid.w - 1, b.tx ?? b.x)), Math.max(1, Math.min(grid.h - 1, b.ty ?? b.y)), 0.8, 0.08);
    if ((tick + Math.floor(b.ph * 100)) % 20 === 0) eat(w, grid, b);
    return;
  }
  if (--b.t <= 0 || b.ox == null) {                                      // cambia de rumbo cada tanto; sobre la comida se posa a ratos (al abrir una partida o revivir no tiene rumbo: ox no se guarda)
    const on = b.home.t !== 'herd', land = on && rng() < 0.4, r = land ? 0.35 : on ? 1.1 : 1.4;
    b.ox = (rng() - 0.5) * r; b.oy = (rng() - 0.5) * r * 0.6 - (on ? 0 : 0.2); b.oz = land ? 0.05 : 0.2 + rng() * 0.8;
    b.t = land ? 30 + Math.floor(rng() * 50) : 3 + Math.floor(rng() * 12);
  }
  move(b, pos[0] + b.ox, pos[1] + b.oy, b.oz, 0.13);
  if ((tick + Math.floor(b.ph * 100)) % 20 === 0 && (b.vf ?? 1) < 0.85) eat(w, grid, b);
}

export const snap = o => (o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null);
// Cada 50 ticks: las hembras bien comidas ponen huevos en lo podrido y nacen las larvas de los que ya están listos (cómo viven, en maggots.js).
export function flyLife(w, grid, rng, tick, env) {
  const bl = grid.bugLife, bugs = grid.bugs;
  if (!bl) return;
  dungLife(w, grid, rng, tick);
  const eggs = bl.flyEggs ??= [];
  if (!bl.flyInit) {                                                     // primera vez: las que ya andaban por la isla, y larvas de todas las edades en lo que se está pudriendo (si no, por unos días no nacería ninguna)
    bl.flyInit = true;
    const spots = []; eachOrganic(w, grid, 0, 0, 1e9, (h, d, x, y) => { if (!coldTile(grid, x, y)) spots.push([h, x, y, organicAt(w, grid, h).room]); });
    for (const [h, x, y, room] of spots) {
      if (rng() < 0.3) continue;
      const n = Math.round(room * (0.1 + rng() * 0.2)), g = rng() * 0.9;
      for (let k = 0; k < n; k++) bugs.push(newFly(x + (rng() - 0.5) * 2, y + (rng() - 0.5) * 2, tick, rng, { ...h }, { dies: tick + (0.7 + rng() * 2.5) * DAY }));
      for (let k = 0; k < n * 2; k++) bugs.push(newMaggot(x + (rng() - 0.5) * 0.3, y + (rng() - 0.5) * 0.15, tick, rng, { ...h }, { g: Math.min(0.95, g + rng() * 0.1) }));
    }
    bl.flies = 0;
  }
  const flies = bugs.filter(b => b.k === 'fly' && !b.gone && b.s !== 'float' && b.net == null);
  const larvae = new Map(), grubs = bugs.filter(b => b.k === 'maggot' && !b.gone && b.s !== 'pupa');   // huevos y larvas que ya hay en cada lugar
  for (const o of [...grubs, ...eggs]) if (!o.wet && !o.done && o.s !== 'go' && (o.home?.t === 'carcass' ? !w.has(o.home.e, 'Carcass') : !o.home)) rehome(w, grid, o);   // recién abierta la partida: siguen siendo de la comida que tienen debajo
  for (const b of grubs) { const k = keyOf(b.home); if (k && b.s !== 'go') larvae.set(k, (larvae.get(k) ?? 0) + 1); }
  for (const e of eggs) if (!e.done) { const k = keyOf(e.home); if (k) larvae.set(k, (larvae.get(k) ?? 0) + e.n); }
  const mob = new Map(); for (const b of flies) { const k = homeKey(b.home); mob.set(k, (mob.get(k) ?? 0) + 1); }
  for (const b of flies) b.lone = (mob.get(homeKey(b.home)) ?? 0) < 5 || !b.home;
  const full = h => { const o = organicAt(w, grid, h); return !o || (larvae.get(keyOf(h)) ?? 0) >= o.room; };
  for (const b of flies) {
    if (b.sex !== 'F' || tick - b.born < DAY * 0.3 || env.hour < 6 || env.hour >= 20.5) continue;
    if (!b.sp) {                                                         // se aparea una vez, con un macho que anda en la misma comida, y guarda el esperma
      if (!b.home || rng() > 0.4) continue;
      const dad = flies.find(o => o.sex === 'M' && Math.abs(o.x - b.x) < 6 && Math.hypot(o.x - b.x, o.y - b.y) < 6);
      if (dad) { b.sp = snap(dad) ?? { e: -1 }; continue; }
      let to = null, td = 60;                                            // acá no hay ningún macho: huele dónde están los demás y se va con ellos
      if (rng() < 0.3) for (const o of flies) if (o.sex === 'M' && o.home) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < td) { td = d; to = o; } }
      if (to) { b.home = { ...to.home }; b._at = undefined; }
      continue;
    }
    if ((b.vf ?? 0) < 0.45 || tick < (b.layAt ?? 0) || rng() > 0.3) continue;
    if (b.home?.t === 'herd' || !b.home || full(b.home)) {               // prueba lo que tiene abajo: si no sirve, sigue el olor a otra cosa podrida
      const to = sniff(w, grid, b, rng, NOSE, full);
      if (to) { b.home = to; b._at = undefined; b.layWhy = 'move'; b.layAt = tick + 100; } else { b.layAt = tick + 300; b.layWhy = 'wait'; }   // no hay dónde: se guarda los huevos
      continue;
    }
    const o = organicAt(w, grid, b.home); if (Math.hypot(o.x - b.x, o.y - b.y) > 1.2) continue;   // todavía no llegó
    const k = keyOf(b.home), n = Math.min(22 + Math.floor(rng() * 18), Math.max(5, Math.ceil(o.room - (larvae.get(k) ?? 0))));   // tantea cuánto lugar queda y deja solo los que van a tener qué comer
    eggs.push({ x: o.x + (rng() - 0.5) * o.wide, y: o.y + (b.home.t === 'carcass' ? -0.05 : 0), n, home: { ...b.home }, at: tick + Math.floor((0.2 + rng() * 0.2) * DAY), par: [snap(b), b.sp?.mi ? b.sp : snap(b)].filter(Boolean) });
    larvae.set(k, (larvae.get(k) ?? 0) + n);
    b.layAt = tick + Math.floor(0.65 * DAY); b.vf -= 0.15; b.layWhy = null;
  }
  if (!flies.length && !eggs.length && !bugs.some(b => b.k === 'maggot' && !b.gone) && tick - (bl.flyCame ?? -1e9) > 2 * DAY) {   // no queda ninguna: llegan algunas de los campos de alrededor
    bl.flyCame = tick;
    for (let k = 0; k < 10; k++) { const p = { x: rng() * grid.w, y: rng() * grid.h }, h = findHome(w, grid, p, rng, 1e9), at = homePos(w, grid, h); if (at) bugs.push(newFly(at[0], at[1], tick, rng, h, { sex: k % 2 ? 'M' : 'F' })); }
  }
  for (const e of eggs) {
    if (e.done || e.at > tick) continue;
    e.done = true;
    if (coldTile(grid, e.x, e.y)) continue;                              // en la nieve los huevos se hielan
    for (let q = 0, n = hatchable(rng, 'fly', e.n); q < n; q++) {
      const m = hatchTiny(newMaggot(e.x + (rng() - 0.5) * 0.3, e.y + (rng() - 0.5) * 0.15, tick, rng, { ...e.home }), tick, q);
      if (e.par?.length) m.par = e.par;
      bugs.push(m);
    }
  }
  bl.flyEggs = eggs.filter(e => !e.done);
}

// Soltadas por el jugador: unas cuantas moscas de verdad donde hizo clic (después buscan su lugar solas).
export function releaseFlies(grid, x, y, tick, rng = Math.random) {
  for (let k = 0; k < 12; k++) grid.bugs.push(newFly(x + 0.5 + (rng() - 0.5) * 2, y + 0.5 + (rng() - 0.5) * 2, tick, rng, null));
  return 'Soltaste moscas: buscan carne, bosta o fruta podrida para comer y poner huevos';
}
// Para guardar: su lugar sin referencias al mundo (las de cadáver o ganado lo vuelven a buscar al cargar).
export const packFlyHome = h => (h?.t === 'dung' || h?.t === 'fruit' ? { ...h } : undefined);

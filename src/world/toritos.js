// El bicho torito y su larva, la isoca. Es el mismo desde el huevo hasta que se muere: 'isoca' bajo tierra y 'torito' de adulto.
// Son los que desentierran la suricata, el tejón de la miel y el cerdo hormiguero: antes, lo que salía del pozo no existía hasta que salía.
// Lo que se tomó de los de verdad (Diloboderus abderus; INIA Uruguay, revista 60, 2020, y «Gusano blanco del trigo», produccion-animal.com.ar):
// · La isoca recién nacida se queda en el nido, cerca de la superficie, y come la paja que le juntó la madre. Después se aparta y come raíces.
//   Ya grande vive en una galería derecha para abajo, con un montoncito de tierra en la boca. De noche, más si llovió, sube y come pasto a su
//   alrededor sin alejarse. Al final se encierra en una cámara de tierra, no come más y se transforma.
// · El adulto espera bajo tierra a que llueva y sale al atardecer o de madrugada. No come: vive de lo que juntó de chico. El macho es más
//   grande, tiene un cuerno largo y no vuela. La hembra sí vuela: así llega a lugares nuevos.
// · La hembra cava en tierra dura con pasto ralo, baja paja o bosta seca y pone unos catorce huevos (acá, un solo nido, de tres o cuatro
//   si hay vecinas y de seis o siete en tierra vacía: el dueño pidió que se reproduzcan menos, y 120 al empezar cada isla).
// · Los frenan el hambre, un hongo que se contagia de una a otra, y los que cavan: en el Uruguay, zorrillos y peludos.
// Decisiones del juego: la vida entera va en unos doce días; y los machos se empujan con el cuerno en la boca de la galería.
import { being, plain } from './being.js';
import { hourOf } from '../core/calendar.js?v=929';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die, mindOfC, scared } from './critter-mind.js';
import { coldTile } from './bug-cold.js';
import { tileAt } from './anywhere.js';
import { remember, dangerAt } from '../ai/mind.js';
import { tallyMove } from '../ai/moving.js';
import { burst } from '../core/fx.js';
import { B } from './biomes.js';
import { startFew } from './start-count.js';
import { spoil } from './egg-fate.js';

const DAY = TICKS_PER_DAY, DEEP = 0.45;                                   // a partir de cuánto creció vive en su galería, con el montoncito afuera
const GROW = 5.5, ROOM = 0.8, STRAW = 0.018;                               // días para crecer comiendo bien; a qué distancia se molestan; lo que come del nido cada vez
const START = 120;                                                        // isocas al empezar una isla mediana (start-count.js)
const GO = { male: 0.028, female: 0.014, fly: 0.075, up: 0.006, dig: 0.0012 };
const dusk = h => (h >= 18.5 && h < 23) || (h >= 4 && h < 7), night = h => h >= 20 || h < 5.5;
const inside = (b, d) => Math.hypot(b.x - b.hx, b.y - b.hy) < d;
const r2 = v => (v == null ? undefined : Math.round(v * 100) / 100);

// ---- la tierra ----
// Cuánto hay para comer abajo de esa casilla: raíces donde hay pasto; en el desierto, restos secos enterrados.
const DRY = { [B.desert]: 0.35, [B.savanna]: 0.2 };
const roots = (grid, x, y) => { const i = tileAt(grid, x, y); return i < 0 ? 0 : Math.max(grid.grass?.[i] ?? 0, DRY[grid.map.bio[i]] ?? 0); };
export function earth(grid, x, y) {                                        // ¿se puede vivir abajo de esta casilla?
  const X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X;
  return grid.inside(X, Y) && grid.passable(X, Y) && !grid.lakeWet?.[i] && !grid.built?.[i] && !grid.map.rad?.[i] && !coldTile(grid, x, y) && roots(grid, x, y) > 0.03;
}
export const buried = b => (b.k === 'isoca' && b.s !== 'out' && b.s !== 'back') || (b.k === 'torito' && (b.s === 'under' || b.s === 'wait' || b.s === 'nest'));
export const mound = b => (b.k === 'isoca' ? b.g >= DEEP && b.s !== 'pupa' : b.k === 'torito' && b.s === 'nest');

const sexOf = rng => (rng() < 0.5 ? 'M' : 'F');
export const newIsoca = (x, y, tick, rng, extra = {}) => (being({ k: 'isoca', x, y, hx: x, hy: y, z: 0, s: 'under', g: 0, young: true, sex: sexOf(rng), sz: 0.85 + rng() * 0.3,
  born: tick, dies: tick + 22 * DAY, t: Math.floor(rng() * 200), ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, ...extra }));
export const newTorito = (x, y, tick, rng, extra = {}) => { const sex = extra.sex ?? sexOf(rng); return being({ k: 'torito', x, y, hx: x, hy: y, z: 0, s: 'under', sex, sz: (sex === 'M' ? 1 : 0.85) * (0.9 + rng() * 0.25),
  born: tick, dies: tick + (3.5 + rng() * 2.5) * DAY, t: Math.floor(rng() * 60), ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, ...extra }); };

// ---- quién está cerca (se arma una vez cada 20 ticks, para todos) ----
let near = { at: -1, cells: new Map() };
const cell = (x, y) => Math.floor(x / 4) * 4096 + Math.floor(y / 4);
function around(grid, x, y, r, tick) {
  if (near.grid !== grid || Math.abs(tick - near.at) >= 20) {
    const cells = new Map();
    for (const b of grid.bugs ?? []) if (!b.gone && (b.k === 'isoca' || b.k === 'torito')) { const c = cell(b.x, b.y), l = cells.get(c); if (l) l.push(b); else cells.set(c, [b]); }
    near = { at: tick, grid, cells };
  }
  const out = [];
  for (let cx = Math.floor((x - r) / 4); cx <= Math.floor((x + r) / 4); cx++) for (let cy = Math.floor((y - r) / 4); cy <= Math.floor((y + r) / 4); cy++)
    for (const b of near.cells.get(cx * 4096 + cy) ?? []) if (!b.gone && Math.hypot(b.x - x, b.y - y) <= r) out.push(b);
  return out;
}
// La que huele desde arriba el que cava: la más cercana, y mejor las gordas.
export function smellIsoca(grid, x, y, r, tick) {
  let best = null, bd = r;
  for (const b of around(grid, x, y, r, tick)) {
    if (b.s === 'egg' || b.aloft || (b.k === 'isoca' && b.g < 0.12)) continue;
    const d = Math.hypot(b.x - x, b.y - y) + (b.k === 'isoca' ? (1 - b.g) * 0.6 : 0); if (d < bd) { bd = d; best = b; }
  }
  return best;
}
export const isocaMeal = b => (b.k === 'torito' ? { name: `un bicho torito${b.sex === 'M' ? ' con cuerno y todo' : ''}`, v: 0.32 } : { name: b.s === 'pupa' ? 'una isoca encerrada en su cámara' : b.g > 0.6 ? 'una isoca gorda' : 'una isoca', v: 0.05 + b.g * 0.38 });

function walkTo(b, x, y, v) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.01) b.face = dx > 0 ? 1 : -1;
  if (d <= v) { b.x = x; b.y = y; return true; } b.x += dx / d * v; b.y += dy / d * v; return false;
}
const dry = (grid, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !grid.lakeWet?.[i] && grid.terrainPassable(Math.floor(x), Math.floor(y)); };
const nip = (grid, x, y, n) => { const i = tileAt(grid, x, y); if (i >= 0 && (grid.grass?.[i] ?? 0) > 0) grid.grass[i] = Math.max(0, grid.grass[i] - n); };

// ---- la isoca ----
export function isocaStep(grid, rng, b, tick) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (b.hx == null) { b.hx = b.x; b.hy = b.y; }
  if (b.s === 'out' || b.s === 'back') return outside(grid, rng, b, tick);
  if (b.s === 'egg') {
    if (tick >= b.at) { if (spoil(rng, 'isoca')) { b.gone = true; return; } b.s = 'under'; b.t = 40; b.vf = 0.7; }   // alguno no nace
    return;
  }
  if (b.s === 'dig') {                                                    // cava de costado hasta otro lugar, sin salir
    if (!walkTo(b, b.to[0], b.to[1], GO.dig * (0.6 + b.g))) return;
    b.hx = b.x; b.hy = b.y; b.s = 'under'; b.t = 60; return;
  }
  if (b.s === 'pupa') { if (tick >= b.at) hatch(grid, rng, b, tick); return; }
  if (--b.t > 0) return;
  b.t = 90 + Math.floor(rng() * 40);
  const i = tileAt(grid, b.x, b.y);
  if (i < 0 || grid.lakeWet?.[i]) { die(b, 'ahogada'); return; }          // se inundó la galería
  if (b.moho) { if (tick >= b.moho) { die(b, 'hongo'); (grid.bugLife.spores ??= []).push({ x: b.x, y: b.y, until: tick + 2.5 * DAY }); } b.t = 120; return; }   // enferma: ya no come
  if (coldTile(grid, b.x, b.y)) { b.t = 300; return; }                    // con la tierra helada no se mueve
  const m = mindOfC(b), hungry = (b.vf ?? 1) < 0.6;
  const pals = around(grid, b.x, b.y, 1.6, tick).filter(o => o !== b && o.k === 'isoca' && o.s !== 'egg');
  if (rng() < pals.filter(o => o.g > 0.25).length * 0.0011 * (grid.weather === 'rain' ? 2 : 1) || (grid.bugLife?.spores ?? []).some(q => Math.hypot(q.x - b.x, q.y - b.y) < 1.1 && rng() < 0.012)) { b.moho = tick + Math.floor((0.6 + rng() * 0.5) * DAY); return; }
  // comer: primero la paja del nido, después raíces. Si hay muchas en el mismo lugar no alcanza
  const nest = b.g < 0.25 ? (grid.bugLife?.straw ?? []).find(q => q.n > 0 && Math.hypot(q.x - b.x, q.y - b.y) < 0.9) : null;
  let got = 0;
  if (nest) {                                                             // la paja alcanza para unas pocas: las más fuertes comen primero y las otras se quedan con las sobras
    const might = o => o.g + (o.sz ?? 1) * 0.15, strong = pals.filter(o => o.g < 0.25 && might(o) > might(b)).length;
    got = strong < 5 ? 1 : 0.15; nest.n -= STRAW * got; b.on = 'paja';
  }
  else { const big = pals.filter(o => o.g >= b.g - 0.1 && Math.hypot(o.x - b.x, o.y - b.y) < ROOM).length; got = b.g < 0.12 ? 0.15 : Math.min(1, roots(grid, b.x, b.y) * 2.2) / (1 + big); nip(grid, b.x, b.y, 0.004 * b.g); b.on = 'raíces'; }   // la recién nacida casi no puede con las raíces
  if ((b.vf ?? 1) < 0.95) fed(b, 0.05 * got);
  if ((b.vf ?? 1) > 0.4) b.g = Math.min(1, b.g + 110 / (GROW * DAY) * Math.min(1, 0.3 + got) * (0.6 + m.active * 0.8));                                               // unas crecen mucho más rápido que otras
  if (b.g >= 1) {
    if ((b.vf ?? 1) < 0.5) return;
    b.s = 'pupa'; b.at = tick + Math.floor((1.1 + rng() * 0.6) * DAY); b.x = b.hx; b.y = b.hy; b.vf = 1; tallyMove(grid, 'isocaPupa'); return;
  }
  const h = hourOf(tick), bad = dangerAt(b, b.hx, b.hy, tick);
  if (b.g >= DEEP && night(h) && bad < 0.5 && (grid.grass?.[i] ?? 0) > 0.05 && rng() < (hungry ? 0.35 : 0.08) * (grid.weather === 'rain' ? 1.6 : 1) * (0.6 + m.bold * 0.8)) {   // sube a comer pasto alrededor de la boca
    const a = rng() * 6.283, r = 0.25 + rng() * 0.45, x = b.hx + Math.cos(a) * r, y = b.hy + Math.sin(a) * r * 0.8;
    if (dry(grid, x, y)) { b.s = 'out'; b.to = [x, y]; b.t = 0; b.nib = 0; return; }
  }
  if ((got < 0.45 || bad > 0.6) && b.g > 0.06 && rng() < 0.5 + (hungry ? 0.4 : 0)) {   // acá no alcanza, o la asustaron: se corre a donde haya más raíces y menos vecinas
    let best = null, bs = roots(grid, b.x, b.y) / (1 + pals.length) + 0.05;
    for (let k = 0; k < 7; k++) {
      const a = rng() * 6.283, r = 0.8 + rng() * 1.7, x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r;
      if (!earth(grid, x, y) || dangerAt(b, x, y, tick) > 0.5) continue;
      const s = roots(grid, x, y) / (1 + around(grid, x, y, ROOM, tick).filter(o => o !== b && o.k === 'isoca').length); if (s > bs) { bs = s; best = [x, y]; }
    }
    if (best) { b.to = best; b.s = 'dig'; }
  }
}
function outside(grid, rng, b, tick) {
  if (b.s === 'out' && (tick + (b.e ?? 0)) % 10 === 0 && !night(hourOf(tick))) b.s = 'back';
  if (b.s === 'back') { if (walkTo(b, b.hx, b.hy, GO.up * 1.4)) { b.s = 'under'; b.t = 100; } return; }
  if (!walkTo(b, b.to[0], b.to[1], GO.up)) return;
  if (++b.t % 60) return;
  const i = tileAt(grid, b.x, b.y);
  if ((grid.grass?.[i] ?? 0) > 0.03) { nip(grid, b.x, b.y, 0.008); fed(b, 0.05); b.on = 'pasto'; b.g = Math.min(1, b.g + 0.004); }
  if (++b.nib >= 4) b.s = 'back';
}
// Sintió pasos encima, o alguien se le vino: para adentro.
export function duck(b, from, tick) {
  if (b.k === 'isoca') { if (b.s === 'out') { b.s = 'back'; remember(b, 'danger', b.hx, b.hy, tick, 0.4, 'pasos'); } return; }
  if (b.s === 'walk' || b.s === 'seek' || b.s === 'haul') { b.s = 'still'; b.t = 60; scared(b, from.x, from.y, tick, from.k ?? 'chicken', 0.5); }   // se hace el muerto
}
// Terminó la transformación: es el mismo, ahora adulto. Espera bajo tierra a que llueva.
function hatch(grid, rng, b, tick) {
  const a = newTorito(b.hx, b.hy, tick, rng, { sex: b.sex }); a.sz *= 0.75 + 0.25 * (b.sz ?? 1);
  for (const q of ['g', 'at', 'on', 'nib', 'to', 'moho']) b[q] = undefined;
  if (b.agemax != null) b.agemax = tick - b.born + 7.5 * DAY;
  for (const [q, v] of Object.entries(plain(a))) if (v !== undefined && q !== 'x' && q !== 'y' && q !== 'ph' && q !== 'born') b[q] = v;   // (los que no trae quedan como estaban)
  Object.assign(b, { young: false, s: 'wait', at: tick + 2 * DAY, dies: tick + (5 + rng() * 2) * DAY, vf: 1 }); b.x = b.hx; b.y = b.hy; tallyMove(grid, 'toritoNace');
}

// ---- el adulto ----
export function toritoStep(grid, rng, b, tick) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  const h = hourOf(tick);
  if (b.s === 'wait') { if ((grid.weather === 'rain' || tick >= b.at) && dusk(h)) { b.dies = Math.min(b.dies, tick + (3.5 + rng() * 2) * DAY); surface(b, rng); } return; }
  if (b.s === 'nest') return nesting(grid, rng, b, tick);
  if (b.s === 'under') { if (--b.t > 0) return; b.t = 50; if (dusk(h) && !coldTile(grid, b.x, b.y) && rng() < 0.5) surface(b, rng); return; }
  if (b.s === 'still') { if (--b.t <= 0) b.s = 'walk'; return; }
  if (b.s === 'push') return push(grid, rng, b, tick);
  if (b.s === 'fly') {                                                    // la hembra: vuela bajo y pesado
    const near = Math.hypot(b.to[0] - b.x, b.to[1] - b.y) < 0.6; b.z += ((near ? 0.05 : 0.9) - b.z) * 0.08;
    if (walkTo(b, b.to[0], b.to[1], near ? 0.03 : GO.fly)) { b.z = 0; b.s = 'walk'; b.t = 0; }
    return;
  }
  b.z = 0;
  if (!dusk(h) && !(b.s === 'haul')) { if (earth(grid, b.x, b.y)) { b.s = 'under'; b.t = 100 + Math.floor(rng() * 80); b.hx = b.x; b.hy = b.y; if (rng() < 0.5) burst(b.x, b.y, 'soil', rng); return; } }   // de día, enterrado donde lo agarró el sol
  if (b.to && (b.s === 'walk' || b.s === 'seek' || b.s === 'haul')) {
    const x = b.x, y = b.y, there = walkTo(b, b.to[0], b.to[1], b.sex === 'M' ? GO.male : GO.female);
    if (!dry(grid, b.x, b.y)) { b.x = x; b.y = y; b.to = null; b.t = 5; if (b.s === 'seek') b.stuck = tick + 150; b.s = b.s === 'haul' ? 'haul' : 'walk'; return; }   // agua o piedra: da un rodeo y vuelve a oler
    if (!there) { if (b.sex === 'M' && b.s !== 'haul' && (tick + (b.e ?? 0)) % 20 === 0) meet(grid, rng, b, tick); return; }
    b.to = null; if (b.s === 'haul') return hauled(grid, rng, b, tick);
  }
  if (--b.t > 0) return;
  if (b.s === 'haul') { b.to = b.load ? [b.hx, b.hy] : [b.hx + (rng() - 0.5) * 2.4, b.hy + (rng() - 0.5) * 2]; return; }
  if (b.sex === 'F') female(grid, rng, b, tick); else male(grid, rng, b, tick);
}
const surface = (b, rng) => { b.s = 'walk'; b.t = 5; b.to = null; b.hx = b.hy = undefined; burst(b.x, b.y, 'soil', rng); };
const stroll = (grid, rng, b, r) => { for (let k = 0; k < 6; k++) { const a = rng() * 6.283, d = r * (0.4 + rng() * 0.6), x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d; if (dry(grid, x, y) && !coldTile(grid, x, y)) { b.to = [x, y]; return true; } } return false; };
// La hembra busca tierra dura con pasto ralo, donde no haya otras crías: si alrededor ya huele muchas, no pone. Así no se hacen plaga.
function female(grid, rng, b, tick) {
  b.t = 20 + Math.floor(rng() * 40);
  if ((b.laid ?? 0) >= 1) { stroll(grid, rng, b, 2); return; }
  const good = (x, y) => { if (!earth(grid, x, y)) return -1; const i = tileAt(grid, x, y), g = Math.max(grid.grass?.[i] ?? 0, DRY[grid.map.bio[i]] ?? 0); return 1 - Math.abs(g - 0.4) * 1.4 - around(grid, x, y, 12, tick).filter(o => o !== b && (o.k === 'isoca' || o.s === 'nest')).length * 0.07 - dangerAt(b, x, y, tick); };
  const here = good(b.x, b.y), m = mindOfC(b);
  if (here > Math.max(0.2, 0.45 - (b.tries ?? 0) * 0.06)) { b.s = 'nest'; b.hx = b.x; b.hy = b.y; b.at = tick + 260; b.pile = 0; b.tries = 0; burst(b.x, b.y, 'soil', rng); tallyMove(grid, 'toritoNido'); return; }
  b.tries = (b.tries ?? 0) + 1;
  let best = null, bs = here;
  for (let k = 0; k < 8; k++) { const a = rng() * 6.283, d = 1.5 + rng() * (4 + m.curious * 5), x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d, s = good(x, y); if (s > bs) { bs = s; best = [x, y]; } }
  if (best) { b.to = best; b.s = 'fly'; } else stroll(grid, rng, b, 2);
}
// En su galería: cava, baja paja, espera a un macho y pone.
function nesting(grid, rng, b, tick) {
  if (tick < b.at || (tick + (b.e ?? 0)) % 20) return;
  if (!earth(grid, b.hx, b.hy) && (tick - b.at) > 200) { b.s = 'walk'; b.t = 1; return; }
  if ((b.pile ?? 0) < 4 && dusk(hourOf(tick))) { b.s = 'haul'; b.load = false; b.t = 0; b.to = null; return; }
  if (!b.sp) { if (tick - b.at > 2 * DAY) { b.s = 'walk'; b.t = 1; } return; }   // nadie la encontró: prueba en otro lado
  if ((b.pile ?? 0) < 1) return;
  // En tierra vacía pone más: las crías no se quitan la comida entre ellas. Con vecinas, tres o cuatro. Así se reponen donde las desenterraron, sin hacerse plaga.
  const crowd = around(grid, b.hx, b.hy, 12, tick).filter(o => o !== b && o.k === 'isoca').length, n = (crowd < 5 ? 6 : crowd < 10 ? 4 : 3) + Math.floor(rng() * 2), par = [b.mi ? { e: b.e, mi: b.mi, gen: b.gen ?? 0 } : null, b.sp.mi ? b.sp : null].filter(Boolean);
  for (let k = 0; k < n; k++) { const e = newIsoca(b.hx + (rng() - 0.5) * 0.5, b.hy + (rng() - 0.5) * 0.4, tick, rng, { s: 'egg', at: tick + Math.floor((0.7 + rng() * 0.4) * DAY) }); if (par.length) e.par = [par[0], par[1] ?? par[0]]; grid.bugs.push(e); }
  (grid.bugLife.straw ??= []).push({ x: b.hx, y: b.hy, n: b.pile, until: tick + 6 * DAY });
  b.laid = (b.laid ?? 0) + 1; b.pile = 0; b.s = 'walk'; b.t = 1; b.sp = undefined; tallyMove(grid, 'toritoPone');
}
function hauled(grid, rng, b) {
  if (b.load) { b.load = false; b.pile = (b.pile ?? 0) + 1; b.x = b.hx; b.y = b.hy; if (b.pile >= 4 || rng() < 0.12) { b.s = 'nest'; b.at = 0; } else b.t = 10; return; }
  const i = tileAt(grid, b.x, b.y); if ((grid.grass?.[i] ?? 0) > 0.04 || DRY[grid.map.bio[i]]) { nip(grid, b.x, b.y, 0.01); b.load = true; b.t = 40; } else b.t = 5;
}
// El macho camina oliendo: busca la galería de una hembra.
function male(grid, rng, b, tick) {
  b.t = 10 + Math.floor(rng() * 25);
  let girl = null, gd = 26;
  if (tick > (b.stuck ?? 0)) for (const o of around(grid, b.x, b.y, 26, tick)) if (o.k === 'torito' && o.sex === 'F' && !o.sp && (o.s === 'nest' || o.s === 'haul') && o.hx != null) { const d = Math.hypot(o.hx - b.x, o.hy - b.y) + dangerAt(b, o.hx, o.hy, tick) * 5; if (d < gd) { gd = d; girl = o; } }
  if (girl && Math.hypot(girl.hx - b.x, girl.hy - b.y) > 0.35) { b.to = [girl.hx + (rng() - 0.5) * 0.3, girl.hy + 0.1]; b.s = 'seek'; return; }
  if (girl) {
    if (meet(grid, rng, b, tick)) return;
    if (rng() < 0.5 + (b.sz - 0.9) + mindOfC(girl).bold * 0.2) { girl.sp = b.mi ? { e: b.e, mi: b.mi, gen: b.gen ?? 0 } : { e: -1 }; b.kids = (b.kids ?? 0) + 1; tallyMove(grid, 'toritoPareja'); }
    b.t = 120; return;
  }
  b.s = 'walk'; stroll(grid, rng, b, 2 + mindOfC(b).curious * 4);
}
// Otro macho cerca: se traban con los cuernos y se empujan.
function meet(grid, rng, b, tick) {
  if (tick - (b.lostAt ?? -1e9) < 500) return false;
  const o = around(grid, b.x, b.y, 0.7, tick).find(o => o !== b && o.k === 'torito' && o.sex === 'M' && (o.s === 'walk' || o.s === 'seek') && tick - (o.lostAt ?? -1e9) > 500);
  if (!o || Math.hypot(o.x - b.x, o.y - b.y) > 0.75) return false;
  Object.assign(b, { s: 'push', foe: o, host: true, t: 70 + Math.floor(rng() * 80), to: null }); Object.assign(o, { s: 'push', foe: b, host: false, t: 999, to: null }); tallyMove(grid, 'toritoPelea'); return true;
}
function push(grid, rng, b, tick) {
  const o = b.foe;
  if (!o || o.gone || o.aloft || o.foe !== b || o.s !== 'push') { b.foe = null; b.s = 'walk'; b.t = 5; return; }
  b.face = o.x >= b.x ? 1 : -1;
  if (!b.host) return;
  const mx = (b.x + o.x) / 2 + Math.sin(tick * 0.09) * 0.004, my = (b.y + o.y) / 2, f = b.x <= o.x ? -1 : 1;
  for (const [q, sd] of [[b, f], [o, -f]]) { const x = mx + sd * 0.17; q.x += Math.max(-0.02, Math.min(0.02, x - q.x)); q.y += Math.max(-0.02, Math.min(0.02, my - q.y)); }
  if (b.t % 25 === 0) burst(mx, my, 'soil', rng);
  if (--b.t > 0) return;
  const force = q => q.sz * 2 + (q.vf ?? 0.5) * 0.4 + mindOfC(q).bold * 0.4 + rng() * 0.5, won = force(b) >= force(o), W = won ? b : o, L = won ? o : b;
  W.foe = L.foe = null; W.s = L.s = 'walk'; W.t = 10; W.wins = (W.wins ?? 0) + 1; L.lostAt = tick; L.t = 1; scared(L, W.x, W.y, tick, 'torito', 0.6);
  const x = L.x + (L.x >= W.x ? 1 : -1) * (1.5 + rng()), y = L.y + (rng() - 0.5) * 2; if (dry(grid, x, y)) L.to = [x, y];
}

// Cada 50 ticks: los primeros de la isla, la paja que se pudre, las esporas que se van; y si no queda ninguno, llega una hembra volando.
export function toritoLife(grid, rng, tick) {
  const bl = grid.bugLife, bugs = grid.bugs; if (!bl) return;
  const any = (n, f) => { for (let k = 0; k < n; k++) { const x = 1 + rng() * (grid.w - 2), y = 1 + rng() * (grid.h - 2); if (earth(grid, x, y)) f(x, y); } };
  if (!bl.torInit) {
    bl.torInit = bl.torFew = true; let n = 0; const many = startFew(grid, START, 50);
    any(9000, (x, y) => {                                                 // en manchones, como en el campo: más en la sabana y el desierto, donde viven los que las desentierran
      if (n >= many) return; const wild = DRY[grid.map.bio[tileAt(grid, x, y)]]; if (rng() > (wild ? 0.2 : 0.035)) return;
      const kids = 2 + Math.floor(rng() * 4);
      for (let k = 0; k < kids; k++) { const X = x + (rng() - 0.5) * 4, Y = y + (rng() - 0.5) * 3; if (n >= many || !earth(grid, X, Y)) continue; n++; bugs.push(newIsoca(X, Y, tick, rng, { g: 0.15 + rng() * 0.8, born: tick - Math.floor(rng() * 5 * DAY) })); }
    });
  }
  if (!bl.torFew) {                                                       // una isla guardada cuando eran cientos: quedan las que tendría una nueva
    bl.torFew = true; const left = { isoca: START, torito: 12 };
    for (const b of bugs) if (!b.gone && left[b.k] != null && --left[b.k] < 0) b.gone = true;
  }
  if (bl.spores?.length) bl.spores = bl.spores.filter(q => q.until > tick);
  if (bl.straw?.length) bl.straw = bl.straw.filter(q => q.until > tick && q.n > 0);
  if (tick % 500 === 0 && tick - (bl.torCame ?? -1e9) > 2 * DAY && bugs.reduce((n, b) => n + (!b.gone && (b.k === 'isoca' || b.k === 'torito') ? 1 : 0), 0) < 3) {   // las hembras vuelan y colonizan campos nuevos: llega una, ya con los huevos fecundados
    bl.torCame = tick; let done = 0; any(400, (x, y) => { if (done < 2) { done++; bugs.push(newTorito(x, y, tick, rng, { sex: 'F', s: 'walk', sp: { e: -1 } })); } });
  }
}

// ---- soltarlos, guardarlos y contarlos ----
export function releaseToritos(grid, kind, x, y, tick, rng = Math.random) {
  const bugs = grid.bugs ??= []; let n = 0;
  if (kind === 'isoca') {
    for (let k = 0; k < 20 && n < 4; k++) { const X = x + 0.5 + (rng() - 0.5) * 3, Y = y + 0.5 + (rng() - 0.5) * 2.5; if (earth(grid, X, Y)) { n++; bugs.push(newIsoca(X, Y, tick, rng, { g: 0.4 + rng() * 0.3 })); } }
    return n ? 'Soltaste isocas: se metieron bajo tierra. De noche suben a comer pasto, y cuando crecen se hacen bichos toritos' : 'Ahí no pueden vivir: las isocas necesitan tierra con pasto';
  }
  for (let k = 0; k < 20 && n < 4; k++) { const X = x + 0.5 + (rng() - 0.5) * 2.5, Y = y + 0.5 + (rng() - 0.5) * 2; if (earth(grid, X, Y)) { bugs.push(newTorito(X, Y, tick, rng, { sex: n % 2 ? 'F' : 'M', s: 'walk' })); n++; } }
  return n ? 'Soltaste bichos toritos: salen al atardecer. Los machos se empujan con el cuerno y las hembras cavan el nido' : 'Ahí no pueden vivir: los bichos toritos necesitan tierra con pasto';
}
export const packTorito = b => (b.k === 'isoca'
  ? { g: r2(b.g), s: b.s === 'out' || b.s === 'back' || b.s === 'dig' ? 'under' : b.s, hx: r2(b.s === 'dig' ? b.x : b.hx), hy: r2(b.s === 'dig' ? b.y : b.hy), x: r2(b.s === 'dig' ? b.x : b.hx), y: r2(b.s === 'dig' ? b.y : b.hy), at: b.at, sz: r2(b.sz), moho: b.moho, on: b.on, par: b.s === 'egg' ? b.par : undefined }
  : { s: ['under', 'wait', 'nest'].includes(b.s) ? b.s : b.s === 'haul' ? 'nest' : 'walk', hx: r2(b.hx), hy: r2(b.hy), at: b.at, sz: r2(b.sz), pile: b.pile, laid: b.laid, sp: b.sp ? { ...b.sp } : undefined, wins: b.wins, kids: b.kids, lostAt: b.lostAt });
const days = t => { const d = Math.max(1, Math.round(t / DAY)); return d === 1 ? 'un día' : `${d} días`; };
export function toritoText(grid, b, tick) {
  if (b.k === 'isoca') {
    const doing = b.s === 'egg' ? 'todavía es un huevo, enterrado con sus hermanas' : b.moho ? 'enferma: la agarró un hongo de la tierra' : b.s === 'pupa' ? `encerrada en una cámara de tierra: en ${days(b.at - tick)} sale hecha un bicho torito` : b.s === 'out' ? 'afuera, comiendo pasto al lado de su galería' : b.s === 'back' ? 'volviendo a su galería' : b.s === 'dig' ? 'cavando hacia otro lugar'
      : b.g < 0.25 ? 'en el nido, comiendo la paja que le juntó la madre' : (b.vf ?? 1) < 0.35 ? 'bajo tierra, con hambre: acá casi no quedan raíces' : 'bajo tierra, comiendo raíces';
    return `<strong>Isoca</strong>${doing}${b.s === 'egg' ? '' : ` · Creció ${Math.round(b.g * 100)}%`} · Es la larva del bicho torito. La desentierran las suricatas, los tejones de la miel y los cerdos hormigueros`;
  }
  const m = b.sex === 'M';
  const doing = b.s === 'wait' ? 'recién transformado: espera bajo tierra a que llueva' : b.s === 'under' ? 'enterrado hasta el atardecer' : b.s === 'nest' ? (b.sp ? 'en su galería, por poner los huevos' : 'en su galería, esperando a un macho') : b.s === 'haul' ? (b.load ? 'llevando paja seca a su nido' : 'juntando paja seca para sus crías') : b.s === 'push' ? '¡empujándose con otro macho, cuerno contra cuerno!'
    : b.s === 'still' ? 'haciéndose el muerto' : b.s === 'fly' ? 'volando a buscar un buen lugar para el nido' : b.s === 'seek' ? 'siguiendo el olor de una hembra' : m ? 'caminando en busca de una hembra' : 'buscando tierra dura con poco pasto';
  return `<strong>Bicho torito ${m ? 'macho' : 'hembra'}</strong>${doing}${m && b.wins ? ` · Ganó ${b.wins} ${b.wins === 1 ? 'pelea' : 'peleas'}` : ''}${b.laid ? ` · Ya puso ${b.laid} ${b.laid === 1 ? 'nido' : 'nidos'} de huevos` : ''} · De adulto no come: vive unos días con lo que juntó de chico${m ? '. El macho no vuela' : ''}`;
}
export function toritoThought(b) {
  if (b.k === 'isoca') {
    if (b.s === 'egg') return null; if (b.moho) return 'No me siento bien. Me cuesta moverme.'; if (b.s === 'pupa') return 'Ya no tengo hambre. Algo está cambiando.'; if (b.s === 'out') return 'Un poco de pasto y vuelvo.'; if (b.s === 'back') return '¡Pasos! Para adentro.'; if (b.s === 'dig') return 'Acá no alcanza para todas. Me corro.';
    return (b.vf ?? 1) < 0.4 ? 'Tengo hambre y no encuentro raíces.' : b.g < 0.25 ? 'Hay paja. Está calentito.' : 'Oscuro y fresco. Mastico raíces.';
  }
  return { wait: 'Todavía no. Cuando moje la lluvia, salgo.', under: 'Mucho sol. Espero acá abajo.', nest: b.sp ? 'Acá van a estar bien mis crías.' : 'Ya tengo el nido. Que venga uno fuerte.', haul: 'Paja para cuando nazcan.', push: '¡Te doy vuelta!', still: 'Quieto. Que crea que estoy muerto.', fly: 'Más allá la tierra parece mejor.', seek: 'Huele a hembra. Es por acá.' }[b.s] ?? (b.sex === 'M' ? 'Camino hasta encontrar una.' : 'Busco tierra dura.');
}

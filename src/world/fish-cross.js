// Los peces de lago que se mudan. Dos maneras, las dos de verdad:
// · La crecida. Cuando llueve horas y horas con los lagos llenos, el agua desborda y por lo bajo del terreno se juntan dos lagos cercanos.
//   Por ahí cruza el pez que tiene hambre, el que está apretado y, de vez en cuando, un curioso; los demás siguen al que ven irse. El que
//   se demora y se queda sin agua a mitad de camino termina coleteando en el pasto.
// · Los patos. Algún huevo de carpa pasa entero por la panza del pato (Lovas-Kiss y otros, 2020). Si antes de unas horas ese pato ya está en otro
//   lago, los huevos caen ahí y nacen. Él ni se entera.
// · grid.soak: cuánta agua juntó el suelo (0 a 1). grid.rills: los pasos abiertos, { a, b, path, w }: de qué lago a cuál, por qué casillas
//   (la primera y la última son agua) y cuánta agua llevan. En el pez: ri, cuál paso; rk, por qué casilla va; rd, hacia dónde.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { fishCap } from './lakes.js';
import { brookSystem } from './brook.js';
import { covered } from './drawn-room.js';
import { onCave, onRock } from './ground.js';

const REACH = 10, SOAK = 0.5, FULL = 97, OPEN = 0.4, SENSE = 7, HOLD = TPD / 4;
const tally = (grid, k) => { const t = (grid.eth ??= {}); t[k] = (t[k] ?? 0) + 1; };
const keyOf = r => r.a * 1000 + r.b;
const fresh = L => L && !L.sea && L.level > 0.5;

// ¿Hay algo macizo que el agua tiene que rodear? Una piedra o una veta, contando su dibujo entero (es más ancha y más alta que su casilla),
// la sierra, una cueva o una casa.
const AROUND = [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, -1]];
const solid = (grid, x, y) => AROUND.some(([dx, dy]) => grid.inside(x + dx, y + dy) && grid.ore?.[(y + dy) * grid.w + x + dx]) || onRock(grid, x, y) || onCave(grid, x, y, 1) || covered(grid, y * grid.w + x);
// Por dónde se junta cada par de lagos: el camino más corto por tierra baja, rodeando lo macizo. Si no hay por dónde, no se juntan.
function ways(grid) {
  const W = grid.w, lev = grid.height?.lev, dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], out = [];
  const dry = (x, y, l) => grid.inside(x, y) && grid.passable(x, y, false) && !grid.lakeWet[y * W + x] && !grid.built?.[y * W + x] && (lev?.[y * W + x] ?? 0) === l && !solid(grid, x, y);
  for (const L of grid.lakes) {
    if (!fresh(L) || L.fishMax < 1 || L.level < FULL) continue;
    const from = new Map(), l = lev?.[L.tiles[0]] ?? 0, got = new Set(); let q = L.tiles.filter(i => grid.lakeWet[i]);
    for (const i of q) from.set(i, -1);
    for (let r = 0; r <= REACH && q.length; r++) {
      const next = [];
      for (const i of q) for (const [dx, dy] of dirs) {
        const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x; if (!grid.inside(x, y) || from.has(j)) continue;
        const o = grid.lakeWet[j] ? grid.lakes[grid.lakeId[j]] : null;
        if (o) {
          if (r && o.id > L.id && o.fishMax > 0 && fresh(o) && o.level >= FULL && !got.has(o.id)) { got.add(o.id); const path = [j]; for (let k = i; k >= 0; k = from.get(k)) path.push(k); out.push({ a: L.id, b: o.id, path: path.reverse(), w: 0 }); }
          continue;
        }
        if (dry(x, y, l)) { from.set(j, i); next.push(j); }
      }
      q = next;
    }
  }
  return out;
}

export function floodSystem(grid, tick, w) {
  if (tick % 20 || !grid.lakes || !grid.lakeWet) return;
  const rain = grid.weather === 'rain';
  grid.soak = Math.max(0, Math.min(1, (grid.soak ?? 0) + (rain ? 20 / TPD : -20 / (TPD * 1.5))));
  const flood = rain && grid.soak > SOAK, R = grid.rills ??= [];
  if (flood && (tick % 600 === 0 || !R.length && tick % 100 === 0)) for (const n of ways(grid)) if (!R.some(r => r.a === n.a && r.b === n.b)) R.push(n);
  if (!R.length) { if (grid.brook) brookSystem(grid, w, tick); return; }
  for (const r of R) {
    const ok = flood && [r.a, r.b].every(k => fresh(grid.lakes[k]) && grid.lakes[k].level > FULL - 3) && r.path.slice(1, -1).every(i => grid.passable(i % grid.w, (i / grid.w) | 0, false));
    r.w = Math.max(0, Math.min(1, r.w + (ok ? 20 / 500 : -20 / 1500)));   // sube en un rato y tarda más en irse
  }
  grid.rills = R.filter(r => r.w > 0);
  brookSystem(grid, w, tick);                                             // se lleva las plantas y rompe las madrigueras que tapa (brook.js)
}

// ¿Este pez se va por la crecida? Lo piensa cada tanto, mientras nada (pond-life.js). true: salió.
export function leaves(grid, rng, c, tick, L, P) {
  if (L.sea || !grid.rills?.length || c.bx != null || (c.sz ?? 1) < 0.35 || tick - (c.crossAt ?? -1e9) < TPD) return false;
  let best = null, bd = SENSE;                                           // siente la corriente desde unas casillas
  for (const r of grid.rills) {
    if (r.w < OPEN || (r.a !== L.id && r.b !== L.id)) continue;
    const i = r.path[r.a === L.id ? 0 : r.path.length - 1], d = Math.hypot(i % grid.w + 0.5 - c.x, ((i / grid.w) | 0) + 0.5 - c.y);
    if (d < bd) { bd = d; best = r; }
  }
  if (!best) return false;
  const pals = P?.fish.filter(o => o !== c && o.s === 'ford' && o.sp === c.sp && Math.hypot(o.x - c.x, o.y - c.y) < 4).length ?? 0;
  const want = Math.max(0, 0.6 - (c.vf ?? 0.6)) * 1.6 + (P && P.fish.length > fishCap(L) * 1.1 ? 0.25 : 0) + 0.02 * (c.mi?.[1] ?? 0.5) + ((c.vf ?? 1) < 0.75 ? Math.min(0.4, pals * 0.2) : 0);   // el que está bien donde está, casi nunca
  if (rng() > want * 0.6) return false;
  c.s = 'ford'; c.prey = null; c.ri = keyOf(best); c.rd = best.a === L.id ? 1 : -1; c.rk = c.rd > 0 ? 0 : best.path.length - 1; c.t = 0;
  return true;
}

// Un paso del cruce. swim: nadar adentro del lago (de pond-life.js).
export function fordStep(grid, c, tick, L, swim, wet) {
  const r = grid.rills?.find(q => keyOf(q) === c.ri), W = grid.w, end = r && (c.rd > 0 ? r.path.length - 1 : 0), first = r && c.rk === (c.rd > 0 ? 0 : r.path.length - 1);
  if (!r || r.w < 0.12 || (first && r.w < OPEN)) { c.s = first || wet(L, c.x, c.y) ? 'swim' : 'flop'; c.t = 0; if (c.s === 'flop') tally(grid, 'pezVarado'); else c.ri = null; return; }   // se fue el agua
  const i = r.path[c.rk], tx = i % W + 0.5, ty = ((i / W) | 0) + 0.5, d = Math.hypot(tx - c.x, ty - c.y);
  if (first) { if (swim(grid, L, c, tx, ty, 0.025) || d < 0.4 || ++c.t > 400) { if (d < 1.2) c.rk += c.rd; else { c.s = 'swim'; c.ri = null; } } return; }
  const to = grid.lakes[c.rd > 0 ? r.b : r.a];
  if (c.rk === end && wet(to, c.x, c.y)) { c.fromL = L.id; c.L = to.id; c.s = 'swim'; c.t = 0; c.ri = null; c.crossAt = tick; c.tx = tx; c.ty = ty; tally(grid, 'pezCruza'); return; }
  if (d < 0.3 && c.rk !== end) { c.rk += c.rd; return; }
  const hx = (c.hx ?? 1) + ((tx - c.x) / (d || 1) - (c.hx ?? 1)) * 0.12, hy = (c.hy ?? 0) + ((ty - c.y) / (d || 1) - (c.hy ?? 0)) * 0.12, h = Math.hypot(hx, hy) || 1;
  c.hx = hx / h; c.hy = hy / h; c.face = c.hx >= 0 ? 1 : -1; c.sv = 0.02 + 0.008 * Math.sin(tick / 6 + (c.ph ?? 0));   // a coletazos: hay poca agua
  c.x += (tx - c.x) / (d || 1) * c.sv; c.y += (ty - c.y) / (d || 1) * c.sv;
}
export function fordText(grid, c) {
  if (c.s !== 'ford') return null;
  const r = grid.rills?.find(q => keyOf(q) === c.ri), to = r && grid.lakes[c.rd > 0 ? r.b : r.a]; return to ? `cruzando al ${to.name} por donde desbordó el agua` : 'cruzando por donde desbordó el agua';
}
export const cameText = (grid, c) => (c.fromL != null && grid.lakes?.[c.fromL] ? ` · Llegó nadando del ${grid.lakes[c.fromL].name} en una crecida` : '');

// ---- los huevos que viajan en un pato ----
export function swallowRoe(d, roe, tick, rng) {
  if (roe.sp || rng() > 0.25) return;                                     // solo se probó con carpas: a casi todos los digiere
  d.roeIn = d.L; d.roeAt = tick; Object.defineProperty(d, 'roePar', { value: roe.par, writable: true, configurable: true, enumerable: false });
}
export function dropRoe(grid, d, L, tick) {
  if (d.roeIn == null) return;
  if (tick - d.roeAt > HOLD) { d.roeIn = null; return; }
  if (L.sea || L.id === d.roeIn || L.fishMax < 1 || L.level < 5 || d.z > 0.05 || d.s === 'fly') return;
  ((grid.critterState.roe ??= {})[L.id] ??= []).push({ x: d.x, y: d.y, at: tick, sp: 0, n: 3, n0: 3, par: d.roePar ?? null });
  d.roeIn = null; tally(grid, 'patoLlevaHuevos');
}

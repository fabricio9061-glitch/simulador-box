// El refugio provisional del que no tiene casa (lo pidió el dueño el 2 ene): un techito de ramas y hojas para uno o dos, y sus hijos chicos. Lo arma la tarea LeanTo (ai/jobs/lean-to-jobs.js).
// · No es una casa: no está en village.huts ni da camas. El pueblo sigue contando a esa persona sin casa, y le levanta una igual que antes.
// · En la vida real se hace en un rato con lo que hay en el suelo: una vara larga, costillas de ramas y hojas encima, en un lugar seco. Aguanta unos días y hay que ponerle hojas nuevas
//   (wildernessawareness.org/articles/how-to-build-a-survival-shelter, wildernesscollege.com/debris-hut.html). Cuánto dura y cuánto abriga lo decidimos nosotros.
// · Si en ese lugar va una obra, el refugio se saca: nunca le quita el lugar a una casa.
// Structure: { kind: 'leanto', make (raza, o nada), by: quién lo armó, who: [los que duermen ahí], done: 0 a 1, until: cuándo se viene abajo, made, owners: [] }. Brain.lean: el suyo.
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { BUILD, bigKind } from './build.js';
import { plannedBox, roomToBuild } from './build-room.js?v=933';
import { drawnBox } from './drawn-room.js';
import { childrenOf, nameOf } from './family.js';
import { ringOf } from './fire-ring.js';
import { coldAt, coldFor } from './frost.js';
import { iceTown } from './ice-folk.js?v=933';
import { frail, mateHere } from './make-room.js?v=933';
import { onRoad } from './on-road.js';
import { opinion } from './social.js';
import { canPile } from './stockpile.js';
import { nearWater } from './waterline.js';

export const LASTS = 4 * DAY, WORN = DAY;                                 // cuánto aguanta, y cuándo ya conviene ponerle hojas nuevas
export const ROOM = 2, LEAN = [-1, 1, -1, 0];
const ONE = [0, 0, 0, 0];
export const leanName = st => (st.make === 'dwarf' ? 'Refugio de piedras' : st.make === 'alien' ? 'Refugio de tierra derretida' : st.make === 'orc' ? 'Refugio de cueros' : 'Refugio de ramas');
export const grown = (w, e) => lifeStage(w, e) !== 'young';
export const homeless = (w, e) => { const h = w.get(e, 'Home'); return !!h && (h.hut == null || !w.has(h.hut, 'Structure')); };
const stOf = (w, h) => (h != null && w.has(h, 'Structure') && w.get(h, 'Structure').kind === 'leanto' ? w.get(h, 'Structure') : null);
// Su refugio, terminado o a medio hacer. null: no tiene.
export function leanOf(w, e, half = false) {
  const b = w.get(e, 'Brain'), st = stOf(w, b?.lean); if (!st || !st.who.includes(e)) return null;
  return half || st.done >= 1 ? b.lean : null;
}
export const leanLeft = (st, tick) => Math.max(0, Math.min(1, (st.until - tick) / LASTS));
const adults = (w, st) => st.who.filter(o => w.has(o, 'Brain') && grown(w, o)).length;
const away = (w, e, v) => { const b = w.get(e, 'Brain'), p = w.get(e, 'Position'); return !!b.captive || !!b.borne || b.canoe != null || b.job?.type === 'FishBoat' || onRoad(w, e) || !!v.trek?.members?.includes(e) || !v.center || Math.hypot(p.x - v.center[0], p.y - v.center[1]) > 32; };
// ¿Puede andar juntando ramas? Un chico, un herido, un enfermo o una embarazada piden que los ayuden.
export const able = (w, e) => grown(w, e) && !frail(w, e);

// ---- las ganas de tener uno ----
// Sale de cómo es: el activo y el precavido se lo hacen enseguida, el vago duerme al lado de la fogata. Con lluvia, frío o alguien a cargo, se apuran todos. 0: no se toma el trabajo.
export function wantsLean(w, grid, e) {
  const m = mindOf(w, e), kids = childrenOf(w, e).some(c => w.has(c, 'Brain') && !grown(w, c) && homeless(w, c)), p = mateHere(w, e);
  const k = 0.6 * m.active + 0.3 * m.nervous + 0.1 * (1 - m.bold) + (coldFor(w, grid, e) ? 0.4 : grid.weather === 'rain' ? 0.25 : 0) + (kids ? 0.25 : 0) + (p != null && homeless(w, p) && frail(w, p) ? 0.25 : 0) + (lifeStage(w, e) === 'old' ? 0.08 : 0);
  return k < 0.42 ? 0 : Math.min(1, k);
}

// ---- dónde ----
// Seco, lejos del agua y del fuego, cerca del pueblo y sin nada en el medio. Los elfos lo quieren entre los árboles.
// keep: el que ya había elegido; si todavía sirve, es ese.
export function leanSpot(w, grid, v, e, race = null, keep = null) {
  const [cx, cy] = v.center, p = w.get(e, 'Position'), W = grid.w, L = [], fires = [], near = [];
  for (const o of w.query('Structure', 'Position')) { const st = w.get(o, 'Structure'), q = w.get(o, 'Position'), r = st.lit || ['camp', 'plaza', 'stash', 'storage'].includes(st.kind) || st.hearth ? ringOf(grid, st, q) : null; if (r) fires.push([r.x, r.y]); if (st.kind === 'leanto') near.push([q.x, q.y]); }
  for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'LeanTo' && j.at && j.h == null) near.push([j.at[0] + 0.5, j.at[1] + 0.5]); }   // el lugar que ya eligió otro: iban todos al mismo
  for (let dy = -23; dy <= 23; dy++) for (let dx = -23; dx <= 23; dx++) {
    const x = cx + dx, y = cy + dy, d = Math.hypot(dx, dy); if (keep && (x !== keep[0] || y !== keep[1])) continue; if (d < 5 || d > 23 || !grid.inside(x - 2, y - 2) || !grid.inside(x + 2, y + 2)) continue;
    let ok = true, trees = 0;
    for (let b = -1; b <= 2 && ok; b++) for (let a = -1; a <= 1 && ok; a++) { const j = (y + b) * W + x + a; if (grid.tree[j] || grid.treeCutUntil?.[j] || (b < 2 && (!canPile(grid, x + a, y + b) || grid.ore?.[j] || grid.rocky?.[j] || grid.fire?.[j]))) ok = false; }
    if (!ok || nearWater(grid, x, y, 2)) continue;
    if (near.some(q => Math.abs(q[0] - x - 0.5) < 4 && Math.abs(q[1] - y - 0.5) < 3) || fires.some(q => Math.hypot(q[0] - x - 0.5, q[1] - y) < 4)) continue;
    if (race === 'elf') for (const [a, b] of [[-3, 0], [3, 0], [-2, -2], [2, -2], [0, -3], [-3, -2], [3, -2]]) if (grid.tree[(y + b) * W + x + a]) trees++;
    L.push([d * 0.4 + Math.hypot(p.x - x, p.y - y) * 0.6 + (coldAt(grid, x, y) ? 12 : 0) + (d < 8 ? (8 - d) * 1.5 : 0) - Math.min(3, trees) * 2.5, x, y]);
  }
  L.sort((a, b) => a[0] - b[0]);
  for (const [, x, y] of L.slice(0, 60)) if (roomToBuild(grid, x, y, [-1, 1, -1, 1], w)) return [x, y];
  return keep ? leanSpot(w, grid, v, e, race) : null;
}

// ---- hacerlo, entrar y sacarlo ----
export function beginLean(w, grid, v, e, [x, y], race, tick, who = [e]) {
  const h = w.create(); w.add(h, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  const st = { kind: 'leanto', name: '', ...(race && { make: race }), by: e, who: [], done: 0, made: tick, until: tick + DAY, owners: [], beds: 0, village: v.id ?? 0 }; st.name = leanName(st);
  w.add(h, 'Structure', st); grid.buildVersion++; for (const o of who) moveInLean(w, h, o); return h;
}
export function moveInLean(w, h, e) {
  const st = stOf(w, h), b = w.get(e, 'Brain'); if (!st || !b || st.who.includes(e)) return false;
  const old = stOf(w, b.lean); if (old) old.who = old.who.filter(o => o !== e); st.who.push(e); b.lean = h; return true;
}
export function dropLean(w, grid, h, puff = true) {
  const st = stOf(w, h); if (!st) return; const p = w.get(h, 'Position');
  for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.lean === h) b.lean = undefined; if (b.inside && b.job?.hut === h) { b.inside = b.asleep = false; b.nextThink = 0; } }
  if (puff) for (let k = 0; k < 3; k++) burst(p.x - 0.8 + k * 0.8, p.y - 0.3, k % 2 ? 'dust' : 'wood');
  w.destroy(h); grid.buildVersion++;
}
// Donde cae el dibujo de otra construcción, o una obra marcada, el refugio se va. Lo llama noOverlap antes de mirar qué se encima con qué.
export function clearLeans(grid, w) {
  const L = [...w.query('Structure', 'Position')].filter(h => w.get(h, 'Structure').kind === 'leanto'); if (!L.length) return;
  const at = h => { const p = w.get(h, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; }, hit = ([x, y], [X, Y], b) => x + LEAN[0] <= X + b[1] && X + b[0] <= x + LEAN[1] && y + LEAN[2] <= Y + b[3] && Y + b[2] <= y + LEAN[3];
  const all = []; for (const o of w.query('Structure', 'Position')) { const st = w.get(o, 'Structure'); if (!st.loose && st.cave == null && st.kind !== 'ruin' && st.kind !== 'leanto') all.push([at(o), drawnBox(st)]); }
  for (const i of grid.planList ?? []) { const k = grid.plan[i]; all.push([[i % grid.w, (i / grid.w) | 0], bigKind(k) ? plannedBox(k) : ONE]); }
  for (const h of L) { const q = at(h); if (all.some(([o, b]) => hit(q, o, b))) dropLean(w, grid, h); else for (let a = -1; a <= 1; a++) { const i = q[1] * grid.w + q[0] + a; if (grid.built[i] || grid.farm[i]) { dropLean(w, grid, h); break; } } }
}

// A quién le hacen lugar: la pareja y los hijos chicos, siempre; si queda un lado, alguien que quieren o que no está bien.
function invite(w, h, st, L) {
  const host = st.who.find(o => grown(w, o)) ?? st.who[0]; if (host == null) return;
  const p = mateHere(w, host), free = o => L.includes(o) && !st.who.includes(o);
  if (p != null && free(p) && adults(w, st) < ROOM && leanOf(w, p, true) == null) moveInLean(w, h, p);
  for (const a of [...st.who]) for (const c of childrenOf(w, a)) if (free(c) && !grown(w, c)) moveInLean(w, h, c);
  if (adults(w, st) >= ROOM || (p != null && free(p))) return;
  let best = null, top = 0.35; for (const o of L) { if (!free(o) || leanOf(w, o, true) != null || mateHere(w, o) != null || !grown(w, o)) continue; const k = (opinion(w, host, o) + opinion(w, o, host)) / 2 + (frail(w, o) ? 0.3 : 0); if (k > top) { top = k; best = o; } }
  if (best != null) moveInLean(w, h, best);
}
// Cada tanto: lo que se gasta, el que ya tiene casa, el que se suma y quién ayuda al que no puede hacérselo.
export function leanSystem(w, grid, towns, tick, clock) {
  if (tick % 50) return;
  const wet = grid.weather === 'rain' ? 75 : 0;                            // con lluvia se gasta más del doble
  const bare = new Map(); for (const e of w.query('Person', 'Home', 'Brain', 'Health')) if (homeless(w, e) && !w.get(e, 'Brain').captive && !w.has(e, 'Carcass')) { const id = w.get(e, 'Home').village ?? 0; bare.get(id)?.push(e) ?? bare.set(id, [e]); }
  for (const h of [...w.query('Structure', 'Position')]) {
    const st = stOf(w, h); if (!st) continue; const L = bare.get(st.village ?? 0) ?? [], p = w.get(h, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y);
    st.until -= wet; if (tick >= st.until || !grid.passable(x, y, false)) { dropLean(w, grid, h); continue; }   // se vino abajo, o llegó el agua
    st.who = st.who.filter(o => L.includes(o) && w.get(o, 'Brain').lean === h); if (st.done < 1) continue;
    if (!st.who.length) { const o = L.find(o => leanOf(w, o, true) == null && grown(w, o)); if (o != null) moveInLean(w, h, o); else if (tick - (st.left ??= tick) > DAY) dropLean(w, grid, h); }   // lo dejaron: lo aprovecha otro, o a los días no queda nada
    if (st.who.length) { st.left = undefined; invite(w, h, st, L); }
  }
  if (tick % 200 || clock.hour < 14 || clock.hour > 20.5) return;
  for (const v of towns) for (const e of bare.get(v.id ?? 0) ?? []) {        // el que no puede, pide ayuda: va el que más lo quiere o el más dado
    if (able(w, e) || leanOf(w, e, true) != null || iceTown(grid, v) || housing(grid, v) && clock.hour < 17.5 || away(w, e, v) || [...w.query('Person', 'Brain')].some(o => w.get(o, 'Brain').leanFor?.e === e && tick < w.get(o, 'Brain').leanFor.until)) continue;
    const mom = !grown(w, e) && ['mother', 'father'].map(k => w.get(e, 'Family')?.[k]).find(o => o != null && w.has(o, 'Home') && !w.has(o, 'Carcass')); if (mom != null && mom !== false && able(w, mom)) continue;   // el chico va con los suyos
    let best = null, top = 0.35; for (const o of w.query('Person', 'Home', 'Brain')) { if (o === e || (w.get(o, 'Home').village ?? 0) !== (v.id ?? 0) || !able(w, o) || away(w, o, v) || w.get(o, 'Needs').hunger < 0.35) continue; const m = mindOf(w, o), k = opinion(w, o, e) + 0.5 * m.social + 0.15 * m.active + (homeless(w, o) ? 0.1 : 0); if (k > top) { top = k; best = o; } }
    if (best != null) w.get(best, 'Brain').leanFor = { e, until: tick + DAY / 3 };
  }
}

// ¿Hay una casa marcada? Mientras haya luz, primero la casa: el refugio se hace al anochecer.
const housing = (grid, v) => (grid.planList ?? []).some(i => grid.plan[i] === BUILD.HUT && (grid.planOwner?.[i] ?? 0) === (v.id ?? 0));
// Qué haría ahora con esto: { k: 'make' | 'fix' | 'undo', h?, e? } o null.
export function leanTask(ctx, e) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), hour = ctx.clock.hour; if (!v?.center || v.evac || v.move || !grown(w, e) || away(w, e, v)) return null;
  const mine = stOf(w, b.lean);
  if (!homeless(w, e)) {                                                   // ya tiene casa: lo desarma y aprovecha las ramas
    if (mine && mine.by === e && !mine.who.some(o => o !== e && w.has(o, 'Brain') && homeless(w, o)) && hour > 7 && hour < 19) return { k: 'undo', h: b.lean };
  }
  const H = b.leanFor; if (H && (tick >= H.until || !w.has(H.e, 'Brain') || !homeless(w, H.e) || leanOf(w, H.e) != null)) b.leanFor = undefined; else if (H && able(w, e) && hour > 14 && hour < 22) return { k: 'make', e: H.e, h: stOf(w, w.get(H.e, 'Brain').lean) ? w.get(H.e, 'Brain').lean : null };
  if (!homeless(w, e) || iceTown(grid, v) || !able(w, e)) return null;
  const half = mine && mine.who.includes(e) ? mine : null, early = housing(grid, v) ? 18 : half?.done < 1 || grid.weather === 'rain' || coldFor(w, grid, e) ? 14 : 16;
  if (hour < early && !(half?.done < 1 && hour < 1) || hour > 22 && !(half?.done < 1)) return null;
  if (half && half.done >= 1) return half.until - tick < WORN ? { k: 'fix', h: b.lean } : null;
  const p = mateHere(w, e), P = p != null && homeless(w, p) ? leanOf(w, p, true) : null; if (P != null && !half) return w.get(P, 'Structure').done < 1 ? { k: 'make', h: P, e: p } : null;   // su pareja ya lo está haciendo: lo terminan entre los dos
  if (!half && w.get(v.storage, 'Structure')?.kind === 'stash' && hour < 17) return null;   // recién llegados: primero el campamento, que es de todos
  return { k: 'make', h: half ? b.lean : null, e };
}
export function leanScores(ctx, e, S) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), on = b.job?.type === 'LeanTo';
  if (b.lean == null && !b.leanFor && !homeless(w, e)) return;
  if (S.Flee > 0 || S.FleeFire > 0 || S.Hide > 0 || S.Evacuate > 0 || S.Settle > 0 || tick < (b.cooldown?.LeanTo ?? 0) || n.hunger < 0.3 || (n.thirst ?? 1) < 0.25 || n.sleep < 0.06) return;
  if ((b.job?.type === 'Build' || b.job?.type === 'LendHand') && ctx.clock.hour < 20 && grid.weather !== 'rain') return;   // el que está levantando una casa termina lo que tiene en las manos
  const T = leanTask(ctx, e); if (!T) return;
  if (T.k === 'undo') { S.LeanTo = on ? 0.9 : 0.55; return; }
  const k = T.e != null && T.e !== e ? 0.8 : T.h != null && T.k === 'make' ? 0.8 : wantsLean(w, grid, e); if (k) S.LeanTo = 1.05 + 0.35 * k;
}
export const tellLean = (w, v, e, st, tick) => {
  const day = Math.floor(tick / DAY) + 1, for1 = st.who.find(o => o !== e), helped = !st.who.includes(e) && st.who.length; if (!helped && v.leanDay != null && day - v.leanDay < 2) return; if (!helped) v.leanDay = day;   // no llenar el diario con cada uno
  (v.log ??= []).push({ day, text: helped ? `${nameOf(w, e)} le armó un refugio a ${nameOf(w, st.who[0])}, que no podía hacérselo` : `${nameOf(w, e)} se armó un refugio ${for1 != null ? `y duerme ahí con ${nameOf(w, for1)}` : 'para no dormir en el piso'}, hasta tener casa` });
};

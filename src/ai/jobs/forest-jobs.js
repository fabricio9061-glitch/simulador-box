// Cuidar el monte: arrancar los tocones de lo talado y plantar árboles nuevos. Lo pidió el dueño (31 dic): que alguna raza saque los tocones después de cortar, y
// que algunos se preocupen por el ambiente y planten.
// · Nadie está obligado: sale de cómo es cada uno (`care`) y de lo que ve alrededor de su pueblo (`woodsOf`). Donde el monte sigue en pie, a casi nadie se le ocurre.
// · Los enanos son los que arrancan tocones: van detrás de lo que talan y se llevan la raíz, que arde bien. Plantar, plantan poco.
// · La gente, los aliens y los neandertales: el que se preocupa arranca alguno y planta otro árbol al lado, de los que hay por ahí. A los orcos les da lo mismo, salvo a alguno.
// · Los elfos ya hacen lo suyo: no talan, cuidan los tocones ajenos para que rebroten y plantan su árbol (elf-jobs.js).
// · Sin un árbol en pie cerca no hay semillas para plantar.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { hash } from '../../core/rng.js';
import { clamp } from '../../core/math.js';
import { burst } from '../../core/fx.js';
import { mindOf } from '../mind.js';
import { feel } from '../../world/feelings.js';
import { lifeStage } from '../../entities/spawn.js';
import { put, total } from '../../entities/inventory.js';
import { plantSpot, plantTree, ROT_TICKS, leaveGap } from '../../world/trees.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;

const RING = 14, SOME = 6, RACE = { human: 0.42, alien: 0.45, neander: 0.3, dwarf: 0.22, orc: 0.05 };
const raceOf = (w, e) => w.get(e, 'Person')?.race ?? 'human';
// Cuánto le importa el monte, de 0 a 1: el curioso se fija más, y al que se preocupa por todo le quita el sueño. Lo demás es suyo y no cambia.
export function care(w, e) { const m = mindOf(w, e), r = RACE[raceOf(w, e)]; return r == null ? 0 : clamp(r + (m.curious - 0.5) * 0.35 + (m.nervous - 0.5) * 0.25 + (m.social - 0.5) * 0.15 + (hash(e, 17, 613) - 0.5) * 0.5, 0, 1); }
// Lo que se ve alrededor del pueblo: árboles, brotes y tocones, y qué tan pelado está (0 a 1). Se vuelve a mirar cada tanto.
export function woodsOf(grid, v, tick) {
  if (v.woods && tick - v.woods.at < 600 && tick >= v.woods.at) return v.woods;
  const [cx, cy] = v.center, R = (v.coreR ?? 10) + RING, W = grid.w, q = { at: tick, trees: 0, young: 0, stumps: [], bare: 0 };
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(grid.h - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, cx + R); x++) {
    if (Math.hypot(x - cx, y - cy) > R) continue; const i = y * W + x, left = grid.treeCutUntil[i] - tick;
    if (grid.tree[i]) q.trees++; else if (left > ROT_TICKS) { if (!grid.built[i] && !grid.farm[i] && !grid.blocked[i] && !grid.snag?.[i]) q.stumps.push(i); } else if (left > 0) q.young++;
  }
  q.bare = clamp(1 - (q.trees + q.young) / 90, 0, 1) * 0.6 + clamp(q.stumps.length / (q.trees + q.young + 1), 0, 1) * 0.4; return v.woods = q;
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export function forestScores(ctx, e, S) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), job = b.job?.type, race = raceOf(w, e);
  if (job === 'Woodland') { S.Woodland = b.job.phase === 'plant' ? 0.6 : 0.5; return; }
  if (!v?.center || RACE[race] == null || v.ice || (tick < (b.woodAt ?? 0) && !b.felled) || tick < (b.cooldown?.Woodland ?? 0) || lifeStage(w, e) === 'young' || ctx.clock.hour < 6.5 || ctx.clock.hour > 18.5) return;
  const n = w.get(e, 'Needs'), inv = w.get(e, 'Inventory'); if (n.hunger < 0.45 || n.energy < 0.35 || (n.thirst ?? 1) < 0.35 || !inv || total(inv) >= inv.cap) return; if (b.felled && tick - b.felled.at >= TPD / 4) { b.felled = null; return; }
  const q = woodsOf(grid, v, tick), k = care(w, e), mine = race === 'dwarf' && b.felled && tick - b.felled.at < TPD / 4 && grid.treeCutUntil[b.felled.i] - tick > ROT_TICKS, roots = mine ? 0.72 : race === 'dwarf' && q.stumps.length ? 0.4 : 0, love = k > 0.35 && (q.stumps.length || q.bare > 0.3) ? 0.16 + k * 0.28 + q.bare * 0.3 * k : 0;
  // el tocón que acaba de dejar no lo deja para después
  const s = Math.max(roots, love); if (s > 0) S.Woodland = mine ? s : Math.min(0.5, s);
}
const taken = (w, e, i) => [...w.query('Person', 'Brain')].some(o => o !== e && w.get(o, 'Brain').job?.type === 'Woodland' && w.get(o, 'Brain').job.tile === i);
const go = (ctx, e, i) => goTo(ctx, e, i % ctx.grid.w, (i / ctx.grid.w) | 0, { adjacent: true, maxNodes: 5000 });
// Va a plantar uno, al lado del tocón que sacó o en el claro más a mano. Devuelve si encontró lugar.
function toPlant(ctx, e, job) {
  const { w, grid, village: v, rng } = ctx; if (woodsOf(grid, v, ctx.tick).trees < 1) return false;
  let i = -1, bd = 1e9; const p = w.get(e, 'Position'); for (let k = 0; k < 3; k++) { const j = plantSpot(grid, v, rng); if (j < 0) continue; const d = Math.hypot(j % grid.w - p.x, ((j / grid.w) | 0) - p.y); if (d < bd) { bd = d; i = j; } }
  if (i < 0) return false; job.phase = 'plant'; job.tile = i; job.left = 60; job.act = null; job.label = 'Yendo a plantar un árbol'; return go(ctx, e, i);
}
export const FOREST_JOBS = {
  Woodland: {
    label: 'Cuidando el monte',
    start(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), k = care(w, e), dwarf = raceOf(w, e) === 'dwarf'; job.t = 0; job.ok = false; b.woodAt = tick + TPD / 6; if (!v?.center) return;
      const own = b.felled?.i, L = woodsOf(grid, v, tick).stumps.filter(i => grid.treeCutUntil[i] - tick > ROT_TICKS && !(grid.usedUntil[i] > tick) && !grid.stumpReserved?.has(i) && !taken(w, e, i)).map(i => [Math.hypot(i % grid.w - p.x, ((i / grid.w) | 0) - p.y), i]).sort((a, c) => a[0] - c[0]).slice(0, 3); if (own != null && dwarf && grid.treeCutUntil[own] - tick > ROT_TICKS) L.unshift([0, own]);
      for (const [, i] of L) if (go(ctx, e, i)) { job.phase = 'dig'; job.tile = i; job.left = dwarf ? 70 : 110; job.label = 'Yendo a arrancar un tocón'; job.ok = true; b.felled = null; return; }
      b.felled = null; if (k > 0.35) job.ok = toPlant(ctx, e, job);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || !v || ++job.t > 3500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const i = job.tile, x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.6, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), k = care(w, e); if (Math.hypot(p.x - x, p.y - y) > 2.6) return 'FAIL'; if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1;
      if (job.phase === 'dig') {
        if (grid.tree[i] || !(grid.treeCutUntil[i] - tick > ROT_TICKS)) return 'FAIL';   // ya no está
        job.label = 'Arrancando un tocón'; if (job.left % 18 === 0) burst(x, y, job.left % 36 ? 'soil' : 'wood', rng); if (--job.left > 0) return 'RUNNING';
        leaveGap(grid, i, tick); put(w.get(e, 'Inventory'), 'wood', 1); if (v.woods) v.woods.stumps = v.woods.stumps.filter(j => j !== i); const E = grid.eth ??= {}; E.arrancaTocon = (E.arrancaTocon ?? 0) + 1; v.stumpsOut = (v.stumpsOut ?? 0) + 1;
        if (k > 0.35 && toPlant(ctx, e, job)) return 'RUNNING'; b.woodAt = tick + Math.round(TPD * (raceOf(w, e) === 'dwarf' ? 0.12 : 0.9 - 0.5 * k)); return 'DONE';
      }
      if (grid.tree[i] || grid.treeCutUntil[i] || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i]) return 'FAIL';
      job.act = 'pat'; job.label = 'Plantando un árbol'; if (job.left % 25 === 0) burst(x, y, 'soil', rng); if (--job.left > 0) return 'RUNNING';
      plantTree(grid, i, tick, rng); burst(x, y, 'leaf', rng); feel(w, e, 'alegria', 'plantó un árbol', tick, TPD / 8); const E = grid.eth ??= {}; E.plantaArbol = (E.plantaArbol ?? 0) + 1; b.grove = (b.grove ?? 0) + 1; v.greened = (v.greened ?? 0) + 1;
      if (v.greened === 1 || v.greened % 15 === 0) (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: v.greened === 1 ? `${cap(w.get(e, 'Person').name ?? 'alguien')} plantó un árbol: le preocupa el monte` : `Ya plantaron ${v.greened} árboles alrededor` });
      b.woodAt = tick + Math.round(TPD * (0.9 - 0.5 * k)); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },
};
// Lo que piensa mientras lo hace, o cuando ve el monte pelado.
export function forestThought(w, e, tick, v) {
  const b = w.get(e, 'Brain'), j = b?.job; if (j?.type !== 'Woodland') return '';
  if (j.phase === 'plant') return (b.grove ?? 0) > SOME ? 'Este también va a dar sombra. No sé si a mí, pero a alguien.' : 'Si sacamos y no ponemos, un día no queda nada.';
  return raceOf(w, e) === 'dwarf' ? 'Lo que se empieza se termina: también la raíz.' : 'Ese tocón ya no va a dar nada. Mejor dejo el lugar limpio.';
}

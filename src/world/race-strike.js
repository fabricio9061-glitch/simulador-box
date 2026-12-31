// Cómo pelean los guerreros de las razas en el mundo con sus armas (data/race-arms.js). Lo de cerca es de todos (melee.js); acá está lo que tienen de propio: la ballesta y el
// rayo pegan de lejos, el martillo pasa a través del escudo y la guja alcanza a los que están al lado.
import { burst, floatText } from '../core/fx.js';
import { RACE_ARMS } from '../data/race-arms.js?v=851';
import { mindOf } from '../ai/mind.js';
import { aim, bowOdds, shotLands } from './bow.js?v=851';
import { guardHit } from './shield.js';
import { hooks } from './mad.js';
import { jolt } from './melee.js?v=851';

export const raceArmOf = (w, e) => RACE_ARMS[w.get(e, 'Soldier')?.weapon] ?? null;
// ¿Hay algo en el medio (un tronco, una casa, una muralla)? Las casillas de los dos no cuentan.
function losWalk(grid, p, q) {
  const n = Math.ceil(gap(p, q) / 0.4), at = (x, y) => Math.floor(y) * grid.w + Math.floor(x), a = at(p.x, p.y), b = at(q.x, q.y);
  for (let k = 1; k < n; k++) { const i = at(p.x + (q.x - p.x) * k / n, p.y + (q.y - p.y) * k / n); if (i !== a && i !== b && (grid.blocked[i] || grid.tree[i])) return false; }
  return true;
}
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), RAY = { long: 22, rest: 34 };

// Un tic de pelea de lejos contra x. null: no es lo suyo (o lo tiene encima, o está lejos): que se le arrime; 0: está en eso; más de 0: le dio, y cuánto pesa ese golpe.
export function volley(ctx, e, x, job) {
  const { w, grid, tick, rng } = ctx, A = raceArmOf(w, e), s = w.get(e, 'Soldier'); if (!A?.far || !w.has(x, 'Position')) return null;
  const p = w.get(e, 'Position'), q = w.get(x, 'Position'), d = gap(p, q), m = w.get(e, 'Mover'), still = () => { m.path.length = 0; m.vx = m.vy = 0; m.run = false; p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
  if (A.beam) {
    if (job.ray != null) {
      if (tick > job.ray + RAY.long || d > A.far + 1 || !losWalk(grid, p, q)) { job.ray = null; job.act = null; job.rayAt = tick + RAY.rest + Math.floor(rng() * 12); return 0; }
      still(); job.act = 'beam'; if (tick < job.ray + 4) return 0;
      (grid.rays ??= []).push({ at: tick, x0: p.x + p.face * 0.42, y0: p.y - 0.18, x1: q.x + Math.sin(tick * 0.7) * 0.06, y1: q.y - 0.16, color: w.get(e, 'Genes')?.lamp ?? '#7ff0e0' });
      if ((tick - job.ray) % 6) return 0; burst(q.x, q.y - 0.2, 'spark', rng); return 0.45;
    }
    if (d > A.far || !losWalk(grid, p, q)) return null; still(); job.act = null; if (tick >= (job.rayAt ?? 0)) job.ray = tick; return 0;   // entre rayo y rayo junta luz, sin arrimarse
  }
  if (job.shot) { const r = shotLands(ctx, e, job, q.x, q.y, { arrows: s.bolts ?? 0, uses: 9 }); if (r == null) return 0; s.bolts = Math.max(0, (s.bolts ?? 0) - 1); job.cranked = tick + A.load; return r ? 1.7 : 0; }
  if (!(s.bolts > 0) || d > A.far || d < A.near || !losWalk(grid, p, q)) return null;
  still(); if (tick < (job.cranked ?? 0)) { job.act = 'crank'; job.aimAt = tick; return 0; }
  aim(ctx, e, job, q.x, q.y, rng() < bowOdds(0.62 + Math.min(0.2, (s.xp ?? 0) / 400) + 0.08 * (1 - mindOf(w, e).nervous), d)); return 0;
}
// Cuánto le llega de verdad: el martillo aplasta aunque el otro ponga el escudo.
export const smashed = (w, e, dmg, got) => (raceArmOf(w, e)?.smash ? Math.max(got, dmg * 0.6) : got);
// La guja barre: también les pega, menos, a los enemigos que están al lado del que recibió el golpe.
export function sweep(ctx, e, x, L, dmg) {
  const { w, tick, rng } = ctx, A = raceArmOf(w, e); if (!A?.wide) return; const q = w.get(x, 'Position'), p = w.get(e, 'Position'); let n = A.wide;
  for (const o of L) { if (o === x || n <= 0 || !w.has(o, 'Health') || !w.has(o, 'Position')) continue; const z = w.get(o, 'Position'), h = w.get(o, 'Health'), ob = w.get(o, 'Brain'); if (gap(z, q) > 1 || gap(z, p) > 1.5 || ob?.asleep || ob?.inside || h.hp < h.max * 0.3) continue;
    n--; h.hp -= Math.min(guardHit(w, o, p, dmg * 0.5, tick, rng), Math.max(0, h.hp - 1)); h.cause = w.has(o, 'Person') ? 'guerra' : 'soldados'; jolt(ctx, o, e); hooks.struck?.(w, tick, o, e, dmg * 0.5 / h.max); burst(z.x, z.y - 0.3, 'dust', rng); floatText(z.x, z.y - 0.9, '¡Zas!', '#ffb070'); }
}
// Los rayos duran un solo tic: se dibujan (render/arrows.js) y se borran.
export const raySystem = (grid, tick) => { if (grid.rays?.length) grid.rays = grid.rays.filter(r => r.at >= tick); };

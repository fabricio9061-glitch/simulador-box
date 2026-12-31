// Los mutantes en el agua: vale para todos los que hizo el Mutágeno (los que tienen mutant en SPECIES), también para los que se agreguen.
// Hasta la v663, al que mutaba en el agua (una lagartija nadando) nadie le avisaba que estaba en el agua: quedaba parado encima, y como por ahí no se camina, no se movía más.
// · afloat, cada tick: mira qué tiene abajo. Si es agua, nada; si es tierra, camina. No importa cómo llegó: mutó ahí, lo soltaron, o se abrió una partida de antes con uno trabado.
// · MutantSwim: nada por su cuenta. No se ahoga ni va derecho a la orilla más cercana: furioso, sale donde haya alguien; tranquilo, donde no haya nadie. Y de vez en cuando se mete solo
//   al mar, da una vuelta y sale en otra costa.
// Como los reptiles grandes de verdad: el dragón de Komodo cruza nadando de una isla a otra y la iguana marina nada solo con la cola, las patas pegadas al cuerpo.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { wetAt } from '../world/anywhere.js';
import { seaMeet, seaHunt } from '../world/sea-giant.js';
import { bodyOf, iceMeet, iceMask, iceOn, iceWay } from '../world/ice-meet.js?v=842';
import { foeHitting } from './struck.js?v=842';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';

const BRIDGE = 18, N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], CALM = 0.05, FAST = 0.085, BIG = 150;   // casillas por paso; BIG: un charco más chico que esto no es para darse una vuelta
const at = (w, e) => w.get(e, 'Position'), idx = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
export const isMutant = (w, e) => !!SPECIES[w.get(e, 'Species')?.id]?.mutant;
export const water = (grid, i) => wetAt(grid, i) && grid.built[i] !== BRIDGE;
export const inWater = (w, grid, e) => water(grid, idx(grid, at(w, e).x, at(w, e).y));

export function afloat(w, grid, e, tick) {
  const m = w.get(e, 'Mover'), b = w.get(e, 'Brain'), p = at(w, e); if (!m || !b || m.aloft || m.washed && grid.wave) return;
  const wet = inWater(w, grid, e);
  if (wet) { if (!m.swim || !m.stroke && !b.mad) { m.path.length = 0; m.run = false; b.asleep = b.resting = false; b.nextThink = tick; if (!m.swim) burst(p.x, p.y, 'splash'); } m.stroke = !b.mad; m.swim = b.mad ? Math.min(900, Math.max(1, m.swim)) : 1; m.out = 0; b.crossing = null; }   // stroke: flood.js no lo lleva a la orilla ni lo ahoga. El zombie no elige nada: a él sí lo lleva, y tampoco se ahoga (900)
  else if (m.swim || m.stroke) { m.swim = 0; m.stroke = false; b.nextThink = tick; burst(p.x, p.y, 'splash'); if (!grid.passable(Math.floor(p.x), Math.floor(p.y), false)) m.out = 1; }
  if (wet && !b.mad && !m.aloft) iceMeet(grid, p, bodyOf(w, e), Math.random, e % 2 ? 1 : -1);   // tampoco pasa por encima del hielo que flota
  if (!b.morph && !b.mad) seaMeet(w, grid, e, tick);                       // también parado en la orilla: un bote o una foca que pasa pegada no le queda encima
}

// Hasta dónde llega nadando desde la casilla from, y las costas donde puede salir: [casilla de tierra, la de agua de al lado, cuánto hay que nadar].
// ice: el hielo que esquiva (iceMask).
export function waters(grid, from, ice = null) {
  const W = grid.w, prev = new Int32Array(W * grid.h).fill(-2), d = new Float32Array(W * grid.h), L = [from], shore = new Map(); prev[from] = -1;
  for (const i of L) {
    const x = i % W, y = (i / W) | 0;
    for (const [a, c] of N8) {
      const X = x + a, Y = y + c, j = Y * W + X; if (!grid.inside(X, Y) || X < 2 || Y < 2 || X > W - 3 || Y > grid.h - 3) continue;
      if (!water(grid, j)) { if (!(a && c) && !shore.has(j) && grid.passable(X, Y, false)) shore.set(j, [j, i, d[i]]); continue; }
      if (ice && ice[j] > 0 && ice[j] >= ice[i]) continue;
      if (prev[j] !== -2 || a && c && !(water(grid, y * W + X) && water(grid, Y * W + x))) continue;
      prev[j] = i; d[j] = d[i] + (a && c ? 1.414 : 1); L.push(j);
    }
  }
  return { prev, d, L, shore: [...shore.values()] };
}
export const track = (S, i) => { const P = []; for (; i >= 0; i = S.prev[i]) P.push(i); return P.reverse(); };
export const spot = (grid, i) => ({ x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.5 });
// Quiénes hay, para saber dónde conviene salir.
function others(w, e) { const L = []; for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (o !== e && !w.has(o, 'Carcass') && !w.get(o, 'Mover')?.swim) { const q = at(w, o); L.push([q.x, q.y, w.has(o, 'Person') ? 3 : 1]); } return L; }
function route(ctx, e, job, ice = null) {
  const { w, grid, rng, tick } = ctx, p = at(w, e), from = idx(grid, p.x, p.y), M = memoOf(w.get(e, 'Brain')), n = w.get(e, 'Needs'); if (from < 0 || !water(grid, from)) return false;
  const S = waters(grid, from, ice), hot = tick < (M.wild ?? 0) || (M.rage ?? 0) > 0.34, need = n.hunger < 0.35 || (n.thirst ?? 1) < 0.35 || n.energy < 0.2; job.way = []; job.at = 0;
  if (job.tour && !hot && !need && S.L.length > BIG) { const far = S.L.filter(i => S.d[i] > 9 && S.d[i] < 34), mid = far[Math.floor(rng() * far.length)]; if (mid != null) { job.way = track(S, mid); job.tour = false; job.back = true; job.land = null; return true; } }   // primero, mar adentro
  if (!S.shore.length) { const i = S.L[Math.floor(rng() * S.L.length)]; job.way = track(S, i).slice(0, 60); job.land = null; return job.way.length > 1; }   // no hay tierra: sigue nadando
  const who = need ? [] : others(w, e), step = Math.max(1, Math.floor(S.shore.length / 60)); let best = null, bv = 1e9;
  for (let k = Math.floor(rng() * step); k < S.shore.length; k += step) {
    const [j, , d] = S.shore[k], q = spot(grid, j); let v = d;
    if (hot) { let near = 60; for (const o of who) near = Math.min(near, Math.hypot(o[0] - q.x, o[1] - q.y) - o[2]); v = d * 0.6 + near * 1.5; }
    else if (!need) { let c = 0; for (const o of who) if (Math.abs(o[0] - q.x) < 11 && Math.abs(o[1] - q.y) < 11) c += o[2]; v = Math.abs(d - (job.back ? 30 : 12)) * 0.5 + Math.min(30, c * 3) + rng() * 8; }
    if (v < bv) { bv = v; best = S.shore[k]; }
  }
  if (need) best = S.shore.reduce((a, c) => (c[2] < a[2] ? c : a));
  job.way = [...track(S, best[1]), best[0]]; job.land = best[0]; job.hot = hot; return true;
}
// Le da la vuelta al hielo sin cambiar de destino; si por ahí no se llega, elige otro. Si está encerrado, no le queda otra que abrirse paso.
function detour(ctx, e, job) {
  const { w, grid } = ctx, p = at(w, e), from = idx(grid, p.x, p.y), B = bodyOf(w, e), ice = iceMask(grid, B), S = waters(grid, from, ice), end = job.way[job.way.length - (job.land != null ? 2 : 1)];
  if (end != null && S.prev[end] !== -2) { job.way = track(S, end); if (job.land != null) job.way.push(job.land); job.at = 0; return true; }
  if (S.L.length > 12 && route(ctx, e, job, ice)) return true;
  const b = iceOn(grid, B, p, spot(grid, end ?? from)); if (b) job.ice = { id: b.id, t: 0, n: 0, max: 12 }; return true;
}
export const clear = (grid, p, q) => { const n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) * 2.5); for (let k = 1; k <= n; k++) if (!water(grid, idx(grid, p.x + (q.x - p.x) * k / n, p.y + (q.y - p.y) * k / n))) return false; return true; };

// El que le está pegando está en el agua, y a tiro para meterse a buscarlo.
export const reachWet = (w, grid, e, by) => { const q = typeof by === 'number' ? at(w, by) : by, p = at(w, e); return !!q && water(grid, idx(grid, q.x, q.y)) && Math.hypot(q.x - p.x, q.y - p.y) < 14; };
// El que le pega está en tierra: sale por la costa que le quede más cerca de él.
function ashore(ctx, e, job, q) {
  const { w, grid } = ctx, p = at(w, e), from = idx(grid, p.x, p.y); if (from < 0 || !water(grid, from)) return false;
  const S = waters(grid, from, iceMask(grid, bodyOf(w, e))); let best = null, bv = 7; for (const s of S.shore) { const c = spot(grid, s[0]), v = Math.hypot(c.x - q.x, c.y - q.y) + s[2] * 0.05; if (v < bv) { bv = v; best = s; } }
  if (!best) return false; job.way = [...track(S, best[1]), best[0]]; job.at = 0; job.land = best[0]; job.hot = true; job.tour = job.back = job.after = false; return true;
}

// Lo que decide. Devuelve true si está en el agua: ahí no hace otra cosa (lo llama mutantScores, antes que nada).
export function swimScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), n = w.get(e, 'Needs');
  o.SwimHome = 0; if (b.crossing) b.crossing = null;                       // en la isla de hielo tampoco hace falta que se anime: el agua no le da miedo (ice-exit.js)
  if (inWater(w, grid, e)) { for (const k in o) o[k] = 0; o.MutantSwim = 20; return true; }
  if (b.job?.type === 'MutantSwim') o.MutantSwim = 1.5;
  else if (!clock.isNight && !b.asleep && n.energy > 0.4 && n.hunger > 0.4 && (n.thirst ?? 1) > 0.4 && tick >= (M.swimAt ??= tick + Math.round((0.4 + ctx.rng() * 0.8) * TPD)) && tick > (M.wild ?? 0)) o.MutantSwim = 0.97;
  return false;
}

export const SWIM_JOBS = {
  MutantSwim: {
    label: 'Se mete al mar',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = at(w, e); job.t = 0; job.ok = false; job.v = 0.02;
      if (inWater(w, grid, e)) { job.phase = 'swim'; job.ok = route(ctx, e, job); return; }
      const M = memoOf(w.get(e, 'Brain')), F = M.dipAt != null ? w.get(M.dipAt, 'Position') ?? w.get(M.dipAt, 'Critter') : null; M.dipAt = null;
      if (F) {                                                             // se tira al agua donde está el que le pega
        const R = []; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const x = Math.floor(F.x) + a, y = Math.floor(F.y) + b; if (grid.inside(x, y) && grid.passable(x, y, false)) for (const [c, d] of N8.slice(0, 4)) if (water(grid, idx(grid, x + c, y + d))) { R.push([Math.hypot(a, b) + Math.hypot(x - p.x, y - p.y) * 0.5, x, y, idx(grid, x + c, y + d)]); break; } }
        R.sort((a, b) => a[0] - b[0]); job.phase = 'go'; job.rush = true;
        for (const [, x, y, i] of R.slice(0, 4)) if (goTo(ctx, e, x, y, { maxNodes: 3000 })) { job.dip = i; job.ok = true; return; }
        (M.skip ??= {})[w.get(e, 'Brain').foeHit?.k] = ctx.tick + 300; return;
      }
      const L = []; for (let k = 0; k < 260; k++) { const a = rng() * 6.283, r = 3 + rng() * 42, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r), i = grid.inside(x, y) ? y * grid.w + x : -1; if (i < 0 || !water(grid, i) || !grid.lakes?.[grid.lakeId?.[i] ?? -1]?.sea) continue; for (const [c, d] of N8.slice(0, 4)) if (grid.inside(x + c, y + d) && grid.passable(x + c, y + d, false)) { L.push([r, x + c, y + d, i]); break; } }
      L.sort((a, b) => a[0] - b[0]); job.phase = 'go'; job.tour = true;
      for (const [, x, y, i] of L.slice(0, 4)) if (goTo(ctx, e, x, y, { maxNodes: 6000 })) { job.dip = i; job.ok = true; return; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), m = w.get(e, 'Mover'), n = w.get(e, 'Needs'); job.t++; if (!job.ok) return 'FAIL';
      if (job.phase === 'go') {
        job.label = job.rush ? 'Se mete al agua a buscar al que lo ataca' : 'Va hacia el mar'; if (job.t > 1600) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
        const q = spot(grid, job.dip); if (!water(grid, job.dip) || Math.hypot(q.x - p.x, q.y - p.y) > 2.5) return 'FAIL';
        const d = Math.hypot(q.x - p.x, q.y - p.y); p.face = q.x >= p.x ? 1 : -1; p.x += (q.x - p.x) / d * Math.min(d, 0.06); p.y += (q.y - p.y) / d * Math.min(d, 0.06);
        if (inWater(w, grid, e)) { afloat(w, grid, e, tick); job.phase = 'swim'; job.v = 0.02; job.ok = route(ctx, e, job); count(grid, 'mutanteAlMar'); } return 'RUNNING';
      }
      if (!inWater(w, grid, e)) return 'DONE';                             // ya hace pie (afloat lo pone a caminar)
      const last = job.land == null ? spot(grid, job.way[job.way.length - 1]) : null;
      if (last && Math.hypot(last.x - p.x, last.y - p.y) < 1.3 || job.t > 4000) { job.t = 0; if (!route(ctx, e, job)) return 'FAIL'; }   // llegó de verdad: mirar job.at no sirve, en agua abierta apunta derecho al final desde el primer paso
      const by = foeHitting(w, e, tick), bq = by == null ? null : typeof by === 'number' ? at(w, by) : by;   // el que le pega va antes que el paseo (ai/struck.js)
      if (bq && !water(grid, idx(grid, bq.x, bq.y)) && !(memoOf(w.get(e, 'Brain')).skip?.[by.e ?? by] > tick) && tick >= (job.outAt ?? 0)) { job.outAt = tick + 60; if (ashore(ctx, e, job, bq)) { job.sea = null; job.next = null; job.angry = true; } }
      if (bq) job.ice = null;                                              // deja el hielo y atiende al que le pega
      const clr = (g, a, q) => clear(g, a, q) && !iceOn(g, bodyOf(w, e), a, q, job.ice?.id), chase = job.ice || job.angry && job.land != null && bq && !water(grid, idx(grid, bq.x, bq.y)) ? null : seaHunt(ctx, e, job, memoOf(w.get(e, 'Brain')), job.hot || tick < (memoOf(w.get(e, 'Brain')).wild ?? 0), clr); if (chase === 'hold') { job.v *= 0.9; m.lx = p.x; m.ly = p.y; job.after = true; return 'RUNNING'; }   // un animal o un bote que se cruzó (world/sea-giant.js)
      if (!chase && job.after) { job.after = false; job.tour ||= job.land == null; if (!route(ctx, e, job)) return 'FAIL'; } if (chase) job.after = true;
      let k = job.at; while (k < job.way.length - 1 && Math.hypot(spot(grid, job.way[k]).x - p.x, spot(grid, job.way[k]).y - p.y) < 0.8) k++; job.at = k;
      let q = spot(grid, job.way[k]); for (let a = Math.min(job.way.length - 1, k + 5); a > k; a--) { const r = spot(grid, job.way[a]); if (clr(grid, p, r)) { q = r; job.at = a; break; } }   // corta derecho lo que puede
      if (chase) q = chase; else {                                         // el hielo que se le cruza: lo rodea o lo rompe (world/ice-meet.js)
        const go = iceWay(ctx, e, job, memoOf(w.get(e, 'Brain')), q, job.hot || tick < (memoOf(w.get(e, 'Brain')).wild ?? 0)); if (go === 'round') { detour(ctx, e, job); return 'RUNNING'; }
        if (go === 'hold') { job.v *= 0.9; m.lx = p.x; m.ly = p.y; return 'RUNNING'; } if (go) q = go;
      }
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1; job.v += ((chase ? FAST * 1.15 : job.hot ? FAST : CALM) - job.v) * 0.04;                                                     // agarra envión de a poco
      job.hx = (job.hx ?? dx / d) * 0.94 + dx / d * 0.06; job.hy = (job.hy ?? dy / d) * 0.94 + dy / d * 0.06; const h = Math.hypot(job.hx, job.hy) || 1; let X = p.x + job.hx / h * job.v, Y = p.y + job.hy / h * job.v;
      if (d < 1.2 || !water(grid, idx(grid, X, Y))) { X = p.x + dx / d * Math.min(d, job.v); Y = p.y + dy / d * Math.min(d, job.v); }
      m.lx = p.x; m.ly = p.y; p.x = X; p.y = Y; if (Math.abs(job.hx / h) > 0.2) p.face = job.hx > 0 ? 1 : -1;
      n.energy = Math.max(0.12, n.energy - 0.00004); if (job.t % 24 === 0) burst(p.x - (p.face ?? 1) * 1.4, p.y, 'splash', rng);
      if (!chase && !job.ice) job.label = job.angry && bq ? 'Sale del agua a buscar al que lo ataca' : job.land == null ? (job.back ? 'Nada mar adentro' : 'Nada, y no ve tierra') : job.hot ? 'Nada furioso hacia la costa' : 'Nada hacia una costa tranquila';
      return 'RUNNING';
    },
    end(ctx, e, job) { memoOf(ctx.w.get(e, 'Brain')).swimAt = job.phase === 'go' && job.ok ? ctx.tick + 80 : ctx.tick + Math.round((0.7 + ctx.rng() * 0.9) * TPD); },
  },
};

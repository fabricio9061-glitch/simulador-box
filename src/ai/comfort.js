// Qué hace cada animal cuando su cuerpo tiene calor o frío (lo que siente, o.cal, lo lleva world/body-heat.js). Nadie lo manda: son dos ganas más, que
// crecen con lo mal que la está pasando y compiten con el hambre, la sed y el miedo. El valiente aguanta más y el nervioso, menos; y entre lo que tiene
// a mano elige según su especie, lo lejos que le queda y si recuerda un susto en ese lugar.
// Cómo es de verdad, y qué se tomó de ahí:
// · Con calor todos gastan menos: buscan sombra, se quedan quietos y dejan de jugar y de cazar. Los perros, los zorros, los osos, las ovejas y las vacas jadean.
// · Las vacas, los ciervos, los osos y los lobos se paran en el agua; el pelo mojado los refresca un buen rato después. El chancho no transpira: barro.
// · Los que tienen cueva se meten: abajo casi no cambia el tiempo (suricatas, conejos, zorros, y las ardillas de tierra de El Cabo, PMC3338621).
// · Con frío los de manada se apiñan: cada uno le tapa el viento al otro y gastan menos (en chanchos juntos el frío empieza varios grados más abajo). El que
//   anda solo se hace un ovillo al reparo, y si hay sol se echa al sol.
// · El oso polar se recalienta con solo andar mucho y se mete al mar. Las aves no transpiran: abren el pico y hacen temblar la garganta; con frío esponjan
//   las plumas y esconden una pata (Stanford, «Temperature Regulation and Behavior»). El buitre se moja las patas.
import { feltOf } from '../world/body-heat.js?v=924';
import { canopy, sunUp } from '../world/cold-blood.js?v=924';
import { goTo } from './jobs/ethology-jobs.js';
import { groupOf } from './herd.js';
import { groundVia } from '../world/ground-path.js';
import { nearestWater } from '../world/lakes.js';
import { mindOf, dangerAt } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';
import { treeBy } from './ethology.js';
import { waterFor } from './utility.js';
import { tileOf } from './senses.js';
import { burst } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { FIRST_LAND } from '../world/biomes.js';
import { goingHome } from '../world/habitat.js';
import { social } from '../world/animal-life.js';

const WADES = new Set(['cow', 'deer', 'moose', 'unicorn', 'bear', 'wolf', 'elephant', 'otter', 'bigfoot', 'lobizon']);   // a estos les gusta meterse al agua (el jabalí y el chancho van al barro: Wallow)
const MUTANT = new Set(['coloso', 'socavon', 'engendro', 'encono', 'raigon', 'amasijo', 'lobizon']);   // sienten el calor y el frío, pero su mente rota no para a cuidarse
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
// Desde cuánto le molesta.
const bears = m => 0.12 + 0.1 * m.bold - 0.04 * m.nervous;

// Las ganas. Se llama desde ai/utility.js con las que ya tiene.
export function comfortScores(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), c = feltOf(b); if (!c || b.mad?.z || w.get(e, 'Livestock')?.penned || MUTANT.has(w.get(e, 'Species').id)) return;
  const n = w.get(e, 'Needs'), job = b.job?.type, m = mindOf(w, e), a = Math.abs(c), hot = c > 0;
  if (hot) {                                                              // con calor no da para correr ni para jugar: caza el que tiene hambre de verdad
    for (const k of ['Play', 'Wander', 'Rut', 'Investigate']) if (o[k] > 0) o[k] *= 1 - 0.6 * c;
    if (o.Hunt > 0 && n.hunger > 0.2) o.Hunt *= 1 - 0.5 * c;
  } else if (o.Play > 0) o.Play *= 1 - 0.5 * a;
  const type = hot ? 'CoolOff' : 'GetWarm', on = job === type;
  if (hot && ((o.Wallow ?? 0) > 0.3 || (o.TrunkBath ?? 0) > 0.3 || (o.Shade ?? 0) > 0.3)) return;   // ya tiene su manera
  if (w.get(e, 'Livestock')?.led || b.aware || n.hunger < 0.22 || (n.thirst ?? 1) < 0.25 || (!on && tick < (b.comfyAt ?? 0))) return;
  if (!hot && goingHome(b)) return;                                        // ya se decidió a irse del frío: lo que lo salva es seguir caminando, no echarse ahí
  if (a > (on ? 0.05 : bears(m))) o[type] = (on ? 0.42 : 0.26) + 0.75 * a;
}

const free = (grid, x, y) => grid.inside(x, y) && grid.passable(x, y) && !grid.lakeWet?.[y * grid.w + x];
// Al pie de la planta que da sombra: abajo o a un costado, a la vista.
function foot(grid, i) { const x = i % grid.w, y = (i / grid.w) | 0; for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [1, 1], [-1, 1]]) if (free(grid, x + a, y + b)) return [x + a, y + b]; return null; }
const coverBy = (grid, x, y, r) => { const i = treeBy(grid, x, y, r, (i, tx, ty) => !!foot(grid, i), i => !!grid.tree[i] || !!grid.bush[i]); return i < 0 ? null : foot(grid, i); };
function sunnyBy(grid, x, y, r) {
  let best = null, bd = r + 1;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = Math.hypot(a, b); if (d < bd && free(grid, x + a, y + b) && !grid.bush[(y + b) * grid.w + x + a] && !(canopy(grid, (y + b) * grid.w + x + a) > 0)) { bd = d; best = [x + a, y + b]; } }
  return best;
}
// Con quién apiñarse: uno de los suyos que esté quieto o que también tenga frío.
function warmMate(w, e) {
  if (!social(SPECIES[w.get(e, 'Species').id])) return null;
  const p = w.get(e, 'Position'); let best = null, bd = 9;
  for (const o of groupOf(w, e, 8)) { const b = w.get(o, 'Brain'), q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd && (b.asleep || b.resting || feltOf(b) < -0.12) && !w.get(o, 'Mover')?.run) { bd = d; best = o; } }
  return best;
}
const beside = (w, grid, o, p) => { const q = w.get(o, 'Position'), X = Math.floor(q.x), Y = Math.floor(q.y); let best = null, bd = 99; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [0, -1]]) if (free(grid, X + a, Y + b)) { const d = Math.hypot(X + a + 0.5 - p.x, Y + b + 0.5 - p.y); if (d < bd) { bd = d; best = [X + a, Y + b]; } } return best; };
// Entre lo que hay, lo que más le conviene: v es cuánto alivia; le resta lo lejos y lo que recuerda de ahí.
function pick(b, x, y, list) {
  let best = null, top = 0.05;
  for (const q of list) { if (!q?.at) continue; const s = q.v - Math.hypot(q.at[0] - x, q.at[1] - y) * 0.035 - dangerAt(b, q.at[0], q.at[1]) * 0.8; if (s > top) { top = s; best = q; } }
  return best;
}
function begin(ctx, e, job, q) {
  const [x, y] = tileOf(ctx.w.get(e, 'Position')); job.t = 0; job.on = false; job.how = q?.how; job.mate = q?.mate ?? null;
  ctx.w.get(e, 'Mover').path.length = 0;
  job.ok = !!q && (q.at[0] === x && q.at[1] === y || goTo(ctx, e, q.at[0], q.at[1], { maxNodes: 900 }));
}
const HOT = { water: 'Se refresca en el agua: tiene calor', shade: 'Echado a la sombra: tiene calor', still: 'Quieto, sin gastar nada: tiene calor' };
const HOT_F = { water: HOT.water, shade: 'Echada a la sombra: tiene calor', still: 'Quieta, sin gastar nada: tiene calor' };
const COLD = { huddle: 'Apiñado con los suyos para darse calor', sun: 'Echado al sol para entrar en calor', cover: 'Hecho un ovillo al reparo: tiene frío', still: 'Hecho un ovillo: tiene frío' };
const COLD_F = { huddle: 'Apiñada con los suyos para darse calor', sun: 'Echada al sol para entrar en calor', cover: 'Hecha un ovillo al reparo: tiene frío', still: 'Hecha un ovillo: tiene frío' };
const fem = (ctx, e) => ctx.w.get(e, 'Sex')?.sex === 'F';
const done = (ctx, e, job) => { const b = ctx.w.get(e, 'Brain'); b.resting = false; b.comfyAt = ctx.tick + (job.on ? 90 : 260) + Math.floor(ctx.rng() * 120); };

export const COMFORT_JOBS = {
  CoolOff: {
    label: 'Busca dónde refrescarse',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, [x, y] = tileOf(w.get(e, 'Position')), c = feltOf(b);
      const shore = WADES.has(id) ? waterFor(ctx, e) : null;
      begin(ctx, e, job, pick(b, x, y, [{ how: 'water', at: shore, v: 0.75 + 0.4 * c }, { how: 'shade', at: coverBy(grid, x, y, 11), v: 0.7 }, { how: 'still', at: [x, y], v: 0.12 }]));
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), c = feltOf(b); if (!job.ok) return 'FAIL';
      if (++job.t > 1100 || c < 0.04) return 'DONE';
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      if (!job.on) { job.on = true; job.t = 0; count(grid, `refresca_${job.how}`); }
      b.resting = true; job.label = (fem(ctx, e) ? HOT_F : HOT)[job.how];
      if (job.how === 'water') { b.soak = tick + 450; if (job.t % 70 === 12) burst(p.x + (p.face ?? 1) * 0.5, p.y, 'splash', rng); }
      return 'RUNNING';
    },
    end: done,
  },
  GetWarm: {
    label: 'Busca cómo entrar en calor',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), [x, y] = tileOf(p), mate = warmMate(w, e), m = mindOf(w, e);
      const sun = sunUp(ctx.clock.hour, grid.weather === 'rain') ? sunnyBy(grid, x, y, 5) : null;
      begin(ctx, e, job, pick(b, x, y, [{ how: 'huddle', mate, at: mate == null ? null : beside(w, grid, mate, p), v: 0.75 + 0.3 * m.social }, { how: 'sun', at: sun, v: 0.7 }, { how: 'cover', at: coverBy(grid, x, y, 8), v: 0.5 }, { how: 'still', at: [x, y], v: 0.15 }]));
    },
    step(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), c = feltOf(b); if (!job.ok) return 'FAIL';
      if (++job.t > 1100 || c > -0.04) return 'DONE';
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      if (!job.on) { job.on = true; job.t = 0; count(grid, `calienta_${job.how}`); }
      if (job.t % 30 === 0) {
        if (job.how === 'huddle') { const p = w.get(e, 'Position'), q = job.mate != null && w.get(job.mate, 'Position'); if (!q || !w.has(job.mate, 'Health') || Math.hypot(q.x - p.x, q.y - p.y) > 2.2) return 'DONE'; }   // el otro se levantó: ya no hay a quién arrimarse
        if (job.how === 'sun' && !sunUp(ctx.clock.hour, grid.weather === 'rain')) return 'DONE';
      }
      b.resting = true; job.label = (fem(ctx, e) ? COLD_F : COLD)[job.how];
      return 'RUNNING';
    },
    end: done,
  },
};

export function comfortThought(b, cur) {
  const j = b.job, c = feltOf(b);
  if (cur === 'CoolOff') return !j?.on ? j?.how === 'water' ? 'Qué calor. Me voy a meter en el agua.' : 'Qué calor hace. Busco una sombra.' : j.how === 'water' ? 'El agua fresca en las patas. De acá no me saca nadie.' : j.how === 'shade' ? 'A la sombra se aguanta. Cuando afloje el calor, sigo.' : 'Ni un árbol. Me quedo sin moverme hasta que afloje.';
  if (cur === 'GetWarm') return !j?.on ? j?.how === 'huddle' ? 'Tengo frío: me arrimo a los míos.' : j?.how === 'sun' ? 'Tengo frío. Allá da el sol.' : 'Tengo frío: busco dónde no pegue el viento.' : j.how === 'huddle' ? 'Pegados nos damos calor. Así se aguanta mejor.' : j.how === 'sun' ? 'El sol en el lomo: ya se me pasa el frío.' : 'Me enrosco bien y no me muevo: así pierdo menos calor.';
  if ((cur === 'Wander' || cur === 'Loaf') && Math.abs(c) > 0.35) return c > 0 ? 'Este calor me tiene sin ganas de nada.' : 'No se me va el frío del cuerpo.';
  return '';
}

// ---- los chicos ----
// Los que andan por el suelo por su cuenta. from: cuándo pueden dejar lo que hacen; go y stay: cómo se los ve yendo y quietos.
const TRIP = {
  jaguar: { v: 0.026, r: 14, from: ['walk'], go: 'walk', stay: 'rest', water: 0.95 },      // el que más se mete al agua de los gatos grandes
  anteater: { v: 0.024, r: 12, from: ['walk'], go: 'walk', stay: 'sleep', water: 0.55 },   // casi no hace calor propio: con frío, al sol; con calor, a la sombra
  polar: { v: 0.024, r: 16, from: ['walk'], go: 'walk', stay: 'rest', water: 1, sea: true },
};
function seaBy(grid, x, y, r) {                                          // la orilla del mar más cercana
  let best = null, bd = r + 1;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = Math.hypot(a, b), X = x + a, Y = y + b; if (d < bd && free(grid, X, Y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => grid.inside(X + p, Y + q) && grid.map.bio[(Y + q) * grid.w + X + p] < FIRST_LAND)) { bd = d; best = [X, Y]; } }
  return best;
}
function trip(grid, c, tick, env, T) {
  const x = Math.floor(c.x), y = Math.floor(c.y), hot = feltOf(c) > 0, list = [];
  if (hot) {
    const p = nearestWater(grid, x, y, T.r, []) ?? (T.sea ? seaBy(grid, x, y, 9) : null); if (p) list.push({ how: 'water', at: p, v: T.water });
    list.push({ how: 'shade', at: coverBy(grid, x, y, 9), v: 0.7 });
  } else if (sunUp(env.hour, grid.weather === 'rain')) list.push({ how: 'sun', at: sunnyBy(grid, x, y, 6), v: 0.7 });
  const q = pick(c, x, y, list); if (!q) return null;
  const via = groundVia(grid, c.x, c.y, q.at[0] + 0.5, q.at[1] + 0.6, 1500, c); return via && { how: q.how, via: [...via, [q.at[0] + 0.5, q.at[1] + 0.6]], t: 0, on: false, n: 500 + Math.floor((c.ph ?? 0.5) * 300) };
}
// Cada tick, antes de lo suyo. true: está en eso.
export function cozyStep(grid, c, tick, env) {
  const T = TRIP[c.k]; if (!T) return false;
  let z = c.cozy;
  if (!z) {
    if ((tick + Math.floor((c.ph ?? 0) * 7)) % 20 || !c.cal || c.young && c.mom || (c.z ?? 0) > 0.2 || !T.from.includes(c.s) || c.trip || (c.cozyAt ?? 0) > tick || (c.vf ?? 1) < 0.3 || (c.vw ?? 1) < 0.42 || grid.lakeWet?.[Math.floor(c.y) * grid.w + Math.floor(c.x)]) return false;
    if (Math.abs(c.cal) < bears(mindOfC(c))) return false;
    z = trip(grid, c, tick, env, T); if (!z) { c.cozyAt = tick + 300; return false; }
    c.cozy = z; c.s = T.go;
  }
  const stop = () => { c.cozy = undefined; c.cozyAt = tick + 300; c.s = T.go; c.t = 0; return false; };
  if (c.s !== (z.on ? T.stay : T.go) || ++z.t > 1500) { c.cozy = undefined; c.cozyAt = tick + 300; if (z.t > 1500) { c.s = T.go; c.t = 0; } return false; }   // algo lo apuró
  if (!z.on) {
    const q = z.via[0], dx = q[0] - c.x, dy = q[1] - c.y, d = Math.hypot(dx, dy);
    if (d <= T.v) { c.x = q[0]; c.y = q[1]; z.via.shift(); if (!z.via.length) { z.on = true; z.t = 0; c.s = T.stay; c.t = z.n; count(grid, `${z.how === 'sun' ? 'calienta' : 'refresca'}_${z.how}`); } return true; }
    const nx = c.x + dx / d * T.v, ny = c.y + dy / d * T.v; if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) return stop();
    c.x = nx; c.y = ny; if (Math.abs(dx) > 0.02) c.face = dx > 0 ? 1 : -1;
    return true;
  }
  if (z.t > z.n || Math.abs(feltOf(c)) < 0.05 || (c.vf ?? 1) < 0.25 || (c.vw ?? 1) < 0.3) return stop();
  if (z.how === 'water' && z.t % 80 === 10) burst(c.x + (c.face ?? 1) * 0.5, c.y, 'splash');
  return true;
}
export const cozyDoing = c => { const z = c.cozy, f = c.sex === 'F'; return !z ? null : !z.on ? z.how === 'sun' ? 'yendo a echarse al sol, porque tiene frío' : z.how === 'water' ? 'yendo al agua a refrescarse' : 'yendo a la sombra, porque tiene calor' : z.how === 'sun' ? `${f ? 'echada' : 'echado'} al sol para entrar en calor` : z.how === 'water' ? 'refrescándose en la orilla' : `${f ? 'echada' : 'echado'} a la sombra: tiene calor`; };
const BIRD = new Set(['fairy', 'owl', 'eagle', 'vulture', 'heron', 'swallow', 'duck', 'parrot', 'toucan', 'penguin']);
const DAMP = new Set(['frog', 'tadpole', 'axolotl', 'pfish', 'shark', 'octopus', 'crab', 'urchin', 'clam']);
export function cozyThought(c) {
  const v = feltOf(c), z = c.cozy;
  if (z) return z.how === 'sun' ? 'Tengo frío: un rato al sol y sigo.' : z.how === 'water' ? 'Con este calor, nada como el agua.' : 'Hace mucho calor: me quedo a la sombra hasta que afloje.';
  if (Math.abs(v) < 0.35 || c.s === 'flee') return '';
  if (DAMP.has(c.k)) return v > 0 ? 'Todo está demasiado tibio. Me muevo poco.' : 'Con este frío el cuerpo no me responde.';
  if (BIRD.has(c.k)) return v > 0 ? 'Qué calor: abro el pico y hago temblar la garganta para refrescarme.' : 'Tengo frío: esponjo las plumas y escondo una pata.';
  return v > 0 ? 'Me sobra todo este abrigo. Qué calor.' : 'Tengo frío: me hago un ovillo para no perder calor.';
}
// La rana, el cangrejo o el escorpión helados se mueven a la mitad: el paso que les toca se lo saltean. Los del fondo del agua, igual.
export const torpid = (c, tick) => c.cal < -0.35 && DAMP.has(c.k) && c.k !== 'pfish' && c.k !== 'shark' && (tick + Math.floor((c.ph ?? 0) * 10)) % 10 < Math.min(7, Math.round(-c.cal * 8));

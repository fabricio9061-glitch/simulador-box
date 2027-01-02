// Lo que hace el que se encuentra con un muerto (qué siente y quién se ocupa: world/farewell.js).
// · SeeDead: el que lo quería se arrodilla a llorarlo; el que se asusta se aleja y mira de lejos; al que le da asco se tapa la nariz.
// · Bury: lo envuelve, lo lleva en brazos (si otro ayuda, entre dos y más rápido), cava o arma la pira, llama a los suyos
//   y, cuando llegaron, lo entierra o prende el fuego. Si lo deja a mitad de camino, el cuerpo queda ahí y otro puede seguir.
// · Farewell: los que vienen a despedirlo se paran alrededor, callados.
import { coldAt } from '../../world/frost.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst } from '../../core/fx.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { nameOf } from '../../world/family.js';
import { mindOf } from '../mind.js';
import { HOES, hoeOf, takeHoe } from '../../world/hoe.js';
import { wantsHoe } from '../../world/den-trouble.js';
import { GRAVE, gift, keepsake, theirWay } from '../../world/neander-rites.js?v=941';
import { heads, riteOf, graveSite, callAll, comforted, makeTomb, PYRE_WOOD } from '../../world/farewell.js';

const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, { gates: true, maxNodes: 8000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const far = (w, e, x, y) => { const p = w.get(e, 'Position'); return Math.hypot(p.x - x, p.y - y); };
const face = (w, e, x) => { const p = w.get(e, 'Position'); p.dir = 'side'; if (Math.abs(x - p.x) > 0.05) p.face = x > p.x ? 1 : -1; };
const isKin = r => ['pareja', 'hijo', 'padre', 'hermano'].includes(r);
const NEAR = 2.25;                                                       // de una casilla en diagonal al cuerpo, que puede estar en la otra punta de la suya
const BACK = 0.12;                                                        // el cuerpo va en brazos: donde está el que lo lleva

// Un lugar alrededor de la tumba donde no haya otro: primero de frente (al sur) y a los costados.
function standAt(ctx, e, dead, [x, y]) {
  const { w, grid } = ctx, used = new Set();
  for (const o of w.query('Person', 'Brain')) { const j = o !== e && w.get(o, 'Brain').job; if (j && j.dead === dead && j.stand != null) used.add(j.stand); }
  let best = null, bs = Infinity;
  for (let dy = -3; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const a = x + dx, b = y + dy, i = b * grid.w + a, d = Math.hypot(dx, dy);
    if (d < 1.4 || d > 4.6 || !grid.inside(a, b) || !grid.passable(a, b) || used.has(i)) continue;
    const s = d + (dy < 0 ? 2.5 : 0) + (dy === 0 ? 0.3 : 0); if (s < bs) { bs = s; best = i; }
  }
  return best;
}
const quit = (b, tick) => { b.buryAt = tick + 500; return 'FAIL'; };

export const FAREWELL_JOBS = {
  SeeDead: {
    label: 'Encontró un cuerpo',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, s = w.get(e, 'Brain').saw, me = w.get(e, 'Position');
      job.ok = !!s && w.has(s.e, 'Position'); if (!job.ok) return;
      s.done = true; job.dead = s.e; job.k = s.k; job.t = 0;
      const p = w.get(s.e, 'Position'), who = s.name, near = isKin(s.rel) || s.rel === 'amigo';
      job.x = p.x; job.left = s.k === 'pena' ? (isKin(s.rel) ? 260 : near ? 150 : 70) : s.k === 'señal' ? 90 : 60;
      w.get(e, 'Mover').path.length = 0;
      if (s.k === 'pena' && near) goTo(ctx, e, ...tileOf(p), { adjacent: true });
      else if (s.k === 'miedo' || s.k === 'asco') {                       // para atrás: lejos el que tiene miedo, unos pasos el que tiene asco
        const R = s.k === 'miedo' ? 6 : 2.5, d = Math.hypot(me.x - p.x, me.y - p.y) || 1, a0 = Math.atan2(me.y - p.y, me.x - p.x);
        for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) { const x = Math.floor(me.x + Math.cos(a0 + da) * R), y = Math.floor(me.y + Math.sin(a0 + da) * R); if (grid.inside(x, y) && grid.passable(x, y) && goTo(ctx, e, x, y, { maxNodes: 600 })) break; }
        w.get(e, 'Mover').run = s.k === 'miedo';
      } else if (s.k === 'señal' && far(w, e, p.x, p.y) > 3.5) goTo(ctx, e, ...tileOf(p), { adjacent: true });
      job.label = { pena: near ? `Llora a ${who}` : `Se apena por ${who}`, miedo: `Se asustó al ver el cuerpo de ${who}`, asco: 'Le da asco el cuerpo: se tapa la nariz', señal: `Mira al cielo: cree que el rayo fue una señal`, nada: `Mira el cuerpo de ${who} sin decir nada` }[s.k];
      job.act0 = { pena: near ? 'grieve' : 'head', miedo: null, asco: 'cover', señal: 'grieve', nada: null }[s.k];
    },
    step(ctx, e, job) {
      const { w } = ctx;
      if (!job.ok || w.has(job.dead, 'Health')) return 'FAIL';           // volvió: ya no hay a quién llorar (world/revive.js)
      if (walking(ctx, e) && ++job.t < 400) { if (job.k === 'pena' && far(w, e, job.x, w.get(job.dead, 'Position')?.y ?? 0) < 1.1) w.get(e, 'Mover').path.length = 0; else return 'RUNNING'; }
      w.get(e, 'Mover').run = false; job.act = job.act0; face(w, e, job.x);
      return --job.left > 0 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; job.act = null; },
  },

  Bury: {
    label: 'Se ocupa de un muerto',
    start(ctx, e, job) {
      const { w, tick, village: v } = ctx, b = w.get(e, 'Brain'), dead = job.dead = b.bury, c = dead != null ? w.get(dead, 'Carcass') : null;
      job.ok = !!c?.who; if (!job.ok) return;
      const f = (c.fare ??= { help: [], phase: 'go', at: tick, last: tick });
      if (f.by != null && f.by !== e) { f.help.push(e); job.helper = true; job.label = `Ayuda a llevar a ${c.who.name}`; return; }
      if (c.wrap && f.meat == null) { f.meat = c.meat; c.meat = 0.01; }
      f.by = e; f.lead = nameOf(w, e); f.last = tick; f.open = false;
      const mind = f.kind ? null : riteOf(ctx, e, c); if (mind) { f.kind = mind.kind; f.why = mind.why; if (mind.nea) f.nea = 1; }
      if (f.phase !== 'go' && f.phase !== 'wrap') f.phase = f.dug >= 1 ? 'call' : 'carry';
      job.label = `Va a buscar el cuerpo de ${c.who.name}`;
      const st = v?.storage != null && w.has(v.storage, 'Position') ? v.storage : null, inv = st != null ? w.get(st, 'Inventory') : null;   // el almacén pudo romperse recién
      const p = w.get(dead, 'Position'), afar = st != null && Math.hypot(p.x - w.get(st, 'Position').x, p.y - w.get(st, 'Position').y) > 15 && far(w, e, p.x, p.y) < far(w, e, w.get(st, 'Position').x, w.get(st, 'Position').y) + 15;
      job.fetch = !inv || f.nea || (afar && f.kind === 'bury') ? null : f.kind === 'burn' && !f.wood ? 'wood' : f.kind === 'bury' && !(f.dug > 0.5) && wantsHoe(w, e, inv) ? 'hoe' : null;
      if (job.fetch && goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true })) job.label = job.fetch === 'wood' ? 'Busca leña para la pira' : 'Busca una azada para cavar'; else job.fetch = null;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx, b = w.get(e, 'Brain'), c = w.get(job.dead, 'Carcass'), M = w.get(e, 'Mover');
      if (!job.ok || !c) return job.done ? 'DONE' : quit(b, tick);
      const f = c.fare, W = c.who, q = w.get(job.dead, 'Position'), me = w.get(e, 'Position');
      if (job.helper) return help(ctx, e, job, c, f, q);
      if (f.by !== e) return 'FAIL';
      job.act = null;
      if (job.fetch) {
        if (walking(ctx, e)) return 'RUNNING';
        const inv = v.storage != null ? w.get(v.storage, 'Inventory') : null;
        if (inv && job.fetch === 'hoe') takeHoe(w, e, inv, v);
        else if (inv && countOf(inv, 'wood') >= PYRE_WOOD) { take(inv, 'wood', PYRE_WOOD); f.wood = PYRE_WOOD; } else if (job.fetch === 'wood') { f.kind = 'bury'; f.why = 'falta leña para una pira'; }
        job.fetch = null; job.label = `Va a buscar el cuerpo de ${W.name}`;
      }
      if (f.kind === 'burn' && !f.wood) f.kind = 'bury';
      if (f.phase === 'go' || (f.phase === 'wrap' && far(w, e, q.x, q.y) > NEAR) || (f.phase === 'carry' && !job.hold && far(w, e, q.x, q.y) > NEAR)) {
        if (far(w, e, q.x, q.y) > NEAR) { if (!walking(ctx, e) && ((job.lost = (job.lost ?? 0) + 1) > 3 || !goTo(ctx, e, ...tileOf(q), { adjacent: true }))) return quit(b, tick); return 'RUNNING'; }
        M.path.length = 0; if (f.phase === 'go') { f.phase = 'wrap'; f.t = 0; }
      }
      if (f.phase === 'wrap') {
        job.label = f.nea ? `Acomoda a ${W.name} de lado, sobre un cuero` : `Envuelve a ${W.name} en una tela`; job.act = 'grieve'; face(w, e, q.x);
        if (f.meat == null) { f.meat = c.meat; c.meat = 0.01; }            // desde ahora no lo toca ningún animal
        if (++f.t < 70) return 'RUNNING';
        c.wrap = 1; c.hid = 0; f.phase = 'carry';
        f.site = graveSite(ctx, job.dead);
        const way = f.site && findPath(grid, ...tileOf(me), f.site[0], f.site[1], { gates: true, maxNodes: 8000, adjacent: true });
        if (!way || way.length > 34) f.site = graveSite(ctx, job.dead, true) ?? f.site;   // murió lejos (o del otro lado de una bahía): lo entierra ahí nomás
        if (!f.site) return quit(b, tick);
      }
      const [sx, sy] = f.site ?? (f.site = graveSite(ctx, job.dead)) ?? []; if (sx == null) return quit(b, tick);
      if (f.phase === 'carry') {                                            // lo deja al lado de donde va la tumba
        if (f.meat == null) { f.meat = c.meat; c.meat = 0.01; }
        if (!job.hold) { job.hold = true; job.label = `Lleva a ${W.name} a ${f.kind === 'burn' ? 'la pira' : 'enterrar'}`; if (!goTo(ctx, e, sx, sy + 1, {}) && !goTo(ctx, e, sx, sy, { adjacent: true })) return quit(b, tick); }
        const two = f.help.some(h => far(w, h, q.x, q.y) < 1.7); M.sneak = !two;
        job.arms = walking(ctx, e);
        if (job.arms) {
          const dx = q.x - me.x, dy = q.y - me.y, d = Math.hypot(dx, dy);
          if (d > BACK) { c.pull = { x: q.x, y: q.y, at: tick }; q.x = me.x + dx / d * BACK; q.y = me.y + dy / d * BACK; if (Math.abs(dx) > 0.2) q.face = dx > 0 ? 1 : -1; }
          return 'RUNNING';
        }
        M.sneak = false;
        if (far(w, e, sx + 0.5, sy + 0.5) > 2.4) return (job.lost = (job.lost ?? 0) + 1) > 3 ? quit(b, tick) : (job.hold = false, 'RUNNING');
        c.pull = { x: q.x, y: q.y, at: tick }; q.x = sx + 0.5; q.y = sy + (f.kind === 'burn' ? 0.45 : 1.15); f.phase = 'dig'; f.dug ??= 0;
      }
      job.tile = sy * grid.w + sx;
      if (f.phase === 'dig') {
        if (far(w, e, sx + 0.5, sy + 0.5) > 2.3 || far(w, e, sx + 0.5, sy + 0.5) < 0.8) { if (walking(ctx, e)) return 'RUNNING'; if ((job.lost = (job.lost ?? 0) + 1) > 4 || !goTo(ctx, e, sx, sy, { adjacent: true })) return quit(b, tick); return 'RUNNING'; }
        if (walking(ctx, e)) return 'RUNNING';
        const hoe = f.nea ? null : hoeOf(w, e), hard = f.nea ? GRAVE.dig * (coldAt(grid, sx, sy) ? 1.5 : 1) : f.kind === 'burn' ? 120 : 190 * (hoe ? HOES[hoe.kind].slow : 1.8) * (coldAt(grid, sx, sy) ? 1.5 : 1) * (heads(W) ? 1.4 : 1);
        f.dug = Math.min(1, f.dug + 1 / hard); job.act = f.kind === 'burn' ? 'rock' : hoe ? 'hoe-' + hoe.kind : 'rock';
        job.label = f.kind === 'burn' ? `Arma la pira de ${W.name}` : f.nea ? `Cava con las manos la tumba de ${W.name} (${Math.round(f.dug * 100)}%)` : `Cava la tumba de ${W.name} (${Math.round(f.dug * 100)}%)`;
        if (tick % 16 === e % 16) burst(sx + 0.3 + rng() * 0.4, sy + 0.8, f.kind === 'burn' ? 'dust' : 'soil', rng);
        if (f.dug < 1) return 'RUNNING';
        f.phase = 'call'; f.t = 0; f.need = callAll(ctx, job.dead); f.open = true;
      }
      if (f.phase === 'call') {
        f.open = true; f.t ??= 0; job.label = `Espera a los que quieren despedir a ${W.name}`;
        job.stand ??= standAt(ctx, e, job.dead, [sx, sy]);
        if (!settle(ctx, e, job, sx)) return 'RUNNING';
        job.act = 'head';
        const all = present(ctx, job.dead, e), here = all.filter(o => w.get(o, 'Brain').job.here).length, late = f.nea && all.some(o => { const j = w.get(o, 'Brain').job; return !j.here && (j.fetch || j.gift); });
        if (++f.t < 60 || (here < f.need && f.t < (heads(W) ? 420 : 300)) || (late && f.t < 800)) return 'RUNNING';   // al que fue a buscar algo para dejarle, lo esperan
        f.phase = 'bye'; f.t = 0;
      }
      if (f.phase === 'bye') {                                              // un rato callados y después la tierra o el fuego
        job.stand ??= standAt(ctx, e, job.dead, [sx, sy]);
        if (!settle(ctx, e, job, sx)) return 'RUNNING';
        const T = ++f.t, calm = heads(W) ? 200 : 110, long = f.kind === 'burn' ? 320 : 100;
        job.label = `Despide a ${W.name}`; job.act = T > calm && f.kind === 'bury' && T < calm + long ? (!f.nea && hoeOf(w, e) ? 'hoe-' + hoeOf(w, e).kind : 'rock') : 'head';
        if (T === calm) { if (f.kind === 'burn') { c.aflame = tick + long; f.lit = true; } else { q.x = sx + 0.5; q.y = sy + 0.5; } }
        if (T > calm && f.kind === 'bury') { f.fill = (T - calm) / long; if (tick % 14 === 0) burst(sx + 0.5, sy + 0.8, 'soil', rng); }
        if (T < calm + long) return 'RUNNING';
        const all = [e, ...present(ctx, job.dead, e)]; f.went = all.length; f.over = true; f.open = false; if (f.nea) for (const o of all) { const j = w.get(o, 'Brain').job; if (j.gift && j.here) { (f.gifts ??= []).push(gift(w, o, j.gift)); j.gift = null; } }
        for (const o of all) { comforted(w, o, c, tick); const j = w.get(o, 'Brain').job; if (o !== e) { j.over = tick; j.name = W.name; } }
        makeTomb(ctx, job.dead); job.done = true;
        const hoe = hoeOf(w, e); if (f.kind === 'bury' && !f.nea && hoe && --hoe.uses <= 0) w.remove(e, 'Hoe');
        return 'DONE';
      }
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const { w } = ctx, M = w.get(e, 'Mover'), f = job.dead != null ? w.get(job.dead, 'Carcass')?.fare : null; M.sneak = false; job.act = null;
      if (f && f.by === e) { f.by = null; f.open = false; f.last = ctx.tick; } else if (f) f.help = f.help.filter(h => h !== e);
    },
  },

  Farewell: {
    label: 'Va a una despedida',
    start(ctx, e, job) {
      const { w } = ctx, dead = job.dead = w.get(e, 'Brain').farewell, c = dead != null ? w.get(dead, 'Carcass') : null, f = c?.fare;
      job.ok = !!f?.site; if (!job.ok) return;
      job.rel = c.who.ties[e]?.[0] ?? null; job.name = c.who.name; job.site = f.site; job.stand = standAt(ctx, e, dead, f.site); job.ok = job.stand != null; job.label = `Va a despedir a ${c.who.name}`;
      const home = ctx.village?.storage, q = f.nea && theirWay(w, e) && home != null && w.has(home, 'Position') ? w.get(home, 'Position') : null, bring = q && Math.hypot(q.x - f.site[0], q.y - f.site[1]) < 16 ? keepsake(w, e, w.get(home, 'Inventory'), c.who) : null;
      if (job.ok && bring && goTo(ctx, e, ...tileOf(q), { adjacent: true })) { job.fetch = bring; job.label = `Busca algo para dejarle a ${c.who.name}`; }   // (world/neander-rites.js)
    },
    step(ctx, e, job) {
      const { w, tick } = ctx;
      if (!job.ok) return 'FAIL';
      if (job.over) {                                                       // ya terminó: el que lo quería se queda un poco más
        job.label = `Se queda un rato junto a la tumba de ${job.name}`; job.act = isKin(job.rel) ? 'grieve' : 'head';
        return tick - job.over < (isKin(job.rel) ? 160 : 30) ? 'RUNNING' : 'DONE';
      }
      const f = w.get(job.dead, 'Carcass')?.fare; if (!f?.open) return 'FAIL';
      if (job.fetch) { if (walking(ctx, e)) return 'RUNNING'; const inv = w.get(ctx.village?.storage ?? -1, 'Inventory'); if (inv && take(inv, job.fetch, 1)) job.gift = job.fetch; job.fetch = null; job.label = `Va a despedir a ${job.name}`; }
      if (!settle(ctx, e, job, job.site[0])) return 'RUNNING';
      job.here = true; job.label = `Despide a ${job.name}`; job.act = isKin(job.rel) && mindOf(w, e).bold < 0.7 ? 'grieve' : 'head';
      return 'RUNNING';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; job.act = null; if (job.gift) { const inv = ctx.w.get(e, 'Inventory'); if (inv) put(inv, job.gift, 1); job.gift = null; } },   // no llegó a dejarlo: lo guarda
  },
};
const present = (ctx, dead, me) => [...ctx.w.query('Person', 'Brain')].filter(o => o !== me && ctx.w.get(o, 'Brain').job?.type === 'Farewell' && ctx.w.get(o, 'Brain').job.dead === dead);
// Camina hasta su lugar y se queda mirando la tumba. Devuelve si ya está.
function settle(ctx, e, job, sx) {
  const { w, grid } = ctx; if (job.stand == null) return true;
  const x = job.stand % grid.w, y = (job.stand / grid.w) | 0;
  if (!job.set) { if (far(w, e, x + 0.5, y + 0.5) < 0.8) { w.get(e, 'Mover').path.length = 0; job.set = true; } else if (!walking(ctx, e)) { if ((job.tries = (job.tries ?? 0) + 1) > 4 || !goTo(ctx, e, x, y)) job.set = true; } if (!job.set) return false; }
  face(w, e, sx + 0.5); return true;
}
// El que ayuda va al lado y después cava también.
function help(ctx, e, job, c, f, q) {
  const { w, tick, grid } = ctx;
  if (f.by == null || f.over) return 'DONE';
  if (f.phase === 'call' || f.phase === 'bye') return 'DONE';               // pasa a ser uno más de los que lo despiden
  const d = far(w, e, q.x, q.y);
  if (f.phase === 'dig') {
    const [sx, sy] = f.site; if (far(w, e, sx + 0.5, sy + 0.5) > 2.4) { if (!walking(ctx, e) && !goTo(ctx, e, sx, sy, { adjacent: true })) return 'FAIL'; return 'RUNNING'; }
    if (walking(ctx, e)) return 'RUNNING';
    job.tile = sy * grid.w + sx; job.act = 'rock'; job.label = `Ayuda a ${f.kind === 'burn' ? 'armar la pira' : 'cavar la tumba'} de ${c.who.name}`; f.dug = Math.min(1, f.dug + 1 / 500); return 'RUNNING';
  }
  job.act = null;
  if (d > 1.2 && (tick % 12 === e % 12 || !walking(ctx, e))) goTo(ctx, e, ...tileOf(q), { maxNodes: 4000 });
  else if (d < 0.7) w.get(e, 'Mover').path.length = 0;
  return 'RUNNING';
}

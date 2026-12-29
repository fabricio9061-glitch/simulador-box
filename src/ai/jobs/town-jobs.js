// Lo que hacen las razas con su torre, su defensa, su taller, su mercado y su puente (world/race-town.js). Todo se hace a la vista: el que mira está arriba,
// el que atiende atrás del mostrador, y el que arregla o fabrica, parado al lado con las manos en eso.
//   Ward: vuelve a cargar la defensa. Workbench: se hace algo en el taller. Barter: pasa por el mercado. Span: pone un tramo del puente.
// Subir a la torre (Lookout) y atender (Tend) son las tareas de la gente, tal cual.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { HOUR } from '../../core/calendar.js?v=642';
import { burst } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { GOOD_FOODS } from '../../data/harvest.js';
import { BRIDGE, LOADS } from '../../data/race-town.js?v=642';
import { finishPlan } from '../../world/build.js';
import { wear as wearBasket } from '../../world/basket.js';
import { feel } from '../../world/feelings.js';
import { bond } from '../../world/social.js';
import { pace, practice } from '../../world/skills.js';
import { frontOf, keeperIn, onCounter, stallOf } from '../../world/stall.js?v=642';
import { storeOf } from '../../world/alien-folk.js?v=642';
import { guardFull, guardsOf, shopOf, spanOf } from '../../world/race-town.js?v=642';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const to = (ctx, e, o, n = 6000) => goTo(ctx, e, ...tileOf(ctx.w.get(o, 'Position')), { adjacent: true, maxNodes: n });
// Adelante de la construcción, a un costado: así se ve qué hace con las manos y no queda tapado atrás. Si no hay lugar, al lado.
const front = (ctx, e, o) => {
  const { w, grid } = ctx, [x, y] = tileOf(w.get(o, 'Position')), s = Math.sign(w.get(e, 'Position').x - x) || 1;
  for (const [dx, dy] of [[s, 1], [-s, 1], [0, 1], [s * 2, 1], [-s * 2, 1]]) if (grid.passable(x + dx, y + dy) && !grid.tree[(y + dy) * grid.w + x + dx] && goTo(ctx, e, x + dx, y + dy, { maxNodes: 6000 })) return true;
  return to(ctx, e, o);
};
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})[k] = ctx.tick + t; };
const facing = (p, x) => { p.dir = 'side'; p.face = Math.sign(x - p.x) || p.face; };
const by = (ctx, e, o, r = 3) => gap(ctx.w.get(e, 'Position'), ctx.w.get(o, 'Position')) <= r;
const doing = (w, type, not, on) => { let n = 0; for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== not && j?.type === type && (on == null || j.on === on)) n++; } return n; };
const EATS = { berries: 0.12, milk: 0.14, meat: 0.22, egg: 0.12, bread: 0.3, fish: 0.18, honey: 0.2, ...GOOD_FOODS };   // lo que llena cada cosa
const room = inv => Math.max(0, (inv.cap ?? 8) - total(inv));

// Con qué se arregla la defensa de cada raza, y qué se ve hacer.
const FIX = {
  dwarf: { item: 'stone', act: 'hammer', dust: 'stone', get: 'Eligiendo una roca pesada', go: 'Llevando una roca a la trampa', do: 'Volviendo a cargar la trampa de rocas' },
  orc: { item: 'wood', act: 'knife', dust: 'wood', get: 'Buscando un palo derecho', go: 'Llevando un palo para las estacas', do: 'Afilando una estaca nueva' },
  elf: { act: 'twine', dust: 'leaf', do: 'Guiando las espinas para que el zarzal se cierre' },
  alien: { act: 'beam', dust: 'spark', do: 'Cargando de luz el velo' },
};
// Lo que cada uno se hace para sí. Los enanos se lo hacen en la fragua (Smith).
const MAKE = {
  orc: { cost: { hide: 2 }, act: 'hammer', do: 'Haciéndose un escudo de cuero', done: 'se hizo su propio escudo', wants: b => b.gear?.k !== 'escudo', give: (w, e, b) => { b.gear = { k: 'escudo', left: 110 }; } },
  elf: { leaf: 1, act: 'twine', do: 'Tejiéndose una cesta en el telar vivo', done: 'se tejió su propia cesta', wants: (b, w, e) => !w.has(e, 'Basket'), give: (w, e) => wearBasket(w, e) },
  alien: { act: 'beam', do: 'Soplando una esfera grande de vidrio', done: 'se hizo una esfera grande', wants: b => b.gear?.k !== 'esfera', give: (w, e, b) => { b.gear = { k: 'esfera', left: 14 }; } },   // aguanta 14 viajes
};
const pays = (w, v, D) => Object.entries(D.cost ?? {}).every(([k, n]) => countOf(storeOf(w, v), k) >= n + 1) && (!D.leaf || (w.get(shopOf(w, v), 'Structure').n ?? 0) >= 1);

// raw: las ganas de subir a la torre y de atender, antes de que su raza dejara solo lo suyo.
export function townScores(ctx, e, S, raw) {
  const { w, grid, tick, village: v } = ctx, race = w.get(e, 'Person').race; if (!race || !v || v.race !== race || v.move || lifeStage(w, e) === 'young') return;
  if (S.Stand > 0 || S.Flash > 0 || S.TreeHide > 0 || S.Flee > 0 || S.FleeFire > 0 || S.Hide > 0) return;
  const b = w.get(e, 'Brain'), job = b.job?.type, n = w.get(e, 'Needs'), m = mindOf(w, e), cd = b.cooldown ?? {}, h = ctx.clock.hour, store = storeOf(w, v), day = h > 6.5 && h < 19; if (!store) return;
  const free = k => job === k || tick >= (cd[k] ?? 0);
  if (raw.Lookout > 0 && free('Lookout')) S.Lookout = raw.Lookout + 0.14;
  if (raw.Tend > 0 && free('Tend')) S.Tend = raw.Tend + 0.14;
  if (n.hunger < 0.35 || (n.thirst ?? 1) < 0.3 || n.energy < 0.25) { if (!['Ward', 'Workbench', 'Span'].includes(job)) return; }
  const F = FIX[race], G = guardsOf(w, v).filter(g => !guardFull(w.get(g, 'Structure')) && !doing(w, 'Ward', e, g));
  if (job === 'Ward') S.Ward = 0.6; else if (G.length && day && free('Ward') && (!F.item || countOf(store, F.item) > 0)) S.Ward = (G.some(g => w.get(g, 'Structure').n < 1) ? 0.56 : 0.36) + m.nervous * 0.12 + (v.scared ? 0.1 : 0);
  const D = MAKE[race], s = shopOf(w, v);
  if (job === 'Workbench') S.Workbench = 0.6; else if (D && s != null && day && free('Workbench') && D.wants(b, w, e) && !doing(w, 'Workbench', e) && pays(w, v, D)) S.Workbench = 0.36 + m.curious * 0.14;
  const t = stallOf(w, v), who = t != null ? keeperIn(w, t) : null;
  if (job === 'Barter') S.Barter = 0.55; else if (who != null && who !== e && free('Barter') && !w.has(e, 'Soldier') && doing(w, 'Barter', e) < 2) S.Barter = 0.3 + m.social * 0.18 + (n.hunger < 0.75 ? 0.12 : 0);
  const B = BRIDGE[race], P = spanOf(grid, v);
  if (job === 'Span') S.Span = 0.6; else if (P && day && free('Span') && !doing(w, 'Span', e) && (!B.item || countOf(store, B.item) + countOf(w.get(e, 'Inventory'), B.item) >= B.n)) S.Span = 0.46;
}

export const TOWN_JOBS = {
  Ward: {
    label: 'Yendo a arreglar la defensa',
    start(ctx, e, job) {
      const { w, village: v } = ctx, F = FIX[v?.race], p = w.get(e, 'Position'); job.ok = false; job.t = 0; if (!F) return;
      job.on = guardsOf(w, v).filter(g => !guardFull(w.get(g, 'Structure')) && !doing(w, 'Ward', e, g)).sort((a, b) => gap(p, w.get(a, 'Position')) - gap(p, w.get(b, 'Position')))[0]; if (job.on == null) return;
      job.phase = F.item ? 'fetch' : 'fix'; if (F.item) job.label = F.get; job.ok = F.item ? to(ctx, e, v.storage) : front(ctx, e, job.on); if (!job.ok) rest(ctx, e, 'Ward', 500);
    },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx, F = FIX[v?.race]; if (!job.ok || !F || !w.has(job.on, 'Structure') || w.get(job.on, 'Structure').loose || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), inv = w.get(e, 'Inventory'), st = w.get(job.on, 'Structure'), q = w.get(job.on, 'Position');
      if (job.phase === 'fetch') {
        if (!by(ctx, e, v.storage, 3.4)) return 'FAIL'; facing(p, w.get(v.storage, 'Position').x + 0.4); job.act = 'pat'; if ((job.pick = (job.pick ?? 30) - 1) > 0) return 'RUNNING'; job.act = null;
        job.got = take(storeOf(w, v), F.item, Math.min(room(inv), LOADS - (st.n ?? 0))); if (!job.got) { rest(ctx, e, 'Ward', 500); return 'FAIL'; } put(inv, F.item, job.got); job.slab = F.item === 'stone'; job.phase = 'fix'; job.label = F.go; return front(ctx, e, job.on) ? 'RUNNING' : 'FAIL';
      }
      if (gap(p, q) > 3) return 'FAIL'; if (guardFull(st)) return 'DONE'; if (F.item && !countOf(inv, F.item)) return 'DONE';
      job.slab = false; facing(p, q.x); job.act = F.act; job.label = F.do; job.left ??= Math.round(130 * pace(w, e, 'build')); if (job.left % 28 === 0) burst(q.x + (rng() - 0.5) * 1.4, q.y + 0.2, F.dust, rng); if (--job.left > 0) return 'RUNNING';
      job.left = null; if (F.item) { take(inv, F.item, 1); job.got--; } st.n = Math.min(LOADS, (st.n ?? 0) + 1); practice(ctx, e, 'build', 0.01); return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.slab = false; const s = storeOf(ctx.w, ctx.village), F = FIX[ctx.village?.race]; if (job.got > 0 && s && F?.item) { const n = take(ctx.w.get(e, 'Inventory'), F.item, job.got); if (n) put(s, F.item, n); job.got = 0; } },
  },

  // En el taller, cada uno se hace lo suyo: queda parado adelante trabajando hasta que lo termina, y se lo lleva puesto.
  Workbench: {
    label: 'Yendo al taller',
    start(ctx, e, job) { const { w, village: v } = ctx, D = MAKE[v?.race]; job.t = 0; job.on = shopOf(w, v); job.phase = D?.cost ? 'fetch' : 'make'; if (D?.cost) job.label = 'Yendo a elegir un cuero'; job.ok = !!D && job.on != null && (D.cost ? to(ctx, e, v.storage) : front(ctx, e, job.on)); if (!job.ok) rest(ctx, e, 'Workbench', 600); },
    step(ctx, e, job) {
      const { w, rng, tick, village: v } = ctx, D = MAKE[v?.race]; if (!job.ok || !D || !w.has(job.on, 'Structure') || w.get(job.on, 'Structure').loose || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), st = w.get(job.on, 'Structure'), q = w.get(job.on, 'Position'), b = w.get(e, 'Brain');
      if (job.phase === 'fetch') { if (!by(ctx, e, v.storage, 3.4) || !pays(w, v, D)) return 'FAIL'; job.paid = {}; for (const [k, n] of Object.entries(D.cost)) job.paid[k] = take(storeOf(w, v), k, n); job.phase = 'make'; job.label = 'Llevando un cuero al taller'; return front(ctx, e, job.on) ? 'RUNNING' : 'FAIL'; }
      if (gap(p, q) > 3) return 'FAIL'; facing(p, q.x); st.busy = tick + 30; job.act = D.act; job.label = D.do; job.left ??= Math.round(320 * pace(w, e, 'build')); if (job.left % 40 === 0) burst(q.x + (p.x - q.x) * 0.5, q.y - 0.1, { orc: 'dust', elf: 'leaf', alien: 'spark' }[v.race], rng); if (--job.left > 0) return 'RUNNING';
      if (D.leaf) { if (!(st.n >= 1)) return 'FAIL'; st.n -= 1; } job.paid = null; D.give(w, e, b); st.made = (st.made ?? 0) + 1; practice(ctx, e, 'build', 0.03); feel(w, e, 'orgullo', D.done, tick, 400); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.paid) { const s = storeOf(ctx.w, ctx.village); if (s) for (const [k, n] of Object.entries(job.paid)) if (n) put(s, k, n); job.paid = null; } },
  },

  // Pasa por el mercado: mira, charla con el que atiende y, si hay algo rico, se lo come ahí mismo.
  Barter: {
    label: 'Yendo a ver qué hay en el mercado',
    start(ctx, e, job) { const { w, grid, village: v } = ctx, t = job.on = stallOf(w, v), f = t != null ? frontOf(w, grid, t) : null; job.t = 0; job.ok = !!f && goTo(ctx, e, ...f, { maxNodes: 6000 }); if (!job.ok) rest(ctx, e, 'Barter', 2 * HOUR); },
    step(ctx, e, job) {
      const { w, rng, tick, village: v } = ctx, t = job.on; if (!job.ok || t !== stallOf(w, v) || ++job.t > 2000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const who = keeperIn(w, t), p = w.get(e, 'Position'), q = w.get(t, 'Position'); if (gap(p, q) > 3) return 'FAIL'; if (who == null) { rest(ctx, e, 'Barter', HOUR); return 'FAIL'; }
      if (Math.abs(q.x - p.x) > 0.7) facing(p, q.x); else p.dir = 'up';
      const items = onCounter(w, t), n = w.get(e, 'Needs'); job.pick ??= n.hunger < 0.9 ? Object.keys(items).filter(k => items[k] > 0 && EATS[k]).sort((a, b) => EATS[b] - EATS[a])[0] ?? '' : '';
      job.left ??= 110; job.act = job.left > 60 ? null : job.pick ? 'reach' : null; job.label = job.left > 60 || !job.pick ? 'Charlando en el mercado' : 'Comiendo algo en el mercado'; if (--job.left > 0) return 'RUNNING';
      if (job.pick && take(w.get(t, 'Inventory'), job.pick, 1)) { n.hunger = Math.min(1, n.hunger + EATS[job.pick]); w.get(t, 'Structure').deals = (w.get(t, 'Structure').deals ?? 0) + 1; }
      bond(w, e, who, 0.05); bond(w, who, e, 0.03); feel(w, e, 'alegria', 'pasó un rato lindo en el mercado', tick, 300); rest(ctx, e, 'Barter', (5 + rng() * 6) * HOUR); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // El puente, de a un tramo y desde la orilla de acá: para poner uno hay que pararse en el anterior.
  Span: {
    label: 'Yendo a hacer el puente',
    start(ctx, e, job) {
      const { w, grid, village: v } = ctx, B = BRIDGE[v?.race], P = B && spanOf(grid, v); job.t = 0; job.ok = false; if (!P) return; job.tile = P.i; grid.planReserved.set(P.i, e);
      job.phase = B.item && countOf(w.get(e, 'Inventory'), B.item) < B.n ? 'fetch' : 'lay'; if (job.phase === 'fetch') job.label = 'Yendo a buscar con qué hacer el puente';
      job.ok = job.phase === 'fetch' ? to(ctx, e, v.storage) : this.toSite(ctx, e, job); if (!job.ok) rest(ctx, e, 'Span', TPD / 6);
    },
    toSite(ctx, e, job) { const W = ctx.grid.w; return goTo(ctx, e, job.tile % W, (job.tile / W) | 0, { adjacent: true, maxNodes: 9000 }); },
    step(ctx, e, job) {
      const { w, grid, rng, tick, village: v } = ctx, B = BRIDGE[v?.race]; if (!job.ok || !B || grid.plan[job.tile] !== 18 || ++job.t > 4000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), inv = w.get(e, 'Inventory'), x = job.tile % grid.w + 0.5, y = ((job.tile / grid.w) | 0) + 0.5;
      if (job.phase === 'fetch') { if (!by(ctx, e, v.storage, 3.4)) return 'FAIL'; const need = B.n - countOf(inv, B.item); if (room(inv) < need) { rest(ctx, e, 'Span', 400); return 'FAIL'; } job.got = take(storeOf(w, v), B.item, need); put(inv, B.item, job.got); if (countOf(inv, B.item) < B.n) { rest(ctx, e, 'Span', 600); return 'FAIL'; } job.phase = 'lay'; job.slab = B.item === 'stone'; job.label = 'Llevando lo que hace falta para el puente'; if (this.toSite(ctx, e, job)) return 'RUNNING'; rest(ctx, e, 'Span', TPD / 6); return 'FAIL'; }
      if (Math.hypot(p.x - x, p.y - y) > 2.2) return 'FAIL'; job.slab = false; if (Math.abs(x - p.x) > 0.4) facing(p, x); else p.dir = y < p.y ? 'up' : 'down';
      job.act = B.act; job.label = B.doing; job.left ??= Math.round(170 * pace(w, e, 'build')); if (job.left % 30 === 0) burst(x, y, rng() < 0.4 ? 'splash' : B.dust, rng); if (--job.left > 0) return 'RUNNING';
      if (B.item && take(inv, B.item, B.n) < B.n) return 'FAIL'; job.got = 0; finishPlan(grid, job.tile); practice(ctx, e, 'build', 0.03); feel(w, e, 'orgullo', 'puso un tramo del puente', tick, 300); return 'DONE';
    },
    end(ctx, e, job) { const { w, grid } = ctx; job.act = null; job.slab = false; if (grid.planReserved.get(job.tile) === e) grid.planReserved.delete(job.tile); const B = BRIDGE[ctx.village?.race], s = storeOf(w, ctx.village); if (job.got > 0 && B?.item && s) { put(s, B.item, take(w.get(e, 'Inventory'), B.item, job.got)); job.got = 0; } },
  },
};
export function townThought(w, e) {
  const j = w.get(e, 'Brain')?.job, r = w.get(e, 'Person')?.race; if (!r) return null;
  if (j?.type === 'Ward') return { dwarf: 'Bien trabada, y que se suelte sola cuando haga falta.', orc: 'Bien en punta. Que se le note de lejos.', elf: 'Las espinas no son maldad. Son un «hasta acá».', alien: 'Un poco de mi luz, por si vienen de noche.' }[r];
  if (j?.type === 'Workbench') return { orc: 'Dos cueros bien cosidos paran un zarpazo.', elf: 'Una hebra por arriba, otra por abajo. El telar me ayuda.', alien: 'Si soplo parejo, no se rompe.' }[r] ?? null;
  if (j?.type === 'Barter') return j.pick ? 'Eso huele rico. Me llevo uno.' : 'No necesito nada. Vine a charlar.';
  if (j?.type === 'Span') return 'Del otro lado también hay mundo.';
  return null;
}

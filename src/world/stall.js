// El puesto de mercado: un mostrador con toldo donde se cambian cosas con los que vienen de otros pueblos.
//
// · Lo levanta el pueblo que ya comercia (wantsMarket): dos veces entre las que salieron ellos y las que vino alguien.
// · Atiende el que tiene ganas (tendScore): al que le gusta la gente, al curioso y al que ya sabe regatear les tira más. Va al almacén, elige lo que
//   al pueblo le sobra, lo carga, lo acomoda sobre el mostrador y se queda unas horas. Al cerrar, lleva todo de vuelta. Lo del mostrador está ahí de
//   verdad (el Inventory del puesto): si falta comida, se guarda y no se atiende.
// · El comerciante va al puesto en vez de ir al almacén (ai/jobs/trade-jobs.js), y apoya lo suyo en el mostrador. Si no hay nadie, sale alguien, como
//   siempre. Lo que acordaron y no está a mano, el que atiende va a buscarlo al almacén y vuelve (Haggle).
import { hourOf, HOUR } from '../core/calendar.js?v=845';
import { countOf, put, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { mindOf } from '../ai/mind.js';
import { bundle, count, pack } from './market.js';
import { LOAD, storeOf, viewOf } from './trade.js?v=845';
import { skill, practice } from './skills.js';
import { nameOf } from './family.js';
import { keepsOwn } from './economy.js?v=845';

const OPEN = 8, CLOSE = 18, STEP_IN = 14, BEHIND = 0.11;                   // BEHIND: dónde se para el que atiende, detrás del mostrador (el dibujo: STALL_AT en render/houses.js)
const at = (w, e) => w.get(e, 'Position'), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), tile = p => [Math.floor(p.x), Math.floor(p.y)];

export const stallOf = (w, v) => (v?.stall != null && w.get(v.stall, 'Structure')?.kind === 'market' ? v.stall : null);
export const wantsMarket = v => !v.ice && !v.race && v.huts.length >= 3 && (v.deals?.length ?? 0) + (v.visits ?? 0) >= 2;
export const onCounter = (w, t) => (t != null ? w.get(t, 'Inventory')?.items ?? {} : {});
// Todo lo del pueblo que se puede cambiar: lo del almacén y lo que está sobre el mostrador.
export function stockOf(w, v) {
  const t = stallOf(w, v), all = { ...(storeOf(w, v)?.items ?? {}) };
  if (t != null) for (const [k, n] of Object.entries(onCounter(w, t))) all[k] = (all[k] ?? 0) + n;
  return all;
}
export function makeMarket(w, grid, village, x, y) {
  const b = w.create();
  w.add(b, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(b, 'Structure', { kind: 'market', name: 'Puesto de mercado', owners: [], beds: 0, village: village?.id ?? 0, deals: 0 });
  w.add(b, 'Inventory', { items: {}, cap: 40 });
  grid.blocked[y * grid.w + x] = 1;
  if (village) village.stall = b;
  return b;
}

// ---- detrás del mostrador ----
// El que está atendiendo (o yendo a atender) en el puesto t, o null.
export function keeperOf(w, t) {
  const e = t != null ? w.get(t, 'Structure')?.keeper : null; if (e == null || !w.has(e, 'Health') || w.has(e, 'Carcass')) return null;
  const j = w.get(e, 'Brain')?.job; return j && j.booth === t && (j.type === 'Tend' || j.type === 'Haggle' || j.type === 'ShopKeep') ? e : null;
}
export const inBooth = (w, e, t) => { const p = at(w, e), q = at(w, t); return !!p && !!q && Math.abs(p.x - q.x) < 0.04 && Math.abs(p.y - q.y - BEHIND) < 0.04; };
export const keeperIn = (w, t) => { const e = keeperOf(w, t); return e != null && inBooth(w, e, t) ? e : null; };   // ya está en su lugar
// ¿Se lo dibuja con el puesto? (entity-render.js)
export const boothed = (w, e) => { const t = w.get(e, 'Brain')?.job?.booth; return t != null && w.has(t, 'Structure') && !(w.get(t, 'Structure').char > 0.3) && keeperIn(w, t) === e; };
export function walk(ctx, e, [x, y], opts) {
  const p = at(ctx.w, e), path = findPath(ctx.grid, ...tile(p), x, y, { maxNodes: 8000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null;
}
// Va hasta el puesto, por atrás o por un costado: por adelante está el mostrador.
export function toBooth(ctx, e, job, t) {
  const { w, grid } = ctx, [x, y] = tile(at(w, t)); job.booth = t; job.slip = null; w.get(t, 'Structure').keeper = e;
  if (inBooth(w, e, t)) { w.get(e, 'Mover').path = []; return true; }
  for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [-1, -1], [1, -1]]) if (grid.passable(x + dx, y + dy) && walk(ctx, e, [x + dx, y + dy])) return true;
  return walk(ctx, e, [x, y], { adjacent: true });
}
// Los últimos pasos, hasta quedar detrás del mostrador. true cuando ya está.
export function slipIn(ctx, e, job, t) {
  const { w } = ctx, m = w.get(e, 'Mover'), p = at(w, e), q = at(w, t); if (m.path.length) return false;
  m.vx = m.vy = 0; job.seat = 1;
  if (inBooth(w, e, t)) { p.x = q.x; p.y = q.y + BEHIND; return true; }
  const s = (job.slip ??= { x: p.x, y: p.y, k: 0 }), k = ++s.k / STEP_IN; if (gap(s, q) > 2.6) return null;   // no llegó
  p.x = s.x + (q.x - s.x) * k; p.y = s.y + (q.y + BEHIND - s.y) * k; p.dir = 'side'; p.face = Math.sign(q.x - s.x) || p.face; return false;
}
// La casilla de adelante donde se para el que viene a comprar: mejor un poco al costado, así se ve el mostrador.
export function frontOf(w, grid, t) {
  const [x, y] = tile(at(w, t)); return [[1, 1], [-1, 1], [0, 1], [2, 1], [-2, 1]].map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => grid.passable(a, b) && !grid.tree[b * grid.w + a]) ?? null;
}

// ---- quién atiende ----
const seen = new WeakMap();                                                // qué hay para ofrecer: mirarlo cuesta, así que se recuerda un rato
function offers(w, v, tick) {
  const S = seen.get(v); if (S && tick - S.at < 300 && tick >= S.at) return S.n;
  const n = count(pack(viewOf(w, v), null, LOAD)); seen.set(v, { at: tick, n }); return n;
}
const isOpen = tick => { const h = hourOf(tick); return h >= OPEN && h < CLOSE; };
// ¿Se ve venir a alguien con un fardo, o ya está esperando?
function comer(w, v, t) {
  const q = at(w, t); for (const o of w.query('Person', 'Brain', 'Position')) { const T = w.get(o, 'Brain').trade; if (T && T.to === (v.id ?? 0) && (T.phase === 'visit' || T.phase === 'deal') && gap(at(w, o), q) < 26) return o; } return null;
}
export function tendScore(ctx, e) {
  const { w, grid, tick, village: v } = ctx, t = stallOf(w, v); if (t == null || !storeOf(w, v)) return 0;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), on = b.job?.type === 'Tend', st = w.get(t, 'Structure'), busy = keeperOf(w, t);
  if ((busy != null && busy !== e) || b.host || b.trade || b.envoy || b.guest || lifeStage(w, e) === 'young' || w.has(e, 'Sick') || w.has(e, 'Soldier') || st.char > 0.3) return 0;
  if (on && job1(b.job)) return 1;                                         // con las cosas encima, termina de llevarlas
  if (!on && (n.hunger < 0.45 || (n.thirst ?? 1) < 0.45 || n.energy < 0.35 || (n.warm ?? 1) < 0.4)) return 0;
  const left = count(onCounter(w, t)), m = mindOf(w, e), like = 0.16 * m.social + 0.08 * m.curious + 0.25 * skill(w, e, 'trade') - 0.08 * m.active;
  if (left && (st.due || v.lowFood || !isOpen(tick) || grid.storm)) return ctx.clock.isNight && !v.lowFood ? 0.3 : 0.5 + like * 0.5;   // hay que guardar
  if (v.lowFood || !isOpen(tick) || grid.storm || (!left && offers(w, v, tick) < 3)) return 0;
  return (comer(w, v, t) != null ? 0.5 : 0.28) + like;
}
const job1 = j => j.phase === 'bring' || j.phase === 'store';

const holds = bag => Object.keys(bag ?? {}).length > 0;
export const STALL_JOBS = {
  Tend: {
    label: 'Yendo a atender el puesto de mercado',
    start(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, t = stallOf(w, v), who = keeperOf(w, t); job.ok = false; if (t == null || !storeOf(w, v) || (who != null && who !== e)) return;
      const st = w.get(t, 'Structure'), left = count(onCounter(w, t)); job.booth = t; job.bag = null; job.left = Math.round((2 + ctx.rng() * 2.5) * HOUR);
      if (left && (st.due || v.lowFood || !isOpen(tick) || grid.storm)) { job.phase = 'pack'; job.label = 'Yendo a guardar lo que quedó en el puesto'; job.ok = toBooth(ctx, e, job, t); }
      else if (left) { job.phase = 'mind'; job.ok = toBooth(ctx, e, job, t); }
      else { job.phase = 'load'; job.label = 'Yendo al almacén a buscar qué ofrecer en el puesto'; st.keeper = e; job.ok = this.toStore(ctx, e, job); }
    },
    toStore(ctx, e, job) { job.seat = null; job.slip = null; return walk(ctx, e, tile(at(ctx.w, ctx.village.storage)), { adjacent: true }); },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, t = job.booth, m = w.get(e, 'Mover'), n = w.get(e, 'Needs'), inv = w.get(e, 'Inventory'), store = storeOf(w, v);
      if (!job.ok || !store || stallOf(w, v) !== t || keeperOf(w, t) !== e) return 'FAIL';   // (también si cambió de pueblo mientras atendía)
      const p = at(w, e), st = w.get(t, 'Structure'), box = w.get(t, 'Inventory');
      if (job.phase === 'load') {                                          // elige lo que sobra: de lo que el pueblo necesita no se lleva nada
        if (m.path.length) return 'RUNNING';
        if (gap(p, at(w, v.storage)) > 4.2) return 'FAIL';
        for (const k of Object.keys(inv.items)) { const q = take(inv, k, countOf(inv, k)); put(store, k, q); keepsOwn(v, e, k, q); }
        const bag = pack(viewOf(w, v), null, Math.max(4, Math.min(12, inv.cap))); job.bag = {};
        if (count(bag) < 3) { seen.delete(v); return 'DONE'; }
        for (const k in bag) { const q = take(store, k, bag[k]); if (q) { put(inv, k, q); job.bag[k] = q; } }
        job.phase = 'bring'; job.label = `Llevando al puesto ${bundle(job.bag)}`; return toBooth(ctx, e, job, t) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'store') {                                         // de vuelta en el almacén, con todo
        if (m.path.length) return 'RUNNING';
        if (gap(p, at(w, v.storage)) > 4.2) return 'FAIL';
        for (const k of Object.keys(job.full ? inv.items : job.bag)) put(store, k, take(inv, k, job.full ? countOf(inv, k) : job.bag[k])); job.bag = null; job.took = false; seen.delete(v); return 'DONE';
      }
      const into = slipIn(ctx, e, job, t); if (into === null) return 'FAIL'; if (!into) return 'RUNNING';
      p.dir = 'down';
      if (job.phase === 'bring') {                                         // lo acomoda sobre el mostrador, de a una cosa
        if ((job.t = (job.t ?? 0) + 1) % 14) { job.act = 'pat'; return 'RUNNING'; }
        const k = Object.keys(job.bag)[0]; if (k) { put(box, k, take(inv, k, Math.min(job.bag[k], countOf(inv, k)))); delete job.bag[k]; }
        if (holds(job.bag)) return 'RUNNING';
        job.bag = null; job.act = null; job.phase = 'mind'; return 'RUNNING';
      }
      if (job.phase === 'mind') {
        const over = --job.left <= 0 || st.due || v.lowFood || !isOpen(tick) || grid.storm || !count(box.items) || n.hunger < 0.32 || (n.thirst ?? 1) < 0.32 || n.energy < 0.18 || (n.warm ?? 1) < 0.25;
        if (!over) {
          if (tick >= (job.look ?? 0)) { job.look = tick + 40 + Math.floor(ctx.rng() * 60); job.gaze = Math.floor(ctx.rng() * 4); job.see = comer(w, v, t); job.label = job.see != null ? `Esperando en el puesto a ${nameOf(w, job.see)}, que viene a comerciar` : `Atendiendo el puesto: ofrece ${bundle(box.items)}`; if (tick % 3 === 0) practice(ctx, e, 'trade', 0.002); }
          if (job.gaze > 1) { p.dir = 'side'; p.face = job.gaze > 2 ? 1 : -1; } job.act = null; return 'RUNNING';
        }
        job.phase = 'pack'; job.t = 0; job.label = 'Guardando lo que quedó en el puesto';
      }
      if (job.phase === 'pack') {                                          // cierra: junta todo y lo lleva al almacén
        if ((job.t = (job.t ?? 0) + 1) < 30) { job.act = 'pat'; return 'RUNNING'; }
        job.act = null; job.bag = {}; for (const k in box.items) { const q = put(inv, k, box.items[k]); box.items[k] -= q; if (q) job.bag[k] = q; if (!box.items[k]) delete box.items[k]; }
        st.due = count(box.items) > 0; job.full = st.due && !count(job.bag);   // lo que no le entra queda para otro viaje; si no le entra nada, primero deja lo suyo
        if (!count(job.bag) && !job.full) return 'DONE';
        job.took = true; job.phase = 'store'; job.label = job.full ? 'Yendo al almacén a hacer lugar en la bolsa' : `Llevando al almacén ${bundle(job.bag)}`; return this.toStore(ctx, e, job) ? 'RUNNING' : 'FAIL';
      }
      return 'FAIL';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, st = job.booth != null && w.get(job.booth, 'Structure'); job.act = null;
      if (st && st.keeper === e && w.get(e, 'Brain').host == null) st.keeper = null;
      if (job.left <= 0) (w.get(e, 'Brain').cooldown ??= {}).Tend = tick + 8 * HOUR;   // ya atendió un buen rato: que siga otro
    },
  },
};
export function tendThought(w, e) {
  const j = w.get(e, 'Brain')?.job; if (j?.type !== 'Tend') return null;
  return { load: 'A ver qué nos sobra, para ofrecerlo en el puesto.', bring: 'Esto le puede servir a alguien de afuera.', pack: 'Por hoy está. Guardo todo.', store: 'Lo dejo en el almacén, que ahí no se pierde.' }[j.phase] ?? (j.see != null ? 'Ahí viene alguien con un fardo. ¿Qué traerá?' : 'Ojalá pase alguien de otro pueblo por acá.');
}

// Lo que hace la gente con las ballenas (world/whaling.js): sacarle la grasa a la varada, salir en el barco ballenero y descargarlo.
import { DRY_MEATS, RAW_MEATS } from '../../data/meats.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { burst } from '../../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { practice, pace } from '../../world/skills.js';
import { hasKnife, wearKnife } from '../../world/bow.js?v=945';
import { dropPoint } from '../../world/stockpile.js';
import { rescueStranded } from '../../world/fishing.js';
import { nameOf } from '../../world/family.js';
import { goAbroad, tookAbroad } from '../../world/claims.js?v=945';
import { bodyFor, bodyById, stock, wantsMeat, shipToUnload, tripText, held } from '../../world/whaling.js?v=945';
import { FOODS } from './villager-jobs.js';

const CUT = 120, EXTRA = 8;                                              // cuánto tarda en cortar una carga; cuánto más lleva al hombro
const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, { gates: true, maxNodes: 9000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const storeOf = (ctx, e) => { const st = ctx.w.get(e, 'Home')?.storage; return st != null && ctx.w.has(st, 'Inventory') ? st : null; };
const tired = (ctx, e, job, k) => { job.ok = false; (ctx.w.get(e, 'Brain').cooldown ??= {})[job.type] = ctx.tick + k; };
// A cuánto queda del cuerpo: es largo, así que se lo puede trabajar desde la cabeza hasta la cola.
const gap = (o, x, y) => Math.hypot(Math.max(0, Math.abs(x - o.x) - 1.5 * (o.sz ?? 1)), y - o.y);
const REACH = 1.15;
// Un lugar libre al costado de la ballena, el que quede más a mano.
function besideWhale(ctx, e, o) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), used = [], c = [];
  for (const q of w.query('Person', 'Brain')) { const j = w.get(q, 'Brain').job; if (q !== e && j?.type === 'Flense' && j.spot) used.push(j.spot); }
  for (let y = Math.floor(o.y) - 2; y <= Math.floor(o.y) + 2; y++) for (let x = Math.floor(o.x) - 3; x <= Math.floor(o.x) + 3; x++) {
    if (!grid.passable(x, y, true) || used.some(s => s[0] === x && s[1] === y)) continue;
    const g = gap(o, x + 0.5, y + 0.5); if (g > REACH) continue;
    c.push([x, y, Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) + (g < 0.35 ? 3 : 0)]);   // encima del lomo, solo si no hay otro lugar
  }
  c.sort((a, b) => a[2] - b[2]);
  for (const [x, y] of c.slice(0, 5)) if (goTo(ctx, e, x, y)) return [x, y];
  return null;
}
function carryHome(ctx, e, job, label) {
  const { w, village } = ctx, st = storeOf(ctx, e), p = w.get(e, 'Position'); if (st == null) return false;
  job.to = dropPoint(w, village, st, p.x, p.y); job.phase = 'home'; job.act = null; job.label = label;
  return goTo(ctx, e, ...tileOf(w.get(job.to, 'Position')), { adjacent: true });
}
function shoulder(ctx, e, job) { const inv = ctx.w.get(e, 'Inventory'); if (!job.loaded) { job.cap0 = inv.cap; inv.cap = (inv.cap ?? 8) + EXTRA; job.loaded = true; } return inv; }
function drop(ctx, e, job) {                                             // deja todo en el almacén; devuelve qué trajo
  const { w } = ctx, inv = w.get(e, 'Inventory'), dest = w.has(job.to, 'Inventory') ? job.to : storeOf(ctx, e), out = {};
  if (dest != null) for (const k of Object.keys(inv.items)) { const n = take(inv, k, countOf(inv, k)); if (n > 0) { put(w.get(dest, 'Inventory'), k, n); out[k] = n; } }
  if (job.loaded) { inv.cap = job.cap0 ?? 8; job.loaded = false; }
  return out;
}
const lighten = (ctx, e, job) => { job.act = null; if (job.loaded) { ctx.w.get(e, 'Inventory').cap = job.cap0 ?? 8; job.loaded = false; } };

export const WHALE_JOBS = {
  // La ballena que dejó el mar: va hasta ella, corta una carga y la lleva.
  Flense: {
    label: 'Yendo a la ballena de la playa',
    start(ctx, e, job) {
      const { w, grid, village } = ctx, st = storeOf(ctx, e), o = st != null ? bodyFor(ctx, e, w.get(st, 'Inventory'), ctx.villagers ?? 6) : null;
      job.ok = false; if (!o) return tired(ctx, e, job, 300);
      job.bid = o.bid; job.phase = 'go'; job.spot = besideWhale(ctx, e, o);
      if (!job.spot) return tired(ctx, e, job, 700);
      goAbroad(ctx, job, Math.floor(o.y) * grid.w + Math.floor(o.x), 'game');
      job.ok = !!village;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village } = ctx; if (!job.ok) return 'FAIL';
      if (job.abroad?.held > tick) return 'RUNNING';                     // lo están echando (ai/jobs/claim-jobs.js)
      if (walking(ctx, e)) return 'RUNNING';
      if (job.phase === 'home') {
        const got = drop(ctx, e, job);
        if (got.blubber && !village.whaleSaid?.includes(job.bid)) { (village.whaleSaid = [job.bid]); (village.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${nameOf(w, e)} trajo la primera carga de grasa de la ballena: van a hacer aceite` }); }
        return 'DONE';
      }
      const o = bodyById(grid, job.bid); if (!o) return 'FAIL';
      const p = w.get(e, 'Position');
      if (gap(o, p.x, p.y) > REACH + 0.6) return 'FAIL';                   // el cuerpo se corrió
      if (job.phase === 'go') { job.phase = 'cut'; job.left = Math.round(CUT * pace(w, e, 'hunt') * (hasKnife(w, e) ? 0.65 : 1)); }
      job.label = 'Cortando la grasa de la ballena'; job.act = 'knife'; job.tile = Math.floor(o.y) * grid.w + Math.floor(o.x);
      p.dir = 'side'; if (Math.abs(o.x - p.x) > 0.2) p.face = Math.sign(o.x - p.x);
      if (--job.left > 0) return 'RUNNING';
      stock(o); wearKnife(w, e);
      const inv = shoulder(ctx, e, job), store = w.get(storeOf(ctx, e), 'Inventory'), room = () => Math.max(0, inv.cap - total(inv)); let n = 0;
      if (o.bon > 0) { const k = put(inv, 'bones', Math.min(2, o.bon)); o.bon -= k; n += k; }
      if (wantsMeat(o, store, ctx.villagers ?? 6)) {
        const k = put(inv, 'whaleMeat', Math.min(Math.ceil(room() / 2), Math.floor(o.meat / 3))); o.meat -= k * 3; n += k;
        const car = o.ce != null ? w.get(o.ce, 'Carcass') : null; if (car?.whale === o.bid) car.meat = Math.min(car.meat, o.meat);
      }
      { const k = put(inv, 'blubber', Math.min(room(), o.blub)); o.blub -= k; n += k; }
      if (!n) return 'DONE';
      burst(o.x, o.y - 0.2, 'dust', rng); practice(ctx, e, 'hunt', 0.02); tookAbroad(ctx, e, job); job.abroad = null;
      return carryHome(ctx, e, job, 'Llevando al almacén lo que sacó de la ballena') ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { lighten(ctx, e, job); },
  },

  // Salir en el barco ballenero: lleva algo de comer, sube y navega con los demás hasta que el barco vuelve.
  WhaleHunt: {
    label: 'Yendo al barco ballenero',
    start(ctx, e, job) {
      const { w, village } = ctx, c = village?.whaleCall, st = storeOf(ctx, e);
      job.ok = false; if (!c || st == null || !w.has(c.ship, 'Boat')) return;
      job.ship = c.ship; job.phase = 'food'; job.label = 'Buscando comida para el viaje';
      job.ok = goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true });
    },
    step(ctx, e, job) {
      const { w, village, tick } = ctx, bt = w.get(job.ship, 'Boat'), inv = w.get(e, 'Inventory'), n = w.get(e, 'Needs');
      if (!job.ok || !bt) return 'FAIL';
      if (!job.aboard) {
        if (village?.whaleCall?.ship !== job.ship) return 'FAIL';          // ya zarpó, o no salió
        if (walking(ctx, e)) return 'RUNNING';
        if (job.phase === 'food') {
          const store = w.get(storeOf(ctx, e), 'Inventory');
          for (const k of Object.keys(inv.items)) put(store, k, take(inv, k, countOf(inv, k)));
          for (const k of ['dfish', ...DRY_MEATS, 'bread', 'fish', ...RAW_MEATS, 'wheat', 'berries', 'walnut', 'apple', 'oil']) { const room = 4 - total(inv); if (room > 0) put(inv, k, take(store, k, room)); }
          job.phase = 'dock'; job.label = 'Yendo al barco ballenero';
          return goTo(ctx, e, ...tileOf(w.get(bt.dock, 'Position')), { maxNodes: 12000 }) ? 'RUNNING' : 'FAIL';
        }
        const d = w.get(bt.dock, 'Position'), p = w.get(e, 'Position'); if (Math.hypot(d.x - p.x, d.y - p.y) > 1.6) return 'FAIL';
        (bt.hands ??= []).push(e); job.aboard = true; job.row = true;
        return 'RUNNING';
      }
      if (!bt.trip && village?.whaleCall?.ship !== job.ship) {               // volvieron (o no salió): reman hasta el muelle
        const d = w.get(bt.dock, 'Position'), p = w.get(e, 'Position'); if (!d) return 'DONE';
        if (!job.ashore) { job.ashore = job.row = true; job.act = null; job.label = 'Volviendo a tierra en el bote'; bt.hands = (bt.hands ?? []).filter(o => o !== e); }
        const l = Math.hypot(d.x - p.x, d.y - p.y); if (l < 0.4) return 'DONE';
        p.x += (d.x - p.x) / l * 0.07; p.y += (d.y - p.y) / l * 0.07; p.dir = 'side'; p.face = Math.sign(d.x - p.x) || 1;
        return 'RUNNING';
      }
      const T = bt.trip, k = bt.hands?.indexOf(e) ?? 0;
      job.label = tripText(T); w.get(e, 'Mover').path.length = 0;
      job.act = T?.ph === 'flense' ? (k % 2 ? 'stir' : 'knife') : k === 0 && T?.act ? 'thrust' : T?.ph === 'tow' && k > 1 ? 'twine' : null;
      if ((n.thirst ?? 1) < 0.5) n.thirst = 1;                           // el barril de agua de a bordo
      if (n.hunger < 0.5) { const f = Object.keys(inv.items).find(q => inv.items[q] > 0 && FOODS[q]); if (f && take(inv, f, 1)) n.hunger = Math.min(1, n.hunger + FOODS[f]); }
      if ((!T || T.ph === 'sail' || T.ph === 'home') && n.energy < 0.6) n.energy = Math.min(1, n.energy + 0.0004);   // descansan por turnos mientras navegan
      if (T && tick % 600 === 0) practice(ctx, e, k === 0 ? 'hunt' : 'fish', 0.02);
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, grid } = ctx, bt = w.get(job.ship, 'Boat'); job.act = null;
      if (bt?.hands) bt.hands = bt.hands.filter(o => o !== e);
      if (!job.aboard) return;
      job.aboard = false;
      const d = bt && w.get(bt.dock, 'Position'), p = w.get(e, 'Position'); if (d && p) { p.x = d.x; p.y = d.y; }
      rescueStranded(w, grid);
    },
  },

  // Descargar el barco: de la bodega al almacén, entre todos los que quieran ayudar.
  UnloadShip: {
    label: 'Yendo a descargar el barco ballenero',
    start(ctx, e, job) {
      const { w } = ctx; job.ship = shipToUnload(w, ctx.village); job.phase = 'go';
      job.ok = job.ship != null && storeOf(ctx, e) != null && goTo(ctx, e, ...tileOf(w.get(w.get(job.ship, 'Boat').dock, 'Position')), { maxNodes: 12000 });
      if (!job.ok) tired(ctx, e, job, 400);
    },
    step(ctx, e, job) {
      const { w } = ctx; if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (job.phase === 'home') { drop(ctx, e, job); return 'DONE'; }
      const bt = w.get(job.ship, 'Boat'); if (!bt || bt.trip || !held(bt)) return 'FAIL';
      if (job.phase === 'go') { job.phase = 'lift'; job.left = 40; job.label = 'Bajando la carga del barco ballenero'; }
      if (--job.left > 0) return 'RUNNING';
      const inv = shoulder(ctx, e, job);
      for (const k of ['whaleMeat', 'meat', 'oil', 'bones']) put(inv, k, take(bt.hold, k, Math.min(countOf(bt.hold, k), Math.max(0, inv.cap - total(inv)))));
      return carryHome(ctx, e, job, 'Llevando la carga del barco al almacén') ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { lighten(ctx, e, job); },
  },
};
// Lo que piensa (desde ai/human-mind.js).
export function whaleThought(w, e) {
  const j = w.get(e, 'Brain').job, fem = w.get(e, 'Sex')?.sex === 'F';
  if (j?.type === 'Craft' && j.recipe === 'whaleoil') return 'Hay que revolver sin parar para que la grasa no se queme.';
  if (j?.type === 'Flense') return j.phase === 'home' ? 'Con esto hay luz para muchas noches.' : j.phase === 'cut' ? 'Es enorme. El mar nos hizo un regalo.' : 'Una ballena entera en la playa... no la vamos a dejar pudrir.';
  if (j?.type === 'UnloadShip') return 'Cuánto aceite trajeron. ¡Y todo eso salió de una sola!';
  if (j?.type !== 'WhaleHunt') return '';
  const T = w.get(j.ship, 'Boat')?.trip;
  if (!j.aboard || !T) return `Me da miedo, pero quiero ir. Allá afuera no hay nada más grande.`;
  return { sail: 'Mirar el agua. Donde sople, ahí está.', chase: '¡Ahí sopla! Despacio, que no nos oiga.', tow: `¡Nos arrastra! Estoy agarrad${fem ? 'a' : 'o'} de lo que puedo.`, flense: 'Hay que sacarle todo antes de que lleguen los tiburones.', home: T.got ? 'Volvemos cargados.' : 'Volvemos con las manos vacías.' }[T.ph] ?? '';
}

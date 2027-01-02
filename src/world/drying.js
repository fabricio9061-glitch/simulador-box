// El secadero: donde el pueblo cuelga pescado y carne para que duren.
//
// Cómo es de verdad: el pescado se abre al medio y se ata de la cola; la carne se corta en tiras finas y largas. Colgados de varas, el sol y el viento
// les sacan el agua en unos días, y secos aguantan meses. Si llueve no se secan, y si llueve mucho se pudren.
// (Lewis y Clark, carne seca: https://lewis-clark.org/tools-and-techniques/cooking/making-jerky/ · pescado en varas: https://en.wikipedia.org/wiki/Shutki)
//
// Lo pide el pueblo cuando le sobra pescado o carne. Nadie manda a nadie: el que ve que se va a echar a perder, y tiene ganas, busca lo fresco en el
// almacén, lo cuelga y otro día alguien lo descuelga (Dry). Se deja sin colgar lo que van a comer enseguida (KEEP por persona).
// Structure.hang: [{ k: 'fish' o la carne que sea, d: cuánto se secó (0 a 1), wet: cuánto se mojó, s: en qué lugar de la vara }].
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf, put, take, total } from '../entities/inventory.js';
import { DRIED, DRY_MEATS, RAW_MEATS } from '../data/meats.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { findPath } from '../ai/pathfinding.js';
import { tileOf } from '../ai/senses.js';
import { mindOf } from '../ai/mind.js';
import { offHours } from './watch.js?v=907';

export const RACK_ROOM = 12, DRY_OF = { fish: 'dfish', ...DRIED };
const DAYS = 0.8, ROTS = 0.9, KEEP = 0.5, STEP = 100;                       // días de sol que tarda (de noche va más lento), y días de lluvia que aguanta
const FRESH = ['fish', ...RAW_MEATS], MANY = 3;                                  // MANY: con cuántas piezas vale la pena el viaje
const tally = (grid, k, n = 1) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + n; };
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };

export const rackOf = (w, v) => (v?.rack != null && w.has(v.rack, 'Structure') && w.get(v.rack, 'Structure').kind === 'rack' ? v.rack : null);
export const hungOn = st => st?.hang ?? [];
export const stageOf = p => (p.d >= 1 ? 2 : p.d > 0.4 ? 1 : 0);
const readyOn = st => hungOn(st).filter(p => p.d >= 1).length;
const fresh = inv => FRESH.reduce((n, k) => n + countOf(inv, k), 0);
// Lo fresco que sobra: se guarda una comida cada dos personas, y si ya hay otra cosa para comer (que no hay que apurar) no hace falta guardar pescado para eso.
const OTHER = ['bread', 'wheat', 'dfish', ...DRY_MEATS, 'berries', 'honey', 'egg', 'apple', 'orange', 'cherry', 'banana', 'date', 'coconut'];
const spare = (store, people) => fresh(store) - Math.max(0, Math.ceil(people * KEEP) - OTHER.reduce((n, k) => n + countOf(store, k), 0));
// ¿Hace falta? Con un par de casas, madera, y más pescado o carne de lo que van a comer antes de que se arruine (o ya se les arruinó: spoiledRaw no cuenta las bayas).
export const wantsRack = (w, v, store, people) => !v.ice && rackOf(w, v) == null && v.huts.length >= 2 && countOf(store, 'wood') >= 5 && (spare(store, people) >= 3 || (v.spoiledRaw ?? 0) >= 3);

// Cada 100 ticks: el sol y el viento los secan; la lluvia los frena y, si dura, los pudre.
export function dryingSystem(w, grid, v, tick, night) {
  if (tick % STEP) return;
  const r = rackOf(w, v); if (r == null) return;
  const st = w.get(r, 'Structure'), rain = grid.weather === 'rain'; if (!st.hang?.length) return;
  for (const p of st.hang) {
    if (rain) { p.wet = (p.wet ?? 0) + STEP / TPD * (p.d >= 1 ? 0.5 : 1); continue; }
    p.wet = Math.max(0, (p.wet ?? 0) - STEP / TPD * 2);
    p.d = Math.min(1, p.d + STEP / (DAYS * TPD) * (night ? 0.35 : grid.weather === 'snow' ? 0.5 : 1));
  }
  const n = st.hang.length; st.hang = st.hang.filter(p => (p.wet ?? 0) < ROTS);
  if (st.hang.length < n) { tally(grid, 'secaPudre', n - st.hang.length); log(v, tick, 'La lluvia les pudrió lo que tenían colgado en el secadero'); }
}

// ---- las ganas de ir (desde ai/utility.js, después del reparto de tareas: como con la torre, va el que quiere, sea cual sea su tarea) ----
// Lo que alcanza para colgar: lo que sobra en el almacén más lo que ya trae encima.
const hangable = (st, store, inv, people) => Math.min(RACK_ROOM - hungOn(st).length, spare(store, people) + fresh(inv));
const HANDY = new Set(['fisher', 'hunter', 'gatherer', 'crafter']);        // los que andan con pescado, carne o cuchillo
export function dryScore(ctx, e) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), r = rackOf(w, v); if (r == null || (b.cooldown?.noDry ?? 0) > tick) return 0;
  const inv = w.get(e, 'Inventory'), sid = w.get(e, 'Home')?.storage, store = sid != null ? w.get(sid, 'Inventory') : null, n = w.get(e, 'Needs'), h = w.get(e, 'Health'), on = b.job?.type === 'Dry', stage = lifeStage(w, e);
  if (!store || !inv || stage === 'young' || w.has(e, 'Soldier') || (w.get(e, 'Sick')?.severity ?? 0) > 0.3 || h.hp < h.max * 0.4 || n.hunger < 0.3 || (n.thirst ?? 1) < 0.25 || n.energy < 0.15) return 0;
  if (on) return 0.75;
  if (offHours(w, e, ctx.clock)) return 0;
  const st = w.get(r, 'Structure'), ready = readyOn(st), room = (inv.cap ?? 8) - total(inv), rain = grid.weather === 'rain', some = rain ? 0 : hangable(st, store, inv, ctx.villagers ?? 4);
  const take = room >= 3 && (ready >= MANY || (ready && (v.lowFood || ready === hungOn(st).length))), hang = some >= 3 && room + fresh(inv) >= 3;
  if (!take && !hang) return 0;
  for (const o of w.query('Person', 'Brain')) if (o !== e && w.get(o, 'Brain').job?.type === 'Dry' && (w.get(o, 'Home')?.village ?? 0) === (v.id ?? 0)) return 0;   // va uno solo por vez
  const own = 0.14 * mindOf(w, e).active + (HANDY.has(b.task) ? 0.1 : 0) + (stage === 'old' ? 0.1 : 0);   // el activo, el que sabe del tema y el viejo, que ya no hace lo pesado
  return (Math.max(take ? 0.62 + Math.min(0.15, ready * 0.03) + (rain ? 0.14 : 0) + (v.lowFood ? 0.12 : 0) : 0, hang ? 0.55 + Math.min(0.3, some * 0.03) : 0) + own) * (w.has(e, 'Grief') ? 0.6 : 1);
}

function walk(ctx, e, x, y, front = false) {
  const [a, b] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, a, b, x, y + 1, { maxNodes: 5000 }) ?? findPath(ctx.grid, a, b, x, y, { adjacent: true, maxNodes: 5000 });
  if (path && front && path.length && path.at(-1)[1] === y + 1 && path.at(-1)[0] === x) path.spot = [x + 0.5, y + 1.06];   // al pie de las varas, no un paso más atrás
  if (path) ctx.w.get(e, 'Mover').path = path; return !!path;
}
const spotOf = (w, x) => tileOf(w.get(x, 'Position'));
export const DRY_JOBS = {
  Dry: {
    label: 'Yendo al secadero',
    start(ctx, e, job) {
      const { w, village: v } = ctx, r = rackOf(w, v), sid = w.get(e, 'Home')?.storage; job.ok = false; if (r == null || sid == null) return;
      const st = w.get(r, 'Structure'), store = w.get(sid, 'Inventory'), inv = w.get(e, 'Inventory');
      job.rack = r; job.item = 'dfish';
      const some = ctx.grid.weather === 'rain' ? 0 : hangable(st, store, inv, ctx.villagers ?? 4), has = fresh(inv);
      if (some >= 3 && has >= 3) { job.phase = 'go'; job.label = 'Llevando pescado y carne al secadero'; job.ok = walk(ctx, e, ...spotOf(w, r), true); }   // ya lo trae encima
      else if (some >= 3) {
        job.phase = 'fetch'; job.want = Math.min(some - has, (inv.cap ?? 8) - total(inv), 6); job.st = sid;
        job.label = 'Buscando pescado y carne para secar'; job.ok = job.want > 0 && walk(ctx, e, ...spotOf(w, sid));
      } else { job.phase = 'go'; job.label = 'Yendo a descolgar lo que ya se secó'; job.ok = walk(ctx, e, ...spotOf(w, r), true); }
      if (!job.ok) (w.get(e, 'Brain').cooldown ??= {}).noDry = ctx.tick + 900;   // no «Dry»: ai.js lo pisa con 60
    },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx;
      if (!job.ok || !w.has(job.rack, 'Structure') || w.get(job.rack, 'Structure').kind !== 'rack') return 'FAIL';
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      const st = w.get(job.rack, 'Structure'), inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), [rx, ry] = spotOf(w, job.rack);
      if (job.phase === 'fetch') {                                         // lo que más rápido se arruina, primero
        if (!w.has(job.st, 'Inventory')) return 'FAIL';
        let left = job.want; for (const k of FRESH) { const n = take(w.get(job.st, 'Inventory'), k, Math.min(left, countOf(w.get(job.st, 'Inventory'), k))); if (n > 0) { put(inv, k, n); left -= n; } }
        if (left === job.want || !walk(ctx, e, rx, ry, true)) return 'FAIL';
        job.phase = 'go'; job.label = 'Llevando pescado y carne al secadero'; return 'RUNNING';
      }
      if (Math.hypot(p.x - rx - 0.5, p.y - ry - 0.5) > 2.2) return 'FAIL';
      if (job.phase === 'go') { job.phase = 'work'; job.hv = { x: rx, y: ry }; job.per = 26; job.next = tick + job.per; job.dir = null; }
      const k = FRESH.find(f => countOf(inv, f) > 0), room = RACK_ROOM - hungOn(st).length, dry = hungOn(st).find(q => q.d >= 1);
      // primero baja lo seco, que hace lugar, y después cuelga lo que trajo
      const mode = dry && total(inv) < (inv.cap ?? 8) ? 'take' : k && room > 0 && grid.weather !== 'rain' ? 'hang' : null;
      if (!mode) { if (job.n) floatText(p.x, p.y - 1, `+${job.n} ${job.n === 1 ? 'pieza seca' : 'piezas secas'}`, '#d8a05a'); return 'DONE'; }
      job.item = mode === 'take' ? DRY_OF[dry.k] : DRY_OF[k];
      job.label = mode === 'take' ? 'Descolgando lo que ya se secó' : k === 'fish' ? 'Abriendo el pescado y colgándolo a secar' : 'Cortando la carne en tiras y colgándola a secar';
      if (tick < job.next) return 'RUNNING';
      job.next = tick + job.per;
      if (mode === 'take') { st.hang.splice(st.hang.indexOf(dry), 1); put(inv, DRY_OF[dry.k], 1); job.n = (job.n ?? 0) + 1; st.made = (st.made ?? 0) + 1; tally(grid, 'secaListo'); return 'RUNNING'; }
      take(inv, k, 1); const used = new Set(hungOn(st).map(q => q.s)); let s = 0; while (used.has(s)) s++;
      if (!st.first) { st.first = 1; log(v, tick, 'Colgaron pescado y carne en el secadero: secos aguantan mucho más'); }
      (st.hang ??= []).push({ k, d: 0, wet: 0, s }); tally(grid, 'secaCuelga');
      return 'RUNNING';
    },
  },
};
export function dryThought(w, e) {
  const j = w.get(e, 'Brain')?.job; if (j?.type !== 'Dry') return null;
  return /^Descolg|descolgar/.test(j.label) ? 'Ya está seco y duro. Esto nos dura meses.' : 'Mejor colgarlo al sol antes de que se eche a perder.';
}

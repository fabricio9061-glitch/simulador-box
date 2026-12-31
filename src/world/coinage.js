// Las monedas de oro: cómo se le ocurren a alguien, quién las hace y con qué marca. Lo pidió el dueño (31 dic): «monedas de verdad».
// · Nacen solo donde se compra y se vende (economy.js, forma 'market'). Primero se anota quién le debe a quién; una noche, a alguien curioso se le ocurre partir el oro en pedacitos
//   iguales y marcarlos. Lo cuenta, y cada uno piensa si le sirve: si a la mayoría no le convence, queda ahí y otro puede volver a proponerlo.
// · La moneda es una cosa: está en el almacén (item 'coin') a nombre de quien la tiene. Sale de oro de verdad, picado de una veta: PER por cada uno. Nadie la inventa de la nada.
// · El que tiene oro lo acuña él (Mint): lo busca, va a la herrería, la fragua o el taller (si no hay, sobre una piedra al lado del almacén) y le pega con el cuño. Si el oro era de todos,
//   las monedas quedan en la caja del pueblo, que paga a los que trabajan para todos.
// De la vida real: las primeras son de Lidia, hacia el 600 antes de Cristo: un pedacito de oro apoyado sobre un cuño y un martillazo con otro encima (worldhistory.org/article/793 y 797).
//   Cada ciudad ponía lo suyo: Egina, una tortuga; Atenas, un búho; Metaponto, una espiga. Y las cuentas de deudas son más viejas que las monedas.
// v.coin (en la capital) = { by, who, mark, at, made } · v.coinNo: cuándo lo hablaron y no quisieron
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { countOf, put, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { goFront } from '../ai/doorway.js?v=833';
import { mindOf } from '../ai/mind.js';
import { skill, practice } from './skills.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { capOf, formOf, freeIn, give, mine } from './economy.js?v=833';

export const PER = 6;                                                     // monedas por cada pedazo de oro: lo mismo que vale el oro (market.js)
const MARKS = {
  human: ['una espiga', 'un búho', 'una tortuga', 'un caballo', 'un sol', 'un barco', 'una abeja', 'un toro'], dwarf: ['un martillo', 'una montaña', 'un yunque', 'un pico', 'una llave'],
  orc: ['un colmillo', 'un jabalí', 'una lanza', 'un tambor', 'una calavera'], elf: ['una hoja', 'una luna', 'un ciervo', 'una flor', 'un árbol'], alien: ['una estrella', 'un espiral', 'tres círculos', 'un ojo'],
};
const LIKE = { dwarf: 0.12, orc: 0.02, elf: -0.08, alien: -0.02 };
const WORK = 110;                                                         // lo que se tarda en acuñar un pedazo de oro
const grown = (w, e) => lifeStage(w, e) !== 'young';
const at = (w, e) => w.get(e, 'Position'), tile = p => [Math.floor(p.x), Math.floor(p.y)];
export const usesCoins = cap => !!cap?.coin && cap.econ?.k === 'market';

// Una noche, donde se compra y se vende y todavía no hay monedas. say(texto): lo anota en la historia del pueblo.
export function coinIdea(w, cap, L, tick, say) {
  if (cap.coin || cap.econ?.k !== 'market' || cap.race === 'neander' || L.length < 4 || tick - cap.econ.at < TPD * 0.8 || tick - (cap.coinNo ?? -1e9) < 3 * TPD) return;
  const day = Math.floor(tick / TPD), T = cap.trades; if ((T?.n ?? 0) + (T?.was?.n ?? 0) < 2) return;   // sin cambios no hace falta
  const spark = e => { const m = mindOf(w, e); return 0.5 * m.curious + 0.2 * m.active + 0.35 * skill(w, e, 'trade') + 0.3 * hash(e, day, 831); }, who = [...L].sort((a, b) => spark(b) - spark(a))[0]; if (spark(who) < 0.52) return;
  const yes = L.filter(e => { const m = mindOf(w, e); return e === who || 0.3 + 0.3 * m.curious + 0.15 * m.active - 0.2 * m.nervous + (LIKE[w.get(e, 'Person').race] ?? 0) + 0.3 * (hash(e, day, 832) - 0.5) > 0.36; }).length, name = nameOf(w, who);
  if (yes * 2 <= L.length) { cap.coinNo = tick; return say(`A ${name} se le ocurrió hacer monedas de oro, pero solo les gustó a ${yes} de ${L.length}`); }
  const M = MARKS[w.get(who, 'Person').race] ?? MARKS.human, mark = M[Math.floor(hash(who, day, 833) * M.length)];
  cap.coin = { by: name, who, mark, at: tick, made: 0 }; feel(w, who, 'orgullo', 'le aceptaron la idea de las monedas', tick, TPD / 3);
  say(`${name} propuso hacer monedas de oro con la marca de ${mark}, para no andar anotando quién debe qué: les gustó a ${yes} de ${L.length}`);
}

// ---- acuñar ----
const shopFor = (w, v) => { const ok = e => e != null && w.has(e, 'Structure') && !(w.get(e, 'Structure').char > 0.3) && !w.get(e, 'Structure').loose; if (ok(v.smithy)) return v.smithy;
  if (v.race) for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if ((s.village ?? 0) === (v.id ?? 0) && (s.kind === 'forge' || s.kind === 'shop' || s.of === 'forge') && ok(e)) return e; } return v.storage; };
const goldFor = (v, e, store) => mine(v, e, 'gold') || freeIn(v, store, 'gold');
// Las ganas: con oro propio, bastantes; con el del pueblo, el que es de trabajar con las manos. cap: la capital, donde se decidió.
export function mintScore(ctx, e, cap) {
  const { w, tick, village: v } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'); if (b.job?.type === 'Mint') return 0.62;
  if (!usesCoins(cap) || formOf(v) !== 'market' || !grown(w, e) || tick < (b.cooldown?.Mint ?? 0) || b.trade || b.envoy || w.has(e, 'Sick') || n.hunger < 0.4 || (n.thirst ?? 1) < 0.35 || n.energy < 0.35 || ctx.clock.hour < 7 || ctx.clock.hour > 18.5) return 0;
  const store = v.storage != null ? w.get(v.storage, 'Inventory') : null; if (!store || countOf(store, 'gold') < 1 || !goldFor(v, e, store)) return 0;
  for (const o of w.query('Person', 'Brain')) if (o !== e && w.get(o, 'Brain').job?.type === 'Mint' && (w.get(o, 'Home')?.village ?? 0) === (v.id ?? 0)) return 0;   // hay un solo cuño
  const m = mindOf(w, e); return (mine(v, e, 'gold') ? 0.4 : 0.26) + 0.12 * m.active + 0.1 * skill(w, e, 'build');
}
// ¿Le conviene salir a buscar oro? Donde ya hay monedas, el que lo pica se lo queda.
export const wantsGold = (cap, store) => usesCoins(cap) && countOf(store, 'gold') < 3;

const walk = (ctx, e, o) => { const path = findPath(ctx.grid, ...tile(at(ctx.w, e)), ...tile(at(ctx.w, o)), { adjacent: true, maxNodes: 8000 }); ctx.w.get(e, 'Mover').path = path ?? []; return !!path; };
export const COIN_JOBS = {
  Mint: {
    label: 'Yendo a buscar oro para hacer monedas',
    start(ctx, e, job) { const { w, village: v } = ctx; job.phase = 'fetch'; job.t = 0; job.own = 0; job.free = 0; job.done = 0; job.on = v ? shopFor(w, v) : null; job.st = v?.storage; job.town = v?.id ?? 0; job.ok = job.on != null && walk(ctx, e, v.storage); if (!job.ok) (w.get(e, 'Brain').cooldown ??= {}).Mint = ctx.tick + 500; },
    step(ctx, e, job) {
      const { w, rng, tick, village: v } = ctx; if (!job.ok || !v || (v.id ?? 0) !== job.town || !w.has(job.on, 'Structure') || !w.has(job.st, 'Inventory') || ++job.t > 3000) return 'FAIL';
      const cap = capOf(v), store = w.get(job.st, 'Inventory'), p = at(w, e), q = at(w, job.phase === 'fetch' || job.phase === 'store' ? job.st : job.on); if (w.get(e, 'Mover').path.length) return 'RUNNING';
      if (Math.hypot(p.x - q.x, p.y - q.y) > 4.4) return 'FAIL'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
      if (job.phase === 'fetch') {
        job.act = 'pat'; if ((job.wait = (job.wait ?? 24) - 1) > 0) return 'RUNNING'; job.act = null; if (!cap.coin) return 'FAIL';
        const own = take(store, 'gold', Math.min(3, mine(v, e, 'gold'))); if (own) give(v, e, 'gold', -own); job.own = own; if (!own) job.free = take(store, 'gold', Math.min(3, freeIn(v, store, 'gold'))); if (!own && !job.free) return 'FAIL';
        job.phase = 'strike'; job.label = 'Llevando oro para hacer monedas'; return (job.on === job.st || goFront(ctx, e, job.on)) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'strike') {                                       // un martillazo por moneda, con el cuño
        job.act = 'hammer'; job.label = `Haciendo monedas de oro con la marca de ${cap.coin?.mark ?? 'su pueblo'}`; job.left ??= WORK; if (job.left % 22 === 0) burst(p.x + p.face * 0.6, p.y - 0.2, 'spark', rng);
        if (--job.left > 0) return 'RUNNING'; job.left = null; if (++job.done < job.own + job.free) return 'RUNNING';
        job.act = null; practice(ctx, e, 'build', 0.02); job.phase = 'store'; job.label = `Guardando ${job.done * PER} monedas nuevas`; return walk(ctx, e, job.st) ? 'RUNNING' : 'FAIL';
      }
      job.act = 'pat'; if ((job.rest = (job.rest ?? 20) - 1) > 0) return 'RUNNING'; const n = job.done * PER, keep = job.own ? n : job.done;   // del oro del pueblo, una de cada seis es para el que las hizo
      put(store, 'coin', n); give(v, e, 'coin', keep); job.own = job.free = 0; (w.get(e, 'Brain').cooldown ??= {}).Mint = tick + 400;
      if (cap.coin) { if (!cap.coin.made) (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${nameOf(w, e)} hizo las primeras ${n} monedas de oro, con la marca de ${cap.coin.mark}`, w: 1 }); cap.coin.made += n; } feel(w, e, 'orgullo', 'hizo monedas nuevas', tick, 400); return 'DONE';
    },
    // Si lo interrumpen, lo que llevaba vuelve al almacén, a nombre de quien era.
    end(ctx, e, job) {
      const { w, village: v } = ctx; job.act = null; const n = (job.own ?? 0) + (job.free ?? 0); if (!n || !w.has(job.st, 'Inventory')) return; const s = w.get(job.st, 'Inventory'), made = Math.min(n, job.done ?? 0);
      put(s, 'gold', n - made); put(s, 'coin', made * PER); const cap = v && capOf(v); if (made && cap?.coin) cap.coin.made += made * PER; if (job.own && v && (v.id ?? 0) === job.town && v.own) { if (n > made) give(v, e, 'gold', n - made); if (made) give(v, e, 'coin', made * PER); } job.own = job.free = 0;
    },
  },
};
export const mintThought = (w, e) => ({ fetch: 'Con este oro alcanza para unas cuantas.', strike: 'Que salga pareja, que si no nadie la quiere.' }[w.get(e, 'Brain').job.phase] ?? 'Listas. Quedaron todas iguales.');

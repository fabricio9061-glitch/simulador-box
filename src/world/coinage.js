// Las monedas: cómo se le ocurren a alguien, quién las hace y con qué marca. Lo pidió el dueño (31 dic): «monedas de verdad».
// · Nacen solo donde se compra y se vende (economy.js, forma 'market'). Primero se anota quién le debe a quién; una noche, a alguien curioso se le ocurre partir el metal en pedacitos
//   iguales y marcarlos. Lo cuenta, y cada uno piensa si le sirve: si a la mayoría no le convence, queda ahí y otro puede volver a proponerlo.
// · La moneda es una cosa: está en el almacén (item 'coin') a nombre de quien la tiene. Sale de oro o hierro de verdad, picado de una veta. Nadie la inventa de la nada.
// · Si el pueblo acepta que las haga quien gobierna (treasury.js), hay un solo acuñador (v.minter): los demás le dejan su metal y queda una parte para el gobierno. Si no, cada uno hace las suyas:
// · El que tiene metal lo acuña él (Mint): lo busca, va a la herrería, la fragua o el taller (si no hay, sobre una piedra al lado del almacén) y le pega con el cuño. Si el metal era de todos,
//   las monedas quedan en la caja del pueblo, que paga a los que trabajan para todos.
// De la vida real: las primeras son de Lidia, hacia el 600 antes de Cristo: un pedacito de oro apoyado sobre un cuño y un martillazo con otro encima (worldhistory.org/article/793 y 797).
//   Cada ciudad ponía lo suyo: Egina, una tortuga; Atenas, un búho; Metaponto, una espiga. Y las cuentas de deudas son más viejas que las monedas.
// v.coin (en la capital) = { by, who, of: gold o iron, mark, at, made, law: lo que puso quien gobierna (treasury.js) } · v.coinNo: cuándo lo hablaron y no quisieron
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=916';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { countOf, put, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { goFront } from '../ai/doorway.js?v=916';
import { mindOf } from '../ai/mind.js';
import { skill, practice } from './skills.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { capOf, eased, formOf, freeIn, give, longing, mine } from './economy.js?v=916';
import { brings, mintShare } from './treasury.js?v=916';

// De qué las hacen: de oro si hay cerca o ya tienen guardado; si no, de hierro (así pagaban en Esparta: en.wikipedia.org/wiki/Obol_(coin)).
// per: cuántas salen de cada pedazo, lo mismo que vale el metal (market.js). ore: su número en grid.ore. job: la tarea de ir a picarlo.
export const METAL = { gold: { name: 'oro', per: 6, ore: 3, job: 'MineGold' }, iron: { name: 'hierro', per: 4, ore: 2, job: 'MineIron' } };
export const metalOf = cap => METAL[cap?.coin?.of ?? 'gold'], kindOf = cap => cap?.coin?.of ?? 'gold';
const REACH = 45;                                                         // más lejos que esto nadie sale a picar
export function pickMetal(w, grid, v) {
  const s = v.storage != null ? w.get(v.storage, 'Inventory') : null, far = { gold: Infinity, iron: Infinity }; if (countOf(s, 'gold') > 1) return 'gold'; if (v.ice) return countOf(s, 'iron') > 3 ? 'iron' : null;   // en el hielo no hay qué picar: solo con metal que hayan traído de otro pueblo
  for (const k in METAL) {                                                // la veta más cerca a la que se llega caminando: la del otro lado del agua no sirve
    const L = []; for (const i of grid?.oreList ?? []) if (grid.ore[i] === METAL[k].ore) { const d = Math.hypot(i % grid.w - v.center[0], ((i / grid.w) | 0) - v.center[1]); if (d < REACH) L.push([d, i]); }
    for (const [d, i] of L.sort((a, b) => a[0] - b[0]).slice(0, 4)) if (findPath(grid, Math.floor(v.center[0]), Math.floor(v.center[1]), i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 9000 })) { far[k] = d; break; }
  }
  return far.gold < REACH && far.gold < far.iron + 20 ? 'gold' : far.iron < REACH || countOf(s, 'iron') > 3 ? 'iron' : null;
}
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
export function coinIdea(w, grid, cap, L, tick, say) {
  if (cap.coin || cap.econ?.k !== 'market' || cap.race === 'neander' || L.length < 4 || tick - cap.econ.at < TPD * 0.8 || tick - (cap.coinNo ?? -1e9) < 3 * TPD) return;
  const day = Math.floor(tick / TPD), T = cap.trades; if ((T?.n ?? 0) + (T?.was?.n ?? 0) < 2) return;   // sin cambios no hace falta
  const spark = e => { const m = mindOf(w, e); return 0.5 * m.curious + 0.2 * m.active + 0.35 * skill(w, e, 'trade') + 0.3 * hash(e, day, 831); }, who = [...L].sort((a, b) => spark(b) - spark(a))[0]; if (spark(who) < 0.52) return;
  const yes = L.filter(e => { const m = mindOf(w, e); return e === who || 0.3 + 0.3 * m.curious + 0.15 * m.active - 0.2 * m.nervous + (LIKE[w.get(e, 'Person').race] ?? 0) + 0.3 * (hash(e, day, 832) - 0.5) > 0.36; }).length, name = nameOf(w, who);
  if (yes * 2 <= L.length) { cap.coinNo = tick; return say(`A ${name} se le ocurrió hacer monedas de metal, pero solo les gustó a ${yes} de ${L.length}`); }
  const of = pickMetal(w, grid, cap); if (!of) return;                      // sin metal no hay con qué
  const M = MARKS[w.get(who, 'Person').race] ?? MARKS.human, mark = M[Math.floor(hash(who, day, 833) * M.length)];
  cap.coin = { by: name, who, of, mark, at: tick, made: 0 }; feel(w, who, 'orgullo', 'le aceptaron la idea de las monedas', tick, TPD / 3);
  say(`${name} propuso hacer monedas de ${METAL[of].name} con la marca de ${mark}, para no andar anotando quién debe qué: les gustó a ${yes} de ${L.length}`);
}

// ---- acuñar ----
const shopFor = (w, v) => { const ok = e => e != null && w.has(e, 'Structure') && !(w.get(e, 'Structure').char > 0.3) && !w.get(e, 'Structure').loose; if (ok(v.smithy)) return v.smithy;
  if (v.race) for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if ((s.village ?? 0) === (v.id ?? 0) && (s.kind === 'forge' || s.kind === 'shop' || s.of === 'forge') && ok(e)) return e; } return v.storage; };
const SPARE = { gold: 0, iron: 2 };                                       // del hierro de todos dejan algo para las herramientas
const freeMetal = (v, store, k) => Math.max(0, freeIn(v, store, k) - SPARE[k]), metalFor = (w, v, e, store, k) => mine(v, e, k) || freeMetal(v, store, k) || (brings(w, v, e, k) != null ? 1 : 0);
// Mientras no hay ninguna, todos tienen más ganas de ver la primera. Las ganas: con oro propio, bastantes; con el del pueblo, el que es de trabajar con las manos. cap: la capital, donde se decidió.
export function mintScore(ctx, e, cap) {
  const { w, tick, village: v } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'); if (b.job?.type === 'Mint') return n.hunger > 0.3 && (n.thirst ?? 1) > 0.3 && n.energy > 0.2 ? longing(w, e, 'Mint', tick, 0.62) : 0.62;
  if (!usesCoins(cap) || formOf(v) !== 'market' || !grown(w, e) || tick < (b.cooldown?.Mint ?? 0) || b.trade || b.envoy || w.has(e, 'Sick') || n.hunger < 0.4 || (n.thirst ?? 1) < 0.35 || n.energy < 0.35 || ctx.clock.hour < 7 || ctx.clock.hour > 18.5) return 0;
  const store = v.storage != null ? w.get(v.storage, 'Inventory') : null; const k = kindOf(cap); if (!store || countOf(store, k) < 1 || !metalFor(w, v, e, store, k)) return 0; if (cap.coin.law && v.minter !== e) return 0;
  for (const o of w.query('Person', 'Brain')) if (o !== e && w.get(o, 'Brain').job?.type === 'Mint' && (w.get(o, 'Home')?.village ?? 0) === (v.id ?? 0)) return 0;   // hay un solo cuño
  const m = mindOf(w, e); return longing(w, e, 'Mint', tick, (cap.coin.law ? 0.42 : mine(v, e, k) ? 0.4 : 0.26) + (cap.coin.made ? 0 : 0.14) + 0.12 * m.active + 0.1 * skill(w, e, 'build'));
}
// ¿Falta metal para hacer más? Donde ya hay monedas, el que lo pica se lo queda. people: con unas ocho por persona alcanza.
export const wantsMetal = (cap, store, k, people = 9) => usesCoins(cap) && kindOf(cap) === k && countOf(store, k) < 3 + SPARE[k] && countOf(store, 'coin') < people * 8;

export function goldFever(w, e, v, cap, tick, people = 9) {
  const m = mindOf(w, e), N = w.get(e, 'Needs'), J = metalOf(cap).job, on = w.get(e, 'Brain').job?.type === J; if (N.hunger < (on ? 0.35 : 0.5)) return 0;
  const s = (on ? 0.12 : 0) + (cap.coin.who === e ? 0.34 : 0.2) + (cap.coin.made ? 0 : 0.08) + 0.1 * m.curious + 0.08 * m.bold, store = v.storage != null ? w.get(v.storage, 'Inventory') : null;
  if (countOf(store, 'coin') >= people * 3 || (N.thirst ?? 1) < 0.35 || N.energy < 0.3 || v.lowFood === 2 || hourOf(tick) < 6.5 || hourOf(tick) > 18.5) return s;   // ya andan bastantes: no hay apuro
  if (w.get(e, 'Brain').task === 'keeper') return s;                        // tiene una tienda que atender: va si no hay nada mejor que hacer
  if (!on && hourOf(tick) > 15) return s;                                  // la veta queda lejos: el que sale tarde no llega antes de la noche
  if (!on) for (const o of w.query('Person', 'Brain')) if (o !== e && w.get(o, 'Brain').job?.type === J && (w.get(o, 'Home')?.village ?? 0) === (v.id ?? 0)) return s;   // ya hay uno en eso
  return longing(w, e, J, tick, s, 1.55) + (on ? 0.3 : 0);                 // ya en camino, no pega la vuelta por cualquier otro trabajo
}

const walk = (ctx, e, o) => { const path = findPath(ctx.grid, ...tile(at(ctx.w, e)), ...tile(at(ctx.w, o)), { adjacent: true, maxNodes: 8000 }); ctx.w.get(e, 'Mover').path = path ?? []; return !!path; };
export const COIN_JOBS = {
  Mint: {
    label: 'Yendo a buscar metal para hacer monedas',
    start(ctx, e, job) { const { w, village: v } = ctx; const cap = v && capOf(v); job.k = kindOf(cap); job.per = metalOf(cap).per; job.label = `Yendo a buscar ${metalOf(cap).name} para hacer monedas`; job.phase = 'fetch'; job.t = 0; job.own = 0; job.free = 0; job.done = 0; job.on = v ? shopFor(w, v) : null; job.st = v?.storage; job.town = v?.id ?? 0; job.ok = job.on != null && walk(ctx, e, v.storage); if (!job.ok) (w.get(e, 'Brain').cooldown ??= {}).Mint = ctx.tick + 500; },
    step(ctx, e, job) {
      const { w, rng, tick, village: v } = ctx; if (!job.ok || !v || (v.id ?? 0) !== job.town || !w.has(job.on, 'Structure') || !w.has(job.st, 'Inventory') || ++job.t > 3000) return 'FAIL';
      const cap = capOf(v), store = w.get(job.st, 'Inventory'), p = at(w, e), q = at(w, job.phase === 'fetch' || job.phase === 'store' ? job.st : job.on); if (w.get(e, 'Mover').path.length) return 'RUNNING';
      if (Math.hypot(p.x - q.x, p.y - q.y) > 4.4) return 'FAIL'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
      if (job.phase === 'fetch') {
        job.act = 'pat'; if ((job.wait = (job.wait ?? 24) - 1) > 0) return 'RUNNING'; job.act = null; if (!cap.coin) return 'FAIL';
        const k = job.k; job.src = mine(v, e, k) ? e : freeMetal(v, store, k) ? null : brings(w, v, e, k); const own = job.src == null ? 0 : take(store, k, Math.min(3, mine(v, job.src, k))); if (own) give(v, job.src, k, -own); job.own = own; if (!own) job.free = take(store, k, Math.min(3, freeMetal(v, store, k))); if (!own && !job.free) return 'FAIL';
        job.phase = 'strike'; job.label = `Llevando ${METAL[k].name} para hacer monedas`; return (job.on === job.st || goFront(ctx, e, job.on)) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'strike') {                                       // un martillazo por moneda, con el cuño
        job.act = 'hammer'; job.label = `Haciendo monedas de ${METAL[job.k].name} con la marca de ${cap.coin?.mark ?? 'su pueblo'}`; job.left ??= WORK; if (job.left % 22 === 0) burst(p.x + p.face * 0.6, p.y - 0.2, 'spark', rng);
        if (--job.left > 0) return 'RUNNING'; job.left = null; if (++job.done < job.own + job.free) return 'RUNNING';
        job.act = null; practice(ctx, e, 'build', 0.02); job.phase = 'store'; job.label = `Guardando ${job.done * job.per} monedas nuevas`; return walk(ctx, e, job.st) ? 'RUNNING' : 'FAIL';
      }
      job.act = 'pat'; if ((job.rest = (job.rest ?? 20) - 1) > 0) return 'RUNNING'; const n = job.done * job.per;
      put(store, 'coin', n); if (job.own) mintShare(w, v, job.src, e, n, job.done, tick); else give(v, e, 'coin', job.done);   // del metal del pueblo, unas pocas son para el que las hizo
      eased(w, e, 'Mint'); job.own = job.free = 0; (w.get(e, 'Brain').cooldown ??= {}).Mint = tick + 400;
      if (cap.coin) { if (!cap.coin.made) (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${nameOf(w, e)} hizo las primeras ${n} monedas de ${METAL[job.k].name}, con la marca de ${cap.coin.mark}`, w: 1 }); cap.coin.made += n; } feel(w, e, 'orgullo', 'hizo monedas nuevas', tick, 400); return 'DONE';
    },
    // Si lo interrumpen, lo que llevaba vuelve al almacén, a nombre de quien era.
    end(ctx, e, job) {
      const { w, village: v } = ctx; job.act = null; const n = (job.own ?? 0) + (job.free ?? 0); if (!n || !w.has(job.st, 'Inventory')) return; const s = w.get(job.st, 'Inventory'), made = Math.min(n, job.done ?? 0);
      put(s, job.k, n - made); put(s, 'coin', made * job.per); const cap = v && capOf(v); if (made && cap?.coin) cap.coin.made += made * job.per; if (job.own && v && (v.id ?? 0) === job.town && v.own) { if (n > made) give(v, job.src ?? e, job.k, n - made); if (made) give(v, job.src ?? e, 'coin', made * job.per); } job.own = job.free = 0;
    },
  },
};
export const mintThought = (w, e) => ({ fetch: 'Con esto alcanza para unas cuantas.', strike: 'Que salga pareja, que si no nadie la quiere.' }[w.get(e, 'Brain').job.phase] ?? 'Listas. Quedaron todas iguales.');

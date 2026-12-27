// El que se mete en la madriguera de las suricatas: qué hace cada una de ellas y qué hace él.
// Cómo es de verdad: en sus madrigueras aparecen ardillas de tierra, mangostas y varios ratones, y conviven sin pelearse, porque no comen
// lo mismo (en.wikipedia.org/wiki/Meerkat; Waterman y Roth 2007, stars.library.ucf.edu/facultybib2000/7779). A lo que sienten como un
// peligro lo rodean en grupo, con la cola parada, y se llaman entre ellas. Que con crías adentro aguanten menos a un extraño, y que
// se acostumbren al vecino que no molesta, es idea nuestra a partir de eso: no se encontró un estudio que lo mida.
// · Cada suricata grande tiene que darse cuenta: lo ve entrar, o lo huele al lado de la boca o adentro. La dormida, casi nunca.
// · Cada una opina por su cuenta (annoyance): quién es, si hay crías, cómo es ella y lo que ya vivió. Lo deja, lo vigila o va a echarlo.
//   Mientras ella misma tenga miedo de algo de afuera, no echa a nadie: primero pasa el peligro.
// · El intruso también decide (answer): se va, se queda porque afuera hay algo peor, o no le hace caso si es mucho más grande.
//   Al que echaron no vuelve por un día, salvo con un águila encima. Nadie sale lastimado.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { clamp } from '../core/math.js';
import { burrowById, residents, isBurrower, note } from '../world/warren.js';
import { KG } from './diet.js';
import { mindOf, aName, alarmFresh } from './mind.js';
import { threatNear, tileOf } from './senses.js';
import { findPath } from './pathfinding.js';
import { memoOf, count } from './ethology.js';

const ROOM = { mouse: 0.1, rabbit: 0.34, otter: 0.5, aardvark: 0.5, ratel: 0.75 };   // cuánto molesta de por sí: el ratón entra en cualquier rincón, el conejo ocupa una cámara
const OUST = 0.62, WATCH = 0.42;                                          // desde cuánta molestia va a echarlo, y desde cuánta no le saca el ojo
const kind = (w, e) => w.get(e, 'Species')?.id;
const brainOf = (w, e) => w.get(e, 'Brain');
const isKat = (w, e) => kind(w, e) === 'meerkat';
const his = (w, v) => aName(kind(w, v)).replace(/^una? /, '');
const the = (w, v) => `${/^una /.test(aName(kind(w, v))) ? 'la' : 'el'} ${his(w, v)}`;
const to = (w, v) => `al ${his(w, v)}`.replace(/^al (?=nutria)/, 'a la ');
export const lodgingIn = (w, v, id) => { const b = w.has(v, 'Health') ? brainOf(w, v) : null; return !!b?.inDen && b.burrow === id; };

// ---- el que ya fue echado, o que busca dónde dormir ----
export const unwelcome = (b, o, tick) => !!b?.ousted && b.ousted.id === o.id && tick - b.ousted.at < TPD;
// Para dormir no se mete en la casa de otros: ahí entra solo a esconderse. El ratón sí, que duerme en cualquier grieta.
export const notToSleep = (w, e, o, tick) => unwelcome(brainOf(w, e), o, tick)
  || (kind(w, e) !== 'mouse' && o.sp !== kind(w, e) && residents(w, o.id, tick).home.some(x => x !== e));

// ---- lo que opina una suricata ----
export function annoyance(w, e, v, own, tick) {
  const m = mindOf(w, e), id = kind(w, v), used = memoOf(brainOf(w, e)).lodgers?.[id] ?? 0, R = residents(w, own.id, tick);
  const kits = R.kits.length, mine = R.kits.some(k => w.get(k, 'Family')?.mother === e);
  return (ROOM[id] ?? 0.4)
    + (kits ? 0.36 + (mine ? 0.15 : 0) : 0)                                // hay crías: cualquier extraño molesta mucho más
    + 0.4 * (m.nervous - 0.5) + 0.3 * (m.bold - 0.5) - 0.4 * (m.social - 0.5)
    + 0.1 * Math.min(1, R.inside.length / 14)                             // están todas apretadas
    - used;                                                                // ya hubo otros así y no pasó nada
}
const why = (w, own, tick) => (residents(w, own.id, tick).kits.length ? 'crías' : 'lugar');
// ¿Se da cuenta de que está? Adentro lo huele; afuera, si lo vio entrar recién o está al lado de la boca.
function noticed(ctx, e, v, own) {
  const { w, tick, rng } = ctx, b = brainOf(w, e), p = w.get(e, 'Position');
  if (b.asleep) return rng() < 0.02 + 0.05 * mindOf(w, e).nervous;         // el ruido la despierta, a veces
  if (b.inDen && b.burrow === own.id) return true;
  const d = Math.hypot(own.x + 0.5 - p.x, own.y + 0.5 - p.y), at = brainOf(w, v).job?.inAt;
  return d < 2.5 || (d < 7 && at != null && tick - at < 40);
}
// Sus ganas (desde meerkatScores). Devuelve verdadero si va a echar a alguien.
export function lodgerScores(ctx, e, own, o) {
  const { w, grid, tick } = ctx, b = brainOf(w, e), M = memoOf(b), n = w.get(e, 'Needs');
  let L = b.lodge ?? null;
  if (L && !lodgingIn(w, L.v, own.id)) {                                   // ya se fue
    if (L.d !== 'echa' && w.has(L.v, 'Health')) {                         // y no pasó nada: la próxima vez le va a importar menos
      const id = kind(w, L.v); (M.lodgers ??= {})[id] = Math.min(0.25, (M.lodgers[id] ?? 0) + 0.04); count(grid, `suricataDeja:${id}`);
    }
    L = b.lodge = null;
  }
  if (lifeStage(w, e) === 'young') return false;
  if (!L || tick >= L.look) {                                              // lo piensa al darse cuenta, y cada tanto de nuevo
    const v = L?.v ?? residents(w, own.id, tick).inside.find(x => !isKat(w, x) && isBurrower(kind(w, x)) && lodgingIn(w, x, own.id) && noticed(ctx, e, x, own));
    if (v != null) {
      const a = annoyance(w, e, v, own, tick), d = a > OUST ? 'echa' : a > WATCH ? 'vigila' : 'tolera';
      if (L?.d !== d) count(grid, `suricataOpina:${d}`);
      L = b.lodge = { v, d, a, why: why(w, own, tick), look: tick + 150 };
    }
  }
  if (!L || L.d !== 'echa' || tick < (M.oustAt ?? 0) || n.hunger < 0.15) return false;
  if (o.Flee > 0 || b.job?.type === 'Flee' || (o.Protect ?? 0) > 0) return false;   // afuera hay algo que a ella también le da miedo: tregua
  const p = w.get(e, 'Position');
  if (!(b.inDen && b.burrow === own.id) && Math.hypot(own.x - p.x, own.y - p.y) > 14) return false;
  const on = residents(w, own.id, tick).home.filter(x => x !== e && brainOf(w, x).job?.type === 'Oust').length;
  if (b.job?.type !== 'Oust' && on >= 3) return false;                     // ya van varias
  o.Oust = 1.9;
  return true;
}

// ---- lo que decide el intruso ----
// n: cuántas veces ya le avisaron; ring: cuántas lo encaran. 'va', 'queda' (afuera hay algo peor) o 'ignora' (es mucho más grande).
export function answer(ctx, v, n, ring) {
  const { w, tick } = ctx, m = mindOf(w, v), id = kind(w, v), t = threatNear(w, v), al = alarmFresh(brainOf(w, v), tick, 120);
  const outside = t && t.d < 9 ? 1.25 - t.d / 12 : al ? 0.45 : 0;
  const fear = outside ? outside + 0.25 * (m.nervous - 0.5) : 0;
  const bulk = clamp((KG[id] ?? 1) / ((KG.meerkat ?? 0.7) * ring * 4), 0, 3);   // al lado de un tejón, dos suricatas no son nada
  const push = 0.3 + 0.2 * n + 0.2 * (ring - 1) + 0.25 * (0.5 - m.bold) - 0.35 * bulk;
  return push > fear + 0.1 ? 'va' : fear > 0.1 ? 'queda' : 'ignora';
}
// Sale por otra boca, del lado contrario a lo que tenga cerca, y se aleja.
function leave(ctx, v, own, e) {
  const { w, grid, tick } = ctx, b = brainOf(w, v), p = w.get(v, 'Position'), t = threatNear(w, v), q = w.get(t ? t.e : e, 'Position');
  const dx = own.x - q.x, dy = own.y - q.y, d0 = Math.hypot(dx, dy), a0 = d0 < 0.8 ? ctx.rng() * 6.283 : Math.atan2(dy, dx);
  let at = null;
  for (const r of [2, 1]) for (const k of [0, 0.7, -0.7, 1.5, -1.5, 2.4, -2.4]) { const x = Math.round(own.x + Math.cos(a0 + k) * r), y = Math.round(own.y + Math.sin(a0 + k) * r); if (!at && grid.inside(x, y) && grid.passable(x, y)) at = [x, y]; }
  if (at) { p.x = at[0] + 0.5; p.y = at[1] + 0.5; }
  Object.assign(b, { inDen: false, burrow: null, asleep: false, job: null, nextThink: tick, ousted: { id: own.id, at: tick } });
  const mv = w.get(v, 'Mover'); mv.path = []; mv.run = false;
  if (!t) b.retreat = { x: own.x + 0.5, y: own.y + 0.5, until: tick + 160 };
  burst(p.x, p.y, 'soil', ctx.rng);
  note(own, tick, `las suricatas echaron a ${aName(kind(w, v))}`);
  count(grid, `suricataEchaIntruso:${kind(w, v)}`);
}

const goTo = (ctx, e, tx, ty) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { maxNodes: 700 }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const EVERY = 45;                                                          // cada cuánto le insiste
export const LODGER_JOBS = {
  Oust: {
    label: 'Va a echar a un intruso',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = brainOf(w, e), own = burrowById(grid, b.warren), p = w.get(e, 'Position');
      job.v = b.lodge?.v; job.id = own?.id; job.t = 0; job.n = 0;
      job.ok = !!own && job.v != null && lodgingIn(w, job.v, own.id); if (!job.ok) return;
      job.label = `Vuelve a la madriguera: se metió ${aName(kind(w, job.v))}`;
      if (Math.hypot(own.x + 0.5 - p.x, own.y + 0.5 - p.y) > 1.5) { job.ok = goTo(ctx, e, own.x, own.y); w.get(e, 'Mover').run = true; }
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid, tick, rng } = ctx, b = brainOf(w, e), own = burrowById(grid, job.id), p = w.get(e, 'Position');
      if (!own) return 'DONE';
      if (job.out) {                                                       // ya salió: se planta en la puerta a mirar que se vaya
        if (w.has(job.v, 'Health')) p.face = w.get(job.v, 'Position').x >= p.x ? 1 : -1;
        return --job.out > 0 ? 'RUNNING' : 'DONE';
      }
      if (!lodgingIn(w, job.v, own.id)) {
        if (!job.n || !w.has(job.v, 'Health')) return 'DONE';
        b.inDen = false; b.burrow = null; job.out = 50; job.label = `Mira desde la puerta que se vaya ${the(w, job.v)}`;
        return 'RUNNING';
      }
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      if (Math.hypot(own.x + 0.5 - p.x, own.y + 0.5 - p.y) > 1.8) return 'FAIL';
      w.get(e, 'Mover').run = false; b.inDen = true; b.burrow = own.id; b.asleep = false; own.used = tick; job.in = true;
      if (++job.t % EVERY !== 1) return 'RUNNING';
      const ring = residents(w, own.id, tick).home.filter(x => x !== e && brainOf(w, x).job?.type === 'Oust' && brainOf(w, x).job.in && brainOf(w, x).job.v === job.v).length + 1;
      job.n++; job.label = job.n === 1 ? `Le bufa ${to(w, job.v)} para que se vaya` : `Empuja ${to(w, job.v)} hacia la salida`;
      if (job.n === 1) count(grid, 'suricataAvisaIntruso');
      floatText(own.x + 0.5, own.y, '¡Jjj! ¡Jjj!', '#ffd98a');
      const a = answer(ctx, job.v, job.n, ring);
      if (a === 'va') { leave(ctx, job.v, own, e); return 'RUNNING'; }
      const vb = brainOf(w, job.v); vb.asleep = false; if (vb.job) vb.job.staysFor = a;   // lo despertaron
      if (job.n < 4) return 'RUNNING';
      memoOf(b).oustAt = tick + 700 + Math.floor(rng() * 500);             // no hay caso: lo deja por un rato
      count(grid, a === 'queda' ? 'suricataSeRindeMiedo' : 'suricataSeRindeGrande');
      return 'DONE';
    },
    end(ctx, e, job) { const b = brainOf(ctx.w, e); ctx.w.get(e, 'Mover').run = false; if (job.in) { b.inDen = false; b.burrow = null; } },
  },
};

// ---- en palabras ----
export function lodgerThought(w, e, tick) {
  const b = brainOf(w, e), j = b.job, L = b.lodge;
  if (isKat(w, e)) {
    if (!L || !w.has(L.v, 'Health') || !lodgingIn(w, L.v, b.warren)) return j?.type === 'Oust' && j.out ? 'Y no vuelvas.' : '';
    if (j?.type === 'Oust') return L.why === 'crías' ? `¡Fuera de acá, ${his(w, L.v)}! Están las crías.` : `Esta es nuestra casa, ${his(w, L.v)}. ¡Afuera!`;
    if (b.asleep || !['Babysit', 'HoleUp', 'Sleep', 'Sentinel', 'SunBath'].includes(j?.type)) return '';
    return L.d === 'tolera' ? `Hay ${aName(kind(w, L.v))} en la madriguera. No molesta: que se quede.` : L.d === 'vigila' ? `Se metió ${aName(kind(w, L.v))}. No le saco el ojo de encima.` : `${the(w, L.v).replace(/^./, c => c.toUpperCase())} no se quiere ir. Ya voy a insistir.`;
  }
  if (!b.inDen || b.burrow == null || !isBurrower(kind(w, e)) || b.burrow === b.warren) return '';
  const own = burrowById(gridOf(), b.burrow);
  if (own?.sp !== 'meerkat' || !residents(w, own.id, tick).home.length) return '';
  if (j?.staysFor === 'queda') return 'Me quieren echar, pero afuera es peor. No me muevo.';
  if (j?.staysFor === 'ignora') return 'Que bufen todo lo que quieran.';
  if (b.asleep) return '';
  return kind(w, e) === 'mouse' ? 'Me quedo en un rincón: acá viven suricatas.' : 'Esta es la casa de las suricatas. Me quedo hasta que pase el peligro.';
}
let G = null;
const gridOf = () => G ?? {};
export const lodgerGrid = grid => { G = grid; };
// Para la ficha de la madriguera: quién está de visita y qué opinan las dueñas.
export function lodgerLine(w, o, tick) {
  const R = residents(w, o.id, tick), guests = R.inside.filter(v => w.has(v, 'Health') && isBurrower(kind(w, v)) && kind(w, v) !== o.sp && lodgingIn(w, v, o.id));
  if (!guests.length) return null;
  const said = { tolera: 0, vigila: 0, echa: 0 }, names = {};
  for (const v of guests) names[kind(w, v)] = (names[kind(w, v)] ?? 0) + 1;
  for (const e of R.home) { const L = brainOf(w, e)?.lodge; if (L && guests.includes(L.v)) said[L.d]++; }
  const who = Object.entries(names).map(([id, n]) => (n === 1 ? aName(id) : `${n} ${{ rabbit: 'conejos', mouse: 'ratones', otter: 'nutrias', aardvark: 'cerdos hormigueros', ratel: 'tejones de la miel', meerkat: 'suricatas' }[id]}`)).join(' y ');
  const op = [said.echa && `${said.echa} ${said.echa === 1 ? 'lo quiere' : 'lo quieren'} echar`, said.vigila && `${said.vigila} ${said.vigila === 1 ? 'lo vigila' : 'lo vigilan'}`, said.tolera && `a ${said.tolera} no ${said.tolera === 1 ? 'le' : 'les'} molesta`].filter(Boolean).join(', ');
  return { n: guests.length, who, op };
}

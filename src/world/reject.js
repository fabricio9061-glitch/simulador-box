// El cuerpo que rechaza el Mutágeno (pestaña Divinidad): lo que le pasa al que no se puede transformar (30 dic). Quién muta y quién no lo dice solo MUTATIONS,
// en mutagen.js: el día que una especie tenga su mutante, deja de pasar por acá sin tocar nada.
//   1. Se retuerce ahí mismo, y después le vuelven los espasmos de a ratos.
//   2. Se enferma y queda débil: come poco, anda lento, se echa y no se cura de nada (Vital.ill y Sick con el tipo 'mutageno', que ya saben hacer eso).
//   3. Más o menos al día llega la crisis. Pesan la salud, la comida, el agua, la edad, las heridas, los nervios y, en la gente, que lo atienda un sanador.
//      El fuerte se recupera en otro par de días, con una marca para siempre (warp): ojos que brillan, bultos o peor genio. El débil puede morir.
// El Antídoto lo cura en cualquier momento, y también le saca la marca (purge). No se contagia. Lo que se ve está en tox.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { burst, floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { infect, senescence, hasBody, critterVital, saysReject } from '../ai/vitality.js';
import { aName } from '../ai/mind.js';
import { TEMPER } from '../ai/temper.js';
import { nameOf } from './family.js';
import { die } from './critter-mind.js';
import { canTurn } from './zombie.js';
import { isBug } from './frenzy.js';
import { luckOf, noCure } from './luck.js';
import { fitOf } from './tox.js';

const STEP = 20, DT = STEP / TPD, FIT = 130, SPASM = 46;                    // FIT: lo que dura el primer espasmo, en ticks; SPASM: los que siguen
const isE = x => typeof x === 'number', keyOf = x => (isE(x) ? x : x.e ?? 0);
const holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x);
const at = (w, x) => (isE(x) ? w.get(x, 'Position') : x);
const idOf = (w, x) => (isE(x) ? w.get(x, 'Species')?.id : x.k);
const isP = (w, x) => isE(x) && w.has(x, 'Person');
const small = x => !isE(x) && isBug(x);
const EYELESS = new Set(['worm', 'maggot', 'isoca', 'clam', 'urchin', 'coral', 'krill', 'caterpillar', 'termite', 'ant', 'fly', 'bee', 'beetle', 'torito', 'nymph', 'hopper', 'cricket', 'butterfly', 'dragonfly', 'spider', 'tadpole']);   // en éstos no se verían

// ---- darle el químico ----
// 'rechaza', 'ya' (todavía lo está pasando), 'chico' (a los chicos de la gente no los toca) o 'nada'.
export function reject(w, grid, x, tick) {
  const b = x != null && holder(w, x); if (!b) return 'nada';
  if (b.mad?.z || b.zv) return 'zombie';
  if (!canTurn(w, x)) return isP(w, x) ? 'chico' : 'nada';
  if (b.tox) return 'ya';
  const k = keyOf(x), p = at(w, x);
  b.tox = { at: tick, end: tick + Math.round((0.8 + 0.5 * hash(k, tick, 941)) * (small(x) ? 0.35 : 1) * TPD), sev: 0.35, won: null, cared: 0, fit: null, len: FIT, next: tick };
  spasm(w, x, b, tick, FIT); body(w, x, b, tick);
  (grid.rejects ??= { got: 0 }).got++;
  for (let n = 0; n < 6; n++) burst(p.x + (n % 3 - 1) * 0.3, p.y - (p.z ?? 0) - 0.1 - n * 0.1, 'mutagen');
  if (!small(x)) floatText(p.x, p.y - 1, '¡Aaagh!');
  return 'rechaza';
}
// ¿Tiene dónde retorcerse? En un bote, adentro de su casa, en una rama o volando, no.
const free = (w, x, b) => (isE(x) ? !(b.canoe != null || b.over || b.inside || b.inDen || b.nb || b.perched != null || b.burrow != null || b.job?.aboard || w.get(x, 'Mover')?.aloft || w.get(x, 'Mover')?.washed || w.get(x, 'Mover')?.swim) : !(b.aloft || b.washed || b.away || b.nb || b.lab || b.egg));
function spasm(w, x, b, tick, len) {
  const T = b.tox; T.next = tick + len + Math.round((0.1 + 0.16 * hash(keyOf(x), tick, 942)) * TPD * (small(x) ? 0.4 : 1));
  if (!free(w, x, b)) return;
  T.fit = tick; T.len = len;
  if (isE(x)) { b.asleep = b.resting = false; b.nextThink = tick; const m = w.get(x, 'Mover'); if (m) { m.path.length = 0; m.run = m.sneak = false; } }
}
// Las criaturas chicas y los insectos (los grandes tienen su tarea, Throes): mientras se retuerce no hace otra cosa. El que va volando sigue, a los sacudones.
const PERCHED = new Set(['perch', 'roost', 'nest', 'sit', 'hang', 'sleep', 'tree', 'rest', 'brood']);
export const fitStep = (c, tick) => fitOf(c, tick) != null && ((c.z ?? 0) < 0.3 || PERCHED.has(c.s));

// La enfermedad, puesta en el cuerpo con las piezas que ya existen: de ahí salen el paso lento, el poco apetito, el echarse aparte y el sanador.
function body(w, x, b, tick) {
  const T = b.tox;
  if (isP(w, x)) {
    let s = w.get(x, 'Sick'); if (s && (s.kind === 'peste' || s.kind === 'zombie')) return;
    if (s && s.kind !== 'mutageno') { w.remove(x, 'Sick'); s = null; }
    if (!s) { w.add(x, 'Sick', { kind: 'mutageno', severity: T.sev, since: T.at, treatedUntil: 0, doctor: null }); return; }
    s.severity = T.sev; if (s.treatedUntil > tick) T.cared = 1; return;
  }
  if (!isE(x)) { if (!hasBody(x)) { if (x.ve != null) x.ve = Math.min(x.ve, 1 - 0.8 * T.sev); return; } critterVital(w, x, tick); }   // el insecto: sin fuerzas
  const e = keyOf(x), v = w.get(e, 'Vital');
  if (v?.ill && v.ill.k !== 'mutageno') { if (v.ill.k === 'peste') return; v.ill = null; }
  if (v?.ill) v.ill.sev = T.sev; else infect(w, e, 'mutageno', tick, T.sev);
}
function unbody(w, x) {
  if (isP(w, x)) { if (w.get(x, 'Sick')?.kind === 'mutageno') w.remove(x, 'Sick'); return; }
  const v = w.get(keyOf(x), 'Vital'); if (v?.ill?.k === 'mutageno') v.ill = null;
}
const lifeOf = (w, x) => { if (isE(x)) { const H = w.get(x, 'Health'); return H.hp / (H.max || 1); } return x.vh ?? 1; };
function drain(w, x, frac, floor) {                                        // frac: qué parte de toda su vida
  if (isE(x)) { const H = w.get(x, 'Health'), low = (H.max || 1) * floor; if (H.hp > low) H.hp = Math.max(low, H.hp - (H.max || 1) * frac); if (H.hp <= 0) { H.hp = 0; H.cause = 'mutágeno'; } const v = w.get(x, 'Vital'); if (v) v.hpSeen = H.hp; return H.hp <= 0; }
  const hp = x.vh ?? 1; if (hp > floor) x.vh = Math.max(floor, hp - frac); if (x.vt) x.vt.hpSeen = x.vh;
  if (x.vh <= 0) { die(x, 'mutágeno'); return true; } return false;
}
// Con qué cuerpo la pelea, de 0 a 1.
export function grit(w, x, tick) {
  const b = holder(w, x), n = isE(x) ? w.get(x, 'Needs') : null, v = w.get(keyOf(x), 'Vital'), fed = n?.hunger ?? b.vf ?? 1, wet = n?.thirst ?? b.vw ?? 1;
  const young = isE(x) ? lifeStage(w, x) === 'young' : !!x.young, old = isE(x) || x.e != null && w.has(x.e, 'Age') ? senescence(w, keyOf(x)) : x.agemax ? clamp((x.age / x.agemax - 0.78) / 0.3, 0, 1) : 0;
  return clamp(0.34 + 0.42 * lifeOf(w, x) + 0.3 * (Math.min(1, fed) - 0.4) + 0.12 * (Math.min(1, wet) - 0.5) - (young ? 0.3 : 0) - 0.3 * old - 0.25 * (v?.injury?.sev ?? 0) - 0.2 * (v?.chronic ?? 0) + (b.tox?.cared ? 0.25 : 0) - 0.08 * (b.warp?.n ?? 0) + 0.35 * noCure(isE(x) ? luckOf(w, x) : x.luck ?? 0), 0.04, 0.96);
}

// ---- cada 20 pasos ---- Devuelve { news } si hay algo que contar.
export function rejectSystem(w, grid, tick) {
  if (!grid.rejects || tick % STEP) return null;
  const news = []; let now = 0;
  const visit = x => { const b = holder(w, x); if (b.tox) { if (b.mad?.z) { b.tox = undefined; unbody(w, x); return; } now++; const t = course(w, x, b, tick); if (t && !small(x)) news.push(t); } };
  for (const e of w.query('Brain', 'Health', 'Position')) if (!w.has(e, 'Critter') && !w.has(e, 'Carcass') && w.get(e, 'Health').hp > 0) visit(e);
  for (const c of grid.critters ?? []) if (c.tox && !c.gone && !c.away) visit(c);
  for (const c of grid.bugs ?? []) if (c.tox && !c.gone) visit(c);
  if (!now) grid.rejects = null;
  return news.length ? { news } : null;
}
const called = (w, x) => { const t = isP(w, x) ? nameOf(w, x) : aName(idOf(w, x)); return t[0].toUpperCase() + t.slice(1); };
function course(w, x, b, tick) {
  const T = b.tox, quick = small(x) ? 3 : 1; let said = null;
  if (T.won == null && tick >= T.end) {                                    // la crisis
    T.won = hash(keyOf(x), T.at, 943) < grit(w, x, tick) ? 1 : 0;
    if (T.won) { const m = mark(w, x, b, tick); said = `${called(w, x)} le ganó al Mutágeno, pero ${LEFT[m]}`; }
  }
  T.sev = clamp(T.sev + (T.won == null ? (T.cared ? 0.3 : 0.5) : T.won ? -0.5 : 0.6) * DT * quick, 0, 1);
  if (T.won === 1 && T.sev <= 0) { b.tox = undefined; unbody(w, x); return said; }
  body(w, x, b, tick);
  if (T.won !== 1 && drain(w, x, (T.won === 0 ? 1.8 : 0.4 * T.sev) * DT * quick, T.won === 0 ? 0 : 0.3)) return `El Mutágeno mató a ${isP(w, x) ? nameOf(w, x) : aName(idOf(w, x))}: su cuerpo no lo aguantó`;
  const p = at(w, x);
  if (T.won !== 1 && tick >= T.next && fitOf(b, tick) == null) { spasm(w, x, b, tick, SPASM); if (!small(x)) burst(p.x, p.y - (p.z ?? 0) - 0.2, 'mutagen'); }
  else if (fitOf(b, tick) != null || hash(keyOf(x), tick, 944) < 0.05 * T.sev) burst(p.x + (hash(keyOf(x), tick, 945) - 0.5) * 0.4, p.y - (p.z ?? 0) - 0.2, 'mutagen');
  return said;
}
const LEFT = { eyes: 'los ojos le van a brillar para siempre', lumps: 'le quedaron bultos para siempre', temper: 'le quedó mal genio para siempre' };
function mark(w, x, b, tick) {
  const id = idOf(w, x), W = b.warp ??= { n: 0, at: tick }, can = ['lumps']; if (!EYELESS.has(id)) can.push('eyes'); if (isP(w, x) || TEMPER[id]) can.push('temper');
  const left = can.filter(k => !W[k]), of = left.length ? left : can, m = of[Math.floor(hash(keyOf(x), tick, 946) * of.length)];
  W[m] = 1; W.n++; W.at = tick; if (m === 'temper') sour(w, x, 1);
  return m;
}
const sour = (w, x, on) => { if (isE(x)) { const g = w.get(x, 'Genes'); if (g) g.sour = on || undefined; } };   // (la criatura chica lo lee de su warp)

// ---- el Antídoto ---- 'sano' (lo estaba pasando), 'marca' (solo tenía la marca) o 'nada'.
export function purge(w, x, tick) {
  const b = x != null && holder(w, x); if (!b || !(b.tox || b.warp)) return 'nada';
  const sick = !!b.tox; b.tox = undefined; if (b.warp?.temper) sour(w, x, 0); b.warp = undefined; unbody(w, x);
  if (isE(x)) { b.nextThink = tick; if (sick) { const H = w.get(x, 'Health'); H.hp = Math.max(H.hp, H.max * 0.5); const v = w.get(x, 'Vital'); if (v) v.hpSeen = H.hp; } }
  else if (sick) { x.vh = Math.max(x.vh ?? 1, 0.5); x.ve = Math.max(x.ve ?? 1, 0.5); if (x.vt) x.vt.hpSeen = x.vh; }
  return sick ? 'sano' : 'marca';
}

// ---- la tarea de los grandes ----
export const REJECT_JOBS = {
  Throes: {
    label: 'Se retuerce: el cuerpo rechaza el Mutágeno',
    start(ctx, e) { ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').path = []; return fitOf(b, ctx.tick) != null ? 'RUNNING' : 'DONE'; },
  },
};

// ---- la ficha y lo que piensa ----
export function rejectRows(w, x, tick, fem) {
  const b = holder(w, x), T = b?.tox, W = b?.warp, ga = (m, f) => (fem ? f : m); if (!T && !W) return null;
  const has = W ? [W.eyes && 'le brillan los ojos', W.lumps && 'tiene bultos en el cuerpo', W.temper && 'tiene peor genio que antes'].filter(Boolean).join(', ') : '';
  const rows = [];
  if (T) {
    const g = grit(w, x, tick);
    rows.push(['tense', fitOf(b, tick) != null ? 'se está retorciendo' : T.won === 1 ? 'pasó lo peor y se está recuperando' : T.won === 0 ? 'su cuerpo no pudo: cada hora está peor' : 'su cuerpo está peleando con el químico', 'Cómo va:'],
      ['heart', T.won === 1 ? `todavía está débil, pero ya se cura` : 'pierde salud, come poco y anda sin fuerzas', 'Qué le hace:']);
    if (T.won == null) rows.push([g > 0.6 ? 'up' : 'down', g > 0.75 ? `está fuerte: lo más seguro es que se salve` : g > 0.5 ? 'puede salvarse, pero no es seguro' : `está débil: puede morir`, 'Su cuerpo:']);
    if (isP(w, x) && T.won == null) rows.push(['info', T.cared ? ga('lo está atendiendo un sanador: tiene más chances', 'la está atendiendo un sanador: tiene más chances') : 'un sanador le ayudaría a aguantar', 'Ayuda:']);
  }
  if (has) rows.push(['star', `${has}. Es para siempre`, 'Lo que le quedó:']);
  rows.push(['calm', T ? ga('lo cura al instante', 'la cura al instante') : 'le saca la marca', 'El Antídoto:']);
  return { sum: T ? T.won === 1 ? 'Se está recuperando' : T.won === 0 ? 'Se está muriendo' : 'Su cuerpo lo rechaza' : `${has[0].toUpperCase()}${has.slice(1)}`, bar: T ? T.sev : null, rows };
}
export function rejectThought(w, x, tick) {
  const b = holder(w, x), T = b?.tox, W = b?.warp, s = isP(w, x);
  if (T) {
    if (fitOf(b, tick) != null) return s ? '¡Me quema por dentro! ¡Que alguien me ayude!' : '¡Me arde todo! ¡Me arde por dentro!';
    if (T.won === 1) return 'Ya casi no me duele. Pero algo en mí no volvió a ser como antes.';
    if (T.won === 0) return 'No me quedan fuerzas. El cuerpo ya no me contesta.';
    return s ? 'Algo me corre por la sangre. No tengo hambre ni fuerzas.' : 'Tengo algo adentro que no es mío. Me tiemblan las fuerzas.';
  }
  if (W && tick - W.at < 2 * TPD) return W.temper ? 'Desde aquello todo me molesta. Que nadie se me acerque.' : W.eyes ? 'De noche veo mi propia luz en el agua. ¿Qué me pasó en los ojos?' : 'Estos bultos no estaban antes. Ya no duelen, pero no se van.';
  return '';
}
saysReject(rejectThought);

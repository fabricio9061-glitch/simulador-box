// Lo que antes se le imponía a la gente y ahora decide cada uno (31 dic: «Cada ser tiene su propia vida y mente. Nada forzado»):
// ser soldado o dejar de serlo, ir a atacar, irse del pueblo cuando hay peligro, ser sanador, aceptar el mando y con quién hacer pareja.
// Todo sale de su carácter (ai/mind.js), de lo que siente por los demás (social.js) y de cómo está. Nada se sortea: el mismo, en lo mismo, elige lo mismo.
import { useOf } from './customs.js?v=904';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { bond, opinion } from './social.js';
import { heart } from './renown.js?v=904';
import { aimV } from './aims.js?v=904';
import { deciders } from './polity.js?v=904';

const temper = (w, e) => w.get(e, 'Person')?.temper ?? 'justo';
const parentOf = (w, a, b) => { const f = w.get(b, 'Family'); return f?.mother === a || f?.father === a; };
const close = (w, a, b) => w.get(a, 'Family')?.partner === b || parentOf(w, a, b) || parentOf(w, b, a);

// ---- las armas ----
// Las ganas de cuidar a los demás con un arma: lo valiente que es, lo que quiere a quien guía, lo que ve alrededor y lo que aprendió en su pueblo.
export function armsWill(w, e, ruler, alert, love = 0) {
  const m = mindOf(w, e), b = w.get(e, 'Brain'), hurt = b.struck != null || Object.keys(b.fears ?? {}).length > 3;
  return 0.6 * m.bold + 0.15 * (1 - m.nervous) + 0.12 * (ruler != null && ruler !== e ? opinion(w, e, ruler) : 0.4) + love + (alert ? 0.15 : 0) + (hurt ? 0.05 : 0) + 0.15 * useOf(w, e, 'arms');
}
export const fitForArms = (w, e) => { const h = w.get(e, 'Health'), b = w.get(e, 'Brain'); return h.hp > h.max * 0.6 && !w.has(e, 'Pregnancy') && !w.has(e, 'Sick') && !w.has(e, 'Grief') && !w.get(e, 'Mood')?.break && !b.mad && !b.asleep && !b.envoy && !b.trade && !b.tie && !b.march && b.canoe == null; };
export const whyArms = (w, e, war, alert) => { const M = mindOf(w, e); return war ? 'están en guerra y quiere cuidar a los suyos' : alert ? 'vio peligro cerca de los suyos' : M.social > 0.6 ? 'quiere cuidar a los suyos' : M.bold > 0.7 ? 'no le tiene miedo a nada' : M.curious > 0.6 ? 'quiere saber de qué es capaz' : 'alguien tiene que cuidar a los demás'; };
// El que se cansó de ser soldado lo deja, haga falta o no: por miedo, porque no aguanta a quien manda o porque está de duelo.
export function quitsArms(w, e, ruler, alert, love, tick) {
  const s = w.get(e, 'Soldier'), b = w.get(e, 'Brain'); if (tick - (s.since ?? 0) < 2 * TPD || b.march || b.job?.type === 'Raid' || b.job?.type === 'Defend') return null;
  const k = armsWill(w, e, ruler, alert, love) - (w.has(e, 'Grief') ? 0.08 : 0) + Math.min(0.08, (s.xp ?? 0) / 1000);
  if (k > 0.3) return null;
  return w.has(e, 'Grief') ? 'está de duelo y no quiere saber nada con las armas' : ruler != null && opinion(w, e, ruler) < -0.25 ? 'no quiere pelear por quien manda' : 'se dio cuenta de que no es para eso';
}

// ---- ir a atacar al otro pueblo ----
// Quien guía decide si manda a alguien: el tirano y el bravo, enseguida; el que quiere a su gente, casi nunca. Sin nadie que mande, lo hablan entre ellos.
export function callsRaid(w, v, r, tick) {
  const L = v.leader != null && w.has(v.leader, 'Health') ? v.leader : null; if (L == null) return true;
  const n = Object.values(r.taken ?? {}).reduce((a, b) => a + b, 0), D = deciders(w, v), all = D.length ? D : [L];   // en un consejo o una asamblea hace falta la mayoría (polity.js)
  return all.filter(e => forRaid(w, e, r, n, tick)).length * 2 > all.length;
}
function forRaid(w, L, r, n, tick) {
  const m = mindOf(w, L), t = temper(w, L);
  return 0.5 + 0.5 * (m.bold - 0.5) - 0.4 * (m.social - 0.5) + (t === 'tirano' ? 0.2 : t === 'generoso' ? -0.15 : 0) + Math.min(0.15, n * 0.03) - (r.lost ?? 0) * 0.8 - Math.min(0.2, (tick - r.since) / TPD * 0.02) > 0.42;
}
// ¿Va este soldado? Lo piensa una vez por salida y no cambia de idea. Decirle que no a quien manda se nota: quedan peor los dos.
// Lo cansado que está de que lo manden: cada salida de los últimos cuatro días pesa.
export const raidTired = (w, e, tick) => (w.get(e, 'Brain').raidSay?.was ?? []).filter(t => tick - t < 4 * TPD).length;
export function joinsRaid(w, v, e, raid, mates, tick) {
  const b = w.get(e, 'Brain'); if (b.raidSay?.until === raid.until) return b.raidSay.go;
  const m = mindOf(w, e), R = v.leader != null && w.has(v.leader, 'Health') ? v.leader : null, C = v.captain != null && w.has(v.captain, 'Soldier') && !w.get(v.captain, 'Brain')?.captive ? v.captain : null, L = C != null && C !== e ? C : R, h = w.get(e, 'Health');   // le hace caso a su jefe; el jefe, a quien guía (discipline.js)
  const pals = mates.filter(o => o !== e), team = pals.length ? pals.reduce((s, o) => s + opinion(w, e, o), 0) / pals.length : 0, was = (b.raidSay?.was ?? []).filter(t => tick - t < 4 * TPD);
  const want = 0.2 + 0.55 * m.bold + 0.3 * (L == null || L === e ? 0.3 : opinion(w, e, L)) + 0.3 * (v.fear ?? 0) * (0.35 + m.nervous * 0.6) + 0.15 * useOf(w, e, 'arms') - 0.2 * Math.max(0, useOf(w, e, 'trade')) + 0.15 * heart(w, e, mates) - (w.has(e, 'Grief') ? 0.15 : 0) - (temper(w, e) === 'generoso' ? 0.06 : 0) + 0.25 * team - 0.05 * was.length;   // va más por sus compañeros, y se cansa si lo mandan seguido
  const go = h.hp >= h.max * 0.5 && want > 0.52; b.raidSay = { until: raid.until, go, was };
  if (!go && h.hp >= h.max * 0.5 && L != null && L !== e) { bond(w, L, e, temper(w, L) === 'tirano' ? -0.12 : -0.04, false); bond(w, e, L, -0.03, false); }
  return go;
}
// Vio caer o volverse a los suyos: ¿sigue? El valiente aguanta con la mitad; el miedoso se va con el primero.
export const holdsLine = (w, e, up, all) => up / Math.max(1, all) >= 0.8 - 0.6 * mindOf(w, e).bold;

// ---- irse del pueblo ----
// Hay que irse (un volcán, la lava, la tierra envenenada o un lugar peligroso). ¿Se va? Casi todos sí. Alguno valiente y tranquilo prefiere quedarse en su casa.
// Lo vuelve a pensar cada tanto: con el peligro encima, si se le va la familia o si ya se fue la mayoría, cambia de idea.
export function leavesTown(w, e, v, tick) {
  const ev = v.evac, b = w.get(e, 'Brain'); if (!ev) return true;
  if (b.evacSay?.since === ev.since && tick < b.evacSay.next) return b.evacSay.go;
  if (b.evacSay?.since === ev.since && b.evacSay.go) { b.evacSay.next = tick + 600; return true; }      // el que ya salió no se vuelve
  const m = mindOf(w, e), p = w.get(e, 'Position'), f = w.get(e, 'Family') ?? {}, L = v.leader; let s = 0.42 + 0.45 * m.nervous - 0.6 * m.bold;
  if (lifeStage(w, e) === 'young') s = 1;                                                               // los chicos van con los grandes
  else {
    if (ev.safe) s += (b.place?.fear ?? 0) * 0.5 - 0.1; else { const d = Math.hypot(p.x - (ev.vx ?? p.x), p.y - (ev.vy ?? p.y)); s += ev.rad ? 0.2 : 0.35 * Math.max(0, 1 - d / 16); }
    if (L === e) s += 0.4; else if (L != null && w.has(L, 'Health')) s += 0.2 * opinion(w, e, L);
    if (w.has(e, 'Sick')) s += 0.3; if (lifeStage(w, e) === 'old') s -= 0.12;
    if (f.partner != null && w.get(f.partner, 'Brain')?.evacSay?.since === ev.since && w.get(f.partner, 'Brain').evacSay.go) s += 0.15;
    for (const c of w.query('Person', 'Family')) if (parentOf(w, e, c) && lifeStage(w, c) === 'young' && w.has(c, 'Health')) { s += 0.6; break; }
    s += Math.min(0.35, (tick - ev.since) / TPD * 0.35);                                                // se va quedando solo
  }
  const go = s > 0.34; b.evacSay = { since: ev.since, go, next: tick + 200, kind: ev.rad ? 'rad' : ev.safe ? 'safe' : 'fire' }; return go;
}
// Los que se van de verdad: a los que decidieron quedarse no se los espera.
export const goers = (w, L, ev) => L.filter(e => { const s = w.get(e, 'Brain').evacSay; return !(s?.since === ev.since && !s.go); });

// ---- curar a los demás ----
export function healWill(w, e) {
  const m = mindOf(w, e); let k = 0.55 * m.social + 0.2 * (1 - m.nervous) + (temper(w, e) === 'generoso' ? 0.12 : temper(w, e) === 'tirano' ? -0.12 : 0) + (w.has(e, 'Grief') ? -0.1 : 0);
  for (const o of w.query('Sick')) if (o !== e && w.has(o, 'Person') && (close(w, e, o) || opinion(w, e, o) > 0.4)) { k += 0.2; break; }   // tiene a uno de los suyos enfermo
  return k;
}
export const HEALS = 0.44;

// ---- mandar ----
// No todos quieren mandar: al que le gusta estar solo o se asusta con facilidad no le interesa la corona, aunque le toque.
export function rulesWill(w, e) { const m = mindOf(w, e); return 0.4 * m.bold + 0.25 * m.social + 0.2 * m.active + 0.15 * (1 - m.nervous) + (temper(w, e) === 'tirano' ? 0.15 : 0) - (w.has(e, 'Grief') ? 0.05 : 0); }
export const wantsRule = (w, e) => rulesWill(w, e) > 0.54;
// Cuánto aguanta un pueblo antes de declarar la guerra (de -0,85 a -0,45) y desde dónde acepta la paz: depende de quien lo guía.
const line = (w, v, base, k) => { const D = deciders(w, v); return D.length ? base + k * D.reduce((n, L) => n + lean(w, L), 0) / D.length : base; };
const lean = (w, L) => { const m = mindOf(w, L), t = temper(w, L); return (0.3 * (m.bold - 0.5) - 0.3 * (m.social - 0.5) + (t === 'tirano' ? 0.07 : t === 'generoso' ? -0.1 : 0)); };
export const warLine = (w, v) => Math.max(-0.85, Math.min(-0.45, line(w, v, -0.6, 1)));
export const peaceLine = (w, v) => Math.max(-0.3, Math.min(0.05, line(w, v, -0.15, 0.7)));

// ---- la pareja ----
// Cuánto le gusta uno a otro: lo que ya vivieron juntos, si se parecen en el carácter y su propio gusto. Pide menos el que tiene ganas de formar una familia y el que ya
// está grande, así nadie espera para siempre; al que no soporta, no lo elige nunca.
export function fancies(w, a, b) {
  const A = mindOf(w, a), B = mindOf(w, b), op = opinion(w, a, b); if (op < -0.1) return false;
  const alike = 1 - (Math.abs(A.social - B.social) + Math.abs(A.active - B.active) + Math.abs(A.bold - B.bold)) / 1.5, g = w.get(a, 'Age'), old = g ? Math.min(1, g.ticks / g.max / 0.5) : 0.5;
  return op * 1.2 + 0.25 * alike + 0.35 * hash(Math.min(a, b), a, b, 71) > 0.3 - 0.25 * aimV(w, a, 'family') - 0.22 * old - 0.1 * (A.social - 0.5);
}

// ---- en palabras ----
export function ownCallThought(w, e, tick) {
  const b = w.get(e, 'Brain'), s = b.evacSay, r = b.raidSay;
  if (s && !s.go && tick < s.next + 200) return s.kind === 'rad' ? 'Que se vayan los demás. Yo de mi casa no me muevo.' : s.kind === 'safe' ? 'A mí este lugar no me da miedo. Me quedo.' : 'Dicen que hay que irse. Yo me quedo en mi casa.';
  if (r && !r.go && r.until > tick && w.has(e, 'Soldier')) return 'A cuidar el pueblo, sí. A atacar a otros no voy.';
  return '';
}

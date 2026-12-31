// La mente del tiburón: qué quiere hacer ahora. Hasta la v789 seguía una rutina: daba vueltas, atacaba por sorteo cada tantos pasos si hacía casi un día que no
// comía, muerto de hambre sabía dónde estaba cada pez del mar, y las hembras parían todas el mismo día. Ahora cada uno pesa lo que siente (ai/critter-brain.js):
// · Cada uno es distinto y sigue siéndolo: hay valientes y nerviosos (Universidad Macquarie, 2016: lighthouse.mq.edu.au/media-releases/study-shows-sharks-have-personalities).
//   El valiente se tira antes a algo grande o difícil; el nervioso espera a tener hambre de verdad.
// · Sus lugares (o.spots: x, y, cuánto rinde de 0 a 1 y cuándo lo supo). Los de verdad viven casi siempre en la misma zona y los grandes aprenden dónde se caza
//   bien y vuelven (pmc.ncbi.nlm.nih.gov/articles/PMC7145100). El que no encuentra nada sale a buscar más lejos.
// · Las horas (o.when): caza cuando mejor le sale, muchos al amanecer y al atardecer, y en la peor hora descansa: nada despacio, sin parar, porque así respira.
// · Los chicos andan pegados a la costa, donde los grandes no se meten, y se apartan si viene uno mucho más grande.
// · La pareja: el macho recorre más mar en época de cría y sigue el olor de una hembra; ella lo acepta o se va al agua baja. Cada una pare a su tiempo, y la que
//   quedó flaca se saltea un año.
// · Algunos andan siempre con el mismo compañero y otros solos (xray-mag.com/content/what-are-sharks-doing-when-no-one-looking).
import { decide } from './critter-brain.js';
import { learnHour } from './heron-mind.js';
import { sharkSize } from './wild-ethology.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR, hourOf } from '../core/calendar.js?v=789';
import { hash } from '../core/rng.js';

const need = v => (1 - v) ** 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, r2 = v => Math.round(v * 100) / 100, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const PREG = YEAR * 0.45;
const others = (grid, o) => onesOf(grid, 'shark').filter(q => q.k === 'shark' && q !== o && !q.gone && q.L === o.L && q.s !== 'beached');
const count = (grid, k) => { const e = grid.eth ??= {}; e[k] = (e[k] ?? 0) + 1; };

// ---- sus lugares ----
const NEAR = 9, SPOTS = 12;
const worth = (P, i, tick) => 0.4 + (P[i + 2] - 0.4) * Math.exp(-(tick - P[i + 3]) / (4 * DAY));   // lo que no ve hace días se le va borrando
export function learnSpot(o, x, y, by, tick) {
  const P = o.spots ??= []; let at = -1, bd = NEAR;
  for (let i = 0; i < P.length; i += 4) { const d = Math.hypot(P[i] - x, P[i + 1] - y); if (d < bd) { bd = d; at = i; } }
  if (at < 0) { if (by <= 0) return; P.push(r2(x), r2(y), r2(clamp(0.45 + by)), tick); if (P.length > SPOTS * 4) P.splice(0, 4); return; }
  P[at + 2] = r2(clamp(worth(P, at, tick) + by)); P[at + 3] = tick;
  if (by > 0) { P[at] = r2(P[at] * 0.7 + x * 0.3); P[at + 1] = r2(P[at + 1] * 0.7 + y * 0.3); }
}
function bestSpot(o, tick) {                                              // adónde volver a cazar, si no está ya ahí
  const P = o.spots ?? []; let best = null, bs = 0.3;
  for (let i = 0; i < P.length; i += 4) { const d = Math.hypot(P[i] - o.x, P[i + 1] - o.y); if (d < NEAR * 0.7) continue; const s = worth(P, i, tick) - d / 150; if (s > bs) { bs = s; best = [P[i], P[i + 1]]; } }
  return best;
}
// Cazó o se le escapó: lo recuerda, con el lugar y la hora.
export function sharkLearns(o, good, tick) { learnSpot(o, o.x, o.y, good ? 0.2 : -0.05, tick); hours(o); learnHour(o, hourOf(tick), good); }
const hours = o => o.when ??= [0.6, 0.4, 0.6, 0.42].map((v, i) => r2(clamp(v + (hash(o.e ?? 0, i, 733) - 0.5) * 0.3)));
const restHour = (o, h) => { const H = hours(o); return H[1] < H[3] ? h >= 8.5 && h < 16.5 : h >= 20.5 || h < 5; };   // de día o de noche: cuando peor le va

// ---- ¿se le tira? ----
// hard: con cuánta comida en la panza le parece que vale la pena. El valiente se anima antes.
export const dares = (o, hard) => (o.vf ?? 1) < hard + (mindOfC(o).bold - 0.5) * 0.25;
export const appetite = o => 0.7 + mindOfC(o).bold * 0.2 + (o.young ? 0.08 : 0);

// ---- la pareja ----
const kin = (a, b) => a.fam && b.fam && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || a.fam[0] >= 0 && a.fam[0] === b.fam[0]);
export const inHeat = (f, tick, year) => f.sex === 'F' && !f.young && f.preg == null && !f.lab && (f.bredYear ?? -1) < year && (f.vf ?? 0) > 0.5 && !breedBlockC(f) && (tick % YEAR) / YEAR > hash(f.e ?? 0, 811, 3) * 0.5;
const lets = (f, m, rng) => rng() < 0.2 + 0.2 * (m.vh ?? 1) + 0.15 * (m.vf ?? 0.6) + (sharkSize(m) - 1) * 0.3 + (hash(f.e ?? 0, m.e ?? 0, 41) - 0.5) * 0.4 + (f.exE === m.e ? 0.2 : 0) + (m.calls ?? 0) * 0.1 - mindOfC(f).nervous * 0.2;
function scented(grid, o, tick, year) {
  let best = null, bs = 0;
  for (const f of others(grid, o)) { if (!inHeat(f, tick, year) || kin(o, f) || o.shunE === f.e && tick - (o.shunAt ?? -1e9) < DAY * 0.25) continue; const s = 1 - gap(o, f) / 110; if (s > bs) { bs = s; best = f; } }
  return best && [best, bs];
}
// ---- el compañero ----  A unos les gusta andar con uno en particular, siempre el mismo; a otros no.
const likes = (a, b) => hash(Math.min(a.e ?? 0, b.e ?? 0), Math.max(a.e ?? 0, b.e ?? 0), 57) + (mindOfC(a).social + mindOfC(b).social - 1) * 0.5;
function palOf(grid, o) { let best = null, bs = 0.72; for (const q of others(grid, o)) { if (Math.abs(sharkSize(q) - sharkSize(o)) > 0.3 || gap(o, q) > 30) continue; const s = likes(o, q); if (s > bs) { bs = s; best = q; } } return best; }
const bigger = (grid, o) => { let b = null, bd = 6; for (const q of others(grid, o)) { const d = gap(o, q); if (d < bd && sharkSize(q) - sharkSize(o) > 0.22 && q.want !== 'Court') { bd = d; b = q; } } return b; };

// Lo que quiere ahora. see: { prey: lo que siente cerca }. Devuelve [ganas, con quién].
export function sharkWant(grid, rng, o, tick, env, see) {
  const m = mindOfC(o), vf = o.vf ?? 1, S = {}, who = {}, hour = hourOf(tick);
  if (o.sex === 'M' && !o.young && vf > 0.35 && !breedBlockC(o)) { const q = scented(grid, o, tick, env.year); if (q) { S.Court = 0.25 + q[1] * 0.25 + m.bold * 0.1; who.Court = q[0]; } }
  const B = bigger(grid, o); if (B) { S.Hide = (sharkSize(B) - sharkSize(o)) * 0.9 + m.nervous * 0.25 - m.bold * 0.15; who.Hide = B; }
  const P = palOf(grid, o), H = hours(o), h = hour >= 5 && hour < 8.5 ? 0 : hour >= 8.5 && hour < 16.5 ? 1 : hour >= 16.5 && hour < 20.5 ? 2 : 3; if (P) who.Social = P;
  const want = decide(o, tick, rng, {
    can: ['Hunt', 'Explore', 'Rest', 'Sleep', 'Hide', 'Court', 'Social', 'Play'], prey: see.prey ? 1 : 0.3, huntBelow: appetite(o), night: restHour(o, hour),
    alone: P ? clamp((gap(o, P) - 2) / 8) : 0, extra: S, add: vf < appetite(o) ? { Hunt: (H[h] - 0.45) * 0.4 } : {},
  });
  return [want, who[want] ?? null];
}

// Una pasada: decide y pone el rumbo. S trae el cuerpo y lo que siente (critters.js).
export function sharkMind(grid, rng, o, tick, env, S) {
  const vf = o.vf ?? 1, L = S.L, was = o.want, prey = S.sense(appetite(o)), [want, to] = sharkWant(grid, rng, o, tick, env, { prey });
  const go = p => { if (!p || !S.clear(o.x, o.y, p[0], p[1])) return false; o.tx = p[0]; o.ty = p[1]; return true; };
  const toward = (x, y, r = 5) => { if (go([x, y])) return true; for (let k = 0; k < 6; k++) if (go(S.water(o.x + (x - o.x) * 0.4, o.y + (y - o.y) * 0.4, r + k))) return true; return false; };
  const wander = r => { for (let k = 0; k < 4; k++) if (go(o.young ? S.shallow(r) : S.water(o.x, o.y, r))) return true; return go(S.water(o.x, o.y, 6)); };
  o.t = 100 + Math.floor(rng() * 90);
  switch (want) {
    case 'Hunt': {
      if (prey) { S.attack(prey); return; }
      if (S.boat()) return;                                                // muerto de hambre y sin nada mejor cerca: un bote (muy rara vez)
      if (was === 'Hunt') learnSpot(o, o.x, o.y, -0.03, tick);               // acá no hay nada
      const p = bestSpot(o, tick);
      if (p && rng() < 0.75 && toward(p[0], p[1])) { o.t = 260; return; }   // vuelve adonde otras veces le fue bien
      wander(vf < 0.5 ? 22 : 13); o.t = 220; return;
    }
    case 'Court': {
      const d = gap(o, to); if (d > 2.5) { toward(to.x, to.y, 4); o.t = d > 12 ? 120 : 50; return; }
      if (lets(to, o, rng)) {
        to.preg = tick; to.bredYear = env.year; to.mate = o; to.exE = o.e; o.calls = 0; count(grid, 'tiburonPareja');
        S.say('Dos tiburones nadan juntos: ella lo eligió');
      } else {
        o.calls = (o.calls ?? 0) + 1; o.shunE = to.e; o.shunAt = tick; count(grid, 'tiburonNo');
        const p = S.shallowNear(to.x, to.y, 9); if (p && S.clear(to.x, to.y, p[0], p[1])) { to.tx = p[0]; to.ty = p[1]; to.t = 240; to.want = 'Hide'; to._fish = null; }   // se va al agua baja, donde él no la sigue
      }
      return;
    }
    case 'Hide': {
      const a = Math.atan2(o.y - to.y, o.x - to.x); for (let k = 0; k < 6; k++) { const b = a + (rng() - 0.5) * k * 0.6; if (go([o.x + Math.cos(b) * 8, o.y + Math.sin(b) * 8])) { o.t = 160; return; } }
      wander(9); return;
    }
    case 'Social': if (!toward(to.x + (rng() - 0.5) * 3, to.y + (rng() - 0.5) * 3, 3)) wander(8); o.t = 70; return;
    case 'Sleep': case 'Rest': wander(4); o.t = 240; return;
    default: wander(o.want === 'Play' ? 6 : 8 + mindOfC(o).curious * 8); o.t = 170 + Math.floor(rng() * 160);
  }
}
export const sharkPace = o => o._fish ? 0.05 : o.want === 'Sleep' || o.want === 'Rest' ? 0.017 : o.want === 'Court' || o.want === 'Hide' ? 0.036 : o.want === 'Hunt' ? 0.03 : 0.025;
// Crece y pare a su tiempo. Devuelve cuántos nacen, o 0.
export function sharkGrows(o, tick, env, rng) {
  if (o.young && tick - (o.born ?? 0) > YEAR * (1.15 - 0.35 * (o.vf ?? 0.6))) o.young = false;   // el que come bien crece antes
  if (o.preg == null || tick - o.preg < PREG || o.lab) return 0;
  o.preg = undefined; if ((o.vf ?? 1) < 0.45) o.bredYear = env.year + 1;   // quedó flaca: el año que viene no cría
  return (o.vf ?? 1) < 0.25 || rng() < 0.5 ? 1 : 2;
}

// ---- la ficha ----
export function sharkThought(c, tick) {
  if (c._fish) return 'Lo siento moverse. Ya casi.';
  if (c.scram > tick) return '';
  if (tick - (c.shunAt ?? -1e9) < 400) return 'Se metió en el agua baja. No quiere saber nada conmigo.';
  switch (c.want) {
    case 'Hunt': return c.spots?.length ? 'Vuelvo a donde otras veces hubo peces.' : 'Tiene que haber peces por algún lado.';
    case 'Court': return 'El agua trae el olor de una hembra.';
    case 'Hide': return 'Ese es más grande que yo. Mejor le dejo el lugar.';
    case 'Social': return 'Allá anda mi compañero. Voy con él.';
    case 'Sleep': case 'Rest': return 'Nado despacio, casi dormido. Si paro del todo, no respiro.';
    default: return c.preg != null ? 'Llevo crías adentro. Voy a necesitar agua tranquila.' : '';
  }
}
export function sharkLife(c, times) {
  const out = [], n = (c.spots?.length ?? 0) / 4, H = c.when;
  if (n) out.push(`Conoce ${times(n, 'un buen lugar', 'buenos lugares')} para cazar`);
  if (H) out.push(H[1] < H[3] ? 'Descansa de día y anda de noche' : 'Descansa de noche');
  if (c.preg != null) out.push('Espera crías');
  return out;
}
export const sharkText = o => o._fish ? '¡persiguiendo un pez!' : { Hunt: 'buscando qué comer', Court: 'siguiendo a una hembra', Hide: 'apartándose de otro más grande', Social: 'nadando con su compañero', Sleep: 'descansando: nada despacio, sin parar', Rest: 'descansando: nada despacio, sin parar' }[o.want] ?? 'nadando cerca de la costa';

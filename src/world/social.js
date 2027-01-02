import { lifeOf, viewOf } from './life.js?v=945';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { clash } from './brawl.js?v=945';
import { mindOf } from '../ai/mind.js';
import { spite } from '../ai/own-way.js?v=945';

// Relaciones entre vecinos: cada aldeano tiene una opinión (-1 a 1) de cada otro. Sube de a poco por trabajar
// o descansar cerca, y mucho cuando uno ayuda al otro (acompañarlo en zona de lobos, sacar a su hijo del fuego).
// Baja cuando alguien le pega en una crisis. Con los días se va olvidando un poco (vuelve hacia 0).
// Los amigos se eligen como pareja, se acompañan primero y bajan el estrés; con quien se lleva mal, la furia
// de una crisis va contra él, y tenerlo cerca estresa. Si muere un amigo, duele.
export const FRIEND = 0.4, FOE = -0.3;
const bondsOf = (w, e) => { let b = w.get(e, 'Bonds'); if (!b) { b = { of: {} }; w.add(e, 'Bonds', b); } return b.of; };
export const opinion = (w, a, b) => w.get(a, 'Bonds')?.of[b] ?? 0;
export function bond(w, a, b, d, both = true) {
  if (a === b || !w.has(a, 'Person') || !w.has(b, 'Person')) return;
  const A = bondsOf(w, a); A[b] = Math.max(-1, Math.min(1, (A[b] ?? 0) + d));
  if (both) { const B = bondsOf(w, b); B[a] = Math.max(-1, Math.min(1, (B[a] ?? 0) + d)); }
}
export const friendsOf = (w, e) => Object.entries(w.get(e, 'Bonds')?.of ?? {}).filter(([o, v]) => v >= FRIEND && w.has(+o, 'Health')).map(([o]) => +o);
export const foesOf = (w, e) => Object.entries(w.get(e, 'Bonds')?.of ?? {}).filter(([o, v]) => v <= FOE && w.has(+o, 'Health')).map(([o]) => +o);

// El roce de todos los días cansa, pero no llega a odio: se caen mal hasta ahí, y para no soportarse tiene que haber pasado algo. Hasta la v858 bajaba sin fondo en cada cruce, y en
// un pueblo de treinta al que chocaba con muchos no lo aguantaba nadie. En 176 pueblos de verdad cada uno nombra 4,3 amigos y 0,7 personas con las que se lleva mal (Isakov y otros, 2019,
// pmc.ncbi.nlm.nih.gov/articles/PMC7340493). k: cuánto chocan. El rencoroso aguanta menos. (Los números los decidimos nosotros.)
const floorOf = (w, e, k) => -Math.min(0.27, 0.06 + 0.75 * k + 0.16 * spite(w, e));
// Lo que es normal entre los suyos no ofende: donde casi todos son bravos, como los orcos y los enanos, que otro se plante no alcanza para odiarlo (chocan y se pelean igual).
// Devuelve cuánto se chocan dos cualquiera de cada raza solo por lo bravos que son todos.
function usual(w, ppl) {
  const S = {}; for (const e of ppl) { const s = S[w.get(e, 'Person').race ?? 'human'] ??= [0, 0]; s[0] += mindOf(w, e).bold; s[1]++; }
  for (const r in S) S[r] = 7 * Math.max(0, S[r][0] / S[r][1] - 0.5) ** 2; return S;
}
function rub(w, a, b, k) { for (const [x, y] of [[a, b], [b, a]]) { const o = opinion(w, x, y), f = floorOf(w, x, k); if (o > f) bond(w, x, y, -Math.min(0.06, o - f), false); } }

export function socialSystem(w, tick) {
  if (tick % 300) return;
  const ppl = [...w.query('Person', 'Health', 'Position')], same = usual(w, ppl), raceOf = e => w.get(e, 'Person').race ?? 'human';
  for (let i = 0; i < ppl.length; i++) {
    const a = ppl[i], p = w.get(a, 'Position');
    for (let j = i + 1; j < ppl.length; j++) {
      const b = ppl[j], q = w.get(b, 'Position');
      if (Math.hypot(p.x - q.x, p.y - q.y) > 2.5) continue;
      const fight = w.get(a, 'Mood')?.break?.kind === 'furia' || w.get(b, 'Mood')?.break?.kind === 'furia';
      const k = fight ? 0 : clash(w, a, b);
      if (k > 0) rub(w, a, b, raceOf(a) === raceOf(b) ? Math.max(0, k - same[raceOf(a)]) : k);
      else if (!fight && (w.get(a, 'Home')?.village ?? 0) !== (w.get(b, 'Home')?.village ?? 0) && (lifeOf(w, a).length || lifeOf(w, b).length)) for (const [x, y] of [[a, b], [b, a]]) bond(w, x, y, 0.02 + 0.05 * viewOf(w, x, w.get(y, 'Person').race ?? null, w.get(y, 'Home')?.village ?? 0, tick).k, false);   // lo que vivió con los de ese pueblo
      else if (!fight) bond(w, a, b, lifeStage(w, a) === 'young' && lifeStage(w, b) === 'young' ? 0.03 : 0.02);   // los chicos se hacen amigos jugando
    }
  }
  if (tick % TICKS_PER_DAY === 0) for (const e of w.query('Bonds')) {   // el olvido: todo vuelve un poco hacia 0, y se borran los muertos
    const of = w.get(e, 'Bonds').of;
    for (const k of Object.keys(of)) { if (!w.has(+k, 'Health')) { delete of[k]; continue; } of[k] *= 0.97; if (Math.abs(of[k]) < 0.01) delete of[k]; }
  }
}

export function bondsText(w, e, nameOf) {
  const f = friendsOf(w, e).sort((a, b) => opinion(w, e, b) - opinion(w, e, a)).slice(0, 3), x = foesOf(w, e).slice(0, 2);
  const parts = [];
  if (f.length) parts.push(`Amigos: ${f.map(o => nameOf(w, o)).join(', ')}`);
  if (x.length) parts.push(`Se lleva mal con ${x.map(o => nameOf(w, o)).join(' y ')}`);
  return parts.join(' · ');
}

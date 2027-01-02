import { damp } from './birth.js';
import { fed } from './vitals.js';

// El parto de las criaturas chicas que paren (los animales grandes y la gente: birth.js). Antes, el día que les tocaba, la cría aparecía ya puesta en
// el lomo o al lado de su madre. Ahora la madre lo hace: busca estar tranquila en su lugar (la rama, la orilla, el nido), empuja, las crías salen de a
// una, y cada una trepa o se arrima hasta donde va a vivir. Si algo la asusta, corta y sigue después.
// Cómo es de verdad en cada una:
// · Mona: casi siempre de noche o a la madrugada, sentada en la rama; ayuda con las manos, y la cría se prende sola del pelo.
// · Perezosa: colgada; la cría trepa agarrándose hasta la panza. · Osa hormiguera: parada, apoyada en la cola; la cría trepa al lomo.
// · Ballena, orca y tiburón: la cría sale con la cola para adelante mientras la madre nada; la de la ballena y la orca sube enseguida a respirar.
// · Foca: echada, y es rapidísimo; enseguida se da vuelta y se huelen. · Nutria marina: flotando; se la sube a la panza.
// · Escorpiona: salen de a uno, y cada uno trepa por las pinzas y las patas hasta el lomo. · Osa polar, jaguar, eriza y topa: echadas y escondidas.
// f.lab: [cuándo le tocó, cuántas vienen, cuántas salieron, el paso de lo próximo (0: todavía no empezó), desde cuándo empuja]
// cría.nb: [cuándo nació, cuánto tarda en salir, cuál es, y a dónde va: x, y, z contados desde la madre]
const K = {
  whale: { push: 300, out: 170, gap: 0, R: 2, r: 0.8, sea: true, afloat: true }, orca: { push: 260, out: 130, gap: 0, R: 1.1, r: 0.5, sea: true },
  shark: { push: 140, out: 60, gap: 60, R: 0.75, r: 0.35, sea: true },
  monkey: { push: 150, out: 70, gap: 0, R: 0.16, r: 0.09, up: 0.02, fit: c => c.s === 'tree' && c.z > 0.3 },
  sloth: { push: 220, out: 100, gap: 0, R: 0.2, r: 0.1, up: -0.12, fit: c => c.s === 'hang' && c.z > 0.3 },
  anteater: { push: 170, out: 70, gap: 0, R: 0.4, r: 0.2, up: 0.06, fit: c => c.s === 'walk' || c.s === 'sleep', on: 'walk' },
  seal: { push: 160, out: 45, gap: 0, R: 0.42, r: 0.22, fit: c => c.s === 'rest' || c.s === 'nurse' }, leopard: { push: 180, out: 55, gap: 0, R: 0.6, r: 0.3, fit: c => c.s === 'rest' || c.s === 'nurse' },
  seaotter: { push: 140, out: 55, gap: 0, R: 0.36, r: 0.16, as: 'float', then: 'belly', fit: c => c.s === 'float' || c.s === 'sleep' || c.s === 'groom' },
  polar: { push: 0, out: 60, gap: 100, R: 0.46, r: 0.2, fit: c => c.s === 'rest' }, jaguar: { push: 0, out: 60, gap: 100, R: 0.42, r: 0.18, fit: c => c.s === 'rest' },
  squirrel: { push: 90, out: 34, gap: 45, R: 0.09, r: 0.05, fit: c => c.s === 'drey' }, hedgehog: { push: 100, out: 34, gap: 50, R: 0.13, r: 0.06, fit: c => c.s === 'den' }, mole: { push: 100, out: 34, gap: 45, R: 0.1, r: 0.05, fit: c => c.s === 'nest' },
  scorpion: { push: 110, out: 30, gap: 26, R: 0.09, r: 0.04, fit: c => c.s === 'hole' || c.s === 'wait' },
  bat: { push: 120, out: 60, gap: 0, R: 0.1, r: 0.05, fit: c => c.s === 'roost' },
};
const LATE = 1200, CLIMB = 46, REST = 90, WET = 520;                      // cuánto espera estar tranquila; en llegar a su lugar; lo que descansa después; en secarse
const BEAR = {};
// Cada especie dice cómo nace una de las suyas. one(grid, rng, madre, paso, cuál, cuántas) la agrega al mundo y la devuelve; end(...): al terminar.
export const onBirth = (kind, one, end = null) => { BEAR[kind] = { one, end }; };
export const labor = (f, tick, n = 1) => { if (!f.lab && n > 0) f.lab = [tick, n, 0, 0, 0]; };
export const arriving = (c, tick) => !!c.nb && tick < c.nb[0] + c.nb[1] + CLIMB;
export const dampC = (c, now) => (c.nb && !K[c.k].sea && c.k !== 'seaotter' ? damp({ at: c.nb[0], out: c.nb[1] }, now) : 0);
export const pushing = c => (c.lab && c.lab[3] ? c.lab[4] : 0);

// La madre. Devuelve true si se queda quieta en eso y no hace otra cosa.
export function laborStep(grid, rng, f, tick, env) {
  const L = f.lab, B = K[f.k]; if (!L) return false;
  if (!B || !BEAR[f.k]) { f.lab = null; return false; }
  const calm = f.s !== 'flee' && f.s !== 'beached' && f.s !== 'breach' && f.s !== 'hooked' && !(tick < (f.frozen ?? 0));
  if (!calm || !(B.fit?.(f) ?? true) && tick - L[0] < LATE) { if (L[3] && L[2] < L[1]) L[3] = Math.max(L[3], tick + 30); else if (L[3] && tick >= L[3]) { f.lab = null; BEAR[f.k].end?.(grid, rng, f, tick, env); } return false; }
  const held = B.fit?.(f) ?? true;
  if (!L[3]) { if (held && B.on) f.s = B.on; L[3] = tick + B.push + Math.floor(rng() * 40); L[4] = tick; }
  if (B.afloat && (f.s === 'swim' || f.s === 'feed' || f.s === 'rest')) { f.s = 'rest'; f.t = 60; f.mouth = 0; }   // la ballena pare arriba, casi quieta
  if (tick >= L[3]) {
    if (L[2] < L[1]) {
      const c = BEAR[f.k].one(grid, rng, f, tick, L[2], L[1]); L[2]++;
      if (c) { c.nb = [tick, B.out, L[2] - 1, c.x - f.x, c.y - f.y, (c.z ?? 0) - (f.z ?? 0)]; if (!c.mom) c.mom = f; if (B.as) c.s = B.as; emerge(c, f, B, 0); }
      L[3] = tick + B.out + (L[2] < L[1] ? B.gap + Math.floor(rng() * 30) : REST);
    } else { f.lab = null; BEAR[f.k].end?.(grid, rng, f, tick, env); return false; }
  }
  if (B.sea || !held) return false;                                       // las del mar nadan mientras paren
  if ((f.t ?? 0) < 20) f.t = 20;
  return true;
}
// Dónde está la que sale: de adentro de la madre hacia atrás, por el lado de la cola.
function emerge(c, m, B, u) {
  const hx = B.sea ? m.hx ?? m.face ?? 1 : m.face ?? 1, hy = B.sea ? m.hy ?? 0 : 0, d = B.R + B.r * (2 * u - 1);
  c.x = m.x - hx * d; c.y = m.y - hy * d - (B.sea ? 0 : 0.01); c.z = Math.max(0, (m.z ?? 0) + (B.up ?? 0) * u); c.face = m.face;
  if (B.sea) { c.hx = hx; c.hy = hy; if (c.dp != null) c.dp = m.dp ?? c.dp; }
}
// La cría: sale empujada, y después trepa o se arrastra hasta su lugar. true: todavía está en eso.
const smooth = u => u * u * (3 - 2 * u);
export function bornStep(c, tick) {
  const N = c.nb; if (!N) return false;
  const B = K[c.k], m = c.mom, a = tick - N[0], out = N[1];
  if (a >= out + CLIMB || a < 0 || !m || m.gone || m.aloft || c.aloft) {
    if (B.then && c.s === B.as) c.s = B.then;
    if (c.k === 'shark') c.mom = null;                                    // el tiburoncito nace sabiendo: la madre no lo cuida
    if (a > WET || a < 0 || B.sea) c.nb = null;
    return false;
  }
  // dos o tres empujones: avanza, se frena, y el último la saca entera
  if (a < out) { const u = a / out; emerge(c, m, B, Math.max(0, Math.min(1, u - Math.sin(u * Math.PI * 4) * 0.06))); return true; }
  if (B.sea) return false;                                                // ya nada sola
  const v = smooth((a - out) / CLIMB); emerge(c, m, B, 1);
  c.x += (m.x + N[3] - c.x) * v; c.y += (m.y + N[4] - c.y) * v; c.z = Math.max(0, c.z + ((m.z ?? 0) + N[5] - c.z) * v);
  if (a === out + CLIMB - 1 && (m.vf ?? 0) > 0.15) fed(c, 0.06);          // la primera mamada
  return true;
}
export const laborText = (c, tick) => (c.lab && c.lab[3] ? (c.lab[2] < c.lab[1] ? (c.lab[2] ? c.lab[2] === 1 ? 'pariendo: ya nació una cría y viene otra' : `pariendo: ya nacieron ${c.lab[2]} crías y viene otra` : 'de parto: empuja y descansa') : 'recién parida: huele y limpia a su cría') : arriving(c, tick) ? 'naciendo en este momento' : null);
export function laborThought(c, tick) {
  if (c.lab?.[3]) return c.lab[2] >= c.lab[1] ? '¡Ya está! Lo huelo para no olvidarme nunca de quién es.' : c.lab[2] ? 'Todavía viene otro… un esfuerzo más.' : 'Ya viene. Que nadie se me acerque ahora.';
  if (arriving(c, tick)) return tick < c.nb[0] + c.nb[1] ? '¡Me empujan! ¿Qué es toda esta luz?' : 'Siento el olor de mamá: voy para ahí.';
  return null;
}

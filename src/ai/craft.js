// Las mañas: cada uno cambia su forma de cazar o de escapar según cómo le fue a él.
// · Lleva la cuenta, por cada presa y por cada cazador, de qué probó y cómo le salió. Lo que sale bien se repite; lo que
//   sale mal se cambia (así aprenden de verdad: ganar y repetir, perder y cambiar).
// · También entiende por qué le fue mal: si lo vieron venir, la próxima se acerca más o llega por atrás; si se cansó
//   corriendo, sale de más cerca; si lo agarraron desprevenido, la próxima corre antes; si lo alcanzaron corriendo derecho,
//   prueba a quebrar o a meterse entre las matas.
// · Con una presa nueva arranca por lo que ya le sirve con las otras. Las crías heredan parte de lo que sabe la madre.
// Ninguna forma da ventaja por sí sola: cada una cambia lo que hace el cuerpo (ai/craft-moves.js) y el mundo dice si sirvió.
// Se guarda en learn.way, al lado de los miedos (ai/learning.js), con la partida.
import { kindsName } from './learning.js';

const PRIOR = 2;                                                         // cuánto pesa lo que trae de antes, en intentos
const START = { own: 0.35, near: 0.27, far: 0.24, back: 0.27, wing: 0.3, early: 0.27, dodge: 0.27, cover: 0.27 };
const HINT = {                                                           // qué le hace pensar cada fracaso
  seen: { near: 0.1, back: 0.14, far: 0.03 }, ran: { near: 0.14, back: 0.08, far: -0.12 }, hurt: { back: 0.16 },
  late: { early: 0.14, cover: 0.05 }, caught: { dodge: 0.13, cover: 0.12, early: 0.04 }, saw: { early: 0.06, cover: 0.03 },
};
const r2 = v => Math.round(v * 100) / 100;
const book = (b, side) => (((b.learn ??= { fear: {}, hunt: {} }).way ??= {})[side] ??= {});

export const wayOf = (b, side, kind) => b?.learn?.way?.[side]?.[kind]?.now ?? 'own';
// Cuánto confía en una forma: lo que le pasó con ese animal, lo que le pasó con los otros y lo que se le ocurre.
function trust(all, kind, way) {
  const R = all[kind], t = R?.t?.[way]; let n = 0, ok = 0;
  for (const k in all) if (k !== kind) { const q = all[k].t?.[way]; if (q) { n += q[0]; ok += q[1]; } }
  const base = START[way] + (n ? (ok / n - START[way]) * 0.5 * n / (n + 2) : 0);
  return ((t?.[1] ?? 0) + base * PRIOR) / ((t?.[0] ?? 0) + PRIOR) + (R?.h?.[way] ?? 0) / (1 + (t?.[0] ?? 0));
}
// Le pasó algo: ok va de 0 (mal) a 1 (bien); way, lo que había probado (null: no lo vivió, lo vio); can, lo que su cuerpo
// puede hacer. El curioso prueba cosas nuevas antes. Devuelve true si desde ahora va a hacer otra cosa.
export function learnWay(b, side, kind, way, ok, why, can, tick, rng, curious = 0.5) {
  if (!b || !kind) return false;
  const all = book(b, side), R = (all[kind] ??= { now: 'own', t: {} });
  if (way) {
    const t = (R.t[way] ??= [0, 0]); t[0]++; t[1] = r2(t[1] + ok);
    if (t[0] > 12) { t[0] = 6; t[1] = r2(t[1] / 2); }                    // lo de hace mucho pesa menos: si el otro cambia, él también
  }
  if (ok < 0.5 && HINT[why]) { const h = (R.h ??= {}); for (const k in HINT[why]) if (can.includes(k)) h[k] = r2(Math.max(-0.3, Math.min(0.3, (h[k] ?? 0) + HINT[why][k]))); }
  const old = R.now; let best = can.includes(old) ? old : 'own', bs = trust(all, kind, best) + 0.03;   // no cambia por una pavada
  for (const k of can) { const s = trust(all, kind, k) + (rng() - 0.5) * 0.12 * curious; if (k !== best && s > bs) { best = k; bs = s; } }
  R.now = best;
  if (best === old) return false;
  b.learn.way.last = { side, kind, at: tick };
  return true;
}
// La cría arranca con parte de lo que sabe su madre (lo que la madre probó de verdad).
export function teachWays(child, mom) {
  const W = mom?.learn?.way; if (!W) return;
  for (const side of ['hunt', 'run']) for (const [k, R] of Object.entries(W[side] ?? {})) {
    const t = {}; let some = false;
    for (const [q, [n, ok]] of Object.entries(R.t)) if (n >= 2) { t[q] = [r2(n / 3), r2(ok / 3)]; some = true; }
    if (some) book(child, side)[k] = { now: R.now, t, mom: 1 };
  }
}

const SAYS = {
  near: k => `a acercarse más a ${kindsName(k)} antes de correr`, far: k => `a salir corriendo de más lejos a ${kindsName(k)}`,
  back: k => `a llegarle por atrás a ${kindsName(k)}`, wing: k => `a buscar a ${kindsName(k)} volando bajo`,
  early: k => `a escapar antes de que se le acerquen ${kindsName(k)}`, dodge: k => `a esquivar a ${kindsName(k)} con quiebres`,
  cover: k => `a esconderse de ${kindsName(k)} entre las matas`,
};
const NEXT = {
  near: 'La próxima me acerco más antes de correr.', far: 'La próxima salgo a correr de más lejos.', back: 'La próxima doy la vuelta y le llego por atrás.', wing: 'Esperar en la rama no me rinde: salgo a buscar volando bajo.',
  early: 'La próxima no espero: corro apenas lo vea.', dodge: 'Corriendo derecho me alcanzan. La próxima quiebro para un lado y para el otro.', cover: 'La próxima me meto entre las matas y me quedo quieto.', own: 'Eso no me sirvió. Vuelvo a hacerlo como antes.',
};
// Para la ficha: las mañas que tiene ahora, hasta dos.
export function waysText(b) {
  const out = [];
  for (const side of ['run', 'hunt']) for (const [k, R] of Object.entries(b?.learn?.way?.[side] ?? {})) if (R.now !== 'own' && SAYS[R.now]) {
    const t = R.t[R.now], n = Math.round(t?.[0] ?? 0), ok = Math.round(t?.[1] ?? 0);
    out.push([n, `aprendió ${SAYS[R.now](k)}${R.mom && n < 2 ? ' (de su madre)' : !n ? ' (todavía no lo probó)' : ok ? ` (le salió ${ok} de ${n})` : ' (por ahora no le salió)'}`]);
  }
  return out.sort((a, c) => c[0] - a[0]).slice(0, 2).map(q => q[1]);
}
// Lo que piensa un rato después de cambiar de idea.
export function wayThought(b, tick) {
  const l = b?.learn?.way?.last;
  return l && tick - l.at < 260 && tick >= l.at ? NEXT[wayOf(b, l.side, l.kind)] ?? '' : '';
}

// Los gestos de Aracne, sin el dibujo (aracne-body.js): va aparte para que rig.js lo lea sin traer el cuerpo entero.
import { tickNow } from '../ai/mind.js';

export const ARACNE_MODE = { lunge: 'bite', threat: 'roar', spit: 'alert', wrap: 'wrap', spin: 'spin', wait: 'wait', feed: 'eat', writhe: 'writhe', smash: 'bite' };
// Qué se la ve haciendo (rig.js).
export function aracneAct(j, moving) {
  switch (j?.type) {
    case 'Morph': case 'AracneThreat': case 'AracneWeave': return j.act ?? (moving ? null : 'idle');
    case 'AracneHunt': case 'AracneFeed': return j.act ?? (j.near && !moving ? 'threat' : null);
    case 'Rampage': return j.close && !moving ? 'smash' : null;
    case 'Arena': { if (j.act) return j.act; if (moving) return null; const u = tickNow() - (j.hitAt ?? -99); return u > -7 && u < 9 ? 'lunge' : u < 60 ? 'threat' : null; }   // el simulador de peleas (world/arena-kin.js)
    case 'AracneWait': case 'MutantRest': return moving ? null : 'wait';
  }
  return undefined;
}
// act, tarea, tamaño, segundos. reach: dónde pone cada una de las ocho patas (null: donde pisa). El orden es el de aracne-body.js: de atrás para adelante, primero la del otro lado.
const legs = (k, far, near, far2, near2) => [null, null, null, null, far2 ?? null, near2 ?? null, far, near].map(v => v && [v[0] * k, v[1] * k]);
export function aracneMotion(act, j, k, t, q = 0) {
  const now = tickNow(), s = Math.sin(t * 9 + q);
  if (act === 'lunge' || act === 'smash') {                               // las patas de adelante arriba y los colmillos abiertos; después se tira encima
    const next = j?.next ?? now, u = now - (j?.hitAt ?? -99), hit = u >= 0 && u < 9;
    return hit ? { gape: 0.25, reach: legs(k, [21, -5 - u * 0.2], [20, -2.5]), pose: { h: 1.04, f: 0.78, dx: [1.5, 4.5], head: [3.6 * k, 1.8 * k], snout: 0.25 } } : { gape: next - now < 4 ? 1 : 0.8, reach: legs(k, [17, -27], [20, -23]), pose: { h: 0.8, f: 1.3, dx: [-1, -1.5], head: [2.4 * k, -0.8 * k], snout: -0.4 } };
  }
  if (act === 'threat') return { gape: 0.7 + 0.3 * Math.round(Math.sin(t * 6)), reach: legs(k, [13 + s * 0.5, -31], [20 + s * 0.6, -27], [22, -17 - s * 0.4], [24, -12 + s * 0.4]) };   // como las de verdad: parada en las de atrás, con las cuatro de adelante arriba
  if (act === 'spit') return { gape: 1, reach: legs(k, [20, -13], [22, -10]) };
  if (act === 'wrap') { const a = t * 10; return { gape: 0.1, reach: legs(k, [13 + Math.cos(a) * 2.4, -5 + Math.sin(a) * 3], [13 + Math.cos(a + 3.1) * 2.4, -4 + Math.sin(a + 3.1) * 3], [10.5 + Math.cos(a + 1.6) * 1.8, -4 + Math.sin(a + 1.6) * 2.4], [10 + Math.cos(a + 4.7) * 1.8, -3 + Math.sin(a + 4.7) * 2.4]) }; }   // da vueltas al bulto con las patas
  if (act === 'spin') { const a = t * 7; return { gape: 0, reach: [[(-11 + Math.cos(a) * 1.6) * k, (-4 + Math.sin(a) * 2) * k], [(-11.5 + Math.cos(a + 3.1) * 1.6) * k, (-3 + Math.sin(a + 3.1) * 2) * k], null, null, null, null, null, null] }; }   // las de atrás sacan el hilo
  if (act === 'wait') { const f = Math.sin(t * 0.9 + q * 7) > 0.86 ? s * 0.6 : 0; return { gape: 0, reach: legs(k, [26, -0.4], [28, -0.3 + f]) }; }   // las de adelante estiradas sobre los hilos
  if (act === 'feed') return { gape: 0.3 + 0.3 * Math.round(Math.sin(t * 5)), reach: legs(k, [16, -3], [15, -1.5]) };
  if (act === 'writhe') return { gape: s > 0 ? 0.9 : 0.2, reach: legs(k, [12 + s * 3, -14 - s * 5], [14 - s * 3, -9 + s * 6]) };
  return null;
}
// En el agua se levanta para esto (beasts.js).
export const ARACNE_RISES = new Set(['lunge', 'threat', 'spit', 'smash']);

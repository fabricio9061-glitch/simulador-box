// Quién acaba de recibir un golpe, de quién y de qué lado le vino. Lo anotan los que pegan (ai/struck.js, melee.js: jolt, arena.js) y lo lee el dibujo
// (render/gestures.js: takeBlow) para que el cuerpo acuse el golpe. No va en la criatura ni se guarda con la partida: es solo lo que se ve.
export const HURT = 13;                                                   // cuántos ticks le dura
let N = [];                                                               // los golpes nuevos, para el que quiera sujetar al que acaba de recibirlo (clinch.js)
export function news() { const L = N; N = []; return L; }
const F = new Map(), key = x => (typeof x === 'number' ? x : x?.e);
// x: el que lo recibió · by: el que pegó (los dos: su número o la criatura) · q: dónde estaba el que pegó
export function felt(x, by, q, tick) {
  const k = key(x), old = F.get(k); if (k == null || !q) return; if (N.length < 200) N.push({ k, by: key(by), at: tick });
  if (old && tick >= old.at && tick - old.at < 4) return;                 // le pegan entre varios: termina de acusar uno y después el otro
  if (F.size > 300) for (const [n, v] of F) if (!(tick >= v.at && tick - v.at < HURT)) F.delete(n);
  F.set(k, { at: tick, by: key(by), x: q.x, y: q.y });
}
export function feltOf(x, now) { const f = F.get(key(x)), u = f ? now - f.at : -1; return u >= 0 && u < HURT ? { ...f, u } : null; }

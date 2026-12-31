// Perder de vista a la presa. El cazador no sabe dónde está: sabe dónde la vio (o la oyó) por última vez y para dónde iba.
// Mientras la ve o la oye, la persigue. Si algo se la tapa, va hasta donde la vio y unos pasos más para el lado en que corría;
// ahí la busca con la nariz (la gente, por las huellas) y, si no hay rastro, da unas vueltas alrededor. Puede equivocarse de
// lado. Recién cuando la buscó varias veces y no aparece la da por perdida: el valiente insiste más. Así buscan los de verdad.
//   S (en la tarea): { x, y: última posición conocida; vx, vy: para dónde iba; at: cuándo; on: la tiene ahora; gx, gy: a dónde va; n: vueltas }
import { nextScent, NOSE } from './smell.js';
import { cover, inView, tallC, tallOf } from '../world/view.js';
import { hearRange, noiseOf } from './mind.js';
import { hearC, sightC } from '../world/critter-mind.js';

const CALM = { x: 0, y: 0, s: 0 }, CLOSE = 1.8, GUESS = 4;
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export const newSeek = (x, y, tick) => ({ x, y, vx: 0, vy: 0, at: tick, on: true, gx: null, gy: 0, n: 0, till: 0 });

// La tiene: se acuerda de dónde está y para dónde va.
export function spot(S, x, y, tick) {
  const dt = tick - S.at;
  if (dt > 0 && dt < 40) { S.vx = (x - S.x) / dt; S.vy = (y - S.y) / dt; } else if (dt) S.vx = S.vy = 0;
  S.x = x; S.y = y; S.at = tick; S.on = true; S.gx = null; S.n = 0;
}
// ¿El animal grande (o la persona) e sigue teniendo a t? r: hasta dónde ve al que ya persigue.
export function holds(w, e, t, d, r) {
  if (d < CLOSE || d <= hearRange(w, e, noiseOf(w, t))) return true;
  if (d > r) return false;
  const j = w.get(t, 'Brain')?.job; if (j?.type === 'Flee' && j.bush === 'in') return false;   // quieta entre las matas (ai/craft-moves.js): hay que ir a buscarla
  const p = w.get(e, 'Position'), q = w.get(t, 'Position');
  return inView(cover(p.x, p.y, q.x, q.y, tallOf(w, e, true), tallOf(w, t)), d, r);
}
// Lo mismo para una criatura (jaguar, oso polar). c: la presa, si es criatura; t: si es animal grande o persona.
export function holdsC(w, o, c, t, x, y, d, night, far = 0) {
  if (d < CLOSE || d <= hearC(o, t != null ? noiseOf(w, t) : c.v > 0.03 ? 4 : 1.2)) return true;
  const r = Math.max(far, sightC(o, night) * 1.7);
  return d <= r && inView(cover(o.x, o.y, x, y, tallC({ k: o.k, z: o.z }), t != null ? tallOf(w, t) : tallC(c)), d, r);
}

// No la tiene: a dónde va ahora. me: dónde está parado; id: de quién es el olor; bold: su coraje. Devuelve el punto, o null si la dio por perdida.
export function whereNow(grid, S, me, id, kind, tick, rng, bold, ok) {
  if (S.on) {                                                            // recién se le perdió
    S.on = false; S.n = 0; S.how = null; count(grid, 'perdioDeVista');
    const v = Math.hypot(S.vx, S.vy), k = v > 0.004 ? Math.min(GUESS / v, 45) : 0;
    set(S, S.x, S.y, tick, me); S.ax = S.x + S.vx * k; S.ay = S.y + S.vy * k;
    return S;
  }
  if (Math.hypot(S.gx - me.x, S.gy - me.y) > 1.2 && tick < S.till) return S;
  const nx = nextScent(grid, me.x, me.y, { id, at: S.at }, NOSE[kind] ?? 5, tick, grid.wind ?? CALM);   // la huella siguiente, más nueva
  if (nx && nx.at > S.at) { S.x = nx.x; S.y = nx.y; S.at = nx.at; S.ax = null; S.n = Math.max(0, S.n - 1); S.how = 'rastro'; return set(S, nx.x, nx.y, tick, me); }
  if (S.ax != null) { const x = S.ax, y = S.ay; S.ax = null; S.how = 'busca'; if (ok(x, y)) return set(S, x, y, tick, me); }
  if (++S.n > 3 + Math.round(3 * bold)) { count(grid, 'laDioPorPerdida'); return null; }
  S.how = 'busca';
  for (let k = 0; k < 8; k++) {
    const a = rng() * Math.PI * 2, r = 2 + rng() * (1.5 + S.n), x = S.x + Math.cos(a) * r, y = S.y + Math.sin(a) * r;
    if (ok(x, y)) return set(S, x, y, tick, me);
  }
  return set(S, S.x, S.y, tick, me);
}
function set(S, x, y, tick, me) { S.gx = x; S.gy = y; S.till = tick + 60 + Math.ceil(Math.hypot(x - me.x, y - me.y) * 45); S.moved = true; return S; }
export const seekText = S => S.how === 'rastro' ? 'La perdió de vista: sigue su rastro' : S.how === 'busca' ? 'La perdió de vista: la busca alrededor' : 'La perdió de vista: va a donde la vio';

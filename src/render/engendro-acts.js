// Los gestos del Engendro, sin el dibujo (engendro-body.js): va aparte para que rig.js lo lea sin traer el cuerpo entero.
import { tickNow } from '../ai/mind.js';

export const ENGENDRO_MODE = { smash: 'smash', sweep: 'smash', hurl: 'hurl', stoop: 'stoop', roar: 'roar', ache: 'ache', look: 'look', gaze: 'gaze', writhe: 'writhe', guard: 'guard', feast: 'eat', uproot: 'stoop' };
// Qué se lo ve haciendo (rig.js).
export function engendroAct(j, moving) {
  const T = tickNow(), hit = j && (j.next != null && j.next - T < 12 || T - (j.hitAt ?? -99) < 10);
  switch (j?.type) {
    case 'Morph': case 'EngRoar': case 'EngThrow': case 'EngClub': return j.act ?? (moving ? null : 'idle');
    case 'EngAche': return moving ? null : 'ache';
    case 'EngHome': return moving ? null : j.act ?? 'gaze';
    case 'EngFeed': return moving || !j.eating ? null : 'feast';
    case 'Savage': case 'MutantSwim': return hit ? (j.hits ?? 0) % 3 === 2 ? 'sweep' : 'smash' : moving || !j.near ? undefined : 'guard';
    case 'Rampage': return j.close && !moving ? 'smash' : null;
    case 'Arena': { if (j.act) return j.act; if (moving) return null; const u = T - (j.hitAt ?? -99); return u > -12 && u < 10 ? (j.hits ?? 0) % 3 === 2 ? 'sweep' : 'smash' : u < 60 ? 'guard' : null; }   // el simulador de peleas (world/arena-kin.js)
  }
  return undefined;
}
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// act, tarea, tamaño, segundos. reach: [la pierna lejana, la cercana, el brazo flaco, el enorme]; null: donde le toca por la postura. stick: hacia dónde apunta el árbol que lleva, si lleva uno (Brain.eth.club).
export function engendroMotion(act, j, k, t, q, going, run, alpha = 0, brain = null, foe = null) {
  const from = (B, dx, dy, a) => { const [x, y] = B.spine[3], p = [x + dx * k, Math.min(-1, y + dy * k)]; return a == null ? p : [...p, a]; };
  const club = (brain?.eth?.club ?? 0) > 0 && !brain?.asleep, W = (o, stick) => (club && !o.rock ? { ...o, stick } : o), r = Math.sin(t * 1.5 + q * 6) * 0.5;
  if (going) return W({ reach: B => { const s = Math.sin(B.ph * Math.PI * 2), w = run ? 8 : 4.4; return [null, null, from(B, 14 + s * 1.4, 5), club ? from(B, 7 - s * 2, 15 - Math.abs(s) * 2) : from(B, 4 - s * w, 27 - Math.abs(s) * (run ? 3.4 : 2))]; } }, run ? -0.9 : -1.15);   // el brazo grande le cuelga y lo arrastra; con el árbol, lo lleva al hombro
  const now = tickNow() + alpha, u = now - (j?.hitAt ?? -99), hit = u >= 0 && u < 10, wait = (j?.next ?? now) - now, s = Math.sin(t * 5 + q * 6), low = Math.min(22, Math.max(4, 36 - (foe?.tall ?? 20) * 0.7));
  if (act === 'smash') { const b = hit ? 0 : soft(1 - wait / 11), H = hit ? [lerp(17, 10, u / 9), lerp(low, 22, u / 9)] : [lerp(12, -6, b), lerp(10, -15, b)]; return W({ gape: hit ? 0.95 : 0.55, pose: { dx: [-1.6, hit ? 8 : 0.6], f: hit ? 0.86 : 1.02 }, strike: 3, reach: B => [null, null, from(B, 9, hit ? 10 : 2), from(B, ...H, hit ? 1.1 : -1.9)] }, hit ? lerp(0.35, 0.8, u / 9) : lerp(-0.5, -2.7, b)); }   // levanta el puño por encima de la cabeza y lo deja caer con todo el peso
  if (act === 'sweep') { const b = hit ? 0 : soft(1 - wait / 11), H = hit ? [lerp(6, 19, u / 4), lerp(14, 6, u / 5)] : [lerp(8, -14, b), lerp(12, 8, b)]; return W({ gape: hit ? 0.9 : 0.4, pose: { dx: [-1.6, hit ? 8.4 : 1] }, strike: 3, reach: B => [null, null, from(B, 8, 6), from(B, ...H, hit ? 0 : 2.4)] }, hit ? lerp(0.9, -0.35, u / 5) : lerp(0.4, 2.5, b)); }   // de revés, a la altura de la cintura
  if (act === 'hurl') { const v = now - (j?.letGo ?? 1e9), b = v < 0 ? soft((v + 14) / 8) : 1 - soft(v / 3), H = v < 0 ? [lerp(8, -9, b), lerp(6, -15, b)] : v < 8 ? [lerp(18, -9, b), lerp(-2, -15, b)] : [lerp(18, 8, (v - 8) / 6), lerp(-2, 22, (v - 8) / 6)]; return { rock: v < 0, strike: 3, gape: v > -3 && v < 7 ? 0.8 : 0.2, pose: { dx: [-1.4, v < 0 ? lerp(3, -3, b) : 7] }, reach: B => [null, null, from(B, 10, 2), from(B, ...H, v < 0 ? -1.6 : 0.2)] }; }
  if (act === 'stoop') return { rock: (j?.t ?? 0) > 8, gape: 0.2, reach: B => [null, null, from(B, 8, 9), [B.spine[3][0] + 9 * k, -3 * k]] };
  if (act === 'uproot') { const v = Math.sin(t * 9); return { gape: 0.6 + v * 0.2, pose: { f: 0.68 + v * 0.03 }, reach: B => [null, null, from(B, 10, 8 + v), from(B, 13, 11 + v)] }; }
  if (act === 'roar') return W({ gape: 0.85 + Math.sin(t * 9) * 0.1, reach: B => [null, null, from(B, 8, 6), from(B, -9, 16 + s)] }, 2.4);
  if (act === 'look') return { gape: 0.15, reach: B => [null, null, from(B, 10, 5 + r), from(B, 15, 5 + r, -0.9)] };   // se mira las manos
  if (act === 'ache' || act === 'writhe') return { gape: s > 0 ? 0.85 : 0.2, reach: B => [null, null, [B.head[0] + 2 * k, B.head[1] - 3 * k + s], [B.head[0] - 3 * k, B.head[1] - 6 * k + s]] };   // se agarra la cabeza
  if (act === 'gaze') return { gape: 0.1, reach: B => [null, null, from(B, 16.5, 0.5 + r), from(B, 3, 28 + r)] };                 // estira la mano chica hacia la puerta
  if (act === 'feast') { const v = ((t * 0.55 + q) % 1 + 1) % 1, m = soft(v < 0.35 ? v / 0.35 : v < 0.7 ? 1 : 1 - (v - 0.7) / 0.3); return { gape: m > 0.85 ? 0.3 + 0.4 * Math.max(0, Math.sin(t * 11)) : 0.1, reach: B => [null, null, from(B, 10, 10), [lerp(B.spine[3][0] + 13 * k, B.head[0] + 5 * k, m), lerp(-3 * k, B.head[1] + 6 * k, m)]] }; }   // a manos llenas
  if (act === 'guard') return W({ gape: s > -0.3 ? 0.6 : 0.3, reach: B => [null, null, from(B, 10 + s * 0.6, 4), from(B, 13 - s * 0.7, 10)] }, -0.8);
  if (act === 'idle' || act === 'alert' || act === 'stare' || act === 'hes' || act === 'air' || act === 'sniff' || act === 'track') return W({ reach: B => [null, null, from(B, 14.5, 5 + r), club ? from(B, 7, 16 + r) : from(B, 4, 28 + r)] }, -1.1);
  return null;
}
// En el agua se levanta para esto (beasts.js).
export const ENGENDRO_RISES = new Set(['smash', 'sweep', 'roar', 'guard']);

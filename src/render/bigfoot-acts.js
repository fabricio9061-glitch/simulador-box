// Lo que hace Pie Grande con el cuerpo según su tarea (ai/bigfoot.js): qué postura toma y adónde van las manos. Las posturas y el dibujo: bigfoot-body.js.
// Va aparte, y no importa nada que dibuje, porque rig.js lo necesita antes de que el dibujo esté listo.
import { KNOCK_EVERY as KNOCK } from '../data/bigfoot.js?v=717';
import { tickNow } from '../ai/mind.js';

const PI = Math.PI;
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

export const BIGFOOT_MODE = { bpeek: 'peek', bhide: 'hide', bsquat: 'squat', bmunch: 'sit', bsit: 'sit', bpick: 'reachup', bknock: 'knock', bthrow: 'throw', bhowl: 'howl', bloom: 'loom', bsmash: 'smash', bguard: 'guard', breel: 'reel', bsniff: 'sniff', bfish: 'tear', bcreep: 'stalk' };
const HIT = 7, WIND = 9;
const blow = j => { const T = tickNow(), u = T - (j?.hitAt ?? -99), v = T - (j?.next ?? 1e12); return u >= 0 && u < HIT ? u : v > -WIND && v < 3 ? Math.min(0, v) : null; };
// Cómo se lo ve haciendo cada cosa (rig.js).
export function bigfootAct(j, moving, brain) {
  const T = tickNow();
  if (!moving && brain?.reel != null && T >= brain.reel && T - brain.reel < 6 && blow(j) == null) return 'breel';
  if (!moving && brain?.fight?.role === 'def' && T >= brain.fight.at && T - brain.fight.at < 6) return 'bsmash';
  switch (j?.type) {
    case 'BfHide': return moving ? (j.creep ? 'bcreep' : null) : j.low ? 'bhide' : 'bpeek';
    case 'BfLeave': return moving ? null : 'bhide';
    case 'BfWatch': return moving ? 'bcreep' : 'bpeek';
    case 'BfKnock': return moving ? null : 'bknock';
    case 'BfThrow': return moving ? null : j.stoop ? 'bsquat' : 'bthrow';
    case 'BfHowl': return moving ? null : j.up ? 'bhowl' : 'bsniff';
    case 'BfForage': return moving ? null : j.sat ? 'bmunch' : 'bpick';
    case 'BfFish': return moving ? null : j.sat ? 'bmunch' : 'bfish';
    case 'BfNet': return moving ? (j.took ? null : 'bcreep') : j.sat ? 'bmunch' : 'bfish';
    case 'BfRest': return moving ? null : 'bsit';
    case 'EatBerries': return moving ? null : j.high ? 'bpick' : 'bsquat';
    case 'Threaten': return moving ? null : (j.t ?? 0) % 120 < 60 ? 'bloom' : 'bhowl';
    case 'Charge': case 'Frenzy': case 'Protect': case 'Arena': case 'Zombie': return moving ? null : blow(j) != null ? 'bsmash' : 'bguard';
    case 'Retreat': return moving ? null : 'bguard';
    case 'Investigate': return moving ? null : 'bsniff';
  }
  return undefined;
}
// Las manos: [la pierna lejana, la cercana, la mano lejana, la cercana]. B.ph es el paso: los brazos van al revés que las piernas.
export function bigfootMotion(act, j, k, t, q, going, run, foe, alpha) {
  const from = (B, dx, dy, a) => { const [x, y] = B.spine[3]; return a == null ? [x + dx * k, Math.min(-1, y + dy * k)] : [x + dx * k, Math.min(-1, y + dy * k), a]; };
  const breathe = Math.sin(t * 1.7 + q * 6) * 0.35, hang = B => [null, null, from(B, 1.6, 14.6 + breathe), from(B, -0.2, 14.8 + breathe)];
  if (going) {                                                            // andando: los brazos se hamacan, largos y sueltos
    return { reach: B => { const s = Math.sin(B.ph * PI * 2), w = act === 'bcreep' ? 2.2 : run ? 8.4 : 6.2, lift = v => (run ? 9.6 : 14.2) - Math.abs(v) * (run ? 1.4 : 1.7); return [null, null, from(B, 1.4 + s * w, lift(s)), from(B, 0.2 - s * w, lift(s))]; } };
  }
  const T = tickNow() + (alpha ?? 0);
  if (act === 'bknock') {                                                 // dos golpes secos con un palo, los dos brazos, y se queda escuchando
    const u = ((T - (j?.at0 ?? 0)) / KNOCK) % 1, on = !j?.listen, back = on ? (u < 0.62 ? soft(u / 0.62) : 1 - soft((u - 0.62) / 0.2)) : 0.15, h = [lerp(9.5, -7, back), lerp(4.6, 0.6, back)];
    return { gape: 0, stick: lerp(0.15, -2.2, back), pose: { dx: [-0.6, lerp(1.4, -2, back)] }, strike: 3, reach: B => [null, null, from(B, h[0] + 1.4, h[1] + 0.6), from(B, h[0], h[1])] };
  }
  if (act === 'bthrow') {                                                 // lleva la piedra atrás de la cabeza y la larga
    const u = T - (j?.letGo ?? 1e9), b = u < 0 ? soft((u + 14) / 9) : 1 - soft(u / 2.5), h = u < 0 ? [lerp(3, -9, b), lerp(4, -4.5, b)] : u < 7 ? [lerp(11, -9, b), lerp(-0.5, -4.5, b)] : [lerp(11, 1, (u - 7) / 6), lerp(-0.5, 14, (u - 7) / 6)];
    return { rock: u < 0, strike: 3, gape: u > -3 && u < 5 ? 0.4 : 0, pose: { dx: [-0.6, u < 0 ? lerp(0, -2.6, b) : 2.4] }, reach: B => [null, null, from(B, u < 0 ? 6 : 1, u < 0 ? 3 : 12), from(B, h[0], h[1], u < 0 ? -1.8 : 0.1)] };
  }
  if (act === 'bhowl') { const u = Math.sin(t * 7) * 0.12; return { gape: 0.85 + u, reach: B => [null, null, from(B, 4.4, 11.6), from(B, -3, 12.4)] }; }
  if (act === 'bloom') { const u = Math.sin(t * 4); return { gape: 0.5 + 0.3 * Math.max(0, Math.sin(t * 8)), reach: B => [null, null, from(B, 7.6, 6.5 + u), from(B, -6.4, 7.5 - u)] }; }
  if (act === 'bpick') { const u = ((t * 0.45 + q) % 1 + 1) % 1, m = soft(u < 0.4 ? 0 : u < 0.6 ? (u - 0.4) / 0.2 : u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2); return { hold: m > 0.1, gape: m > 0.9 ? 0.35 : 0, reach: B => [null, null, from(B, 6.4, -8.5 + Math.sin(t * 5) * 0.6), [lerp(B.spine[3][0] + 5.6 * k, B.head[0] + 3.4 * k, m), lerp(B.spine[3][1] - 7.4 * k, B.head[1] + 2.6 * k, m)]] }; }
  if (act === 'bmunch') { const u = ((t * 0.4 + q) % 1 + 1) % 1, m = soft(u < 0.3 ? u / 0.3 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3); return { hold: j?.food !== 'fish', fish: j?.food === 'fish', gape: m > 0.9 ? 0.2 + 0.25 * Math.sin(t * 9) : 0, reach: B => [null, null, from(B, 5.6, 8.6), [lerp(B.spine[3][0] + 6.4 * k, B.head[0] + 3.4 * k, m), lerp(B.spine[3][1] + 7.6 * k, B.head[1] + 2.8 * k, m)]] }; }
  if (act === 'bfish') { const u = Math.sin(t * 3.2 + q * 6), dip = T - (j?.hitAt ?? -99); return { reach: B => [null, null, from(B, 6 + u, 12), dip >= 0 && dip < 6 ? from(B, 10 - dip * 0.5, 13 - dip * 1.6) : from(B, 7.6 - u * 0.8, 11 + u * 0.5)] }; }
  if (act === 'bpeek') return { strike: null, reach: B => [null, null, from(B, 7, 1.5), from(B, 0.6, 13.6 + breathe)] };
  if (act === 'bhide') return { reach: B => [null, null, from(B, 5.6, 9), from(B, 3.4, 9.6)] };
  if (act === 'bsquat') { const u = Math.sin(t * 5 + q * 6); return { reach: B => [null, null, from(B, 6.6, 10), from(B, 6 + u, 11 - Math.max(0, u) * 2)] }; }
  if (act === 'bsit') return { reach: B => [null, null, from(B, 7, 8.4), from(B, 5.6, 9)] };
  if (act === 'bsmash') {                                                 // un manotazo de arriba para abajo, a la altura del otro
    const u = (blow(j) ?? 3) + (alpha ?? 0), low = Math.min(12, Math.max(-2, 25 - (foe?.tall ?? 20) * 0.7)), b = u < 0 ? soft((u + WIND) / 5) * (u > -2 ? 1 - soft((u + 2) / 2) : 1) : 0, h = u < 0 ? [lerp(11, -8, b), lerp(low, -5, b)] : [lerp(11, 6, u / HIT), lerp(low, 12, u / HIT)];
    return { gape: 0.85, strike: 3, pose: { dx: [-0.4, lerp(3.6, -2, b)], f: lerp(low > 6 ? 0.86 : 0.97, 1.03, b) }, reach: B => [null, null, from(B, 7, 4), from(B, h[0], h[1], Math.atan2(h[1], h[0]))] };
  }
  if (act === 'bguard') { const w = Math.sin(t * 4.4 + q * 6); return { gape: w > 0 ? 0.5 : 0.2, reach: B => [null, null, from(B, 9 + w, 2.4), from(B, 7.6 - w, 5.6)] }; }
  if (act === 'breel') return { gape: 1, reach: B => [null, null, from(B, 7, 1), from(B, 6, 3)] };
  if (act === 'idle' || act === 'alert' || act === 'stare' || act === 'hes' || act === 'air' || act === 'bsniff' || act === 'lick' || act === 'sniff') return { reach: hang };
  return null;
}

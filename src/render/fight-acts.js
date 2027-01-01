// Cómo pelean y cómo agarran a su presa el lobo, el oso, el elefante y los de cuernos o colmillos (el león: lion-acts.js; el gorila: gorilla-acts.js).
// Qué golpe tira cada uno lo decide su cabeza (ai/fight-moves.js) y queda anotado en su tarea; acá, adónde van la cabeza, las manos y el peso:
//   job.move  el golpe que prepara · job.next  cuándo llega · job.hitAt y job.did  cuándo llegó el último y cuál fue
// Cada golpe se ve venir y se descarga justo cuando llega. La cabeza no va a un lugar fijo: se estira hasta tocar al otro, esté donde esté.
//   Lobo: tarascón que entra y sale (nip), le aprieta el hocico y lo sacude (grip) · cazando, prendido de la pata de atrás (haunch), del hocico (nose) o de la garganta (gullet).
//   Oso: se para y baja el manotazo (maul), los dos parados y agarrados (wrestle), mordisco en el cuello (gnaw) · cazando, le echa las manos encima y le muerde la nuca (pin).
//   Oso polar: lo mismo que el oso, más la cabeza gacha al cargar (drive), las dos manos juntas de arriba (slam) y, cazando, se para, cae encima (lunge) y la aprieta contra el suelo (press).
//   Elefante: alto y con las orejas abiertas (tower), choca de frente (ram), empuja con los colmillos trabados (lock), los clava de abajo para arriba (gore).
//   Con cuernos: baja la cabeza y rasca el suelo (square), choca (ram), traba y empuja (lock), engancha para arriba (hook), se para y cae de golpe (crash: el chivo), patea con las manos (stomp: la cierva y el alce).
//   Con colmillos: mastica y eriza la crin (champ), tajo de costado para arriba (slash), se empujan paleta con paleta (lock).
import { tickNow } from '../ai/mind.js';

const IDS = ['wolf', 'bear', 'elephant', 'cow', 'sheep', 'goat', 'deer', 'moose', 'unicorn', 'boar', 'pig', 'cerdoli'];
export const FIGHTS = new Set(IDS);
const NAMES = ['bristle', 'nip', 'grip', 'spring', 'haunch', 'nose', 'gullet', 'loom', 'maul', 'wrestle', 'gnaw', 'pin', 'tower', 'gore', 'square', 'ram', 'lock', 'hook', 'crash', 'stomp', 'champ', 'slash', 'slam', 'drive', 'lunge', 'press'];
export const FIGHT_MODE = Object.fromEntries(NAMES.map(k => [k, k]));
export const STANDS_UP = new Set(['maul', 'wrestle', 'pin', 'crash', 'stomp', 'slam', 'lunge']);   // parados no entran en el cuadro de siempre
const MENACE = { wolf: 'bristle', bear: 'loom', elephant: 'tower', boar: 'champ', pig: 'champ', cerdoli: 'champ' };
const HOLDS = new Set(['spring', 'haunch', 'nose', 'gullet', 'pin']);
const BOTH = new Set(['wrestle', 'clinch', 'crunch']);
const PRE = 9, POST = { grip: 9, wrestle: 9, crash: 7 }, post = m => POST[m] ?? 6;
export const menaceOf = sp => MENACE[sp] ?? 'square';

// 'kick' es el gesto general de patear (gestures.js): la vaca tira la coz.
// Con qué pega cuando nadie se lo anotó: el que se da vuelta y se defiende, y los del simulador de peleas. n: distinto en cada golpe.
const WAYS = { wolf: ['nip', 'nip', 'grip'], bear: ['maul', 'maul', 'gnaw'], elephant: ['gore', 'ram', 'gore'], cow: ['hook', 'ram', 'kick'], sheep: ['ram'], goat: ['crash', 'ram', 'hook'], deer: ['hook', 'ram', 'hook'], moose: ['stomp', 'hook', 'stomp'], unicorn: ['hook', 'ram', 'hook', 'kick', 'nip'], boar: ['slash', 'slash', 'nip'], pig: ['nip', 'slash', 'nip'], cerdoli: ['slash', 'nip', 'slash'] };
export function wayOf(sp, sex, n) {
  if (sp === 'deer' && sex !== 'M') return 'stomp';                       // sin astas, a manotazos
  if (sp === 'moose' && sex !== 'M') return 'stomp';
  const L = WAYS[sp]; return L[Math.abs(Math.imul(Math.floor(n) ^ 0x5bd1, 2654435761)) % L.length];
}
// En qué momento del golpe está, en ticks: negativo mientras lo prepara, 0 cuando llega. null: ninguno a la vista.
// El oso polar y el jaguar no tienen tarea: lo suyo está en c.spo (ai/fight-moves.js: bout).
export function boutAt(j, T) {
  const u = T - (j.hitAt ?? -99), v = T - (j.next ?? 1e9);
  if (j.did && u > -3.6 && u < Math.min(BOTH.has(j.did) ? 9 : post(j.did), Math.max(3, (j.next ?? 1e9) - (j.hitAt ?? 0) - PRE + 2))) return [j.did, u];
  return j.move && v > -PRE && v < 4 ? [j.move, Math.min(0, v)] : null;
}
function blowAt(sp, j, T, sex) {
  if (sp === 'polar') return boutAt(j, T);
  const u = T - (j.hitAt ?? -99);
  if (j.type === 'Arena') {                                               // ahí el golpe se anota un poco antes de que llegue (world/arena.js)
    const m = wayOf(sp, sex, j.hitAt ?? 0); if (u > -5 && u < post(m)) return [m, u];
    const v = T - (j.next ?? 1e9) - 3; return v > -PRE && v < 0 ? [wayOf(sp, sex, (j.next ?? 0) + 3), v] : null;
  }
  const next = j.type === 'Hunt' ? j.nextBite : j.next, v = T - (next ?? 1e9), did = j.did ?? j.move;
  if (u >= 0 && did && u < Math.min(post(did), Math.max(3, (next ?? 1e9) - (j.hitAt ?? 0) - PRE + 2))) return [did, u];
  return j.move && !HOLDS.has(j.move) && v > -PRE && v < 4 ? [j.move, Math.min(0, v)] : null;
}
// Lo que se le ve hacer. undefined: no es cosa de una pelea; null: lo de siempre.
export function fightAct(sp, j, moving, brain, sex) {
  const T = tickNow(), f = brain?.fight;
  if (!moving && f?.role === 'def' && T >= f.at && T - f.at < 6 && !brain.asleep) return wayOf(sp, sex, f.at);   // se dio vuelta y le pegó al que lo atacaba (ai/fight.js)
  const blow = () => (moving ? null : blowAt(sp, j, T, sex)?.[0] ?? menaceOf(sp));
  switch (j?.type) {
    case 'Hunt':
      if (sp !== 'wolf' && sp !== 'bear') return undefined;
      if (j.grab && HOLDS.has(j.move)) return j.move;
      if (moving || j.eat || j.glare > T) return undefined;
      return j.did && T - (j.hitAt ?? -99) < 7 ? j.did : undefined;
    case 'Rut': return j.stage === 'back' || j.stage === 'run' ? j.stage === 'run' ? 'ram' : 'square' : moving ? null : j.hold === 'lock' && T < (j.lockTo ?? 0) ? 'lock' : blow();
    case 'BearDuel': return moving ? null : j.stage === 'fight' ? blow() : j.up ? 'rear' : 'loom';
    case 'Contest': return moving ? null : j.stage === 'fight' ? blow() : sp === 'bear' && j.up ? 'rear' : menaceOf(sp);
    case 'Threaten': return moving ? null : sp === 'bear' && (j.t ?? 0) % 110 > 70 ? 'rear' : menaceOf(sp);
    case 'Arena': return moving ? null : blowAt(sp, j, T, sex)?.[0] ?? (T - (j.hitAt ?? -99) < 50 ? menaceOf(sp) : null);
    case 'Charge': case 'Frenzy': case 'Zombie': if (!moving && T - (j.grip ?? -99) < 4) return blowAt(sp, j, T, sex)?.[0] ?? 'lock'; return blow();   // los jabalíes, trabados paleta con paleta entre tajo y tajo
    case 'Protect': return blow();
    case 'HornCharge': return moving ? null : j.stuck > 0 ? 'lock' : blow();   // (ai/unicorn.js)
    case 'StandGround': return j.kick > 26 || (j.close && j.kick < 7) ? 'stomp' : 'square';
  }
  return undefined;
}

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
function along(K, u) { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = (u - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, n) => mix(v, b[n + 1], k)); }
// Qué parte de la cabeza toca al otro: a cuántos puntos del centro de la cabeza está.
const TIP = { wolf: 5, bear: 4.6, polar: 4.8, cow: 3.6, sheep: 3.4, goat: 3.6, deer: 6.4, moose: 7.4, unicorn: 10, boar: 5, pig: 4.6, cerdoli: 4.8, elephant: 3.8 };
// La mano del oso, desde el hombro: [cuándo, adelante, abajo].
const PAW = [[-9, 4, 3], [-5.5, 1.5, -7], [-2.4, 6, -10], [0, 10.5, -1], [1.4, 10, 3], [3.5, 6, 7], [6, 3, 7]];
const PAW_LONG = [[-9, 4, 3], [-5.5, 0, -6], [-2.4, 0.5, -10], [0, 10.5, -1], [1.4, 10, 3], [3.5, 6, 7], [6, 3, 7]];   // el oso polar, de cuello largo, la levanta por atrás de la nuca: si no, le tapa la cara
const HOOVES = [[-9, 2, 7], [-5, 3.4, 1], [-2, 4.5, -2.5], [0, 10, 1.5], [1.4, 9, 6], [3.4, 4, 9], [6, 0, 11]];

// Lo que cambia de la postura en este momento: { pose, reach (las manos), flat (orejas), gape, strike (la mano que va delante de la cara), tilt (los cuernos siguen la cabeza), trunk, back }.
// P: las medidas de este animal · k: su tamaño · foe: { d: a cuántos puntos está el otro, half: su medio largo, kin: es de los suyos } · alpha: cuánto pasó desde el último tick.
export function fightMotion(act, sp, j, P, k, foe, t, alpha = 0, brain = null, sex = 'M', q = 0) {
  if (!FIGHT_MODE[act]) return null;
  const T = tickNow() + alpha, far = foe?.d ?? 34 * k, half = foe?.half ?? 14 * k, meet = foe?.kin ? far / 2 : Math.max(far * 0.45, far - half - 3 * k), f0 = brain?.fight;
  const b = j ? blowAt(sp, j, T, sex) : null, u = b && b[0] === act ? b[1] : f0?.role === 'def' && T - f0.at < 6 ? T - f0.at : act === 'stomp' && j?.kick != null ? (j.kick > 26 ? 34 - j.kick + alpha : alpha - j.kick) : 5;
  const nx = P.shX + P.neck[0], ny = f => -P.shH * f + P.neck[1];         // de dónde sale el cuello
  // Lleva la cabeza hasta X, y: primero estira el cuello y lo que falta lo pone el cuerpo. r: cuánto (0 nada, 1 hasta tocarlo).
  const to = (X, y, f, r = 1, rest = [2.6, 0], push = 5) => { const need = X - (TIP[sp] ?? 4) * k - nx, hx = clamp(need, 0.6 * k, 5 * k), dx = clamp(need - hx, -3 * k, push * k); return { f, head: [mix(rest[0] * k, hx, r), mix(rest[1] * k, y - ny(f), r)], dx: [dx * r * 0.7, dx * r] }; };
  const chest = (B, x, y) => [B.spine[3][0] + x * k, B.spine[3][1] + y * k], palm = (B, x, y) => [...chest(B, x, y), Math.atan2(y, x)];
  const low = y => Math.min(-P.headR - 0.6 * k, y), brow = -P.shH * 0.74;   // a qué altura chocan las frentes
  const hit = u >= -1.2 && u < 2.2, shake = Math.sin(t * 15);
  switch (act) {
    // ---- lobo ----
    case 'bristle': return { flat: false, bris: 1, gape: Math.sin(t * 6 + q * 6) > -0.4 ? 0.55 : 0.3, pose: { head: [(3.6 + Math.sin(t * 2.3 + q * 6) * 0.5) * k, -0.9 * k] } };
    case 'nip': {
      const pig = sp !== 'wolf', y = -P.shH * (pig ? 0.62 : 0.84);
      if (u < -2) return { flat: true, bris: 1, gape: 0.95, pose: { h: 0.86, f: 0.96, dx: [-1.6 * k, -2.2 * k], head: [2 * k, -1.6 * k], snout: 0 } };                     // se junta para saltar
      if (hit) return { flat: true, bris: 1, gape: u < 0 ? 1 : 0.1, pose: { h: 0.94, ...to(meet + 2 * k, y, 0.9, 1, [3, 0], 7), snout: 0.1 } };
      return { flat: true, bris: 1, gape: u < 4 ? 0.15 : 0.6, pose: { h: 0.9, f: 0.92, dx: [-0.6 * k, -1 * k], head: [(3 + (u < 4 ? shake * 0.9 : 0)) * k, -0.6 * k], snout: 0.15 } };   // y sale, con un tirón
    }
    case 'grip': {
      const on = clamp((u + 2) / 2, 0, 1), y = -P.shH * 0.78;
      return { flat: true, bris: 1, gape: on < 1 ? 1 : 0.2, pose: { h: 0.96, ...to(meet + 2.4 * k, y + (on === 1 ? shake * 0.9 * k : 0), 1.02, on, [2.4, -2.4], 7), snout: on < 1 ? -0.1 : 0.55 } };   // de arriba le agarra el hocico, aprieta y lo sacude
    }
    case 'spring': return { gape: 0.9, flat: true };
    case 'haunch': case 'nose': case 'gullet': {
      const tug = Math.max(0, Math.sin(t * 4.2 + q * 6)) ** 2, X = far - half + (act === 'haunch' ? 2.5 : 0) * k, y = act === 'haunch' ? -half * 0.72 : act === 'nose' ? -half * 0.86 : -half * 0.62;
      const f = act === 'gullet' ? 0.74 : 0.84, p = to(X + 2 * k, low(y) + shake * 0.35 * k, f, 1, [3, 0], 7);
      return { back: act !== 'haunch', flat: true, bris: 1, gape: 0.22, pose: { h: 0.8 - tug * 0.12, ...p, dx: [p.dx[0] - (1 + tug * 2.4) * k, p.dx[1] - tug * 1.2 * k], fx: [-1 * k, 3 * k], snout: act === 'gullet' ? -0.35 : act === 'nose' ? 0.1 : -0.05 } };   // clava las manos adelante y tira para atrás
    }
    // ---- oso ----
    case 'loom': { const s = Math.sin(t * 2.6 + q * 6); return { flat: true, gape: Math.sin(t * 5 + q * 4) > -0.2 ? 0.75 : 0.35, pose: { head: [(3.8 + s * 0.5) * k, (2.2 + Math.cos(t * 2.6 + q * 6) * 0.7) * k] } }; }   // la cabeza gacha, hamacándola
    case 'maul': {
      const long = sp === 'polar', [hx, hy] = along(long ? PAW_LONG : PAW, u), up = u < -1.6, lean = clamp((meet - P.shX - 11 * k) / k, -2, 5);
      return { flat: true, gape: u > -6 && u < 3 ? 0.9 : 0.5, strike: long && up ? null : 3, pose: up ? { f: 2.05, dx: [4 * k, -6 * k], fx: [4.5 * k, 0], head: [2 * k, -2.4 * k], snout: 0.05 } : u < 3 ? { f: 1.6, dx: [4 * k, (-1 + lean) * k], fx: [4.5 * k, 0], head: [3.4 * k, -1.4 * k], snout: 0.3 } : { f: 1.2, dx: [0, -1 * k], head: [3 * k, 0], snout: 0.2 },
        reach: u > 4.6 ? null : B => [null, null, chest(B, 5 + (up ? 0 : 2), up ? 1 : 3.5), palm(B, hx, hy)] };
    }
    case 'wrestle': {
      // Bien derechos y pecho con pecho, boca contra boca. El que acertó le muerde el cuello; el otro echa la cabeza para atrás.
      const up = clamp((u + PRE) / 3, 0, 1) * clamp((9 - u) / 3, 0, 1), w = Math.sin(t * 7), bite = u > -0.5 && u < 5 && brain?.reel !== j?.hitAt, X = clamp((meet - P.shX) / k - 7.5, -7, 3);
      return { flat: true, gape: bite ? 0.2 : 0.95, strike: 3, pose: { f: mix(1.1, 2.35, up), dx: [4 * up * k, (mix(0, X, up) + w * 0.6) * k], fx: [8 * up * k, 0], head: [((bite ? 5 : 2.4) + w * 0.4) * k, (bite ? 0.4 : -2.8) * k], snout: bite ? 0.45 : -0.05 },
        reach: up < 0.45 ? null : B => [null, null, palm(B, 8.5, -1 + w), palm(B, 7.5, 3.4 - w)] };   // abrazados: uno empuja y el otro cede
    }
    case 'gnaw': {
      if (u < -2.4) return { flat: true, gape: 1, pose: { h: 0.94, f: 1.08, dx: [-1 * k, -1.6 * k], head: [2 * k, -1.8 * k], snout: 0.05 } };
      if (u < 4) return { flat: true, gape: u < 0 ? 1 : 0.15, pose: { h: 0.96, ...to(meet + 3 * k, -P.shH * 1.02 + (u > 0 ? shake * k : 0), 1.02, 1, [3, 0], 6), snout: 0.4 } };
      return { flat: true, gape: 0.6 };
    }
    case 'pin': {
      const x = far - half, tall = half * 0.95, s = Math.sin(t * 5), n = Math.max(0, Math.sin(t * 3.1)), f = clamp(0.8 + tall / P.shH * 0.75, 0.9, 1.75);
      return { flat: true, gape: n > 0.6 ? 0.5 : 0.15, strike: 3, pose: { f, dx: [2 * k, clamp(x - P.shX - 2 * k, -4 * k, 3 * k)], head: [3.8 * k, -tall - 1.5 * k - ny(f) + n * 1.4 * k], snout: 0.65 },
        reach: () => [null, null, [x + 9 * k, -tall * 0.96, 0.35], [x + 6 * k, -tall * 0.6 + s * 0.5, 0.75]] };   // una mano por encima del lomo, la otra lo sujeta del costado
    }
    // ---- oso polar ----
    case 'drive': return { flat: true, gape: 0.55, pose: { h: 0.94, f: 0.86, head: [5 * k, 3.4 * k], snout: 0.1 } };                                      // carga con la cabeza gacha y las orejas para atrás
    case 'slam': {                                                        // se levanta y cae con las dos manos y todo el peso
      const up = u < -1.6, [hx, hy] = along(PAW_LONG, u), lean = clamp((meet - P.shX - 11 * k) / k, -2, 5);
      return { flat: true, gape: u < 2 ? 0.8 : 0.4, strike: up ? null : 3, pose: up ? { f: 1.95, dx: [3 * k, -5 * k], fx: [4 * k, 0], head: [2.6 * k, -1.2 * k], snout: 0.35 } : u < 3 ? { h: 0.96, f: 1.18, dx: [2 * k, (1 + lean) * k], fx: [2 * k, 0], head: [4 * k, 0.6 * k], snout: 0.45 } : { f: 1, head: [3.4 * k, 1 * k], snout: 0.3 },
        reach: u > 4.6 ? null : B => [null, null, palm(B, hx + 1, hy + 1), palm(B, hx, hy)] };
    }
    case 'lunge': {                                                       // u: de 0 a 1, cuánto le falta para caerle encima
      const n = j.u, up = Math.sin(Math.min(1, n * 1.15) * Math.PI), [hx, hy] = n < 0.6 ? [mix(5, 0.5, n / 0.6), mix(2, -9, n / 0.6)] : [mix(0.5, 11, (n - 0.6) / 0.4), mix(-9, 6, (n - 0.6) / 0.4)];
      return { flat: true, gape: 0.8, strike: n < 0.75 ? null : 3, pose: { h: 1, f: mix(1, 1.75, up), dx: [2 * up * k, -3 * up * k], head: [3.6 * k, 0], snout: mix(0.1, 0.6, n) }, reach: B => [null, null, palm(B, hx + 1, hy + 1), palm(B, hx, hy)] };
    }
    case 'press': {                                                       // las manos apretándola contra el suelo, los dientes en la nuca, y el tirón
      const tug = Math.max(0, Math.sin(t * 5)) ** 3, w = Math.max(0, Math.sin(t * 5 + 1)) * 0.7;
      return { flat: true, gape: 0.12, strike: 3, pose: { h: 1, f: 0.92, dx: [-1 * k, (0.5 - tug * 1.6) * k], fx: [-1.5 * k, 0], head: [(4.6 - tug * 1.4) * k, 5 * k + (shake * 0.6 - tug * 1.4) * k], snout: 0.9 },
        reach: B => [null, null, [B.spine[3][0] + 6.5 * k, -3.2 * k + w, 0.9], [B.spine[3][0] + 4.5 * k, -2.4 * k - w, 1]] };
    }
    // ---- elefante ----
    case 'tower': { const s = Math.sin(t * 1.9 + q * 6), kick = Math.max(0, Math.sin(t * 3.1 + q * 9)); return { gape: 0.25, ear: 0.85 + 0.15 * Math.sin(t * 9), trunk: s > 0.55 ? 'call' : 'hang', pose: { head: [(2 + s * 0.3) * k, -2.4 * k] }, reach: kick > 0.05 ? B => [null, null, null, [B.legs[3].x + (kick * 2.2 - 0.8) * k, -kick * 1.3 * k]] : null }; }   // alto, las orejas a golpes, pateando tierra
    case 'gore': {
      if (u < -2.5) return { gape: 0.3, ear: 1, trunk: 'curl', pose: { f: 0.95, dx: [-0.6 * k, -0.8 * k], head: [2.4 * k, 1.6 * k] } };                      // baja los colmillos
      if (u < 2.4) { const p = to(meet + 1 * k, -P.shH * 1.02 + clamp(u, -2, 1) * -1.1 * k, 1.03, 1, [2.4, 1], 4); return { gape: 0.5, ear: 1, trunk: 'curl', pose: p }; }   // y los sube con todo el peso
      return { gape: 0.3, ear: 0.9, trunk: 'curl', pose: { head: [2.2 * k, -0.6 * k] } };
    }
    // ---- cuernos y colmillos ----
    case 'square': {
      const s = Math.sin(t * 1.5 + q * 6), rub = s > -0.2 ? Math.max(0, Math.sin(t * 6.5)) : 0, back = j?.stage === 'back';
      return { tilt: 1, back, gape: 0, pose: back ? { head: [2.6 * k, -0.6 * k], snout: 0.6 } : { head: [(3 + Math.sin(t * 2.1) * 0.4) * k, (2.4 + (s < -0.2 ? Math.sin(t * 7) * 0.8 : 0)) * k], snout: sp === 'moose' ? 0.8 : 0.9 },   // o rasca el suelo, o sacude los cuernos
        reach: rub > 0.02 && !back && (B => B.legs[3].air ? null : [null, null, null, [B.legs[3].x + (1.6 - rub * 4) * k, -Math.sin(rub * Math.PI) * 2 * k]]) || null };
    }
    case 'ram': {
      const el = sp === 'elephant', X = meet, down = el ? 0.1 : 1.25, run = j?.stage === 'run' && u < -1.2;
      if (u < -4.5 && !run) return { tilt: 1, ear: 1, trunk: 'curl', pose: { h: 0.96, f: 1.02, dx: [-1.2 * k, -1.8 * k], head: [1.8 * k, -1.2 * k], snout: down * 0.5 } };        // toma envión
      if (u < 2) { const r = run ? 0.8 : 1, p = to(X, el ? -P.shH * 1.18 : brow, el ? 0.98 : 0.88, r, [2.6, 0], run ? 2 : 6); return { tilt: 1, ear: 1, trunk: 'curl', pose: { h: 0.95, ...p, snout: down } }; }
      return { tilt: 1, ear: 0.9, trunk: 'curl', pose: { h: 0.98, f: 0.96, dx: [-0.8 * k, -1.8 * k], head: [2 * k, (el ? 0 : 1.4) * k], snout: down * 0.8 } };   // el golpe lo echa para atrás
    }
    case 'lock': {
      const el = sp === 'elephant', w = Math.sin(T * 0.32), tw = Math.sin(T * 0.47) * 1.1, tusk = sp === 'boar' || sp === 'pig' || sp === 'cerdoli';
      const p = to(meet + (tusk ? 3.6 : 0.6) * k, (el ? -P.shH * 1.16 : tusk ? -P.shH * 0.6 : brow) + tw * k, el ? 0.98 : 0.86, 1, [2.6, 0], 7);
      return { tilt: 1, ear: 0.7, trunk: 'twine', gape: tusk ? 0.35 + 0.3 * Math.sin(t * 9) : 0, pose: { h: 0.93 + w * 0.02, ...p, fx: [-2.4 * k, -0.8 * k], snout: el ? 0.1 + tw * 0.08 : tusk ? 0.35 : 1.2 + tw * 0.12 } };   // la frente contra la frente, las patas de atrás clavadas
    }
    case 'hook': {
      if (u < -2) return { tilt: 1, pose: { h: 1, f: 0.84, dx: [-0.6 * k, -0.6 * k], head: [3 * k, 4.6 * k], snout: 1.3 } };                                        // mete la cabeza abajo
      const r = clamp((u + 2) / 3.2, 0, 1), y = mix(-P.shH * 0.5, -P.shH * 1.18, r);
      if (u < 3) return { tilt: 1, pose: { h: 0.95, ...to(meet + 1.5 * k, y, mix(0.88, 1.08, r), 1, [3, 0], 6), snout: mix(1.25, 0.1, r) } };                  // y engancha para arriba
      return { tilt: 1, pose: { head: [2.6 * k, -1 * k], snout: 0.6 } };
    }
    case 'crash': {
      if (u < -2.2) return { tilt: 1, pose: { h: 1.04, f: 1.95, dx: [1.6 * k, -5.8 * k], legs: 'rear', hand: [3, 3.5], head: [3.2 * k, -0.4 * k], snout: 1.0 } };   // parado en dos patas, la cabeza de costado
      if (u < 2) return { tilt: 1, pose: { h: 0.95, ...to(meet, brow, 0.92, 1, [2.6, 0], 6), legs: null, snout: 1.25 } };                                      // y se deja caer con todo
      return { tilt: 1, pose: { f: 1, legs: null, head: [2.2 * k, 0.4 * k], snout: 0.9 } };
    }
    case 'stomp': {
      const [ax, ay] = along(HOOVES, u), [bx, by] = along(HOOVES, u - 1.6), up = u < 2.6, lean = clamp((meet - P.shX - 9 * k) / k, -1, 4), s = P.shH / 11 / k;
      return { gape: 0.2, flat: true, pose: up ? { h: 1, f: u < -1 ? 1.62 : 1.45, dx: [1 * k, (u < -1 ? -4 : -2 + lean) * k], legs: 'rear', head: [1.8 * k, -2.4 * k], snout: 0.15 } : { f: 1.04, legs: null, head: [2 * k, -2 * k], snout: 0.2 },
        reach: u > 5 ? null : B => { const g = p => [p[0], Math.min(-0.5, p[1])]; return [null, null, g(chest(B, bx * s, by * s)), g(chest(B, ax * s, ay * s))]; } };   // una mano y después la otra
    }
    case 'champ': return { bris: 1, gape: Math.max(0, Math.sin(t * 17 + q * 6)) * 0.55, pose: { head: [(2.6 + Math.sin(t * 2) * 0.3) * k, (1.4 + Math.sin(t * 3.4) * 0.5) * k] } };   // le castañetean los dientes
    case 'slash': {
      if (u < -2) return { bris: 1, gape: 0.4, pose: { h: 1, f: 0.86, dx: [-1.2 * k, -1.8 * k], head: [2.4 * k, 2.6 * k], snout: 0.55 } };
      const r = clamp((u + 2) / 3, 0, 1), y = mix(-P.shH * 0.42, -P.shH * 1.02, r);
      if (u < 2.6) return { bris: 1, gape: 0.7, pose: { h: 0.96, ...to(meet + 2 * k, y, mix(0.86, 1.08, r), 1, [2.6, 1], 6), snout: mix(0.5, -0.5, r) } };      // el tajo: de abajo para arriba
      return { bris: 1, gape: 0.4, pose: { head: [2.4 * k, 0], snout: 0 } };
    }
  }
  return null;
}
// Las posturas de partida, encima de las comunes (beasts.js: poses). El resto lo pone fightMotion en cada momento.
export function fightPoses(sp, T) {
  const el = sp === 'elephant', base = { h: 1, f: 1, head: [2.6, 0], snout: 0.2, fast: true, tail: T.low ?? T.rest }, up = T.up ?? T.rest, L = Object.fromEntries(NAMES.map(k => [k, base]));
  if (el) for (const k of NAMES) L[k] = { ...base, snout: 0, tail: up };
  return { ...L,
    bristle: { h: 1.02, f: 1.05, fx: [0, 1], head: [3.6, -0.9], snout: 0.12, tail: up }, spring: { h: 0.9, f: 1.02, legs: 'leap', head: [4.4, 0], snout: 0.1, tail: T.run, fast: true },
    loom: { h: 1, f: 0.93, fx: [0, 1.4], head: [3.8, 2.2], snout: 0.25, tail: T.rest }, square: { h: 1, f: 0.94, fx: [0, 0.6], head: [3, 2.4], snout: 0.9, tail: up },
    maul: { h: 1.04, f: 1.5, legs: 'rear', hand: [5, 3], head: [3, -1.4], snout: 0.2, fast: true, tail: T.rest }, wrestle: { h: 1.04, f: 2, legs: 'rear', hand: [7, 0], head: [2.6, -2.4], snout: 0, fast: true, tail: T.rest },
    pin: { h: 0.98, f: 1.3, legs: 'rear', hand: [6, 0], head: [3.8, -1], snout: 0.6, fast: true, tail: T.rest },
    tower: { h: 1, f: 1.05, head: [2, -2.4], snout: 0, tail: up }, champ: { h: 1.02, f: 1.04, head: [2.6, 1.4], snout: 0.35, tail: up } };
}

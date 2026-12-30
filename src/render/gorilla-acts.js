// Lo que hace el gorila con el cuerpo: se golpea el pecho parado, se sienta a comer con la mano, arma el nido, amaga una embestida y termina
// pegándole al suelo, se despioja con los suyos. Qué hace sale de su tarea (ai/gorillas.js); acá, adónde van las manos.
import { tickNow } from '../ai/mind.js';

export const GORILLA_MODE = { gsit: 'gsit', munch: 'gsit', beat: 'beat', pound: 'pound', swing: 'swing', slam: 'slam', clinch: 'clinch', guard: 'guard', reel: 'reel', cower: 'cower', groom: 'gsit', weave: 'gsit', strut: 'strut', hoot: 'hoot', ride: 'ride' };
const mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const PRE = 10, POST = 6, HURT = 6;
// La pelea. Cada golpe se ve venir y se descarga justo cuando llega (job.next y job.hitAt, como los del león): el manotazo de arriba para abajo, los
// dos puños juntos contra el piso, o se agarran parados y se muerden. Entre golpe y golpe, en guardia: parado, los brazos adelante y los dientes.
const LAST = new WeakMap(), pick = n => { const h = Math.abs(Math.imul(Math.floor(n) ^ 0x5bd1, 2654435761)) % 100; return h < 46 ? 'swing' : h < 74 ? 'slam' : 'clinch'; };
// [qué golpe, en qué momento está, en ticks]: negativo mientras lo prepara, 0 cuando llega. null: ninguno a la vista.
function blowAt(j, T) {
  const arena = j.type === 'Arena', u = T - (j.hitAt ?? -99), v = T - (j.next ?? 1e12) - (arena ? 3 : 0);   // en el simulador de peleas la mano sale un poco antes de llegar (world/arena.js)
  if (arena && u < 0 && u > -6) return [LAST.get(j) ?? 'swing', u];
  if (u >= 0 && u < POST) return [LAST.get(j) ?? 'swing', u];
  if (v > -PRE && v < 4) { const m = j.smash ? 'slam' : pick(j.next); LAST.set(j, m); return [m, Math.min(0, v)]; }
  return null;
}
const fighting = j => blowAt(j, tickNow())?.[0] ?? 'guard';
// Las manos, desde el hombro: [cuándo, adelante, abajo].
const SWING = [[-10, 5, 3], [-6, 1, -9], [-2.4, 6, -13], [0, 10, 0], [1.6, 9.5, 4], [4, 5, 8], [6, 1, 10]];
const SLAM = [[-10, 5, 4], [-6, 5, -11], [-2.5, 6, -15], [0, 9, 5], [1.5, 8, 9.5], [4, 6, 9], [6, 5, 4]];
function along(K, u) { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, x0, y0] = K[i], [b, x1, y1] = K[i + 1], k = (u - a) / (b - a); return [mix(x0, x1, k), mix(y0, y1, k)]; }

// k: tamaño · t: segundos · q: propio de cada uno · foe: { d: a cuántos puntos está el otro } · alpha: cuánto pasó desde el último tick. Las manos: [la pata de atrás lejana, la cercana, la mano lejana, la cercana].
export function gorillaMotion(act, j, k, t, q = 0, foe = null, brain = null, alpha = 0) {
  const chest = (B, dx, dy) => { const [sx, sy] = B.spine[3]; return [sx + dx * k, sy + dy * k]; }, palm = (B, dx, dy) => [...chest(B, dx, dy), Math.atan2(dy, dx)];   // palm: el brazo estirado, la mano sigue la línea del brazo
  if (act === 'beat') {                                                   // las palmas ahuecadas, una y otra, diez golpes por segundo
    const w = t * 21, a = Math.max(0, Math.sin(w)), b = Math.max(0, -Math.sin(w));
    return { gape: 0.35, strike: 3, reach: B => [null, null, chest(B, 4.6 + a * 3.6, 2.6 - a * 2.2), chest(B, 3.4 + b * 3.8, 4.4 - b * 2.4)] };
  }
  if (act === 'munch') {                                                  // con una mano se apoya, con la otra lleva la comida a la boca
    const u = ((t * 0.42 + q) % 1 + 1) % 1, up = u < 0.35 ? u / 0.35 : u < 0.7 ? 1 : 1 - (u - 0.7) / 0.3, s = up * up * (3 - 2 * up);
    return { gape: up > 0.9 ? 0.25 + 0.25 * Math.sin(t * 9) : 0, hold: s > 0.05, reach: B => { const [hx, hy] = B.head; return [null, null, chest(B, 3.4, 8), [mix(B.spine[3][0] + 6.5 * k, hx + 2.6 * k, s), mix(-1, hy + 2.6 * k, s)]]; } };
  }
  if (act === 'groom') { const u = Math.sin(t * 5 + q * 6), v = Math.sin(t * 3.3); return { reach: B => [null, null, chest(B, 8 + v * 0.6, 3 + u), chest(B, 7.4 - v * 0.8, 4.6 - u * 1.2)] }; }
  if (act === 'weave') { const w = t * 2.6 + q * 6, u = Math.sin(w), v = Math.cos(w); return { reach: B => [null, null, [B.spine[3][0] + (5.5 + u * 2.6) * k, Math.min(-0.5, -2.4 * k - v * 3 * k)], [B.spine[3][0] + (4.5 - u * 3.2) * k, Math.min(-0.5, -2 * k + v * 2.4 * k)]] }; }   // dobla las ramas y se las pone alrededor
  if (act === 'gsit') return { reach: B => [null, null, chest(B, 3.6, 8.2), chest(B, 2.8, 9)] };                                                                // los brazos caídos sobre las rodillas
  if (act === 'swing' || act === 'slam' || act === 'clinch') {
    const hit = brain?.fight?.at, own = blowAt(j ?? {}, tickNow() + alpha), u = own ? own[1] : hit != null ? tickNow() + alpha - hit : 5, lean = Math.max(-2, Math.min(4, ((foe?.d ?? 30) - 30) / 2));
    if (act === 'swing') {
      const [hx, hy] = along(SWING, u);
      return { gape: 0.85, strike: 3, pose: u < -2.4 ? { dx: [0.5, -4.5] } : { f: 1.32, dx: [0.5, -0.5 + lean * 0.5] }, reach: B => [null, null, chest(B, 6, 2), palm(B, hx, hy)] };
    }
    if (act === 'slam') {
      const [hx, hy] = along(SLAM, u), low = u > -1 && u < 4;
      return { gape: u < 0 ? 0.5 : 0.95, strike: 3, pose: u < -2.5 ? { f: 1.78, dx: [1, -5.5] } : low ? { f: 1.02, dx: [0, 2 + lean * 0.5] } : { f: 1.3, dx: [0.5, -1] }, reach: B => [null, null, palm(B, hx + 2.2, hy - 0.6), palm(B, hx, hy)] };
    }
    const w = Math.sin(t * 12), up = Math.min(1, Math.max(0, (u + PRE) / 4)) * Math.min(1, Math.max(0, (POST - u) / 2.5)), bite = u > -3 && u < 2.5;   // se agarran de los brazos, forcejean y le muerde el hombro
    return { gape: bite ? 0.2 : 0.9, strike: 3, pose: { f: mix(1.4, 1.74, up), dx: [1.5, -3 + lean * up + w * 0.6], head: [((bite ? 5.2 : 3) + w * 0.5) * k, (bite ? -0.6 : -2.6) * k] }, reach: B => [null, null, palm(B, 9, -2.4 + w * 1.4), palm(B, 9, 2.4 - w * 1.4)] };
  }
  if (act === 'guard') { const w = Math.sin(t * 5 + q * 6), v = Math.sin(t * 6.4 + 1); return { gape: w > -0.3 ? 0.6 : 0.25, strike: 3, reach: B => [null, null, palm(B, 8.4 + w * 0.8, -3 + v), palm(B, 7.4 - w * 0.8, 1.6 - v)] }; }
  if (act === 'reel') { const u = Math.min(1, Math.max(0, (tickNow() + alpha - (brain?.reel ?? 0)) / HURT)), a = Math.sin(Math.PI * Math.min(1, u * 1.3)); return { gape: 1, strike: 3, pose: { dx: [0.4, -2.5 - a * 3.4], head: [(2.4 - a * 2.6) * k, (-2.2 - a) * k] }, reach: B => [null, null, chest(B, 5.5 + a * 2, 4 - a * 6), chest(B, 6, 1 - a * 3)] }; }   // le dieron: la cabeza para atrás, un brazo que lo tapa
  if (act === 'cower') return { gape: 0.3, strike: 3, reach: B => [null, null, null, [B.head[0] + 1.5 * k, B.head[1] - 2.4 * k]] };   // se achica y se cubre la cabeza con el brazo
  if (act === 'pound') { const u = Math.max(0, Math.sin(t * 9)); return { gape: 0.7, reach: B => [null, null, null, [B.spine[3][0] + 5 * k, -u * 8 * k - 0.5]] }; }
  if (act === 'hoot') return { gape: 0.3 + 0.35 * Math.max(0, Math.sin(t * 9)) };
  return null;
}
// Las posturas, encima de las comunes (beasts.js: poses).
export const gorillaPoses = T => ({
  gsit: { h: 0.56, f: 1.1, dx: [0.6, -5], legs: 'rear', hand: [3, 7], fx: [5.4, 0], head: [2.6, -2.4], snout: 0.3, tail: T.rest },
  beat: { h: 1.12, f: 1.72, dx: [2.2, -6.2], legs: 'rear', hand: [4, 4], fx: [1.6, 0], head: [1.6, -3.4], snout: -0.12, fast: true, tail: T.rest },
  swing: { h: 1.08, f: 1.5, dx: [0.5, -2.5], legs: 'rear', hand: [5, 3], head: [3, -2.4], snout: 0.05, fast: true, tail: T.rest },
  slam: { h: 1.1, f: 1.5, dx: [0.5, -2.5], legs: 'rear', hand: [5, 0], head: [2.8, -2.4], snout: 0.1, fast: true, tail: T.rest },
  clinch: { h: 1.08, f: 1.7, dx: [1.5, -3], legs: 'rear', hand: [7, 0], head: [3.4, -2], snout: 0.12, fast: true, tail: T.rest },
  guard: { h: 1.02, f: 1.42, dx: [1.2, -3], legs: 'rear', hand: [6, 1], head: [3.2, -1.8], snout: 0.08, fast: true, tail: T.rest },   // los brazos adelante, listo para atajar
  reel: { h: 1, f: 1.5, dx: [0.4, -4], legs: 'rear', hand: [5, 0], head: [1, -2.6], snout: -0.35, fast: true, tail: T.rest },
  cower: { h: 0.5, f: 0.42, legs: 'fold', fx: [2, 3], head: [2.4, 1.6], snout: 0.35, fast: true, tail: T.rest },
  pound: { h: 1, f: 0.98, head: [3.4, -0.6], snout: 0.1, fast: true, tail: T.rest },
  strut: { h: 1.06, f: 1.1, head: [2, -3], snout: -0.05, tail: T.rest },   // tieso, de costado, para que lo vean entero
  hoot: { h: 1.02, f: 1.08, head: [2.8, -3.2], snout: -0.2, fast: true, tail: T.rest },
  ride: { h: 0.42, f: 0.62, legs: 'drape', head: [2, -1.4], snout: 0.1, tail: T.rest },   // la cría montada en el lomo de su madre
});
// Cómo se lo ve haciendo cada cosa (rig.js). El aviso de ai/temper.js, en él, es pararse y golpearse el pecho.
export function gorillaAct(j, moving, silver, brain = null) {
  if (moving && j?.type === 'ApeDuel' && j.stage === 'fight' && (tickNow() - (j.hitAt ?? -99) < 34 || j.next - tickNow() < PRE)) moving = false;   // en plena pelea, un pasito para acomodarse lo da parado
  const T = tickNow(), hurt = brain?.reel != null && T >= brain.reel && T - brain.reel < HURT, f = brain?.fight;
  if (!moving && !brain?.asleep && j?.type !== 'RideMother') {
    if (hurt && !(j && blowAt(j, T))) return 'reel';
    if (f?.role === 'def' && T >= f.at && T - f.at < POST) return 'swing';   // se dio vuelta y le pegó al que lo atacaba (ai/fight.js)
  }
  switch (j?.type) {
    case 'RideMother': return 'ride';
    case 'Stems': return moving && !j.near ? null : j.sat ? 'munch' : 'idle';
    case 'ApeAnts': return moving && !j.near ? null : j.sat ? 'munch' : 'dig';
    case 'ApeRest': return moving ? null : j.lie ? 'lie' : 'gsit';
    case 'ApeGroom': return moving ? null : j.sat ? 'groom' : 'idle';
    case 'Unbind': return moving ? null : j.near ? 'weave' : 'idle';       // le saca los hilos con las manos (ai/jobs/unbind-jobs.js)
    case 'ApeNest': return moving ? null : j.sat ? 'weave' : 'idle';
    case 'ChestBeat': return j.up ? 'beat' : j.t >= 84 ? 'strut' : 'hoot';
    case 'ApeCalm': return moving ? null : j.show ? 'hoot' : 'strut';
    case 'ApeDuel': return moving && j.stage !== 'show' ? null : j.stage === 'go' ? 'strut' : j.stage === 'fight' ? fighting(j) : j.act;
    case 'Arena': return j.act === 'beat' ? 'beat' : moving ? null : blowAt(j, T)?.[0] ?? (T - (j.hitAt ?? -99) < 50 ? 'guard' : null);
    case 'Morph': return j.act;
    case 'MutantSwim': return ((j.sea || j.ice || T - (j.hitAt ?? -99) < 9) && blowAt(j, T)?.[0]) || undefined;   // en el agua, contra otro (world/sea-giant.js)
    case 'Savage': return moving && !j.near && !blowAt(j, T) ? null : fighting(j);
    case 'Rampage': return moving && !(blowAt(j, T)) ? null : j.act ?? fighting(j);
    case 'GiantFeed': return moving && !j.near ? null : j.sat ? 'munch' : j.pull ? fighting(j) : 'idle';
    case 'GiantRest': case 'MutantRest': return moving ? null : 'gsit';
    case 'GiantRoar': return j.act;
    case 'Charge': case 'Frenzy': case 'Zombie': case 'Protect': return moving ? null : fighting(j);
    case 'Retreat': return moving ? null : 'guard';
    case 'Threaten': { if (moving) return null; const k = (j.t ?? 0) % 120; return silver !== false ? (k < 30 ? 'hoot' : k < 74 ? 'beat' : k < 104 ? 'strut' : 'pound') : k < 60 ? 'strut' : 'hoot'; }
    case 'Hold': return moving ? null : 'gsit';
    case 'EatBerries': return moving ? null : j.high ? 'reach' : 'munch';
  }
  return undefined;
}


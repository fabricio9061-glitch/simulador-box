// Los gestos del Lobizón, sin el dibujo (lobizon-body.js): va aparte para que rig.js lo lea sin traer el cuerpo entero.
import { tickNow } from '../ai/mind.js';

export const LOBIZON_MODE = { claw: 'claw', maul: 'maul', leap: 'leap', howl: 'howl', mark: 'mark', creep: 'stalk', guard: 'guard', writhe: 'writhe', smash: 'claw' };
// Qué se lo ve haciendo (rig.js).
export function lobizonAct(j, moving) {
  switch (j?.type) {
    case 'Morph': case 'LoboHowl': return j.act ?? (moving ? null : 'idle');
    case 'LoboHunt': return j.act ?? (moving ? (j.creep ? 'creep' : null) : j.near ? 'guard' : j.creep ? 'creep' : null);
    case 'LoboFeed': return moving || !j.eating ? null : 'eat';
    case 'LoboMark': return moving ? null : j.act ?? null;
    case 'Rampage': return j.close && !moving ? 'smash' : null;
    case 'Savage': case 'MutantSwim': { const T = tickNow(); return j.next != null && j.next - T < 9 || T - (j.hitAt ?? -99) < 9 ? 'claw' : undefined; }
    case 'Arena': { if (j.act) return j.act; if (moving) return null; const u = tickNow() - (j.hitAt ?? -99); return u > -7 && u < 9 ? ((j.hits ?? 0) % 2 ? 'maul' : 'claw') : u < 60 ? 'guard' : null; }   // el simulador de peleas (world/arena-kin.js)
  }
  return undefined;
}
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// act, tarea, tamaño, segundos. reach: [la pierna lejana, la cercana, la mano lejana, la cercana]; null: donde le toca por la postura.
export function lobizonMotion(act, j, k, t, q, going, run, alpha = 0) {
  const from = (B, dx, dy, a) => { const [x, y] = B.spine[3], p = [x + dx * k, Math.min(-1, y + dy * k)]; return a == null ? p : [...p, a]; };
  if (going) {
    if (run) return null;                                                  // en cuatro patas: las manos pisan
    return { reach: B => { const s = Math.sin(B.ph * Math.PI * 2), c = act === 'creep'; return [null, null, from(B, (c ? 6 : 3) + s * 4.4, (c ? 11 : 14.6) - Math.abs(s)), from(B, (c ? 5 : 1.6) - s * 4.4, (c ? 11.6 : 15) - Math.abs(s))]; } };   // andando: los brazos por delante, sueltos
  }
  const now = tickNow() + alpha, u = now - (j?.hitAt ?? -99), hit = u >= 0 && u < 9, wait = (j?.next ?? now) - now, s = Math.sin(t * 5 + q * 6);
  if (act === 'claw' || act === 'smash') { const b = hit ? 0 : soft(1 - wait / 7), H = hit ? [lerp(15, 8, u / 8), lerp(0, 13, u / 5)] : [lerp(9, -7, b), lerp(3, -10, b)]; return { gape: hit ? 0.9 : 0.6, pose: { dx: [-0.4, hit ? 4 : -1.6] }, strike: 3, reach: B => [null, null, from(B, 8, 5), from(B, H[0], H[1], hit ? 0.6 : -1.2)] }; }   // echa el brazo atrás y arriba, y lo baja abierto
  if (act === 'maul') return { gape: hit ? Math.max(0.08, 0.4 - u * 0.15) : 1, pose: hit ? { h: 0.9, f: 0.78, dx: [-1, 7], head: [5.4 * k, 2.4 * k], snout: 0.45 + Math.sin(t * 26) * 0.16 } : { h: 0.95, f: 0.95, dx: [-0.8, 1.6], head: [2.6 * k, -2.6 * k], snout: -0.15 }, reach: B => [null, null, from(B, 12, 5), from(B, 11, 8)] };   // lo agarra con las dos manos y lo muerde sacudiendo la cabeza
  if (act === 'leap') return { gape: 1, reach: B => [null, null, from(B, 12, 0), from(B, 11, 3)] };
  if (act === 'howl') { const o = (j?.t ?? 20) > 9; return { gape: o ? 0.55 + Math.sin(t * 8) * 0.08 : 0.1, reach: B => [null, null, from(B, 8.4, 11), from(B, -6.4, 11.6)] }; }
  if (act === 'mark') { const v = ((t * 1.4 + q) % 1 + 1) % 1, a = v < 0.6 ? v / 0.6 : 1 - (v - 0.6) / 0.4; return { gape: 0.25, reach: B => [null, null, from(B, 8.6, lerp(-9, 0, a)), from(B, 8, lerp(-1, -9, a))] }; }   // baja las garras por el tronco, una mano y la otra
  if (act === 'guard') return { gape: s > -0.3 ? 0.7 : 0.35, reach: B => [null, null, from(B, 11.5 + s * 0.7, 2.6), from(B, 9.6 - s * 0.7, 7)] };
  if (act === 'creep') return { gape: 0.1, reach: B => [null, null, from(B, 7, 10.5), from(B, 5.6, 11.4)] };
  if (act === 'writhe') return { gape: s > 0 ? 0.9 : 0.2, reach: B => [null, null, from(B, 4 + s, -4), from(B, 3 - s, -2.6)] };   // se agarra la cabeza
  const r = Math.sin(t * 1.7 + q * 6) * 0.35; if (act === 'idle' || act === 'alert' || act === 'stare' || act === 'hes' || act === 'air' || act === 'sniff' || act === 'track') return { reach: B => [null, null, from(B, 3.8, 14.8 + r), from(B, 1.6, 15.2 + r)] };
  return null;
}
// En el agua se levanta para esto (beasts.js).
export const LOBIZON_RISES = new Set(['claw', 'maul', 'howl', 'guard']);

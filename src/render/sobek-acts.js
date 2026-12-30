// Los gestos de Sobek, sin el dibujo (sobek-body.js): va aparte para que rig.js lo lea sin traer el cuerpo entero.
import { tickNow } from '../ai/mind.js';

export const SOBEK_MODE = { snap: 'bite', sun: 'sun', roar: 'roar', writhe: 'writhe', tail: 'lash', roll: 'roll', haul: 'haul', tear: 'haul', lurk: 'low' };
// Qué se lo ve haciendo (rig.js).
export function sobekAct(j, moving) {
  switch (j?.type) {
    case 'Morph': case 'SobekRoar': return j.act ?? (moving ? null : 'idle');
    case 'SobekHunt': return j.act ?? (j.near && !moving ? 'roar' : null);
    case 'Rampage': return j.act && !moving ? j.act : null;
    case 'Arena': { if (j.act) return j.act; if (moving) return null; const u = tickNow() - (j.hitAt ?? -99); return u > -7 && u < 9 ? 'snap' : u < 60 ? 'roar' : null; }   // el simulador de peleas (world/arena-kin.js)
    case 'SobekSun': return !moving && j.lie ? 'sun' : null;
    case 'MutantRest': return moving ? null : 'sun';
  }
  return undefined;
}
// act, tarea, tamaño, segundos.
export function sobekMotion(act, j, k, t, q = 0) {
  const now = tickNow();
  if (act === 'snap') { const next = j?.next ?? now, u = now - (j?.hitAt ?? -99), hit = u >= 0 && u < 9; return { gape: hit ? Math.max(0.05, 0.4 - u * 0.2) : next - now < 4 ? 1 : 0.75, lash: hit ? 0.5 : -0.25, pose: hit ? { h: 0.92, f: 0.86, dx: [0.6, 3.2], head: [5.4 * k, 0.2 * k], snout: 0.14 } : { h: 0.95, f: 1.12, dx: [-0.8, -0.6], head: [3 * k, -2 * k], snout: -0.3 } }; }   // la boca abierta entera, y la cierra de golpe
  if (act === 'tail') { const u = now - (j?.hitAt ?? j?.next ?? now), v = j?.type === 'SobekHunt' ? now - (j.next ?? now) : u > 9 ? now - (j?.next ?? now) : u; return v < 0 ? { gape: 0.35, lash: 1.15, pose: { h: 1, f: 0.92, dx: [0.8, 0.8], head: [4 * k, -0.6 * k], snout: 0 } } : { gape: 0.8, lash: v < 4 ? -0.75 : -0.2, pose: { h: 0.9, f: 1.04, dx: [-0.8, 0], head: [3.6 * k, -1.2 * k], snout: -0.1 } }; }   // la levanta enroscada y la larga
  if (act === 'roll') return { gape: 0.3, lash: Math.sin(t * 15) * 0.8 };
  if (act === 'haul' || act === 'tear') return { gape: 0.3, lash: Math.sin(t * 4 + q) * 0.3, pose: act === 'tear' ? { h: 1, f: 1, head: [(4.4 + Math.sin(t * 11)) * k, (0.4 + Math.sin(t * 7)) * k], snout: 0.1 + Math.sin(t * 11) * 0.22 } : null };
  if (act === 'roar') return { gape: 0.75 + 0.25 * Math.round(Math.sin(t * 14)), lash: Math.sin(t * 5) * 0.4 };
  if (act === 'sun') return { gape: 0.62 };                               // con la boca abierta, quieto
  if (act === 'writhe') return { gape: Math.sin(t * 6) > 0 ? 0.8 : 0.25, lash: Math.sin(t * 9) * 0.9 };
  return null;
}
// En el agua se levanta para esto (beasts.js).
export const SOBEK_RISES = new Set(['snap', 'tail', 'roar', 'roll', 'haul', 'tear']);

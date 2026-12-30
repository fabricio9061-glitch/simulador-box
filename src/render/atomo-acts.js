// Los gestos del atomosaurio, sin el dibujo (atomo-body.js): va aparte para que rig.js lo lea sin traer el cuerpo entero.
import { tickNow } from '../ai/mind.js';

export const ATOMO_MODE = { snap: 'bite', sun: 'sun', charge: 'charge', blow: 'blow', sky: 'sky', roar: 'roar', writhe: 'writhe' };
// Qué se lo ve haciendo (rig.js), y cuánto se le encienden las esquirlas en cada momento (beasts.js).
export function atomoAct(j, moving) {
  switch (j?.type) {
    case 'MutantSwim': { const T = tickNow(); return (j.sea || j.ice || T - (j.hitAt ?? -99) < 9) && (j.next != null && j.next - T < 9 || T - (j.hitAt ?? -99) < 9) ? 'snap' : undefined; }   // en el agua, contra otro (world/sea-giant.js)
    case 'Morph': case 'AtomRoar': case 'AtomBlast': return j.act ?? (moving ? null : 'idle');
    case 'Arena': { if (j.act) return j.act; if (moving) return null; const u = tickNow() - (j.hitAt ?? -99); return u > -7 && u < 9 ? 'snap' : u < 60 ? 'roar' : null; }   // el simulador de peleas (world/arena-kin.js)
    case 'AtomSun': case 'MutantRest': return moving ? null : 'sun';
    case 'Savage': { const T = tickNow(); return moving && !j.near ? null : j.next != null && j.next - T < 9 || T - (j.hitAt ?? -99) < 9 ? 'snap' : 'roar'; }
  }
  return undefined;
}
// act, tarea, tamaño, segundos. charge: cuánto tiene guardado (0 a 1): con mucho, le late apenas en la cola.
export function atomoMotion(act, j, k, t, q = 0, charge = 0) {
  const beat = charge > 0.55 ? Math.round((0.16 + 0.1 * Math.sin(t * 2 + q * 6)) * 12) / 12 : 0;
  if (act === 'charge') return { gape: 0.12, glow: Math.round(Math.min(1, j?.glow ?? 0) * 16) / 16 };
  if (act === 'blow' || act === 'sky') { const out = j?.beam ? 1 : 0; return { gape: out ? 1 : 0.4, glow: out ? 0.94 + 0.06 * Math.round(Math.sin(t * 30)) : Math.round(Math.min(1, j?.glow ?? 0) * 16) / 16, pose: out && j.pitch != null ? { snout: j.pitch } : null }; }
  if (act === 'snap') { const u = tickNow() - (j?.hitAt ?? -99), hit = u >= 0 && u < 9; return { gape: hit ? Math.max(0.08, 0.5 - u * 0.2) : 1, glow: beat, lash: hit ? 0.6 : -0.3, pose: hit ? { h: 0.84, f: 0.5, dx: [-1.6, 6.4], head: [4.8 * k, 0.8 * k], snout: 0.3 } : { h: 0.96, f: 0.94, dx: [-0.6, 0], head: [2 * k, -2.2 * k], snout: -0.1 } }; }   // echa la cabeza atrás con la boca abierta y la cierra encima
  if (act === 'roar') return { gape: 0.7 + 0.3 * Math.round(Math.sin(t * 16)), glow: beat, lash: Math.sin(t * 5) * 0.5 };
  if (act === 'writhe') return { gape: Math.sin(t * 6) > 0 ? 0.8 : 0.3, glow: Math.round((0.5 + 0.5 * Math.sin(t * 7)) * 8) / 8, lash: Math.sin(t * 9) * 0.9 };
  return beat ? { rest: true, glow: beat } : null;                         // rest: no es un golpe, solo se le encienden
}


// En el agua se endereza para esto: el pecho y los brazos afuera, la cadera abajo (beasts.js).
export const ATOMO_RISES = new Set(['charge', 'blow', 'sky', 'roar']);

// Cómo se le nota a alguien que el Mutágeno le cayó mal (world/reject.js). Va suelto, sin importar nada, para que lo lean el dibujo y la mente.
// Vive en el Brain de los grandes y la gente, y en la misma criatura si es chica:
//   tox:  { at, end, sev, won, cared, fit, len, next }   el rechazo. sev: cuánto (0 a 1); won: si el cuerpo le ganó (1) o no pudo (0); fit y len: el espasmo de ahora
//   warp: { eyes, lumps, temper, n, at }                 lo que le queda para siempre: los ojos que brillan, los bultos o el mal genio. n: cuántas veces lo pasó
export const GLOW = '#ff8ae0';
// En qué momento del espasmo está, de 0 a 1, o null si no se está retorciendo.
export const fitOf = (b, tick) => { const T = b?.tox; return T && T.fit != null && tick >= T.fit && tick < T.fit + T.len ? (tick - T.fit) / T.len : null; };
// Con qué fuerza se retuerce ahora: empieza y termina de a poco.
export const throes = (b, tick) => { const u = fitOf(b, tick); return u == null ? 0 : Math.min(1, u * 6, (1 - u) * 4); };
export const fevered = b => !!b?.tox && b.tox.won !== 1;                    // mientras el cuerpo no le ganó, no se cura de nada
// Lo que se ve en el cuerpo, para marks.js: cuánto rechazo (tox), cuánto bulto (lump, de 0 a 1) y si le brillan los ojos.
export function toxLook(b) {
  const T = b?.tox, W = b?.warp; if (!T && !W) return null;
  const sev = T ? Math.ceil(Math.min(1, T.sev) * 8) / 8 : 0;
  return { tox: sev, lump: W?.lumps ? 1 : sev > 0.35 ? sev * 0.7 : 0, eyes: !!W?.eyes || sev > 0.5 };
}
// El mal genio que le quedó, para el carácter (ai/mind.js, critter-mind.js): más bravo, más nervioso y con menos ganas de compañía. No lo heredan las crías.
export const TEMPER_SHIFT = { bold: 0.25, nervous: 0.12, social: -0.3 };
// De noche, el resplandor de esos ojos: [x, y, radio, fuerza, color].
export function eyeLights(w, grid) {
  const out = [], put = (x, y) => out.push([x, y, 0.8, 0.3, [1, 0.54, 0.88]]);
  for (const e of w.query('Brain', 'Position')) { const b = w.get(e, 'Brain'); if ((b.warp || b.tox) && !b.asleep && !b.inside && !b.inDen && b.burrow == null && !w.has(e, 'Carcass') && toxLook(b)?.eyes) { const p = w.get(e, 'Position'); put(p.x + (p.face ?? 1) * 0.3, p.y - 0.6); } }
  for (const c of grid.critters ?? []) if ((c.warp || c.tox) && !c.gone && !c.away && !c.swim && toxLook(c)?.eyes) put(c.x + (c.face ?? 1) * 0.15, c.y - (c.z ?? 0) - 0.25);
  return out;
}

// El susto fresco: de quién se acaba de escapar (o a quién vio demasiado cerca) y dónde quedó.
// Antes lo tenía presente unos segundos y, si al correr le daba la espalda, se lo olvidaba: dejaba de correr a los dos pasos y seguía pastando al lado del león (1 ene).
// Ahora se acuerda de una a tres horas de juego, el nervioso más, y mientras tanto esa vuelta no le gusta: no elige ir ahí y, si tiene que pasar, rodea. Sabe dónde lo VIO:
// si el otro se fue sin que él lo viera, se cuida igual de ese lugar. Cuánto dura y cuánto pesa lo pusimos nosotros.
//   b.shook: { e: quién, k: qué era, x, y: dónde lo vio por última vez, at, until, r: a cuántas casillas no quiere estar }. Al cargar conserva su vencimiento.
export const keepFor = m => Math.round(150 + 330 * (m?.nervous ?? 0.5));
export function shake(b, m, e, k, x, y, tick, r) {
  const S = b.shook; if (S && S.e !== e && S.r > r && freshness(b, tick) > 0.4) return;   // todavía le pesa otro peor
  b.shook = { e, k, x, y, at: tick, until: tick + keepFor(m), r };
}
export const freshness = (b, tick) => { const S = b?.shook; return S && tick >= S.at && tick < S.until ? (S.until - tick) / (S.until - S.at) : 0; };
// Lo sigue viendo: sabe dónde está ahora.
export function track(b, m, e, x, y, tick) { const S = b.shook; if (S?.e === e && tick < S.until) { S.x = x; S.y = y; S.at = tick; S.until = tick + keepFor(m); } }
// Cuánto le disgusta un lugar por eso (se suma a lo que ya recuerda: ai/mind.js, dangerAt).
export function shookAt(b, x, y, tick) {
  const f = freshness(b, tick); if (!f) return 0;
  const S = b.shook; return 2.2 * f * Math.max(0, 1 - Math.hypot(S.x - x, S.y - y) / (S.r + 3));
}
// El rodeo: mientras busca por dónde ir, las casillas de alrededor le salen caras (ai/pathfinding.js). Se prende solo mientras elige el camino (ai/keep-clear.js).
export const shun = { on: false, x: 0, y: 0, r: 0, k: 0 };

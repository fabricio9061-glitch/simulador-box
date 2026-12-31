// Las rutas de comercio (world/routes.js): un camino de pasos en el suelo, con los colores de los dos pueblos.
// Cuantos más cambios hicieron, más ancho. En guerra, gris. Por el mar, trazos más largos. Quien va de viaje lleva un saco encima, que se ve desde lejos.
import { TILE } from './terrain-render.js?v=767';

const SACK = ['...nn....', '..mNNn...', '...mn....', '..mmmn...', '.mmmmnn..', 'mmmmnnnN.', 'mmmnnnnN.', 'mmnnnnNN.', '.nnnNNN..'], DYE = { m: '#d8aa78', n: '#b27e50', N: '#7c5236' };
let sack = null;
function sackArt() {
  if (sack) return sack;
  sack = document.createElement('canvas'); sack.width = sack.height = 11; const x = sack.getContext('2d'), at = (i, j) => SACK[j]?.[i] && SACK[j][i] !== '.' ? SACK[j][i] : null;
  for (let j = -1; j < 10; j++) for (let i = -1; i < 10; i++) { const c = at(i, j); if (c || at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) { x.fillStyle = c ? DYE[c] : '#231a24'; x.fillRect(i + 1, j + 1, 1, 1); } }
  return sack;
}
// El camino va de casilla en casilla: se le liman las esquinas y se reparte en puntos parejos, medidos en casillas.
const spread = new WeakMap();
function steps(path) {
  let S = spread.get(path); if (S) return S;
  let P = path.map(([x, y]) => [x + 0.5, y + 0.5]);
  for (let k = 0; k < 3 && P.length > 2; k++) P = P.map((p, i) => (i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p));
  S = []; let need = 0;
  for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], dx = P[i][0] - x0, dy = P[i][1] - y0, d = Math.hypot(dx, dy); let u = need; for (; u < d; u += 0.25) S.push([x0 + dx * u / d, y0 + dy * u / d, dx / d, dy / d]); need = u - d; }
  spread.set(path, S); return S;
}
export function drawRoutes(ctx, routes, cam, vw, vh) {
  const t = TILE * cam.z, px = Math.max(1, t / 16);                        // px: un píxel de arte
  for (const r of routes) {
    const more = r.n > 7 ? 2 : r.n > 2 ? 1 : 0, wide = Math.max(3 + more, Math.round(px * (2.5 + more))), rim = Math.max(1, Math.round(px * 0.8));
    ctx.globalAlpha = r.old ? 0.4 : r.war ? 0.6 : 0.95;
    for (const [path, sea] of r.legs) {
      const S = steps(path), gap = Math.max(1, Math.ceil(Math.max((sea ? 11 : 8) * px, wide * 2.6) / (t * 0.25))), long = sea ? 2.4 : 1.5;
      for (const back of [true, false]) for (let i = gap >> 1, k = 0; i < S.length; i += gap, k++) {
        const [x, y, dx, dy] = S[i], X = cam.x + x * t, Y = cam.y + y * t; if (X < -20 || Y < -20 || X > vw + 20 || Y > vh + 20) continue;
        const flat = Math.abs(dx) >= Math.abs(dy), w = Math.round(wide * (flat ? long : 1)), h = Math.round(wide * (flat ? 1 : long)), g = back ? rim : 0;
        ctx.fillStyle = back ? 'rgba(28,20,30,0.75)' : r.war ? '#a8a49c' : r.colors[k & 1];
        ctx.fillRect(Math.round(X - w / 2) - g, Math.round(Y - h / 2) - g, w + g * 2, h + g * 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}
// El saco, arriba de quien viaja. alpha: cuánto falta para el próximo paso del mundo.
export function drawTravelers(ctx, w, list, cam, vw, vh, alpha) {
  const t = TILE * cam.z, S = Math.max(1, Math.round(Math.min(2.5, t / 16 * 0.75) * 2) / 2) * 11;
  for (const e of list) {
    const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), near = m?.lx != null && Math.hypot(p.x - m.lx, p.y - m.ly) < 1, x = near ? m.lx + (p.x - m.lx) * alpha : p.x, y = near ? m.ly + (p.y - m.ly) * alpha : p.y;
    const X = cam.x + x * t, Y = cam.y + (y - 1.7) * t; if (X < -30 || Y < -30 || X > vw + 30 || Y > vh + 30) continue;
    ctx.drawImage(sackArt(), Math.round(X - S / 2), Math.round(Y - S), S, S);
  }
}

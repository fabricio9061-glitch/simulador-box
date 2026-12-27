// Termiteros: torres de barro rojizo de la sabana (world/savanna.js). El bultito de tierra de alrededor lo pinta el suelo (diggings.js), como en
// cualquier hormiguero; la torre va acá, en el orden de quienes caminan, para que el que pasa por detrás quede tapado.
import { TILE } from './terrain-render.js?v=396';
import { hash } from '../core/rng.js';
import { isTermite } from '../world/savanna.js';
import { termiteFrame, termiteHoles } from './plants.js?v=396';

const FOOT = 0.78;                                                        // dónde apoya, en la casilla
export const termiteLook = a => Math.floor(hash(a.x, a.y, 733) * 4) + (a.ants < 12 ? 4 : 0) + (a.side ? a.side < 0 ? 8 : 16 : 0);   // la colonia chica todavía tiene una torre baja; más 8 o 16, abierta de un lado por un cerdo hormiguero
export function termiteItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z;
  for (const a of grid.anthills ?? []) {
    if (a.dead) continue;
    const sx = cam.x + a.x * t, sy = cam.y + a.y * t;
    if (sx > -2 * t && sy > -t && sx < vw + t && sy < vh + 3 * t && isTermite(grid, a)) list.push({ termite: a, x: a.x + 0.5, y: a.y + FOOT - 0.15 });
  }
}
// Las obreras, pálidas y de cabeza ámbar: van en fila entre el pasto y las bocas, y suben por la pared hasta el respiradero a poner barro.
// Las que vuelven del pasto traen una brizna. Cuántas se ven depende de cuántas hay en la colonia; con lluvia se guardan.
const PALE = '#ecd8b0', HEAD = '#c0702c', EDGE = '#5a3626', STRAW = '#a8b83c';
function routes(v) {
  const [d, e, up] = termiteHoles(v), out = [[[d[0] - 14, 37], [d[0] - 6, 34.5], [d[0], d[1]]]];
  if (e) out.push([[e[0] + 13, 37], [e[0] + 5, 34], [e[0], e[1]]], [[d[0] + 1, d[1] - 2], [d[0] + 2, d[1] - 6], [up[0] - 1, up[1] + 4], [up[0], up[1]]]);
  return out;
}
function along(R, t) {
  const L = R.slice(1).map((q, i) => Math.hypot(q[0] - R[i][0], q[1] - R[i][1]));
  let d = t * L.reduce((s, n) => s + n, 0), i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
  const k = d / L[i], [ax, ay] = R[i], [bx, by] = R[i + 1];
  return [ax + (bx - ax) * k, ay + (by - ay) * k, bx - ax, by - ay];
}
function drawWorkers(ctx, a, v, x0, y0, S, timeMs) {
  const RS = routes(v), n = Math.min(RS.length * 5, Math.max(3, Math.round(a.ants / 2.2)));
  for (let i = 0; i < n; i++) {
    const r = i % RS.length, q = (i / RS.length) | 0, back = q % 2, t = (timeMs / (13000 + 1100 * r) + hash(r, a.x, a.y) + q / 5 + hash(i, a.y, a.x) * 0.12) % 1;
    const [x, y, dx, dy] = along(RS[r], back ? 1 - t : t), side = back ? 1 : 0, sg = back ? -1 : 1;
    const Z = 0.62, X0 = x0 + x * S, Y0 = y0 + (y + side) * S;            // más chicas que el punto de la torre: son insectos
    const R = (X, Y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(X0 + X * S * Z), Math.round(Y0 + Y * S * Z), Math.ceil(w * S * Z), Math.ceil(h * S * Z)); };
    if (Math.abs(dx) >= Math.abs(dy)) {
      const f = Math.sign(dx * sg) || 1;
      R(-1, 1, 3, 0.6, EDGE); R(f > 0 ? -1 : 0, 0, 2, 1, PALE); R(f > 0 ? 1 : -1, 0, 1, 1, HEAD);
      if (!back && r < 2) R(f > 0 ? 0 : -2, -1, 3, 0.7, STRAW);
    } else {
      const up = dy * sg < 0;
      R(1, -1, 0.6, 3, EDGE); R(0, up ? 0 : -1, 1, 2, PALE); R(0, up ? -1 : 1, 1, 1, HEAD);
    }
  }
}
export function drawTermite(ctx, cam, a, picked, timeMs = 0, rain = false) {
  const S = TILE * cam.z / 16, v = termiteLook(a), img = termiteFrame(v, picked), x = cam.x + (a.x + 0.5) * TILE * cam.z, y = cam.y + (a.y + FOOT) * TILE * cam.z;
  const x0 = Math.round(x - img.width * S / 2), y0 = Math.round(y - (img.height - 2) * S);
  ctx.drawImage(img, x0, y0, img.width * S, img.height * S);
  if (S >= 1.9 && !rain) drawWorkers(ctx, a, v, x0, y0, S, timeMs);        // de más lejos serían puntitos que titilan
}

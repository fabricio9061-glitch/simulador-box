// El puente (world/bridge.js): tablas atravesadas sobre pilotes, con postes y una soga de cada lado. Se dibuja entero una sola vez por largo y
// dirección, y mientras lo hacen se recorta por el último tramo clavado; lo que falta se ve transparente. Los pies de la gente caen un poco más
// abajo que su lugar (FEET), así que el piso va corrido hacia el sur.
import { Art, M, framed, made, nz } from './build-kit.js?v=633';
import { pile, plank, under, WET } from './yard.js?v=633';
import { half } from './plants.js?v=633';
import { TILE } from './terrain-render.js?v=633';
import { doneOf } from '../world/bridge.js?v=633';

const OV = 6;                                                                // cuánto pisa cada orilla, en píxeles del dibujo
const nail = (a, x, y) => a.put(x, y, M.iron, 1);
// Soga floja entre dos postes.
const rope = (a, x0, x1, y) => { for (let x = x0; x <= x1; x++) { const u = (x - x0) / Math.max(1, x1 - x0), s = Math.round(4 * u * (1 - u) * 1.6); a.put(x, y + s, M.rope, 3.6); a.put(x, y + s + 1, M.rope, 1.4); } };
const GAP = 1.2, SUN = 0.9;                                                   // la junta entre tablas, y cuánto más clara va la cara que da al cielo
function across(n) {                                                         // de oeste a este
  const L = n * 16 + OV * 2 - 1, WD = 11, H = 3, Q = 6, mx = 2, ty = 9, a = new Art(L + 4, ty + WD + H + Q + 2), [u, U] = under(a.w, a.h), x1 = mx + L - 1;
  U(mx + OV, ty + WD + H, n * 16, Q - 1, WET);
  const posts = []; for (let k = 0; k <= n; k++) posts.push(mx + OV + k * 16 - 1);
  for (const x of posts) a.box(x, ty - 7, 2, 8, M.beam, 2.4), a.box(x, ty - 7, 2, 1, M.beam, 4.8), a.box(x, ty - 6, 1, 6, M.beam, 3.6);
  for (let k = 0; k < n; k++) rope(a, posts[k] + 2, posts[k + 1] - 1, ty - 5);
  a.box(mx, ty, L, WD, M.wood, GAP);
  for (let x = mx, k = 0; x <= x1; x += 4, k++) { plank(a, x, ty - (nz(k, 4, 41) < 0.25 ? 1 : 0), Math.min(3, x1 - x + 1), WD, k); if (k % 2 === 0) { nail(a, x + 1, ty + 1); nail(a, x + 1, ty + WD - 2); } }
  a.add(mx, ty, L, WD, SUN); a.add(mx, ty, L, 1, -0.9);                       // la soga de atrás le hace sombra
  a.box(mx, ty + WD, L, 1, M.beam, 4.6); a.box(mx, ty + WD + 1, L, 2, M.beam, 1.6);
  for (let k = 0; k <= n; k++) { const x = posts[k]; if (k && k < n) pile(a, U, x, ty + WD + H - 1, Q, true); a.box(x, ty + WD - 2, 2, 4, M.beam, 2.2); a.box(x, ty + WD - 2, 2, 1, M.beam, 5); a.box(x, ty + WD - 1, 1, 3, M.beam, 3.6); }   // adelante, apenas un tope: no tapa al que cruza
  return { c: a.done(), u, ax: mx + OV, ay: ty - 7, ends: k => mx + OV + k * 16 };
}
const NORTH = 6;                                                             // el piso va corrido al sur (los pies): hacia el norte pisa la orilla con estos puntos de más
function down(n) {                                                           // de norte a sur
  const top = OV + NORTH, L = n * 16 + OV + top - 1, WD = 12, H = 3, Q = 5, mx = 5, ty = 8, a = new Art(WD + 11, ty + L + H + Q + 2), [u, U] = under(a.w, a.h), y1 = ty + L - 1;
  U(mx + WD, ty + top, 3, n * 16, WET);
  for (let k = 1; k < n; k++) { const y = ty + top + k * 16; pile(a, U, mx - 2, y, H + 5, true); pile(a, U, mx + WD, y, H + 5, true); }
  a.box(mx, ty, WD, L, M.wood, GAP);
  for (let y = ty, k = 0; y <= y1; y += 4, k++) { const o = nz(k, 2, 42) < 0.3 ? 1 : 0; plank(a, mx - o, y, WD + o + (nz(k, 4, 42) < 0.3 ? 1 : 0), Math.min(3, y1 - y + 1), k); if (k % 2 === 0) { nail(a, mx + 1, y + 1); nail(a, mx + WD - 2, y + 1); } }
  a.add(mx, ty, WD, L, SUN);
  a.box(mx, y1 + 1, WD, 1, M.beam, 4.6); a.box(mx, y1 + 2, WD, H - 1, M.beam, 1.6);
  for (const [x, o] of [[mx - 2, -1], [mx + WD, 1]]) for (let k = 0; k <= n; k++) {
    const y = ty + top + k * 16;
    if (k < n) for (let j = 1; j < 16; j++) { const s = Math.round(4 * (j / 16) * (1 - j / 16) * 1.6) * o; a.put(x + (o > 0 ? 1 : 0) + s, y - 5 + j, M.rope, 4); a.put(x + (o > 0 ? 0 : 1) + s, y - 5 + j, M.rope, 2); }
    a.box(x, y - 6, 2, 6, M.beam, 2.4); a.box(x, y - 6, 2, 1, M.beam, 5); a.box(x, y - 5, 1, 5, M.beam, 3.6);
  }
  return { c: a.done(), u, ax: mx - 2, ay: ty + top - 6, ends: k => ty + top + k * 16 };
}
export const bridgeFrame = (flat, n) => made(`BRIDGE|${flat ? 'E' : 'S'}|${n}`, () => (flat ? across(n) : down(n)));

export function drawBridges(ctx, cam, grid, picked, vw, vh) {
  const t = TILE * cam.z, S = t / 16;
  for (const b of grid.bridges) {
    const flat = !!b.dx, back = b.dx + b.dy < 0, art = bridgeFrame(flat, b.n), x0 = flat ? (back ? b.x - b.n : b.x + 1) : b.x, y0 = flat ? b.y : back ? b.y - b.n : b.y + 1;
    const ox = cam.x + x0 * t - art.ax * S, oy = cam.y + y0 * t - art.ay * S, W = art.c.width, H = art.c.height;
    if (ox > vw || oy > vh || ox + W * S < 0 || oy + H * S < 0) continue;
    const on = b === picked, c = (cam.z < 5 && !on ? half(framed(art.c, on)) : framed(art.c, on)), n = doneOf(grid, b), whole = n >= b.n;
    const put = () => { ctx.drawImage(art.u, ox, oy, W * S, H * S); ctx.drawImage(c, ox - S, oy - S, (W + 2) * S, (H + 2) * S); };
    if (whole) { put(); continue; }
    ctx.globalAlpha = 0.3; put(); ctx.globalAlpha = 1;                        // lo que falta
    const has = k => { const X = b.x + b.dx * (k + 1), Y = b.y + b.dy * (k + 1); return grid.built[Y * grid.w + X] === 18; };
    ctx.save(); ctx.beginPath();
    for (let k = 0; k < b.n; k++) {
      if (!has(k)) continue; const q = back ? b.n - 1 - k : k, a = q === 0 ? -9 : art.ends(q), z = q === b.n - 1 ? 999 : art.ends(q + 1) + 1;
      if (flat) ctx.rect(ox + a * S, oy - S, (z - a) * S, (H + 2) * S); else ctx.rect(ox - S, oy + a * S, (W + 2) * S, (z - a) * S);
    }
    ctx.clip(); put(); ctx.restore();
  }
}

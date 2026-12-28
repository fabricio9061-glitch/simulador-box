// Lo que se ve de las ballenas y la gente: la olla donde se derrite la grasa, la soga y el arpón del barco ballenero, y el horno de a bordo.
// El barco está en yard.js (boatArt); lo que pasa, en world/whaling.js.
import { TILE } from './terrain-render.js?v=520';
import { Art, M, made } from './build-kit.js?v=520';

// Olla de hierro sobre tres piedras, con el fuego abajo. f: cuadro de las llamas.
const pot = f => made(`WHALEPOT|${f}`, () => {
  const a = new Art(18, 18);
  for (const x of [2, 13]) a.box(x, 13, 3, 3, M.stone, 3);
  a.box(5, 15, 8, 1, M.bark, 3);
  for (let x = 5; x < 13; x++) { const h = 1 + ((x * 5 + f * 3) % 4); for (let y = 14; y > 14 - h; y--) a.put(x, y, M.fire, y > 13 ? 4.6 : 3); }
  for (let y = 5; y < 12; y++) for (let x = 3; x < 15; x++) { const u = (x - 8.5) / 6, v = (y - 7) / 5; if (u * u + Math.max(0, v) ** 2 * 1.1 <= 1) a.put(x, y, M.iron, 3.4 - (x - 3) * 0.2 - (y - 5) * 0.12); }
  a.box(3, 4, 12, 1, M.iron, 4.4); a.box(5, 4, 8, 1, M.gold, 3.6); a.put(6 + f * 2, 4, M.gold, 5); a.put(11 - f, 4, M.gold, 2.4);   // el aceite, con burbujas
  return a.done();
});
function steam(ctx, x, y, P, t, n, col) {
  for (let k = 0; k < n; k++) {
    const u = (t / 1500 + k / n) % 1, s = Math.ceil(P * (1 + u * 2));
    ctx.globalAlpha = (1 - u) * 0.45; ctx.fillStyle = col;
    ctx.fillRect(Math.round(x + Math.sin(u * 5 + k * 2) * 2 * P), Math.round(y - u * 16 * P), s, s);
  }
  ctx.globalAlpha = 1;
}
// x, y: el suelo donde apoya; P: un píxel del dibujo.
export function drawPot(ctx, x, y, P, t) {
  const c = pot(Math.floor(t / 160) % 3);
  ctx.drawImage(c, Math.round(x - 9 * P), Math.round(y - 16 * P), 18 * P, 18 * P);
  steam(ctx, x, y - 13 * P, P, t, 4, '#f2ece0');
}
// El bote chico del ballenero, con un remo que va y viene: va por delante del que rema.
const skiff = () => made('SKIFF', () => {
  const a = new Art(20, 7);
  for (let x = 1; x < 19; x++) { const e = (x - 9.5) / 9.5, top = Math.round(2 * e * e * e * e), h = Math.round(5 * (1 - e * e * 0.7)); for (let y = 2 - top; y < 2 - top + h; y++) a.put(x, y, y === 2 - top ? M.wood : M.white, y === 2 - top ? 3.6 : 4.4 - y * 0.6); }
  return a.done();
});
export function drawSkiff(ctx, x, y, S, face, t) {
  const o = Math.sin(t / 260);
  ctx.drawImage(skiff(), Math.round(x - 10 * S), Math.round(y - 4 * S), 20 * S, 7 * S);
  ctx.strokeStyle = '#94704c'; ctx.lineWidth = S; ctx.beginPath(); ctx.moveTo(x + 2 * S * face, y - 6 * S); ctx.lineTo(x + (o * 5 - 2) * S * face, y + (2 + Math.cos(t / 260)) * S); ctx.stroke();
}
// Humo del horno mientras derriten la grasa en alta mar. S: un píxel del barco.
export const drawHeat = (ctx, x, y, S, t) => steam(ctx, x, y, S, t, 6, '#5c5660');
// La soga del arpón: de la proa a la ballena, tirante; recién tirado, el arpón va volando.
export function drawRope(ctx, grid, cam, p, boat, id) {
  const T = boat.trip; if (!T) return;
  const t = TILE * cam.z, P = Math.max(1, Math.round(t / 24)), x0 = cam.x + (p.x + 1.9 * (p.face ?? 1)) * t, y0 = cam.y + (p.y - 0.75) * t, now = (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0);
  const line = (x1, y1, sag, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1); ctx.stroke(); };
  if (T.shot && now - T.shot[0] < 7 && now >= T.shot[0]) {
    const u = (now - T.shot[0]) / 7, x = x0 + (cam.x + T.shot[1] * t - x0) * u, y = y0 + (cam.y + T.shot[2] * t - y0) * u - Math.sin(u * Math.PI) * t * 0.5, a = Math.atan2(cam.y + T.shot[2] * t - y0, cam.x + T.shot[1] * t - x0);
    line(x, y, t * 0.3, P, '#c8ac78');
    ctx.strokeStyle = '#7a583e'; ctx.lineWidth = P * 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * t * 0.9, y + Math.sin(a) * t * 0.9); ctx.stroke();
    return;
  }
  if (T.ph !== 'tow') return;
  const o = grid.critters.find(c => c.k === 'whale' && c.line === id && !c.gone); if (!o) return;
  const ox = cam.x + (o.rx ?? o.x) * t, oy = cam.y + ((o.ry ?? o.y) - 0.15) * t;
  line(ox, oy, t * 0.12 * (1 + (o.tire ?? 0) * 3), P, '#c8ac78');
  ctx.fillStyle = '#7a583e'; ctx.fillRect(Math.round(ox - P), Math.round(oy - 4 * P), 2 * P, 5 * P);   // el mango del arpón
}

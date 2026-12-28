// Termiteros: torres de barro rojizo de la sabana (world/savanna.js). El bultito de tierra de alrededor lo pinta el suelo (diggings.js), como en
// cualquier hormiguero; la torre va acá, en el orden de quienes caminan, para que el que pasa por detrás quede tapado.
import { owns } from './pointed.js?v=546';
import { TILE } from './terrain-render.js?v=546';
import { isTermite } from '../world/savanna.js';
import { termiteFrame } from './plants.js?v=546';
import { onWall } from '../world/termites.js';
import { termiteLook, FOOT } from '../world/termite-tower.js';
export { termiteLook };

export function termiteItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z;
  for (const a of grid.anthills ?? []) {
    if (a.dead) continue;
    const sx = cam.x + a.x * t, sy = cam.y + a.y * t;
    if (sx > -2 * t && sy > -t && sx < vw + t && sy < vh + 3 * t && isTermite(grid, a)) list.push({ termite: a, x: a.x + 0.5, y: a.y + FOOT - 0.15 });
  }
}
// Las termitas, de a una (world/termites.js): la obrera es pálida, de panza gorda y cabeza ámbar; el soldado, más largo, con la cabeza grande y
// oscura y las mandíbulas afuera; las que nacen para fundar son marrones, y con alas mientras vuelan. Lo que se ve que hacen es lo que hacen.
// R: rectángulo en píxeles de pantalla; (x, y): el piso; s: lado del píxel; mode: 'up' o 'down' en la pared, si no de costado.
const PALE = '#ecd8b0', SHINE = '#fbf0d4', HEAD = '#c0702c', RUST = '#8a3f1c', EDGE = '#5a3626', STRAW = '#a8b83c', MUD = '#7c4226', DARK = '#4a2c20', DARK2 = '#6e4630';
export function termiteBody(R, b, x, y, s, timeMs) {
  const f = b.face < 0 ? -1 : 1, big = b.role === 'soldier', bride = b.role === 'alate' || (!b.a && b.role !== 'worker'), B = bride ? DARK2 : PALE, H = bride ? DARK : big ? RUST : HEAD;
  const step = b._d != null ? Math.floor(b._d / 0.045) % 2 : 0, U = (q, h, w, t, c) => R(x + (f > 0 ? q : -q - w) * s, y - h * s, w * s, t * s, c);
  if (b.z > 0.03 && b.up) {                                               // de espaldas, trepando o bajando por la pared
    const V = (q, h, w, t, c) => R(x + q * s, y - (b.up > 0 ? h : 1.2 - h + t) * s, w * s, t * s, c);
    V(-1.1, step ? 1.4 : 1, 2.6, 0.4, EDGE); V(-1.1, step ? 0.4 : 0.8, 2.6, 0.4, EDGE);
    V(-0.6, 1.2, 1.6, 1.9, B); V(-0.4, 0.9, 0.5, 0.9, bride ? B : SHINE); V(-0.4, 2, 1.2, 0.9, H);
    if (big) { V(-0.6, 2.5, 0.5, 0.6, EDGE); V(0.5, 2.5, 0.5, 0.6, EDGE); }
    if (b.carry === 'mud') V(-0.3, 2.8, 1, 0.9, MUD);
    return;
  }
  const fly = b.s === 'wing', bite = b.s === 'swarm' && Math.floor(timeMs / 110 + b.ph) % 2;
  if (!fly) for (let i = -1; i <= 1; i++) U(i * 0.8 + (step === (i & 1) ? 0.3 : -0.2), 0.4, 0.5, 0.5, EDGE);
  U(-2, 1.2, 1.9, 1, B); if (!bride) U(-1.8, 1.3, 1, 0.45, SHINE); U(-0.2, 1.1, 0.9, 0.8, B); // panza y pecho
  if (big) { U(0.6, 1.5, 1.5, 1.3, H); U(2, bite ? 1.6 : 1.3, 0.9, 0.4, EDGE); U(2, bite ? 0.4 : 0.8, 0.9, 0.4, EDGE); }
  else { U(0.6, 1.3, 1, 1, H); U(1.5, 1.6, 0.5, 0.4, EDGE); }
  if (b.carry === 'grass') U(-1, 2.1, 3.4, 0.6, STRAW);
  if (b.pellet && b.s === 'mud' && !b.path?.length || b.carry === 'mud') U(1.5, 0.9, 1, 0.9, MUD);
  if (fly) { const up = Math.floor(timeMs / 45 + b.ph * 5) % 2; R(x + (f > 0 ? -2.6 : -0.8) * s, y - (up ? 3 : 1.9) * s, 3.4 * s, (up ? 1.7 : 0.8) * s, 'rgba(236,226,204,0.75)'); }
}
export function drawTermite(ctx, cam, a, picked, timeMs = 0, grid = null, pick = null) {
  const t = TILE * cam.z, S = t / 16, v = termiteLook(a), img = termiteFrame(v, picked), x = cam.x + (a.x + 0.5) * t, y = cam.y + (a.y + FOOT) * t;
  const x0 = Math.round(x - img.width * S / 2), y0 = Math.round(y - (img.height - 2) * S);
  ctx.drawImage(img, x0, y0, img.width * S, img.height * S);
  if (S < 1.9 || !grid) return;                                           // de más lejos serían puntitos que titilan
  const s = S * 0.55; let ox = 0, oy = 0, over = null;                    // las que andan por la pared van encima de la torre
  const R = (X, Y, w, h, c) => { ctx.fillStyle = over ?? c; ctx.fillRect(Math.round(X + ox), Math.round(Y + oy), Math.ceil(w), Math.ceil(h)); };
  for (const b of a._m ?? []) {
    if (b.inside || b.gone || !onWall(b)) continue;
    const X = cam.x + b.x * t, Y = cam.y + (b.y - b.z) * t; owns('bug', b);
    if (b === pick) { over = '#f2c94c'; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { ox = dx * s; oy = dy * s; termiteBody(R, b, X, Y, s, timeMs); } over = null; ox = oy = 0; }
    termiteBody(R, b, X, Y, s, timeMs);
  }
}

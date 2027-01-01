// El erizo africano, armado por partes como los demás (critter-rig.js):
// · el lomo es una cúpula de púas pintadas una por una: base oscura, medio marrón y punta crema, peinadas para atrás al caminar y paradas al asustarse;
// · la cara, la panza y las patas son blancas, con una sombra marrón alrededor del ojo, el hocico en punta y la nariz negra, que no para de moverse;
// · cerrado es una bola: púas para todos lados y, un rato antes de abrirse, asoma la nariz;
// · con un sabor nuevo dobla la cabeza hacia el lomo y se deja la espuma en las púas.
// El colchón de hojas donde duerme va aparte (drawBeds), debajo de todos.
import { voval } from './flesh.js?v=886';
import { bake, clamp, frac, line, px, R, stepOn } from './rig-kit.js?v=886';
import { TILE } from './terrain-render.js?v=886';
import { hash } from '../core/rng.js';
import { hedgeBeds } from '../world/hedgehog.js';

const FACE = { base: '#e8dcc8', back: '#d8c8ae', belly: '#f6efe2', backAt: -0.45, bellyAt: 0.3 }, UNDER = { base: '#cdbda2', back: '#8a745c', belly: '#efe5d3', backAt: -0.7, bellyAt: 0.1 };
const Q = ['#33261f', '#5a4333', '#8a6c50', '#c7ab84', '#f1e4c8'], QK = ['#7a6457', '#a08a78', '#cbb9a4', '#e8dccb', '#fffaf0'], LEG = '#d9b8a2', LEGD = '#a98672', RIM = '#1c1512';
// Una púa: nace en (x, y), sale para (dx, dy) y mide n puntos.
function quill(x, y, dx, dy, n, C, lit) { for (let k = 0; k < n; k++) { const f = k / Math.max(1, n - 1); px(Math.round(x + dx * k), Math.round(y + dy * k), C[clamp(Math.round((f < 0.35 ? 0.4 : f < 0.7 ? 1.7 : 3.4) + lit), 0, 4)]); } }
// La cúpula: púas en filas, de atrás para adelante y de abajo para arriba, cada una un poco distinta.
function coat(cx, cy, rx, ry, low, lay, C, len, foam = 0) {
  for (let j = -Math.floor(ry); j <= low; j++) for (let i = -Math.floor(rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) px(Math.round(cx + i), Math.round(cy + j), C[j < -ry * 0.35 ? 1 : 0]);
  const rows = Math.max(3, Math.round(ry / 1.5));
  for (let r = 0; r < rows; r++) {
    const e = 1 - r / rows, m = Math.max(4, Math.round(rx * 1.5 * (0.45 + 0.55 * e)));
    for (let k = 0; k <= m; k++) {
      const h = hash(k, r, 5), a = Math.PI * (1 - (k + (r & 1) * 0.5) / m), X = Math.cos(a) * rx * e * 0.94, Y = -Math.sin(a) * ry * e * 0.94; if (Y > low) continue;
      const ox = Math.cos(a), oy = -Math.sin(a), dx = ox * (1 - lay) - lay * 0.95 + (h - 0.5) * 0.3, dy = oy * (1 - lay) + lay * 0.12 - 0.12 + (hash(k, r, 6) - 0.5) * 0.3, l = Math.hypot(dx, dy) || 1;
      quill(cx + X, cy + Y, dx / l, dy / l, len + (h > 0.6 ? 1 : 0), C, -oy * 0.5 - ox * 0.35 - 0.2);
    }
  }
  for (let k = 0; k < foam; k++) { const a = 1.7 + hash(k, 3, 8) * 1.2, e = 0.55 + hash(k, 4, 8) * 0.45, X = Math.round(cx + Math.cos(a) * rx * e), Y = Math.round(cy - Math.sin(a) * ry * e); px(X, Y, '#ffffff'); px(X + 1, Y, '#e6eef2'); }
}
function ball(cx, cy, r, C, len, puff) {                                  // la bola: púas en todas las direcciones, desde el medio para afuera
  for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r * 1.12); i <= r * 1.12; i++) if ((i / (r * 1.12)) ** 2 + (j / r) ** 2 <= 1) px(Math.round(cx + i), Math.round(cy + j), C[j < 0 ? 1 : 0]);
  for (let q = 4; q >= 0; q--) { const e = 0.16 + q * 0.2, m = Math.round(6 + q * 5.5); for (let k = 0; k < m; k++) { const a = (k + hash(k, q, 2) * 0.7) / m * 6.283, u = Math.cos(a), v = Math.sin(a); quill(cx + u * r * 1.12 * e, cy + v * r * e, u + (hash(k, q, 3) - 0.5) * 0.5, v + (hash(k, q, 4) - 0.5) * 0.5 - 0.15, len + puff, C, -v * 0.8 - u * 0.4 - 0.1); } }
}
function face(x, y, a, t, c, ear, mouth, back = 1) {                                // la cabeza: (x, y) es el medio; a, para dónde apunta el hocico
  const ca = Math.cos(a), sa = Math.sin(a), at = (f, s) => [x + ca * f - sa * s * back, y + sa * f + ca * s * back];   // back: -1 si mira para atrás
  voval(x, y, 4.8, 4.1, FACE, { seam: true });
  const tip = at(6.6, 0.6), mid = at(3.6, 0.5); line(mid[0], mid[1], tip[0], tip[1], '#e2d2ba', 3); line(...at(3.4, -0.7), ...at(6, -0.4), '#a98a70', 1);
  px(Math.round(tip[0] + ca), Math.round(tip[1] + sa), '#1a1212'); px(Math.round(tip[0] + ca), Math.round(tip[1] + sa) - 1, '#3a2a2a');
  if (mouth) { const m = at(5, 2.4); px(Math.round(m[0]), Math.round(m[1]), '#b05a5a'); }
  const e = at(1.8, -0.7); R(Math.round(e[0]) - 1, Math.round(e[1]) - 1, 3, 3, '#b99c80'); if (c.s === 'pup' || c._blink) R(Math.round(e[0]) - 1, Math.round(e[1]), 2, 1, '#4a3428'); else { R(Math.round(e[0]) - 1, Math.round(e[1]) - 1, 2, 2, '#120c0a'); px(Math.round(e[0]) - 1, Math.round(e[1]) - 1, '#d8e4ea'); }
  if (ear) { const o = at(-1.8, -3); R(Math.round(o[0]) - 1, Math.round(o[1]) - 2, 3, 3, '#a98a78'); px(Math.round(o[0]), Math.round(o[1]) - 1, '#d9a898'); px(Math.round(o[0]) - 1, Math.round(o[1]) - 2, '#7a6050'); }
  for (let k = 0; k < 2; k++) { const w = at(4.6 - k * 1.4, 1.9 + k * 0.3); px(Math.round(w[0]), Math.round(w[1]), '#b8a48c'); }   // de donde salen los bigotes
}
export function hedgehogBody(c, s, t, o) {
  const W = 56, H = 44, ox = 25, oy = 38, kid = !!c.young && (c.sz ?? 1) < 0.5, C = kid ? QK : Q, S = c.dead ? 'walk' : c.s, r1 = v => Math.round(v * 2) / 2;
  const row = stepOn(s, 7), walk = S === 'walk' || S === 'chase' || S === 'nibble', beat = Math.floor(t * 7), shut = S === 'curl' || S === 'den' || S === 'pup', huff = S === 'curl' && c.huff && (c._now ?? 0) - c.huff < 40;
  const breath = r1(Math.sin(t * (S === 'den' ? 1.1 : 2.4) + s.ph) * 0.6), nod = r1(S === 'still' ? Math.sin(t * 2.2 + s.q * 7) * 2.2 : walk ? 1.4 + Math.sin(t * 5 + s.q) * 0.9 : S === 'eat' ? 2.4 + Math.sin(t * 11) * 0.8 : 0), twitch = Math.floor(t * 9) % 3 === 0 ? 0.5 : 0;
  const peek = S === 'curl' && c.t < 34 ? clamp((34 - c.t) / 26, 0, 1) : 0, foam = S === 'froth' ? Math.min(14, 2 + Math.floor((190 - (c.t ?? 0)) / 13)) : 0, hop = huff ? (beat % 2) * 2 : 0;
  c._blink = !c.dead && frac(t * 0.21 + s.q) < 0.03;
  const key = [kid ? 1 : 0, shut ? 'b' : S === 'froth' ? 'f' : S === 'court' ? 'c' : S === 'eat' ? 'e' : 'w', walk ? Math.round(frac(row) * 8) : 0, breath, nod, twitch, r1(peek * 3), foam, hop, c._blink ? 1 : 0, S === 'eat' ? c.ate : '', S === 'froth' ? beat % 6 : 0].join('|');
  const img = bake(s, key, W, H, () => {
    if (shut) {
      const r = 8.2 + breath * 0.25, y = oy - r - 0.5 - hop;
      if (peek) { const X = ox + 6 + peek * 4; voval(X - 2, oy - 4, 3.6, 3, FACE); line(X, oy - 3.6, X + 2.6, oy - 3.2 + twitch, '#e2d2ba', 2); px(Math.round(X + 3.6), Math.round(oy - 3.4 + twitch), '#1a1212'); }
      ball(ox, y, r, C, 3, S === 'curl' ? 1 : 0);
      if (peek) return;
      line(ox + 2, oy - 2.4 - hop, ox + 6, oy - 4.4 - hop, '#d8c8ae', 1); px(ox + 7, Math.round(oy - 5 - hop), '#b99c80');   // la rendija por donde guarda la cara
      return;
    }
    const lift = S === 'court' && c.sex === 'F' ? 0.15 : walk ? 0.62 : 0.5, by = oy - 8.4 - breath * 0.3 - (walk ? Math.abs(Math.sin(row * 6.283)) * 0.5 : 0);
    const leg = (x, off, near) => { const u = frac(row + off), st = !walk ? 0 : u < 0.55 ? 1 - u / 0.55 * 2 : (u - 0.55) / 0.45 * 2 - 1, up = !walk || u < 0.55 ? 0 : Math.sin((u - 0.55) / 0.45 * Math.PI) * 2, X = Math.round(ox + x + st * 2), Y = Math.round(oy - (near ? 0 : 1) - up); line(ox + x, oy - 5, X, Y - 1, near ? LEG : LEGD, 2); R(X, Y - 1, 3, 1, near ? LEG : LEGD); };
    leg(-6, 0.5, false); leg(6, 0, false);
    voval(ox + 0.5, oy - 5, 10.4, 4.2, UNDER);
    if (S === 'froth') {                                                  // torcido: la cabeza vuelta hacia el lomo, lamiéndose las púas
      coat(ox - 0.5, by + 1.6, 11, 9, 0.9, 0.3, C, 3, foam);
      const lick = Math.sin(t * 8) * 1.3; face(ox + 6.5, by - 1.6 + lick * 0.4, Math.PI + 0.6 + lick * 0.05, t, c, true, true, -1); line(ox + 1 + lick, by + 1 - lick, ox - 1 + lick, by + 1.6 - lick, '#e08a90', 2);
      for (let k = 0; k < 5; k++) px(Math.round(ox + 1 + hash(k, beat % 6, 3) * 4), Math.round(by + 1 + hash(k, beat % 6, 4) * 3), '#ffffff');
    } else {
      const hx = ox + 10.4, hy = oy - 6.4 + nod * 0.55 - breath * 0.3;
      coat(ox - 0.8, by + 1.6, 11, 9, 0.9, lift, C, 3, 0);
      face(hx, hy, 0.12 + nod * 0.13 + twitch * 0.1, t, c, true, S === 'eat');
      for (let k = 0; k < 5; k++) quill(ox + 7.2 + k * 0.3, by - 3.4 + k * 1.1, S === 'court' && c.sex === 'F' ? 0.6 : -0.5, -0.9, 3, C, 0.6);   // el flequillo de púas de la frente
      if (S === 'eat') { const X = Math.round(hx + 7), Y = oy - 1, col = c.ate === 'scorpion' ? '#c89a4a' : c.ate === 'isoca' || c.ate === 'maggot' ? '#f0e4c4' : c.ate === 'caterpillar' ? '#7aa84a' : c.ate === 'frutos' || c.ate === 'bayas' ? '#c8443c' : c.ate === 'worm' ? '#d08478' : '#4a3424'; R(X - 1, Y - 1, 4, 2, col); px(X + 3, Y - 2, col); }
    }
    leg(-5, 0, true); leg(5, 0.5, true);
  }, RIM);
  return { img, ax: ox, ay: oy };
}

// El refugio: un hueco con hojas secas. Se dibuja aunque haya salido, así se ve dónde duerme.
const NEST = 0.5;                                                         // apenas más ancho que el erizo hecho una bola
const BEDS = new Map(), LEAF = ['#5a3f28', '#7a5632', '#9a7040', '#b98c50', '#8a5a34'];
function bed(v, full) {
  const key = v * 2 + full; let c = BEDS.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = 40; c.height = 22; const x = c.getContext('2d');
  x.fillStyle = 'rgba(30,22,18,0.3)'; for (let j = -5; j <= 5; j++) { const w = Math.sqrt(1 - (j / 5.5) ** 2) * 14; x.fillRect(Math.round(20 - w), 12 + j, Math.round(w * 2), 1); }
  for (let n = 0; n < 78 + full * 26; n++) { const a = hash(n, v, 21) * 6.283, e = 0.35 + Math.sqrt(hash(n, v, 22)) * 0.75, X = Math.round(20 + Math.cos(a) * 14 * e), Y = Math.round(12 + Math.sin(a) * 6 * e), k = Math.floor(hash(n, v, 23) * 5), f = hash(n, v, 24) > 0.5 ? 1 : -1; x.fillStyle = LEAF[k]; x.fillRect(X, Y, 2, 1); x.fillRect(X + f, Y - 1, 2, 1); x.fillStyle = k > 1 ? '#d0a668' : '#6a4a2e'; x.fillRect(X + (f > 0 ? 2 : 0), Y - 1, 1, 1); }
  BEDS.set(key, c); return c;
}
export function drawBeds(ctx, grid, cam, vw, vh) {
  const t = TILE * cam.z, p = t / 32 * NEST;
  for (const [X, Y, full] of hedgeBeds(grid)) { const x = cam.x + X * t, y = cam.y + Y * t; if (x < -t || y < -t || x > vw + t || y > vh + t) continue; const c = bed(Math.floor(hash(X * 2, Y * 2, 3) * 5), full); ctx.drawImage(c, Math.round(x - 20 * p), Math.round(y - 15 * p), Math.round(c.width * p), Math.round(c.height * p)); }
}
// El borde amarillo del refugio elegido.
let edge = null;
export function drawBedPick(ctx, cam, X, Y) {
  if (!edge) {
    const src = bed(0, 1), w = src.width, h = src.height, a = src.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200;
    edge = document.createElement('canvas'); edge.width = w + 2; edge.height = h + 2; const g = edge.getContext('2d'); g.fillStyle = '#f2c94c';
    for (let y = -1; y <= h; y++) { const xs = []; for (let x = 0; x < w; x++) if (on(x, y) || on(x, y - 1) || on(x, y + 1)) xs.push(x); if (!xs.length) continue; const l = Math.min(...xs), r = Math.max(...xs), solid = xs.filter(x => on(x, y)).length; if (solid < 3) g.fillRect(l + 1, y + 1, r - l + 1, 1); else { g.fillRect(l, y + 1, 1, 1); g.fillRect(r + 2, y + 1, 1, 1); } }
  }
  const t = TILE * cam.z, p = t / 32 * NEST; ctx.drawImage(edge, Math.round(cam.x + X * t - 21 * p), Math.round(cam.y + Y * t - 16 * p), Math.round(edge.width * p), Math.round(edge.height * p));
}

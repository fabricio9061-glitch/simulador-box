// Nidos de pasto (la jabalina, el pato, el cocodrilo): briznas de verdad, una por una, con el mismo grano que el pasto de alrededor.
// El suelo pone el lugar pisado (straw en diggings.js) y acá van las briznas: curvas cortas que siguen la vuelta y se tapan unas a
// otras, la ronda levantada con luz de un lado y sombra del otro, el hueco oscuro, y algunas sueltas que se pierden en el pasto.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { digList, GX } from './ground.js?v=261';

const TONES = ['#4a3c2a', '#665232', '#867040', '#a68e50', '#c4ac66', '#dcc884', '#efe2ac'], MUD = ['#4e3a2c', '#664c36', '#7e6044'], GREEN = ['#5f7d3a', '#7f9c48'];
function paint(p) {
  const RX = p.rx * 2, RY = p.ry * 2, w = Math.ceil(RX * 2 + 14), h = Math.ceil(RY * 2 + 14), cx = w / 2, cy = h / 2, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = w; c.height = h;
  const r = (i, k) => hash(i, k, p.sd), dot = (X, Y, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), 1, 1); };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {                 // el fondo: hueco en sombra, o la panza del montículo
    const u = (X + 0.5 - cx) / RX, v = (Y + 0.5 - cy) / RY, q = Math.hypot(u, v);
    if (q < 0.8 + (hash(X >> 1, Y >> 1, p.sd) - 0.5) * 0.2 && hash(X, Y, p.sd + 8) > (p.thin ?? 0)) dot(X, Y, p.heap ? TONES[hash(X, Y, p.sd + 1) > 0.5 ? 1 : 2] : TONES[v < -0.12 ? 0 : hash(X, Y, p.sd + 1) > 0.6 ? 2 : 1]);
  }
  const n = Math.round((RX + RY) * (p.heap ? 11 : 9)), all = [];
  for (let i = 0; i < n; i++) {
    const a = r(i, 1) * 6.283, loose = i % 9 === 0, q = p.heap ? Math.sqrt(r(i, 2)) * 1.05 : loose ? 1 + r(i, 2) * 0.32 : 0.52 + r(i, 2) * 0.48;
    all.push([a, q, loose, i]);
  }
  all.sort((s, t) => (s[2] ? -9 : p.heap ? -s[1] * 3 : Math.sin(s[0]) * s[1]) - (t[2] ? -9 : p.heap ? -t[1] * 3 : Math.sin(t[0]) * t[1]));
  for (const [a, q, loose, i] of all) {
    if (r(i, 6) < (p.thin ?? 0)) continue;
    const len = loose ? 3 + r(i, 3) * 2 : 4 + r(i, 3) * 5, dir = r(i, 4) > 0.5 ? 1 : -1, drift = (r(i, 5) - 0.5) * (loose ? 0.9 : 0.35), fresh = r(i, 7) < 0.1, mud = p.heap && r(i, 7) > 0.84;
    let lx = null, ly = null;
    for (let k = 0; k < len; k++) {
      const b = a + dir * k / ((RX + RY) / 2 * q + 1), z = q + drift * k / len, up = p.heap ? (1 - z) * RY * 0.5 : z > 0.45 && z < 1.05 ? 1.6 : 0, X = Math.round(cx + Math.cos(b) * z * RX), Y = Math.round(cy + Math.sin(b) * z * RY - up);
      if (X === lx && Y === ly) continue; lx = X; ly = Y;
      const out = z > 0.76 ? 1 : -1, lit = (-Math.cos(b) * 0.7 - Math.sin(b) * 0.75) * (p.heap ? 1 : out);       // la luz viene de arriba a la izquierda
      const t = Math.max(0, Math.min(6, Math.round(3.1 + lit * 1.5 + (r(i, 9) - 0.5) * 2.6 + (k === 0 || k >= len - 1 ? -0.8 : 0))));
      dot(X, Y, mud ? MUD[Math.min(2, t >> 1)] : fresh ? GREEN[t > 3 ? 1 : 0] : TONES[t]);
    }
  }
  return c;
}
export function drawNests(ctx, cam, vw, vh, snowy = 0) {
  const s = TILE * cam.z / GX;
  for (const w of digList()) {
    if (!w.p.nest) continue;
    const { p } = w, x = cam.x + p.cx * s, y = cam.y + p.foot * s;
    if (x < -40 * s || y < -40 * s || x > vw + 40 * s || y > vh + 40 * s) continue;
    const c = (w.pic ??= paint(p)), k = s / 2;
    ctx.globalAlpha = 1 - snowy * 0.45;                                      // la nieve lo empolva
    ctx.drawImage(c, x - c.width / 2 * k, y - c.height / 2 * k, c.width * k, c.height * k);
    ctx.globalAlpha = 1;
  }
}

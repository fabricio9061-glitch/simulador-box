// El refugio provisional (world/lean-to.js): bajo, para uno o dos, con la boca al sur y el que duerme asomando la manta. Cada raza lo hace con lo suyo. A 32 puntos por casilla, con los materiales
// de build-kit.js. A medio hacer se ven las varas; al final de sus días, las hojas secas y los huecos.
import { Art, M, dye, framed, nz, keeper } from './build-kit.js?v=949';
import { leanLeft } from '../world/lean-to.js?v=949';

const W = 108, H = 68, CX = 53, FOOT = 58, PI = Math.PI;
const HIDE = dye('#8a6242'), DARK = dye('#5f4634'), PALE = dye('#b8946a'), BONE = dye('#e6dcc0'), DRY = dye('#a3793f'), RUST = dye('#8a5a34'), LILA = dye('#8d78b4'), GLOW = dye('#63e0d4'), WOOL = [dye('#b5564a'), dye('#4f7aa8'), dye('#c9a24e')], HAIR = [dye('#4a3020'), dye('#8a5a30'), dye('#2c2430')];
const SKIN = dye('#d9a27a');
const keep = keeper(160);
const rock = (A, x, y, w, h, t = 0) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((i - (w - 1) / 2) / (w / 2 + 0.15)) ** 2 + ((j - (h - 1) / 2) / (h / 2 + 0.25)) ** 2 <= 1.05) A.put(x + i, y + j, M.stone, 4.5 - j * 3 / h - i * 0.12 + t); };
// Medio ancho a cada altura (v: 0 arriba, 1 abajo): a dos aguas o redondeado.
const SHAPE = { tent: v => 4 + 34 * v ** 0.92, round: v => 36 * Math.sqrt(Math.max(0, 1 - (1 - v) ** 2.2)) };
const KIND = { dwarf: { s: 'round', h: 31 }, elf: { s: 'round', h: 40 }, orc: { s: 'tent', h: 42 }, alien: { s: 'round', h: 33 }, neander: { s: 'round', h: 32 }, folk: { s: 'tent', h: 39 } };

// Las hojas: manojos que se pisan, cada uno con su luz. dry: cuánto se secaron (0 a 1).
function thatch(A, x, y, u, v, dry, k) {
  let on = null, top = -1e9; const gy0 = Math.floor(y / 4);                // cada manojo cuelga y tapa al de abajo
  for (let gy = gy0 - 1; gy <= gy0 + 2; gy++) for (let gx = Math.floor(x / 6) - 1; gx <= Math.floor(x / 6) + 1; gx++) {
    const px = gx * 6 + nz(gx, gy, k) * 6, py = gy * 4 + nz(gx, gy, k + 7) * 3, dx = (x - px) / 4.6, dy = (y - py) / 4.4; if (dx * dx + dy * dy > 1 || dy > 0.5) continue;
    const z = py + nz(gx, gy, k + 3) * 3; if (z > top) { top = z; on = [gx, gy, dx, dy]; }
  }
  const s = on ? nz(on[0], on[1], k + 11) : 0.9, m = s < dry * 0.95 ? (s * 37 % 1 < 0.5 ? DRY : RUST) : s > 0.66 ? M.moss : M.leaf;
  A.roof(CX + x, FOOT - y - 1, m, on ? 3 - u * 1.1 + (1 - v) * 0.7 + on[3] * 1.5 + 0.6 - Math.abs(on[2]) * 0.5 + (Math.round(x + y) % 3 === 0 ? 0.35 : 0) + (s - 0.5) * 0.7 : 1.3);
}
function hides(A, x, y, u, v, k) {
  let a = 0, b = 1e9, c = 1e9; for (let i = 0; i < 8; i++) { const px = -30 + (i % 4) * 20 + (i > 3 ? 9 : 0), py = i > 3 ? 27 : 9, d = Math.hypot((x - px) * 0.8, y - py); if (d < b) { c = b; b = d; a = i; } else if (d < c) c = d; }
  A.roof(CX + x, FOOT - y - 1, [HIDE, DARK, PALE][(a * 2 + k) % 3], (c - b < 1.3 ? 1.9 : 3.4) - u * 1.1 + (1 - v) * 0.7 + (nz(x >> 1, y >> 1, a) - 0.5) * 0.8);
}
export function leanArt(make, done = 1, dry = 0, sleepers = 0, seed = 0, snow = 0) {
  const K = KIND[make] ?? KIND.folk, race = KIND[make] ? make : 'folk', A = new Art(W, H), h = K.h, R = SHAPE[K.s], cover = Math.max(0, (done - 0.4) / 0.6), mw = v => (K.s === 'tent' ? 1 + 15 * v : 15 * Math.sqrt(Math.max(0, 1 - (1 - v) ** 2.2))), mh = Math.round(h * 0.66);
  // las varas
  if (race === 'dwarf') { const n = Math.round(Math.min(1, done / 0.55) * 26); for (let i = 0; i < n; i++) { const row = Math.floor(i / 9), s = i % 9, x = -36 + s * 8 + (row % 2) * 3; if (row < 3) rock(A, CX + x, FOOT - 7 - row * 6, 9, 7, x > 10 ? -0.7 : 0); } }
  else if (race !== 'alien') for (const a of K.s === 'tent' ? [-36, -25, -13, 12, 24, 35] : [-35, -26, -15, 15, 26, 35]) if (done * 7 > (Math.abs(a) % 6)) {
    const bark = race === 'elf' ? M.moss : race === 'folk' ? M.bark : M.log;
    for (let k = 0; k <= 40; k++) { const u = k / 40, x = K.s === 'tent' ? a * (1 - u) + Math.sign(a) * -4 * u : a * Math.cos(u * PI / 2), y = K.s === 'tent' ? u * (h + 5) : Math.sin(u * PI / 2) * h; A.box(Math.round(CX + x), Math.round(FOOT - 2 - y), 2, 2, bark, a < 0 ? 4 : 2.8); }
  }
  // lo de arriba, desde abajo
  for (let y = 0; y < h; y++) {
    const v = 1 - y / h, r = R(v); if (y / h > (race === 'alien' ? done : cover)) break;
    for (let x = -Math.round(r); x <= r; x++) {
      const u = x / 36; if (Math.abs(x) >= r - 1.5 && nz(x, y, 3 + seed) < 0.45) continue;            // el borde, desparejo
      if (race === 'alien') { A.roof(CX + x, FOOT - y - 1, LILA, 3.5 - u * 1.5 + (1 - v) * 0.9 + Math.sin(y * 0.9 + x * 0.12) * 0.35); continue; }
      if (dry > 0.6 && nz(x >> 2, y >> 2, 21 + seed) < (dry - 0.6) * 0.5) { A.put(CX + x, FOOT - y - 1, M.dark, 1.2); continue; }   // ya se ve para adentro
      if (race === 'dwarf') { if (y > 17 || Math.abs(x) > r - 1) thatch(A, x, y, u, v, 0.35 + dry * 0.5, seed); continue; }
      race === 'orc' || race === 'neander' && nz(Math.floor(x / 14), Math.floor(y / 12), seed) < 0.55 ? hides(A, x, y, u, v, seed) : thatch(A, x, y, u, v, race === 'elf' ? dry * 0.4 : 0.22 + dry * 0.7, seed);
    }
  }
  if (race === 'dwarf' && cover > 0) for (let i = 0; i < 20; i++) { const row = Math.floor(i / 10), x = -37 + (i % 10) * 8 + (row % 2) * 3; if (Math.abs(x + 4) > 13 && Math.abs(x + 4) < 36 - row * 2) rock(A, CX + x, FOOT - 8 - row * 7, 9, 8, x > 10 ? -0.8 : 0); }
  // la boca
  if (cover > 0.55 || race === 'alien' && done > 0.7) for (let y = 0; y < mh; y++) {
    const r = Math.round(mw(1 - y / mh)); for (let x = -r; x <= r; x++) A.put(CX + x, FOOT - 1 - y, M.dark, y < 5 ? 1.7 - y * 0.15 + (nz(x, y, 4) > 0.6 ? 0.5 : 0) : 0.6 - (y > mh * 0.7 ? 0.4 : 0));
    const e = race === 'alien' ? GLOW : race === 'elf' ? M.moss : race === 'orc' || race === 'neander' ? PALE : race === 'dwarf' ? M.stone : M.log; A.box(CX - r - 2, FOOT - 1 - y, 2, 1, e, 4.3); A.box(CX + r + 1, FOOT - 1 - y, 2, 1, e, race === 'alien' ? 4 : 2.7);
  }
  if (done >= 1) {
    for (let x = -11; x <= 11; x++) A.put(CX + x, FOOT - 1 - (nz(x, 2, 6) > 0.5 ? 1 : 0), race === 'orc' || race === 'neander' ? PALE : M.straw, 2.6 + nz(x, 1, 8));   // la cama: pasto seco o un cuero
    for (let i = Math.min(2, sleepers) - 1; i >= 0; i--) {                // acostados, con la cabeza a un lado
      const m = WOOL[(seed + i) % 3], hair = HAIR[(seed + i) % 3], f = i ? -1 : 1, by = FOOT - 2 - i * 5, x0 = CX - f * 9;
      for (let x = 0; x < 15; x++) { const t = Math.round(3 + Math.sin((x + 2) / 17 * PI) * 2.2); for (let j = 0; j < t; j++) A.put(x0 + f * (x + 4), by - j, m, 1.9 + j * 0.55 - (x % 5 === 4 ? 0.5 : 0)); }
      for (let x = 0; x < 5; x++) for (let j = 0; j < 4; j++) if ((x && x < 4) || (j && j < 3)) A.put(x0 + f * x, by - j, x > 2 && j < 3 ? SKIN : hair, 2.6 + j * 0.5);
    }
    if (race === 'folk') { for (const s of [-1, 1]) A.line(CX + s * 2, FOOT - h + 2, CX + s * -5, FOOT - h - 6, M.bark, 3.8, 2); for (const [x, y] of [[-27, 17], [17, 27], [22, 9]]) A.line(CX + x, FOOT - y, CX + x + 6, FOOT - y + 8, M.log, 3.9, 1); }
    if (race === 'orc') { for (const s of [-1, 1]) A.line(CX + s * 2, FOOT - h + 2, CX + s * -7, FOOT - h - 8, BONE, 4, 2); A.box(CX - 4, FOOT - mh - 5, 8, 6, BONE, 4); A.box(CX - 3, FOOT - mh - 3, 2, 2, M.dark, 1); A.box(CX + 1, FOOT - mh - 3, 2, 2, M.dark, 1); }
    if (race === 'elf') for (const [x, y] of [[-24, 20], [-14, 33], [12, 35], [25, 17], [30, 8], [-31, 9]]) { A.box(CX + x, FOOT - y, 2, 2, M.white, 4); A.put(CX + x - 1, FOOT - y + 1, M.cloth, 4); A.put(CX + x + 2, FOOT - y, M.gold, 4); }
    if (race === 'neander') for (const [i, x] of [-38, -30, -22, 15, 23, 31].entries()) rock(A, CX + x, FOOT - 5 + i % 2, 8, 5);
    if (race === 'alien') for (const [a, b] of [[-26, 10], [22, 16], [-18, 22]]) { A.box(CX + a, FOOT - b, 5, 1, GLOW, 4); A.box(CX + a + 1, FOOT - b - 1, 3, 1, GLOW, 5); }
  }
  return A.done(snow);
}
const artOf = (st, tick, n, seed, snow) => { const d = Math.round(Math.min(1, st.done) * 8) / 8, q = Math.round((1 - leanLeft(st, tick)) * 4) / 4, a = [st.make ?? 'folk', st.done >= 1 ? 1 : Math.min(0.9, Math.max(0.15, d)), st.done >= 1 ? q : 0, st.done >= 1 ? Math.min(2, n) : 0, seed % 3, snow ? 0.8 : 0]; return keep(a.join('|'), () => leanArt(...a)); };
export const leanPic = (st, tick) => framed(artOf(st, tick, st.who.length, 0, 0));
export function drawLean(ctx, x, y, t, st, sel, snow, tick, inside, seed) {
  const S = t / 32, y0 = y + 0.42 * t, f = framed(artOf(st, tick, inside, seed, snow), sel);
  ctx.fillStyle = 'rgba(40,46,92,0.22)'; ctx.beginPath(); ctx.ellipse(x + 5 * S, y0 - 1 * S, 40 * S, 6.5 * S, 0, 0, PI * 2); ctx.fill();
  ctx.drawImage(f, x - (CX + 1) * S, y0 - (FOOT + 1) * S, f.width * S, f.height * S);
}

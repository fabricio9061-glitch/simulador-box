// La nave nodriza y sus platillos (world/mothership.js), dibujados: la sombra en el suelo, la luz que sube y baja a los que se llevan,
// y el casco con sus luces dando vueltas. Se la ve de arriba y un poco de costado, como a los techos del pueblo: seis tonos de metal
// frío, la luz desde arriba a la izquierda y la cúpula de vidrio. El casco se pinta una sola vez por tamaño y por cuánto está roto; lo que se mueve
// va encima. Los restos (world/ship-harm.js) salen del mismo casco: inclinado, partido, tiznado y medio enterrado.
import { tones } from './pixel-light.js';
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { left, wreckAge } from '../world/ship-harm.js?v=669';

const METAL = '#8d97b4', DARK = '#4b5476', GLASS = '#5fc4c4', ACCENT = ['#e8b04a', '#e8785a', '#7ac86a', '#b48ae0'];   // cada piloto, su color
const SIZE = { madre: { W: 180, H: 92, cx: 90, cy: 46, rx: 87, ry: 27, dome: [30, 21, 29, 23] }, plato: { W: 48, H: 32, cx: 24, cy: 18, rx: 22, ry: 7.5, dome: [9, 6.4, 13, 8] } };
const hulls = new Map(), SOOT = tones('#3a3440'), EARTH = tones('#8a6a4a'), RUST = tones('#9a6248');
const paper = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), d = g.createImageData(W, H); return { c, P: new Uint32Array(d.data.buffer), done: () => (g.putImageData(d, 0, 0), c) }; };
// El borde: azul hondo, más claro arriba.
function edged(P, W, H) {
  const S = P.slice(), edge = tones('#39406a');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (S[y * W + x]) continue; const at = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && S[Y * W + X];
    if (at(x, y + 1)) P[y * W + x] = edge[3]; else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1)) P[y * W + x] = edge[1];
  }
}
// hurt: de 0 (sana) a 3 (por caerse): tizne, chapas abiertas y la cúpula rajada. bare: sin el borde, para armar los restos.
function hull(kind, n, hurt = 0, bare = false) {
  const key = `${kind}${n}|${hurt}|${bare}`; let c = hulls.get(key); if (c) return c;
  const { W, H, cx, cy, rx, ry, dome: [dx, , dy, dh] } = SIZE[kind], big = kind === 'madre';
  const pad = paper(W, H), P = pad.P, M = tones(METAL), D = tones(DARK), G = tones(GLASS), A = tones(ACCENT[n]);
  const pick = (T, t) => T[Math.max(0, Math.min(5, Math.round(t)))], thick = big ? 11 : 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, r = Math.hypot(u, v), a = Math.atan2(v, u); let col = 0;
    for (let k = thick; k > 0 && !col; k--) {                              // el canto, que se ve abajo: se afina hacia la panza
      const s = 1 - (k / thick) ** 2 * 0.3, U = u / s, V = (y + 0.5 - cy - k) / (ry * s); if (Math.hypot(U, V) < 1) col = pick(D, 3.4 - U * 1.2 - k / thick * 2.6);
    }
    if (r < 1) {
      let t = 3.1 - u * 1.1 - v * 1.1;
      if (r > 0.94) t += v < 0 ? 0.9 : 0.4;                                // el filo
      else if (Math.abs(r - 0.7) < (big ? 0.018 : 0.05)) t -= 1.5;         // las juntas de las chapas
      else if (big && r > 0.72 && Math.abs(Math.sin(a * 9)) < 0.045 / r) t -= 1.1;
      else if (big && r > 0.72 && Math.floor((a + 9) * 9 / Math.PI) % 3 === 0) t -= 0.5;   // algunas, más gastadas
      col = pick(M, t);
      if (r < 0.66 && r > (big ? 0.6 : 0.52)) col = pick(A, 3.2 - u * 1.4 - v);   // la franja del piloto
      if (big && r < 0.6) { const q = r / 0.6; col = pick(M, 3.6 - u * 2.2 - v * 1.8 - (q > 0.93 ? 1.3 : 0)); }
    }
    const e = (x + 0.5 - cx) / dx, f = (y + 0.5 - dy) / (y + 0.5 < dy ? dh : ry * 0.36);   // la cúpula
    const R = Math.hypot(e, f);
    if (R < 1.14 && y + 0.5 >= dy && R >= 1) col = pick(D, 1.6 - e);        // donde se apoya
    if (R < 1) {
      let t = 2.7 - e * 1.5 - f * 1.3 - (R > 0.86 && e > 0 ? 0.8 : 0);
      if (Math.hypot(e + 0.38, (f + 0.45) * 1.3) < 0.2) t = 5; else if (e > 0.2 && Math.abs(R - 0.78) < 0.05) t += 1.2;   // el brillo, y el reflejo de atrás
      col = pick(G, t);
    }
    if (col && hurt) {                                                    // golpes: el agujero negro, el filo doblado que brilla y el tizne alrededor
      const s = big ? 9 : 4, q = vnoise(x / s + n * 7, y / (s * 0.7), 31), z = vnoise(x / (s * 0.4), y / (s * 0.3), 32) - 0.5, k = q + z * 0.16, cut = 0.9 - hurt * 0.1;
      if (k > cut) col = pick(SOOT, z > 0.28 ? 2 : 0); else if (k > cut - 0.035) col = pick(M, 4.6); else if (k > cut - 0.13 && z > -0.2) col = pick(SOOT, 2.4 + z * 2 - v);
      if (R < 1 && hurt > 1 && Math.abs(e * 0.9 + f * 0.5 + (vnoise(x / 3, y / 3, 33) - 0.5) * 0.8) < (big ? 0.05 : 0.13)) col = pick(G, 5);
    }
    if (col) P[y * W + x] = col;
  }
  if (!bare) edged(P, W, H);
  if (bare) return P;
  hulls.set(key, c = pad.done()); return c;
}

// Los restos en el suelo. El casco inclinado y clavado de punta, con la tierra que levantó; a la madre le falta un pedazo y se le ven las costillas.
// old: de 0 a 7, se va hundiendo, oxidando y perdiendo la cúpula. Devuelve { c, fx, fy }: la imagen y dónde pisa.
const wrecks = new Map();
function wreckArt(kind, n, sd, old, picked) {
  const key = `${kind}${n}|${sd % 4}|${old}|${picked}`; let r = wrecks.get(key); if (r) return r;
  const S = SIZE[kind], big = kind === 'madre', H0 = hull(kind, n, 3, true), W = big ? 150 : 54, H = big ? 84 : 38, pad = paper(W, H), P = pad.P, v = sd % 4, side = v & 1 ? -1 : 1;
  const tilt = big ? 0.3 : 0.42, ca = Math.cos(tilt), sa = Math.sin(tilt), fx = W / 2, fy = H - (big ? 16 : 8), sink = (big ? 12 : 4) + old * (big ? 3 : 1.3), sm = big ? 6 : 3;
  const D = tones(DARK), pick = (T, t) => T[Math.max(0, Math.min(5, Math.round(t)))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x + 0.5 - fx) * side, dy = y + 0.5 - (fy - (big ? 20 : 7) + sink), u = dx * ca + dy * sa + (big ? -22 : 0), w = -dx * sa + dy * ca, X = Math.floor(S.cx + u), Y = Math.floor(S.cy + w);
    const ground = fy + (vnoise(x / sm, v * 5, 41) - 0.5) * sm * 1.4 + ((x - fx) / (W / 2)) ** 2 * (big ? -7 : -3), n1 = vnoise(x / 3, y / 3, 42 + v) - 0.5;
    let col = X >= 0 && Y >= 0 && X < S.W && Y < S.H ? H0[Y * S.W + X] : 0;
    if (big && col) {                                                     // el desgarro: más allá no hay casco, y en el filo se ve lo de adentro
      const tear = u - (20 + (vnoise(w / 5, v * 3, 43) - 0.5) * 26 + (vnoise(w / 1.7, v, 44) - 0.5) * 8);
      if (tear > 0) col = 0; else if (tear > -13) col = Math.floor((u + 200) / 4) % 2 && Math.abs(w) < 22 ? pick(D, 3.4 + n1) : pick(SOOT, n1 > 0.2 ? 1.6 : 0); else if (tear > -15) col = pick(tones(METAL), 4.8);
    }
    if (col && old > 1 && vnoise(x / 6, y / 4, 45) + n1 * 0.4 < old * 0.075) col = pick(RUST, 2.8 + n1 * 3 - (y - fy + 24) / 26);
    if (col && old > 3 && vnoise(x / 7, y / 5, 46) < (old - 3) * 0.1) col = 0;
    if (y > ground) col = 0;
    const heap = Math.abs(x + 0.5 - fx) / (W * 0.47); if (heap < 1 && y > ground - (big ? 5 : 2.4) * (1 - heap) * (1 + n1) && y < ground + (big ? 7 : 3.4) * (1 - heap * heap) * (0.7 + n1)) col = pick(EARTH, 2.8 - (y - ground) * (big ? 0.3 : 0.6) + n1 * 2.4);   // la tierra que empujó
    if (col) P[y * W + x] = col;
  }
  for (let k = 0; k < (big ? 13 : 5); k++) {                              // chapas sueltas alrededor
    const a = hash(k, v, 47) * 6.28, d = 0.72 + hash(k, v, 48) * 0.25, X = Math.round(fx + Math.cos(a) * W * 0.47 * d), Y = Math.round(fy + (big ? 2 : 1) + Math.sin(a) * (big ? 10 : 5) * d), q = 1 + Math.floor(hash(k, v, 49) * (big ? 4 : 2.4)); if (hash(k, v, 50) < old * 0.1) continue;
    for (let j = 0; j <= q; j++) for (let i = 0; i <= q * 1.6 - j; i++) if (X + i < W && Y - j > 0 && Y - j < H && X + i > 0) P[(Y - j) * W + X + i] = pick(k % 4 ? tones(METAL) : tones(ACCENT[n]), j === q ? 4.6 : 2.6 - i * 0.3);
  }
  if (picked) { const O = P.slice(), Y = 0xff4cc9f2; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!O[y * W + x] && ((x && O[y * W + x - 1]) || (x < W - 1 && O[y * W + x + 1]) || (y && O[(y - 1) * W + x]) || (y < H - 1 && O[(y + 1) * W + x]))) P[y * W + x] = Y; } else edged(P, W, H);
  if (wrecks.size > 40) wrecks.clear();
  wrecks.set(key, r = { c: pad.done(), fx, fy }); return r;
}
export function drawWreck(ctx, cam, tile, o, tick, picked = false) {
  const t = tile * cam.z, p = t / 16, age = wreckAge(o, tick); if (age >= 1) return;
  const r = wreckArt(o.k, o.n, o.sd, Math.floor(age * 8), picked), x = cam.x + o.x * t, y = cam.y + o.y * t;
  ctx.globalAlpha = age > 0.92 ? (1 - age) / 0.08 : 1;
  ctx.drawImage(r.c, Math.round(x - r.fx * p), Math.round(y - r.fy * p), Math.ceil(r.c.width * p), Math.ceil(r.c.height * p)); ctx.globalAlpha = 1;
}
export const wreckPic = o => wreckArt(o.k, o.n, o.sd, 0, false).c;
export const shipPic = (kind = 'madre', n = 0) => hull(kind, n);

const lerp = (a, b, k) => a + (b - a) * k;
export function drawShips(ctx, grid, cam, tile, vw, vh, ms, tick, alpha, picked) {
  const N = grid.nave; if (!N) return;
  const t = tile * cam.z, p = t / 16;
  const list = N.crafts.filter(C => C.s !== 'dock').map(C => ({ C, S: SIZE[C.kind], x: cam.x + lerp(C.lx, C.x, alpha) * t, y: cam.y + lerp(C.ly, C.y, alpha) * t, z: lerp(C.lz, C.z, alpha) * t }));
  for (const { C, S, x, y, z } of list) {                                  // la sombra: más chica y más clara cuanto más alto
    if (x < -8 * t || x > vw + 8 * t || y < -4 * t || y > vh + 4 * t) continue;
    const k = Math.max(0, 1 - z / t / 22), R = S.rx * (0.55 + 0.4 * k) * p, Q = S.ry * 0.9 * p; ctx.fillStyle = `rgba(20,18,44,${(0.3 * k).toFixed(3)})`;
    const step = Math.max(1, Math.ceil(p)); for (let j = -Q; j < Q; j += step) { const w = Math.sqrt(Math.max(0, 1 - (j / Q) ** 2)) * R; ctx.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), step); }
  }
  for (const { C, S, x, y, z } of list) {                                  // la luz: un cono con anillos que suben (o bajan, si lo está dejando)
    if (C.beam < 0.03 || x < -4 * t || x > vw + 4 * t || y < -2 * t || y - z > vh + t) continue;
    const big = C.kind === 'madre', step = Math.max(1, Math.round(p)), top = y - z + (S.ry * 0.6) * p, w0 = (big ? 15 : 6) * p, w1 = (big ? 26 : 13) * p, h = Math.max(1, y - top), dir = C.s === 'lower' ? 1 : -1;
    for (let j = 0; j < h; j += step) {
      const k = j / h, w = lerp(w0, w1, k), ring = Math.sin((j / p) * 0.42 - dir * ms / 130) > 0.72 ? 0.16 : 0, a = C.beam * (0.44 - k * 0.14 + ring);
      ctx.fillStyle = `rgba(196,244,236,${a.toFixed(3)})`; ctx.fillRect(Math.round(x - w), Math.round(top + j), Math.round(w * 2), step);
      ctx.fillStyle = `rgba(255,255,240,${(a * 0.55).toFixed(3)})`; ctx.fillRect(Math.round(x - w * 0.5), Math.round(top + j), Math.round(w), step);
    }
    const Q = w1 * 0.34; for (let j = -Q; j < Q; j += step) { const w = Math.sqrt(1 - (j / Q) ** 2) * w1; ctx.fillStyle = `rgba(226,255,240,${(0.42 * C.beam).toFixed(3)})`; ctx.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), step); }
  }
  for (const { C, S, x: x0, y, z } of list.sort((a, b) => a.z - b.z || a.y - b.y)) {
    const hurt = (C.shake ?? 0) > tick, x = x0 + (hurt ? Math.sin(ms / 22) * 1.5 * p : 0), X = Math.round(x - S.cx * p), Y = Math.round(y - z - S.cy * p), W = Math.ceil(S.W * p), H = Math.ceil(S.H * p);
    if (X > vw || Y > vh || X + W < 0 || Y + H < 0) continue;
    const k = left(C), pic = hull(C.kind, C.n, k > 0.75 ? 0 : k > 0.5 ? 1 : k > 0.25 ? 2 : 3), down = C.s === 'fall';
    if (down) {                                                           // se cae: cada vez más inclinada
      ctx.save(); ctx.translate(Math.round(x), Math.round(y - z)); ctx.rotate(C.spin * Math.min(0.42, Math.max(0, C.t + alpha) * (C.kind === 'madre' ? 0.009 : 0.02))); ctx.drawImage(pic, Math.round(-S.cx * p), Math.round(-S.cy * p), W, H); ctx.restore(); continue;
    }
    ctx.drawImage(pic, 0, 0, S.W, S.H, X, Y, W, H);
    const m = C.kind === 'madre' ? 18 : 8, q = Math.max(1, Math.round((C.kind === 'madre' ? 3 : 1.6) * p));   // las luces del canto, que dan la vuelta
    for (let i = 0; i < m; i++) {
      const a = i / m * Math.PI * 2 + 0.17, s = Math.sin(a); if (s < 0.02) continue;
      const on = !hurt && (i + Math.floor(ms / 150)) % 3 === 0, lx = x + Math.cos(a) * S.rx * 0.93 * p, ly = y - z + (s * S.ry * 0.95 + (C.kind === 'madre' ? 4 : 1.4)) * p;
      ctx.fillStyle = hurt ? '#6a3a4a' : on ? '#fff6c8' : ACCENT[C.n]; ctx.fillRect(Math.round(lx - q / 2), Math.round(ly - q / 2), q, Math.max(1, Math.round(q * 0.8)));
    }
    if (C === picked) {                                                     // elegida: el borde amarillo de siempre
      ctx.fillStyle = '#f2c94c'; const s = Math.max(1, Math.round(p)), n = Math.ceil(S.rx * p * 0.9);
      for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, dn = Math.sin(a) > 0; ctx.fillRect(Math.round(x + Math.cos(a) * (S.rx + 2) * p), Math.round(y - z + (Math.sin(a) * (S.ry + 2) + (dn ? (C.kind === 'madre' ? 9 : 3) * Math.sin(a) : 0)) * p), s, s); }
    }
  }
}
// Las luces para la noche (shaders.js y weather.js): [x, y, radio, fuerza].
export function shipLights(grid) {
  const out = [];
  for (const C of grid.nave?.crafts ?? []) { if (C.s === 'dock') continue; const big = C.kind === 'madre'; out.push([C.x, C.y - C.z + (big ? 1 : 0.3), big ? 7 : 2.2, 0.55]); if (C.beam > 0.05) { out.push([C.x, C.y, big ? 4 : 2.6, 0.9 * C.beam]); out.push([C.x, C.y - C.z / 2, big ? 3.6 : 2.2, 0.6 * C.beam]); } }
  return out;
}

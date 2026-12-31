// Lo que levantan los aliens (world/alien-folk.js): la vaina donde duermen, la cúpula de hongos de luz, la antena, la cuna y la cápsula en que llegaron.
// A 32 puntos por casilla. Los cuerpos redondos se calculan como el iglú (ice-camp.js): cada punto sabe dónde cae sobre un elipsoide de verdad mirado desde
// arriba y adelante, así que a medio hacer se ve el borde al rojo de luz y la pared de adentro. Son de tierra derretida: arriba lisas, abajo se pegan al suelo.
import { Art, M, dye, framed, nz, keeper, skin } from './build-kit.js?v=805';
import { bubble, CAP, CE, EARTH, FLESH, GLOW, HULL, PI, SE, SHELL, STEM, hits, lit, shell } from './alien-shell.js?v=805';
import { BEDS, ROOMS, spireArt, SX, SY } from './alien-city.js?v=805';
import { PARTS, TURN, ripeIn } from '../world/alien-folk.js?v=805';

// La tierra que quedó levantada alrededor, derretida y vuelta a endurecer: por ahí sale del suelo.
function skirt(A, cx, cy, R) { for (let k = 0; k < 90; k++) { const a = k / 90 * 2 * PI, r = R * (1.02 + nz(k, 3) * 0.1), x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * SE); if (Math.sin(a) > -0.2) A.box(x - 2, y - 1, 4, 2 + (nz(k, 5) > 0.6 ? 1 : 0), EARTH, 3 - Math.cos(a) * 0.9 + (nz(k, 9) - 0.5)); } }

const keep = keeper(160);
const W = 100, H = 96, CX = 49, CY = 66;

function podArt(done, big = 0) {                                           // big: cuánto crecieron las burbujas de vidrio de los costados
  const A = new Art(W, H), R = big ? 29 : 33, q = big ? 1.42 : 1.3; skirt(A, CX, CY, R);
  shell(A, CX, CY, R, q, done, (x, y, X, Y, h, d) => {
    let t = 2 + d * 2.7 + (nz(x >> 2, y >> 2, 5) - 0.5) * 0.35, m = SHELL; const lon = Math.atan2(X, -Y);
    if (h < 0.16) { m = EARTH; t += 0.3; }
    const rib = Math.abs(((lon + h * 0.9) / (PI / 3) % 1 + 1) % 1 - 0.5); if (h > 0.16 && rib < 0.03) t -= 1; else if (h > 0.16 && rib < 0.065) t += 0.5;   // costillas en espiral
    const vein = h > 0.2 && h < 0.92 && rib > 0.475; if (vein) { m = GLOW; t = 2.6 + d * 1.6; }
    A.put(x, y, m, t);
  });
  if (big) { bubble(A, CX - 28, CY + 5, 18, 0.95, big); bubble(A, CX + 31, CY + 1, 16, 0.95, big); }
  if (done >= 1) {                                                          // la puerta: una boca ovalada con luz adentro
    const dx = CX + 6, dy = CY + 17; for (let j = -17; j <= 3; j++) for (let i = -8; i <= 8; i++) { const e = (i / 8.5) ** 2 + ((j + 5) / 12.5) ** 2; if (e > 1) continue; if (j > 1) continue; A.put(dx + i, dy + j, e > 0.72 ? SHELL : e > 0.5 ? GLOW : M.dark, e > 0.72 ? 4.6 - (i + 8) * 0.1 : e > 0.5 ? 3 : 1.2 + (j + 17) * 0.05); }
    for (const [i, j, r] of [[-17, -24, 4], [-8, -37, 3]]) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const e = Math.hypot(a, b) / r; if (e <= 1) A.put(CX + i + a, CY + j + b, e > 0.75 ? SHELL : GLOW, e > 0.75 ? 1.6 : 4.4 - (a + b) * 0.18); }
  }
  return A.done(0);
}
const SPOT = [[-17, -3], [0, -9], [17, -3], [-13, 9], [4, 12], [17, 7]];
function shroom(A, x, y, g) {                                              // g: de 0 (recién salido) a 1 (maduro)
  const s = g >= 1 ? 1 : 0.35 + g * 0.5, r = Math.round(6.5 * s), h = Math.round(13 * s); A.box(x - 1, y - h, s > 0.6 ? 3 : 2, h, STEM, 3); A.box(x - 1, y - h, 1, h, STEM, 4.2);
  for (let j = -r; j <= 1; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j)) * 1.05); for (let i = -w; i <= w; i++) A.put(x + i, y - h + j, CAP, (g >= 1 ? 3.9 : 2.6) - i / r * 0.9 - j / r * 0.6 - (j === 1 ? 1.4 : 0)); }
  if (g >= 1) for (const [i, j] of [[-2, -3], [2, -2], [0, -5]]) A.put(x + i, y - h + j, CAP, 5);
}
function domeArt(plants, wet, done) {
  const A = new Art(W, H), R = 40, q = 0.92; skirt(A, CX, CY, R);
  for (let y = CY - R; y < CY + R; y++) for (let x = CX - R; x <= CX + R; x++) { const u = (x + 0.5 - CX) / R, g = (CY - y - 0.5) / R / SE, r = u * u + g * g; if (r > 0.96) continue; A.put(x, y, r > 0.84 ? SHELL : EARTH, r > 0.84 ? 3.4 - u * 1.2 - g * 0.4 : (wet ? 1.4 : 2.5) + (nz(x >> 1, y >> 1, 8) > 0.72 ? 0.7 : 0)); }
  if (done < 1) { shell(A, CX, CY, R, q, done, (x, y, X, Y, h, d) => A.put(x, y, SHELL, 2 + d * 2.6)); return A.done(0); }
  SPOT.forEach(([dx, dy], i) => { if (plants[i] > 0) shroom(A, CX + dx, CY + dy, plants[i]); });
  // las costillas y el aro de arriba; entre ellas, una piel que deja pasar la luz
  const c0 = () => A.done(0), pts = [];
  for (let y = 0; y < H; y++) for (let x = CX - R; x <= CX + R; x++) {
    const h = hits((x + 0.5 - CX) / R, (CY - y - 0.5) / R, q)?.[0]; if (!h || h[2] < 0) continue; const z = h[2] / q, lon = Math.atan2(h[0], -h[1]), rib = Math.abs(((lon / (PI / 4) + 0.5) % 1 + 1) % 1 - 0.5) * Math.sqrt(Math.max(0, 1 - z * z)), d = lit(h, q);
    if (rib < 0.035 || z > 0.95 || z < 0.05) A.put(x, y, SHELL, 2.2 + d * 2.6); else pts.push([x, y, d]);
  }
  const c = c0(); if (skin.raw) return c;                                 // rota (race-ruins.js): quedan las costillas y las setas, sin la piel
  const g = c.getContext('2d');
  for (const [x, y, d] of pts) { g.fillStyle = d > 0.93 ? 'rgba(236,255,250,0.62)' : d > 0.6 ? 'rgba(170,240,226,0.2)' : 'rgba(80,170,176,0.26)'; g.fillRect(x, y, 1, 1); }
  return c;
}
function antennaArt(done) {
  const A = new Art(W, H), top = 14, n = Math.round((CY + 4 - top) * done);
  for (let k = 0; k < 60; k++) { const a = k / 60 * 2 * PI; for (let r = 0; r < 15; r++) A.put(Math.round(CX + Math.cos(a) * r), Math.round(CY + 4 + Math.sin(a) * r * SE), EARTH, 3 - Math.cos(a) * r / 15 - (r > 12 ? 0.8 : 0)); }
  for (let j = 0; j < n; j++) {                                            // tres pies que se trenzan y suben juntos
    const v = j / (CY + 4 - top), y = CY + 4 - j, w = 2.6 - v * 1.4;
    for (const f of [0, 1, 2]) { const a = f / 3 * 2 * PI + v * 5, r = 12 * (1 - v) ** 2.2 + 1.2, x = CX + Math.cos(a) * r, yy = y + Math.sin(a) * r * SE * 0.6; for (let i = -Math.round(w); i <= Math.round(w); i++) A.put(Math.round(x + i), Math.round(yy), SHELL, 3.4 - i / w * 1.1 + Math.sin(a) * 0.4); }
    if (j % 11 === 5) { A.box(CX - 2, y, 5, 1, GLOW, 4.4); }
    if (done < 1 && j > n - 3) A.box(CX - 3, y, 7, 1, GLOW, 5);
  }
  if (done >= 1) for (let k = 0; k < 80; k++) { const a = k / 80 * 2 * PI, x = Math.round(CX + Math.cos(a) * 11), y = Math.round(top + 2 + Math.sin(a) * 4.5); A.box(x, y, 2, 2, SHELL, 3.6 - Math.cos(a) * 1.2 + (Math.sin(a) > 0 ? 0.6 : -0.6)); }
  return A.done(0);
}
function cradleArt(baby, done) {                                           // baby: 0 vacía, 1 a 4 según cuánto creció
  const A = new Art(W, H), R = 20; for (let y = -6; y <= 7; y++) for (let x = -14; x <= 14; x++) if ((x / 14) ** 2 + (y / 7) ** 2 <= 1) A.put(CX + x, CY + 6 + y, EARTH, 2.4 - x / 14 * 0.6 - (nz(x, y) > 0.7 ? 0.7 : 0)); for (let k = 0; k < 50; k++) { const a = k / 50 * 2 * PI; if (Math.sin(a) > -0.3) A.box(Math.round(CX + Math.cos(a) * 13), Math.round(CY + 6 + Math.sin(a) * 6), 3, 2, EARTH, 3 - Math.cos(a)); }
  // un cuenco: la mitad de abajo de una bola sobre un pie corto
  const cy = CY - 7; for (let y = 0; y < Math.round(16 * done); y++) { const yy = CY + 7 - y, w = Math.sqrt(Math.max(0, 1 - ((y - 16) / 18) ** 2)) * R; for (let x = -Math.round(w); x <= w; x++) A.put(CX + x, yy, SHELL, 3.1 - x / R * 1.5 + (y - 8) * 0.06 - (y < 2 ? 1 : 0)); }
  if (done < 1) { const y = Math.round(16 * done); A.box(CX - 12, CY + 7 - y, 24, 1, GLOW, 5); return A.done(0); }
  for (let y = -10; y <= 10; y++) for (let x = -R; x <= R; x++) { const e = (x / R) ** 2 + (y / 10) ** 2; if (e > 1) continue; A.put(CX + x, cy + y, e > 0.74 ? SHELL : GLOW, e > 0.74 ? 4.2 - x / R + (y < 0 ? -0.8 : 0.3) : (baby ? 2.4 : 1.2) + y * 0.05); }
  if (baby) {                                                              // la cría enrollada, de costado: cabeza grande, ojo cerrado, dos antenitas
    const s = 0.55 + baby * 0.11, r = Math.round(7 * s), hx = CX - Math.round(5 * s), hy = cy - 1; for (let j = -r; j <= r; j++) for (let i = -r - 4; i <= r + 3; i++) { const e = (i / (r + 3)) ** 2 + (j / r) ** 2; if (e <= 1) A.put(CX + Math.round(6 * s) + i, cy + 1 + j, FLESH, 2.9 - i / r * 0.5 - j / r * 0.8); }
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) A.put(hx + i, hy + j, FLESH, 3.8 - (i + j) / r * 0.8);
    A.box(hx - 1, hy + 1, 3, 1, M.dark, 1); A.line(hx - 1, hy - r, hx - 4, hy - r - 3, FLESH, 2); A.put(hx - 4, hy - r - 4, CAP, 5); A.line(hx + 2, hy - r, hx + 3, hy - r - 3, FLESH, 2); A.put(hx + 3, hy - r - 4, CAP, 5);
  }
  return A.done(0);
}
function capsuleArt(food) {                                                // food: 0 a 4, los hongos que se ven por la escotilla
  const A = new Art(W, H); for (let k = 0; k < 300; k++) { const a = nz(k, 1) * 2 * PI, r = 13 + nz(k, 2) * 9; A.box(Math.round(CX + Math.cos(a) * r), Math.round(CY + 5 + Math.sin(a) * r * 0.42), 3, 1, EARTH, 1.2 + nz(k, 4) * 1.2); }   // la tierra quemada del aterrizaje
  for (const s of [-1, 1]) A.line(CX + s * 10, CY - 2, CX + s * 15, CY + 7, HULL, 2.4 - s * 0.6, 2, 2);
  const hgt = 38; for (let j = 0; j < hgt; j++) { const v = j / hgt, w = Math.sqrt(Math.max(0, 1 - ((v - 0.36) / 0.66) ** 2)) * 15, y = CY + 5 - j; for (let x = -Math.round(w); x <= w; x++) { const u = x / 15; A.put(CX + x, y, HULL, 3.1 - u * 1.7 + (u > -0.65 && u < -0.4 ? 1.2 : 0) - (j % 13 === 9 ? 0.9 : 0) - (v < 0.08 ? 1.2 : 0)); } }
  for (let j = -9; j <= 8; j++) for (let i = -8; i <= 8; i++) { const e = (i / 8) ** 2 + (j / 9) ** 2; if (e <= 1) A.put(CX + 1 + i, CY - 10 + j, e > 0.7 ? HULL : M.dark, e > 0.7 ? 4.6 - (i + j) * 0.09 : 1); }
  for (const [i, dx, dy] of [[0, -3, 7], [1, 3, 6], [2, 0, 3], [3, -4, 1]]) if (i < food) { A.box(CX + dx, CY - 10 + dy - 2, 2, 3, STEM, 3); A.box(CX + dx - 2, CY - 10 + dy - 4, 6, 2, CAP, 4); A.box(CX + dx - 1, CY - 10 + dy - 5, 4, 1, CAP, 5); }
  for (let i = 0; i < 4; i++) A.box(CX - 7 + i * 4, CY - 25, 2, 2, GLOW, 4.6);
  return A.done(0);
}
// El observatorio: una base redonda con una ranura, y el ojo de vidrio que asoma mirando para arriba.
function scopeArt(done) {
  const A = new Art(W, H), R = 30, q = 0.86; skirt(A, CX, CY, R);
  shell(A, CX, CY, R, q, Math.min(1, done * 1.15), (x, y, X, Y, h, d) => { const lon = Math.atan2(X, -Y), rib = Math.abs(((lon / (PI / 5) + 0.5) % 1 + 1) % 1 - 0.5) * Math.sqrt(Math.max(0, 1 - h * h)); A.put(x, y, h < 0.14 ? EARTH : h > 0.4 && h < 0.46 ? GLOW : SHELL, 2 + d * 2.7 - (rib < 0.03 ? 1 : 0) + (nz(x >> 2, y >> 2, 5) - 0.5) * 0.35); });
  if (done < 0.88) return A.done(0);
  for (let j = 0; j < 17; j++) { const r = Math.round(6 * Math.sqrt(Math.max(0, 1 - Math.max(0, (j - 9) / 8) ** 2))); A.box(CX - r - 1, CY + 17 - j, 1, 1, SHELL, 4.8); A.box(CX - r, CY + 17 - j, r * 2, 1, M.dark, 1); A.box(CX + r, CY + 17 - j, 1, 1, SHELL, 1.4); }
  const n = [0.52, -0.855], len = 27, x0 = CX - 5, y0 = CY - 29;             // el tubo sale de la ranura, inclinado
  for (let k = 0; k < len; k++) { const cx = x0 + n[0] * k, cy = y0 + n[1] * k, r = 8 + k * 0.17 + (k > len - 4 ? 1.6 : 0); for (let i = -r; i <= r; i += 0.5) { const v = i / r; A.put(Math.round(cx - n[1] * i), Math.round(cy + n[0] * i), HULL, 3.2 - v * 1.6 + (v > -0.7 && v < -0.4 ? 1 : 0) - (k % 9 === 7 ? 0.9 : 0)); } }
  const ex = x0 + n[0] * len, ey = y0 + n[1] * len; for (let b = -13; b <= 13; b++) for (let a = -14; a <= 14; a++) { const u = (a * -n[1] + b * n[0]) / 13, v = (a * n[0] + b * n[1]) / 6, e = u * u + v * v; if (e > 1) continue; A.put(Math.round(ex + a), Math.round(ey + b), e > 0.72 ? SHELL : GLOW, e > 0.72 ? 4.4 - u : e < 0.09 ? 1 : 3 - u * 1.1 + (u < -0.3 && u > -0.65 && Math.abs(v) < 0.4 ? 1.9 : 0)); }   // el ojo
  return A.done(0);
}
const lv = g => (g >= 1 ? 1 : g <= 0 ? 0.01 : Math.max(0.2, Math.floor(g * 4) / 4));
const isTower = st => !!st.spire || st.of === 'spire1' || st.of === 'skycity';
function towerArt(st, now = 0) {
  const half = st.kind === 'melt', U = st.up, u = half ? Math.max(0.05, Math.round(st.parts / PARTS[st.of] * 14) / 14 * 0.95) : U ? Math.max(0.05, Math.round(U.parts / PARTS[U.of] * 14) / 14 * 0.95) : 1;
  const lvl = half ? (st.of === 'skycity' ? Math.min(3, 1 + Math.floor(u * 3)) : 1) : st.spire + (U ? 1 : 0), g = half && st.of === 'skycity' ? Math.max(0.05, u * 3 - lvl + 1) : u, P = (st.plants ?? []).map(lv), wet = (st.water ?? 0) > 0, key = `${lvl}.${g.toFixed(2)}.${P.join()}.${wet}`;
  const open = !half && (st.openAt ?? -99) + 16 > now && now >= st.openAt, lit = !half && (st.lit ?? 0) > 0;
  return keep(`city${key}.${open ? 1 : 0}${lit ? 1 : 0}`, () => spireArt(lvl, g, P, wet, shroom, open, lit));
}
// El dibujo de cada cosa, según cómo está de verdad.
export function alienArt(st, inv = null) {
  if (isTower(st)) return towerArt(st);
  const half = st.kind === 'melt', k = half ? (st.of === 'bigpod' ? 'pod' : st.of) : st.pod ? 'pod' : st.capsule ? 'capsule' : st.kind, done = half ? Math.max(0.06, st.parts / PARTS[st.of] * 0.94) : 1, d = done.toFixed(2);
  if (k === 'pod') { const U = st.up, big = U ? Math.max(0.1, Math.round(U.parts / PARTS[U.of] * 8) / 8 * 0.94) : (half ? st.of === 'bigpod' && done > 0.5 : (st.level ?? 1) > 1) ? (half ? (done - 0.5) * 2 : 1) : 0; return keep(`pod${d}.${big.toFixed(2)}`, () => podArt(done, big)); }
  if (k === 'scope') return keep('scope' + d, () => scopeArt(done));
  if (k === 'dome') { const P = half ? [] : (st.plants ?? []).map(lv), wet = (st.water ?? 0) > 0; return keep('dome' + d + P.join() + (wet ? 'w' : ''), () => domeArt(P, wet, done)); }
  if (k === 'antenna') return keep('ant' + d, () => antennaArt(done));
  if (k === 'cradle') { const b = half || !st.baby ? 0 : 1 + Math.min(3, Math.floor(st.baby.dev * 4)); return keep('cra' + d + b, () => cradleArt(b, done)); }
  const f = Math.min(4, Math.ceil((inv?.items?.glow ?? 0) / 4)); return keep('cap' + f, () => capsuleArt(f));
}
export const alienIcon = k => framed(alienArt(k === 'half' ? { kind: 'melt', of: 'pod', parts: 5 } : k === 'dome' ? { kind: 'dome', plants: [1, 1, 1, 1, 1, 1], water: 3 } : k === 'cradle' ? { kind: 'cradle', baby: { dev: 0.6 } } : k === 'pod' ? { pod: true } : k === 'bigpod' ? { pod: true, level: 2 } : k === 'spire1' ? { pod: true, spire: 1 } : k === 'skycity' ? { pod: true, spire: 3, plants: [1, 1, 1, 1, 1, 1], water: 3 } : k === 'capsule' ? { capsule: true } : { kind: k }, { items: { glow: 12 } }));

const WIDE = { pod: 34, dome: 41, antenna: 14, cradle: 17, capsule: 17, scope: 31, bigpod: 42 };
export function drawAlien(ctx, x, y, t, st, inv, sel, timeMs, tick) {
  if (isTower(st)) {
    const S = t / 32, f = framed(towerArt(st, tick), sel), y0 = y + 0.35 * t, lvl = Math.max(st.spire ?? 1, st.of === 'skycity' ? 3 : 0, st.up ? st.spire + 1 : 0), spot = (dx, dy, rx) => { ctx.moveTo(x + (dx + 6 + rx) * S, y0 + (dy + 4) * S); ctx.ellipse(x + (dx + 6) * S, y0 + (dy + 4) * S, rx * S, rx * 0.6 * S, 0, 0, PI * 2); };
    ctx.fillStyle = 'rgba(40,46,92,0.24)'; ctx.beginPath(); spot(0, 0, 40); if (lvl > 1) for (const [a, b] of BEDS) spot(a, b, 34); if (lvl > 2) for (const [a, b] of ROOMS) spot(a, b, 25); ctx.fill();   // todas en un trazo: si no, donde se cruzan se oscurecen
    ctx.drawImage(f, x - (SX + 1) * S, y0 - (SY + 1) * S, f.width * S, f.height * S);
    if (st.spire > 2) for (let i = 0; i < Math.min(4, st.lit ?? 0); i++) {  // los que duermen en las casas de vidrio se ven desde afuera
      const [a, b] = ROOMS[i % 2], X = x + (a + (i > 1 ? 7 : -1)) * S, Y = y0 + (b + (i > 1 ? 5 : -7) + Math.sin(timeMs / 900 + i) * 0.5) * S; ctx.fillStyle = '#1f4a56'; ctx.beginPath(); ctx.ellipse(X, Y, 5.5 * S, 2.5 * S, 0, 0, PI * 2); ctx.arc(X - 6 * S, Y - 2 * S, 3 * S, 0, PI * 2); ctx.fill(); ctx.fillStyle = '#c9fff4'; ctx.fillRect(X - 10 * S, Y - 7 * S, 2 * S, 2 * S); ctx.fillRect(X - 5 * S, Y - 8 * S, 2 * S, 2 * S);
    }
    return;
  }
  const S = t / 32, c = alienArt(st, inv), f = framed(c, sel), k = st.kind === 'melt' ? st.of : st.pod ? (st.level > 1 ? 'bigpod' : 'pod') : st.capsule ? 'capsule' : st.kind, r = WIDE[k], y0 = y + 0.35 * t;
  ctx.fillStyle = 'rgba(40,46,92,0.24)'; ctx.beginPath(); ctx.ellipse(x + 8 * S, y0 + 4 * S, r * 1.05 * S, r * 0.6 * S, 0, 0, PI * 2); ctx.fill();
  ctx.drawImage(f, x - (CX + 1) * S, y0 - (CY + 1) * S, f.width * S, f.height * S);
  if (k === 'antenna' && st.kind !== 'melt') {                             // la bola de luz: late, y cuando alguien cuenta algo pasa por los colores
    const talk = tick < (st.until ?? 0) && tick >= st.until - TURN, hue = talk ? ['#c8ff7a', '#d09bff', '#7ff0e0', '#ffb87a'][Math.floor(timeMs / 420) % 4] : '#7ff0e0', b = Math.sin(timeMs / 700) * 1.2, oy = y0 - (CY - 14) * S + b * S;
    ctx.fillStyle = hue; ctx.globalAlpha = 0.22; ctx.beginPath(); ctx.arc(x, oy, (13 + b) * S, 0, PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); ctx.fillRect(x - w * S, oy + j * S, w * 2 * S, S * 1.05); }
    ctx.fillStyle = '#f2fffb'; ctx.fillRect(x - 3 * S, oy - 3 * S, 3 * S, 2 * S);
  }
}
// El destello con que espantan al que los ataca.
export function drawFlashes(ctx, grid, cam, tile, tick) {
  for (const f of grid.flashes ?? []) {
    const a = tick - f.at; if (a < 0 || a > 24) continue; const t = tile * cam.z, k = a / 24, x = cam.x + f.x * t, y = cam.y + (f.y - 0.9) * t, r = (0.6 + k * 5.6) * t;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,246,${0.85 * (1 - k)})`); g.addColorStop(0.6, `rgba(190,255,236,${0.45 * (1 - k)})`); g.addColorStop(1, 'rgba(160,240,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

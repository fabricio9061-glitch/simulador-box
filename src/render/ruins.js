// Ruinas: cada construcción gastada, sin techo, quemada o hecha escombros. No hay un dibujo aparte por edificio: se toma el dibujo entero (Art, de
// houses.js y yard.js) y se lo rompe según lo que le pasó (world/ruins.js). Así todo edificio nuevo tiene sus ruinas sin dibujar nada más.
// Abandonado: 1) agujeros en el techo, musgo y yuyos; 2) el techo hundido, con las varas a la vista; 3) sin techo y con las paredes mordidas;
// 4) escombros cada vez más bajos. Quemado: paredes tiznadas y sin techo, y después escombros negros. Volteado: escombros desde el principio.
import { BUILD } from '../world/build.js';
import { Art, M, boulder, framed, made, nz } from './build-kit.js?v=928';
import { buildingArt, hallArt, houseArt } from './houses.js?v=928';
import { campArt, plazaFrame, wellArt } from './yard.js?v=928';
import { vnoise } from './noise.js';
import { houseLook } from '../world/pottery.js';
import { climb } from '../world/burn-up.js?v=928';
import { lookOf } from '../world/race-remains.js';
import { readPixels } from './read-pixels.js';
import { flatLook, raceShape } from './race-ruins.js?v=928';

const RUBBLE = 0.72, STONY = new Set([M.stone, M.brick, M.sand, M.cobble]), SOFT = new Set([M.straw, M.cloth, M.leaf, M.glass, M.fire]);
const SIZE = { hall: [96, 96, 88], camp: [64, 48, 42], well: [20, 26, 24] };
const whole = st => (st.was === 'hut' ? houseArt(houseLook(st)) : st.was === 'hall' ? hallArt(st.color ?? undefined) : st.was === 'camp' ? campArt(0, false) : st.was === 'well' ? wellArt() : buildingArt(st.was, st.color ?? undefined));

// Lo de abajo de todo en cada columna (dónde pisa) y dónde empieza la pared, sin contar el techo.
function shape(a, lift = 0.14) {
  const bot = [], top = [];
  for (let x = 0; x < a.w; x++) { bot[x] = -1; top[x] = a.h; for (let y = a.h - 1; y >= 0; y--) { const i = y * a.w + x; if (!a.r[i]) continue; if (bot[x] < 0) bot[x] = y; if (!a.top[i]) top[x] = y; } }
  const solid = bot.filter(b => b >= 0), floor = Math.max(...solid);
  for (let x = 0; x < a.w; x++) if (bot[x] >= 0 && bot[x] < floor - a.h * lift) bot[x] = -1;                 // un alero o un cartel: no toca el piso
  return { bot, top, floor };
}
function soot(a, k, seed) {                                               // tizne: de arriba hacia abajo, en manchas
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = y * a.w + x, r = a.r[i]; if (!r) continue;
    const n = vnoise(x / 6, y / 5, seed + 3) * 0.7 + (1 - y / a.h) * 0.5; if (n > k * 1.25) continue;
    if (STONY.has(r)) { a.t[i] -= 1.1; if (n < k * 0.42) { a.r[i] = M.coal; a.t[i] += 1.4; } }
    else { const brown = vnoise(x / 7, y / 6, seed + 8) > 0.6; a.r[i] = brown ? M.tar : M.coal; a.t[i] = a.t[i] * (brown ? 0.6 : 0.95) + (nz(x, y, seed) < 0.05 ? 1.2 : 0); }   // carbón, y partes a medio quemar
  }
}
function weeds(a, S, n, seed, tall = 3) {                                 // yuyos que se meten contra las paredes
  for (let k = 0; k < n; k++) { const x = Math.floor(nz(k, seed, 5) * a.w), b = S.bot[x]; if (b == null || b < 0) continue; const h = 2 + Math.floor(nz(k, seed, 6) * tall); for (let j = 0; j < h; j++) a.put(x + (j === h - 1 && k % 2 ? 1 : 0), b + 1 - j, M.leaf, 1.6 + j * 0.7); a.put(x + 1, b + 1, M.leaf, 1.6); if (h > 3) a.put(x - 1, b - 1, M.leaf, 3); }
}
function holes(a, k, seed, burnt) {                                       // agujeros en el techo: adentro oscuro y, cada tanto, una vara
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = y * a.w + x; if (!a.top[i] || !a.r[i]) continue;
    const n = vnoise(x / 5.5, y / 4, seed);
    if (n < k) { const beam = (x + (y >> 1)) % 7 < 1.5; a.r[i] = beam ? (burnt ? M.coal : M.beam) : M.dark; a.t[i] = beam ? 2.6 : n < k - 0.06 ? 0.4 : 1.4; }
    else if (n < k + 0.05) a.t[i] -= 1.4;
    else if (!burnt && vnoise(x / 4, y / 3, seed + 9) > 0.62) { a.r[i] = M.moss; a.t[i] = Math.min(4, a.t[i]); }
  }
}
function dull(a, seed) {                                                  // sin gente: vidrios apagados, flores secas, manchas de humedad
  for (let i = 0; i < a.r.length; i++) { const r = a.r[i]; if (!r) continue; const x = i % a.w, y = (i / a.w) | 0; if (r === M.fire) { a.r[i] = M.coal; a.t[i] = 1.5; } else if (r === M.glass) { a.r[i] = M.dark; a.t[i] = 1; } else if (!a.top[i] && vnoise(x / 5, y / 7, seed + 2) > 0.66) a.t[i] -= 1; }
}
function unroof(a, S, seed, keep, burnt) {                                // sin techo: las paredes quedan mordidas; lo de piedra aguanta más que la madera
  const back = [];
  for (let x = 0; x < a.w; x++) {
    if (S.bot[x] < 0) { for (let y = 0; y < a.h; y++) a.cut(x, y); continue; }
    const wall = Math.max(4, S.bot[x] - Math.max(S.top[x], S.bot[x] - Math.round(a.h * 0.42))), jag = 0.55 + 0.75 * vnoise(x / 6, 3, seed) + (nz(x >> 1, 7, seed) - 0.5) * 0.16;
    for (let y = 0; y <= S.bot[x]; y++) {
      const i = y * a.w + x, r = a.r[i]; if (!r) continue;
      const h = S.bot[x] - y, lim = wall * keep * jag * (STONY.has(r) ? 1.25 : SOFT.has(r) ? 0.8 : 1);
      if (h > lim || (a.top[i] && h > 3)) a.r[i] = null; else if (h > lim - 1.6) a.t[i] += 0.9;
    }
    let y = 0; while (y < a.h && !a.r[y * a.w + x]) y++; back[x] = y;
  }
  const base = S.floor;                                                  // la pared de atrás, en sombra, asoma por encima de la de adelante
  for (let x = 0; x < a.w; x++) { if (S.bot[x] < 0 || x > a.w * 0.8 || x < a.w * 0.12) continue; const h = Math.round((base - a.h * 0.2) - vnoise(x / 5, 8, seed + 4) * a.h * 0.16 * keep); for (let y = h; y < back[x]; y++) a.put(x + 4, y, burnt ? M.coal : M.beam, y === h ? 2.4 : 0.9 + (nz(x, y >> 1, seed) < 0.2 ? 0.7 : 0)); }
  for (let k = 0; k < 3; k++) { const x = Math.round(a.w * (0.22 + 0.2 * k + nz(k, seed, 8) * 0.08)), y = base - Math.round(a.h * (0.16 + nz(k, seed, 9) * 0.1)); a.line(x, y, x + Math.round(a.w * 0.17), y - Math.round(a.h * (0.13 - k * 0.05)), burnt ? M.coal : M.beam, burnt ? 2.6 : 3.4, 2, 1); a.line(x, y + 1, x + Math.round(a.w * 0.17), y + 1 - Math.round(a.h * (0.13 - k * 0.05)), burnt ? M.coal : M.beam, 1, 2, 1); }   // vigas caídas, cruzadas
}
function settle(a) {                                                      // lo que quedó en el aire, sin nada abajo que lo sostenga, se cae
  const ok = new Uint8Array(a.w * a.h), q = [], S = Math.max(...a.r.map((r, i) => (r ? (i / a.w) | 0 : 0)));
  for (let i = 0; i < a.r.length; i++) if (a.r[i] && ((i / a.w) | 0) > S - a.h * 0.14) { ok[i] = 1; q.push(i); }
  while (q.length) { const i = q.pop(), x = i % a.w; for (const j of [i - a.w, i + a.w, x ? i - 1 : -1, x < a.w - 1 ? i + 1 : -1, x ? i - a.w - 1 : -1, x < a.w - 1 ? i - a.w + 1 : -1]) if (j >= 0 && j < a.r.length && a.r[j] && !ok[j]) { ok[j] = 1; q.push(j); } }
  for (let i = 0; i < a.r.length; i++) if (!ok[i]) a.r[i] = null;
}
// Escombros: los primeros palmos de la pared y, encima, un montón de lo mismo con lo que estaba hecho.
function rubbleOf(src, S, left, seed, burnt) {
  const a = new Art(src.w, src.h), W = src.w, count = new Map(), q = W / 64;
  for (let i = 0; i < src.r.length; i++) { const r = src.r[i]; if (r && !SOFT.has(r) && r !== M.dark && r !== M.beam) count.set(r, (count.get(r) ?? 0) + 1); }
  const mats = [...count].sort((p, o) => o[1] - p[1]).slice(0, 3).map(p => p[0]), stone = mats.some(m => STONY.has(m)), xs = S.bot.map((b, x) => (b >= 0 ? x : -1)).filter(x => x >= 0), x0 = xs[0], x1 = xs.at(-1), base = S.floor;
  const dark = m => (burnt && !STONY.has(m) ? M.coal : m), rock = STONY.has(mats[0]) ? 0.8 : 0.5, H = 11 * q * left;
  for (let x = x0; x <= x1; x++) {                                        // la mancha de tierra, ceniza y astillas
    const u = (x - x0) / Math.max(1, x1 - x0) * 2 - 1, h = Math.sqrt(Math.max(0, 1 - u * u)) * 6 * q * (0.7 + 0.5 * vnoise(x / 4, 2, seed)) * (0.5 + left * 0.5);
    for (let y = Math.round(base - 3 * q - h); y <= base - 3 * q + h * 0.55; y++) if (vnoise(x / 3, y / 2, seed + 1) < 0.35 + left * 0.6) a.put(x, y, burnt ? M.coal : M.soil, 1.6 + vnoise(x / 2, y / 2, seed + 5) * 1.6);
  }
  for (let x = x0; x <= x1; x++) { const b = S.bot[x]; if (b < 0) continue; const h = H * (vnoise(x / 5, 4, seed) - 0.28) * 1.5; for (let y = Math.max(0, Math.round(b - h)); y <= b; y++) { const i = y * W + x; if (src.r[i]) a.put(x, y, dark(src.r[i]), src.t[i] - (burnt ? 0.8 : 0) + (y < b - h + 1.4 ? 0.8 : 0)); } }
  const n = Math.round(26 * q * q * left) + 4;
  for (let k = 0; k < n; k++) {                                           // de atrás hacia adelante: piedras, tablas y vigas
    const v = k / n, u = nz(k, seed, 11) * 2 - 1, x = Math.round((x0 + x1) / 2 + u * (x1 - x0) * 0.42), y = Math.round(base - 8 * q + v * 8 * q - (1 - Math.abs(u)) * 5 * q * left), m = mats[k % mats.length] ?? M.wood, kind = nz(k, seed, 12);
    if (stone && kind < rock) boulder(a, x, y, 3 + Math.round(kind * 5 * q), 3 + (kind > 0.6 ? 1 : 0), k, 0);
    else { const L = Math.round((4 + nz(k, seed, 14) * 9) * q), s = Math.round((nz(k, seed, 15) - 0.5) * 8 * q), r = STONY.has(m) ? M.beam : m; a.line(x, y, x + L, y - s, dark(r), burnt ? 2.8 : 3.8, 1, 1); a.line(x, y + 1, x + L, y + 1 - s, dark(r), burnt ? 1 : 2, 1, 1); }
  }
  if (burnt) for (let k = 0; k < 3; k++) { const x = Math.round(x0 + (x1 - x0) * (0.14 + 0.33 * k)), h = Math.round((5 + nz(k, seed, 16) * 9) * q * left); a.box(x, base - 2 - h, 2, h, M.coal, 2.2); a.put(x, base - 2 - h, M.coal, 4); }   // postes quemados que siguen parados
  return a;
}
// Lo que está al ras del suelo o cavado (el círculo de los orcos, el claro de los elfos, el patio de los enanos): se lo comen la tierra y el musgo.
function sunk(a, w, seed, burnt) {
  dull(a, seed); if (burnt) soot(a, 0.8, seed);
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = y * a.w + x; if (!a.r[i]) continue; const n = vnoise(x / 8, y / 6, seed) * 0.75 + vnoise(x / 3, y / 3, seed + 6) * 0.25;
    if (w > RUBBLE && vnoise(x / 6, y / 5, seed + 11) < (w - RUBBLE) * 3) a.r[i] = null;
    else if (n < 0.24 + w * 0.6) { const old = nz(x >> 1, y >> 1, seed) < 0.3 + w * 0.3; a.r[i] = burnt ? M.coal : old ? M.moss : M.soil; a.t[i] = 1.8 + n * 1.6 + (nz(x, y, seed) < 0.12 ? 0.9 : 0); }
  }
  return a;
}
function piece(st, snow, src = null) {
  const seed = st.seed ?? 1, burnt = st.how === 'fire', w = st.wear, a = src ?? whole(st), S = shape(a, src ? 0.3 : 0.14), camp = st.was === 'camp';
  if (src && flatLook(st.look)) return sunk(a, w, seed, burnt).done(snow, seed);
  if (!burnt && st.how === 'old' && w < 0.5) { dull(a, seed); holes(a, w < 0.12 ? 0.2 : w < 0.25 ? 0.3 : w < 0.38 ? 0.42 : 0.54, seed, false); if (camp && w > 0.25) for (let i = 0; i < a.r.length; i++) if (a.r[i] === M.cloth && vnoise(i % a.w / 4, (i / a.w | 0) / 4, seed) < 0.42) { a.r[i] = M.dark; a.t[i] = 1; } weeds(a, S, Math.round((8 + w * 40) * a.w / 64), seed); return a.done(snow, seed); }
  const fallen = st.how === 'old' ? RUBBLE : burnt ? 0.66 : 0;
  if (w < fallen) { if (burnt) soot(a, 0.95, seed); else dull(a, seed); unroof(a, S, seed, burnt ? 0.85 : 1.05 - (w - 0.5) * 1.6, burnt); settle(a); weeds(a, S, burnt ? 0 : Math.round(24 * a.w / 64), seed, 4); return a.done(snow, seed); }
  const left = Math.max(0.12, Math.min(1, (1 - w) / (1 - Math.max(0.55, fallen)))), b = rubbleOf(a, S, left, seed, burnt);
  weeds(b, S, Math.round((1 - left) * 26 * a.w / 64), seed, 3);
  return b.done(snow, seed);
}
// Los restos de lo que hizo otra raza: el mismo destrozo sobre su propio dibujo. px: puntos por casilla (el doble que lo de la gente); ax, foot: dónde pisa.
const looks = new Map(), lookKey = L => Object.entries(L).map(([k, v]) => `${k}${v}`).join();
function raceRuin(st, snow) {
  const q = Math.max(Math.floor(st.wear * 16) / 16 + 0.001, st.wear >= RUBBLE ? RUBBLE : 0), seed = (st.seed ?? 1) % 5 + 1, id = lookKey(st.look);
  let g = looks.get(id); if (!g) { const { a, ax, ay, dy } = raceShape(st.look); looks.set(id, g = { w: a.w, h: a.h, ax, foot: ay, dy }); }
  return { c: made(`RAZA|${id}|${st.how}|${q}|${seed}|${snow}`, () => piece({ ...st, wear: q, seed }, snow, raceShape(st.look).a)), ...g, px: 32, shade: !flatLook(st.look) };
}
// { c, w, h, foot, shade }: el dibujo, su medida y la fila del pie. De a poco: cambia unas 16 veces en toda su vida.
export function ruinFrame(st, snow = 0) {
  if (st.look) return raceRuin(st, snow);
  const [w, h, foot] = SIZE[st.was] ?? [64, 64, 61], q = Math.floor(st.wear * 16) / 16 + 0.001;
  const s = { ...st, wear: Math.max(q, st.wear >= RUBBLE ? RUBBLE : 0) };
  return { c: made(`RUIN|${st.was}|${houseLook(st)}|${st.was === 'hall' || st.was === 'barracks' ? st.color : ''}|${st.how}|${s.wear}|${(st.seed ?? 1) % 5}|${snow}`, () => piece({ ...s, seed: (st.seed ?? 1) % 5 + 1 }, snow)), w, h, foot, shade: st.was !== 'well' && st.was !== 'camp' };
}
// ---- mientras se quema, y si lo apagaron a tiempo (v508) ----
// El fuego sube: lo negro va del pie para arriba (o del techo para abajo, si le pegó un rayo), con el borde ondulado y brasas si todavía arde.
// reach: por qué fila va el fuego en la columna x. La usan el tizne y las llamas (fire.js), así salen justo de ahí.
const lit = st => ({ ...st, was: st.was ?? (st.kind === 'camp' && st.level ? 'hut' : st.kind) });   // el campamento que ya creció se ve como una casa
export const reach = (F, x, w) => F * 1.3 - 0.15 + (vnoise(x / (w / 7), 3, 57) - 0.5) * 0.3;
const extent = a => { let y0 = a.h, y1 = 0; for (let i = 0; i < a.r.length; i++) if (a.r[i]) { const y = (i / a.w) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [y0, y1]; };
// Tizna los puntos de a: q, hasta dónde subió (0 a 1); late, cuánto lleva arriba; live, si todavía arde; top, si empezó por el techo.
function blacken(a, q, late, live, top, camp = false) {
  const [y0, y1] = extent(a);
  for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
    const i = y * a.w + x, r = a.r[i]; if (!r || (camp && r === M.fire)) continue;
    const u = (y1 - y) / (y1 - y0), d = reach(q, x, a.w) - (top ? 1 - u : u) + (nz(x >> 1, y >> 1, 58) - 0.5) * 0.05;   // cuánto hace que pasó por acá
    if (d < -0.07) continue;
    const stony = STONY.has(r), open = r === M.glass || r === M.dark;
    if (d < 0) { a.t[i] -= stony ? 0.6 : 1.2; continue; }                // lo que tiene justo encima se tuesta antes de prender
    if (open) { if (live) { a.r[i] = M.fire; a.t[i] = 2 + nz(x, y, 59) * 2.4; } else { a.r[i] = M.dark; a.t[i] = 0.6; } continue; }   // por la ventana se ve el fuego de adentro
    if (stony) { a.t[i] -= 1.2; if (vnoise(x / 6, y / 7, 60) > 0.58) { a.r[i] = M.coal; a.t[i] += 1.2; } continue; }   // la piedra no arde: se tizna
    if (a.top[i] && d > 0.16 && vnoise(x / 5.5, y / 4, 61) < Math.min(0.5, (d - 0.16) * 0.55 + late * 0.05)) {   // el techo se agujerea y asoman las varas
      const beam = (x + (y >> 1)) % 7 < 1.5; a.r[i] = beam ? M.coal : live ? M.fire : M.dark; a.t[i] = beam ? 2.4 : live ? 0.4 + nz(x, y, 62) * 1.4 : 0.5; continue;
    }
    if (live && (d < 0.045 ? nz(x, y, 63) < 0.6 : nz(x, y, 64) < 0.03)) { a.r[i] = M.fire; a.t[i] = 1.6 + nz(x, y, 65) * 2.4; continue; }
    const brown = d < 0.12 || vnoise(x / 7, y / 6, 66) > 0.66; a.r[i] = brown ? M.tar : M.coal; a.t[i] = a.t[i] * (brown ? 0.65 : 0.9) + (nz(x, y, 67) < 0.05 ? 1 : 0);
  }
  return a;
}
// Lo mismo para lo que hizo otra raza: se deja puesto en skin.on mientras se la dibuja (entity-render.js), y su propio módulo pinta todo lo demás.
export function raceSoot(st, live) {
  const q = Math.max(1, Math.round(climb(st.char) * 16)), late = Math.round(Math.max(0, st.char - 0.6) * 10);
  return { key: `CHAR|${q}|${late}|${live ? 1 : 0}|${st.fromTop ? 1 : 0}`, soot: a => blacken(a, q / 16, late, live, st.fromTop).done(0) };
}
export function sootedFrame(st, char, live, color, snow = 0, f = 0) {
  const s = lit(st), q = Math.max(1, Math.round(climb(char) * 16)), late = Math.round(Math.max(0, char - 0.6) * 10), camp = s.was === 'camp';
  return made(`CHAR|${s.was}|${houseLook(s)}|${color ?? ''}|${q}|${late}|${live ? 1 : 0}|${st.fromTop ? 1 : 0}|${snow}|${camp ? f : 0}`, () => {
    return blacken(camp ? campArt(f) : whole({ ...s, color }), q / 16, late, live, st.fromTop, camp).done(snow, 4);
  });
}
// La silueta de un edificio, para saber de dónde salen las llamas: por columna, dónde empieza (top) y dónde pisa (bot); `burns` dice si ahí hay algo que arda.
const faces = new WeakMap(), keptFace = new Map();
export function faceOf(st) {
  if (st.kind === 'ruin') { const r = ruinFrame(st); let o = faces.get(r.c); if (!o) { const d = readPixels(r.c.getContext('2d')).data; faces.set(r.c, o = { ...outlineOf(r.w, r.h, r.foot, i => d[i * 4 + 3] > 200, () => true), ...(r.px && { ax: r.ax, dy: r.dy, px: r.px }) }); } return o; }
  if (st.folk || st.alien) { const L = lookOf(st), key = `RAZA|${lookKey(L)}`; let o = keptFace.get(key); if (!o) { const { a, ax, ay, dy } = raceShape(L); keptFace.set(key, o = { ...outlineOf(a.w, a.h, ay, i => !!a.r[i], i => !STONY.has(a.r[i])), ax, dy, px: 32 }); } return o; }
  const s = lit(st), key = `${s.was}|${houseLook(s)}`; let o = keptFace.get(key);
  if (!o) { const a = whole(s); keptFace.set(key, o = outlineOf(a.w, a.h, s.was === 'camp' ? 45 : 61, i => !!a.r[i], i => !STONY.has(a.r[i]))); }
  return o;
}
function outlineOf(w, h, foot, full, soft) {
  const top = [], bot = []; let y0 = h, y1 = 0, x0 = w, x1 = 0;
  for (let x = 0; x < w; x++) { top[x] = -1; for (let y = 0; y < h; y++) if (full(y * w + x)) { if (top[x] < 0) top[x] = y; bot[x] = y; } if (top[x] >= 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, top[x]); y1 = Math.max(y1, bot[x]); } }
  return { w, h, foot, top, bot, x0, x1, y0, y1, burns: (x, y) => x >= 0 && y >= 0 && x < w && y < h && full(y * w + x) && soft(y * w + x) };
}

const bite = (src, k, seed, step = 1) => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.drawImage(src, 0, 0); for (let j = 0; j < c.height; j += step) for (let i = 0; i < c.width; i += step) if (vnoise(i / 5, j / 4, seed) < k) x.clearRect(i, j, step, step); return c; };
export const ruinPlaza = wear => { const q = Math.floor(wear * 10) / 10; return made(`RPLAZA|${q}`, () => bite(plazaFrame(), 0.2 + q * 0.75, 21)); };   // el pasto se la va comiendo
export const ruinPier = (art, key, st) => { const q = Math.floor(st.wear * 10) / 10; return { ...art, c: made(`RPIER|${key}|${st.how}|${q}`, () => { const c = bite(art.c, 0.28 + q * 0.6, 13); if (st.how === 'fire') { const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(24,22,30,0.72)'; x.fillRect(0, 0, c.width, c.height); } return c; }) }; };

// Lo que queda de un tramo: piedras de la muralla, o los palos rotos de la cerca y la empalizada.
export function stubFrame(s, left) {
  const q = Math.ceil(Math.max(0.01, left) * 4), v = s.i % 5, burnt = s.how === 'fire';
  return made(`STUB|${s.k}|${burnt}|${q}|${v}`, () => {
    const a = new Art(16, 16);
    if (s.k === BUILD.WALL) { for (let k = 0; k < q * 2 + 1; k++) boulder(a, 2 + Math.round(nz(k, v, 1) * 9), 6 + Math.round(nz(k, v, 2) * 7), 4 + (k & 1), 3, 3 + (nz(k, v, 3) - 0.5), 0); return a.done(); }
    const r = burnt ? M.coal : s.k === BUILD.PALISADE ? M.log : M.wood, tall = s.k === BUILD.PALISADE ? 2 : 1;
    for (let k = 0; k < Math.min(3, q); k++) { const x = 2 + k * 5 + Math.round(nz(k, v, 4) * 2), h = 2 + Math.round(nz(k, v, 5) * 2 * tall + tall * q / 2); a.box(x, 13 - h, 1, h, r, 3.8); a.box(x + 1, 14 - h, 1, h - 1, r, 1.6); }
    if (q > 1) { a.line(3, 13, 12, 14 - (v & 1) * 3, r, 3.4); a.line(3, 14, 12, 15 - (v & 1) * 3, r, 1.2); }
    return a.done();
  });
}
// Para la ficha.
export const ruinPic = st => (st.was === 'plaza' ? ruinPlaza(st.wear) : framed(st.was === 'dock' ? stubFrame({ k: BUILD.PALISADE, i: 2, how: st.how }, 1) : ruinFrame(st).c, false)).toDataURL();

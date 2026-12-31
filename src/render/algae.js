// Algas en el agua: praderas en el fondo bajito de la orilla que se mecen con el agua. Crecen de a manchones, no una por
// casilla. Cuantas más algas le quedan a ese lago (o al mar), más grandes y tupidos son los manchones: si los peces y las
// tortugas se las comen, se achican. Cada mata entra entera en el agua que se ve, también cuando se mece: ver `placeIn`.
import { TILE } from './terrain-render.js?v=803';
import { algaeOf } from '../world/algae.js';
import { fixed, coralR } from '../world/corals.js?v=803';
import { weedMark, planted } from '../world/weeds.js';
import { vnoise } from './noise.js';
import { inWater, waterStamp } from './water.js?v=803';

const h01 = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
// Tres plantas, de la sombra a la luz. Bajo el agua el color se apaga y se va al azul, más cuanto más hondo (la base).
const TONES = [
  [[20, 62, 66], [30, 88, 74], [52, 118, 78], [92, 152, 84]],            // cintas largas (lagos)
  [[26, 60, 64], [48, 84, 62], [84, 108, 62], [132, 138, 78]],           // algas pardas de hoja ancha (mar)
  [[18, 66, 74], [28, 94, 90], [50, 126, 104], [94, 162, 116]],          // matas cortas y tupidas (los dos)
];
// Cada mata es un dibujito guardado, con sus hojas ya inclinadas: se dibuja de una vez. Todas van en una sola lámina.
const SW = 16, SH = 14, SWAYS = 7, FORMS = 5, KINDS = 3;
let sheet = null, edges = null;                                           // edges: por dibujo, hasta dónde llega cada renglón a izquierda y derecha al mecerse
function clumps() {
  if (sheet) return sheet;
  sheet = document.createElement('canvas'); sheet.width = SW * SWAYS; sheet.height = SH * FORMS * KINDS;
  const x = sheet.getContext('2d');
  for (let kind = 0; kind < KINDS; kind++) for (let f = 0; f < FORMS; f++) for (let k = 0; k < SWAYS; k++) {
    const X = k * SW, Y = (kind * FORMS + f) * SH, id = kind * 17 + f * 5, sway = (k / (SWAYS - 1) * 2 - 1) * 2, T = TONES[kind], half = 3 + f * 0.8;
    const put = (px, py, c, al) => { if (px >= 0 && px < SW && py >= 0 && py < SH) { x.clearRect(X + px, Y + py, 1, 1); x.fillStyle = `rgba(${c.join(',')},${al})`; x.fillRect(X + px, Y + py, 1, 1); } };
    for (let py = -1; py <= 1; py++) for (let px = -Math.ceil(half) - 1; px <= half + 1; px++) if ((px / (half + 1)) ** 2 + (py / 1.6) ** 2 < 1) put(8 + px, SH - 2 + py, [14, 44, 60], 0.24);   // sombra en el fondo
    const n = kind === 2 ? 9 + f : 5 + f;
    for (let s = 0; s < n; s++) {                                        // las de atrás primero: más altas y más oscuras
      const back = 1 - s / (n - 1), at = 8 + (h01(id, s) * 2 - 1) * half, len = (kind === 2 ? 2 + h01(id, s + 20) * 3 : 3 + h01(id, s + 20) * 4.5) + back * 1.6, lean = (at - 8) * 0.28 + (h01(id, s + 40) - 0.5) * 1.6;
      const foot = SH - 2 - Math.round(back * 1.4);
      for (let q = 0; q < len; q++) {
        const u = q / len, cx = Math.round(at + (lean + sway) * u * u + Math.sin(u * 5 + s * 2 + k * 0.5) * 0.7 * u), t = Math.min(3, Math.floor(u * 2.6 + (1 - back) * 1.3));
        put(cx, foot - q, T[t], 0.4 + 0.24 * u);
        if (kind === 1 && u > 0.2 && u < 0.85 && q % 3 !== 0) put(cx + (s & 1 ? 1 : -1), foot - q, T[Math.max(0, t - 1)], 0.44);   // hoja ancha
      }
    }
  }
  const all = x.getImageData(0, 0, sheet.width, sheet.height).data;
  edges = Array.from({ length: KINDS * FORMS }, (_, d) => {
    const rows = [];
    for (let r = 0; r < SH; r++) {
      let a = SW, b = -1;
      for (let c = 0; c < sheet.width; c++) if (all[((d * SH + r) * sheet.width + c) * 4 + 3]) { a = Math.min(a, c % SW); b = Math.max(b, c % SW); }
      if (b >= 0) rows.push([a - 8, b - 7, r - SH + 1]);                    // desde el pie de la mata, en puntos de 16 por casilla
    }
    return rows;
  });
  return sheet;
}
// ¿Entra ese dibujo entero en el agua, con el pie en (x, y) (en casillas)? La orilla dibujada es una curva que no sigue las
// casillas, así que se pregunta por el agua pintada. Se deja libre un punto del suelo alrededor: la mata no toca la tierra.
function fitsIn(rows, x, y) {
  for (const [a, b, r] of rows) {
    const Y = y * 8 + r / 2, x0 = x * 8 + a / 2 - 1, x1 = x * 8 + b / 2 + 1;
    for (let X = x0; X < x1 + 1; X++) { const q = Math.floor(Math.min(X, x1)); if (!inWater(q, Math.floor(Y - 1)) || !inWater(q, Math.floor(Y + 1.5))) return false; }
  }
  return true;
}
// El lugar de una mata: donde le tocó; si se sale, corrida hacia el agua lo menos posible; si no hay lugar, una más chica; y
// si tampoco, ahí no crece. Devuelve [x, y, dibujo] o null.
function placeIn(x, y, kind, form) {
  for (let f = form; f >= 0; f = f > 0 ? Math.floor(f / 2) : -1) {
    const d = kind * FORMS + f, rows = edges[d];
    if (fitsIn(rows, x, y)) return [x, y, d];
    for (let r = 0.2; r < 1.1; r += 0.2) for (let k = 0; k < 12; k++) {
      const X = x + Math.cos(k * 0.5236) * r, Y = y + Math.sin(k * 0.5236) * r;
      if (fitsIn(rows, X, Y)) return [X, Y, d];
    }
  }
  return null;
}
// Dónde puede haber algas (donde llega la luz: cerca de la orilla). Solo cambia cuando el agua sube o baja.
let lightHand; let light = null, lightKey = null, lightV = '', lightAll = null, ford = new Map(), spots = new Map();   // spots: el lugar ya buscado de cada mata
function lightOf(grid) {
  const v = `${grid.lakeVersion}|${waterStamp()}`;
  if (light && lightKey === grid.lakeId && lightV === v && lightHand === grid.weedHand) return light;
  lightKey = grid.lakeId; lightV = v; lightHand = grid.weedHand; spots = new Map();
  const w = grid.w, h = grid.h, N = w * h, wet = i => grid.lakeId[i] >= 0 && grid.lakeWet[i];
  light = new Float32Array(N); lightAll = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!wet(i)) continue;
    let near = 0;
    for (let dy = -2; dy <= 2 && near < 1; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * w + dx; if (j >= 0 && j < N && !wet(j)) { near = Math.abs(dx) + Math.abs(dy) <= 2 ? 1 : 0.5; if (near === 1) break; } }
    const L = grid.lakes[grid.lakeId[i]];
    if (!near && !L.sea && L.size < 40) near = 0.4;                       // el laguito chico es todo bajito
    if (L.sea && !(wet(i - 1) && wet(i + 1) && wet(i - w) && wet(i + w))) continue;   // donde rompe la ola no se agarran
    if (near && h01(i, 1) <= near * 0.85) { light[i] = near; lightAll.push(i); }
  }
  for (const i of planted(grid)) if (wet(i)) { if (!light[i]) lightAll.push(i); light[i] = 1; }   // las que puso quien juega
  // La crecida que junta dos lagos lleva las plantas de los dos: cada mitad del cauce, las del que tiene al lado. ford: por casilla, qué lago es.
  ford = new Map();
  for (const r of grid.rills ?? []) for (let k = 1; k < r.path.length - 1; k++) { const i = r.path[k]; if (wet(i) || ford.has(i)) continue; ford.set(i, k * 2 < r.path.length ? r.a : r.b); if (!light[i]) lightAll.push(i); light[i] = 1; }
  for (const k of grown) if (!ford.has(k >> 4)) grown.delete(k);
  return light;
}

// Lo que vive pegado al fondo: donde hay una cueva de pulpo, un coral, una almeja o un erizo no se dibuja la mata que quedaría encima o debajo.
// Se rearma cada medio segundo. busy: por casilla, los [x, y, medio ancho, alto] que la tocan. shown: las matas que se están yendo o volviendo.
let busy = new Map(), busyAt = -1e9, busyG = null, lastMs = 0; const shown = new Map(), grown = new Set();   // grown: las matas que ya asomaron en una crecida
function bottom(grid, now) {
  if (busyG === grid && now >= busyAt && now - busyAt < 500) return;
  if (busyG !== grid) shown.clear();
  busyG = grid; busyAt = now; busy = new Map();
  const put = (x, y, r, up) => { const it = [x, y, r, up]; for (let b = Math.floor(y - up); b <= Math.floor(y + 0.9); b++) for (let a = Math.floor(x - r - 0.5); a <= Math.floor(x + r + 0.5); a++) { const k = b * grid.w + a; let l = busy.get(k); if (!l) busy.set(k, l = []); l.push(it); } };
  for (const d of grid.critterState?.octoDens ?? []) put(d.x, d.y + 0.25, 0.7, 0.8);
  for (const c of grid.critters ?? []) if (!c.gone && !c.aloft) { if (c.k === 'coral') { if (fixed(c)) put(c.x, c.y + 0.1, coralR(c), coralR(c) * 1.3); } else if (c.k === 'urchin' || c.k === 'clam') put(c.x, c.y + 0.12, 0.24 * (c.sz ?? 1), 0.35); }
}
// ¿La mata con el pie en (x, y) pisa algo del fondo? Mide unas 0,3 casillas a cada lado del pie y 0,45 de alto.
const onBottom = (grid, x, y) => busy.get(Math.floor(y) * grid.w + Math.floor(x))?.some(([a, b, r, up]) => Math.abs(a - x) < r + 0.26 && y > b - up && y - 0.45 < b);

export function drawAlgae(ctx, grid, cam, vw, vh, timeMs) {
  if (!grid.lakeId || !grid.lakes) return;
  const t = TILE * cam.z;
  if (t < 6) return;
  const near = lightOf(grid), lvl = new Map(), sea0 = 1, w = grid.w, img = clumps(), seed = (grid.map.seed ?? 1) + 611;
  const px = t / 16, sw = Math.ceil(SW * px), sh = Math.ceil(SH * px);
  ctx.imageSmoothingEnabled = false;
  bottom(grid, timeMs); const fade = Math.min(1, Math.max(0, timeMs - lastMs) / 700); lastMs = timeMs;
  for (const i of lightAll) {
    const X = i % w, Y = (i / w) | 0, bx = cam.x + X * t, by = cam.y + Y * t;
    if (bx < -t || by < -t || bx > vw + t || by > vh + t) continue;
    const L = ford.get(i) ?? grid.lakeId[i];
    let a = lvl.get(L); if (a == null) lvl.set(L, a = algaeOf(grid, grid.lakes[L]) * sea0);
    if (a <= 0.02) continue;
    const hand = weedMark(grid, i); if (hand < 0) continue;
    const bed = hand ? 0.12 + 0.3 * a : vnoise(X / 2.7, Y / 2.7, seed) - (1 - a * (0.45 + 0.35 * near[i]));   // manchones, más anchos cuantas más algas hay
    if (bed < 0) continue;
    const n = 1 + Math.min(3, Math.floor(bed * 7 + h01(i, 2)));
    for (let s = 0; s < n; s++) {
      const id = (i * 4 + s) * 4 + n - 1;
      let at = spots.get(id);
      if (at === undefined) {
        const kind = vnoise(X / 5, Y / 5, seed + 3) > 0.52 ? 2 : grid.lakes[L].sea ? 1 : 0, form = Math.floor(h01(i, 11 + s) * 4.99);
        spots.set(id, at = placeIn(X + 0.1 + h01(i, 3 + s) * 0.8, Y + (s + 0.4 + h01(i, 7 + s) * 0.6) / n, kind, form));
      }
      if (!at) continue;
      if (ford.has(i) && !grown.has(id)) { grown.add(id); shown.set(id, 0); }   // en la crecida asoman de a poco
      const off = onBottom(grid, at[0], at[1]); let al = shown.get(id) ?? 1;
      if (off || al < 1) { al = off ? al - fade : al + fade; if (al >= 1) shown.delete(id); else shown.set(id, al = Math.max(0, al)); if (al <= 0) continue; ctx.globalAlpha = al; }   // se va y vuelve de a poco
      const sx = cam.x + at[0] * t, sy = cam.y + at[1] * t;
      const sway = Math.round((Math.sin(timeMs / 1100 + X * 0.6 + Y * 0.35 + s * 0.4) + 1) / 2 * (SWAYS - 1));   // la misma onda recorre la pradera
      ctx.drawImage(img, sway * SW, at[2] * SH, SW, SH, Math.round(sx - 8 * px), Math.round(sy - (SH - 1) * px), sw, sh);
      if (al < 1) ctx.globalAlpha = 1;
    }
  }
}

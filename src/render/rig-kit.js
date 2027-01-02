// Herramientas de la animación procedural de las criaturas chicas (critter-rig.js): el lienzo donde se pinta cada cuadro
// píxel a píxel, las formas para armar el cuerpo por partes (óvalos, líneas, miembros con codo, cadenas para colas y alas,
// trozos de sprite), el borde oscuro, los relojes al azar de cada criatura y el seguimiento de cuánto se movió.
// Todo mira a la derecha; al dibujar se da vuelta si mira a la izquierda. Una casilla son 32 píxeles del dibujo.
import { HDPAL } from './critter-art.js';
import { rgba } from './rig.js?v=949';
import { hurt } from './hurt-now.js?v=949';
import { lightAndOutline } from './pixel-light.js?v=949';

export const C = HDPAL;
export const TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const frac = v => v - Math.floor(v);
export const rnd = (a, b) => a + Math.random() * (b - a);
export const q = (v, n = 10) => Math.round(v * n) / n;                  // redondeado (para que los cuadros se repitan)

// ---- el lienzo ----
let BW = 152, BH = 152, buf = new Uint32Array(BW * BH);                    // se agranda solo la primera vez que hay que pintar un gigante (bake)
let FW = 0, FH = 0, shear = 0, sx0 = 0, OX = 0, OY = 0, Z = 1;
// Retrato con lupa (s.zoom en bake): el mismo cuerpo, pintado al doble con el punto fino. Las formas (flesh, voval, limb, line, oval)
// se calculan de nuevo a ese tamaño, así no quedan cuadrados grandes; lo suelto (un ojo, una pluma) va en bloquecitos.
export const lens = () => Z;
export function fine(f) {                                                 // f(k) pinta en puntos finales: hay que darle todo multiplicado por k
  const k = Z, x = OX, y = OY, s = sx0;
  Z = 1; OX *= k; OY *= k; sx0 *= k;
  try { return f(k); } finally { Z = k; OX = x; OY = y; sx0 = s; }
}
// Origen del dibujo: para lienzos más grandes que el cuerpo (una lanza larga), el cuerpo se dibuja corrido (x, y).
export function origin(x = 0, y = 0) { OX = x; OY = y; }
function fill(x, y, w, h, c) {
  x = Math.floor(x + OX); y = Math.floor(y + OY);
  const x0 = x < 0 ? 0 : x, x1 = x + w > FW ? FW : x + w, y0 = y < 0 ? 0 : y, y1 = y + h > FH ? FH : y + h;
  if (x0 >= x1 || y0 >= y1) return;
  const v = rgba(c);
  for (let r = y0; r < y1; r++) buf.fill(v, r * BW + x0, r * BW + x1);
}
// Rectángulo (con la inclinación puesta, cada columna baja o sube según lo lejos que está de la columna sx0).
export function R(x, y, w, h, c) {
  if (Z > 1) { fine(k => R(x * k, y * k, w * k, h * k, c)); return; }
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  if (w <= 0 || h <= 0 || !c) return;
  if (!shear) { fill(x, y, w, h, c); return; }
  for (let i = 0; i < w; i++) fill(x + i, y + Math.round(shear * (x + i - sx0)), 1, h, c);
}
// Inclina lo que se pinte después (el cuerpo que sube o baja de adelante): k píxeles por columna, alrededor de la columna x.
export function tilt(k, x = 0) { shear = k; sx0 = x; }
export const px = (x, y, c) => R(x, y, 1, 1, c);
// Un píxel suelto ya convertido a entero (tones() de pixel-light.js), y leer el que hay: para las partes con luz (flesh.js).
// Se llama cientos de miles de veces por segundo: así de corta el navegador la mete adentro de quien la usa y no crea nada en cada punto.
export function put(x, y, v) {
  if (Z > 1 || shear) { bentPut(x, y, v); return; }
  x = Math.floor(x + OX); y = Math.floor(y + OY);
  if (x >= 0 && y >= 0 && x < FW && y < FH) buf[y * BW + x] = v;
}
function bentPut(x, y, v) {
  if (Z > 1) { fine(k => { x = Math.floor(x * k); y = Math.floor(y * k); for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) put(x + i, y + j, v); }); return; }
  y += Math.round(shear * (x - sx0));
  x = Math.floor(x + OX); y = Math.floor(y + OY);
  if (x >= 0 && y >= 0 && x < FW && y < FH) buf[y * BW + x] = v;
}
export function peek(x, y) {
  if (Z > 1) return fine(k => peek(x * k, y * k));
  if (shear) y += Math.round(shear * (x - sx0));
  x = Math.floor(x + OX); y = Math.floor(y + OY);
  return x >= 0 && y >= 0 && x < FW && y < FH ? buf[y * BW + x] : 0;
}
export function blob(x, y, w, h, c) { R(x + 1, y, w - 2, h, c); R(x, y + 1, w, h - 2, c); }
export function oval(cx, cy, rx, ry, c) {                                // óvalo lleno con centro (cx, cy)
  if (Z > 1) { fine(k => oval(cx * k, cy * k, rx * k, ry * k, c)); return; }
  for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
    const dy = (j + 0.5 - cy) / ry;
    if (dy * dy > 1) continue;
    const h = rx * Math.sqrt(1 - dy * dy), a = Math.round(cx - h), b = Math.round(cx + h);
    if (b > a) R(a, j, b - a, 1, c);
  }
}
export function line(x0, y0, x1, y1, c, w = 1) {
  if (Z > 1) { fine(k => { const o = (k - 1) / 2; line(x0 * k + o, y0 * k + o, x1 * k + o, y1 * k + o, c, w * k); }); return; }
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = (w - 1) / 2;
  for (let k = 0; k <= n; k++) R(Math.round(x0 + (x1 - x0) * k / n - o), Math.round(y0 + (y1 - y0) * k / n - o), w, w, c);
}
// Un miembro de dos tramos (pata, brazo) de (x0, y0) a (x1, y1): si la punta queda más cerca que el largo, se dobla en el
// medio; bend 1 dobla hacia adelante de la dirección (una pata que baja dobla la rodilla hacia adelante), -1 hacia atrás.
export function limb(x0, y0, x1, y1, len, bend, c, w = 1, c2 = c) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, k = d < len ? Math.sqrt(len * len - d * d) / 2 : 0;
  const mx = (x0 + x1) / 2 + dy / d * k * bend, my = (y0 + y1) / 2 - dx / d * k * bend;
  line(x0, y0, mx, my, c, w); line(mx, my, x1, y1, c2, w);
  return [mx, my];
}
// Cadena (cola, cuello, ala): segmentos [largo, ángulo, ancho, color] uno detrás del otro. Devuelve la punta.
export function chain(x, y, segs, c) {
  let px0 = x, py0 = y;
  for (const [len, a, w = 1, col = c] of segs) {
    const nx = px0 + Math.cos(a) * len, ny = py0 + Math.sin(a) * len;
    line(px0, py0, nx, ny, col, w);
    px0 = nx; py0 = ny;
  }
  return [px0, py0];
}
// Un trozo de sprite (filas de letras de la paleta); map cambia letras (ojo cerrado, hembra) y flip lo da vuelta.
export function stamp(rows, x, y, map = null, flip = false) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j], n = r.length;
    for (let i = 0; i < n; i++) {
      let ch = r[i];
      if (ch === '.') continue;
      if (map && map[ch] !== undefined) ch = map[ch];
      const col = C[ch];
      if (col) R(x + (flip ? n - 1 - i : i), y + j, 1, 1, col);
    }
  }
}
// Triángulo lleno (un ala vista de costado: la base en el lomo y la punta que sube y baja).
export function tri(x0, y0, x1, y1, x2, y2, c) {
  if (Z > 1) { fine(k => tri(x0 * k, y0 * k, x1 * k, y1 * k, x2 * k, y2 * k, c)); return; }
  const a = Math.floor(Math.min(x0, x1, x2)), b = Math.ceil(Math.max(x0, x1, x2)), t = Math.floor(Math.min(y0, y1, y2)), u = Math.ceil(Math.max(y0, y1, y2));
  const e = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  const area = e(x0, y0, x1, y1, x2, y2);
  if (!area) { line(x0, y0, x1, y1, c); line(x1, y1, x2, y2, c); return; }
  const sg = area > 0 ? 1 : -1;
  for (let j = t; j <= u; j++) for (let i = a; i <= b; i++) {
    const x = i + 0.5, y = j + 0.5;
    if (e(x0, y0, x1, y1, x, y) * sg >= -0.5 && e(x1, y1, x2, y2, x, y) * sg >= -0.5 && e(x2, y2, x0, y0, x, y) * sg >= -0.5) R(i, j, 1, 1, c);
  }
}
// Una parte en forma de abanico (ala): de la base (bx0, by0)-(bx1, by1) hasta la punta (tx, ty), con plumas de colores.
export function fan(bx0, by0, bx1, by1, tx, ty, cols) {
  const n = cols.length;
  for (let k = 0; k < n; k++) {
    const f = n === 1 ? 0 : k / (n - 1), x0 = bx0 + (bx1 - bx0) * f, y0 = by0 + (by1 - by0) * f;
    line(x0, y0, tx + (x0 - bx0) * 0.25, ty + (y0 - by0) * 0.25, cols[k], 1);
  }
}

// ---- el cuadro: se pinta solo si cambió algo (la llave), en el lienzo propio de cada criatura, con el borde ----
// Y no más de s.fps veces por segundo (de lejos, menos: los detalles no se ven y así sobra tiempo para lo demás).
// El borde: tinta oscura, o amarillo (PICK) si es la criatura elegida; la tinta es parte de la llave del cuadro, así se
// redibuja en el momento en que se la elige o se la suelta.
const INK = rgba('#20161a'), PICK = rgba('#f2c94c');
export const PICK_INK = PICK;
// Lo que pasa por delante del que tiene abrazado (embrace.js): hugs dice a quién, para el próximo cuadro que se pinte; foreground pinta y se acuerda de qué pintó.
// jaw: [x, y, ángulo] de la línea de los dientes, si lo tiene en la boca: solo pasa por delante lo que está de ahí para arriba (el hocico y los dientes de arriba); el cuerpo tapa la mandíbula.
let HUG = null, JAW = null, FORE = null;
export const hugs = (who, jaw = null) => { HUG = who ?? null; JAW = HUG == null ? null : jaw; };
export function foreground(paint) { if (FORE) FORE.push([paint, OX, OY, shear]); paint(); }
// El brazo del otro lado del que abraza: si los dos se abrazan a la vez, el del que quedó adelante tiene que pasar por detrás del otro (embrace.js, tuck). Sus puntos llevan una marca
// en la transparencia (254 en vez de 255) hasta que se termina de pintar: los que siguen marcados al final son los que se ven.
let AWAY = false;
export function background(paint) {
  if (!FORE) return paint();
  const old = buf.slice(0, FH * BW); for (let r = 0; r < FH; r++) buf.fill(0, r * BW, r * BW + FW); paint();
  for (let r = 0; r < FH; r++) for (let i = r * BW, n = i + FW; i < n; i++) if (buf[i]) { buf[i] = (buf[i] & ~0x01000000) >>> 0; AWAY = true; } else buf[i] = old[i];
}
// Junta los puntos marcados (con el contorno que es solo de ellos) y les saca la marca.
function farOf(s, w, h, ow, oh) {
  const far = new Uint8Array(ow * oh); let n = 0;
  for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) { const i = r * BW + x; if (buf[i] && !(buf[i] & 0x01000000)) { buf[i] = (buf[i] | 0x01000000) >>> 0; far[(r + 1) * ow + x + 1] = 1; n++; } else if (buf[i]) far[(r + 1) * ow + x + 1] = 2; }
  if (!n) return null; const cv = s.far ??= document.createElement('canvas'); if (cv.width !== ow || cv.height !== oh) { cv.width = ow; cv.height = oh; }
  const img = new ImageData(ow, oh), out = new Uint32Array(img.data.buffer);
  for (let i = 0; i < out.length; i++) { if (far[i] === 1) out[i] = 0xffffffff; else if (!far[i]) { const a = [far[i - 1], far[i + 1], far[i - ow], far[i + ow]]; if (a.includes(1) && !a.includes(2)) out[i] = 0xffffffff; } }
  cv.getContext('2d').putImageData(img, 0, 0); return cv;
}
function cutFore(s, of, w, h, ow, oh, pix, jaw) {
  const occ = new Uint8Array(ow * oh), hit = new Uint8Array(ow * oh), F = s.fore ??= { cv: document.createElement('canvas') }, scan = to => { for (let r = 0; r < h; r++) for (let x = 0; x < w; x++) if (buf[r * BW + x]) to[(r + 1) * ow + x + 1] = 1; };
  scan(occ); for (let r = 0; r < h; r++) buf.fill(0, r * BW, r * BW + w);
  const L = FORE; FORE = null; Z = s.zoom ?? 1; try { for (const [paint, x, y, k] of L) { OX = x; OY = y; shear = k; paint(); } } finally { Z = 1; shear = 0; OX = OY = 0; }
  scan(hit); if (jaw) { const [ax, ay, a] = jaw, n = Math.sin(a), c = Math.cos(a), z = s.zoom ?? 1, [, x0, y0] = L[0]; for (let r = 0; r < oh; r++) for (let x = 0; x < ow; x++) if (((r - 1) / z - y0 - ay) * c - ((x - 1) / z - x0 - ax) * n > 0) hit[r * ow + x] = 0; }
  if (F.cv.width !== ow || F.cv.height !== oh || !F.img) { F.cv.width = ow; F.cv.height = oh; F.img = new ImageData(ow, oh); F.pix = new Uint32Array(F.img.data.buffer); }
  for (let i = 0; i < pix.length; i++) F.pix[i] = pix[i] && (occ[i] ? hit[i] : hit[i - 1] || hit[i + 1] || hit[i - ow] || hit[i + ow]) ? pix[i] : 0;   // con su contorno
  F.cv.getContext('2d').putImageData(F.img, 0, 0); F.whole = s.out; F.of = of; return F;
}
export function bake(s, key, w, h, paint, rim = null) {
  const hug = HUG, jaw = JAW; HUG = JAW = null; if (hug != null) key += `|en ${hug}`;
  const Zm = hurt(); if (Zm) key += Zm.id;                               // los daños del zombie (zombie-hurt.js)
  const ink = s.pick ? PICK : rim ? rgba(rim) : INK;
  if (s.out && s.ink === ink && (s.key === key || s.t - s.bt < 0.9 / (s.fps ?? 30))) return s.out;   // los turnos los reparte pose.js
  s.key = key; s.bt = s.t; s.ink = ink;
  const zoom = s.zoom ?? 1; w *= zoom; h *= zoom;
  if (w > BW || h > BH) { BW = Math.max(BW, w); BH = Math.max(BH, h); buf = new Uint32Array(BW * BH); }
  FW = w; FH = h; shear = 0; OX = OY = 0; Z = zoom;
  for (let r = 0; r < h; r++) buf.fill(0, r * BW, r * BW + w);
  FORE = hug != null ? [] : null; AWAY = false; let far = null;
  try { paint(); if (AWAY) far = farOf(s, w, h, w + 2, h + 2); if (Zm && !Zm.done && HURTS.blob) blankEyes(w, h, Zm), HURTS.blob(buf, BW, w, h); } finally { Z = 1; }
  shear = 0; OX = OY = 0;
  const ow = w + 2, oh = h + 2;
  if (!s.out || s.out.width !== ow || s.out.height !== oh) {
    s.out = document.createElement('canvas'); s.out.width = ow; s.out.height = oh;
    s.img = new ImageData(ow, oh); s.pix = new Uint32Array(s.img.data.buffer);
  }
  const pix = s.pix;
  pix.fill(0);
  // luz de borde y contorno del color de cada parte (pixel-light.js); la elegida, con el borde amarillo
  lightAndOutline(pix, ow, w, h, buf, BW, s.pick ? PICK : s.soft === 'deep' ? -2 : s.soft ? -1 : 0);   // soft: bajo el agua, sin contorno; 'deep': entero hundido, tampoco le da el sol en el borde
  s.out.getContext('2d').putImageData(s.img, 0, 0);
  s.out.front = FORE?.length ? cutFore(s, hug, w, h, ow, oh, pix, jaw) : null; if (s.out.front) s.out.front.far = far; FORE = null;
  s.out.raw = Zm && HURTS.isRaw ? rawOf(s, ow, oh, pix, w, h) : null;
  return s.out;
}
// Da vuelta lo que ya se pintó, de izquierda a derecha: el que se pone de espaldas para tirar una coz (gestures.js).
export function mirror() { for (let r = 0; r < FH; r++) buf.subarray(r * BW, r * BW + FW).reverse(); }
// Lo que pone zombie-hurt.js al cargar (así este archivo no depende de él): blob, los daños de los que no son de body.js; isRaw, si un punto es hueso o carne.
export const HURTS = { blob: null, isRaw: null };
const EYES = new Set(['#141018', '#0f1116', '#15110f', '#1d1712', '#141216', '#120d0c'].map(rgba));
function blankEyes(w, h, Zm) {                                            // el ojo es de los pocos puntos con su tinta: si hay más de los que tiene un ojo, no es un ojo
  const at = []; for (let r = 0; r < h; r++) for (let i = r * BW; i < r * BW + w; i++) if (EYES.has(buf[i])) at.push(i);
  if (at.length <= 6 * Z * Z) for (const i of at) buf[i] = rgba(Zm.blank ? '#f6f4ea' : '#4a161b');
}
function rawOf(s, ow, oh, pix, w, h) {                                      // el hueso y la carne, sueltos: marks.js los pone encima del tinte verde
  const c = s.raw ??= document.createElement('canvas'), img = new ImageData(ow, oh), out = new Uint32Array(img.data.buffer); c.width = ow; c.height = oh;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (HURTS.isRaw(buf[y * BW + x])) { const i = (y + 1) * ow + x + 1; out[i] = pix[i]; }
  c.getContext('2d').putImageData(img, 0, 0); return c;
}

// ---- cada criatura: dónde estaba, cuánto se movió y sus relojes ----
const ST = new WeakMap();
export const recall = c => ST.get(c);
export function motion(c, x, y, z, t) {
  let s = ST.get(c);
  if (!s) ST.set(c, s = { x, y, z, t, v: 0, vx: 0, vz: 0, ax: 0, dist: 0, step: 0, dt: 0, q: Math.random(), ph: Math.random(), wing: Math.random(), tt: 0, tw: 0, tl: [0, 0, 0, 0, 0, 0], key: '', out: null });
  const dt = clamp(t - s.t, 0, 0.1), real = Math.max(dt, t - s.t);         // real: el que esperó su turno (pose.js) caminó todo ese rato, no una décima
  let dx = x - s.x, dy = y - s.y, dz = z - s.z;
  if (dx * dx + dy * dy + dz * dz > 9) dx = dy = dz = 0;                 // apareció en otro lado: no cuenta como movimiento
  s.x = x; s.y = y; s.z = z; s.t = t; s.dt = dt;
  const d = Math.hypot(dx, dy);
  s.step = d * 32;                                                       // lo que avanzó en este cuadro, en píxeles del dibujo
  if (dt > 0) {
    const k = Math.min(1, dt * 10), vx = s.vx;
    s.v += (d / real - s.v) * k; s.vx += (dx / real - s.vx) * k; s.vz += (dz / real - s.vz) * k;
    s.ax = (s.vx - vx) / dt;
  }
  s.dist += d;
  return s;
}
// ¿Le toca? Un reloj propio que vuelve a sonar al azar entre a y b segundos.
export function due(s, k, t, a, b) {
  const at = s[k];
  if (at === undefined) { s[k] = t + rnd(0, b); return false; }
  if (t < at) return false;
  s[k] = t + rnd(a, b);
  return true;
}
// Atención (s.att, la pone critter-rig.js con lo que la criatura vio u oyó, ver world/critter-mind.js): mientras algo la
// tiene en vilo, el cuerpo hace lo que dice la mente y no lo que toca por el reloj:
// · si está atrás, da vuelta la cabeza para mirarlo (los gestos 'back'); si está adelante, levanta la cabeza y abre bien
//   los ojos (los gestos de mirar alrededor);
// · deja de acicalarse, rascarse, bostezar, picotear, dormitar o escarbar.
const ATT_BACK = new Set(['back']), ATT_UP = new Set(['look', 'up', 'lift', 'peek', 'bob']);
const ATT_OFF = new Set(['peck', 'preen', 'scr', 'groom', 'pick', 'yawn', 'lick', 'doze', 'sniff', 'shake', 'stretch', 'wag', 'slow', 'snap', 'eyeL', 'eyeR', 'play', 'paw', 'down', 'rouse', 'fluff', 'lean']);
// Algo que hace de a ratos (cada a..b segundos) y le dura d segundos: devuelve cuánto lleva (0..1) o -1 si no lo está haciendo.
// Lo que muestra el cuerpo (s.mood, ai/body.js) manda sobre todo:
// · 'hes' (duda): mira atrás y adelante, alternando, sin hacer nada más;
// · 'sniff' (olfatea): la nariz al suelo, una y otra vez, sin mirar alrededor;
// · 'freeze' (alerta): cabeza alta y ojos abiertos hacia el peligro (como la atención, ver arriba);
// · 'air' (le llegó un olor): la cabeza alta hacia el viento, olfateando a golpecitos.
const SNIFF = new Set(['sniff', 'peck', 'pick', 'down', 'dab']);
export function now(s, k, t, a, b, d, ok = true) {
  if (s.mood === 'hes') {
    const back = Math.floor(t * 1.6 + (s.q ?? 0) * 3) % 2 === 0;
    if (ATT_BACK.has(k)) return back ? 0.5 : -1;
    if (ATT_UP.has(k)) return back ? -1 : 0.5;
    if (ATT_OFF.has(k)) return -1;
  }
  if (s.mood === 'air') {                                               // oliendo el viento: cabeza alta, nada de acicalarse
    if (ATT_UP.has(k)) return (t * 1.3) % 1;
    if (ATT_BACK.has(k) || ATT_OFF.has(k)) return -1;
  }
  if (s.mood === 'sniff') {
    if (SNIFF.has(k)) return (t * 0.9) % 1;
    if (ATT_UP.has(k) || ATT_BACK.has(k)) return -1;
  }
  if (s.att) {
    if (ATT_BACK.has(k)) return s.att.behind ? 0.5 : -1;
    if (ATT_UP.has(k)) return s.att.behind ? -1 : 0.5;
    if (ATT_OFF.has(k)) return -1;
  }
  if (due(s, k, t, a, b) && ok) { s[k + 'D'] = d * rnd(0.75, 1.3); s[k + 'U'] = t + s[k + 'D']; }
  const u = s[k + 'U'] ?? 0;
  return t < u ? 1 - (u - t) / s[k + 'D'] : -1;
}
// Parpadeo: cada tanto (a veces dos seguidos).
export function blink(s, t, a = 2, b = 6) { if (s.flinch?.u < 4) return true;
  if (s.sick > 0 && Math.sin(t * 0.7 + s.q * 6) > 0.6 - s.sick) return true;   // con la peste se le cierran los ojos (critter-rig.js)
  if (t >= (s.blinkAt ??= t + rnd(0.3, b))) { s.blinkU = t + 0.12; s.blinkAt = t + (Math.random() < 0.2 ? 0.3 : rnd(a, b)); }
  return t < (s.blinkU ?? 0);
}
// Cola con resorte: la base sigue al objetivo con inercia (al arrancar queda atrás) y cada segmento sigue al anterior con retraso.
export function spring(s, target, push, stiff = 45, damp = 5.5) {
  const dt = s.dt;
  s.tw += (-(s.tt - target) * stiff - s.tw * damp + push) * dt;
  s.tt = clamp(s.tt + s.tw * dt, -2.2, 2.2);
  s.tl[0] = s.tt;
  for (let i = 1; i < s.tl.length; i++) s.tl[i] += (s.tl[i - 1] - s.tl[i]) * Math.min(1, dt * 9);
  return s.tl;
}
// Dónde va un pie en el paso: apoyado se queda atrás mientras el cuerpo avanza; en el aire se adelanta levantándose.
export function foot(ph, off, duty, stride, lift) {
  const u = frac(ph + off);
  if (u < duty) return [stride / 2 - stride * u / duty, 0];
  const k = (u - duty) / (1 - duty);
  return [-stride / 2 + stride * k * k * (3 - 2 * k), Math.sin(PI * k) * lift];
}
// Avanza el paso según lo caminado (largo de un ciclo en píxeles; a toda velocidad, no más de 'max' ciclos por segundo).
export function stepOn(s, cycle, max = 5) { s.ph += Math.min(s.step / cycle, s.dt * max); return s.ph; }
// Un trozo de sprite doblado: cada columna i baja dy(i) píxeles (alas que suben y bajan desde el cuerpo, la punta más).
export function warp(rows, x, y, dy, map = null, flip = false) {
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j], n = r.length;
    for (let i = 0; i < n; i++) {
      let ch = r[i];
      if (ch === '.') continue;
      if (map && map[ch] !== undefined) ch = map[ch];
      const col = C[ch], ii = flip ? n - 1 - i : i;
      if (col) R(x + ii, y + j + dy(ii), 1, 1, col);
    }
  }
}
// Aleteo: la fase avanza a 'hz' ciclos por segundo; devuelve el seno (-1 ala arriba … 1 ala abajo), redondeado a 'n' pasos.
export function flap(s, hz, n = 8) { s.wing += s.dt * hz; return Math.round(Math.sin(s.wing * TAU) * n / 2) / (n / 2); }

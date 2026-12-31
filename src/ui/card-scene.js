// La escena de arriba de la ficha: la criatura (o la cosa) entera sobre el paisaje donde está. Un punto del paisaje son 3 de pantalla, igual
// que en el menú; el cuerpo va a 3, y a 2 o a 1 si es de los enormes o no entra entre el globo y los botones, siempre entero para que no se deforme.
// El lienzo es más ancho que la ficha: el cuerpo va en el medio, y la hoja de estilos (.cscene) lo corre a la derecha si adelante hay un globo.
import { readPixels } from '../render/read-pixels.js?v=858';
import { LOOK, WHERE, boxOf } from './menu-scenes.js?v=858';

const W = 240, H = 70, F = H - 18, FEET = H - 9, K = 3, FLY = 146;   // FLY: a qué altura va el medio del que flota, para que no lo tapen los botones
const LOOKS = { ...LOOK,
  meadow: ['#9fc6cf', '#c5dccb', '#7ea765', '#6f9a4c', '#8bb35f', '#55803d'], cherry: ['#a9c4d4', '#e6d3dc', '#7ea765', '#7fa356', '#9abb6b', '#5f8344'],
  rock: ['#93aebd', '#c3cfd2', '#74808a', '#83868c', '#9da1a6', '#666a72'], waste: ['#8f9a78', '#b9b88c', '#6d6b56', '#8d8672', '#a39c84', '#6e6956'], bay: LOOK.pond,
  ice: ['#a4c4d6', '#cfe0e8', '#3d7d9b', '#dbeaf2', '#f7fbfd', '#aecbdb'] };   // arriba de un témpano: el mar atrás y el hielo abajo
// Qué paisaje le toca a cada bioma (world/biomes.js).
const LAND = { beach: 'shore', savanna: 'savanna', meadow: 'meadow', forest: 'wood', hills: 'meadow', mountain: 'rock', snow: 'snow', cherry: 'cherry', desert: 'desert', waste: 'waste', jungle: 'jungle', frost: 'snow', iceisle: 'snow', icesea: 'snow' };
// Los que viven abajo del agua, en el aire o entre el pasto se ven ahí, estén donde estén; los demás, en la tierra que pisan (o en el agua que cruzan).
const OWN = new Set(['sea', 'lake', 'sky', 'close']), FLOAT = /^(bat|bee|butterfly|fly|sloth|spider)$/;
export function landOf(biome, id = null, farm = false) {
  const own = WHERE[id]; if (OWN.has(own)) return own;
  const k = LAND[biome] ?? 'bay'; return k === 'meadow' && farm ? 'farm' : k;
}
const FLOOR = /^(urchin|clam|coral|octopus|crab|nymph)$/;                // los del fondo van apoyados en la arena
export const floatsIn = (look, id) => (['sea', 'lake', 'sky'].includes(look) && !FLOOR.test(id)) || FLOAT.test(id);

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
const lands = new Map();
function landscape(k) {
  if (lands.has(k)) return lands.get(k);
  const [c, g] = mk(W, H), px = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x | 0, y | 0, w, h); }, M = W / 2;
  let s = 7; for (const ch of k) s = s * 31 + ch.charCodeAt(0) | 0;
  const r = () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32;
  lands.set(k, c);
  if (k === 'sea' || k === 'lake') {
    (k === 'lake' ? ['#5fa595', '#4c9287', '#3f7f79', '#356c6a', '#2d5a5b'] : ['#3f8fae', '#357fa3', '#2c6d94', '#255d84', '#1f4f74']).forEach((q, i) => px(0, i * 13, W, 20, q));
    for (let i = 0; i < 12; i++) { const x = r() * W; for (let y = 0; y < 40; y++) px(x + y / 3, y, 4, 1, 'rgba(190,232,235,.11)'); }
    px(0, FEET - 1, W, 12, '#c0a878'); px(0, FEET - 2, W, 1, '#d8c493'); for (let i = 0; i < 40; i++) px(r() * W, FEET + r() * 8, 2, 1, '#9b8459');
    for (let i = 0; i < 16; i++) { const x = i * 15 + r() * 8, h = 6 + r() * 13; for (let y = 0; y < h; y++) px(x + (y >> 1) % 2, FEET - 2 - y, 1, 1, '#3f8a6c'); }
    for (let i = 0; i < 22; i++) px(r() * W, r() * 52, 1, 1, '#bfe6ea');
    return c;
  }
  const [s1, s2, hill, gr, lit, dark] = LOOKS[k];
  px(0, 0, W, H, s1); px(0, 33, W, H, s2); for (let x = 0; x < W; x += 2) px(x, 32, 1, 1, s2);
  if (!['wood', 'jungle', 'close', 'cherry'].includes(k)) for (let i = 0; i < 7; i++) { const x = i * 36 + r() * 12, y = k === 'sky' ? 8 + r() * 46 : 13 + r() * 14; px(x, y, 14, 2, '#edf5f2'); px(x + 4, y - 2, 7, 2, '#edf5f2'); px(x + 1, y + 2, 12, 1, '#cfe2e4'); }
  if (k === 'sky') return c;
  if (k === 'ice') {
    px(0, F - 9, W, 10, hill); px(0, F - 9, W, 1, '#5d9ab4'); for (let i = 0; i < 26; i++) px(r() * W, F - 7 + r() * 6, 3 + r() * 5, 1, i % 2 ? '#5d9ab4' : '#326c89');
    for (const [x, w, h] of [[M - 104, 26, 12], [M - 34, 12, 5], [M + 46, 22, 10], [M + 92, 16, 7]]) for (let y = 0; y < h; y++) { const n = Math.max(2, w * (1 - (y / h) ** 1.4)) | 0, a = x + (w - n) * 0.4; px(a, F - 6 - y, n, 1, '#eef6fa'); px(a + n * 0.6, F - 6 - y, n * 0.4 + 1, 1, '#b9d5e4'); }
  } else for (let x = 0; x < W; x++) { const h = 5 + Math.sin(x / 11 + 1) * 3 + Math.sin(x / 4.3) * 1.2 + (k === 'rock' ? 8 + Math.abs((x % 34) - 17) * -0.7 : 0); px(x, F - h, 1, h + 1, hill); }
  if (['wood', 'snow', 'jungle', 'cherry'].includes(k)) for (let i = 0; i < 28; i++) {
    const x = i * 9 - 4 + r() * 4 | 0, h = 13 + r() * 13 | 0, q = k === 'snow' ? '#5f8296' : k === 'jungle' ? '#2f6147' : k === 'cherry' ? i % 3 ? '#e3a5bb' : '#d58fa9' : '#47745a';
    if (k === 'jungle' || k === 'cherry') { px(x + 2, F - h, 2, h, k === 'cherry' ? '#6d5148' : '#3b4a37'); px(x - 2, F - h - 3, 10, 5, q); px(x, F - h - 5, 6, 2, q); }
    else { for (let y = 0; y < h; y++) { const w = 1 + (y % 5) / 1.6 + y / 4 | 0; px(x + 3 - w / 2, F - h + y, w, 1, q); } if (k === 'snow') px(x + 2, F - h, 2, 2, '#e4eef4'); }
  }
  if (k === 'savanna') for (const x of [M + 18, M - 66, M - 100, M + 86]) { px(x, F - 15, 2, 17, '#7a5a36'); px(x - 11, F - 18, 24, 3, '#7d8a45'); px(x - 7, F - 21, 17, 3, '#8f9c50'); }
  if (k === 'desert') for (const [x, h] of [[M + 20, 19], [M - 63, 12], [M - 96, 17], [M + 84, 14]]) { const q = '#6e9159', d = '#55764a'; px(x, F + 2 - h, 3, h, q); px(x + 2, F + 2 - h, 1, h, d); px(x - 4, F - h * .55, 2, 5, q); px(x - 4, F - h * .55 + 4, 4, 2, q); px(x + 5, F - h * .75, 2, 6, q); px(x + 3, F - h * .75 + 5, 4, 2, d); }
  if (k === 'farm') { for (let x = 1; x < W; x += 9) px(x, F - 6, 2, 8, '#8d6a42'); px(0, F - 5, W, 1, '#a88050'); px(0, F - 2, W, 1, '#a88050'); }
  if (k === 'close') for (let i = 0; i < 40; i++) { const x = r() * W, h = 12 + r() * 26; for (let y = 0; y < h; y++) px(x + y * y / 90, F - y, y < h * .6 ? 2 : 1, 1, i % 2 ? '#5d8a52' : '#739f5e'); }
  px(0, F, W, H, gr); px(0, F, W, 1, lit);
  for (let i = 0; i < 100; i++) px(r() * W, F + 2 + r() * 16, 2, 1, i % 2 ? lit : dark);
  return c;
}

// El cuerpo recortado, ya listo para dibujar: { c: lienzo o imagen, x, y, w, h }. De una dirección, la imagen se abre una sola vez.
const bodies = new Map(), ids = new WeakMap(); let last = 0;
const cut = src => { const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height, [c, g] = mk(w, h); g.drawImage(src, 0, 0); return { c, ...boxOf(c, readPixels(g, w, h).data) }; };
const keyOf = src => typeof src === 'string' ? src : ids.get(src) ?? (ids.set(src, `c${++last}`), ids.get(src));
function bodyOf(src, then) {
  const k = keyOf(src); if (bodies.has(k)) return bodies.get(k);
  if (bodies.size > 60) bodies.clear();
  if (typeof src !== 'string') { bodies.set(k, cut(src)); return bodies.get(k); }
  bodies.set(k, null); const img = new Image(); img.onload = () => { bodies.set(k, cut(img)); then(); }; img.src = src; return null;
}
const TOPS = { sea: '#3f8fae', lake: '#5fa595' };
// Dónde va el cuerpo y a qué tamaño (3, 2 o 1, el más grande que entre), en puntos del lienzo. Los botones van arriba a la derecha y el globo, con los estados debajo, a la izquierda:
// el cuerpo tiene su lugar a la derecha, debajo de los botones, y si no entra va más chico (30 dic). Con la pantalla acostada (--stack) el globo va arriba y el cuerpo debajo de los estados.
const GAP = 6;
function placeOf(el, c, b, float, tight) {
  const box = el.querySelector('.cscene'), bt = el.querySelector('.cbt'), css = box && getComputedStyle(box), wide = box?.clientWidth || 398, stack = css?.getPropertyValue('--stack').trim() === '1', low = parseFloat(css?.getPropertyValue('--low')) || 150;   // low: la escena más baja que puede haber. Se cuenta con ella, así el cuerpo no salta cuando el globo crece
  const edge = wide - (c.isConnected ? c.offsetLeft : (wide - W * K) / 2), H0 = H * K - 6, left = edge - wide, room = parseFloat(css?.getPropertyValue('--room')) || 112;
  const from = left + (tight && !stack ? Math.round(wide * 0.45) + 13 + 8 + GAP : 8), to = edge - 8, foot = H0 - low + 8 + (bt?.offsetHeight || 36) + GAP, stop = edge - 10 - (bt?.offsetWidth || 120) - GAP, mid = tight && !stack ? edge - wide * 0.28 : edge - wide / 2;
  const at = k => {
    const w = Math.round(b.w * k), h = Math.round(b.h * k), ground = FEET * K - h, y = float ? Math.max(Math.min(stack ? ground - 4 : FLY - h / 2, ground - 4), Math.min(foot, ground - 4)) | 0 : ground;
    let x = Math.round(Math.max(from, Math.min(to - w, mid - w / 2))); if (!stack && y < foot && x + w > stop) x = stop - w; return { k, w, h, x, y };
  };
  const fits = p => p.h <= room && p.x >= from && p.x + p.w <= to;
  const some = [3, 2, 1].map(at).find(fits); if (some) return some;
  return at(Math.min((to - from) / b.w, room / b.h, (FEET * K - foot) / b.h));   // de los enormes: lo justo para que entre entero
}
// Pone la escena en su lugar de la ficha. Mientras no cambie nada se queda el mismo lienzo, así no parpadea cuando cambian los números.
export function showScene(el, { body, look, float, dead, tight }) {
  const spot = el.querySelector('[data-scene]') ?? (el._scene?.c.isConnected ? el._scene.c : null); if (!spot) return;
  const key = [body ? keyOf(body) : '', look, float ? 1 : 0, dead ? 1 : 0, tight ? 1 : 0, el.clientWidth, innerHeight, el.querySelector('.cscene').clientWidth, el.querySelectorAll('.cbt button').length].join('|');
  el.querySelector('.cscene').style.backgroundColor = TOPS[look] ?? LOOKS[look]?.[0] ?? '';   // con un globo muy largo la escena pasa del dibujo: arriba sigue el cielo
  if (el._scene?.key !== key) {
    const [c, g] = mk(W * K, H * K); el._scene = { key, c };
    const paint = () => {
      if (el._scene?.c !== c) return;
      g.drawImage(landscape(look), 0, 0, W * K, H * K);
      const b = body && bodyOf(body, paint); if (!b || !b.w) return;
      const { w, h, x, y } = el._scene.at = placeOf(el, c, b, float, tight);   // at: lo mira herramientas/interfaces.mjs
      if (!float) { g.fillStyle = 'rgba(20,14,8,.28)'; g.fillRect(x + K, FEET * K - K, w - 2 * K, 2 * K); }
      if (!dead) { g.drawImage(b.c, b.x, b.y, b.w, b.h, x, y, w, h); return; }
      const [d, q] = mk(b.w, b.h); q.drawImage(b.c, -b.x, -b.y);        // muerto: casi sin color y más oscuro, solo el cuerpo
      for (const [op, col] of [['saturation', 'rgba(128,128,128,.85)'], ['multiply', '#ccc'], ['destination-in', null]]) { q.globalCompositeOperation = op; if (col) { q.fillStyle = col; q.fillRect(0, 0, b.w, b.h); } else q.drawImage(b.c, -b.x, -b.y); }
      g.drawImage(d, x, y, w, h);
    };
    spot.replaceWith(c); paint(); return;                                  // primero en su lugar: para acomodar el cuerpo mira dónde quedaron los botones
  }
  if (spot !== el._scene.c) spot.replaceWith(el._scene.c);
}

// Los cuadritos de Vida en el menú de abajo: cada criatura sobre el paisaje donde vive, con borde oscuro y apoyada en el suelo (o al medio, si vuela o nada).
// En la ficha, el mismo paisaje más ancho lo hace ui/card-scene.js; en el mapa se ve como siempre. Todo a un punto por píxel, igual que los demás dibujos.
// Una criatura nueva va en PLACE; si no está, sale en el bosque.
import { readPixels } from '../render/read-pixels.js?v=952';
const S = 42;
const PLACE = {
  farm: 'human dwarf cow sheep goat pig chicken dog cat', wood: 'elf orc rabbit mouse deer boar cerdoli squirrel fairy hedgehog mole bear wolf fox ratel unicorn bigfoot owl snake',
  snow: 'moose polar seal leopard penguin', savanna: 'meerkat elephant lion aardvark cobra vulture mound termite', jungle: 'monkey sloth anteater gorilla jaguar boa parrot toucan chameleon caiman torito isoca',
  desert: 'viper lizard tortoise scorpion', night: 'bat alien dragon', sea: 'turtle fish piranha shark orca whale octopus urchin clam coral krill', lake: 'axolotl piranha nymph wriggler', shore: 'crab seaotter',
  pond: 'frog otter duck heron', sky: 'eagle swallow dragonfly mosquito', close: 'bee ant beetle butterfly caterpillar fly maggot hopper cricket spider worm anthill hive flowers',
};
export const WHERE = {}; for (const k in PLACE) for (const id of PLACE[k].split(' ')) WHERE[id] = k;
// cielo arriba, cielo abajo, lomas, suelo, suelo claro, suelo oscuro, línea del suelo
export const LOOK = {
  farm: ['#9fc6cf', '#c5dccb', '#7ea765', '#6f9a4c', '#8bb35f', '#55803d', 27], wood: ['#5f8a78', '#86aa84', '#3f6b4b', '#587f42', '#719a50', '#426535', 28],
  snow: ['#8fb2cf', '#bdd3e2', '#8aa6c0', '#d3e0ea', '#eef5f9', '#a9c0d3', 27], savanna: ['#e0b070', '#edcf92', '#b58c4c', '#c79f55', '#dcb86c', '#a37c3f', 27],
  jungle: ['#3f7560', '#5f9670', '#28543f', '#3f7040', '#58904c', '#2c5431', 29], desert: ['#a9cbd0', '#e2dcb6', '#cf9f63', '#d9b273', '#ebcb8f', '#b98d52', 26],
  night: ['#2c2f5a', '#4a4478', '#2b2a4c', '#474663', '#5d5c7c', '#32314b', 30], shore: ['#8fc1cf', '#bfe0dc', '#4f93ad', '#dcc48c', '#eedcaa', '#b99f68', 28],
  pond: ['#8db9a5', '#b2d2ae', '#5c8f5c', '#437f94', '#64a0ad', '#33677d', 27], sky: ['#6fa8cb', '#b3d6e2', '#a3cbdc', '#a3cbdc', '#e8f3f5', '#a3cbdc', 42],
  close: ['#83ab7c', '#b0c98c', '#65925a', '#8a6540', '#a27a4e', '#6d4d2f', 31],
};
const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
const rnd = id => { let s = 7; for (const ch of id) s = s * 31 + ch.charCodeAt(0) | 0; return () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 2 ** 32; };
const shape = (img, x, y, color) => { const [c, g] = mk(); g.drawImage(img, x, y); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, S, S); return c; };
const ring = (g, sil, r = 1) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if ((x || y) && Math.abs(x) + Math.abs(y) <= r) g.drawImage(sil, x, y); };
function backdrop(g, id) {
  const k = WHERE[id] ?? 'wood', r = rnd(id), px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  if (k === 'sea' || k === 'lake') {
    (k === 'lake' ? ['#5fa595', '#4c9287', '#3f7f79', '#356c6a', '#2d5a5b'] : ['#3f8fae', '#357fa3', '#2c6d94', '#255d84', '#1f4f74']).forEach((c, i) => px(0, i * 8, S, 10, c));
    for (let i = 0; i < 3; i++) { const x = r() * 34; for (let y = 0; y < 22; y++) px(x + y / 3, y, 3, 1, 'rgba(190,232,235,.13)'); }
    px(0, 38, S, 4, '#c0a878'); px(0, 37, S, 1, '#d8c493'); for (let i = 0; i < 6; i++) px(r() * S, 39 + r() * 3, 2, 1, '#9b8459');
    for (let i = 0; i < 3; i++) { const x = r() < .5 ? r() * 8 : 34 + r() * 7, h = 5 + r() * 8; for (let y = 0; y < h; y++) px(x + (y >> 1) % 2, 37 - y, 1, 1, '#3f8a6c'); }
    for (let i = 0; i < 4; i++) px(r() * S, r() * 30, 1, 1, '#bfe6ea');
    return;
  }
  const [s1, s2, hill, gr, lit, dark, H] = LOOK[k];
  px(0, 0, S, S, s1); px(0, 12, S, S, s2); for (let x = 0; x < S; x += 2) px(x, 11, 1, 1, s2);
  if (k === 'sky' || k === 'farm' || k === 'desert' || k === 'shore') for (let i = 0; i < 2; i++) { const x = i * 22 + r() * 8 - 3, y = 4 + r() * (k === 'sky' ? 28 : 6); px(x, y, 11, 2, '#edf5f2'); px(x + 3, y - 2, 6, 2, '#edf5f2'); px(x + 1, y + 2, 9, 1, '#cfe2e4'); }
  if (k === 'sky') return;
  if (k === 'night') { px(31, 4, 5, 5, '#efe6bd'); px(30, 5, 7, 3, '#efe6bd'); for (let i = 0; i < 9; i++) px(r() * S, r() * 20, 1, 1, '#d6d8f2'); }
  const a = r() * 6; for (let x = 0; x < S; x++) { const h = 4 + Math.sin(x / 7 + a) * 2.4 + Math.sin(x / 3.1 + a) ; px(x, H - h, 1, h + 1, hill); }
  if (k === 'wood' || k === 'snow' || k === 'jungle') for (let i = 0; i < 6; i++) {
    const x = i * 8 - 1 + r() * 3 | 0, h = 11 + r() * 8 | 0, c = k === 'snow' ? '#5f8296' : k === 'jungle' ? '#2f6147' : '#47745a';
    if (k === 'jungle') { px(x + 2, H - h, 2, h, '#3b4a37'); px(x - 2, H - h - 3, 10, 5, c); px(x, H - h - 5, 6, 2, c); } else { for (let y = 0; y < h; y++) { const w = 1 + (y % 5) / 1.6 + y / 4 | 0; px(x + 3 - w / 2, H - h + y, w, 1, c); } if (k === 'snow') px(x + 2, H - h, 2, 2, '#e4eef4'); }
  }
  if (k === 'savanna') { px(33, H - 13, 1, 13, '#7a5a36'); px(27, H - 15, 13, 2, '#7d8a45'); px(29, H - 17, 9, 2, '#8f9c50'); }
  if (k === 'desert') { px(4, H - 11, 2, 11, '#6e9159'); px(1, H - 8, 1, 3, '#6e9159'); px(1, H - 5, 3, 1, '#6e9159'); px(8, H - 9, 1, 3, '#6e9159'); px(6, H - 6, 3, 1, '#6e9159'); }
  if (k === 'farm') { for (let x = 1; x < S; x += 8) px(x, H - 6, 2, 7, '#8d6a42'); px(0, H - 5, S, 1, '#a88050'); px(0, H - 2, S, 1, '#a88050'); }
  if (k === 'close') for (let i = 0; i < 7; i++) { const x = r() * S, h = 9 + r() * 14; for (let y = 0; y < h; y++) px(x + (y * y) / 90, H - y, y < h * .6 ? 2 : 1, 1, i % 2 ? '#5d8a52' : '#739f5e'); }
  px(0, H, S, S - H, gr); px(0, H, S, 1, lit);
  for (let i = 0; i < 16; i++) px(r() * S, H + 2 + r() * (S - H - 2), 2, 1, i % 2 ? lit : dark);
  px(0, 40, S, 2, dark);
}
const floats = id => ['sea', 'lake', 'sky'].includes(WHERE[id]) || /^(bat|butterfly|bee|fly|hive|sloth|spider)$/.test(id);
const inside = img => {
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return boxOf(c, readPixels(g, w, h).data);
};
export function boxOf({ width: w, height: h }, d) {                 // el dibujo sin el aire de alrededor
  let a = w, b = h, r = 0, s = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { a = Math.min(a, x); r = Math.max(r, x + 1); b = Math.min(b, y); s = Math.max(s, y + 1); }
  return { x: a, y: b, w: Math.max(0, r - a), h: Math.max(0, s - b) };
}
function paint(img, id) {
  const [c, g] = mk(), b = inside(img), x = Math.round((S - b.w) / 2) - b.x, y = (floats(id) ? Math.round((S - b.h) / 2) : 38 - b.h) - b.y;
  backdrop(g, id);
  if (!floats(id)) { g.fillStyle = 'rgba(20,14,8,.28)'; g.fillRect(x + b.x + 2, y + b.y + b.h - 1, b.w - 4, 2); g.fillRect(x + b.x + 4, y + b.y + b.h + 1, b.w - 8, 1); }
  ring(g, shape(img, x, y, '#24170f')); g.drawImage(img, x, y);
  return c.toDataURL();
}
const done = new Map();
// El cuadrito ya hecho, o null si todavía no está.
export const sceneOf = id => done.get(id) ?? null;
// Los hace todos de una vez (list = [[id, dibujo]]); el menú los pide la primera vez que se abre Vida.
export const makeScenes = list => Promise.all(list.map(async ([id, url]) => {
  if (done.has(id) || !url) return;
  try { const img = new Image(); img.src = url; await img.decode(); done.set(id, paint(img, id)); } catch { /* queda el dibujo solo */ }
}));

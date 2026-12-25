// Las medallas de los logros: un aro de bronce, plata u oro con una escena adentro, hecha con los dibujos del juego (el mismo animal, la misma
// casa). Si una especie o un edificio se redibuja, su medalla cambia sola. Sin ganar, la misma medalla en gris; las secretas, con un candado.
import { readPixels } from '../render/read-pixels.js';
import { beastFrame } from '../render/beasts.js?v=342';
import { humanFrame } from '../render/rig-human.js?v=342';
import { portrait } from '../render/portrait.js?v=342';
import { berryBushFrame, half, saplingFrame, treeFrame } from '../render/plants.js?v=342';
import { boatArt } from '../render/yard.js?v=342';
import { SPECIES } from '../data/species.js';
import { hash } from '../core/rng.js';
import { iconCanvas } from './icons.js?v=342';
import { landCanvas } from './icons-land.js?v=342';
import { townCanvas } from './icons-town.js?v=342';

export const SIZE = 48;
const hx = s => s.split(' ').map(c => '#' + c), { hypot, max, min, round } = Math;
const RIM = [null, hx('4a2a2c 74443a 9c6446 c08656 dcae78 f6dcb0'), hx('3a4258 5c667e 8690a6 b0bac8 d6dee4 f8fcfa'), hx('6a4028 9a6628 c8902c e8b63e f8d766 fff4b8')];
// Cielo (de arriba a abajo) y suelo (del borde con luz a la sombra) de cada grupo.
const SCENE = {
  wild: [hx('7fb8d8 9accdf b9dfe2'), hx('98cc64 6fb04a 4f963f 3c7a3a')], people: [hx('7a5a8a c07a7c eaa878'), hx('b8a45c 8f8a48 6c7440 4e5c38')],
  realm: [hx('5a86b8 80a8cc b0cadc'), hx('8cbc5c 64a048 4a8640 386c3a')], god: [hx('2c2a50 4c3c6a 8a5670'), hx('7a6a68 5c505a 463e4c 34303e')], secret: [hx('16323e 1e4a54 2c6a6c'), hx('5a9a80 3e7a6c 2e6058 224a4a')],
};
const make = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function trim(src) {                                                    // el dibujo sin lo vacío de alrededor
  const W = src.width, H = src.height, d = readPixels(src.getContext('2d')).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
  if (x1 < 0) return src;
  const [c, g] = make(x1 - x0 + 1, y1 - y0 + 1); g.drawImage(src, -x0, -y0); return c;
}
const COL = { bear: '#6b4a2e', rabbit: '#b59a7a', wolf: '#8d9299', fox: '#d9772b', deer: '#a8703f', cow: '#c98b5a', sheep: '#eeeae0', cerdoli: '#7a5d4c' };
const beast = (id, sex = 'M', young = false) => beastFrame(id, { sex, color: COL[id], young, q: 0.37, shrink: (young ? 0.65 : 1) * (SPECIES[id].scale ?? 1) });
const who = (color, sex = 'M', o = {}) => humanFrame({ color, hair: o.hair ?? '#5a3a22', skin: '#d9a47a' }, sex, o);
const RED = '#c0504d', BLUE = '#4a78a8', GREEN = '#5a8a4a', OCHRE = '#c8963c';
// Qué se ve en cada una: [dibujo, x del centro, y del pie, espejo, entero aunque el aro lo corte]. El centro de la medalla es 24, y el suelo empieza en 32.
const ART = {
  cria: () => [[beast('deer', 'F'), 20, 38], [beast('deer', 'F', true), 34, 40]], crias: () => [[beast('rabbit'), 14, 34], [beast('rabbit', 'F'), 34, 35, 1], [beast('rabbit', 'F', true), 19, 41], [beast('rabbit', 'M', true), 30, 42, 1]],
  caceria: () => [[beast('wolf'), 24, 38]], viejo: () => [[portrait('tortoise'), 24, 38]], osera: () => [[beast('bear'), 24, 40, 0, 1]], nuez: () => [[portrait('monkey'), 24, 39]],
  cerdoli: () => [[beast('cerdoli'), 27, 34], [beast('cerdoli', 'F', true), 21, 41]], ballenita: () => [[portrait('whale'), 23, 37, 0, 1]], duelo: () => [[portrait('jaguar'), 21, 31], [portrait('caiman'), 26, 41, 1, 1]],
  anio: () => [[half(treeFrame('oak', 'green0', 1)), 24, 39]], cinco: () => [[half(treeFrame('oak', 'orange', 0)), 15, 36], [half(treeFrame('oak', 'green0', 2)), 33, 36], [half(treeFrame('pine', 'pine', 0)), 24, 41]],
  todas: () => [[portrait('owl'), 13, 31], [portrait('duck'), 35, 33, 1], [beast('fox'), 22, 41]],
  persona: () => [[who(RED), 24, 40]], fogata: () => [[townCanvas('camp'), 24, 40]], techo: () => [[townCanvas('hut'), 24, 40]],
  hijo: () => [[who(GREEN, 'F'), 18, 39], [who(OCHRE, 'M', { young: true }), 31, 41]], nieto: () => [[who(BLUE, 'M', { old: true, hair: '#b0a8a0' }), 13, 38], [who(RED, 'F'), 24, 38], [who(OCHRE, 'M', { young: true }), 35, 40]],
  rebano: () => [[beast('cow', 'F'), 27, 35], [beast('sheep', 'F'), 18, 41]], oficio: () => [[townCanvas('smithy'), 24, 40]],
  suenos: () => [[who(BLUE, 'F'), 24, 41], [iconCanvas('star'), 13, 22], [iconCanvas('star'), 35, 20]], invierno: () => [[townCanvas('hut2'), 24, 41], [iconCanvas('snow'), 12, 21], [iconCanvas('snow'), 37, 19]],
  veinte: () => [[townCanvas('hut2'), 16, 36], [townCanvas('hut'), 33, 40]], sesenta: () => [[townCanvas('mill'), 24, 28], [townCanvas('hut3'), 12, 36], [townCanvas('hut3'), 37, 36], [townCanvas('hut'), 24, 43]],
  castillo: () => [[townCanvas('hall', '#d23a4a'), 24, 42]], muralla: () => [[townCanvas('wall'), 24, 39]], talleres: () => [[townCanvas('mill'), 24, 41]],
  obsidiana: () => [[iconCanvas('obsidian') ?? shard(), 24, 39]], puerto: () => [[Object.values(boatArt('boat')).find(o => o?.getContext), 24, 39]], corona: () => [[who(RED, 'M', { crown: 1 }), 24, 41]],
  heredero: () => [[who(RED, 'M', { crown: 1, old: true, hair: '#b0a8a0' }), 16, 39], [who(BLUE, 'F', { crown: 1 }), 32, 41]], pueblos: () => [[townCanvas('hall', '#d23a4a'), 24, 32], [townCanvas('hut2'), 9, 42], [townCanvas('hut'), 39, 42]],
  volcan: () => [[landCanvas('erupt'), 24, 44, 0, 1]], tierra: () => [[landCanvas('raise'), 24, 44, 0, 1]], arca: () => [[beast('sheep', 'F'), 15, 34], [portrait('jaguar'), 32, 35, 1], [portrait('frog'), 15, 41], [portrait('tortoise'), 30, 42]],
  cero: () => [[saplingFrame('oak', 'green0', 1), 24, 39]],
  varado: () => [[portrait('shark'), 24, 38, 0, 1]], actor: () => [[portrait('duck'), 14, 39], [beast('fox'), 31, 37, 1]], panal: () => [[portrait('bee'), 24, 32]], nadar: () => [[portrait('shark'), 24, 41, 0, 1], [iconCanvas('skull'), 24, 22]],
  cueva: () => [[beast('bear'), 9, 37, 0, 1], [beast('bear', 'F'), 41, 41, 1, 1]], rayo: () => [[half(treeFrame('oak', 'green1', 1)), 24, 40], [bolt(), 26, 26]],
};
function shapes(w, h, list) { const [c, g] = make(w, h); for (const [col, pts] of list) { g.fillStyle = col; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let t = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [p, q] = pts[j]; if (b > y + 0.5 !== q > y + 0.5 && x + 0.5 < (p - a) * (y + 0.5 - b) / (q - b) + a) t = !t; } if (t) g.fillRect(x, y, 1, 1); } } return c; }
const bolt = () => shapes(12, 22, [['#f8d766', [[7, 0], [1, 12], [5, 12], [3, 22], [12, 8], [7, 8], [11, 0]]], ['#fff4c8', [[7, 0], [3, 10], [6, 10], [9, 0]]]]);
const shard = () => shapes(26, 24, [['#211b31', [[0, 24], [3, 12], [8, 8], [12, 24]]], ['#493d6c', [[3, 12], [8, 8], [7, 24], [3, 24]]], ['#15111f', [[8, 24], [10, 5], [15, 0], [20, 7], [21, 24]]], ['#31284b', [[10, 5], [15, 0], [15, 24], [9, 24]]], ['#6f629c', [[12, 4], [15, 0], [14, 14], [12, 20]]], ['#a196cc', [[14, 2], [15, 0], [15, 9]]], ['#211b31', [[18, 24], [20, 13], [24, 10], [26, 24]]], ['#6f629c', [[20, 13], [24, 10], [22, 24], [20, 24]]]]);

function draw(a) {
  const [c, g] = make(SIZE), [sky, land] = SCENE[a.group], rim = RIM[a.tier], M = SIZE / 2;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {        // adentro del aro: cielo en tres franjas y una lomita
    if (hypot(x + 0.5 - M, y + 0.5 - M) > 20) continue;
    const top = 30 + ((x - M) / 14) ** 2 * 1.4 + (hash(x >> 1, 3, 7) - 0.5) * 1.2, k = y - top;
    g.fillStyle = k < 0 ? sky[y < 15 + (hash(x >> 2, 1, 2) - 0.5) * 3 ? 0 : y < 23 + (hash(x >> 2, 2, 2) - 0.5) * 3 ? 1 : 2] : land[k < 1.2 ? 0 : k < 6 + hash(x >> 1, 5, 1) * 2 ? 1 : k < 11 ? 2 : 3];
    g.fillRect(x, y, 1, 1);
  }
  g.globalCompositeOperation = 'source-atop'; g.imageSmoothingEnabled = false;   // el dibujo no se sale de la escena
  for (const [img, x, y, flip, whole] of ART[a.id]()) {
    let t = trim(img); if (!whole && (t.width > 38 || t.height > 34)) t = half(t);
    const X = round(x - t.width / 2), Y = y - t.height;
    if (flip) { g.save(); g.translate(X + t.width, Y); g.scale(-1, 1); g.drawImage(t, 0, 0); g.restore(); } else g.drawImage(t, X, Y);
  }
  g.globalCompositeOperation = 'source-over';
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {        // el aro: redondeado, con la luz de arriba a la izquierda
    const u = x + 0.5 - M, v = y + 0.5 - M, d = hypot(u, v); if (d > 23.6 || d < 18.8) continue;
    const across = (d - 21.2) / 2.4, l = -(u + v) / d / 1.42;             // across: -1 adentro, 1 afuera
    const t = d > 22.8 ? (l > 0.2 ? 2 : l > -0.4 ? 1 : 0) : 2.5 + l * across * 2.1 + (1 - across * across) * 0.9 + l * 0.7;
    g.fillStyle = rim[max(0, min(5, round(t)))]; g.fillRect(x, y, 1, 1);
  }
  return c;
}
// Sin ganar: la misma, en los verdes grises del panel y con poco contraste. secret: además tapada, con un candado.
function dull(c, secret) {
  const [o, g] = make(SIZE); g.drawImage(c, 0, 0);
  const im = readPixels(g), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const x = (i / 4) % SIZE + 0.5 - SIZE / 2, y = Math.floor(i / 4 / SIZE) + 0.5 - SIZE / 2, l = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, k = secret && hypot(x, y) < 18.8 ? 0.12 : 0.1 + round(l * 7) / 7 * 0.52;
    d[i] = 20 + k * 170; d[i + 1] = 29 + k * 178; d[i + 2] = 24 + k * 160;
  }
  g.putImageData(im, 0, 0);
  if (secret) { const l = iconCanvas('lock'); g.globalAlpha = 0.75; g.drawImage(l, round((SIZE - l.width) / 2), round((SIZE - l.height) / 2)); }
  return o;
}
const urls = new Map();
export function medal(a, won = true) {
  const key = a.id + won;
  if (!urls.has(key)) { const c = draw(a); urls.set(key, (won ? c : dull(c, a.group === 'secret')).toDataURL()); }
  return urls.get(key);
}

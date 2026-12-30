// Las secuelas de la radiación, pintadas sobre el cuadro del animal (world/mutants.js). Se aclara o se oscurece el color que ya tiene,
// así el borde, los ojos y las sombras del dibujo siguen estando.
import { vnoise } from './noise.js';

const SIDE = 96, HAIR = new Set(['coloso', 'bigfoot', 'gorilla', 'lion', 'dog', 'cat', 'meerkat', 'ratel', 'aardvark', 'otter', 'seal', 'seaotter', 'polar', 'elephant', 'cow', 'sheep', 'wolf', 'bear', 'deer', 'moose', 'goat', 'boar', 'pig', 'cerdoli', 'fox', 'rabbit', 'mouse', 'jaguar', 'monkey', 'sloth', 'anteater', 'bat']), sheets = new Map();
// Un cuadro de manchones de un solo color. cut: cuánto del cuerpo cubre (más bajo, más).
function sheet(col, cut, s) {
  const key = `${col}|${cut}|${s}`; let c = sheets.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = SIDE;
  const x = c.getContext('2d'); x.fillStyle = col;
  for (let py = 0; py < SIDE; py++) for (let px = 0; px < SIDE; px++) if (vnoise(px / 7, py / 6, 71 + s) * 0.75 + vnoise(px / 2.4, py / 2.4, 72 + s) * 0.25 > cut) x.fillRect(px, py, 1, 1);
  sheets.set(key, c);
  return c;
}
// Qué se le ve: con qué nació, lo que le quedó y, si está muy enfermo ahora, el pelo que se le cae. null: nada.
export function markOf(kind, mut, scar, ill, bit = 0) {   // bit: la mordida abierta de un zombie (world/bite-wound.js)
  const pest = ill?.k === 'peste' && ill.sev > 0.18 ? Math.min(1, Math.ceil((ill.sev - 0.1) * 8) / 4) : 0;   // de a poco: cuanto más grave, más se le ve
  const rot = ill?.k === 'zombie' && ill.sev > 0.12 ? Math.min(1, Math.ceil(ill.sev * 8) / 8) : 0;   // la infección zombie
  const bald = ill?.k === 'radiacion' && ill.sev > 0.45 && HAIR.has(kind), m = mut && mut.k !== 'small' ? mut.k : null;
  return m || bald || pest || rot || bit || scar > 0 ? { m, bald, pest, rot, bit, tuft: scar > 0 && !bald } : null;
}
const skins = new WeakMap();
// owner: de quién es el lienzo (cada animal el suyo). seed: 0 a 1, dónde le tocan las manchas.
export function marked(img, k, owner, seed = 0) {
  let c = skins.get(owner);
  if (!c) skins.set(owner, c = document.createElement('canvas'));
  if (c.width !== img.width || c.height !== img.height) { c.width = img.width; c.height = img.height; }
  const x = c.getContext('2d'), v = Math.floor(seed * 97) % 5, all = (mode, fill) => {
    x.globalCompositeOperation = mode;
    if (typeof fill === 'string') { x.fillStyle = fill; x.fillRect(0, 0, c.width, c.height); return; }
    for (let a = 0; a < c.width; a += SIDE) for (let b = 0; b < c.height; b += SIDE) x.drawImage(fill, a, b);
  };
  const pale = f => { all('saturation', f('#8a8a8a')); all('color-dodge', f('#a4a29c')); };
  x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, 0);
  if (k.m === 'white') pale(q => q); else if (k.m === 'dark') all('multiply', '#6a6272'); else if (k.m === 'spots') pale(q => sheet(q, 0.52, v));
  if (k.bald) { all('color', sheet('#d09a8c', 0.5, v + 5)); all('color-dodge', sheet('#4a3e3c', 0.5, v + 5)); } else if (k.tuft) pale(q => sheet(q, 0.62, v + 10));
  if (k.pest) { x.globalAlpha = k.pest; x.globalAlpha = 0.55 * k.pest; all('saturation', '#8a8a8a'); all('color-dodge', '#4c4c3c'); x.globalAlpha = k.pest; all('multiply', '#dce2c0'); all('multiply', sheet('#a070a8', 0.62 - 0.08 * k.pest, v + 20)); x.globalAlpha = 1; }   // pálido, con las manchas moradas de la peste
  if (k.rot) {                                                            // zombie: la piel verde grisácea, manchas podridas y sangre vieja
    x.globalAlpha = 0.8 * k.rot; all('saturation', '#7c7c7c'); x.globalAlpha = 0.6 * k.rot; all('color', '#86a052'); x.globalAlpha = k.rot; all('screen', '#2c3a1a');
    all('multiply', sheet('#93a062', 0.62, v + 30)); if (k.rot > 0.4) all('multiply', sheet('#b04a48', 0.72, v + 40)); x.globalAlpha = 1;
    if (img.raw) { x.globalCompositeOperation = 'source-over'; x.drawImage(img.raw, 0, 0); }   // el hueso, la carne y el ojo blanco no son verdes (zombie-hurt.js)
  }
  if (k.bit) { x.globalAlpha = 0.6 + 0.4 * k.bit; all('multiply', sheet('#c03a36', 0.76 - 0.06 * k.bit, v + 50)); all('source-over', sheet('#8c1f22', 0.82 - 0.06 * k.bit, v + 50)); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);   // lo pintado afuera del cuerpo se va
  x.globalCompositeOperation = 'source-over';
  return c;
}

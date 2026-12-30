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
export function markOf(kind, mut, scar, ill, bit = 0, tox = null) {   // bit: la mordida abierta de un zombie (world/bite-wound.js)
  const pest = ill?.k === 'peste' && ill.sev > 0.18 ? Math.min(1, Math.ceil((ill.sev - 0.1) * 8) / 4) : 0;   // de a poco: cuanto más grave, más se le ve
  const rot = ill?.k === 'zombie' && ill.sev > 0.12 ? Math.min(1, Math.ceil(ill.sev * 8) / 8) : 0;   // la infección zombie
  const bald = ill?.k === 'radiacion' && ill.sev > 0.45 && HAIR.has(kind), m = mut && mut.k !== 'small' ? mut.k : null;
  const red = tox && (tox.tox || tox.lump || tox.eyes) ? tox : null;       // el cuerpo que rechaza el Mutágeno, y lo que le quedó (world/tox.js)
  return m || bald || pest || rot || bit || red || scar > 0 ? { m, bald, pest, rot, bit, red, tuft: scar > 0 && !bald } : null;
}
// Los bultos: redondos, con su luz arriba a la izquierda y su sombra abajo, para que se note que salen del cuerpo. n: cuántos (0 a 1).
function bumps(n, s, small) {
  const key = `bulto|${n}|${s}|${small}`; let c = sheets.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = SIDE; const x = c.getContext('2d'), rnd = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3 + s * 13.1) * 43758.5453; return v - Math.floor(v); }, G = small ? 6 : 8;
  for (let j = 0; j < SIDE / G; j++) for (let i = 0; i < SIDE / G; i++) {
    if (rnd(i, j) > 0.2 + 0.35 * n) continue;
    const r = (small ? 1.1 : 1.6) + rnd(i + 40, j) * (small ? 0.5 : 1.1), X = (i + 0.2 + rnd(i, j + 40) * 0.6) * G, Y = (j + 0.2 + rnd(i + 9, j + 70) * 0.6) * G;
    for (let b = Math.floor(Y - r - 1); b <= Y + r + 1; b++) for (let a = Math.floor(X - r - 1); a <= X + r + 1; a++) {
      const dx = (a + 0.5 - X) / r, dy = (b + 0.5 - Y) / r, d = Math.hypot(dx, dy); if (d > 1.25) continue;
      x.fillStyle = d > 1 ? (dx + dy > 0 ? 'rgba(50,8,44,0.55)' : 'rgba(50,8,44,0.15)') : dx + dy < -0.45 ? 'rgba(255,214,244,0.8)' : dx + dy > 0.55 ? 'rgba(140,40,120,0.7)' : 'rgba(216,100,190,0.6)'; x.fillRect(a, b, 1, 1);
    }
  }
  sheets.set(key, c); return c;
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
  if (k.red) {                                                            // el Mutágeno: la piel afiebrada de rosa, con venas oscuras, y los bultos
    const T = k.red.tox; if (T) { x.globalAlpha = 0.5 * T; all('color', '#e85ac8'); x.globalAlpha = 0.45 + 0.55 * T; all('multiply', sheet('#c878c0', 0.66 - 0.1 * T, v + 60)); x.globalAlpha = 1; }
    if (k.red.lump) { x.globalAlpha = Math.min(1, 0.35 + k.red.lump); all('source-over', bumps(Math.round(k.red.lump * 3) / 3, v, c.width < 28)); x.globalAlpha = 1; }
    if (k.red.eyes && img.raw) { x.globalCompositeOperation = 'source-over'; x.drawImage(img.raw, 0, 0); }
  }
  if (k.bit) { x.globalAlpha = 0.6 + 0.4 * k.bit; all('multiply', sheet('#c03a36', 0.76 - 0.06 * k.bit, v + 50)); all('source-over', sheet('#8c1f22', 0.82 - 0.06 * k.bit, v + 50)); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);   // lo pintado afuera del cuerpo se va
  x.globalCompositeOperation = 'source-over';
  return c;
}

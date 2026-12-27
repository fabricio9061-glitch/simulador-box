// El retrato de las criaturas chicas para el menú, la ficha y los contadores: es su mismo cuerpo del mapa, quieto.
// Así un ícono nunca queda distinto del animal que se ve en la isla. (Los animales grandes: beastFrame de beasts.js.)
import { critterRig } from './critter-rig.js?v=414';
import { drawWhale } from './whale.js?v=414';
import { half } from './plants.js?v=414';
import { butterflyFrame, hopperFrame, cricketFrame, flyFrame, beeFrame, grubFrame, dragonFrame, nymphFrame } from './bug-frames.js?v=414';
import { FISH_ID } from '../data/foodweb.js';
import { BUTTERFLIES } from '../world/insects.js';

// cómo posa cada una (los datos que su dibujo lee de la criatura)
const POSE = {
  seal: { s: 'rest' }, penguin: { s: 'stand' }, polar: { s: 'idle' },
  jaguar: { s: 'idle' }, anteater: { s: 'idle' }, monkey: { s: 'idle' }, caiman: { s: 'idle' }, tortoise: { s: 'idle' },
  duck: { s: 'idle', land: 1 }, owl: { s: 'perch' }, eagle: { s: 'nest' }, vulture: { s: 'nest' }, heron: { s: 'stand' }, swallow: { s: 'fly', z: 1 }, bat: { s: 'fly', z: 1 },
  parrot: { s: 'perch' }, toucan: { s: 'perch' }, sloth: { s: 'hang', z: 1 },
  fish: { p: 0.5 }, ...Object.fromEntries(FISH_ID.map((id, sp) => [id, { k: 'fish', p: 0.5, sp }])), frog: { s: 'idle' }, turtle: { s: 'walk' }, scorpion: { s: 'wait' }, crab: { s: 'chase' }, shark: { s: 'swim' }, orca: { s: 'swim' },
};
// Los insectos son de pocos píxeles: van al triple, enteros.
const BUG = { butterfly: () => butterflyFrame(BUTTERFLIES[0], 3), hopper: () => hopperFrame(false, 0), cricket: () => cricketFrame(0, 0), fly: () => flyFrame(0, 0), bee: () => beeFrame(1), dragonfly: () => dragonFrame('M', 1), nymph: () => nymphFrame(0), maggot: () => grubFrame(0, 1) };
const big = (img, k) => { const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, c.width, c.height); return c; };
function whale() {
  const c = document.createElement('canvas'); c.width = 160; c.height = 80;
  drawWhale(c.getContext('2d'), { k: 'whale', s: 'beached', x: 5, y: 5, z: 0, ph: 0.3, face: 1, hx: 1, sz: 1 }, 76, 40, 1, 1000, false);
  return half(half(c));
}
const kept = new Map();
export function portrait(id) {
  if (id === 'whale' || BUG[id]) { if (!kept.has(id)) kept.set(id, id === 'whale' ? whale() : big(BUG[id](), 3)); return kept.get(id); }
  const p = POSE[id];
  if (!p) return null;
  if (!kept.has(id)) {
    const c = { k: id, x: 5, y: 5, z: 0, ph: 0.3, face: 1, sex: 'M', vf: 1, sz: 1, t: 0, p: 0.5, ...p };
    let r; const azar = Math.random; Math.random = () => 0.5;             // sin azar: el retrato es siempre el mismo (el búho giraba la cabeza y salía de espaldas)
    try { for (let i = 0; i < 40; i++) r = critterRig(c, 5, 5, c.z, 1000 + i * 33, { fps: 60, tick: 0, night: false }); } finally { Math.random = azar; }   // un segundo, para que el cuerpo se acomode
    kept.set(id, r.img.width > 60 ? half(r.img) : r.img);                 // el tiburón no entra: a la mitad
  }
  return kept.get(id);
}

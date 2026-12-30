// El retrato de las criaturas chicas para el menú, la ficha y los contadores: es su mismo cuerpo del mapa, quieto.
// Así un ícono nunca queda distinto del animal que se ve en la isla. (Los animales grandes: beastFrame de beasts.js.)
import { critterRig } from './critter-rig.js?v=754';
import { drawWhale } from './whale.js?v=754';
import { half } from './plants.js?v=754';
import { BUGS, bugPortrait } from './bug-portraits.js?v=754';
import { marked, markOf } from './marks.js?v=754';
import { illLook } from '../world/mad.js';
import { FISH_ID } from '../data/foodweb.js';

// cómo posa cada una (los datos que su dibujo lee de la criatura)
const POSE = {
  axolotl: { s: 'walk', tone: 'rr', hx: 0.77, hy: 0.64 }, octopus: { s: 'go' }, camazotz: { s: 'land' }, kraken: { s: 'swim', dp: 0 }, seaotter: { s: 'float' }, urchin: { s: 'graze' }, clam: { s: 'feed' }, coral: { s: 'feed', f: 0, alg: 1, tint: 0, sz: 1 },
  ...Object.fromEntries([0, 1, 2, 3].flatMap(f => [0, 1, 2].map(tint => [`coral${f}${tint}`, { k: 'coral', s: 'sun', f, tint, alg: 1, sz: 1 }]))),   // en la ficha, cada coral con su forma y su color
  seal: { s: 'rest' }, penguin: { s: 'stand' }, polar: { s: 'idle' },
  dragon: { s: 'lie' }, jaguar: { s: 'idle' }, anteater: { s: 'idle' }, monkey: { s: 'idle' }, caiman: { s: 'idle' }, tortoise: { s: 'idle' },
  duck: { s: 'idle', land: 1 }, owl: { s: 'perch' }, eagle: { s: 'nest' }, vulture: { s: 'nest' }, heron: { s: 'stand' }, swallow: { s: 'fly', z: 1 }, bat: { s: 'fly', z: 1 },
  parrot: { s: 'perch' }, toucan: { s: 'perch' }, sloth: { s: 'hang', z: 1 },
  fish: { p: 0.5 }, ...Object.fromEntries(FISH_ID.map((id, sp) => [id, { k: 'fish', p: 0.5, sp }])), frog: { s: 'idle' }, turtle: { s: 'walk' }, scorpion: { s: 'wait' }, chameleon: { s: 'still', tone: 'calm' }, lizard: { s: 'still', ph: 0.23, sex: 'M', tail: 1, sz: 1 }, hedgehog: { s: 'walk' }, mole: { s: 'walk' }, crab: { s: 'chase' }, shark: { s: 'swim' }, orca: { s: 'swim' },
};
function whale() {
  const c = document.createElement('canvas'); c.width = 160; c.height = 80;
  drawWhale(c.getContext('2d'), { k: 'whale', s: 'beached', x: 5, y: 5, z: 0, ph: 0.3, face: 1, hx: 1, sz: 1 }, 76, 40, 1, 1000, false);
  return half(half(c));
}
const kept = new Map(), wide = new Set();
// zoom: el mismo cuerpo pintado con el punto más fino (fitIcon lo pide para los chicos, que si no se verían a cuadrados grandes).
export function portrait(id, zoom = 1, ill = null) {
  const key = id + zoom + (ill?.key ?? '');
  if (kept.has(key)) return kept.get(key);
  const p = POSE[id];
  if (!p && id !== 'whale' && !BUGS[id]) return null;
  let img;
  if (!p) img = id === 'whale' ? whale() : bugPortrait(id);
  else {
    const c = { k: id, x: 5, y: 5, z: 0, ph: 0.3, face: 1, sex: 'M', vf: 1, sz: 1, t: 0, p: 0.5, ...p, ...(ill?.z ? { mad: { z: 1 }, hq: ill.q } : {}) };
    let r; const azar = Math.random; Math.random = () => 0.5;             // sin azar: el retrato es siempre el mismo (el búho giraba la cabeza y salía de espaldas)
    try { for (let i = 0; i < 40; i++) r = critterRig(c, 5, 5, c.z, 1000 + i * 33, { fps: 60, tick: 0, night: false, zoom }); } finally { Math.random = azar; }   // un segundo, para que el cuerpo se acomode
    if (!ill && zoom === 1 && r.img.width > 60) wide.add(id); else if (ill) portrait(id);
    img = zoom === 1 && wide.has(id) ? half(r.img) : r.img;           // el tiburón no entra: a la mitad
  }
  if (ill && img) img = marked(img, ill.mark, {}, ill.q);
  if (ill && kept.size > 400) kept.clear();
  kept.set(key, img);
  return img;
}
// El de uno en particular, si algo se le nota en el cuerpo: los daños de zombie (los mismos que en el mapa), la peste, el Mutágeno, una cicatriz. null si está sano.
export function illOf(c) {
  const mark = markOf(c.k, c.mut, c.scar, illLook(c, c.vt?.ill), 0); if (!mark || c.k === 'dragon') return null;
  const q = Math.round((c.ph ?? 0.37) * 100) / 100; return { mark, q, z: !!c.mad?.z, key: `|${q}|${c.mad?.z ? 1 : 0}|${JSON.stringify(mark)}` };
}

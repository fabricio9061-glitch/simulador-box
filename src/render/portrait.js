// El retrato de las criaturas chicas para el menú, la ficha y los contadores: es su mismo cuerpo del mapa, quieto.
// Así un ícono nunca queda distinto del animal que se ve en la isla. (Los animales grandes: beastFrame de beasts.js.)
import { critterRig } from './critter-rig.js?v=944';
import { drawWhale } from './whale.js?v=944';
import { half } from './plants.js?v=944';
import { BUGS, bugPortrait } from './bug-portraits.js?v=944';
import { marked, markOf } from './marks.js?v=944';
import { illLook } from '../world/mad.js';
import { nestLayers } from './bird-nests.js?v=944';
import { FISH_ID } from '../data/foodweb.js';
import { dozing } from '../world/critter-mind.js';

// cómo posa cada una (los datos que su dibujo lee de la criatura)
const POSE = {
  axolotl: { s: 'walk', tone: 'rr', hx: 0.77, hy: 0.64 }, octopus: { s: 'go' }, camazotz: { s: 'land' }, kraken: { s: 'swim', dp: 0 }, seaotter: { s: 'float' }, urchin: { s: 'graze' }, clam: { s: 'feed' }, coral: { s: 'feed', f: 0, alg: 1, tint: 0, sz: 1 },
  ...Object.fromEntries([0, 1, 2, 3].flatMap(f => [0, 1, 2].map(tint => [`coral${f}${tint}`, { k: 'coral', s: 'sun', f, tint, alg: 1, sz: 1 }]))),   // en la ficha, cada coral con su forma y su color
  seal: { s: 'rest' }, leopard: { s: 'rest' }, penguin: { s: 'stand' }, polar: { s: 'idle' },
  dragon: { s: 'lie' }, jaguar: { s: 'idle' }, anteater: { s: 'idle' }, monkey: { s: 'idle' }, caiman: { s: 'idle' }, tortoise: { s: 'idle' },
  duck: { s: 'idle', land: 1 }, owl: { s: 'perch' }, eagle: { s: 'nest' }, vulture: { s: 'nest' }, heron: { s: 'stand' }, swallow: { s: 'fly', z: 1 }, bat: { s: 'fly', z: 1 },
  parrot: { s: 'perch' }, toucan: { s: 'perch' }, sloth: { s: 'hang', z: 1 },
  fish: { p: 0.5 }, ...Object.fromEntries(FISH_ID.map((id, sp) => [id, { k: 'fish', p: 0.5, sp }])), frog: { s: 'idle' }, turtle: { s: 'walk' }, scorpion: { s: 'wait' }, chameleon: { s: 'still', tone: 'calm' }, lizard: { s: 'still', ph: 0.23, sex: 'M', tail: 1, sz: 1 }, fairy: { s: 'hover', sex: 'F', tint: 0, coat: 1 }, squirrel: { s: 'sit', got: 'walnut', coat: 0 }, hedgehog: { s: 'walk' }, mole: { s: 'walk' }, crab: { s: 'chase' }, shark: { s: 'swim' }, orca: { s: 'swim' },
};
// Las crías que en el mapa tienen su propio dibujo: 'duckKid' es el patito y 'eagleNest' el aguilucho en el nido. Las que son el adulto más chico usan el del adulto.
const KIDS = { duck: {}, penguin: {}, polar: { sz: 0.5 }, jaguar: {}, seal: { sz: 0.6 }, leopard: { sz: 0.6 }, eagle: {}, heron: {}, monkey: { mom: 1 } }, NESTED = /^(owl|eagle|vulture|heron|swallow|parrot|toucan)$/;
export const inItsNest = c => !!c.young && NESTED.test(c.k) && !!(c.k === 'swallow' ? c.inNest : c.nest);   // el pichón que todavía no salió del nido
// Dormida se la ve dormida también en la ficha (id + 'Zz'), y la que está echada con los ojos abiertos, echada (id + 'Ec'). El pichón sigue en su nido.
const LYING = { polar: { s: 'rest' }, seal: { s: 'rest' }, leopard: { s: 'rest' }, caiman: { s: 'bask' }, jaguar: { s: 'rest' }, eagle: { s: 'nest' }, vulture: { s: 'nest' }, frog: { s: 'sit', want: 'Sleep' },
  duck: { s: 'sleep' }, anteater: { s: 'sleep' }, penguin: { s: 'sleep' }, seaotter: { s: 'sleep' }, sloth: { s: 'sleep' }, monkey: { s: 'sleep' }, tortoise: { s: 'sleep' }, chameleon: { s: 'sleep' }, parrot: { s: 'roost' }, fairy: { s: 'sleep' }, toucan: { s: 'roost' }, owl: { s: 'roost' }, heron: { s: 'roost' } };
const DOWN = { polar: ['rest'], jaguar: ['rest'], seal: ['rest', 'pup', 'nurse'], leopard: ['rest', 'pup', 'nurse'], caiman: ['bask'], duck: ['rest'] };
export const kidPic = c => {
  if (inItsNest(c)) return c.k + 'Nest';
  const own = c.young && (KIDS[c.k] || BUGS[c.k + 'Kid']) ? c.k + 'Kid' : c.k;
  return !LYING[c.k] || c.mi == null ? own : dozing(c) ? own + 'Zz' : DOWN[c.k]?.includes(c.s) ? own + 'Ec' : own;
};
function poseOf(id) {
  if (/(Zz|Ec)$/.test(id)) {
    const own = id.slice(0, -2), P = poseOf(own), k = own.replace(/Kid$/, ''); return P && LYING[k] && { ...P, k, ...LYING[k], wk: id.endsWith('Ec') };
  }
  const m = /^(.*)(Kid|Nest)$/.exec(id); if (!m || !POSE[m[1]]) return POSE[id];
  return m[2] === 'Kid' ? { k: m[1], ...POSE[m[1]], young: true, ...KIDS[m[1]] } : { k: m[1], s: m[1] === 'swallow' ? 'roost' : 'nest', young: true, nest: true, inNest: true, vf: 0.95 };
}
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
  const p = poseOf(id);
  if (!p && id !== 'whale' && !BUGS[id]) return null;
  let img;
  if (!p) img = id === 'whale' ? whale() : bugPortrait(id);
  else {
    const c = { k: id, x: 5, y: 5, z: 0, ph: 0.3, face: 1, sex: 'M', vf: 1, sz: 1, t: 0, p: 0.5, ...p, ...(ill?.z ? { mad: { z: 1 }, hq: ill.q } : {}) };
    let r; const azar = Math.random; Math.random = () => 0.5;             // sin azar: el retrato es siempre el mismo (el búho giraba la cabeza y salía de espaldas)
    try { for (let i = 0; i < 40; i++) r = critterRig(c, 5, 5, c.z, 1000 + i * 33, { fps: 60, tick: 0, night: false, zoom }); } finally { Math.random = azar; }   // un segundo, para que el cuerpo se acomode
    if (!ill && zoom === 1 && r.img.width > 60) wide.add(id); else if (ill) portrait(id);
    r.img.foot = [r.ax + 1, r.ay + 1]; img = zoom === 1 && wide.has(id) ? half(r.img) : r.img;           // el tiburón no entra: a la mitad
  }
  if (ill && img) { const foot = img.foot; img = marked(img, ill.mark, {}, ill.q); img.foot ??= foot; }
  if (ill && kept.size > 400) kept.clear();
  kept.set(key, img);
  return img;
}
// El de uno en particular, si algo se le nota en el cuerpo: los daños de zombie (los mismos que en el mapa), la peste, el Mutágeno, una cicatriz. null si está sano.
export function illOf(c) {
  const mark = markOf(c.k, c.mut, c.scar, illLook(c, c.vt?.ill), 0); if (!mark || c.k === 'dragon') return null;
  const q = Math.round((c.ph ?? 0.37) * 100) / 100; return { mark, q, z: !!c.mad?.z, key: `|${q}|${c.mad?.z ? 1 : 0}|${JSON.stringify(mark)}` };
}

// El pichón metido en su nido, para la escena de la ficha: el nido de verdad del mapa, sobre una rama (el del buitre, sobre la piedra). El loro y el tucán asoman de su hueco.
const nested = new Map(), WOOD = ['#33241e', '#4a3428', '#6a4c36', '#8c6a48'], LEAF = ['#2f5a34', '#457a40', '#64984c'], ROCK = ['#4a4644', '#6a6460', '#8a837c', '#a8a096'];
export function nestScene(c) {
  const ill = illOf(c), sd = Math.abs((c.k === 'swallow' ? c.nest : c.home) | 0) % 5, key = `${c.k}${sd}${ill?.key ?? ''}`; if (nested.has(key)) return nested.get(key);
  const kid = portrait(c.k + 'Nest', 1, ill), n = nestLayers(c.k, sd), [w, h] = [n.back.width, n.back.height], hole = c.k === 'parrot' || c.k === 'toucan', side = hole || c.k === 'swallow' ? 0 : 3, W = w + side * 2, up = 14, H = h + up + 3;
  const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d'), dot = (x, y, q) => { g.fillStyle = q; g.fillRect(x, y, 1, 1); };
  if (side) {                                                              // en qué se apoya: por debajo del nido, más finito hacia las puntas
    const pal = c.k === 'vulture' ? ROCK : WOOD, y0 = up + n.ay + n.deep;
    for (let x = 1; x < W - 1; x++) { const u = Math.abs(x + 0.5 - W / 2) / (W / 2), t = Math.max(1, Math.round((pal === ROCK ? 6 : 4) * (1 - u * u * 0.75))), y = Math.round(y0 + Math.sin(x * 0.21 + sd) * 0.8 - (pal === ROCK ? 0 : u * u * 3)); for (let k = 0; k < t && y + k < H; k++) dot(x, y + k, pal[k === 0 ? 3 : k === t - 1 ? 0 : (x * 7 + k * 3) % 5 ? 2 : 1]); }
    if (pal === WOOD) for (const [x0, r] of [[4, 4], [W - 5, 4]]) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x, y * 1.3) + ((x * 5 + y * 11 + 99) % 4) * 0.3 < r) dot(x0 + x, y0 - 3 + y, LEAF[y > 1 ? 0 : (x * 3 + y * 7 + 90) % 3 ? 1 : 2]);
  }
  g.drawImage(n.back, side, up); const [ax, ay] = kid.foot ?? [kid.width / 2, kid.height - 1];
  g.drawImage(kid, Math.round(side + n.ax - ax), Math.round(up + n.ay + n.sink - ay)); g.drawImage(n.front, side, up);
  if (nested.size > 60) nested.clear(); nested.set(key, o); return o;
}

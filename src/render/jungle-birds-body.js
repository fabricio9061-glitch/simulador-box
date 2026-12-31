// Loros y tucanes de la selva: el mismo esqueleto de dos patas y las mismas alas que las otras aves (avian.js).
// · Loro: guacamayo rojo, con las tapas del ala amarillas, las plumas de volar azules, la cara pelada blanca y la cola larguísima,
//   que cuelga por debajo de la rama. Come con la mano: levanta la comida con una pata y la parte con el pico.
// · Tucán: negro, garganta blanca, ojo con aro celeste y el pico enorme naranja con la punta negra. Tira la fruta para arriba y
//   la ataja con la cabeza echada atrás.
// · En el hueco del árbol (la hembra que empolla, los pichones) se ve solo la cabeza asomada: el tronco tapa el resto.
import { leg2, birdHead, foldWing, perched, turning, FLY, flyBody } from './avian.js?v=800';
import { snout, shade, voval } from './body.js?v=800';
import { bake, now, blink, frac, px, R, line } from './rig-kit.js?v=800';
import { GOOD_COLOR } from '../data/harvest.js';

const PERCH = {
  stand: { h: 1, f: 1, head: [1.2, -1.8], snout: 0.15 }, back: { h: 1, f: 1, head: [-0.6, -1.8], snout: 2.9 }, down: { h: 1, f: 0.9, head: [2.4, 0.4], snout: 0.8 },
  preen: { h: 1, f: 0.95, head: [-0.8, 0.6], snout: 2.3 }, feed: { h: 1, f: 0.95, head: [1.8, -0.6], snout: 0.5 }, toss: { h: 1, f: 1.05, head: [0.4, -2.4], snout: -0.95, fast: true },
  sleep: { h: 0.95, f: 0.9, head: [-1, -0.2], snout: 2.7 }, walk: { h: 1, f: 0.95, head: [1.8, -1.4], snout: 0.25 }, peck: { h: 0.9, f: 0.7, head: [3, 6], snout: 1.1, ground: true, fast: true },
};
const GAIT = { walk: { duty: 0.6, offs: [0, 0.5], stride: 2.4, lift: 0.9, bob: 0.5 }, run: { duty: 0.5, offs: [0, 0.5], stride: 3, lift: 1.2, bob: 0.6 } };
const PARROT_P = {
  hipX: -1.2, shX: 1.8, hipH: 4.2, shH: 8.4, r: [2.3, 2.8, 3, 2.8], neck: [0.8, -1.5], neckR: 1.9, headR: 2.4, wingOver: 3.4, wingTip: 1,
  legs: leg2(0.4, { dy: 1.6, a: 1.4, b: 1.4, c: 0.6, paw: 2 }), gaits: GAIT,
  tail: { root: [-2, 1.2], n: 5, len: 2.6, w: [3, 3, 2, 2, 1], rest: [2.0, 1.9, 1.82, 1.76, 1.72], k: 14, grav: 8, col: (i, n, c) => (i < 1 ? '#7cc4ec' : i > 3 ? '#a82420' : '#d2322a') },
  pose: PERCH,
  head: birdHead({ r: 2.5, beak: 1.7, bw: 2.4, bw2: 1.2, hook: true, by: 0.2, eye: [0.7, -0.6],
    extra: (B, P, x, y, a) => { const f = Math.cos(a) < 0 ? -1 : 1, X = Math.round(x + f * 0.6), Y = Math.round(y); R(X - (f < 0 ? 1 : 0), Y, 2, 2, '#f6eee2'); px(X, Y + 1, '#d8a898'); px(X + f * 2, Y + 1, '#2a2426'); if (!B.shut) px(X, Y - 1, '#1a1216'); } }),
  over: (B, P) => {
    foldWing(B, P); const [x0, y0] = B.spine[3], [x1, y1] = B.spine[0];      // la franja amarilla del ala, y el azul de las puntas
    for (let i = 0; i < 4; i++) { const u = 0.36 + i * 0.09; px(Math.round(x0 + (x1 - x0) * u - 1.4 + i * 0.4), Math.round(y0 + (y1 - y0) * u), i & 1 ? '#f8dc5a' : '#eebc2c'); px(Math.round(x0 + (x1 - x0) * u - 0.4 + i * 0.4), Math.round(y0 + (y1 - y0) * u) + 1, '#d8a020'); }
  },
};
const PARROT_COL = { base: '#d8342c', back: '#b42622', belly: '#e24a38', head: '#dc3a30', crown: '#c22c26', cheek: '#e8503c', headD: '#8a1c1c', beak: '#ece0cc', far: '#4a4448', near: '#5e565a', paw: '#5e565a', farPaw: '#4a4448', limb: '#c22c26', cov: '#d8342c', wing: '#2f66c4', wingTip: '#1f3f8e', rim: '#4a1018' };
const TOUCAN_P = {
  ...PARROT_P, hipH: 4, shH: 7.2, r: [2.3, 2.9, 3.1, 2.8], headR: 2.4, wingOver: 1.6,
  tail: { root: [-2, 1], n: 3, len: 2, w: [3, 3, 2], rest: [2.15, 2.1, 2.05], k: 14, grav: 8, col: (i) => (i < 1 ? '#f2ece0' : null) },
  head: birdHead({ r: 2.5, beak: 0.6, bw: 2, bw2: 1.6, eye: [0.4, -0.5],
    extra: (B, P, x, y, a) => bill(x, y, a, B) }),
  over: (B, P) => { const [x, y] = B.spine[3]; voval((B.nb?.[0] ?? x) + 0.7, (B.nb?.[1] ?? y) + 1.2, 1.9, 2.2, { base: '#f4ecd8', belly: '#f0c878' }); foldWing(B, P); },
};
// Con calor se le pone más rojo: le manda sangre para enfriarse, como un radiador (Tattersall y otros, Science 2009); con frío lo guarda en el lomo.
// El pico del tucán: alto en la base, curvo, liviano, con el filo de luz arriba y la mancha negra en la punta.
function bill(x, y, a, B) {
  const c = Math.cos(a), s = Math.sin(a), f = c < 0 ? -1 : 1, at = (u, v) => [Math.round(x + c * (2.1 + u) - s * v * f), Math.round(y + 0.3 + s * (2.1 + u) + c * v * f)];
  for (let u = 0; u <= 7.4; u += 0.5) {
    const h = 1.7 * (1 - (u / 8.6) ** 2), drop = u > 4 ? (u - 4) ** 2 * 0.09 : 0;
    for (let v = -h; v <= h; v += 0.5) { const [X, Y] = at(u, v + drop); px(X, Y, u < 0.6 ? '#201a1c' : u > 5.6 ? '#241c20' : v < -h * 0.45 ? (B.warm ? '#ffa03c' : '#ffc04a') : v > h * 0.45 ? '#d85a1c' : B.warm > 1 ? '#f0641c' : '#f58a24'); }
  }
  if (B.gape > 0.2) for (let u = 1; u <= 5; u++) { const [X, Y] = at(u, 1.7 + (B.gape > 0.6 ? 0.8 : 0)); px(X, Y, u < 4 ? '#7a2420' : '#d85a1c'); }   // jadeando: el pico entreabierto
  const [ex, ey] = [Math.round(x + 0.4 * f), Math.round(y - 0.5)];
  px(ex - 1, ey, '#5ab4e8'); px(ex + 1, ey, '#5ab4e8'); px(ex, ey - 1, '#5ab4e8'); px(ex, ey + 1, '#3a86c4'); px(ex, ey, B.shut ? '#5ab4e8' : '#141018');
}
const TOUCAN_COL = { base: '#26222a', back: '#1c1a20', belly: '#302a32', head: '#26222a', crown: '#1c1a20', headD: '#101014', beak: '#f58a24', far: '#4c5a74', near: '#6478a0', paw: '#6478a0', farPaw: '#4c5a74', limb: '#26222a', cov: '#322c36', wing: '#221e26', wingTip: '#141216', rim: '#0c0a10' };

Object.assign(FLY, {
  parrot: { body: [1.9, 3.1], arm: 4, hand: 5.6, chord: 3.8, n: 6, slot: 0.4, col: { body: '#d8342c', back: '#d8342c', belly: '#e24a38', cov: '#d8342c', wing: '#f0c030', fly: '#2f66c4', tip: '#1f3f8e', tail: '#d2322a', tailTip: '#4a90d8' }, tail: [8, 1.3],
    head: (x, y) => { voval(x + 0.5, y, 1.9, 1.9, '#dc3a30'); px(x - 1, y, '#f6eee2'); px(x + 1, y, '#f6eee2'); px(x - 1, y - 1, '#1a1216'); px(x + 1, y - 1, '#1a1216'); px(x, y, '#ece0cc'); px(x, y + 1, '#2a2426'); } },
  toucan: { body: [2, 2.9], arm: 3.4, hand: 4.6, chord: 3.8, n: 5, slot: 0.2, col: { body: '#26222a', back: '#26222a', belly: '#302a32', cov: '#38323c', wing: '#28242c', fly: '#201c24', tip: '#141216', tail: '#26222a', tailTip: '#f2ece0' }, tail: [3.6, 1.4],
    head: (x, y) => { voval(x + 0.5, y + 0.2, 2, 1.9, '#26222a'); R(x - 1, y + 2, 3, 1, '#f4ecd8'); px(x - 1, y, '#5ab4e8'); px(x + 1, y, '#5ab4e8'); R(x, y - 1, 1, 3, '#ffc04a'); R(x, y + 2, 1, 2, '#f58a24'); px(x, y + 4, '#241c20'); } },
});

const FOOD = { seed: '#8a5a30', egg: '#f2ead8', chick: '#d8c8a0', bug: '#6a4a2a', berries: '#c0405e' };
const bite = (k, x, y) => { x = Math.round(x); y = Math.round(y); const c = FOOD[k] ?? GOOD_COLOR[k] ?? '#d8703a'; R(x, y, 2, 2, c); px(x, y, shade(c, 1.25)); };

// La cabeza que asoma del hueco. young: el pichón, medio pelado y con la boca abierta si tiene hambre.
function peek(c, s, t) {
  const tou = c.k === 'toucan', kid = !!c.young, hungry = kid && (c.vf ?? 1) < 0.9, beg = hungry && Math.sin(t * 5 + s.q * 6) > -0.2, shut = blink(s, t, 2, 6) || (!hungry && now(s, 'nap', t, 5, 12, 3) >= 0);
  const up = beg ? 1 : 0, key = `${up}${shut ? 1 : 0}${kid ? 1 : 0}`;
  const img = bake(s, key, 18, 12, () => {
    const x = 7, y = 7 - up;
    if (kid) {
      voval(x, y, 2.3, 2.2, tou ? '#4a4248' : '#c87868'); px(x - 1, y - 2, tou ? '#6a6068' : '#e0a090');
      const b = tou ? '#e8b45a' : '#d8ccb8'; R(x + 2, y - (beg ? 1 : 0), tou ? 3 : 2, 1, b); if (beg) { px(x + 2, y, '#d8606a'); R(x + 2, y + 1, tou ? 3 : 2, 1, shade(b, 0.8)); } else R(x + 2, y + 1, tou ? 2 : 1, 1, shade(b, 0.8));
      px(x + 1, y - 1, shut ? (tou ? '#6a6068' : '#a05848') : '#141018');
    } else if (tou) { voval(x, y, 2.6, 2.4, '#26222a'); R(x - 1, y + 2, 3, 1, '#f4ecd8'); bill(x, y, 0.1, { shut }); }
    else { voval(x, y, 2.6, 2.4, '#dc3a30'); R(x + 1, y, 2, 2, '#f6eee2'); px(x + 1, y - 1, shut ? '#8a1c1c' : '#1a1216'); snout(x + 1.8, y + 0.2, 0.2, 1.8, 2.2, 1.2, '#ece0cc'); px(x + 3, y + 2, '#2a2426'); }
  }, tou ? '#0c0a10' : '#4a1018');
  return { img, ax: 7, ay: 8 };
}

function sitting(c, s, t, P0, COL, low) {
  const tou = c.k === 'toucan', walk = s.v > 0.05 && s.z < 0.2, eating = !!c.fr && (c.s === 'eat' || c.s === 'bush' || c.s === 'bug');
  let mode = 'stand', over = null, key = '';
  if (walk) mode = 'walk';
  else if (c.dk?.ph === 'sip' || (c.s === 'bug' && s.z < 0.2 && !eating)) mode = 'peck';
  else if (eating) {
    const u = frac(t / (tou ? 1.9 : 1.5) + s.q);
    if (tou) {                                                            // la tira al aire y la ataja
      mode = u < 0.45 ? 'feed' : 'toss';
      const h = u < 0.45 ? null : (u - 0.45) / 0.55, up = h == null ? null : Math.sin(Math.min(1, h * 1.5) * Math.PI) * 6;
      over = B => { const [x, y] = B.head; if (h == null) bite(c.fr, x + 8, y + 3); else if (h < 0.62) bite(c.fr, x + 5 - h * 5, y - 6 - up); };
      key = h == null ? 'f' : 't' + Math.round(up);
    } else {                                                              // la sostiene con la pata y la va partiendo
      mode = 'feed'; const nib = Math.sin(t * 9) > 0 ? 1 : 0;
      over = B => { const [x, y] = B.head, X = Math.round(x + 3), Y = Math.round(y + 3 - nib); line(Math.round(x + 0.5), Math.round(y + 7), X, Y + 2, '#5e565a', 1); px(X + 1, Y + 2, '#5e565a'); bite(c.fr, X, Y); };
      key = 'p' + nib;
    }
  } else if (c.s === 'roost') mode = 'sleep';
  else if (c.groomAt || now(s, 'preen', t, 8, 20, 2) >= 0) mode = 'preen';
  else if (s.att?.behind || now(s, 'back', t, 3, 9, 1.3) >= 0) mode = 'back';
  else if (now(s, 'down', t, 5, 13, 1.1) >= 0) mode = 'down';
  const nod = mode === 'preen' && Math.sin(t * 10) > 0 ? 0.5 : 0;
  const r = perched(c, s, t, null, P0, COL, mode, { look: [0, nod, 0], rouse: now(s, 'rouse', t, 14, 30, 0.6) >= 0, W: 34, H: 24 + low, low: s.z > 0.2 ? low : 2, over: over && (B => over(B)), key: key + (c.fr ?? '') });
  if (c.s === 'roost') s.body.shut = true;
  return r;
}
const body = (sp, P0, COL, low, hz) => (c, s, t) => {
  if (c.s === 'nest' || c.sit) return peek(c, s, t);
  if ((s.z > 0.12 || s.flinch) && (c.s === 'fly' || c.s === 'flee' || c.s === 'home' || c.s === 'bring')) {
    const glide = sp === 'toucan' && c.s !== 'flee' && now(s, 'glide', t, 0.7, 1.4, 0.6) >= 0;   // el tucán aletea un rato y planea; el loro no para
    return flyBody(c, s, t, sp, { hz: glide ? 0 : hz, amp: 0.85, turn: turning(s), glide: 0.4 });
  }
  return sitting(c, s, t, P0, COL, low);
};
export const parrotBody = body('parrot', PARROT_P, PARROT_COL, 12, 3.6);
export const toucanBody = body('toucan', TOUCAN_P, TOUCAN_COL, 6, 4.2);

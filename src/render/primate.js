// El mono (carayá) con cuerpo físico (body.js), como los demás: columna, patas con cinemática inversa que pisan donde
// apoyaron, cola larga con física y cabeza con resorte. Lo que hace sale de su mente (critter-rig.js):
// · en el suelo anda en cuatro patas con la cola en signo de pregunta; huyendo, a los saltos;
// · sentado (en una rama o en el suelo) se endereza: la cruz sobre el anca, los pies adelante y la cola colgando de la
//   rama (se balancea con la física) o enroscada en el suelo; mira alrededor y para atrás, se rasca la cabeza, se espulga;
// · comiendo, la mano lleva la fruta a la boca (la mano va a la boca: el brazo se dobla solo) y mastica; juntando comida,
//   estira la mano al suelo adelante;
// · trepa abrazado al tronco: el cuerpo va parado y las manos y los pies pisan el tronco como si fuera el suelo, uno
//   por vez, según lo que sube;
// · de rama en rama vuela estirado, las manos adelante para agarrarse y la cola atrás;
// · duerme hecho un bollo con la cabeza en las rodillas; toma agua agachado.
import { gripBy, gripOn } from '../world/clinch.js?v=923';
import { eyeInk } from './hurt-now.js?v=923';
import { newBody, stepBody, paintBody, bodyKey, px, R, voval, line } from './body.js?v=923';
import { lookOf } from './bodies.js?v=923';
import { hugs, bake, now, blink, frac } from './rig-kit.js?v=923';
import { GOOD_COLOR } from '../data/harvest.js';

const M_COL = { base: '#7a5234', back: '#5c3c2a', belly: '#b08a5e', far: '#4a3226', near: '#7a5234', limb2: '#6a4630', tail: '#6a4630', paw: '#c49a72', farPaw: '#7a5a44',
  face: '#dcb48c', faceL: '#f0d4ae', faceD: '#9a6e50', dark: '#2e2018', rim: '#2a1c12', bellyAt: 0.6 };
function monkeyHead(B, P, x, y, a) {
  const c = P.col;
  voval(x, y, 2.9, 2.7, { base: c.base, back: c.back, backAt: -0.35 }, { seam: true });   // la cabeza
  const fx = x + 1.1 + Math.cos(a) * 0.4, fy = y + 0.5 + Math.sin(a) * 0.6;
  voval(fx, fy, 1.9, 1.8, c.face);                                        // la cara pelada, clara
  voval(fx + 0.9, fy + 0.9, 1.3, 1.1, c.faceL); px(Math.round(fx + 1.2), Math.round(fy + 0.2), c.faceD);   // el hocico y la nariz
  voval(x - 1.8, y + 0.2, 1.2, 1.3, c.face); px(Math.round(x - 2.2), Math.round(y), c.faceD);   // la oreja
  if (B.gape > 0.3) px(Math.round(fx + 1), Math.round(fy + 1.5), '#6a2a2a');   // mastica
  if (B.shut) R(Math.round(fx), Math.round(fy - 0.6), 2, 1, c.faceD);
  else px(Math.round(fx + 0.4), Math.round(fy - 0.6), eyeInk('#141018'));
}
const Q_TAIL = { rest: [-2.5, -2.2, -1.9, -1.5, -1.0, -0.4, 0.3, 1.0], run: [2.9, 3.0, 3.1, 3.15, 3.2, 3.2, 3.2, 3.2],
  hang: [1.75, 1.65, 1.6, 1.55, 1.55, 1.55, 1.6, 1.8], floor: [2.9, 3.0, 3.1, 3.1, 3.0, -2.6, -2.0, -1.4], curl: [2.6, 2.0, 1.2, 0.4, -0.4, -1.2, -2.0, -2.6] };
const MONKEY = {
  hipX: -4, shX: 4, hipH: 5.4, shH: 6.4, r: [2.8, 2.9, 3, 3.1], neck: [1.6, -2.2], neckR: 1.9, headR: 2.6, fur: { n: 0.24, e: 0.25, s: 1.7 },
  legs: [{ x: -3.5, front: false, near: false, dx: 0.5, dy: 1, a: 3, b: 3, c: 1.6, w: 2, w2: 1, paw: 2 },
    { x: -4, front: false, near: true, dx: -0.5, dy: 1, a: 3, b: 3, c: 1.6, w: 2, w2: 1, paw: 2 },
    { x: 4.5, front: true, near: false, dx: 0.5, dy: 1.2, a: 3.6, b: 3.6, c: 0.9, w: 1, w2: 1, paw: 2 },
    { x: 4, front: true, near: true, dx: -0.5, dy: 1.2, a: 3.6, b: 3.6, c: 0.9, w: 2, w2: 1, paw: 2 }],
  gaits: { walk: { duty: 0.65, offs: [0, 0.5, 0.25, 0.75], stride: 4.5, lift: 1.4, bob: 0.5 },
    run: { duty: 0.42, offs: [0, 0.1, 0.5, 0.6], stride: 8, lift: 2.6, bob: 1.2, beats: 1, flex: 1.4, rock: 1 } },
  tail: { root: [-2.4, -1.2], n: 8, len: 1.7, w: [2, 2, 2, 2, 1, 1, 1, 1], rest: Q_TAIL.rest, k: 6, grav: 25 },
  pose: {
    stand: { h: 1, f: 1, head: [2, -2], snout: 0.1 },
    walk: { h: 1, f: 1, head: [2.5, -1.5], snout: 0.15 },
    run: { h: 0.85, f: 0.8, head: [3.5, 0], snout: 0.1, tail: Q_TAIL.run, fast: true },
    sit: { h: 0.42, f: 1.45, dx: [2, -4.5], legs: 'fold', fx: [5, -2], head: [0.8, -1.8], snout: 0.05, tail: Q_TAIL.floor },
    perch: { h: 0.42, f: 1.45, dx: [2, -4.5], legs: 'fold', fx: [5, -2], head: [0.8, -1.8], snout: 0.05, tail: Q_TAIL.hang, tailK: 3 },
    back: { h: 0.42, f: 1.45, dx: [2, -4.5], legs: 'fold', fx: [5, -2], head: [-1.5, -2.2], snout: 3.0, tail: Q_TAIL.floor },
    pick: { h: 0.6, f: 0.9, dx: [1, -1], legs: 'fold', fx: [4, 2], head: [3, 1], snout: 0.6, tail: Q_TAIL.floor },
    sleep: { h: 0.36, f: 0.9, dx: [2, -4], legs: 'fold', fx: [4, -1], head: [1.5, 2.6], snout: 1.3, tail: Q_TAIL.curl, tailFront: false },
    drink: { h: 0.9, f: 0.55, fx: [0, 2], head: [3.5, 9], snout: 1.2, ground: true },
    leap: { h: 1, f: 1, legs: 'leap', head: [3, -1], snout: 0, tail: Q_TAIL.run, fast: true },
    climb: { h: 0.8, f: 0.8, head: [2.5, -1], snout: 0, tail: Q_TAIL.run },
  },
  head: monkeyHead,
};
// Lo que tiene en la mano: la banana larga y curva, un brote, un racimito de bayas o una fruta redonda de su color.
function held(k, x, y) {
  if (k === 'banana') { px(x - 1, y - 1, '#7a5a24'); R(x - 1, y, 2, 1, '#f2d24c'); R(x, y + 1, 3, 1, '#f2d24c'); px(x, y, '#fbeb94'); px(x + 2, y, '#c49a2c'); return; }
  if (k === 'leaf') { px(x, y + 1, '#2f6b3a'); R(x, y, 2, 1, '#5a9f45'); px(x + 1, y - 1, '#86c058'); return; }
  if (k === 'berries') { px(x, y, '#c0405e'); px(x + 1, y + 1, '#8a2440'); px(x + 1, y, '#e0708a'); return; }
  if (k === 'shroom') { R(x, y + 1, 1, 2, '#f2e6cc'); R(x - 1, y, 3, 1, '#b87848'); px(x, y - 1, '#dca468'); return; }
  R(x, y, 2, 2, GOOD_COLOR[k] ?? '#d04a3a'); px(x, y, '#ffe0b8'); px(x + 1, y - 1, '#3a8048');
}
export function monkeyBody(c, s, t) {
  const B = (s.body ??= newBody(MONKEY));
  if (!s.P) s.P = { ...MONKEY, col: M_COL };
  const P = s.P, ground = s.z < 0.25, moving = s.v > 0.05;
  let mode, reach = null, gape = 0, tilt = null, step = s.step, v = s.v * 32;
  const sitMode = ground ? 'sit' : 'perch';
  if (c.climb) { mode = 'climb'; tilt = s.vz < -0.02 ? 1.35 : -1.35; step = Math.abs(s.vz) * s.dt * 32; v = Math.abs(s.vz) * 32; }
  else if (c.s === 'sleep') mode = 'sleep';
  else if (moving && ground) mode = c.s === 'flee' || s.v > 0.9 ? 'run' : 'walk';
  else if (moving) mode = 'leap';
  else if (c.dk?.ph === 'sip') mode = 'drink';
  else {
    mode = sitMode;
    const [hx, hy] = B.head ?? [0, -10];
    if (c.crack != null) { const u = (t * 1.15 + s.q) % 1; reach = u < 0.6 ? { 2: [hx + 3.5, hy + 5.5], 3: [hx + 2.5, hy - 1.5 - u * 3] } : { 2: [hx + 3.5, hy + 5.5], 3: [hx + 4, hy + 4.5] }; }   // una mano sostiene el fruto, la otra levanta la piedra y golpea
    else if (c.groom) reach = { 2: [hx + 5, hy + 3 + Math.sin(t * 7) * 1.2], 3: [hx + 5.5, hy + 1 + Math.sin(t * 7 + 2) * 1.2] };   // le busca bichitos en el pelo al de al lado
    else if (c.s === 'eat' || c.s === 'forage') {
      if (c.s === 'forage' && now(s, 'grab', t, 2.5, 5, 1.6) >= 0) { mode = 'pick'; reach = { 3: [7, 0] }; }   // estira la mano al suelo
      else {
        const u = frac(t / (1.4 + s.q * 0.8) + s.q * 7);
        if (u < 0.35) reach = { 3: [hx + 1.5, hy + 1.5] };              // la fruta a la boca
        else { reach = { 3: [hx + 1, hy + 4] }; gape = Math.sin(t * 14) > 0 ? 0.5 : 0; }   // mastica con la fruta en la mano
        s.fruit = c.fr ?? false;                                         // lo que de verdad está comiendo (world/monkeys.js)
      }
    } else if (!s.att && now(s, 'scr', t, 7, 16, 1.3) >= 0) reach = { 3: [hx - 0.5, hy - 2.5 + (Math.sin(t * 22) > 0 ? 1 : 0)] };   // se rasca la cabeza
    else if (!s.att && now(s, 'groom', t, 9, 20, 2.5) >= 0) { reach = { 3: [hx + 0.5, hy + 5 + Math.sin(t * 9)] }; }   // se espulga la panza
    else if (s.att?.behind || now(s, 'back', t, 3, 9, 1.4) >= 0) mode = 'back';
  }
  const G1 = ground && c.s !== 'sleep' && !c.climb ? gripBy(c.e) : null, G2 = !G1 && ground && !moving && !c.climb ? gripOn(c.e) : null;
  if (G1 || G2) {                                                          // parado en dos patas: una mano lo sujeta y la otra le pega; sujetado, le agarra la mano al otro y tira para atrás (world/clinch.js)
    const G = G1 ?? G2, far = Math.min(13, Math.abs(G.qx - G.px) * 32 / 0.75 * 0.62), u = G.now - (c.hitAt ?? -99), hit = u >= -1 && u < 3, arm = u < -1 && u > -6, tug = Math.sin(t * 6); mode = 'sit'; gape = 0.7;
    reach = G1 ? { 2: [far + tug * 0.4, -8], 3: hit ? [far + 1, -11] : arm ? [1, -11] : [4, -7] } : { 2: [far * 0.7, -8], 3: hit ? [far, -10] : [far * 0.6, -6 - tug] };
  }
  if (!(c.s === 'eat' || c.s === 'forage')) s.fruit = false;
  const face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  if ((mode === 'sit' || mode === 'perch') && t >= (s.swishAt ?? 0)) { B.swish = (Math.random() - 0.5) * 0.8; s.swishAt = t + 2 + Math.random() * 4; }
  const look = mode === 'sit' || mode === 'perch' || mode === 'walk' ? lookOf(s, t, 'stand') : [0, 0, 0];
  stepBody(B, P, { mode, step, v, run: mode === 'run', look, gape, reach, perch: !ground && mode !== 'climb' }, s.dt);
  B.shut = mode === 'sleep' || blink(s, t, 1.5, 5);
  // dónde va la cría: sobre el lomo, entre la cruz y el anca, con el ángulo de la columna (sentada, trepando o
  // durmiendo, la cría se acomoda a cómo está la madre). En puntos del dibujo, desde el ancla.
  if (B.spine) {
    const [a0, a1] = [B.spine[1], B.spine[2]], dx = a1[0] - a0[0], dy = a1[1] - a0[1], L = Math.hypot(dx, dy) || 1, r = P.r[1] - 0.8;
    c.carry = { x: (a0[0] + a1[0]) / 2 + dy / L * r, y: (a0[1] + a1[1]) / 2 - dx / L * r, a: Math.atan2(dy, dx), sleep: mode === 'sleep', run: mode === 'run' || mode === 'leap' };
  }
  const W = 36, H = 40, ox = 18, oy = 28;
  const fruit = s.fruit && reach ? reach[3] : null;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + mode + (c.crack != null ? 'n' : '') + (fruit ? 'f' + s.fruit + Math.round(fruit[0]) + ',' + Math.round(fruit[1]) : '');
  hugs(G1?.who);
  const img = bake(s, key, W, H, () => paintBody(B, P, ox, oy, { over: () => {
    if (c.crack != null) { const S = B.legs[3], N = B.legs[2]; R(Math.round(N.fx), Math.round(N.fy) - 1, 2, 2, '#a86a34'); R(Math.round(S.fx) - 1, Math.round(S.fy) - 2, 3, 2, '#9aa0a8'); px(Math.round(S.fx), Math.round(S.fy) - 3, '#c4c9d0'); }   // la piedra y el fruto
    if (fruit) { const L = B.legs[3], x = Math.round(L.fx), y = Math.round(L.fy - 2); held(s.fruit, x, y); }   // la fruta en la mano
  } }), M_COL.rim);
  return { img, ax: ox, ay: oy, tilt };
}


export const DEAD = () => ({ ...MONKEY, col: M_COL });                      // el mismo cuerpo, para cuando se muere (dead.js)

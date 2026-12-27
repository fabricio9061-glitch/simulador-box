// El perezoso: casi siempre colgado cabeza abajo de los cuatro brazos, con la panza al cielo. Cada garra suelta la rama y se
// agarra más adelante, de a una, según lo que avanza. Trepa abrazado al tronco, y en el suelo se arrastra tirando con los brazos.
// La cría va abrazada a su panza: se dibuja acá, junto con la madre (c._kid, que pone critters.js).
import { flesh, limb, voval } from './flesh.js?v=478';
import { bake, now, blink, frac, px, R, line } from './rig-kit.js?v=478';

const C = { base: '#a08e70', back: '#84745a', belly: '#bcab8a', far: '#74664e', algae: '#7a9048', face: '#dccba6', faceD: '#5a4634', nose: '#2c2220', claw: '#cdbf9c', bark: '#6e4a2a', barkL: '#94683c', barkD: '#4a301a', rim: '#352818' };
const FUR = { n: 0.42, e: 0.5, s: 2.4 };
// La cara: chata y clara, con el antifaz oscuro que baja del ojo y la boca que parece sonreír. turn: cabeza abajo (1) o derecha (0).
function face(x, y, dir, shut, small = 1) {
  voval(x, y, 3.2 * small, 2.9 * small, { base: C.base, back: C.back });
  const fx = x + dir * 0.9 * small, X = Math.round(fx), Y = Math.round(y);
  voval(fx, y + 0.3, 2.2 * small, 1.9 * small, C.face);
  if (small < 1) { px(X, Y, shut ? C.faceD : C.nose); px(X + dir, Y + 1, C.nose); return; }
  px(X - 1, Y, C.faceD); px(X - 1, Y - 1, shut ? C.faceD : C.nose); px(X - 2, Y + 1, C.faceD);
  px(X + 1, Y, C.faceD); px(X + 1, Y - 1, shut ? C.faceD : C.nose);
  px(X, Y + 1, C.nose); R(X - 1, Y + 2, 2, 1, C.faceD);
}
const claws = (x, y, dx, dy) => { for (const k of [0, 1]) line(x + (dy ? k : 0), y + (dx ? k : 0), x + (dy ? k : 0) + dx, y + (dx ? k : 0) + dy, C.claw, 1); };
const green = (pts) => { for (const [x, y] of pts) px(Math.round(x), Math.round(y), C.algae); };
function kid(x, y, shut) { flesh([[x - 1.6, y, 1.9], [x + 1, y - 0.2, 1.8]], { base: C.belly, back: C.base }, { fur: FUR }); face(x + 3, y - 1, 1, shut, 0.6); }
const leaf = (x, y) => { px(x, y, '#2f6b3a'); R(x, y - 1, 2, 1, '#5a9f45'); px(x + 1, y - 2, '#86c058'); };

function hanging(c, s, t, baby) {
  const sleep = c.s === 'sleep', eat = c.s === 'eat', groom = c.groomAt > 0 && c.s === 'hang';
  const reach = s.dist * 32 / 7, br = Math.round(Math.sin(t * (sleep ? 1 : 1.6) + s.q * 6) * 2) / 4, sway = Math.round(Math.sin(t * 0.6 + s.q * 9)) * 0.5;
  const u = eat ? frac(t / 4.5 + s.q) : 0, rub = groom ? Math.round(Math.sin(t * 2.2) * 2) : 0, shut = sleep || blink(s, t, 3, 8);
  const turn = sleep ? 0 : s.att ? (s.att.behind ? -1 : 1) : now(s, 'look', t, 6, 14, 3) >= 0 ? -1 : 1;
  const g = k => { const f = frac(reach + k * 0.25); return f < 0.75 ? 1.5 - f * 4 : -1.5 + (f - 0.75) * 12; };   // la garra: quieta en la rama mientras el cuerpo pasa, y una vuelta corta adelante
  const lift = k => (frac(reach + k * 0.25) > 0.78 && s.v > 0.01 ? 2 : 0);
  const key = [br, sway, Math.round(u * 12), rub, shut ? 1 : 0, turn, sleep ? 1 : 0, [0, 1, 2, 3].map(k => Math.round(g(k)) + ',' + lift(k)), baby ? 1 : 0, c.fr ?? '', c._bough ? 1 : 0].join();
  return { img: bake(s, key, 38, 28, () => {
    const by = 17 + br * 0.5, x0 = sleep ? 13 : 11, x1 = sleep ? 21 : 23;
    const arm = (sx, sy, k, hx, far) => { const X = hx + g(k), Y = 5 - lift(k), mx = (sx + X) / 2 + (hx > 18 ? 1.2 : -1.2), my = (sy + Y) / 2; limb(sx, sy, mx, my, 3, 3, far ? C.far : C.base); limb(mx, my, X, Y, 3, 2, far ? C.far : C.back); claws(Math.round(X), Y - 1, 0, -2); };
    arm(x0 + 1, by - 1, 0, x0 - 3, true); arm(x1 + 1, by - 1, 1, x1 + 4, true);
    if (!c._bough) for (let x = 1; x < 37; x++) { const y = 4 + Math.round(Math.sin(x * 0.17) * 0.7); px(x, y - 1, x % 6 === 2 ? C.bark : C.barkL); px(x, y, C.bark); if (x > 2 && x < 34) px(x, y + 1, C.barkD); }   // la rama (si no la pone su árbol: in-trees.js)
    flesh([[x0, by, 3.6], [(x0 + x1) / 2, by + 1.6, 4.5], [x1, by, 3.7]], { base: C.base, back: C.belly, belly: C.back, backAt: -0.45 }, { fur: FUR });
    green([[x0 + 2, by + 4], [x0 + 5, by + 3], [x0 + 8, by + 5], [x1 - 1, by + 3], [x0 + 6, by + 5]]);
    if (baby) kid((x0 + x1) / 2 - 1, by - 3.4, shut);
    const hx = sleep ? x1 : x1 + 4 + sway, hy = sleep ? by - 2.6 : by + 0.4;
    face(hx, hy, turn || 1, shut);
    arm(x0, by, 2, x0 - 1, false);
    if (eat) { const near = u < 0.4 ? u / 0.4 : u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25, X = Math.round(31 - near * (31 - hx - 2)), Y = Math.round(8 + near * (hy - 6)); limb(x1, by - 1, X + 2, (by + Y) / 2 + 1, 3, 3, C.base); limb(X + 2, (by + Y) / 2 + 1, X, Y, 3, 2, C.back); claws(X, Y, -2, 0); if (c.fr) leaf(X - 2, Y); }
    else if (groom) { limb(x1, by - 1, x1 - 1, by - 6, 3, 3, C.base); limb(x1 - 1, by - 6, x1 - 5 + rub, by - 3, 3, 2, C.back); claws(Math.round(x1 - 6 + rub), Math.round(by - 3), 0, 2); }
    else arm(x1, by, 3, x1 + 2, false);
  }, C.rim), ax: 19, ay: 6 };
}
// Contra el tronco: abrazado, una garra por vez. Hace caca igual, al pie, meneándose.
function trunk(c, s, t, baby) {
  const poo = c.s === 'poo', p = (s.climbed = (s.climbed ?? 0) + Math.abs(s.vz) * s.dt * 32) / 8, wag = poo ? Math.round(Math.sin(t * 3)) : 0, shut = blink(s, t, 3, 8);
  const st = k => { const f = frac(p + k * 0.5); return f < 0.7 ? 1.6 - f * 4.6 : -1.6 + (f - 0.7) * 10.7; };
  const key = [Math.round(st(0) * 2), Math.round(st(1) * 2), wag, shut ? 1 : 0, baby ? 1 : 0].join();
  return { img: bake(s, key, 26, 34, () => {
    const arm = (y, k, d, far) => { const Y = Math.round(y - st(k) + d); limb(12, y, 16, (y + Y) / 2, 3, 3, far ? C.far : C.base); limb(16, (y + Y) / 2, 20, Y, 3, 2, far ? C.far : C.back); claws(20, Y, 2, 0); };
    arm(14, 1, -5, true); arm(25, 0, -1, true);
    if (baby) kid(15, 19, shut);
    flesh([[10 + wag * 0.5, 26, 4.2], [10, 20, 4.5], [11, 14, 3.5]], { base: C.base, back: C.back, belly: C.belly }, { fur: FUR });
    green([[7, 18], [6, 21], [7, 24], [9, 15], [8, 27]]);
    face(13, 9, 1, shut);
    arm(15, 0, -6, false); arm(26, 1, 0, false);
  }, C.rim), ax: 21, ay: 30 };
}
// En el suelo: panza a tierra, estira un brazo, se engancha y tira.
function crawl(c, s, t, baby) {
  const moving = s.v > 0.004, p = s.dist * 32 / 6, shut = blink(s, t, 3, 8), st = k => (moving ? Math.sin((p + k * 0.5) * Math.PI * 2) * 2.4 : k ? 1 : -1), hump = moving ? Math.round(Math.sin(p * Math.PI * 4)) * 0.4 : 0;
  const key = [Math.round(st(0)), Math.round(st(1)), Math.round(hump * 3), shut ? 1 : 0, baby ? 1 : 0].join();
  return { img: bake(s, key, 38, 20, () => {
    const G = 17, leg = (x, k, d, far) => { const X = x + d + st(k); limb(x, G - 5, x + d * 0.6, G - 2, 3, 3, far ? C.far : C.base); limb(x + d * 0.6, G - 2, X, G - 1, 3, 2, far ? C.far : C.back); claws(Math.round(X), G - 1, 2, 0); };
    leg(24, 0, 5, true); leg(11, 1, -4, true);
    flesh([[11, G - 5, 3.7], [17, G - 6 - hump, 4.5], [24, G - 5.4, 3.6]], { base: C.base, back: C.back, belly: C.belly }, { fur: FUR });
    green([[12, G - 8], [16, G - 10], [19, G - 9], [22, G - 8], [14, G - 7]]);
    if (baby) kid(16, G - 11.6, shut);
    face(29, G - 6.5, 1, shut);
    leg(24, 1, 6, false); leg(11, 0, -3, false);
  }, C.rim), ax: 18, ay: 17 };
}
export function slothBody(c, s, t) {
  const baby = !!c._kid && !c._kid.gone && c._kid.mom === c;
  if (c.s === 'poo' || c.climb) return trunk(c, s, t, baby);
  return (s.z > 0.25 || c.s === 'hang') && !c.aloft ? hanging(c, s, t, baby) : crawl(c, s, t, baby);
}

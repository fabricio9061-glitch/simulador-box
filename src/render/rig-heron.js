// Garza, armada por partes (cuerpo gris, cuello blanco largo, gorro y cresta negros, pico amarillo, patas largas) y
// movida por lo que hace: parada en la orilla con el cuello en S, mira alrededor y parpadea; al ver una presa se queda dura
// y estira el cuello de golpe; camina despacio levantando bien las patas; traga con la cabeza para arriba; vuela con
// aletazos lentos, el cuello recogido y las patas estiradas para atrás; duerme encogida arriba del árbol.
import { R, px, line, bake, now, blink, flap, stepOn, foot } from './rig-kit.js?v=246';

const G = '#8e98a4', GD = '#6a737f', GL = '#b4bcc6', W = '#ecebe4', WS = '#c9c8c0', K = '#232328', Y = '#e2b544', L = '#5e554c', RUST = '#9a6a4e';

function body(x, y, young) {
  R(x, y + 1, 10, 4, G); R(x + 1, y, 8, 1, G); R(x + 2, y + 5, 7, 1, GD);       // cuerpo
  R(x + 1, y + 1, 6, 2, GD); R(x, y + 3, 3, 1, GL);                             // el ala plegada, las plumas largas de la espalda
  if (!young) { R(x + 6, y + 4, 4, 1, K); R(x + 8, y + 1, 2, 3, RUST); }       // el costado negro y el hombro rojizo
  R(x - 2, y + 3, 3, 2, GD);                                                    // cola corta
}
function head(x, y, shut, young, crest) {
  R(x, y, 4, 3, W); R(x, y, 4, 1, young ? GD : K);                              // cabeza blanca, gorro negro
  if (crest && !young) { px(x - 1, y + 1, K); px(x - 2, y + 2, K); }            // la cresta
  px(x + 2, y + 1, shut ? W : K);
  R(x + 4, y + 1, 4, 1, Y); px(x + 4, y + 2, Y);                                // pico largo
}
function legs(x, y, a, b, len) {
  line(x, y, x + a, y + len, L); line(x + 3, y, x + 3 + b, y + len, L);
}

export function heronDraw(c, s, t) {
  const young = !!c.young, fly = c.s === 'fly' || c.s === 'home' || (s.z > 0.3 && c.s !== 'roost' && c.s !== 'nest');
  const closed = blink(s, t, 2, 7);
  if (fly) {
    const w = flap(s, 1.6, 6), up = Math.round(w * 4);
    const key = `f${up}${young ? 1 : 0}`;
    const img = bake(s, key, 28, 22, () => {
      const by = 10;
      R(7, by, 11, 3, G); R(8, by + 3, 9, 1, GD);                                 // cuerpo estirado
      line(6, by + 2, 0, by + 3, L); line(6, by + 3, 0, by + 4, L);               // patas para atrás
      R(18, by - 1, 3, 3, W); R(18, by - 1, 3, 1, K); px(20, by, K); R(21, by, 4, 1, Y);   // cuello recogido y cabeza
      for (let i = 0; i < 8; i++) { const yy = by - Math.round(up * (i + 1) / 8 * 1.6); R(9 + i, yy - 1, 1, 2 + (i > 5 ? 0 : 1), i > 5 ? K : GD); }   // el ala, la punta negra
    });
    return { img, ax: 13, ay: 14 };
  }
  if (c.s === 'roost' || c.s === 'nest') {                                     // encogida arriba del árbol
    const key = `r${closed ? 1 : 0}${young ? 1 : 0}${c.s === 'nest' ? 1 : 0}`;
    const img = bake(s, key, 20, 16, () => {
      if (c.s === 'nest' && !young) { R(2, 12, 14, 3, '#6a4a2a'); R(3, 11, 12, 1, '#8a6a42'); }   // el nido de ramitas
      if (young) { R(5, 7, 8, 5, GL); R(6, 6, 6, 1, GL); head(10, 3, closed, true, false); R(10, 2, 3, 1, GL); return; }   // pichón plumoso
      body(4, 6, false); R(12, 5, 3, 3, W); head(12, 2, closed, false, true);
      R(7, 12, 1, 2, L); R(10, 12, 1, 2, L);
    });
    return { img, ax: 9, ay: 14 };
  }
  const stir = c.s === 'stir', bait = c.s === 'bait', strike = c.s === 'strike', eat = c.s === 'eat', walk = c.s === 'walk' && s.v > 0.002;
  let la = 0, lb = 0, lift = 0;
  if (stir) { la = Math.round(Math.sin(t * 13 + s.q * 5) * 2) + 2; lift = Math.sin(t * 13) > 0.3 ? 1 : 0; }   // la pata que tiembla en el barro
  if (walk) { stepOn(s, 6, 1.2); const f1 = foot(s.ph, 0, 0.6, 4, 2), f2 = foot(s.ph, 0.5, 0.6, 4, 2); la = Math.round(f1[0]); lb = Math.round(f2[0]); lift = Math.round(Math.max(f1[1], f2[1])); }
  const watch = stir || bait;
  const look = !strike && !eat && !watch && now(s, 'look', t, 3, 9, 1.2) >= 0, preen = !strike && !eat && !walk && !watch && now(s, 'preen', t, 10, 24, 1.6) >= 0;
  const gulp = eat && Math.sin(t * 7 + s.q * 5) > 0.2 ? 1 : 0;
  const key = `w${watch ? 1 : 0}${strike ? 1 : 0}${eat ? 1 : 0}${gulp}${look ? 1 : 0}${preen ? 1 : 0}${closed ? 1 : 0}${la},${lb},${lift}${young ? 1 : 0}`;
  const img = bake(s, key, 28, 28, () => {
    const bx = 5, by = 11;
    legs(bx + 4, by + 6, la, lb, 10 - lift);
    body(bx, by, young);
    if (strike) {                                                              // el cuello estirado de golpe hacia adelante y abajo
      line(bx + 9, by + 1, bx + 15, by + 6, W, 2); R(bx + 15, by + 6, 3, 2, W); px(bx + 16, by + 6, K); R(bx + 18, by + 7, 5, 1, Y);
      return;
    }
    if (watch) {                                                                // inclinada, mirando el agua
      line(bx + 9, by + 1, bx + 12, by - 1, W, 2); line(bx + 12, by - 1, bx + 13, by - 4, W, 2); R(bx + 12, by - 5, 4, 3, W); R(bx + 12, by - 5, 4, 1, K); px(bx + 14, by - 4, closed ? W : K);
      line(bx + 16, by - 3, bx + 19, by - 1, Y); px(bx + 11, by - 4, K); return;
    }
    if (preen) { line(bx + 8, by + 1, bx + 9, by - 3, W, 2); R(bx + 5, by - 1, 4, 3, W); R(bx + 5, by - 1, 4, 1, K); R(bx + 4, by + 1, 2, 1, Y); return; }   // se acicala el lomo
    // cuello en S: sube, se curva hacia atrás y la cabeza va adelante
    const hy = eat ? by - 10 : by - 9;
    line(bx + 9, by + 1, bx + 11, by - 2, W, 2); line(bx + 11, by - 2, bx + 10, by - 5, W, 2); line(bx + 10, by - 5, bx + 11, hy + 2, W, 2);
    px(bx + 10, by - 3, WS); px(bx + 11, by, WS);
    if (gulp) R(bx + 10, by - 6, 2, 2, WS);                                     // traga: se le ve bajar por el cuello
    if (look) { R(bx + 8, hy, 4, 3, W); R(bx + 8, hy, 4, 1, K); px(bx + 9, hy + 1, closed ? W : K); R(bx + 4, hy + 1, 4, 1, Y); px(bx + 12, hy + 1, K); }   // mira para atrás
    else head(bx + 11, hy, closed, young, true);
  });
  return { img, ax: 11, ay: 27 };
}

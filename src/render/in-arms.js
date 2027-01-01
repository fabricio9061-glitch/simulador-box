// Una persona viva en los brazos de otra (world/carry.js), dibujada con su propia cara, pelo, piel y ropa: vale para la gente y para cada raza.
// · how 'lay': cruzada, boca arriba, con las rodillas dobladas sobre el brazo y una mano colgando. Así se lleva a un herido.
// · how 'hug': a upa, derecho contra el pecho y con las piernas colgando. Así se alza a un chico.
// Las piezas (telas, cabezas, manos) son las de rig-human.js, que las presta al armar. H: { look, sex, young, old, seed, how, awake, key }.
import { R } from './rig-kit.js?v=893';

export function heldBody({ pal, styleOf, face, taper, hand, armTo }) {
  const legsOf = o => (o.look?.race === 'dwarf' ? 4 : o.look?.race === 'neander' ? 5 : o.look?.race === 'orc' || o.look?.race === 'elf' ? 7 : 6);
  // near: de costado se lo ve más corto. x: dónde empieza la cabeza; y: la fila más baja del cuerpo. Devuelve dónde van las manos del que lo lleva.
  function lay(H, x, y, near = 0) {
    const P = pal(H.look, H), st = styleOf(H), kid = H.young, S = P.shirt, F = H.sex === 'F', t0 = x + (kid ? 7 : 8), tl = kid ? 5 : near ? 5 : 7, th = kid ? 4 : 5 + (H.look?.race === 'orc' || H.look?.race === 'dwarf' || H.look?.race === 'neander' ? 1 : 0), L = kid ? 4 : legsOf(H) - near, top = y - th + 1, l0 = t0 + tl;
    if (F && st.hair !== 'bun' && H.look?.race !== 'alien') { R(x - 1, y - 1, 3, 5, P.hair[2]); R(x, y + 1, 3, 4, P.hair[1]); R(x - 1, y, 1, 3, P.hair[3]); }   // el pelo, que cuelga
    for (const far of [1, 0]) {                                            // el muslo sube hasta la rodilla y la pierna cuelga
      const kx = l0 + L * 0.72 + far, ky = y - L * 0.62 - far, ax = kx + 1.6 - far * 0.4, ay = ky + L * 0.95;
      taper(l0 - 1, y - 1.5 - far, kx, ky, 3, 3, P.pantsC, far ? -1 : 0); taper(kx, ky, ax, ay, 3, 2, P.pantsC, far ? -1 : 0);
      const bx = Math.round(ax) - 1, by = Math.round(ay), c = far ? 1 : 0; R(bx, by, 3, 2, P.boot[3 - c]); R(bx + 2, by - 1, 2, 2, P.boot[4 - c]); R(bx, by + 2, 3, 1, P.boot[1]);
    }
    for (let i = 0; i < tl; i++) { const y0 = top + (i === 0 ? 1 : 0); for (let j = y0; j <= y; j++) R(t0 + i, j, 1, 1, S[j === y0 ? 4 : j === y ? 1 : j === y - 1 ? 2 : 3]); }
    if (F && !kid) taper(l0, y - 1.5, l0 + L * 0.5, y - 1.5 - L * 0.4, 3, 3, P.shirtC);   // la pollera, hasta medio muslo
    R(l0 - 1, top + 1, 1, th - 1, P.belt[3]);
    face(P, st, { ...H, helm: null, crown: 0 }, 'side', x, y, { turn: true, bl: !H.awake });
    const hx = t0 + 2, hy = y + (kid ? 3 : 5); taper(t0 + 1.5, top + 2, hx, y, 2, 2, P.shirtC); taper(hx, y, hx + 0.5, hy, 2, 1.5, P.skinC); hand(P, hx + 1, hy + 1);   // el brazo que cuelga
    return [[t0 + 3, y + 1], [l0 + 2, y + 1]];
  }
  // A upa: x, y es dónde va su cabeza. view: cómo se lo ve a él ('side' mira a la derecha; flip, a la izquierda).
  function hug(H, x, y, view, flip) {
    const P = pal(H.look, H), st = styleOf(H), S = P.shirt, bx = x + 2, by = y + 8;
    for (const i of [0, 1]) { const lx = bx + i * 3, d = i ? 0 : -1; R(lx, by + 5, 2, 4, P.pants[3 + d]); R(lx, by + 8, 3, 2, P.boot[3 + d]); R(lx, by + 10, 3, 1, P.boot[1]); }
    for (let j = 0; j < 6; j++) { R(bx, by + j, 5, 1, S[j === 0 ? 4 : j === 5 ? 2 : 3]); R(bx + (flip ? 4 : 0), by + j, 1, 1, S[2]); }
    face(P, st, { ...H, helm: null, crown: 0 }, view, x, y, { flip, bl: !H.awake });
    return [bx + 2, by + 5];
  }
  return {
    side(H, P, B, shX, shY) {
      if (H.how === 'hug') { const [a, b] = hug(H, shX + 1, shY - 6, 'side', true); armTo(P, B, shX, shY + 1, a, b + 1); armTo(P, B, shX, shY + 1, a + 1, b - 3); return; }
      const at = lay(H, shX + (H.young ? 0 : 1), shY + 8, 1); hand(P, at[1][0] + 1, at[1][1] + 1); armTo(P, B, shX, shY + 1, at[0][0], at[0][1] + 1);
    },
    // De frente va delante del cuerpo; de espaldas (back) se dibuja antes, y asoman la cabeza y las piernas.
    front(H, P, B, cx, top, back) {
      if (H.how === 'hug') { const [a, b] = hug(H, back ? cx + 1 : cx - 1, top - 5, back ? 'down' : 'up', false); if (!back) { R(a - 4, b, 6, 2, P.shirt[3]); R(a - 4, b + 1, 6, 1, P.shirt[2]); R(a + 1, b, 2, 2, P.skin[4]); } return; }
      const at = lay(H, cx - (H.young ? 9 : 12), top + 9); if (back) return;
      for (const [a, b] of at) { R(a - 1, b, 4, 2, P.shirt[3]); R(a - 1, b + 1, 4, 1, P.shirt[2]); hand(P, a + 3, b + 1); }
    },
  };
}

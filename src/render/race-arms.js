// Las armas propias de cada raza (world/arena.js): el garrote del orco, el martillo y la ballesta del enano, las hojas curvas y la guja del elfo.
// rig-human.js las dibuja en la mano. Tres vistas: act (peleando), hold (caminando, de costado) y front (de frente o de espaldas).
import { R, line } from './rig-kit.js?v=717';

export function raceArms({ ramp, armTo, hand, shaft, swingAt }) {
  const WOOD = ramp('#7a4e2c'), STEEL = ramp('#aeb5c0'), DARK = ramp('#5d6472'), GOLD = ramp('#e8b94a'), BONE = ramp('#e6dcc0'), LEAF = ramp('#bfe3d0'), VINE = ramp('#5e8a4a'), px = Math.round;
  // El garrote: finito en la mano y grueso en la punta, con dientes de hueso clavados.
  const club = (x, y, a) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    line(...at(-3, 0), ...at(5, 0), WOOD[2], 2); line(...at(5, 0), ...at(9, 0), WOOD[2], 3); line(...at(8, 0), ...at(13, 0), WOOD[1], 5); line(...at(8, -0.6), ...at(12.5, -0.6), WOOD[3], 3); line(...at(5, -0.8), ...at(12, -1.2), WOOD[4], 1);
    for (const [u, v] of [[8.5, 3], [11.5, 3.4], [9, -3], [12, -3.2], [14.5, 0]]) { const [p, q] = at(u, v); R(px(p), px(q), 1, 1, BONE[5]); const [m, n] = at(u - (v ? 0 : 1), v * 0.7); R(px(m), px(n), 1, 1, BONE[3]); }
  };
  // El martillo de guerra: una cabeza maciza de acero con aros de oro.
  const maul = (x, y, a) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; shaft(...at(-4, 0), ...at(9, 0));
    line(...at(10, -4.4), ...at(10, 4.4), DARK[1], 6); line(...at(10, -3.6), ...at(10, 3.6), STEEL[2], 4); line(...at(11, -3.6), ...at(11, 3.2), STEEL[4], 1); for (const v of [-3.4, 3.4]) line(...at(8.6, v), ...at(11.6, v), GOLD[3], 1); line(...at(8.4, 0), ...at(12.4, 0), GOLD[4], 1);
  };
  // La hoja curva de los elfos: fina, con el lomo verde y la punta para arriba.
  const blade = (x, y, a, dim = 0) => {
    let X = x, Y = y, b = a; for (let k = 0; k < 11; k++) { b -= 0.075; const nx = X + Math.cos(b), ny = Y + Math.sin(b); if (k > 1) { R(px(nx), px(ny), k < 9 ? 2 : 1, 1, LEAF[4 - dim]); R(px(nx), px(ny) + 1, 1, 1, LEAF[1]); if (k % 3 === 2) R(px(nx), px(ny), 1, 1, LEAF[5 - dim]); } X = nx; Y = ny; }
    const c = Math.cos(a), s = Math.sin(a); line(x - c * 3, y - s * 3, x + c, y + s, VINE[2 - dim], 2); R(px(x + c * 1.6 - s), px(y + s * 1.6 + c), 2, 1, GOLD[4 - dim]);
  };
  // La guja: una hoja de cuchillo larga en la punta de un palo.
  const glaive = (x, y, a, fwd = 11, back = 9) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v]; line(...at(-back, 0), ...at(fwd, 0), WOOD[3], 1); line(...at(-back, 0), ...at(1 - back, 0), GOLD[3], 2); line(...at(fwd - 1, 0), ...at(fwd, 0), VINE[3], 2);
    for (let k = 0; k <= 7; k++) { const v = -(k * k) * 0.055, w = k < 5 ? 1.4 : k < 7 ? 0.8 : 0; line(...at(fwd + 1 + k, v), ...at(fwd + 1 + k, v + w), LEAF[k < 5 ? 3 : 4], 1); R(...at(fwd + 1 + k, v + w).map(px), 1, 1, LEAF[5]); }
  };
  // La ballesta: la caja de madera, los brazos de acero y la cuerda. pull: cuánto está tirada la cuerda, de 0 a 1; bolt: si tiene el virote puesto.
  const cross = (x, y, a, pull, bolt) => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    line(...at(-6, 1), ...at(8, 0), WOOD[1], 3); line(...at(-6, 0.4), ...at(8, -0.4), WOOD[4], 1); line(...at(-7, 0), ...at(-6, 3), WOOD[2], 2);
    for (const v of [-1, 1]) { line(...at(8, 0), ...at(7, 3 * v), STEEL[3], 2); line(...at(7, 3 * v), ...at(5, 5 * v), STEEL[v < 0 ? 5 : 2], 1); line(...at(5, 5 * v), ...at(5 - pull * 5, 0), '#f2ead6', 1); } R(...at(8, 0).map(px), 1, 1, GOLD[4]);
    if (bolt) { line(...at(1, -1), ...at(10, -1), WOOD[4], 1); line(...at(10, -1), ...at(11, -1), STEEL[5], 1); }
  };
  const grip = (P, B, shX, shY, a, k = 0.8) => [shX + 1 + Math.cos(a) * B.arm * k, shY + 2 + Math.sin(a) * B.arm * k];
  const both = (draw, high) => (P, B, shX, shY, work) => { const a = swingAt(work, high), [gx, gy] = grip(P, B, shX, shY, a); armTo(P, B, shX, shY + 1, gx - Math.cos(a), gy - Math.sin(a), -1); draw(gx, gy, a); armTo(P, B, shX, shY + 1, gx + Math.cos(a) * 2, gy + Math.sin(a) * 2); hand(P, gx, gy); };
  const act = {
    club: both(club, 2.4), maul: both(maul, 2.4),
    // Las dos hojas van cruzadas: baja una mientras la otra tapa, y vuelve con la segunda.
    blades(P, B, shX, shY, work) { const a = swingAt(work, 2.2), b = work < 0.3 ? 0.1 - work * 3 : work < 0.8 ? -0.8 : -0.8 + (work - 0.8) * 4.5, g = grip(P, B, shX, shY, b, 0.7), h = grip(P, B, shX, shY, a, 0.85); armTo(P, B, shX, shY + 1, ...g, -1); blade(...g, b - 0.5, 1); blade(...h, a); armTo(P, B, shX, shY + 1, ...h); },
    // Barre de arriba para abajo con todo el largo del palo.
    glaive(P, B, shX, shY, work) { const a = Math.min(0.5, swingAt(work, 1.7) - 0.1), gx = shX + 4, gy = shY + 4, c = Math.cos(a), s = Math.sin(a); armTo(P, B, shX, shY + 1, gx - c * 4, gy - s * 4, -1); glaive(gx, gy, a); armTo(P, B, shX, shY + 1, gx + c * 2, gy + s * 2); },
    crossbow(P, B, shX, shY, work) { const loose = work >= 0.8, x = shX + 6 - (loose ? 1 : 0); armTo(P, B, shX, shY + 1, x + 3, shY + 2, -1); cross(x, shY + 1, loose ? -0.12 : 0, loose ? 0 : 1, !loose); armTo(P, B, shX, shY + 1, x - 3, shY + 3); },
    // La vuelve a cargar: la apoya en el piso y tira de la cuerda con las dos manos.
    crank(P, B, shX, shY, work) { const u = Math.min(1, work * 1.25), x = shX + 6, y = B.ank - 9, h = y + 5 - u * 6; cross(x, y, Math.PI / 2, u, false); armTo(P, B, shX, shY + 1, x - 2, Math.min(h, shY + B.arm + 1), -1); armTo(P, B, shX, shY + 1, x + 1, Math.min(h, shY + B.arm + 1)); },
  };
  return {
    has: a => a in act, act,
    wield(kind, x, y, a) { if (kind === 'blades') blade(x, y, a); else if (kind === 'crossbow') cross(x, y, a, 0, false); else if (kind === 'glaive') glaive(x, y, a, 9, 9); else (kind === 'maul' ? maul : club)(x, y, a); },   // en una sola mano, forcejeando
    hold(kind, P, B, shX, shY, sw = 0) {
      const x = shX + 4 + sw * 0.5, y = shY + 5;
      if (kind === 'blades') { armTo(P, B, shX, shY + 1, x + 1, y - 1, -1); blade(x + 1, y - 1, -0.5, 1); blade(x, y + 1, -0.2); armTo(P, B, shX, shY + 1, x, y + 1); return; }
      if (kind === 'crossbow') { cross(x + 1, y, 0.35, 1, true); armTo(P, B, shX, shY + 1, x, y + 1); return; }
      const a = kind === 'glaive' ? -1.45 : -0.85; (kind === 'club' ? club : kind === 'maul' ? maul : glaive)(x + (kind === 'glaive' ? 1 : 0), y, a, 13, 9); armTo(P, B, shX, shY + 1, x, y);
    },
    front(kind, P, x0, x1, y, back) {                                      // x0, x1: las dos manos
      if (kind === 'blades') { blade(x1, y, -1.1); blade(x0, y, -1.35, 1); hand(P, x1 + 1, y); hand(P, x0 + 1, y); return; }
      if (kind === 'crossbow') { if (!back) { const m = (x0 + x1) / 2; cross(m, y - 2, -Math.PI / 2 + 0.35, 1, false); hand(P, m, y); } return; }
      (kind === 'club' ? club : kind === 'maul' ? maul : glaive)(x1, y, -Math.PI / 2 + (kind === 'glaive' ? 0 : 0.18), 13, 7); hand(P, x1 + 1, y);
    },
  };
}

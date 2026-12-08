// Yacaré: armado como las demás criaturas (rig-kit.js), movido por lo que hace.
// · flotando o acechando: del agua asoman solo los ojos, la nariz y las escamas del lomo; la cola ondula despacio;
// · en tierra camina con las patas abiertas a los costados, de a pares cruzados, y la cola se arrastra meciéndose;
// · tomando sol: echado, con la boca abierta (así se refresca), y de a ratos la cierra;
// · al atacar abre la boca de golpe; comiendo, la abre y la cierra sacudiendo la cabeza.
import { CAIMAN2 } from './critter-art.js';
import { C, frac, q, R, warp, bake, blink } from './rig-kit.js';

const CW = 44, CH = 13, OX = 2, OY = 1;
export function caimanDraw(c, s, t, o) {
  const wet = !!o?.wet, v = s.v ?? 0, moving = v > 0.003;
  const gape = c.s === 'lunge' || (c.s === 'bask' && Math.sin(t * 0.22 + s.q * 6) > -0.35) || (c.s === 'eat' && Math.sin(t * 5 + s.q * 3) > 0.2);
  const sway = q(moving ? Math.sin(t * (wet ? 2.4 : 4.5) + s.q * 4) : Math.sin(t * 0.5 + s.q * 3) * 0.35, 2);
  const step = moving && !wet ? (frac(t * 1.4 + s.q) < 0.5 ? 0 : 1) : 0;   // patas cruzadas: delantera izquierda con trasera derecha
  const shut = blink(s, t, 3, 10);
  const key = `${wet ? 1 : 0}${gape ? 1 : 0}${sway}${step}${shut ? 1 : 0}${c.s === 'bask' ? 1 : 0}`;
  const img = bake(s, key, CW, CH, () => {
    const ox = OX, oy = OY;
    if (!wet) {                                                          // las patas, abiertas a los costados (lejos: más oscuras)
      const leg = (x, up, near) => { R(ox + x, oy + 7 + (up ? -1 : 0), 3, 2, near ? C[5] : C[4]); R(ox + x - 1, oy + 8 + (up ? -1 : 0), 1, 1, C.k); R(ox + x + (near ? 2 : -1), oy + 9, 2, 1, C.k); };
      if (c.s === 'bask' || !moving) { leg(14, false, true); leg(27, false, true); }
      else { leg(14 + step, step === 0, true); leg(27 - step, step === 1, true); leg(16 - step, step === 1, false); leg(29 + step, step === 0, false); }
    }
    const rows = gape ? CAIMAN2.g : CAIMAN2.a;
    warp(rows, ox, oy, i => (i < 16 ? Math.round(sway * ((16 - i) / 16) ** 1.4 * 2.2) : 0), shut ? { y: '4' } : null);
  });
  return wet ? { img, ax: OX + 22, ay: OY + 5, water: true } : { img, ax: OX + 22, ay: OY + 9 };
}

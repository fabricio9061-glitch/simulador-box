// Yacaré: armado como las demás criaturas (rig-kit.js), movido por lo que hace.
// · flotando o acechando: del agua asoman solo los ojos, la nariz y los escudos del lomo (el resto se ve oscuro, bajo el
//   agua, con la cola que ondula); acechando, solo los ojos;
// · en tierra camina con las patas abiertas a los costados, de a pares cruzados, y la cola se arrastra meciéndose;
// · tomando sol: echado, con la boca abierta (así se refresca), y de a ratos la cierra;
// · al atacar abre la boca de golpe; comiendo, la abre y la cierra sacudiendo la cabeza.
import { CAIMAN2 } from './critter-art.js';
import { frac, q, warp, bake, blink } from './rig-kit.js';

const CW = 44, CH = 12, OX = 2, OY = 0;
export function caimanDraw(c, s, t, o) {
  const wet = !!o?.wet, v = s.v ?? 0, moving = v > 0.003;
  const gape = c.s === 'lunge' || (c.s === 'bask' && Math.sin(t * 0.18 + s.q * 6) > 0.55) || (c.s === 'eat' && Math.sin(t * 5 + s.q * 3) > 0.2);
  const sway = q(moving ? Math.sin(t * (wet ? 2.4 : 4.5) + s.q * 4) : Math.sin(t * 0.5 + s.q * 3) * 0.35, 2);
  const step = moving && !wet ? (frac(t * 1.4 + s.q) < 0.5 ? 0 : 1) : -1;   // patas cruzadas: delantera de un lado con trasera del otro
  const shut = blink(s, t, 3, 10);
  const key = `${wet ? 1 : 0}${gape ? 1 : 0}${sway}${step}${shut ? 1 : 0}`;
  const img = bake(s, key, CW, CH, () => {
    const rows = wet ? (gape ? CAIMAN2.gs : CAIMAN2.s) : gape ? CAIMAN2.g : step < 0 ? CAIMAN2.a : step ? CAIMAN2.w1 : CAIMAN2.w0;
    warp(rows, OX, OY, i => (i < 14 ? Math.round(sway * ((14 - i) / 14) ** 1.4 * 2.2) : 0), shut ? { y: '4' } : null);   // la cola se mece
  });
  return wet ? { img, ax: OX + 20, ay: OY + 4, water: true, nose: OX + 39 } : { img, ax: OX + 20, ay: OY + 10 };   // en el agua: la línea del agua pasa por debajo de la fila 3
}

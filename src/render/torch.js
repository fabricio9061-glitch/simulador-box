// La antorcha del que está de guardia de noche: el palo en la mano libre, la llama que titila y la luz que echa alrededor.
import { hourOf } from '../core/calendar.js?v=755';
import { lookoutAt } from '../world/lookout.js?v=755';
import { torchOf } from '../world/watch.js?v=755';

const FLAMES = [                                                          // cuatro cuadros; o: borde, n: naranja, y: amarillo, w: el centro
  ['..o..', '.on..', '.nyo.', 'onyn.', '.nwn.', '..n..'],
  ['...o.', '..no.', '.oyn.', '.nyno', '.nwn.', '..n..'],
  ['.o...', '..n..', '.nyo.', '.nyn.', 'onwn.', '..n..'],
  ['..o..', '..no.', 'oyn..', '.nyno', '.nwn.', '..n..'],
];
const COL = { o: '#c8431c', n: '#f0832a', y: '#ffc94a', w: '#fff0b0' };
const spots = new Map();                                                  // dónde se dibujó cada una (el que camina va entre un tick y el otro)

export const towerLit = tick => { const h = hourOf(tick); return h >= 19.3 || h < 5.8; };   // la del que mira desde la torre de vigía
export const hasTorch = (w, e, tick) => torchOf(w, e, hourOf(tick));
// (cx, by): los pies; s: lo que mide un punto del cuerpo; k: 1 de cerca, 0,5 de lejos.
export function drawTorch(ctx, e, p, cx, by, s, k, ms, up) {
  spots.set(e, { x: p.x, y: p.y, at: ms });
  const f = p.face < 0 ? -1 : 1, side = p.dir === 'side', u = Math.max(1, s * k), sway = up ? Math.round(Math.sin(ms / 90) * 2) : 0;
  const x = Math.round(cx + (side ? f * 7 : -f * 8) * s * k * 2 / 2 + sway * u), y = Math.round(by - (up ? 15 : 11) * s * k);
  ctx.fillStyle = '#3b2413'; ctx.fillRect(x - u, y - 5 * u, 3 * u, 8 * u);
  ctx.fillStyle = '#8a5a2e'; ctx.fillRect(x, y - 5 * u, u, 7 * u);
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(x - u, y - 6 * u, 3 * u, 2 * u);   // la tela con resina
  const F = FLAMES[Math.floor(ms / 110 + e * 1.7) % 4];
  for (let j = 0; j < F.length; j++) for (let i = 0; i < 5; i++) { const c = COL[F[j][i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x + (i - 2) * u, y + (j - 12) * u, u, u); } }
}
// Dónde hay una prendida ahora: { x, y, k } en casillas; k titila.
export function* torchLights(w, tick, ms) {
  const h = hourOf(tick); if (h < 19 && h > 6) { spots.clear(); return; }
  if (towerLit(tick)) for (const e of w.query('Structure', 'Position')) if (w.get(e, 'Structure').kind === 'lookout') { const g = lookoutAt(w, e); if (g != null && w.get(g, 'Brain').inside) { const p = w.get(e, 'Position'); yield { x: p.x + 0.2, y: p.y - 2, k: 1.15 + Math.sin(ms / 83 + e) * 0.05 }; } }
  for (const e of w.query('Soldier', 'Brain', 'Position')) {
    if (!torchOf(w, e, h)) continue;
    const s = spots.get(e), p = s && Math.abs(ms - s.at) < 120 ? s : w.get(e, 'Position');
    yield { x: p.x, y: p.y - 0.5, k: 1 + Math.sin(ms / 83 + e) * 0.05 + Math.sin(ms / 210 + e * 3) * 0.04 };
  }
}

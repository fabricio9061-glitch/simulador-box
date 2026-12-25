// La cría del mono en el lomo de la madre (la madre deja en c.carry dónde y con qué ángulo va: primate.js).
import { px, R, voval, line } from './body.js?v=342';
import { bake, blink } from './rig-kit.js?v=342';

// La cría (de pocos meses) prendida del lomo de la madre: panza contra el pelo, brazos y piernas abrazando, la cola
// enroscada en la base de la cola de la madre. Va echada a lo largo de la columna de ella (el dibujo se gira con ese
// ángulo); levanta la cabeza para mirar lo que mira la madre, se aplasta cuando ella corre o salta y duerme cuando ella
// duerme. El ancla es la panza: el punto que toca el lomo.
const B_COL = { base: '#96683f', back: '#6e4a30', belly: '#b89468', face: '#f0d4ae', faceD: '#b48860', paw: '#6a4630', rim: '#2e2014' };
export function monkeyBaby(c, s, t) {
  const m = c.mom?.carry ?? {}, sleep = m.sleep || c.s === 'sleep', flat = m.run;
  const lift = sleep || flat ? 0 : s.att ? 1 : Math.sin(t * 0.7 + s.q * 9) > 0.6 ? 1 : 0;   // asoma la cabeza
  const look = sleep ? 0 : s.att ? (s.att.behind ? -1 : 1) : 0;
  const br = Math.sin(t * (sleep ? 2 : 3.2) + s.q * 4) > 0.5 ? 1 : 0, sw = Math.round(Math.sin(t * 1.6 + s.q * 5));
  const shut = sleep || blink(s, t, 1.5, 4);
  const key = `${lift}${look}${br}${sw}${shut ? 1 : 0}${flat ? 1 : 0}`;
  const img = bake(s, key, 14, 10, () => {
    const C = B_COL, by = 6 - br * 0.4;
    for (let k = 0; k < 5; k++) px(Math.round(2 - k * 0.5 + (k > 2 ? sw : 0)), Math.round(by + (k < 3 ? k * 0.5 : 2 - (k - 3))), C.back);   // la cola enroscada atrás
    voval(6, by, 3.6, flat ? 1.6 : 2, C.base);                              // el cuerpito echado
    R(4, Math.round(by - 2), 4, 1, C.back);                                // el lomo, más oscuro
    R(5, Math.round(by + 1), 3, 1, C.belly);
    line(4, Math.round(by + 1), 3, Math.round(by + 3), C.paw);            // la pierna que abraza
    line(8, Math.round(by + 1), 9, Math.round(by + 3), C.paw);            // el brazo que se agarra
    const hx = 10.2 + (look < 0 ? -0.6 : 0), hy = by - 1.2 - lift * 1.4 + (flat ? 0.8 : 0);
    voval(hx, hy, 2.1, 1.9, C.base);                                        // la cabeza
    px(Math.round(hx - 1.2), Math.round(hy - 0.4), C.faceD);              // la oreja
    const fx = hx + (look < 0 ? -0.4 : 0.8), fy = hy + 0.4;
    voval(fx, fy, 1.2, 1.1, C.face);                                        // la carita clara
    if (shut) R(Math.round(fx - 0.3), Math.round(fy - 0.5), 2, 1, C.faceD);
    else px(Math.round(fx + (look < 0 ? -0.4 : 0.3)), Math.round(fy - 0.5), '#141018');
  }, B_COL.rim);
  return { img, ax: 6, ay: 9 };
}

// La cría del oso hormiguero en el lomo de la madre (la madre deja en c.carry dónde y con qué ángulo va: bodies.js).
import { px, voval, line } from './body.js?v=345';
import { bake, blink } from './rig-kit.js?v=345';

// Va despierta y prendida: panza contra el pelo, una mano y una pata abrazando el costado de la madre, la cola peluda
// caída sobre el anca y el hocico en tubo apuntando adelante. Con cada paso de la madre se mece un poco. Levanta la cabeza
// para mirar lo que mira ella, y cuando ella duerme se afloja, baja el hocico y cierra los ojos.
// El ancla es la panza: el punto que toca el lomo.
const COL = { base: '#b8a68e', back: '#8e7c68', belly: '#a08e78', dark: '#2c2426', white: '#e2d8c6', muzzle: '#a89680', fur: '#8a7864', rim: '#3e352c' };
export function anteaterBaby(c, s, t) {
  const m = c.mom?.carry ?? {}, sleep = m.sleep || c.s === 'sleep', gait = sleep ? 0 : m.walk ? Math.sin((m.ph ?? 0) * Math.PI * 2) : 0;
  const up = sleep ? 0 : s.att ? 1 : Math.sin(t * 0.6 + s.q * 9) > 0.65 ? 1 : 0;   // asoma la cabeza
  const rock = Math.round(gait), br = Math.sin(t * (sleep ? 1.6 : 2.6) + s.q * 4) > 0.5 ? 1 : 0, shut = sleep || blink(s, t, 2, 5);
  const key = `${up}${rock}${br}${shut ? 1 : 0}${sleep ? 1 : 0}`;
  const img = bake(s, key, 20, 12, () => {
    const C = COL, by = 7 - br * 0.3, hx = 11.6 + (sleep ? 0.4 : 0), hy = by - 0.9 - up * 1.1 + (sleep ? 1 : 0) + rock * 0.3;
    for (let k = 0; k < 4; k++) voval(4.6 - k * 0.9, by + 0.2 + k * k * 0.16 - rock * k * 0.15, 1.2, 1.3 - Math.abs(k - 1.5) * 0.12, C.fur);   // la cola, caída sobre el anca de la madre
    voval(7.6, by, 3.4, 1.8, { base: C.base, back: C.base, belly: C.belly }, { seam: true });   // el cuerpito echado
    voval(10.4, by - 0.4 - up * 0.4, 1.5, 1.4, C.base);                    // el cuello
    for (let k = 0; k < 3; k++) px(10 - k, Math.round(by + 0.6 - k * 0.8), C.dark);   // la franja del hombro, como la de la madre
    line(5.4, by + 1, 5 + rock * 0.5, by + 3, C.belly);                    // la pata que abraza
    line(9.6, by + 1, 10 - rock * 0.5, by + 3, C.white);                   // la mano que se agarra
    voval(hx, hy, 1.5, 1.4, C.base, { seam: true });                        // la cabeza
    line(hx + 1, hy + 0.3, hx + 3.8, hy + 0.7 + (sleep ? 1 : -up * 0.5), C.muzzle);   // el hocico en tubo
    px(Math.round(hx + 3.8), Math.round(hy + 0.7 + (sleep ? 1 : -up * 0.5)), C.dark);
    px(Math.round(hx - 1.2), Math.round(hy - 1.4), C.back);                 // la orejita
    px(Math.round(hx + 0.2), Math.round(hy - 0.4), shut ? C.back : '#1a1410');
  }, COL.rim);
  return { img, ax: 7, ay: 9 };
}

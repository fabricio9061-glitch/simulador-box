// La forma del termitero que comparten la simulación (por dónde entran y suben las termitas) y el dibujo (render/plants.js y termites.js).
// La torre se dibuja en 28x36 píxeles; el pie cae en FOOT, dentro de la casilla.
import { hash } from '../core/rng.js';

export const FOOT = 0.78;
// Qué torre es: de 0 a 3, las grandes; más 4, la de una colonia chica, todavía baja; más 8 o 16, abierta de un lado por un cerdo hormiguero.
export const termiteLook = a => Math.floor(hash(a.x, a.y, 733) * 4) + (a.ants < 12 ? 4 : 0) + (a.side ? a.side < 0 ? 8 : 16 : 0);
// Las bocas de cada torre, [x, y]: agujeros chicos y desparejos, a distintas alturas (dos grandes e iguales parecían la puerta y la ventana de
// una casita). Las dos primeras están abajo y la tercera arriba. Por ahí entran y salen las termitas (termites.js).
export const termiteHoles = v => (v %= 8) > 3 ? [[13, 30]] : [[[8, 28], [18, 30], [14, 17], [20, 23], [12, 23]], [[11, 29], [19, 26], [17, 14], [8, 25], [13, 20]], [[8, 26], [17, 30], [15, 15], [20, 26], [12, 21]], [[10, 30], [18, 25], [14, 19], [8, 23], [21, 21]]][v % 4];
// Un punto del dibujo de la torre, en el mapa: [x, y, z].
export const onTower = (a, px, py) => [a.x + 0.5 + (px - 14) / 16, a.y + FOOT + 0.02, Math.max(0, (34 - py) / 16)];

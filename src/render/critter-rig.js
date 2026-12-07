// Animación procedural de las criaturas chicas: como los animales grandes (rig.js), ninguna tiene cuadros dibujados a mano.
// El cuerpo está armado por partes (cabeza, cuerpo, patas, brazos, alas, cola) y cada cuadro sale de lo que la criatura
// está haciendo en el mundo en ese momento:
// · las patas pisan según lo que avanza, así no resbalan (el mono camina en cuatro patas y trepa mano tras mano según lo
//   que sube, el cangrejo mueve las patas de a pares, la tortuga se arrastra empujando con las aletas);
// · las alas baten en un ciclo continuo (más fuerte al subir, planeando al bajar o en círculos), se pliegan en picada;
// · la cola es una cadena con resorte que se queda atrás al arrancar y se balancea sola;
// · la cabeza mira alrededor, parpadean, respiran, se rascan, se acicalan, y cada una con sus propios tiempos al azar:
//   nunca hay dos que hagan lo mismo a la vez.
// critterRig(c, x, y, z, ms) da el cuadro de la criatura (un lienzo con su borde) y dónde apoyarlo; putRig lo dibuja.
import { motion } from './rig-kit.js';
import { monkeyDraw } from './rig-monkey.js';
import { duckDraw, ducklingDraw, owlDraw, raptorDraw, swallowDraw, batDraw } from './rig-birds.js';
import { jaguarDraw, anteaterDraw } from './rig-beasts.js';
import { frogDraw, crabDraw, turtleDraw } from './rig-shore.js';

const DRAW = { monkey: monkeyDraw, duck: (c, s, t) => (c.young ? ducklingDraw : duckDraw)(c, s, t), owl: owlDraw, eagle: raptorDraw, vulture: raptorDraw, swallow: swallowDraw, bat: batDraw, jaguar: jaguarDraw, anteater: anteaterDraw, frog: frogDraw, crab: crabDraw, turtle: turtleDraw };
export const rigged = c => !!DRAW[c.k];

// o: lo que la criatura no sabe de sí misma y el dibujo necesita (night: es de noche; wet: la tortuga está en el agua;
// fps: cuántos cuadros nuevos por segundo, como mucho; pick: la criatura elegida, que va con el borde amarillo).
export function critterRig(c, x, y, z, timeMs, o) {
  const f = DRAW[c.k];
  if (!f) return null;
  const t = timeMs / 1000, s = motion(c, x, y, z, t);
  s.fps = o?.fps ?? 30; s.pick = o?.pick === c;
  return f(c, s, t, o);
}

// Dibuja el cuadro con el punto de apoyo (ax, ay del dibujo) en (x, y) de la pantalla, dado vuelta si mira a la izquierda.
// cut: cuántas filas de abajo no se ven (lo que queda bajo el agua).
export function putRig(ctx, r, x, y, S, face = 1, cut = 0) {
  const img = r.img, w = img.width, h = img.height - cut;
  if (h <= 0) return;
  const top = Math.round(y - (r.ay + 1) * S), dw = Math.ceil(w * S), dh = Math.ceil(h * S);
  if (face >= 0) { ctx.drawImage(img, 0, 0, w, h, Math.round(x - (r.ax + 1) * S), top, dw, dh); return; }
  ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, w, h, Math.round(-(r.ax + 1) * S), top, dw, dh);
  ctx.restore();
}

// Arriesgarse: el miedo pesa menos cuanto más cerca está de morirse de sed o de hambre. Los animales de verdad hacen esa
// cuenta: el que tiene reservas espera a que el cazador se vaya; el que no las tiene se arrima igual al agua o al pasto,
// porque de la sed no se salva y del cazador, quizás sí. Y se arriesga con cuidado: toma apurado, levanta la cabeza y se
// va apenas le alcanza. Cada uno se anima en su momento: el valiente antes, el nervioso recién cuando ya no le queda otra.
import { mindOf } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';

const AT_WORST = 0.06;                                                   // de acá para abajo se está muriendo: no le queda nada que perder
export const HASTY = 0.55;                                               // el que toma con miedo se conforma con esto: lo justo para aguantar
// 0: hace caso a todos sus miedos. 1: solo lo frena el cazador que ya tiene encima. k: lo que más le falta (0 a 1).
export function dareFor(k, m) {
  const from = 0.3 + 0.2 * (m?.bold ?? 0.5) - 0.08 * (m?.nervous ?? 0.5);   // cuándo empieza a animarse
  return Math.min(1, Math.max(0, (from - k) / (from - AT_WORST)));
}
export const thirstDare = (w, e) => w.has(e, 'Person') ? 0 : dareFor(w.get(e, 'Needs')?.thirst ?? 1, mindOf(w, e));
export function dareOf(w, e) {                                           // de los animales grandes
  const n = w.get(e, 'Needs');
  return !n || w.has(e, 'Person') ? 0 : dareFor(Math.min(n.thirst ?? 1, n.hunger ?? 1), mindOf(w, e));
}
export const dareOfC = c => dareFor(Math.min(c.vw ?? 1, c.vf ?? 1), mindOfC(c));   // de las criaturas chicas
// Para la ficha: por qué se arriesga ahora.
export const dareSay = n => (n.thirst ?? 1) <= (n.hunger ?? 1) ? 'si no tomo agua me muero igual' : 'si no como me muero igual';

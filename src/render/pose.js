// A quién le toca cambiar de pose en este cuadro. Pintar un cuerpo punto por punto y copiarlo a la placa es lo más caro del dibujo: con cien
// animales a la vista se iba medio cuadro. El lugar de cada uno se mueve en todos los cuadros; la pose (patas, cola, aletas) cambia unas
// 15 a 24 veces por segundo, como en cualquier dibujo animado, y entre una y otra no se calcula nada: ni el cuerpo ni los resortes.
//
// Dos cuidados, para que ningún cuadro se pase:
// · Se reparten: por cuadro cambian los que tocan en promedio y un poco más, así nunca caen todos juntos. El que espera de más pasa igual.
// · Hay un tope de tiempo (ROOM). Se mide lo que cuesta cada pose en este aparato y, si todas juntas no entran, cambian todas un poco menos
//   seguido (ease). Sin el tope era un círculo: un aparato lento hace menos cuadros, en cada uno caen más poses, y tarda todavía más.
import { effort } from '../core/budget.js?v=537';

const ROOM = 3.2, LEAST = 0.45;                                            // ms de poses por cuadro (la mitad si el aparato no llega a 60); y hasta dónde se las puede espaciar
let asked = 0, room = 1e9, last = 0, dt = 0, ease = 1, since = 0, cost = 0.2, spent = 0;
const closePose = now => { if (since) { spent += now - since; cost += (Math.min(2, now - since) - cost) * 0.02; since = 0; } };
export function startPoses(now) {                                         // una vez por cuadro, antes de dibujar
  spent = 0;
  since = 0;
  dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  const most = ROOM * (1 - effort.strain * 0.5), each = asked * dt;                                                 // cuántas tocarían por cuadro si nadie esperara
  if (each) ease += (Math.max(LEAST * (1 - effort.strain * 0.35), Math.min(1, most / (each * cost))) - ease) * 0.1;
  room = Math.min(Math.ceil(each * ease * 1.15) + 1, Math.max(2, Math.round(most * 1.4 / cost))); asked = 0;   // tras un cuadro largo tocarían más: van de a poco
}
// Ya está la pose: se la guarda para los cuadros que siguen.
export function posed(s, pose) { closePose(performance.now()); return s.held = pose; }
// ¿Sigue con la pose que tenía? s: lo que se recuerda de ese cuerpo; t: segundos; who: lo que, si cambia, obliga a pintarlo ya (elegido, tamaño).
export function holdPose(s, t, fps, who = '') {
  if (fps > 60 || !s.held) { s.poseAt = t; s.who = who; return false; }   // retratos y muertos: se piden de a muchos cuadros seguidos
  const rate = fps * ease, age = t - s.poseAt;
  asked += fps;
  if (s.who === who && age >= 0 && (age < 1 / rate || (room <= 0 && age < 4 / rate))) return true;
  room--; s.poseAt = t; s.who = who; since = performance.now();
  return false;
}
export const poseLoad = () => ({ ease, cost, room, spent });                      // para medir (window.__sb.poses)

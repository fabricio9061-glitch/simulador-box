// A quién le toca cambiar de pose en este cuadro. Pintar un cuerpo punto por punto y copiarlo a la placa es lo más caro del dibujo: con cien
// animales a la vista se iba medio cuadro. El lugar de cada uno se mueve en todos los cuadros; la pose (patas, cola, aletas) cambia unas
// 15 a 30 veces por segundo, como en cualquier dibujo animado, y entre una y otra no se calcula nada: ni el cuerpo ni los resortes.
//
// Los turnos se reparten: por cuadro cambian de pose los que tocan en promedio y un poco más, así nunca caen todos juntos. El que espera
// de más pasa igual. Si el aparato viene justo (ease, lo baja y lo sube main.js según lo que tarda), las poses cambian menos seguido.
export const poses = { ease: 1 };
let asked = 0, room = 1e9, last = 0, dt = 0;
export function startPoses(now) {                                         // una vez por cuadro, antes de dibujar
  dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
  room = Math.ceil(asked * dt * 1.15) + 1; asked = 0;
}
// ¿Sigue con la pose que tenía? s: lo que se recuerda de ese cuerpo; t: segundos; who: lo que, si cambia, obliga a pintarlo ya (elegido, tamaño).
export function holdPose(s, t, fps, who = '') {
  if (fps > 60 || !s.held) { s.poseAt = t; s.who = who; return false; }   // retratos y muertos: se piden de a muchos cuadros seguidos
  const rate = fps * poses.ease, age = t - s.poseAt;
  asked += rate;
  if (s.who === who && age >= 0 && (age < 1 / rate || (room <= 0 && age < 2.5 / rate))) return true;
  room--; s.poseAt = t; s.who = who;
  return false;
}

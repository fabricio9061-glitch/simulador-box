// Llevar a otro en brazos. Vale para la gente y para todas las razas; nadie recibe la orden: cada uno lo decide (ai/jobs/carry-jobs.js).
// · Brain.down = { at, by, no }: malherido, ya sin nadie que lo ataque, no puede seguir y se echa. by: quién va por él; no: de quién no quiso ayuda.
// · Brain.borne = { by, how }: va en los brazos de `by`. how: 'lay' cruzado (un herido) o 'hug' a upa (un chico). Su Position es la de quien lo lleva.
//   El que lleva tiene job.arms y job.who. Si deja esa tarea, por lo que sea, lo apoya en el suelo ahí mismo (putDown).
// · Brain.mend = { hut, at }: lo dejaron en la cama y se queda hasta reponerse.
// Lo dibuja render/in-arms.js dentro del cuerpo del que lo lleva.
import { mindOf } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';

// Lo que baja la salud sin ser un golpe: de eso no lo levantan en brazos (para el enfermo y el hambriento hay otras ayudas).
const INNER = new Set(['hambre', 'sed', 'frío', 'calor', 'vejez', 'corazón', 'pulmones', 'branquias', 'panza', 'riñones', 'agotamiento', 'peste', 'gripe', 'tos y fiebre', 'infección', 'mutágeno', 'radiación', 'ahogado']);
// Hasta dónde aguanta es cosa de cada uno: el valiente sigue en pie con una herida que al temeroso lo tumba, y se levanta antes de la cama.
export const limitOf = (w, e) => 0.2 + 0.3 * (1 - mindOf(w, e).bold), restOf = (w, e) => 0.45 + 0.3 * (1 - mindOf(w, e).bold);

export function badlyHurt(w, e) { const h = w.get(e, 'Health'); return !!h && h.hp > 0 && h.hp < h.max * limitOf(w, e) && !!h.cause && !INNER.has(h.cause); }
// Quién lo lleva ahora, o null.
export function bearerOf(w, e) {
  const B = w.get(e, 'Brain')?.borne; if (!B || !w.has(B.by, 'Health') || !w.has(B.by, 'Brain') || w.has(e, 'Carcass')) return null;
  const j = w.get(B.by, 'Brain').job; return j?.arms && j.who === e && !w.get(B.by, 'Mover')?.aloft ? B.by : null;
}
// A quién lleva en brazos, o null.
export function heldBy(w, e) { const j = w.get(e, 'Brain')?.job; return j?.arms && j.who != null && w.has(j.who, 'Health') && w.get(j.who, 'Brain')?.borne?.by === e ? j.who : null; }
export function lift(w, e, who, how, tick) {
  const b = w.get(who, 'Brain'), m = w.get(who, 'Mover'); b.borne = { by: e, how }; b.nextThink = tick; b.asleep = b.resting = false; m.path.length = 0; m.run = false;
  const p = w.get(e, 'Position'), q = w.get(who, 'Position'); q.x = p.x; q.y = p.y; q.face = p.face;
}
// Lo apoya en el suelo, al lado: del otro lado de una pared o en el agua no.
export function putDown(w, grid, e, tick) {
  const who = heldBy(w, e) ?? w.get(e, 'Brain')?.job?.who, b = who != null && w.has(who, 'Brain') ? w.get(who, 'Brain') : null; if (b?.borne?.by !== e) return;
  b.borne = null; b.nextThink = tick; b.down = undefined;
  const p = w.get(e, 'Position'), q = w.get(who, 'Position'); q.x = p.x; q.y = p.y;
  for (const [dx, dy] of [[0.5 * (p.face ?? 1), 0.05], [-0.5 * (p.face ?? 1), 0.05], [0, 0.4]]) { const x = Math.floor(p.x + dx), y = Math.floor(p.y + dy); if (grid.inside(x, y) && grid.passable(x, y)) { q.x = p.x + dx; q.y = p.y + dy; break; } }
}
// ¿Puede con otro encima? Un chico, un malherido, un enfermo, una embarazada o quien ya tiene un bebé en brazos, no.
export function strong(w, e, tick) {
  const b = w.get(e, 'Brain'), h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  return lifeStage(w, e) === 'adult' && h.hp > h.max * 0.5 && n.energy > 0.15 && n.hunger > 0.15 && (n.thirst ?? 1) > 0.15 && !w.has(e, 'Pregnancy') && !w.has(e, 'Sick') && tick - (b.babe ?? -99) > 40;
}
// Para lo que se dibuja: cómo es el que va en brazos.
export function heldLook(w, who, look, seed) {
  const b = w.get(who, 'Brain'), young = lifeStage(w, who) === 'young', how = b.borne?.how ?? 'lay', awake = how === 'hug' || (w.get(who, 'Health').hp > w.get(who, 'Health').max * 0.2);
  return { look, sex: w.get(who, 'Sex')?.sex ?? 'F', young, old: lifeStage(w, who) === 'old', seed, how, awake, key: [who, how, awake ? 1 : 0, young ? 1 : 0, look.color, look.skin, look.hair].join('~') };
}

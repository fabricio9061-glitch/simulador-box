// Quien lleva un bebé en brazos, o está por parir, no anda de guardia. Después, cuando el chico ya camina, cada una decide si vuelve.
//
// · laden: lleva al bebé encima (Brain.babe, lo pone InArms en ai/jobs/birth-jobs.js). Vale para quien lo lleve, madre o padre.
// · farGone: le falta un día o menos para parir.
// · staysHome: tiene un hijo chico y hoy le tira más quedarse. Sale de su carácter y de cómo amaneció; con guerra se anima más a volver. No se guarda:
//   se vuelve a pensar cada día, así que nadie queda atado a lo que decidió.
// · offDuty junta las tres: lo miran los turnos (watch.js), las salidas (outing.js) y las ganas de cada tarea (birthJob).
import { TICKS_PER_DAY } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';

export const DUTY = ['Watch', 'Patrol', 'Escort', 'Defend', 'Repel', 'Succor', 'Raid', 'March', 'Train'];
const noise = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };
export const laden = (w, e, tick) => tick - (w.get(e, 'Brain')?.babe ?? -99) < 40;
export const farGone = (w, e, tick) => w.has(e, 'Person') && w.has(e, 'Pregnancy') && w.get(e, 'Pregnancy').dueAt - tick < TICKS_PER_DAY;
export const unfit = (w, e, tick) => laden(w, e, tick) || farGone(w, e, tick);
export const littleOne = (w, e) => { for (const o of w.query('Person', 'Family', 'Health')) if (w.get(o, 'Family').mother === e && !w.has(o, 'Carcass') && lifeStage(w, o) === 'young') return o; return null; };
export function staysHome(w, e, tick, war = false) {
  const m = mindOf(w, e), pull = 0.5 + 0.5 * (m.social - 0.5) + 0.35 * (m.nervous - 0.5) - 0.7 * (m.bold - 0.5) + 0.3 * (noise(e, Math.floor(tick / TICKS_PER_DAY)) - 0.5) - (war ? 0.25 : 0);
  return pull > 0.5 && littleOne(w, e) != null;
}
export const offDuty = (w, e, tick, war) => unfit(w, e, tick) || (w.has(e, 'Soldier') && staysHome(w, e, tick, war));
// Le saca las ganas de guardia, al final de todas las cuentas (ai/utility.js). La que eligió quedarse con su hijo igual defiende si atacan el pueblo.
export function dutyScores(ctx, e, o) {
  const { w, tick } = ctx, no = unfit(w, e, tick);
  if (laden(w, e, tick)) for (const k of ['Mason', 'Delve']) if (o[k] > 0) o[k] *= 0.2;   // lo pesado de cada raza, que se suma después de birthJob
  if (!no && !(w.has(e, 'Soldier') && staysHome(w, e, tick, (ctx.village?.threatUntil ?? 0) > tick))) return;
  for (const k of DUTY) if (o[k] > 0 && (no || (k !== 'Defend' && k !== 'Repel'))) o[k] = 0;
}

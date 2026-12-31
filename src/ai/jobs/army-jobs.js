// Los guerreros de las razas (world/race-army.js) hacen lo mismo que los soldados de la gente: se arman (ArmUp), entrenan (Train), hacen guardia (Watch), patrullan (Patrol) y
// defienden (Defend). Las tablas de cada raza dejan en cero lo que no es suyo, así que acá se les devuelve, a la medida de una vida que tiene también lo demás.
import { mindOf } from '../mind.js';
import { alongside } from '../../world/war-chief.js?v=859';
import { nextArm } from '../../world/shield.js';

// raw: lo que sentía antes de que su raza ordenara las ganas.
export function armyScores(ctx, e, S, raw) {
  const { w, tick, village: v } = ctx, s = w.get(e, 'Soldier'); if (!s || !v?.race || v.move) return;
  const b = w.get(e, 'Brain'), job = b.job?.type, n = w.get(e, 'Needs'), m = mindOf(w, e), h = ctx.clock.hour, cd = b.cooldown ?? {}, free = k => job === k || tick >= (cd[k] ?? 0);
  if (raw.Defend > 0) { S.Defend = raw.Defend; S.Repel = S.Hide = S.TreeHide = S.Flash = S.TakeCover = 0; if (w.get(e, 'Health').hp >= w.get(e, 'Health').max * 0.3) S.Flee = 0; return; }   // atacan: sale, con su arma
  if (raw.Watch > 0 && free('Watch')) S.Watch = raw.Watch * (raw.Watch < 0.5 ? 0.85 : 1) + alongside(w, v, e, 'Watch') * 0.5;   // de día, sin descuidar lo de su pueblo
  if (n.hunger < 0.35 || (n.thirst ?? 1) < 0.3 || n.energy < 0.25 || b.asleep) return;
  const day = h > 6 && h < 19.5;
  if (job === 'ArmUp') S.ArmUp = 0.95; else if (day && free('ArmUp') && !(S.Flee > 0) && nextArm(w, e, v)) S.ArmUp = s.weapon ? 0.45 : 0.86;   // sin arma no es guerrero: es lo primero
  if (s.weapon && s.xp < 120 && (job === 'Train' || (day && free('Train')))) S.Train = job === 'Train' ? 0.5 : 0.34 + 0.12 * m.bold + alongside(w, v, e, 'Train');
  if (raw.Patrol > 0 && s.weapon) S.Patrol = raw.Patrol;
}

// La persona que muta (world/mutagen.js) deja de ser del pueblo, y el Antídoto la devuelve entera. Lo que tenía (nombre, casa, oficio, amistades, lo que llevaba) queda guardado en
// Brain.mutant.has, igual que hacen los zombies con mad.was. Para los suyos es una pérdida: se enteran cuando lo ven así, y se les pasa cuando vuelve.
import { NO_ERRANDS, restBrain } from './soul.js';
import { tell, whoWas } from './farewell.js';
import { kinBack } from './revive.js';
import { forgetLoss } from './zombie.js';
import { SPECIES } from '../data/species.js';
import { RACES } from '../data/races.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

const STAYS = new Set(['Position', 'Species', 'Sex', 'Genes', 'Health', 'Needs', 'Brain', 'Age', 'Mover', 'Family', 'Toll']);
// En un bote, en el aire o adentro de algo que se mueve no se puede: primero tiene que pisar tierra.
export const afloatNow = (w, e) => { const b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); return b.canoe != null || !!b.over || !!b.nb || !!b.job?.aboard || !!b.inBoat || !!m?.aloft || !!m?.washed; };
export function leaveTown(w, e, tick) {
  const b = w.get(e, 'Brain'), g = w.get(e, 'Genes'), home = w.get(e, 'Home'), has = {}, who = whoWas(w, e, tick);
  const hut = home?.hut != null && w.has(home.hut, 'Structure') ? home.hut : null, q = hut != null ? w.get(hut, 'Position') : null;
  if (hut != null) { const s = w.get(hut, 'Structure'); s.owners = s.owners.filter(o => o !== e); }   // libera su cama
  if (b.tox) b.tox = null; if (w.get(e, 'Sick')?.kind === 'mutageno') w.remove(e, 'Sick');
  for (const [c, m] of w.stores) if (m.has(e) && !STAYS.has(c)) { if (c !== 'Vital' && c !== 'OnFire') has[c] = m.get(e); }
  for (const c in has) w.remove(e, c); w.remove(e, 'Vital');
  Object.assign(b, restBrain(b), NO_ERRANDS, { perched: null, buried: null, whisp: null });
  const was = { human: true, who, has, color: g.color, home: q ? [q.x, q.y, hut] : home ? [w.get(e, 'Position').x, w.get(e, 'Position').y, null] : null };
  g.color = RACES[who.race]?.skins[who.tone ?? 0] ?? g.skin ?? SPECIES.human.skin[0]; return was;
}
export function comeBack(w, grid, root, e, was) {
  const b = w.get(e, 'Brain'), g = w.get(e, 'Genes'), n = w.get(e, 'Needs'); g.color = was.color; w.remove(e, 'Vital');
  for (const [k, v] of Object.entries(was.has)) if (!w.has(e, k)) w.add(e, k, v);
  for (const k in n) if (typeof n[k] === 'number' && n[k] < 0.5) n[k] = 0.5;
  b.job = null; b.home = undefined; b.sawM = null; forgetLoss(w, e, was.who.name); kinBack(w, grid, root, e);
  for (const o of w.query('Person', 'Brain')) { const s = w.get(o, 'Brain').sawM; if (s?.e === e) s.back = true; }
  return was.who.name;
}
// Los que lo tienen cerca lo ven: a los suyos se les parte el alma, y los demás se enteran de quién es.
export function townSees(w, e, tick) {
  const M = w.get(e, 'Brain').mutant, p = w.get(e, 'Position'); if (!M?.human) return;
  for (const o of w.query('Person', 'Brain', 'Position', 'Health')) {
    const b = w.get(o, 'Brain'), q = w.get(o, 'Position'); if (b.asleep || b.inside || Math.abs(q.x - p.x) > 8 || Math.abs(q.y - p.y) > 8) continue;
    tell(w, o, e, tick, 'lo vio'); if (b.sawM?.e !== e || tick - b.sawM.at > TPD / 4) b.sawM = { e, name: M.who.name, rel: M.who.ties[o]?.[0] ?? null, at: tick };
  }
}
export function sawMutant(w, e, tick) {                                      // lo que piensan (ai/human-mind.js)
  const s = w.get(e, 'Brain').sawM; if (!s || tick - s.at > TPD / 3) return ''; const n = s.name.split(' ')[0], kin = s.rel && s.rel !== 'rival';
  return s.back ? kin ? `${n} volvió. Tiene los ojos de siempre.` : `${n} volvió a ser una persona. Todavía me cuesta mirarle las manos.` : kin ? `Esa cosa tiene la cara de ${n}. Le grité su nombre y no me conoció.` : `Dicen que ese monstruo era ${n}.`;
}

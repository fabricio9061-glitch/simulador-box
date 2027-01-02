import { opinion } from './social.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { picky, seeks } from './aims.js?v=953';
import { promised } from './neander-ties.js?v=953';
import { fancies } from './own-call.js?v=953';
import { share } from '../ai/own-way.js?v=953';
import { RACES, raceName } from '../data/races.js?v=953';

// Familias de la aldea: nombres, parejas, padres e hijos, duelo.
export const NAMES = {
  M: ['Tomás', 'Mateo', 'Bruno', 'Iván', 'Joaquín', 'Lucas', 'Santi', 'Nico', 'Emilio', 'Gael', 'Ramiro', 'Ciro', 'Dante', 'Hugo', 'Leonel', 'Marcos', 'Pablo', 'Rafael', 'Simón', 'Teo', 'Abel', 'Félix', 'Gonzalo', 'Julián', 'Andrés', 'Bautista', 'Darío', 'Elías', 'Fermín', 'Germán', 'Lautaro', 'Martín', 'Óscar', 'Quique', 'Renzo', 'Valentín'],
  F: ['Lucía', 'Ana', 'Rosa', 'Mía', 'Elena', 'Clara', 'Julia', 'Sofía', 'Inés', 'Paula', 'Marta', 'Vera', 'Alma', 'Lola', 'Nora', 'Olivia', 'Rocío', 'Sara', 'Abril', 'Carmen', 'Delia', 'Emma', 'Flor', 'Irene', 'Bianca', 'Celia', 'Dalia', 'Eva', 'Gala', 'Luna', 'Malena', 'Nina', 'Pilar', 'Renata', 'Tania', 'Zoe'],
};
export const GRIEF_DAYS = 3;

export function giveName(w, e, rng, race = null, tone = null) {
  const list = NAMES[w.get(e, 'Sex').sex];
  const r = rng(), used = new Set();
  for (const o of w.query('Person')) used.add(w.get(o, 'Person').name);      // en la isla no hay dos con el mismo nombre
  if (race) { w.add(e, 'Person', { name: raceName(race, rng, used), temper: r < 0.7 ? 'justo' : 'generoso', race, tone: tone ?? Math.floor(rng() * RACES[race].skins.length) }); if (RACES[race].bold && w.get(e, 'Family')?.mother == null) { const m = mindOf(w, e); m.bold = Math.max(0.03, Math.min(0.97, m.bold + RACES[race].bold * share(e))); } return; }
  const free = list.filter(n => !used.has(n));
  let name = free.length ? free[Math.floor(rng() * free.length)] : null;
  for (let k = 2; !name; k++) { const n = `${list[Math.floor(rng() * list.length)]} ${['II', 'III', 'IV', 'V', 'VI'][k - 2] ?? k}`; if (!used.has(n)) name = n; }   // si se agotan, «Dante II»
  w.add(e, 'Person', { name, temper: r < 0.5 ? 'justo' : r < 0.8 ? 'generoso' : 'tirano' });
}
export const nameOf = (w, e) => w.get(e, 'Person')?.name ?? w.get(e, 'Brain')?.mad?.was?.who?.name ?? w.get(e, 'Brain')?.mutant?.who?.name ?? w.get(e, 'Carcass')?.who?.name ?? '?';
const alive = (w, e) => e != null && w.has(e, 'Health');

// Parientes cercanos: no forman pareja entre sí.
export function related(w, a, b) {
  const fa = w.get(a, 'Family'), fb = w.get(b, 'Family');
  if (fa.mother === b || fa.father === b || fb.mother === a || fb.father === a) return true;
  return (fa.mother != null && fa.mother === fb.mother) || (fa.father != null && fa.father === fb.father);
}

// ¿Vive con otro adulto de su familia? Al que está con los suyos no lo muda nadie: si se va, es cosa de él (home-room.js).
export const withKin = (w, e, hut) => w.has(e, 'Family') && (w.get(hut, 'Structure')?.owners ?? []).some(o => o !== e && w.has(o, 'Family') && lifeStage(w, o) !== 'young' && related(w, e, o));

// Hijos vivos de un aldeano.
export function childrenOf(w, e) {
  const out = [];
  for (const c of w.query('Person', 'Family')) { const f = w.get(c, 'Family'); if ((f.mother === e || f.father === e) && alive(w, c)) out.push(c); }
  return out;
}

// Mudanza: quien forma pareja se va a la choza del otro, cambiando cama con quien sobre ahí.
export function moveIn(w, e, hut) {
  const home = w.get(e, 'Home');
  if (!home || hut == null || home.hut === hut || !w.has(hut, 'Structure')) return;
  const dst = w.get(hut, 'Structure'), src = home.hut != null && w.has(home.hut, 'Structure') ? w.get(home.hut, 'Structure') : null;
  const partner = w.get(e, 'Family').partner;
  const adults = dst.owners.filter(o => w.has(o, 'Health') && lifeStage(w, o) !== 'young');
  if (adults.length >= dst.beds) {                                   // sin cama libre: intercambio con un adulto que no sea la pareja
    const other = adults.find(o => o !== partner && w.get(o, 'Family').partner == null && !withKin(w, o, hut)) ?? adults.find(o => o !== partner && !withKin(w, o, hut) && !adults.includes(w.get(o, 'Family').partner));   // nunca separando a otra pareja
    if (other == null || !src) return;
    dst.owners = dst.owners.filter(o => o !== other); src.owners.push(other); w.get(other, 'Home').hut = home.hut;
  }
  if (src) src.owners = src.owners.filter(o => o !== e);
  dst.owners.push(e); home.hut = hut;
  for (const c of childrenOf(w, e)) {                                // los hijos pequeños van con su madre
    if (w.get(c, 'Family').mother !== e || lifeStage(w, c) !== 'young') continue;
    const ch = w.get(c, 'Home'); if (!ch) continue;
    if (ch.hut != null && w.has(ch.hut, 'Structure')) { const s = w.get(ch.hut, 'Structure'); s.owners = s.owners.filter(o => o !== c); }
    dst.owners.push(c); ch.hut = hut;
  }
}

// Cada tanto: adultos solteros forman pareja y se mudan juntos; el duelo se termina.
export function familySystem(w, tick) {
  if (tick % 200) return;
  for (const e of [...w.query('Grief')]) if (tick >= w.get(e, 'Grief').until) w.remove(e, 'Grief');
  const single = s => [...w.query('Person', 'Family', 'Health')].filter(e => w.get(e, 'Sex').sex === s
    && w.get(e, 'Family').partner == null && !w.has(e, 'Grief') && lifeStage(w, e) === 'adult' && !promised(w, e, tick));
  const women = single('F');
  for (const m of single('M')) {
    const mp = w.get(m, 'Position');
    let best = null, bd = Infinity;
    for (const f of women) {
      if (w.get(f, 'Family').partner != null || related(w, m, f)) continue;
      const like = opinion(w, m, f) + opinion(w, f, m);
      if (like < -0.2 || picky(w, m, like, tick) || picky(w, f, like, tick) || !fancies(w, m, f) || !fancies(w, f, m)) continue;   // con quien se lleva mal, no; y el que tiene la cabeza en otra cosa espera a alguien que le guste (aims.js)
      const q = w.get(f, 'Position'), d = Math.hypot(q.x - mp.x, q.y - mp.y) - like * 25 - 10 * (seeks(w, m) + seeks(w, f));   // se elige a quien más quiere
      if (d < bd) { bd = d; best = f; }
    }
    if (best == null) continue;
    w.get(m, 'Family').partner = best; w.get(best, 'Family').partner = m;
    moveIn(w, best, w.get(m, 'Home')?.hut);
  }
}


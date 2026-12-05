import { opinion } from './social.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';

// Familias de la aldea: nombres, parejas, padres e hijos, duelo.
const NAMES = {
  M: ['Tomás', 'Mateo', 'Bruno', 'Iván', 'Joaquín', 'Lucas', 'Santi', 'Nico', 'Emilio', 'Gael', 'Ramiro', 'Ciro', 'Dante', 'Hugo', 'León', 'Marcos', 'Pablo', 'Rafael', 'Simón', 'Teo', 'Abel', 'Félix', 'Gonzalo', 'Julián', 'Andrés', 'Bautista', 'Darío', 'Elías', 'Fermín', 'Germán', 'Lautaro', 'Martín', 'Óscar', 'Quique', 'Renzo', 'Valentín'],
  F: ['Lucía', 'Ana', 'Rosa', 'Mía', 'Elena', 'Clara', 'Julia', 'Sofía', 'Inés', 'Paula', 'Marta', 'Vera', 'Alma', 'Lola', 'Nora', 'Olivia', 'Rocío', 'Sara', 'Abril', 'Carmen', 'Delia', 'Emma', 'Flor', 'Irene', 'Bianca', 'Celia', 'Dalia', 'Eva', 'Gala', 'Luna', 'Malena', 'Nina', 'Pilar', 'Renata', 'Tania', 'Zoe'],
};
export const GRIEF_DAYS = 3;

export function giveName(w, e, rng) {
  const list = NAMES[w.get(e, 'Sex').sex];
  const r = rng(), used = new Set();
  for (const o of w.query('Person')) used.add(w.get(o, 'Person').name);      // en la isla no hay dos con el mismo nombre
  const free = list.filter(n => !used.has(n));
  let name = free.length ? free[Math.floor(rng() * free.length)] : null;
  for (let k = 2; !name; k++) { const n = `${list[Math.floor(rng() * list.length)]} ${['II', 'III', 'IV', 'V', 'VI'][k - 2] ?? k}`; if (!used.has(n)) name = n; }   // si se agotan, «Dante II»
  w.add(e, 'Person', { name, temper: r < 0.5 ? 'justo' : r < 0.8 ? 'generoso' : 'tirano' });
}
export const nameOf = (w, e) => w.get(e, 'Person')?.name ?? '?';
const alive = (w, e) => e != null && w.has(e, 'Health');

// Parientes cercanos: no forman pareja entre sí.
function related(w, a, b) {
  const fa = w.get(a, 'Family'), fb = w.get(b, 'Family');
  if (fa.mother === b || fa.father === b || fb.mother === a || fb.father === a) return true;
  return (fa.mother != null && fa.mother === fb.mother) || (fa.father != null && fa.father === fb.father);
}

// Hijos vivos de un aldeano.
export function childrenOf(w, e) {
  const out = [];
  for (const c of w.query('Person', 'Family')) { const f = w.get(c, 'Family'); if ((f.mother === e || f.father === e) && alive(w, c)) out.push(c); }
  return out;
}

// Mudanza: quien forma pareja se va a la choza del otro, cambiando cama con quien sobre ahí.
function moveIn(w, e, hut) {
  const home = w.get(e, 'Home');
  if (!home || hut == null || home.hut === hut || !w.has(hut, 'Structure')) return;
  const dst = w.get(hut, 'Structure'), src = home.hut != null && w.has(home.hut, 'Structure') ? w.get(home.hut, 'Structure') : null;
  const partner = w.get(e, 'Family').partner;
  const adults = dst.owners.filter(o => w.has(o, 'Health') && lifeStage(w, o) !== 'young');
  if (adults.length >= dst.beds) {                                   // sin cama libre: intercambio con un adulto que no sea la pareja
    const other = adults.find(o => o !== partner && w.get(o, 'Family').partner == null) ?? adults.find(o => o !== partner);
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
    && w.get(e, 'Family').partner == null && !w.has(e, 'Grief') && lifeStage(w, e) === 'adult');
  const women = single('F');
  for (const m of single('M')) {
    const mp = w.get(m, 'Position');
    let best = null, bd = Infinity;
    for (const f of women) {
      if (w.get(f, 'Family').partner != null || related(w, m, f)) continue;
      const like = opinion(w, m, f) + opinion(w, f, m);
      if (like < -0.2) continue;                                     // con quien se lleva mal, no
      const q = w.get(f, 'Position'), d = Math.hypot(q.x - mp.x, q.y - mp.y) - like * 25;   // se elige a quien más quiere
      if (d < bd) { bd = d; best = f; }
    }
    if (best == null) continue;
    w.get(m, 'Family').partner = best; w.get(best, 'Family').partner = m;
    moveIn(w, best, w.get(m, 'Home')?.hut);
  }
}

// Al morir un aldeano: su pareja queda viuda y la familia cercana entra en duelo unos días.
export function mourn(w, dead, tick) {
  if (!w.has(dead, 'Person')) return;
  const f = w.get(dead, 'Family'), kin = new Set([f.partner, f.mother, f.father, ...childrenOf(w, dead)]);
  for (const o of w.query('Person', 'Family')) {
    const g = w.get(o, 'Family');
    if (o !== dead && ((f.mother != null && g.mother === f.mother) || (f.father != null && g.father === f.father))) kin.add(o);   // hermanos
  }
  if (f.partner != null && w.has(f.partner, 'Family')) w.get(f.partner, 'Family').partner = null;
  const name = nameOf(w, dead);
  for (const k of kin) {
    if (!alive(w, k) || k === dead) continue;
    const rel = k === f.partner ? 'pareja' : k === f.mother || k === f.father ? 'hijo' : childrenOf(w, dead).includes(k) ? 'padre' : 'hermano';
    w.add(k, 'Grief', { of: name, rel, until: tick + GRIEF_DAYS * TICKS_PER_DAY });
  }
}

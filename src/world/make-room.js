// Cuando no hay camas para una pareja: qué hace cada uno (2 ene, con una captura: en una casa vivía una pareja con un vecino, y la mujer de él dormía afuera).
// En la vida real las parejas compartían cama y las casas recibían gente apretada hasta que hubiera otra (herramientas/parejas.mjs lo mide).
// En la vida real era común compartir la cama y meter gente apretada en una casa (theconversation.com/the-bizarre-social-history-of-beds-122517). Lo mide herramientas/parejas.mjs.
// · Si no los reciben, el que tiene cama elige: se la deja al otro si está delicado, se va a dormir afuera a su lado o se queda.
// Nada se sortea: sale de su carácter (ai/mind.js), de lo que siente por el otro (social.js) y de cómo está.
import { mindOf } from '../ai/mind.js';
import { childrenOf, nameOf } from './family.js';
import { coldFor } from './frost.js';
import { lifeStage } from '../entities/spawn.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { opinion } from './social.js';

const temper = (w, e) => w.get(e, 'Person')?.temper ?? 'justo';
const grown = (w, e) => lifeStage(w, e) !== 'young';
// Delicado: espera un hijo, está enfermo o malherido.
export const frail = (w, e) => { const h = w.get(e, 'Health'); return w.has(e, 'Pregnancy') || w.has(e, 'Sick') || (!!h && h.hp < h.max * 0.5); };
const kidsIn = (w, e, hut) => childrenOf(w, e).some(c => !grown(w, c) && w.get(c, 'Home')?.hut === hut);

// Su pareja, si es de este pueblo, está acá y se llevan bien. Si no, cada uno busca cama por su lado.
export function mateHere(w, e) {
  const p = w.get(e, 'Family')?.partner;
  if (p == null || w.get(p, 'Family')?.partner !== e || !w.has(p, 'Home') || !w.has(p, 'Health') || w.has(p, 'Carcass') || !grown(w, p)) return null;
  if ((w.get(p, 'Home').village ?? 0) !== (w.get(e, 'Home')?.village ?? 0) || w.get(p, 'Brain')?.captive || w.get(e, 'Brain')?.captive) return null;
  return opinion(w, e, p) + opinion(w, p, e) < -0.2 ? null : p;
}

// ¿Los de esta casa les hacen lugar? Cada uno opina; alcanza con que en general quieran y que ninguno se niegue de plano.
export function welcomes(w, hut, pair) {
  const all = w.get(hut, 'Structure').owners, hosts = all.filter(o => !pair.includes(o) && grown(w, o)), kids = all.filter(o => !grown(w, o)).length, need = pair.some(e => frail(w, e));
  const say = hosts.map(o => { const m = mindOf(w, o), t = temper(w, o); return 0.3 + 0.35 * (opinion(w, o, pair[0]) + opinion(w, o, pair[1])) + 0.5 * (m.social - 0.5) - 0.2 * (m.nervous - 0.5) + (t === 'generoso' ? 0.12 : t === 'tirano' ? -0.2 : 0) - 0.04 * kids + (need ? 0.1 : 0); });
  return say.every(k => k > -0.05) && say.reduce((a, b) => a + b, 0) >= 0.15 * say.length;
}

// Cuánto prefiere dormir afuera al lado de su pareja antes que bajo techo sin ella. Con frío de nieve, delicado o con los hijos en la casa, no se va.
export function besideMate(w, e, p, hut, grid) {
  if (frail(w, e) || (grid && (coldFor(w, grid, e) || coldFor(w, grid, p))) || (hut != null && (w.get(hut, 'Structure').igloo || kidsIn(w, e, hut)))) return 0;
  const m = mindOf(w, e), t = temper(w, e);
  return 0.3 + 0.6 * opinion(w, e, p) + 0.25 * (m.social - 0.5) + 0.2 * (m.bold - 0.5) - 0.25 * (m.nervous - 0.5) + (t === 'generoso' ? 0.06 : t === 'tirano' ? -0.15 : 0);
}
export const gives = (w, e, p) => frail(w, p) && !frail(w, e) && opinion(w, e, p) + (temper(w, e) === 'tirano' ? -0.15 : 0.1) > 0;   // le deja la cama

const tell = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); };
const names = (w, L) => L.map(e => nameOf(w, e)).join(' y ').replace(/ y (?=.* y )/g, ', ');
export function tellRoom(w, v, hosts, came, mate, tick) {
  const many = hosts.length > 1, N = `${names(w, hosts)} ${many ? 'hicieron' : 'hizo'} lugar en ${many ? 'la' : 'su'} casa para ${names(w, came)}`;
  tell(v, tick, came.length > 1 ? `${N}: van a dormir apretados hasta que haya otra` : `${N}, así duerme con ${nameOf(w, mate)}: van a estar apretados hasta que haya otra`);
}
export const tellGave = (w, v, e, p, tick) => tell(v, tick, `${nameOf(w, e)} le dejó su cama a ${nameOf(w, p)}, que ${w.has(p, 'Pregnancy') ? 'espera un hijo' : 'no está bien'}, y duerme afuera`);
export const tellLeft = (w, v, e, p, tick) => tell(v, tick, `${nameOf(w, e)} dejó su cama: prefiere dormir afuera con ${nameOf(w, p)} hasta que haya lugar para los dos`);

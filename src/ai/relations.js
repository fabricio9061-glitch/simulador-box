// A quién conoce cada uno, uno por uno (no "a los cocodrilos": a ESE cocodrilo).
// · Pareja (c.mate): con quién crió. Se buscan, andan cerca en la época de cría y la cuidan.
// · Crías y madre: la madre sale a defender a su cría si un cazador se le tira encima.
// · Rivales: dos machos de la misma especie que se cruzan en su zona se miden; el que pierde se acuerda de ESE rival y
//   le escapa cuando lo ve, y el que gana lo corre. Un rival viejo que vuelve a perder, pierde las ganas de pelear.
// Se guarda en c.rel (por c.uid, un número propio de cada uno que no cambia al guardar y cargar), con la partida.
import { forceOf } from '../world/mettle.js?v=783';
import { TICKS_PER_DAY } from '../core/time.js';
import { mindOfC } from '../world/critter-mind.js';

const FADE = 20 * TICKS_PER_DAY;                                         // a un rival se lo recuerda bastante tiempo
const uidOf = o => o.uid ??= 1 + Math.floor(Math.random() * 2 ** 30);   // solo un nombre: no cambia lo que pasa
export function relOf(c, o) { return o?.uid != null ? c.rel?.[o.uid] : null; }
// ¿Lo reconoce como rival? (y si le ganó o le perdió)
export function rivalOf(c, o, tick) {
  const r = relOf(c, o);
  return r?.k === 'rival' && tick - r.at < FADE ? r : null;
}
function note(c, o, k, extra, tick) {
  if (!o) return;
  const r = ((c.rel ??= {})[uidOf(o)] ??= { k, n: 0 });
  Object.assign(r, extra, { k, at: tick }); r.n++;
  const keys = Object.keys(c.rel);                                       // no conoce a infinitos: olvida al más viejo
  if (keys.length > 8) { let old = keys[0]; for (const k2 of keys) if (c.rel[k2].at < c.rel[old].at) old = k2; delete c.rel[old]; }
}
// Dos machos se miden: gana el más grande, el más valiente y el que tiene hambre de pelea; un poco de suerte también.
// Devuelve [ganador, perdedor].
export function contest(a, b, tick, rng) {
  const [w, l] = might(a, b, tick) + rng() * 0.5 >= might(b, a, tick) + rng() * 0.5 ? [a, b] : [b, a];
  beat(w, l, tick);
  return [w, l];
}
// Cuánto puede uno contra otro, y anotar quién ganó.
export const might = (c, o, tick) => forceOf(null, c) * 0.7 - 0.7 + (c.age ?? 0) / (c.agemax || 1) * 0.6 + mindOfC(c).bold * 0.8 + (c.vh ?? 1) * 0.3 + (rivalOf(c, o, tick)?.won ? 0.3 : 0);
export function beat(w, l, tick) { note(w, l, 'rival', { won: true }, tick); note(l, w, 'rival', { won: false }, tick); }
export function bond(a, b, tick) {
  if (!a || !b || a === b) return;
  a.mate = b; b.mate = a;
  note(a, b, 'mate', {}, tick); note(b, a, 'mate', {}, tick);
}
// Para la ficha: a quién conoce, en palabras.
export function relationsText(c, list, tick, name) {
  const out = [];
  if (c.mate && !c.mate.gone) { const d = Math.hypot(c.mate.x - c.x, c.mate.y - c.y); out.push(`su pareja está ${d < 3 ? 'a su lado' : d < 12 ? `a ${Math.round(d)} casillas` : 'lejos'}`); }
  else if (c.mate?.gone) out.push('perdió a su pareja');
  const kids = list.filter(o => o.mom === c && !o.gone).length;
  if (kids) out.push(`cuida ${kids === 1 ? 'a su cría' : `a sus ${kids} crías`}`);
  if (c.mom && !c.mom.gone) out.push('anda con su madre');
  let won = 0, lost = 0;
  for (const r of Object.values(c.rel ?? {})) if (r.k === 'rival' && tick - r.at < FADE) r.won ? won++ : lost++;
  if (won) out.push(`le ganó a ${won === 1 ? 'un rival' : `${won} rivales`} (lo corre si lo ve)`);
  if (lost) out.push(`le perdió a ${lost === 1 ? 'un rival' : `${lost} rivales`} (le escapa)`);
  if (c.defended) out.push(`defendió a sus crías ${c.defended === 1 ? 'una vez' : `${c.defended} veces`}`);
  return out.join(' · ');
}
// Un cazador se le tira encima a una cría: si la madre está cerca y despierta, sale a defenderla (más si es valiente).
// Devuelve true si la defendió (el ataque falla). La madre se acuerda de ESE cazador.
const ASLEEP = new Set(['sleep', 'hib', 'nest', 'roost', 'eat']);
export function defend(prey, hunter, tick, rng) {
  const m = prey?.mom;
  if (!m || m.gone || ASLEEP.has(m.s)) return false;
  const hx = hunter.x ?? prey.x, hy = hunter.y ?? prey.y;
  if (Math.hypot(m.x - prey.x, m.y - prey.y) > 4) return false;
  if (rng() > 0.35 + mindOfC(m).bold * 0.45) return false;
  m.defended = (m.defended ?? 0) + 1;
  m.face = hx < m.x ? -1 : 1;
  note(m, hunter, 'enemy', {}, tick);
  return true;
}

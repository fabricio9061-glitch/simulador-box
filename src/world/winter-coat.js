// El pelaje de invierno. El zorro y el conejo que viven en la tierra nevada se ponen blancos, como el zorro ártico y la liebre americana.
// En los de verdad la muda la marca el largo del día y tarda unas seis semanas en ir y cuatro en volver (Kluane, Yukón); acá no hay
// estaciones, así que la marca la nieve en que viven: unos tres días para ponerse blancos y dos para volver. Cada uno a su ritmo.
// Lobos, osos y ciervos no cambian de color, como los de verdad.
// El blanco sirve para esconderse: en la nieve cuesta más verlos y afuera se los ve de más lejos. La liebre que quedó del color
// equivocado muere más.
// Componente Fur { white }: 0, el suyo · 1, blanco. El que nunca vivió en la nieve no lo tiene.
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { coldFor } from './frost.js';

export const MOLTS = new Set(['fox', 'rabbit']);
const ON = 3 * TICKS_PER_DAY, OFF = 2 * TICKS_PER_DAY;
export const coatOf = (w, e) => w.get(e, 'Fur')?.white ?? 0;
export const whiten = (w, e) => w.add(e, 'Fur', { white: 1 });

export function molt(w, grid, e, dt) {
  const f = w.get(e, 'Fur'), cold = coldFor(w, grid, e); if (!f && !cold) return;
  const c = f?.white ?? 0, pace = 0.8 + 0.4 * hash(e, 5, 61), to = cold ? c + dt / (ON * pace) : c - dt / (OFF * pace);
  if (to <= 0) w.remove(e, 'Fur'); else if (f) f.white = Math.min(1, to); else w.add(e, 'Fur', { white: to });
}
// El color con que se lo dibuja: '#b59a7a~5' es a medio mudar (de 0 a 8). Lo entiende render/beasts.js.
export function coatColor(w, e, color) {
  const n = Math.round(coatOf(w, e) * 8);
  return n && color ? `${color}~${n}` : color;
}
// Cuánto se destaca del suelo para el que lo busca: menos de 1 se confunde, más de 1 salta a la vista.
export function showsUp(w, grid, o) {
  if (!grid || !MOLTS.has(w.get(o, 'Species')?.id)) return 1;
  const c = coatOf(w, o);
  return coldFor(w, grid, o) ? 1.25 - 0.6 * c : 1 + 0.25 * c;
}
export function coatText(w, grid, e) {
  if (!MOLTS.has(w.get(e, 'Species')?.id)) return '';
  const c = coatOf(w, e), cold = grid && coldFor(w, grid, e);
  if (c < 0.06) return cold ? 'Vive en la nieve: el pelaje se le va a poner blanco en unos días.' : '';
  if (c > 0.94) return cold ? 'Pelaje blanco de invierno: en la nieve cuesta verlo.' : 'Tiene el pelaje blanco y acá no hay nieve: se lo ve de lejos, hasta que lo cambie.';
  return cold ? `Está cambiando el pelaje: ya tiene blanca una parte (${Math.round(c * 100)}%).` : `Le está volviendo su color: todavía tiene blanca una parte (${Math.round(c * 100)}%).`;
}

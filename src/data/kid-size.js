import { SPECIES } from './species.js';
import { TICKS_PER_DAY } from '../core/time.js';

// Cuánto mide una cría respecto de un grande de su especie. Lo usan el dibujo (render/entity-render.js) y su cuerpo si muere (systems/death.js).
// El que crece de a poco (el elefante): de recién nacido, menos de la mitad.
const slow = f => Math.round((0.42 + 0.36 * Math.min(1, f)) * 20) / 20;
export const kidSize = (id, ticks) => (SPECIES[id].grows ? slow(ticks / (SPECIES[id].adultDays * TICKS_PER_DAY)) : 0.65);
// La carne de una cría: mucho menos que la de un grande. Las presas chicas (un gazapo, un pollito) quedan igual: se comen de un bocado.
export const kidMeat = (id, k) => (SPECIES[id].meat < 10 ? 1 : k * k);

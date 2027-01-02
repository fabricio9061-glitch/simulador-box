// La mente de la rana: con quién y dónde pone. Hasta la v806 una vez por día ponían todas las que podían, de cualquier macho de la laguna. Ahora pone la que fue hasta el que
// cantaba, ahí mismo y en ese momento, si el agua le convence: con muchos renacuajos o peces cerca espera, y si está apurada se conforma.
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { taste, ageOf, kin } from './growing.js';
import { hash } from '../core/rng.js';
import { YEAR } from '../core/calendar.js?v=949';

const own = (f, k) => hash(f.e ?? 0, 419, k);
// ¿Está con huevos para poner? Cada una tarda lo suyo en volver a juntarlos, y la que come bien, menos.
export const frogRipe = (f, tick) => f.sex === 'F' && !f.young && (f.vf ?? 0.6) > 0.45 && tick - (f.laidAt ?? (own(f, 1) - 1) * YEAR * 0.35) > YEAR * (0.42 - 0.14 * (f.vf ?? 0.6)) && !breedBlockC(f);
// Qué tan llena de crías ve el agua (0: vacía; 1: a las suyas no les alcanzaría la comida).
export const kidsHere = (grid, L, cs) => (onesOf(grid, 'tadpole').reduce((n, c) => n + (c.k === 'tadpole' && !c.gone && c.L === L ? 1 : 0), 0) + (cs.spawn?.[L]?.length ?? 0) * 8) / 12;
// Cuánta espera aguanta: cuanto más hace que está lista, menos exigente.
export const settles = (f, tick) => Math.min(1, Math.max(0, (tick - (f.laidAt ?? 0)) / YEAR - 0.35));
export const accepts = (f, m, tick) => !kin(f, m) && taste(f, m) * 0.5 + Math.min(1, (m.charm ?? 1) / 4) * 0.6 > 0.5 - settles(f, tick) * 0.35 - mindOfC(f).bold * 0.05;
export const goodWater = (f, crowd) => crowd < 0.75 + mindOfC(f).bold * 0.3;
export const frogGrown = (f, tick) => ageOf(f, tick) > 0.65 + own(f, 2) * 0.3 - (f.vf ?? 0.6) * 0.1;

// La mente de la tortuga de tierra: con quién y cuándo pone. Hasta la v807 los machos cortejaban solo en la primera parte del año, todas ponían en la segunda y a los dos años justos
// eran grandes. Ahora (ielc.libguides.com/sdzg/factsheets/deserttortoise/reproduction):
// · El macho prueba cuando está calentito y con fuerzas. Ella es muy exigente: el que no le gusta se cansa de golpearla; al que le gusta, igual lo hace esperar.
// · Ella guarda lo que recibió hasta por años y pone cuando comió bien y encuentra tierra tibia. La flaca ese año no pone.
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { taste, kin, ageOf } from './growing.js';
import { hash } from '../core/rng.js';
import { YEAR } from '../core/calendar.js?v=919';

const own = (o, k) => hash(o.e ?? 0, 353, k);
export const holds = (f, tick) => !!f.dad && tick - (f.wed ?? tick) < 3 * YEAR;   // todavía guarda lo de su última pareja
export const open = (f, tick) => f.sex === 'F' && !f.young && !f.gone && (!f.dad || tick - (f.wed ?? 0) > (0.6 + own(f, 1) * 0.6) * YEAR);
export const wooed = (f, m) => kin(f, m) ? 0 : taste(f, m) * 0.7 + (m.sz ?? 1) * 0.15 + mindOfC(m).bold * 0.1;   // cuánto le gusta ese, de 0 a 1
export const picky = f => 0.42 + mindOfC(f).nervous * 0.1 - mindOfC(f).social * 0.05;
export const keenMale = (m, tick) => m.sex === 'M' && !m.young && (m.vf ?? 1) > 0.4 && tick > (m.courtAt ?? 0) && !breedBlockC(m);
export const laysNow = (f, tick, year) => holds(f, tick) && f.laidY !== year && (f.vf ?? 1) > 0.6 + own(f, 2) * 0.12 && (tick % YEAR) / YEAR > own(f, 3) * 0.5 && tick - (f.wed ?? 0) > 0.05 * YEAR && !breedBlockC(f);
export const tortGrown = (c, tick) => ageOf(c, tick) > 2.2 + own(c, 4) * 0.5 - (c.vf ?? 0.6) * 0.5;

// La herida que deja la mordida de un zombie (zombie.js): por medio día queda abierta, no se cura y se ve en el cuerpo. La tienen todos, también el inmune.
// Vive en el Brain o en la criatura: zbit = { at: cuándo lo mordieron por última vez, n: cuánta salud le sacaron, de 0 a 1 }.
import { TICKS_PER_DAY } from '../core/time.js';

const OPEN = TICKS_PER_DAY / 2;
export function wound(b, frac, tick) { const old = woundOf(b, tick) ? b.zbit.n : 0; b.zbit = { at: tick, n: Math.min(1, old + frac) }; }
// Cuán feo se ve, de 0 (cerrada) a 1.
export const woundOf = (b, tick) => (b?.zbit && tick - b.zbit.at < OPEN && tick >= b.zbit.at ? Math.min(1, 0.4 + Math.ceil(b.zbit.n * 6) / 8) : 0);

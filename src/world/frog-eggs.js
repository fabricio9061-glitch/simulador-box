// Cuántos huevos tiene una puesta de rana (v457): los mismos que renacuajos van a salir de ella. Se guarda en la puesta.
import { hash } from '../core/rng.js';
export const frogEggs = s => (s.n ??= 10 + Math.floor(hash(Math.round(s.x * 100), Math.round(s.y * 100), 91) * 6));

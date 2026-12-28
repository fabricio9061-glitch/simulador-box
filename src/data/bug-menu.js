import { FOODWEB } from './foodweb.js';
// Los bichos que come esa especie, sacados de su lista en la cadena alimentaria: así, el que picotea o escarba no se lleva cualquier cosa que pase.
const M = new Map();
export const bugMenu = id => { let s = M.get(id); if (!s) M.set(id, s = new Set((FOODWEB[id]?.eats ?? []).filter(k => FOODWEB[k]?.bug || k === 'spider' || k === 'nymph'))); return s; };

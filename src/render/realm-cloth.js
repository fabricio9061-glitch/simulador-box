// La ropa de cada aldeano es del color de su reino: la túnica o el vestido se tiñen con el mismo color del estandarte y la frontera.
// Cada uno tiene su tintada, apenas más clara u oscura, para que un pueblo no parezca una fila de iguales. Si el pueblo cambia de
// reino (una rebelión, una rendición), la ropa cambia con él. Al que murió se lo ve con lo que llevaba puesto (Carcass.town).
import { RACES } from '../data/races.js?v=637';
import { lampOf } from '../world/alien-folk.js?v=637';
import { hueShadeHex } from './pixel-light.js?v=637';

const TINT = [0.9, 1, 1, 1.1], dyed = new Map();
export function dressed(w, e, look0, grid) {
  const M = w.get(e, 'Brain')?.mad, who = w.get(e, 'Person') ?? w.get(e, 'Carcass')?.who ?? M?.was?.has?.Person;   // el zombie ya no es del pueblo, pero su cuerpo es el de su raza
  if (M?.z || w.get(e, 'Carcass')?.zed) return { ...look0, z: 1, ...(who?.race ? { race: who.race, skin: RACES[who.race].skins[who.tone ?? 0] } : {}), ...(who?.race === 'alien' ? { lamp: w.has(e, 'Carcass') ? lampOf(w, e) : '#c4ea62' } : {}) };
  const look = who?.race === 'alien' ? { ...look0, race: 'alien', skin: RACES.alien.skins[who.tone ?? 0], lamp: lampOf(w, e) } : who?.race === 'elf' ? { ...look0, race: 'elf', skin: RACES.elf.skins[who.tone ?? 0] } : who?.race === 'orc' ? { ...look0, race: 'orc', skin: RACES.orc.skins[who.tone ?? 0] } : who?.race === 'dwarf' ? { ...look0, race: 'dwarf', skin: RACES.dwarf.skins[who.tone ?? 0] } : look0;
  const town = w.get(e, 'Home')?.village ?? w.get(e, 'Carcass')?.town, col = town == null ? null : grid?.terrColors?.[town];
  if (!col) return look;                                                  // sin pueblo: su ropa de siempre
  const k = TINT[Math.floor(((e * 0.6180339) % 1) * 97) % TINT.length], key = col + k;
  let c = dyed.get(key);
  if (!c) dyed.set(key, c = k === 1 ? col : hueShadeHex(col, k));
  return { ...look, color: c };
}

// La ropa de cada aldeano es del color de su reino: la túnica o el vestido se tiñen con el mismo color del estandarte y la frontera.
// Cada uno tiene su tintada, apenas más clara u oscura, para que un pueblo no parezca una fila de iguales. Si el pueblo cambia de
// reino (una rebelión, una rendición), la ropa cambia con él. Al que murió se lo ve con lo que llevaba puesto (Carcass.town).
import { RACES } from '../data/races.js?v=699';
import { lampOf } from '../world/alien-folk.js?v=699';
import { hueShadeHex } from './pixel-light.js?v=699';

// El Mutágeno en la gente (world/mutagen-sick.js): enfermo, la piel se le pone rosada; al que se salvó le quedan para siempre el pelo rosado y un tono en la piel.
const PINK = [214, 72, 156], toxic = new Map();
function pinked(hex, f) {
  if (typeof hex !== 'string' || hex[0] !== '#' || hex.length !== 7) return hex;
  const k = hex + f; let c = toxic.get(k); if (!c) toxic.set(k, c = '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - f) + PINK[n] * f).toString(16).padStart(2, '0')).join('')); return c;
}
const stains = (b, look) => (b?.tox ? { ...look, skin: pinked(look.skin, b.tox.sev > 0.6 ? 0.42 : 0.3), hair: pinked(look.hair, b.stain ? 0.7 : 0) } : b?.stain ? { ...look, skin: pinked(look.skin, 0.14), hair: pinked(look.hair, 0.7) } : look);
const TINT = [0.9, 1, 1, 1.1], dyed = new Map();
export const dressed = (w, e, look0, grid) => stains(w.get(e, 'Brain'), clothed(w, e, look0, grid));
function clothed(w, e, look0, grid) {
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

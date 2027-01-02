// La ropa de cada aldeano es del color de su reino: la túnica o el vestido se tiñen con el mismo color del estandarte y la frontera.
// Cada uno tiene su tintada, apenas más clara u oscura, para que un pueblo no parezca una fila de iguales. Si el pueblo cambia de
// reino (una rebelión, una rendición), la ropa cambia con él. Al que murió se lo ve con lo que llevaba puesto (Carcass.town).
import { RACES } from '../data/races.js?v=947';
import { flips } from '../world/rewind.js?v=947';
import { lampOf } from '../world/alien-folk.js?v=947';
import { marksOf } from '../world/unicorn-curse.js?v=947';
import { hueShadeHex } from './pixel-light.js?v=947';

// El Mutágeno en la gente (world/mutagen-sick.js): enfermo, la piel se le pone rosada; al que se salvó le quedan para siempre el pelo rosado y un tono en la piel.
const PINK = [214, 72, 156], toxic = new Map();
function pinked(hex, f) {
  if (typeof hex !== 'string' || hex[0] !== '#' || hex.length !== 7) return hex;
  const k = hex + f; let c = toxic.get(k); if (!c) toxic.set(k, c = '#' + [1, 3, 5].map((i, n) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - f) + PINK[n] * f).toString(16).padStart(2, '0')).join('')); return c;
}
const stains = (b, look) => (b?.tox ? { ...look, skin: pinked(look.skin, b.tox.sev > 0.6 ? 0.42 : 0.3), hair: pinked(look.hair, b.stain ? 0.7 : 0) } : b?.stain ? { ...look, skin: pinked(look.skin, 0.14), hair: pinked(look.hair, 0.7) } : look);
const NEA_HAIR = ['#6e3a20', '#4a2c1c', '#8a4a26', '#3a2620'], furs = new Map();
function furry(c) { let r = furs.get(c); if (!r) { const n = [0xa3, 0x7c, 0x54]; furs.set(c, r = '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.24 + n[k] * 0.76).toString(16).padStart(2, '0')).join('')); } return r; }   // se visten con cueros: del color del grupo tienen apenas un dejo
const TINT = [0.9, 1, 1, 1.1], dyed = new Map();
// La media vida (world/unicorn-curse.js): la piel gris y clara. Los ojos hundidos y la mano manchada del que mató a un unicornio los dibuja rig-human.js.
const wans = new Map();
function paled(hex) { let c = wans.get(hex); if (!c) { const n = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), g = n[0] * 0.3 + n[1] * 0.59 + n[2] * 0.11, t = [g * 0.55 + 86, g * 0.55 + 88, g * 0.55 + 92]; wans.set(hex, c = '#' + n.map((v, i) => Math.round(v * 0.26 + t[i] * 0.74).toString(16).padStart(2, '0')).join('')); } return c; }
const cursed = (M, look) => (M && !look.z ? { ...look, skin: M.wan && look.skin?.length === 7 ? paled(look.skin) : look.skin, wan: M.wan, stain: M.stain } : look);
export const dressed = (w, e, look0, grid) => cursed(w.get(e, 'Carcass')?.who?.marks ?? marksOf(w.get(e, 'Brain'), w.get(e, 'Person')), stains(w.get(e, 'Brain'), clothed(w, e, look0, grid)));
function clothed(w, e, look0, grid) {
  const M = w.get(e, 'Brain')?.mad, who = w.get(e, 'Person') ?? w.get(e, 'Carcass')?.who ?? M?.was?.has?.Person;   // el zombie ya no es del pueblo, pero su cuerpo es el de su raza
  if (M?.z || w.get(e, 'Carcass')?.zed) return { ...look0, z: 1, ...(who?.race ? { race: who.race, skin: RACES[who.race].skins[who.tone ?? 0] } : {}), ...(who?.race === 'alien' ? { lamp: w.has(e, 'Carcass') ? lampOf(w, e) : '#c4ea62' } : {}) };
  const T = w.get(e, 'Brain')?.turn, turned = T ? flips(w.get(e, 'Brain'), e, grid?.tickNow ?? T.at) !== !!T.back : who?.race === 'neander';   // el Reloj: mientras cambia se lo ve de una manera y de la otra
  if (turned) look0 = { ...look0, race: 'neander', skin: RACES.neander.skins[(who?.race ? who.tone : e % RACES.neander.skins.length) ?? 0], hair: NEA_HAIR[e % NEA_HAIR.length] };
  if (who?.nea) look0 = { ...look0, nea: who.nea };                       // el hijo de neandertal y persona: la ceja y la nariz, a medio camino
  const look = who?.race === 'alien' ? { ...look0, race: 'alien', skin: RACES.alien.skins[who.tone ?? 0], lamp: lampOf(w, e) } : who?.race === 'elf' ? { ...look0, race: 'elf', skin: RACES.elf.skins[who.tone ?? 0] } : who?.race === 'orc' ? { ...look0, race: 'orc', skin: RACES.orc.skins[who.tone ?? 0] } : who?.race === 'dwarf' ? { ...look0, race: 'dwarf', skin: RACES.dwarf.skins[who.tone ?? 0] } : look0;
  const town = w.get(e, 'Home')?.village ?? w.get(e, 'Carcass')?.town, col = town == null ? null : grid?.terrColors?.[town];
  if (!col) return turned ? { ...look, color: '#a37c54' } : look;                                                  // sin pueblo: su ropa de siempre
  const k = TINT[Math.floor(((e * 0.6180339) % 1) * 97) % TINT.length], key = col + k;
  let c = dyed.get(key);
  if (!c) dyed.set(key, c = k === 1 ? col : hueShadeHex(col, k));
  return { ...look, color: turned ? furry(c) : c };
}

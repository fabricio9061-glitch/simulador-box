// La ropa de cada aldeano es del color de su reino: la túnica o el vestido se tiñen con el mismo color del estandarte y la frontera.
// Cada uno tiene su tintada, apenas más clara u oscura, para que un pueblo no parezca una fila de iguales. Si el pueblo cambia de
// reino (una rebelión, una rendición), la ropa cambia con él. Al que murió se lo ve con lo que llevaba puesto (Carcass.town).
import { hueShadeHex } from './pixel-light.js?v=340';

const TINT = [0.9, 1, 1, 1.1], dyed = new Map();
export function dressed(w, e, look, grid) {
  const town = w.get(e, 'Home')?.village ?? w.get(e, 'Carcass')?.town, col = town == null ? null : grid?.terrColors?.[town];
  if (!col) return look;                                                  // sin pueblo: su ropa de siempre
  const k = TINT[Math.floor(((e * 0.6180339) % 1) * 97) % TINT.length], key = col + k;
  let c = dyed.get(key);
  if (!c) dyed.set(key, c = k === 1 ? col : hueShadeHex(col, k));
  return { ...look, color: c };
}

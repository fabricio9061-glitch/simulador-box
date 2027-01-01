// La carne en una bolsa o un almacén. Cada una se guarda con su nombre (data/meats.js); para saber cuánta hay de todas juntas, o sacar «carne» sin importar cuál,
// se usa esto y nunca countOf(inv, 'meat'), que cuenta solo la que no tiene nombre.
import { DRIED, DRY_MEATS, RAW_MEATS, isMeat } from '../data/meats.js';
import { GOOD_FOODS } from '../data/harvest.js';
import { countOf, put, take } from './inventory.js';

const sum = (inv, L) => { let n = 0; if (inv) for (const k of L) n += inv.items?.[k] ?? 0; return n; };
export const meatIn = inv => sum(inv, RAW_MEATS);                          // la fresca
export const dryIn = inv => sum(inv, DRY_MEATS);                           // la seca
// Saca hasta n, empezando por la que más hay. Devuelve { carne: cuánta }.
export function takeMeat(inv, n, dry = false) {
  const out = {}; for (const k of (dry ? DRY_MEATS : RAW_MEATS).filter(k => countOf(inv, k) > 0).sort((a, b) => countOf(inv, b) - countOf(inv, a))) { if (n <= 0) break; const q = take(inv, k, n); if (q > 0) { out[k] = q; n -= q; } }
  return out;
}
export const amount = bag => Object.values(bag ?? {}).reduce((a, b) => a + b, 0);
export const putAll = (inv, bag) => { let n = 0; for (const k in bag) n += put(inv, k, bag[k]); return n; };
export const takeBag = (inv, bag) => { const out = {}; for (const k in bag) { const q = take(inv, k, bag[k]); if (q > 0) out[k] = q; } return out; };   // esas mismas, las que siga teniendo
// La que más hay, para nombrarla.
export const mainMeat = bag => Object.keys(bag ?? {}).filter(isMeat).sort((a, b) => bag[b] - bag[a])[0] ?? 'meat';

// Lo asado en un fogón o un asador: S.meat es cuánto hay y S.cuts de cuál. Lo de una partida vieja no tiene cuts: es carne a secas.
export function roast(S, bag) { S.meat = (S.meat ?? 0) + amount(bag); const C = (S.cuts ??= {}); for (const k in bag) C[k] = (C[k] ?? 0) + bag[k]; }
// Se sirve la que más le gusta (like) de las que hay.
export function serve(S, like) {
  S.meat--; const L = Object.keys(S.cuts ?? {}).filter(k => S.cuts[k] > 0); if (!L.length) return 'meat';
  const k = L.reduce((a, b) => (like(b) > like(a) ? b : a)); if (--S.cuts[k] <= 0) delete S.cuts[k]; return k;
}
export const richness = k => (GOOD_FOODS[k] ?? 0.22) / 0.22;               // cuánto llena al lado de una carne común
// El ahumadero de los orcos: S.cuts, de qué es lo que cuelga. Devuelve n ya secas.
export function smoked(S, n) {
  const out = {}, C = S.cuts ?? {}; for (const k in C) { const q = Math.min(C[k], n); if (q <= 0) continue; C[k] -= q; if (C[k] <= 0) delete C[k]; out[DRIED[k] ?? 'dmeat'] = (out[DRIED[k] ?? 'dmeat'] ?? 0) + q; n -= q; }
  if (n > 0) out.dmeat = (out.dmeat ?? 0) + n; return out;
}

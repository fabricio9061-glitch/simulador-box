// ¿Qué tan armada está una persona? Con armas, la gente está arriba de la pirámide: pelea con lobos, osos, jaguares
// y cocodrilos, y casi siempre gana. 0 = con las manos; 0.6 = con una herramienta (hacha, pico); 1 = soldado; 1.5 = con
// lanza; 2 = con espada. Los demás que están cerca ayudan (guarded en ai/senses.js).
import { RACE_ARMS } from '../data/race-arms.js?v=934';
export function armedOf(w, e) {
  if (!w?.has(e, 'Person')) return 0;
  const s = w.get(e, 'Soldier');
  if (s && RACE_ARMS[s.weapon]) return RACE_ARMS[s.weapon].might;       // un guerrero de otra raza
  if (s) return s.weapon === 'espada' ? 2 : s.weapon === 'lanza' ? 1.5 : 1;
  if ((w.get(e, 'Spear')?.uses ?? 0) > 0) return 1.2;                 // lanza de caza
  return w.get(e, 'Tool') || (w.get(e, 'Knife')?.uses ?? 0) > 0 ? 0.6 : 0;   // con una herramienta o un cuchillo
}
// Daño que le hace al animal que lo ataca (por cada golpe que se cruza).
export const strikeBack = a => a >= 1.5 ? 0.45 : a >= 1 ? 0.3 : a > 0 ? 0.15 : 0.05;
// ¿Pelea y caza con lo suyo, sin pasar a buscar una lanza? El soldado de la gente que ya tiene su arma, y de las otras razas solo el orco lancero.
// (El guardia recién nombrado todavía no tiene ninguna: contaba igual, y salía a cazar toros con las manos vacías.)
export const lancer = (w, e) => { const s = w.get(e, 'Soldier'); return !!s && (w.get(e, 'Person')?.race ? s.weapon === 'lanzaorca' : !!s.weapon); };

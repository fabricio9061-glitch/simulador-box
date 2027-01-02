// Cómo despiden los neandertales a sus muertos. Lo demás (enterarse, llorar, quién se ocupa) es igual para toda la gente: world/farewell.js.
// Cómo era de verdad, y qué sale de ahí:
// · Dejaban el cuerpo acostado de lado, con las piernas encogidas y a veces una mano bajo la cabeza, en un pozo poco hondo que cavaban sin herramientas de labrar.
//   En la cueva de Shanidar volvieron varias veces al mismo lugar, al lado de una piedra muy grande (cam.ac.uk/stories/shanidarz). No se conocen piras suyas.
// · Lo de las flores en la tumba está en duda: el polen lo pudieron llevar abejas que hacen su nido en la tierra
//   (livescience.com/archaeology/famous-neanderthal-flower-burial-debunked-because-pollen-was-left-by-burrowing-bees). Por eso acá no llevan flores.
// · Si les dejaban cosas también se discute. Acá lo decide cada uno: el que lo quería puede dejarle algo de lo que guardan, y muchos no dejan nada.
import { hash } from '../core/rng.js';
import { countOf } from '../entities/inventory.js';
import { isNeander } from '../data/races.js?v=928';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';

const KEEP = { stone: 'una piedra tallada', bones: 'un hueso', feather: 'una pluma' };
export const theirWay = (w, e) => isNeander(w, e);
export const GRAVE = { near: 5, apart: 3, dig: 230 };                         // casillas al fuego y a los refugios, y cuánto cuesta cavar con las manos y un hueso

// Qué le quiere dejar este, de lo que hay guardado junto al fuego. null: nada.
export function keepsake(w, e, store, W) {
  const [rel, like] = W.ties[e] ?? [null, 0], m = mindOf(w, e); if (!store || !rel || rel === 'rival') return null;
  const want = (rel === 'amigo' ? 0.1 + 0.3 * like : 0.35) + 0.35 * m.social + 0.5 * (hash(e, W.at, 77) - 0.5); if (want < 0.45) return null;
  const L = Object.keys(KEEP).filter(k => countOf(store, k) > 1); return L.length ? L[Math.floor(hash(e, 3, 41) * L.length)] : null;   // nunca lo último que les queda
}
export const gift = (w, e, k) => ({ k, by: nameOf(w, e) });
const list = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} y ${L.at(-1)}` : L[0]);
export const giftText = G => (G?.length ? list(G.map(g => `${g.by} le dejó ${KEEP[g.k] ?? 'algo'}`)) : '');
export const leftKeys = st => [...new Set((st.gifts ?? []).map(g => g.k[0]))].sort().join('');   // qué se ve sobre la tumba: b, f, s

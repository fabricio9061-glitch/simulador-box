// La carga con la que llega cada pueblo nuevo (el dueño, 29 dic: el kit se queda aunque no aparezca nada hecho, y los aldeanos también traen uno).
// La trae el primero al hombro, la deja en el suelo (Unpack, ai/jobs/start-jobs.js) y queda ahí como un bulto que se puede tocar. Es una por pueblo, no por persona.
import { put } from '../entities/inventory.js';

export const KIT = {
  human: { berries: 12, bread: 4, vseeds: 14, wood: 3, axe: 1 }, orc: { dmeat: 14, hide: 6, wood: 10, spear: 2, bones: 2 }, dwarf: { shroom: 16, pick: 2, axe: 1, stone: 6, wood: 5, vseeds: 8 },
  elf: { walnut: 10, apple: 6, berries: 8, mint: 2, chamomile: 2, vseeds: 12 }, alien: { glow: 14 },
  neander: { dmeat: 10, hide: 4, wood: 6, stone: 4, spear: 2 },
};
const WATER = { elf: 2, alien: 1 };                                         // riegos que traen: los elfos en un odre, para la semilla; los aliens en una esfera, para la primera cúpula
export function giveKit(w, v, e, tick) { v.kit = { who: e, until: tick + 700 }; w.get(e, 'Brain').loaded = 1; w.get(e, 'Brain').nextThink = tick; }
export function dropKit(w, v) {
  const K = v.kit; if (!K) return false; v.kit = undefined; const b = w.get(K.who, 'Brain'), st = w.get(v.storage, 'Structure'), inv = w.get(v.storage, 'Inventory'), r = v.race ?? 'human'; if (b) b.loaded = undefined; if (!st || !inv) return false;
  for (const [k, n] of Object.entries(KIT[r])) put(inv, k, n); st.pack = r; if (WATER[r]) st.water = WATER[r]; return true;
}
// Si al que la traía le pasó algo, la carga queda donde iba a dejarla.
export function kitSystem(w, v, tick) { const K = v.kit; if (K && (tick > K.until || !w.has(K.who, 'Health') || w.has(K.who, 'Carcass'))) dropKit(w, v); }

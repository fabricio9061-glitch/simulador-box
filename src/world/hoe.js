// La azada: sin una en la mano no se ara. La hace el que va a trabajar el campo, con lo que haya en el almacén (piedra
// atada a un palo, un omóplato, o madera endurecida al fuego) y, con herrería, de hierro. Se gasta con cada casilla arada.
import { countOf, take, put } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';

// uses: casillas que ara antes de romperse; slow: cuánto tarda (1 = lo normal). De la mejor a la peor.
export const HOES = {
  ihoe: { name: 'azada de hierro', uses: 150, slow: 0.65 },
  hoe: { name: 'azada de piedra', uses: 50, slow: 1 },
  bhoe: { name: 'azada de hueso', uses: 40, slow: 1.1 },
  whoe: { name: 'azada de madera', uses: 25, slow: 1.35 },
};
const KINDS = Object.keys(HOES);
export const hoeOf = (w, e) => w.get(e, 'Hoe') ?? null;
export const hoesIn = inv => KINDS.reduce((n, k) => n + countOf(inv, k), 0);
export const canTill = (w, e, store) => w.has(e, 'Hoe') || hoesIn(store) > 0;

// Agarra del almacén la mejor que haya. Las usadas guardan lo que les queda (v.hoeWear).
export function takeHoe(w, e, store, v) {
  const k = KINDS.find(q => countOf(store, q) > 0);
  if (!k || !take(store, k, 1)) return false;
  w.add(e, 'Hoe', { kind: k, uses: v?.hoeWear?.[k]?.pop() ?? HOES[k].uses });
  return true;
}
export function returnHoe(w, e, store, v) {
  const h = hoeOf(w, e);
  if (!h || !store) return;
  put(store, h.kind, 1);
  if (v && h.uses < HOES[h.kind].uses) ((v.hoeWear ??= {})[h.kind] ??= []).push(h.uses);
  w.remove(e, 'Hoe');
}

// ¿Hace falta hacer una azada? Una cada cuatro adultos, y no más de las que pide la tierra marcada sin arar (v.toTill).
export function wantedHoe(w, v, store, adults, smithy) {
  if (!v.toTill || w.get(v.storage, 'Structure')?.kind === 'stash') return null;   // primero, el campamento
  let have = hoesIn(store);
  for (const e of w.query('Person', 'Home')) {
    if ((w.get(e, 'Home').village ?? 0) !== (v.id ?? 0)) continue;
    const b = w.get(e, 'Brain');
    if (w.has(e, 'Hoe') && b?.task === 'farmer') have++;                      // la del que ahora hace otra cosa no cuenta
    have += hoesIn(w.get(e, 'Inventory'));
    if (b?.job?.type === 'Craft' && HOES[b.job.recipe]) have++;
  }
  if (have >= Math.min(Math.max(1, Math.ceil(adults / 4)), Math.ceil(v.toTill / 12))) return null;
  const wood = countOf(store, 'wood');
  if (smithy && countOf(store, 'iron') >= 1 && wood >= 1) return 'ihoe';
  if (countOf(store, 'stone') >= 1 && wood >= 1) return 'hoe';
  if (countOf(store, 'bones') >= 1 && wood >= 1) return 'bhoe';
  return wood >= 4 ? 'whoe' : null;
}
// Quien la hace se la queda en la mano si no tenía.
export function keepMadeHoe(w, e, kind) {
  if (!HOES[kind] || w.has(e, 'Hoe') || lifeStage(w, e) === 'young') return false;
  w.add(e, 'Hoe', { kind, uses: HOES[kind].uses });
  return true;
}
export function hoeText(w, e) {
  const h = hoeOf(w, e);
  return h ? `Tiene una ${HOES[h.kind].name} (le alcanza para arar ${h.uses} ${h.uses === 1 ? 'casilla' : 'casillas'} más)` : '';
}

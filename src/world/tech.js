import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';

// Progresión: en el modo "Desde cero" algunas obras se desbloquean con población, recursos o lo ya construido.
// Una vez desbloqueada, queda para siempre. Cada requisito tiene un texto para mostrar en la ficha bloqueada.
export const TECH = {
  gate: { need: 'una cerca terminada', ok: s => s.fences >= 1 },
  wall: { need: '10 de piedra en el almacén', ok: s => s.stone >= 10 },
  barracks: { need: '8 adultos en la aldea', ok: s => s.adults >= 8 },
  mill: { need: '3 viviendas y 20 de trigo guardado', ok: s => s.huts >= 3 && s.wheat >= 20 },
  healer: { need: '4 viviendas o un aldeano enfermo', ok: s => s.huts >= 4 || s.sick > 0 },
  bridge: { need: '2 viviendas en la aldea', ok: s => s.huts >= 2 },
  dock: { need: '2 viviendas en la aldea', ok: s => s.huts >= 2 },
  smithy: { need: '8 adultos y 15 de piedra en el almacén', ok: s => s.adults >= 8 && s.stone >= 15 },
  plaza: { need: '3 viviendas y 8 de piedra en el almacén', ok: s => s.huts >= 3 && s.stone >= 8 },
  apiary: { need: '4 viviendas en la aldea', ok: s => s.huts >= 4 },
  press: { need: '10 aceitunas o semillas de girasol en el almacén', ok: s => s.oily >= 10 },
  lookout: { need: '3 viviendas en la aldea', ok: s => s.huts >= 3 },
  rack: { need: '2 viviendas en la aldea', ok: s => s.huts >= 2 },
  market: { need: '3 viviendas en la aldea', ok: s => s.huts >= 3 },
  castle: { need: '4 viviendas y 12 de piedra en el almacén', ok: s => s.huts >= 4 && s.stone >= 12 },
  tavern: { need: '6 viviendas y 8 adultos', ok: s => s.huts >= 6 && s.adults >= 8 },
};

function snapshot(w, grid, village) {
  const inv = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  let adults = 0;
  for (const e of w.query('Person', 'Health')) if (lifeStage(w, e) !== 'young') adults++;
  let fences = 0;
  for (let i = 0; i < grid.built.length; i++) if (grid.built[i] === 1) { fences = 1; break; }
  return { sick: [...w.query('Sick')].length, adults, fences, huts: village.huts.length, stone: countOf(inv, 'stone'), wheat: countOf(inv, 'wheat'), oily: countOf(inv, 'olive') + countOf(inv, 'sunseed') };
}

export const isUnlocked = (village, id) => !TECH[id] || !village || village.auto !== false || (village.unlocked ?? []).includes(id);

// Cada medio día revisa qué se desbloqueó. Devuelve los nombres nuevos (para avisar).
export function techSystem(w, grid, village, tick) {
  if (!village || village.auto !== false || tick % 300) return [];
  const s = snapshot(w, grid, village), fresh = [];
  village.unlocked ??= [];
  for (const [id, t] of Object.entries(TECH)) if (!village.unlocked.includes(id) && t.ok(s)) { village.unlocked.push(id); fresh.push(id); }
  return fresh;
}

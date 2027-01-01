// Cómo empieza un pueblo de otra raza: sin nada hecho, igual que la gente. Al ponerlos no aparece nada levantado: el primero deja su carga en el suelo
// (arrival-kit.js), marcan el lugar en el suelo y ahí van haciendo su primera obra de a poco, a la vista (el dueño, 29 dic). El trabajo está en ai/jobs/start-jobs.js.
// · Los orcos tallan el tótem con madera que cortan. · Los enanos cavan la boca del túnel y la sostienen con puntales.
// · Los neandertales rodean un pozo de piedras y prenden el hogar.
// · Los elfos plantan una semilla y le traen agua hasta que el árbol madre prende. · Los aliens derriten la tierra con luz y le dan forma a la cápsula.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { nameOf } from './family.js';
import { newCapsule, storeOf } from './alien-folk.js?v=895';
import { gateOpen } from './dwarf-folk.js?v=895';
import { heartUp, seedIn } from './elf-folk.js?v=895';
import { totemUp } from './orc-folk.js?v=895';
import { hearthUp } from './neander-folk.js?v=895';

export const FIRST = {                                                      // parts: en cuántas veces se hace. need(k): qué lleva la parte k
  orc: { name: 'Tótem a medio tallar', parts: 6, need: () => 'wood' }, dwarf: { name: 'Túnel a medio cavar', parts: 9, need: k => (k >= 6 ? 'wood' : null) },
  elf: { name: 'Semilla del árbol madre', parts: 5, need: k => (k ? 'water' : 'seed') }, alien: { name: 'Cápsula a medio formar', parts: 10, need: () => null },
  neander: { name: 'Hogar a medio armar', parts: 5, need: k => (k >= 3 ? 'wood' : null) },
};
export const FOOD = { orc: ['boarDry', 3], dwarf: ['shroom', 3], elf: ['walnut', 3], alien: ['glow', 3], neander: ['deerDry', 2] };   // lo que traen en la mano
const isUp = st => !!(st.capsule || st.gate || st.totem || st.heart || st.hearth);
export const starting = (w, v) => { const st = v?.race && w.has(v.storage, 'Structure') ? w.get(v.storage, 'Structure') : null; return st && !isUp(st) ? st : null; };
export const doneOf = st => st.rise?.n ?? 0;
export const nextNeed = (v, st) => FIRST[v.race].need(doneOf(st));
// La madera que falta juntar para poder terminarla.
export const woodShort = (w, v, st) => { let n = 0; for (let k = doneOf(st); k < FIRST[v.race].parts; k++) if (FIRST[v.race].need(k) === 'wood') n++; return n - countOf(storeOf(w, v), 'wood'); };
export const newRise = v => ({ race: v.race, n: 0, left: 0, by: [] });                    // n: partes hechas. left: lo que le falta a la que está en marcha
export const seedOf = (w, v, e) => seedIn(w.get(e, 'Inventory')) ?? seedIn(storeOf(w, v));

const TOLD = {
  orc: n => `${n} terminó de tallar el tótem y lo clavó: ahí está el campamento`, dwarf: n => `${n} puso el último puntal: la boca del túnel quedó abierta`,
  elf: n => `Prendió la semilla que plantó ${n}: ya asoma el árbol madre`, alien: n => `${n} cerró la cápsula: ya tienen dónde guardar la comida`,
  neander: n => `${n} prendió el hogar: ahí van a comer, a dormir cerca y a cuidarse`,
};
// Una parte más. Devuelve true si con esa quedó en pie.
export function riseOne(w, grid, v, who, rng, tick) {
  const st = starting(w, v); if (!st) return true; const R = (st.rise ??= newRise(v)), p = w.get(v.storage, 'Position'); R.n++; R.left = 0; if (!R.by.includes(who)) R.by.push(who);
  if (R.n < FIRST[v.race].parts) return false;
  st.rise = st.pack = undefined; v.raised = true; if (v.race === 'alien' && st.water) { v.sphere = 1; } st.water = undefined;                                     // raised: main.js corre las plantas y piedras que quedaron tapadas
  if (v.race === 'orc') totemUp(st, grid); else if (v.race === 'elf') heartUp(st, grid); else if (v.race === 'dwarf') gateOpen(st, grid, Math.floor(p.x), Math.floor(p.y), rng); else if (v.race === 'neander') hearthUp(st, grid); else newCapsule(st, grid);
  (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: TOLD[v.race](nameOf(w, who)), w: 1 }); return true;
}

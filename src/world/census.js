// Cómo anda cada pueblo, para las fichas «Pueblos» y «Oficios» de Civilizaciones (ui/town-card.js). Solo lee: cuenta a la gente una por una
// y dice qué les falta mirando lo mismo que miran ellos para repartirse las tareas (tasks.js) y planear las obras (build.js).
import { SPECIES } from '../data/species.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { FOODS, foodIn } from '../ai/jobs/villager-jobs.js';
import { demand } from './build.js';
import { hoesIn } from './hoe.js';
import { allVillages, factionOf, vidOf } from './kingdoms.js';
import { TASKS } from './tasks.js';
import { nameOf } from './family.js';
import { DISEASES } from './disease.js';
import { pantryOf } from './pantry.js?v=944';

const id = v => v.id ?? 0, many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export const storeOfTown = (w, v) => (v.storage != null ? w.get(v.storage, 'Inventory') ?? null : null);

// La gente viva de cada pueblo: { número del pueblo: [personas] }.
export function folkByTown(w) {
  const out = {};
  for (const e of w.query('Person', 'Health', 'Home')) if (!w.has(e, 'Carcass')) (out[vidOf(w, e)] ??= []).push(e);
  return out;
}
// Para cuántos días alcanza lo guardado, según lo que llena cada comida y el hambre que da un día.
const withHomes = (w, v, inv) => { const items = { ...inv?.items }; for (const h of v.huts ?? []) for (const [k, q] of Object.entries(pantryOf(w, h)?.items ?? {})) items[k] = (items[k] ?? 0) + q; return inv && { items }; };   // lo del almacén y lo de cada casa
const daysLeft = (inv, n) => (inv && n ? Object.entries(FOODS).reduce((a, [k, fill]) => a + countOf(inv, k) * fill, 0) * SPECIES.human.hungerDays / n : 0);

const cap = t => t[0].toUpperCase() + t.slice(1), list = L => (L.length > 6 ? [...L.slice(0, 5), `${L.length - 5} más`] : L).join(', ').replace(/, ([^,]*)$/, ' y $1'), names = (w, L) => list(L.map(e => nameOf(w, e)));
// Lo que les falta, de lo más urgente a lo menos: [dibujo, qué pasa, urgencia de 0 a 1, quiénes son o qué quiere decir].
function lacks(w, grid, v, T) {
  const out = [], inv = T.inv, add = (icon, text, k, who = '') => out.push([icon, text, k, who]), at = k => (inv ? countOf(inv, k) : 0);
  if (v.evac) add('danger', 'buscan un lugar más seguro para vivir', 0.95);
  else if (!v.center || !inv) { add('home', 'todavía no armaron el campamento', 0.9); return out; }
  if (T.hungry) add('alarm', many(T.hungry, 'persona tiene mucha hambre', 'personas tienen mucha hambre'), 1, `${names(w, T.who.hungry)}.`);
  if (T.days < 1) add('bread', T.food ? 'casi no queda comida guardada' : 'no queda nada de comida guardada', 0.95); else if (T.days < 2) add('bread', 'queda poca comida guardada', 0.6, `Alcanza para menos de dos días.`);
  if (T.homeless) add('home', many(T.homeless, 'persona no tiene casa', 'personas no tienen casa'), 0.4 + 0.4 * T.homeless / T.n, `${names(w, T.who.homeless)} ${T.homeless === 1 ? 'todavía duerme' : 'todavía duermen'} afuera o en un refugio.`);
  const cured = T.people.some(e => w.has(e, 'Healer'));
  if (T.sick) add('leaf', cured ? many(T.sick, 'persona enferma', 'personas enfermas') : `${many(T.sick, 'persona enferma', 'personas enfermas')} y nadie que cure`, cured ? 0.45 : 0.7, `${cap(list(T.who.sick.map(e => `${nameOf(w, e)}: ${DISEASES[w.get(e, 'Sick').kind]?.name ?? 'enfermedad'}`)))}.`);
  for (const [k, icon, name] of [['wood', 'log', 'madera'], ['stone', 'rock', 'piedra']]) { const n = Math.ceil(demand(grid, k, v) - at(k)); if (n > 0) add(icon, `faltan ${n} de ${name} para terminar las obras`, 0.35); }
  if (v.plan?.woodGap > 0) add('fire', `faltan ${Math.ceil(v.plan.woodGap)} de leña para no pasar frío`, 0.65);
  if (v.toTill && !hoesIn(inv) && !T.people.some(e => w.has(e, 'Hoe'))) add('axe', 'falta una azada para arar el campo', 0.5);
  if (v.toSow && !at('seeds') && !at('vseeds')) add('seed', 'faltan semillas para sembrar lo que ya araron', 0.5);
  return out.sort((a, b) => b[2] - a[2]);
}

// En qué anda cada uno. Una persona cae en un solo grupo, el primero que le toca.
const GROUPS = [['leader', 'crown', 'Quien manda'], ['trader', 'sack', 'De viaje a comerciar'], ['healer', 'leaf', 'Curan a los enfermos'], ['soldier', 'sword', 'Guerreros'],
  ['farmer', 'wheat', 'Granjeros'], ['herder', 'milk', 'Pastores'], ['builder', 'plan', 'Constructores'], ['logger', 'axe', 'Leñadores'], ['miner', 'pick', 'Mineros'], ['fisher', 'fish', 'Pescadores'],
  ['gatherer', 'berry', 'Recolectores'], ['hunter', 'meat', 'Cazadores'], ['crafter', 'pot', 'Artesanos'], ['keeper', 'chest', 'Tienen tienda'], ['none', 'calm', 'Sin tarea por ahora'], ['kid', 'heart', 'Chicos']];
export function jobOf(w, e) {
  const b = w.get(e, 'Brain');
  if (lifeStage(w, e) === 'young') return 'kid';
  return w.has(e, 'Leader') ? 'leader' : b?.trade || b?.envoy || b?.tie ? 'trader' : w.has(e, 'Healer') ? 'healer' : w.has(e, 'Soldier') ? 'soldier' : TASKS[b?.task] ? b.task : 'none';
}
// El oficio de uno, dicho de él o de ella. Quien manda lleva su cargo (rankLabel, en realm.js).
const ONE = { trader: ['Comerciante', 'Comerciante'], healer: ['Sanador', 'Sanadora'], soldier: ['Guerrero', 'Guerrera'], farmer: ['Granjero', 'Granjera'], herder: ['Pastor', 'Pastora'], builder: ['Constructor', 'Constructora'], logger: ['Leñador', 'Leñadora'], miner: ['Minero', 'Minera'],
  fisher: ['Pescador', 'Pescadora'], gatherer: ['Recolector', 'Recolectora'], hunter: ['Cazador', 'Cazadora'], crafter: ['Artesano', 'Artesana'], keeper: ['Tendero', 'Tendera'], none: ['Sin tarea por ahora', 'Sin tarea por ahora'], kid: ['Chico', 'Chica'], leader: ['Quien manda', 'Quien manda'] };
export function tradeOf(w, e) { const k = jobOf(w, e), g = GROUPS.find(q => q[0] === k); return { k, icon: g[1], name: w.get(e, 'Brain')?.envoy ? (w.get(e, 'Sex')?.sex === 'F' ? 'Enviada' : 'Enviado') : w.get(e, 'Brain')?.tie ? 'De visita' : ONE[k][w.get(e, 'Sex')?.sex === 'F' ? 1 : 0] }; }
export function jobsOf(w, people) {
  const by = {}; for (const e of people) (by[jobOf(w, e)] ??= []).push(e);
  return GROUPS.filter(([k]) => by[k]).map(([k, icon, name]) => ({ k, icon, name, who: by[k] }));
}
// Las tareas que ahora no hace nadie.
export const idleJobs = jobs => GROUPS.filter(([k]) => TASKS[k] && k !== 'keeper' && !jobs.some(j => j.k === k)).map(g => g[2].toLowerCase());

export function townLook(w, grid, v, people = folkByTown(w)[id(v)] ?? []) {
  const inv = storeOfTown(w, v), n = people.length, f = factionOf(v), T = { v, id: id(v), name: f.name, color: f.color, people, n, inv, food: inv ? foodIn(withHomes(w, v, inv)) : 0, days: daysLeft(withHomes(w, v, inv), n), beds: 0, homeless: 0, hungry: 0, sick: 0, kids: 0, who: { homeless: [], hungry: [], sick: [] } };
  for (const h of v.huts ?? []) T.beds += w.get(h, 'Structure')?.beds ?? 0;
  for (const e of people) {
    const hut = w.get(e, 'Home').hut;
    if (hut == null || !w.has(hut, 'Structure')) { T.homeless++; T.who.homeless.push(e); }
    if ((w.get(e, 'Needs')?.hunger ?? 1) < 0.2) { T.hungry++; T.who.hungry.push(e); }
    if (w.has(e, 'Sick')) { T.sick++; T.who.sick.push(e); }
    if (lifeStage(w, e) === 'young') T.kids++;
  }
  T.lacks = lacks(w, grid, v, T);
  return T;
}
// Todos los pueblos con gente, del más grande al más chico.
export function allTowns(w, grid, root) {
  const by = folkByTown(w);
  return allVillages(root).filter(v => by[id(v)]).map(v => townLook(w, grid, v, by[id(v)])).sort((a, b) => b.n - a.n || a.id - b.id);
}
export const daysText = d => (d >= 10 ? 'comida para más de 10 días' : d >= 1 ? `comida para ${many(Math.floor(d), 'día', 'días')}` : 'comida para menos de un día');

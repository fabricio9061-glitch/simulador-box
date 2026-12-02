import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { foundVillage } from './village.js';
import { allVillages, factionOf } from './kingdoms.js';
import { relation } from './diplomacy.js';
import { childrenOf, nameOf } from './family.js';

// Colonias: cuando una aldea se llena (12 habitantes y 5 casas), una pareja joven (dos si son 16 o más) se va con sus hijos y
// provisiones a fundar un pueblo nuevo a unas 30-50 casillas. La colonia tiene su propio nombre y un color parecido
// al de su madre, crece sola y empieza aliada con ella. Como mucho 7 aldeas en el mapa, y una colonia cada 12 días por aldea.
const PEOPLE = 12, HUTS = 5, MAX_TOWNS = 7, EVERY = 12 * TICKS_PER_DAY;
const NAMES = ['Brisaclara', 'Sauceda', 'Altamira', 'Robledal', 'Fuentesol', 'Lomaverde', 'Villacorza', 'Peñaroja', 'Valleluz', 'Arroyuelo'];

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + 255 * k).toString(16).padStart(2, '0')).join('');

// Parejas que pueden irse: los dos adultos, sanos, sin cargo (ni líder ni soldado) y viviendo en esta aldea.
function settlersOf(w, v, rng, pairsMax) {
  const free = e => e != null && w.has(e, 'Person') && w.has(e, 'Health') && (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0)
    && lifeStage(w, e) === 'adult' && !w.has(e, 'Leader') && !w.has(e, 'Soldier') && !w.has(e, 'Sick');
  const pairs = [];
  for (const e of w.query('Person', 'Family')) {
    const p = w.get(e, 'Family').partner;
    if (e < p && free(e) && free(p)) pairs.push([e, p]);
  }
  pairs.sort(() => rng() - 0.5);
  const out = [];
  for (const [a, b] of pairs.slice(0, pairsMax)) out.push(a, b);
  if (!out.length) {                                                   // sin parejas libres: se van un soltero y una soltera
    const single = [...w.query('Person', 'Family')].filter(e => free(e) && w.get(e, 'Family').partner == null).sort(() => rng() - 0.5);
    const m = single.find(e => w.get(e, 'Sex')?.sex === 'M'), f = single.find(e => w.get(e, 'Sex')?.sex === 'F');
    if (m != null && f != null) out.push(m, f);                      // sin un hombre y una mujer no hay pueblo que crezca
  }
  for (const a of [...out]) for (const c of childrenOf(w, a))
    if (!out.includes(c) && lifeStage(w, c) === 'young' && (w.get(c, 'Home')?.village ?? 0) === (v.id ?? 0)) out.push(c);
  return out;
}

export function colonySystem(w, grid, root, rng, tick, pop = []) {
  if (!root || tick % TICKS_PER_DAY !== TICKS_PER_DAY / 2) return null;    // al mediodía
  const towns = allVillages(root);
  if (towns.length >= MAX_TOWNS) return null;
  for (const v of towns) {
    if (v.auto === false && (v.id ?? 0) !== 0) continue;
    if ((pop[v.id ?? 0] ?? 0) < PEOPLE || (v.huts?.length ?? 0) < HUTS || tick - (v.colonyAt ?? 0) < EVERY || v.storage == null) continue;
    const settlers = settlersOf(w, v, rng, (pop[v.id ?? 0] ?? 0) >= 16 ? 2 : 1);
    if (settlers.length < 2) continue;
    const id = Math.max(...towns.map(t => t.id ?? 0)) + 1;
    const centers = towns.map(t => t.center);
    const opts = { id, avoid: centers, minDist: 26, near: [v.center[0], v.center[1], 52], tries: 600 };
    for (const e of settlers) {                                         // dejan su choza vieja
      const h = w.get(e, 'Home'), st = h?.hut != null && w.get(h.hut, 'Structure');
      if (st) st.owners = st.owners.filter(o => o !== e);
    }
    const c = foundVillage(w, grid, rng, false, { ...opts, settlers });
    if (!c) { v.colonyAt = tick; continue; }                         // sin lugar: se quedan y vuelven a buscar casa
    const used = new Set(towns.map(t => factionOf(t).name));
    const mother = factionOf(v);
    c.faction = { name: NAMES.find(n => !used.has(n)) ?? `Nueva ${mother.name}`, color: shade(mother.color, 0.38) };
    c.mother = v.id ?? 0;
    // provisiones que se llevan del almacén
    const from = w.get(v.storage, 'Inventory').items, to = w.get(c.storage, 'Inventory').items;
    for (const [k, n] of [['wood', 20], ['stone', 6], ['wheat', 10], ['bread', 6], ['berries', 10], ['seeds', 6]]) {
      const take = Math.min(n, Math.max(0, (from[k] ?? 0) - 8));
      if (take > 0) { from[k] -= take; to[k] = (to[k] ?? 0) + take; }
    }
    root.rivals.push(c);
    const r1 = relation(v, id), r2 = relation(c, v.id ?? 0);
    r1.opinion = r2.opinion = 0.8; r1.state = r2.state = 'ally'; r1.since = r2.since = tick; r1.seeded = r2.seeded = true;
    for (const t of towns) if (t !== v) {                                // los demás reinos la ven como ven a la madre, más tibio
      const o = relation(t, v.id ?? 0).opinion * 0.5, a = relation(t, id), b = relation(c, t.id ?? 0);
      a.opinion = b.opinion = o; a.seeded = b.seeded = true;
    }
    v.colonyAt = c.colonyAt = c.founded = tick;
    const adults = settlers.filter(e => lifeStage(w, e) === 'adult').map(e => nameOf(w, e));
    const text = `${adults.join(', ')} partieron de ${mother.name} y fundaron la colonia de ${c.faction.name}`;
    log(v, tick, text); log(c, tick, text);
    if ((v.id ?? 0) !== 0) log(root, tick, `${mother.name} fundó una colonia: ${c.faction.name}`);
    return c;                                                            // una por día como mucho
  }
  return null;
}

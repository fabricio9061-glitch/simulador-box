import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { allVillages, factionOf } from './kingdoms.js';
import { relation } from './diplomacy.js';
import { nameOf } from './family.js';

// Caravanas: una vez por día cada aldea mira qué le sobra y qué le falta. Si un reino vecino que no está en guerra
// necesita lo que sobra y tiene lo que falta, manda a un comerciante con 8 unidades a cambiarlas.
// El comercio mejora la relación entre los dos reinos, y de tanto ir y venir se forman caminos entre las aldeas.
export const LOAD = 8;
const GOODS = ['wood', 'stone', 'berries', 'wheat', 'bread', 'fish', 'meat', 'wool', 'milk'];
const store = (w, v) => (v.storage != null ? w.get(v.storage, 'Inventory') : null);
const spare = (inv, k) => countOf(inv, k) - (k === 'wood' || k === 'stone' ? 20 : 12);   // lo que sobra después de una reserva
const short = (inv, k) => countOf(inv, k) < (k === 'wood' || k === 'stone' ? 12 : 8);
const wants = (mine, theirs, k) => short(mine, k) || countOf(mine, k) * 3 < countOf(theirs, k);   // le falta o el otro tiene el triple

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }

export function tradeSystem(w, root, rng, tick) {
  if (!root || tick % TICKS_PER_DAY !== TICKS_PER_DAY / 4) return;   // a media mañana
  const towns = allVillages(root);
  for (const v of towns) {
    if (v.caravan && v.caravan.until > tick && w.has(v.caravan.trader, 'Brain')) continue;
    v.caravan = null;
    const mine = store(w, v);
    if (!mine) continue;
    let best = null;
    for (const u of towns) {
      if (u === v || relation(v, u.id ?? 0).state === 'war') continue;
      const theirs = store(w, u);
      if (!theirs) continue;
      for (const give of GOODS) {
        if (spare(mine, give) < LOAD || !wants(theirs, mine, give)) continue;
        for (const get of GOODS) {
          if (get === give || spare(theirs, get) < LOAD || !wants(mine, theirs, get)) continue;
          const score = rng() + (relation(v, u.id ?? 0).state === 'ally' ? 0.5 : 0);
          if (!best || score > best.score) best = { u, give, get, score };
        }
      }
    }
    if (!best) continue;
    const trader = [...w.query('Person', 'Health', 'Home')].find(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0)
      && lifeStage(w, e) === 'adult' && !w.has(e, 'Soldier') && !w.has(e, 'Leader') && !w.has(e, 'Sick') && !w.has(e, 'Pregnancy'));
    if (trader == null) continue;
    v.caravan = { to: best.u.id ?? 0, give: best.give, get: best.get, trader, until: tick + 2 * TICKS_PER_DAY };
    log(v, tick, `${nameOf(w, trader)} salió en caravana hacia ${factionOf(best.u).name}`);
  }
}

// Al llegar: entrega, recibe y los dos reinos se aprecian un poco más.
export function closeDeal(w, v, u, inv, tick) {
  const c = v.caravan, theirs = store(w, u);
  const given = Math.min(LOAD, countOf(inv, c.give));
  if (given) { inv.items[c.give] -= given; theirs.items[c.give] = (theirs.items[c.give] ?? 0) + given; }
  const got = Math.min(LOAD, Math.max(0, countOf(theirs, c.get)));
  if (got) { theirs.items[c.get] -= got; inv.items[c.get] = (inv.items[c.get] ?? 0) + got; }
  const r1 = relation(v, u.id ?? 0), r2 = relation(u, v.id ?? 0);
  r1.opinion = r2.opinion = Math.min(1, r1.opinion + 0.08);
  return { given, got };
}

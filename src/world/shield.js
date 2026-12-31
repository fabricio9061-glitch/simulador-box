// El escudo del soldado: tablas de madera forradas en cuero. Se lo hace en el cuartel, después de la lanza, y lo lleva a la espalda; en la
// pelea lo pone adelante. Para el golpe que ve venir (de frente y despierto), más seguido cuanto más experiencia tiene, y cada golpe
// que para lo va astillando, hasta que se parte y tiene que hacerse otro. Soldier.shield: lo que le queda de aguante.
import { countOf } from '../entities/inventory.js';
import { burst } from '../core/fx.js';
import { WEAPONS } from './military.js';
import { raceArm } from './race-army.js?v=832';
import { gripBy } from './clinch.js?v=832';

export const SHIELD = { cost: { wood: 2, hide: 1 }, lasts: 130 };          // lasts: cuánto daño para antes de partirse
const THROUGH = 0.15;                                                      // lo que igual le llega al brazo
export const blockOdds = s => Math.min(0.75, 0.4 + s.xp / 350);

// Le tiran un golpe o una flecha a t desde donde está `from`. Devuelve cuánto daño le llega de verdad.
export function guardHit(w, t, from, dmg, tick, rng = Math.random) {
  if (typeof t === 'number' && gripBy(t)) return dmg;                      // está sujetando a otro: el escudo lo tiene a la espalda (clinch.js)
  const g = typeof t === 'number' && !(w.get(t, 'Soldier')?.shield > 0) ? w.get(t, 'Brain')?.gear : null; if (g?.k === 'escudo' && dmg > 0) return hideShield(w, t, from, dmg, tick, rng, g);
  const s = typeof t === 'number' && w.get(t, 'Soldier'), b = s && w.get(t, 'Brain');
  if (!(s?.shield > 0) || !(dmg > 0) || !b || b.asleep || b.inside || b.job?.type === 'Flee') return dmg;
  const p = w.get(t, 'Position'), dx = from.x - p.x;
  if (Math.abs(dx) > 0.25 && Math.sign(dx) !== (p.face ?? 1)) return dmg;   // de atrás no lo ve venir
  if (rng() >= blockOdds(s)) return dmg;
  s.shield -= dmg * (1 - THROUGH); b.guard = tick; burst(p.x + Math.sign(dx) * 0.3, p.y - 0.3, 'wood');
  if (s.shield <= 0) { s.shield = 0; s.broke = tick; }
  return dmg * THROUGH;
}

// El de cuero que se hacen los orcos en su taller (ai/jobs/town-jobs.js): para la mitad de los golpes que ven venir, y dura menos.
function hideShield(w, t, from, dmg, tick, rng, g) {
  const b = w.get(t, 'Brain'), p = w.get(t, 'Position'), dx = from.x - p.x; if (b.asleep || b.inside || b.job?.type === 'Flee' || (Math.abs(dx) > 0.25 && Math.sign(dx) !== (p.face ?? 1)) || rng() >= 0.5) return dmg;
  g.left -= dmg * (1 - THROUGH); b.guard = tick; burst(p.x + Math.sign(dx) * 0.3, p.y - 0.3, 'dust'); if (g.left <= 0) b.gear = undefined; return dmg * THROUGH;
}

// Lo próximo que le falta a un soldado y que hoy se puede hacer con lo del almacén: { what, cost, at } o null.
export function nextArm(w, e, village) {
  if (village?.race) return raceArm(w, e, village);
  const s = w.get(e, 'Soldier'), st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null; if (!s || !store) return null;
  const up = b => b != null && w.has(b, 'Structure'), can = cost => Object.entries(cost).every(([k, n]) => countOf(store, k) >= n);
  if (!s.weapon) return up(village?.barracks) && can(WEAPONS.lanza.cost) ? { what: 'lanza', cost: WEAPONS.lanza.cost, at: village.barracks } : null;
  if (!(s.shield > 0) && up(village?.barracks) && can(SHIELD.cost)) return { what: 'escudo', cost: SHIELD.cost, at: village.barracks };
  if (s.weapon === 'lanza' && s.xp >= WEAPONS.espada.xp && up(village?.smithy) && can(WEAPONS.espada.cost)) return { what: 'espada', cost: WEAPONS.espada.cost, at: village.smithy };   // la espada se forja en la herrería
  return null;
}
export const shieldLeft = s => (s.shield > 0 ? `${Math.max(1, Math.round(s.shield / SHIELD.lasts * 100))}%` : 'No');   // para la ficha

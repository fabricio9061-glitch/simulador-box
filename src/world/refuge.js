// Irse a vivir a otro pueblo que ya existe (al que echan o se escapa, world/orders.js). Sigue siendo del suyo hasta que llega: el viaje es de verdad,
// el mismo del comerciante (ai/jobs/trade-jobs.js) pero sin vuelta (Brain.trade con move: por qué se va).
// · A pie va cada uno. Por mar va uno remando y los demás sentados en el mismo barco (T.lead: quién lo lleva).
// · En la isla de hielo, sin bote no se va nadie: sigue viviendo ahí, peleado y todo. Si sabe hacerlo, se pone a armarlo (Brain.exit), y cuando está
//   listo cruza. El bote queda del otro lado, y a la larga lo devuelve la corriente (umiak.js).
import { custom } from './customs.js?v=901';
import { welcomed } from './life.js?v=901';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { allVillages, factionOf } from './kingdoms.js';
import { childrenOf, nameOf } from './family.js';
import { moveTo } from './realm.js?v=901';
import { wed } from './neander-ties.js?v=901';
import { harbor, idleShip, log, waysTo } from './trade.js?v=901';

const id = v => v.id ?? 0, NEAR = 70, OVERSEAS = 110, GIVE_UP = 8 * TPD;
const lives = (w, e, v) => w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass') && w.has(e, 'Home') && (w.get(e, 'Home').village ?? 0) === id(v);
const grown = (w, e) => lifeStage(w, e) !== 'young';
const hosts = (w, root, v, from) => allVillages(root).filter(t => t !== v && t.center && t.leader != null && !t.race && !t.evac && t.storage != null && w.has(t.storage, 'Position') && (t.relations?.[id(v)]?.state ?? 'neutral') !== 'ally')
  .map(t => [t, Math.hypot(t.center[0] - from.x, t.center[1] - from.y)]).filter(([t, d]) => d < (!!v.ice !== !!t.ice ? OVERSEAS : NEAR)).sort((a, b) => a[1] - b[1] - 30 * (custom(a[0], 'host') - custom(b[0], 'host'))).map(q => q[0]);   // a igual distancia, adonde reciben mejor

// Sale hacia el pueblo más cercano que lo reciba y al que se pueda llegar. 'go': ya está en camino. 'wait': hay adónde, pero falta en qué cruzar. null: no hay.
export function seekRefuge(w, grid, root, v, group, why, tick, takes = () => true) {
  const e = group[0], budget = { n: 6 }; let wait = null;
  for (const u of hosts(w, root, v, w.get(e, 'Position')).filter(takes)) {
    const W = waysTo(w, grid, v, u, tick, budget), H = harbor(w, grid, v);
    if (W?.land != null) { for (const o of group) start(w, o, v, u, why, tick, null, null); return 'go'; }
    if (v.ice && !H) { wait ??= u; continue; }
    if (!W?.sea) continue;
    const ship = idleShip(w, v), rower = group.find(o => grown(w, o) && (!v.ice || w.get(o, 'Brain').ice?.bote));
    if (ship == null || rower == null) { wait ??= u; continue; }
    w.get(ship, 'Boat').out = rower;
    for (const o of group) start(w, o, v, u, why, tick, { ship, ...W.sea }, o === rower ? null : rower);
    return 'go';
  }
  if (!wait) return null;
  w.get(e, 'Brain').exit = { to: id(wait), from: id(v), why, at: tick, with: group.slice(1) };
  return 'wait';
}
function start(w, e, v, u, why, tick, sea, lead) {
  const b = w.get(e, 'Brain'); b.plan = null; b.task = null; b.leave = null; b.exit = null; b.nextThink = tick;
  b.trade = { move: why, direct: true, from: id(v), to: id(u), phase: 'load', bag: {}, got: {}, food: {}, at: tick, sea: sea && { ...sea }, ...(lead != null && { lead }) };
}

// Los que esperan en qué cruzar: cada tanto miran si ya se puede. A los ocho días se hacen a la idea.
export function refugeSystem(w, grid, root, tick) {
  if (tick % 100) return;
  const towns = allVillages(root);
  for (const e of w.query('Person', 'Brain', 'Home', 'Health')) {
    const b = w.get(e, 'Brain'), X = b.exit; if (!X || b.trade || b.canoe != null || b.trip || b.over) continue;
    const v = towns.find(t => id(t) === X.from);
    if (!v || !lives(w, e, v) || w.has(e, 'Leader')) { b.exit = null; continue; }
    if (tick - X.at > GIVE_UP) { b.exit = null; log(v, tick, `${nameOf(w, e)} se quería ir y no tuvo en qué cruzar el mar: se queda en ${factionOf(v).name}`); continue; }
    if (b.asleep) continue;
    const at = X.at, r = seekRefuge(w, grid, root, v, [e, ...X.with.filter(o => lives(w, o, v) && !w.get(o, 'Brain').trade && !w.has(o, 'Leader'))], X.why, tick);
    if (r === 'wait') b.exit.at = at; else if (!r) b.exit = null;
  }
}

// Llegó: recién ahora es de ese pueblo. Con él, sus hijos chicos que estén al lado (al bebé lo trae en brazos).
export function arrive(w, root, v, u, e, tick) {
  const T = w.get(e, 'Brain').trade, p = w.get(e, 'Position'), kids = childrenOf(w, e).filter(c => lives(w, c, v) && !grown(w, c) && Math.hypot(w.get(c, 'Position').x - p.x, w.get(c, 'Position').y - p.y) < 6);
  for (const o of [e, ...kids]) {
    for (const k of ['Soldier', 'Healer', ...(T.ask ? ['Leader'] : [])]) if (w.has(o, k)) w.remove(o, k);
    const b = w.get(o, 'Brain'); b.trade = null; b.exit = null; b.task = null; b.leave = null; b.moved = { from: factionOf(v).name, at: tick, why: T.move }; b.nextThink = tick; welcomed(w, o, u, tick);
    moveTo(w, u, o);
  }
  if (T.love != null) wed(w, u, e, T.love, tick);
  if (grown(w, e)) for (const t of new Set([v, u, root])) log(t, tick, `${factionOf(u).name} recibió a ${nameOf(w, e)}, de ${factionOf(v).name}`);
}

// Para la ficha.
export function refugeText(w, e, root) {
  const b = w.get(e, 'Brain'), X = b?.exit, T = b?.trade?.move && !b.trade.ask ? b.trade : null, u = (X || T) && allVillages(root).find(t => id(t) === (X ?? T).to); if (!u) return '';
  const why = (X?.why ?? T.move).replace(/^./, c => c.toUpperCase());
  return X ? `${why}. Quiere irse a ${factionOf(u).name}, pero hasta que haya un bote en el que cruzar el mar sigue viviendo acá.` : `${why}. Va camino a ${factionOf(u).name}.`;
}

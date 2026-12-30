// Lo que le falta a un reino y qué decide su rey. Una vez por día mira los almacenes de todos sus pueblos y qué queda por sacar en lo suyo.
// Si algo hace falta de verdad y ya no hay de dónde sacarlo, elige según su carácter, su fuerza y cómo se lleva con los demás:
// · comerciar: le encarga ese recurso a quien lo tiene. El otro junta de más (village.order) y una caravana lo va a buscar (village.wish, trade.js);
// · fundar: manda gente que se anime a vivir al lado de una veta de nadie (callSettlers, settlers.js);
// · pelear: declara la guerra por ese recurso. Los soldados se lo llevan del almacén y, si gana, el vencido lo deja sacar en su tierra (rights).
// Todo sale de lo que hay en los almacenes y en el mapa: no se inventa ni un gramo.
import { slainBy } from './renown.js?v=750';
import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { allVillages, factionOf, territoryRadius } from './kingdoms.js';
import { capitalsOf, realmId, realmName, rankLabel, tieRealms, townsOf } from './realm.js?v=750';
import { temperOf } from './society.js?v=750';
import { relation, setState, enemiesOf } from './diplomacy.js';
import { PARTNERS } from './market.js';
import { nameOf } from './family.js';
import { demand } from './build.js';
import { GAME, knownGame } from './hunting.js';
import { canQuarry } from './quarry.js?v=750';
import { callSettlers } from './settlers.js?v=750';
import { SOME, THE, claimAt, log, tell } from './claims.js?v=750';

const TPD = TICKS_PER_DAY, HOST = 8, KIND = { stone: 1, iron: 2, gold: 3, obsidian: 4 }, FOODS = ['bread', 'wheat', 'berries', 'fish', 'meat', ...GOOD_FOOD_LIST];
const inv = (w, v) => (v.storage != null ? w.get(v.storage, 'Inventory') : null);
const upper = s => s[0].toUpperCase() + s.slice(1);
const foodOf = (w, v) => FOODS.reduce((n, k) => n + countOf(inv(w, v), k), 0);
const has = (w, v, item) => (item === 'food' ? foodOf(w, v) : countOf(inv(w, v), item));

// Cuánto necesita un pueblo de cada cosa.
function wants(w, grid, v, people) {
  return { iron: v.smithy != null && w.has(v.smithy, 'Structure') ? 6 : 0, stone: demand(grid, 'stone', v) + 6, wood: demand(grid, 'wood', v) + 8,
    gold: (v.huts?.length ?? 0) >= 4 ? 5 : 0, food: people * 4 };
}
// Lo que se puede sacar todavía cerca de un pueblo sin meterse en lo de otro: golpes de veta, árboles o casillas de sierra.
export function sources(grid, root, v, item) {
  if (!v.center || item === 'food') return 0;
  const [cx, cy] = v.center, R = item === 'wood' ? 32 : 42, W = grid.w, id = realmId(v), T = grid.terrRealm ?? [], ok = i => { const o = claimAt(grid, i); return o < 0 || (T[o] ?? o) === id; };
  let n = 0;
  if (item !== 'wood') for (const i of grid.oreList) if (grid.ore[i] === KIND[item] && Math.hypot(i % W - cx, ((i / W) | 0) - cy) < R && ok(i)) n += grid.oreLeft[i];
  if (item === 'wood' || (item === 'stone' && n < 6)) for (let y = Math.max(0, cy - R); y <= Math.min(grid.h - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(W - 1, cx + R); x++) {
    const i = y * W + x;
    if (n < 30 && Math.hypot(x - cx, y - cy) < R && ok(i) && (item === 'wood' ? grid.tree[i] : canQuarry(grid, i))) n += item === 'wood' ? 1 : 4;
  }
  return n;
}
// Animales de caza que la gente vio estos días en la tierra de un pueblo.
function herds(w, grid, u, tick) {
  let n = 0;
  for (const c of w.query('Species', 'Health', 'Position')) { const p = w.get(c, 'Position'); if (GAME.has(w.get(c, 'Species').id) && !w.has(c, 'Livestock') && knownGame(w, c, tick) && claimAt(grid, Math.floor(p.y) * grid.w + Math.floor(p.x)) === (u.id ?? 0)) n++; }
  return n;
}
// Las vetas de nadie donde se podría vivir cerca, de la más cercana a la más lejana: ni pegadas a un pueblo ni en la otra punta.
function freeVeins(grid, root, cap, item) {
  if (!KIND[item] || item === 'stone') return [];
  const towns = allVillages(root).filter(t => t.center), W = grid.w, found = [];
  for (const i of grid.oreList) {
    const o = claimAt(grid, i); if (grid.ore[i] !== KIND[item] || (o >= 0 && (grid.terrRealm?.[o] ?? o) !== realmId(cap))) continue;   // de nadie, o una que ya marcaron ellos lejos de casa
    const x = i % W, y = (i / W) | 0, d = Math.min(...towns.filter(t => realmId(t) === realmId(cap)).map(t => Math.hypot(t.center[0] - x, t.center[1] - y)));
    if (d < 34 || d > 95 || towns.some(t => Math.hypot(t.center[0] - x, t.center[1] - y) < territoryRadius(t) + 12)) continue;
    found.push([d, x, y]);
  }
  const out = [];
  for (const [, x, y] of found.sort((a, b) => a[0] - b[0])) if (out.length < 4 && !out.some(o => Math.hypot(o[0] - x, o[1] - y) < 12)) out.push([x, y]);
  return out;
}
const count = (w, towns, f) => { const ids = new Set(towns.map(t => t.id ?? 0)); let n = 0; for (const e of w.query('Person', 'Health', 'Home')) if (ids.has(w.get(e, 'Home').village ?? 0) && f(e)) n++; return n; };
const might = (w, towns) => count(w, towns, e => lifeStage(w, e) !== 'young') + 2 * count(w, towns, e => w.has(e, 'Soldier'));
const theKing = (w, e) => `${w.get(e, 'Sex')?.sex === 'F' ? 'la' : 'el'} ${rankLabel(w, e)} ${nameOf(w, e)}`;

export function needSystem(w, grid, root, rng, tick) {
  if (!root || !grid.claim || tick % TPD !== TPD / 8) return null;
  let news = null;
  for (const v of allVillages(root)) { if (v.order && v.order.until < tick) v.order = null; if (v.wish && v.wish.until < tick) v.wish = null; }
  for (const cap of capitalsOf(root).filter(v => !v.race)) news = review(w, grid, root, cap, rng, tick) ?? news;
  return news;
}

function review(w, grid, root, cap, rng, tick) {
  const mine = townsOf(root, cap.id ?? 0).filter(v => inv(w, v) && v.center && w.get(v.storage, 'Structure')?.kind !== 'stash'), king = cap.leader != null && w.has(cap.leader, 'Health') ? cap.leader : null;
  if (!mine.length || king == null) return null;
  const temper = temperOf(w, king), lack = (cap.lack ??= {});
  let worst = null;
  for (const v of mine) {
    const people = count(w, [v], () => true), W = wants(w, grid, v, people);
    for (const [item, want] of Object.entries(W)) {
      if (!want) continue;
      const have = has(w, v, item), short = 1 - have / want, key = `${v.id ?? 0}:${item}`;
      if (short < 0.4 || sources(grid, root, v, item) >= 6) { delete lack[key]; continue; }   // hay, o lo pueden ir a buscar ellos
      lack[key] ??= tick;
      if (tick - lack[key] < TPD * 0.9) continue;                           // un mal día no es escasez
      const s = short * ({ food: 1.3, iron: 1, stone: 1, wood: 0.9, gold: temper === 'tirano' ? 0.9 : 0.5 }[item]);
      if (!worst || s > worst.s) worst = { s, item, v, have, want };
    }
  }
  if (worst) worst.v.urge = { item: worst.item, until: tick + 1.5 * TPD };      // en el pueblo todos saben qué falta: el que se anima sale a buscarlo
  const N = cap.need;
  if (N) {
    const t = mine.find(v => (v.id ?? 0) === N.town) ?? cap, still = lack[`${N.town}:${N.item}`] != null;
    if (!still) { log(cap, tick, `En ${factionOf(t).name} ya no falta ${SOME[N.item]}`); cap.need = null; }
    else if (N.plan === 'war' ? relation(cap, N.with).state === 'war' : N.plan && tick - N.at < 4 * TPD) return null;   // está en eso
    else { if (N.plan) (cap.tried ??= {})[N.plan + N.item] = tick; cap.need = null; }
  }
  if (!worst) return null;
  return decide(w, grid, root, cap, king, temper, worst, mine, rng, tick);
}

function decide(w, grid, root, cap, king, temper, { item, v }, mine, rng, tick) {
  const all = allVillages(root), towns = all.filter(t => inv(w, t) && t.center && t !== v), opts = [];
  const late = plan => (tick - (cap.tried?.[plan + item] ?? -1e9) < 6 * TPD ? 0.35 : 0);
  // ¿lo tiene otro pueblo del reino? Entonces no hay nada que pensar: que lo junte y lo mande
  const spare = t => (item === 'food' ? foodOf(w, t) > 4 * count(w, [t], () => true) + 16 : countOf(inv(w, t), item) >= 10);
  const brother = towns.find(t => realmId(t) === realmId(v) && (spare(t) || sources(grid, root, t, item) >= 8));
  if (brother) { askFor(w, v, brother, item, tick); cap.need = { item, town: v.id ?? 0, plan: 'ask', with: brother.id ?? 0, at: tick }; log(cap, tick, `En ${factionOf(v).name} falta ${SOME[item]}: ${theKing(w, king)} le pide a ${factionOf(brother).name} que junte de más y le mande`); return null; }
  for (const u of towns) {
    const stock = spare(u) || sources(grid, root, u, item) >= 8;
    if (realmId(u) === realmId(v) || !(stock || (item === 'food' && herds(w, grid, u, tick) >= 6))) continue;   // también se codicia la caza que anda en su tierra
    const c = all.find(t => (t.id ?? 0) === realmId(u)), r = relation(cap, c.id ?? 0);
    if (r.state !== 'war' && stock) opts.push({ plan: 'trade', u, c, s: 0.45 + r.opinion * 0.6 + (r.state === 'ally' ? 0.2 : 0) + (temper === 'generoso' ? 0.15 : temper === 'tirano' ? -0.2 : 0) - late('trade') });
    const kin = cap.mother === (c.id ?? 0) || c.mother === (cap.id ?? 0), young = [cap, c].some(t => t.founded != null && tick - t.founded < 8 * TPD), truce = r.peaceAt != null && tick - r.peaceAt < 6 * TPD;
    const foes = townsOf(root, c.id ?? 0), folk = Math.min(count(w, mine, () => true), count(w, foes, () => true));
    if (r.state !== 'neutral' || enemiesOf(cap).length || enemiesOf(c).length || kin || young || truce || folk < HOST || r.opinion > 0.2) continue;   // con el que ya está peleando con otro no se mete: tres reyes le caían el mismo día al mismo pueblo
    const edge = Math.max(-0.25, Math.min(0.25, (might(w, mine) / Math.max(1, might(w, foes)) - 1) * 0.4)), robbed = Math.min(0.15, Object.values(r.taken ?? {}).reduce((a, b) => a + b, 0) * 0.03);
    opts.push({ plan: 'war', u, c, s: 0.12 - r.opinion * 0.6 - ((r.trades ?? 0) >= PARTNERS ? 0.25 : 0) + edge + robbed + 0.25 * slainBy(r, tick) + (temper === 'tirano' ? 0.3 : temper === 'generoso' ? -0.35 : 0) + (item === 'food' ? 0.1 : item === 'gold' && temper !== 'tirano' ? -0.3 : 0) - late('war') });
  }
  const spots = freeVeins(grid, root, cap, item);
  if (spots.length) opts.push({ plan: 'settle', spots, s: 0.5 - Math.max(0, mine.length - 2) * 0.1 - late('settle') });
  for (const o of opts) o.s += rng() * 0.15;
  opts.sort((a, b) => b.s - a.s);
  cap.need = { item, town: v.id ?? 0, plan: null, at: tick };
  for (const o of opts) {
    if (o.s < 0.3) break;
    const news = carry(w, grid, root, cap, king, v, item, o, mine, rng, tick);
    if (news === false) continue;                                          // no se pudo (nadie quiso ir): prueba con lo que sigue
    Object.assign(cap.need, { plan: o.plan, with: o.c?.id ?? (o.c ? 0 : null) });
    return news;
  }
  if (!(cap.saidLack?.[item] > tick - 5 * TPD)) { (cap.saidLack ??= {})[item] = tick; log(cap, tick, `En ${factionOf(v).name} falta ${SOME[item]} y ${theKing(w, king)} no encuentra de dónde sacarla`.replace('sacarla', item === 'iron' || item === 'gold' ? 'sacarlo' : 'sacarla')); }
  return null;
}

// v le pide a u: u junta de más, y la próxima caravana de v va a buscarlo.
function askFor(w, v, u, item, tick) {
  const k = item === 'food' ? FOODS.slice().sort((a, b) => countOf(inv(w, u), b) - countOf(inv(w, u), a))[0] : item;
  v.wish = { item: k, from: u.id ?? 0, until: tick + 4 * TPD };
  u.order = { item: k, by: v.id ?? 0, until: tick + 4 * TPD };
}
function carry(w, grid, root, cap, king, v, item, o, mine, rng, tick) {
  const K = theKing(w, king), at = factionOf(v).name;
  if (o.plan === 'trade') {
    askFor(w, v, o.u, item, tick);
    tell(root, [cap, o.c], tick, `En ${at} falta ${SOME[item]}: ${K} le propone un trato a ${factionOf(o.u).name}, donde hay`);
    return null;
  }
  if (o.plan === 'settle') {
    const from = mine.slice().sort((a, b) => count(w, [b], () => true) - count(w, [a], () => true))[0];
    if (!callSettlers(w, grid, root, from, cap, item, o.spots, rng, tick)) return false;
    return null;
  }
  const A = relation(cap, o.c.id ?? 0), B = relation(o.c, cap.id ?? 0);
  A.opinion = B.opinion = Math.min(A.opinion, -0.85);
  setState(root, cap, o.c, 'war', tick);
  A.cause = B.cause = { item, by: cap.id ?? 0, at: tick, sacked: { [cap.id ?? 0]: sacked(mine), [o.c.id ?? 0]: sacked(townsOf(root, o.c.id ?? 0)) } };
  tieRealms(root);
  tell(root, [cap, o.c], tick, `${upper(K)} fue a la guerra contra ${factionOf(o.c).name} por ${THE[item]}: a su gente le falta`);
  return { kind: 'war', a: cap, b: o.c, item, king: K };
}
const sacked = towns => towns.reduce((n, t) => n + (t.sacked ?? 0), 0);

// Se firmó la paz de una guerra por un recurso: si ganó quien la empezó, el otro lo deja sacar en su tierra por un tiempo.
export function settleWars(w, root, tick) {
  const caps = capitalsOf(root).filter(v => !v.race);                     // los aliens no tratan con reyes
  for (const a of caps) for (const [id, r] of Object.entries(a.relations ?? {})) {
    if (!r.cause || r.state === 'war' || r.cause.by !== (a.id ?? 0)) continue;
    const c = r.cause, b = caps.find(t => (t.id ?? 0) === +id); r.cause = null;
    if (!b) continue;
    const rb = relation(b, a.id ?? 0); rb.cause = null; rb.taken = null;
    const mine = sacked(townsOf(root, a.id ?? 0)) - (c.sacked[a.id ?? 0] ?? 0), his = sacked(townsOf(root, b.id ?? 0)) - (c.sacked[b.id ?? 0] ?? 0);
    if (his > mine) {
      rb.rights = { item: c.item, until: tick + 12 * TPD };   // lo guarda el dueño: a quién deja sacar qué
      tell(root, [a, b], tick, c.item === 'food' ? `${factionOf(b).name} perdió la guerra por la comida y tiene que dejar que la gente de ${factionOf(a).name} cace, pesque y junte en su tierra` : `${factionOf(b).name} perdió la guerra por ${THE[c.item]} y tiene que dejar que la gente de ${factionOf(a).name} ${c.item === 'iron' || c.item === 'gold' ? 'lo' : 'la'} saque en su tierra`);
    } else tell(root, [a, b], tick, `${factionOf(a).name} no consiguió ${THE[c.item]} por la fuerza`);
    tieRealms(root);
  }
}

// Para el Resumen.
export function needText(w, root, cap) {
  const N = cap?.need; if (!N) return '';
  const name = id => { const t = allVillages(root).find(q => (q.id ?? 0) === id); return t ? factionOf(t).name : ''; }, several = townsOf(root, cap.id ?? 0).length > 1;
  const how = { ask: `se la pidió a ${name(N.with)}`, trade: `quiere cambiarla con ${name(N.with)}`, settle: 'mandó gente a fundar un pueblo donde hay', war: `está en guerra con ${name(N.with)} para conseguirla` }[N.plan] ?? 'todavía no sabe de dónde sacarla';
  const male = N.item === 'iron' || N.item === 'gold';
  return `${several ? `En ${name(N.town)} falta` : 'Falta'} ${SOME[N.item]}: ${male ? how.replace('se la', 'se lo').replace(/arla\b/, 'arlo').replace(/irla\b/, 'irlo') : how}.`;
}

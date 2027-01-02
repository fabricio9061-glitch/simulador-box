// Un mutante enorme en el mar y los que encuentra ahí: tiburones, orcas, ballenas, focas y botes. Lo usa todo el que nada con ai/mutant-swim.js, también los mutantes que se agreguen.
// · Nadie pasa por encima de nadie: el que quedó pegado se corre de costado (keepOff).
// · Lo ven venir: el tiburón se va lejos, como los blancos de verdad cuando aparece una orca (se van de la zona y tardan en volver: Jorgensen y otros, 2019). La ballena se hunde y se
//   aleja. La orca grande y valiente se queda mirando con su familia; la que tiene cría, la miedosa y la herida se van. El que va en un bote rema a casa (shark-boat.js).
// · Él ataca a lo que tenga cerca, como en tierra: a los animales grandes los muerde o les pega, y ellos le contestan. A los botes los choca, como los cocodrilos grandes: el de cuero se
//   da vuelta y el de madera aguanta. No los hunde: eso es del pulpo gigante.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst, floatText } from '../core/fx.js';
import { hurtF, BODY, DEFENSE } from '../ai/fight.js';
import { provoke, strike } from '../ai/temper.js';
import { aName } from '../ai/mind.js';
import { mindOfC, attacked, attend } from './critter-mind.js';
import { logTo } from './steer.js';
import { seaWetAt } from './sea.js';
import { wetAt } from './anywhere.js';
import { hooks } from './mad.js';
import { SPECIES } from '../data/species.js';
import { foeHitting } from '../ai/struck.js?v=929';
import { mindOf } from '../ai/mind.js';
import { BIG, hadEnough, manned, rammed } from './ship-defense.js?v=929';

const HALF = { kraken: [1.5, 1.1], shark: [1.1, 0.5], orca: [1.7, 0.75], whale: [3.2, 1.3], polar: [0.8, 0.45], seal: [0.7, 0.35], leopard: [1.05, 0.42], turtle: [0.6, 0.45], caiman: [0.9, 0.4], seaotter: [0.4, 0.3], penguin: [0.25, 0.25], raft: [0.8, 0.6], umiak: [1, 0.55], boat: [1.1, 0.6], cargo: [2, 1.5], whaler: [2.5, 1.6] };   // medio largo y medio ancho, en casillas (los barcos grandes, más altos: el casco sube, y el que nada más abajo lo tapaba)
const SELF = { atomo: [2.3, 0.9], coloso: [1.9, 0.9], sobek: [1.8, 0.7], socavon: [0.95, 0.65], encono: [0.95, 0.65], raigon: [0.95, 0.65], amasijo: [0.95, 0.65], engendro: [0.95, 0.65], lobizon: [0.7, 0.5], aracne: [0.95, 0.6] }, HIT = { socavon: 75, encono: 75, raigon: 75, amasijo: 75, engendro: 70, lobizon: 50, aracne: 45, coloso: 90, atomo: 110 }, CAUSE = { atomo: 'atomosaurio' };
const FLEE = { shark: 0.085, orca: 0.082, whale: 0.05, turtle: 0.035 }, HEAVY = 25, ENOUGH = 450, TURNS = new Set(['polar', 'caiman', 'kraken']);   // los que no tenían cómo escaparse de alguien en el agua; desde qué peso le interesa uno; cuánto persigue en un mismo cruce; los que se dan vuelta como en tierra (ai/struck.js). A la orca y la ballena las lleva este archivo: bites y awayStep
const kindOf = (w, e) => w.get(e, 'Species')?.id, count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; }, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const inSea = c => !c.gone && !c.away && !c.aloft && (c.z ?? 0) < 0.3 && (c.dp ?? 0) < 0.55 && !c.deep;
const mine = (w, e) => SELF[kindOf(w, e)] ?? [1.7, 0.9];
const sized = (k, sz = 1) => { const [a, b] = HALF[k] ?? [1, 0.5]; return [a * sz, b * sz]; };
// Cuán encima están: menos de 1, se tocan. ang: para dónde está estirado el otro.
const touch = (p, q, A, B, hx = 1) => { const c = Math.abs(hx), a = B[0] * c + B[1] * (1 - c), b = B[1] * c + B[0] * (1 - c); return Math.hypot((q.x - p.x) / (A[0] + a), (q.y - p.y) / (A[1] + b)); };
// Qué tan pegado está el mutante a ese barco (los de a bordo lo usan para saber si le llegan: ship-defense.js).
export const seaTouch = (w, e, b) => touch(w.get(e, 'Position'), w.get(b, 'Position'), mine(w, e), sized(w.get(b, 'Boat').kind));

const wet = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && wetAt(grid, Y * grid.w + X); };   // también en una laguna
const wading = (w, grid, o) => { const q = w.get(o, 'Position'); return !!SPECIES[kindOf(w, o)]?.mutant && !!q && w.has(o, 'Health') && !w.has(o, 'Carcass') && !w.get(o, 'Mover')?.aloft && wet(grid, q.x, q.y); };
// ---- los que tiene cerca ---- (se junta cada tanto; mientras, sirven los mismos)
const NEAR = new Map();
function around(w, grid, e, tick) {
  const N = NEAR.get(e); if (N && N.w === w && tick - N.at < 10 && tick >= N.at) return N; const p = w.get(e, 'Position'), beasts = [], boats = [];
  for (const c of grid.critters ?? []) if (Math.abs(c.x - p.x) < 18 && Math.abs(c.y - p.y) < 18 && HALF[c.k] && inSea(c) && seaWetAt(grid, c.x, c.y)) beasts.push(c);
  for (const b of w.query('Boat', 'Position')) { const q = w.get(b, 'Position'); if (gap(p, q) < 18 && !w.get(b, 'Boat').ashore && seaWetAt(grid, q.x, q.y)) boats.push(b); }
  const giants = []; for (const o of w.query('Species', 'Position', 'Health')) if (o !== e && wading(w, grid, o) && gap(w.get(o, 'Position'), p) < 18) giants.push(o);   // otros mutantes nadando
  const out = { w, at: tick, beasts, boats, giants }; NEAR.set(e, out); return out;
}

// Cada tick, mientras está en el agua (lo llama afloat).
export function seaMeet(w, grid, e, tick) {
  const B = w.get(e, 'Brain'); if ((B.eth?.dive ?? 0) > 0.4) return;        // Sobek acecha hundido: nadie lo ve ni lo toca
  const N = around(w, grid, e, tick), p = w.get(e, 'Position'), A = mine(w, e), id = kindOf(w, e), prey = B.job?.type === 'SobekHunt' ? B.job.foe : null;   // al que tiene agarrado no lo empuja
  const keepOff = (q, B, hx, me) => {                                    // lo que se movió de lugar. me: cuánto se corre él
    const u = touch(p, q, A, B, hx); if (u >= 1) return; const dy = q.y - p.y, s = Math.abs(dy) < 0.03 ? (e % 2 ? 1 : -1) : Math.sign(dy), dx = (q.x - p.x) / (gap(p, q) || 1), v = Math.min(0.09, 0.03 + (1 - u) * 0.12);
    const go = (o, k) => { for (const [a, b] of [[dx * 0.45, s], [0, s], [dx || 1, 0]]) { const x = o.x + a * k, y = o.y + b * k; if (wet(grid, x, y)) { o.x = x; o.y = y; return; } } };
    go(q, v * (1 - me)); go(p, -v * me);
  };
  for (const c of N.beasts) if (inSea(c) && c.s !== 'beached' && c.e !== prey) keepOff(c, sized(c.k, c.sz ?? 1), c.hx ?? 1, c.k === 'whale' ? 0.7 : 0.25);
  for (const b of N.boats) if (w.has(b, 'Boat') && !w.get(b, 'Boat').ashore) keepOff(w.get(b, 'Position'), sized(w.get(b, 'Boat').kind), 1, 0.55);
  for (const o of N.giants) { const j = w.get(o, 'Brain')?.job; if (o !== prey && wading(w, grid, o) && !(j?.type === 'SobekHunt' && j.foe === e)) keepOff(w.get(o, 'Position'), mine(w, o), 1, 0.5); }
  if ((tick + e) % 15) return;
  for (const c of N.beasts) if (gap(c, p) < 9 && inSea(c)) spooked(grid, c, p, id, tick);
  for (const b of N.boats) if (w.has(b, 'Boat') && gap(w.get(b, 'Position'), p) < 10) w.get(b, 'Boat').beast = { at: tick, id, e };
}
// Cada uno decide: por cómo es, por cómo está y por si tiene a quién cuidar.
function spooked(grid, c, p, id, tick, hit = false) {
  if (c.k === 'kraken') return;                                            // ese no le teme a nadie: contesta con lo suyo (kraken.js)
  if (c.aw && tick < c.aw.until) { c.aw.x = p.x; c.aw.y = p.y; return; }
  if (c.k === 'orca' && !hit && !c.young && (c.vh ?? 1) > 0.6 && mindOfC(c).bold > 0.45 && !(grid.critters ?? []).some(o => o.mom === c && !o.gone && o.young)) { attend(c, p.x, p.y, tick, 40); return; }
  if (c.k === 'orca' && hit && !c.young && (c.vh ?? 1) > 0.45 && mindOfC(c).bold > 0.45) return;   // a esa no la corre nadie: sigue peleando
  if (FLEE[c.k]) {
    if (c.k !== 'turtle' || !c.young) { c.aw = { x: p.x, y: p.y, until: tick + (c.k === 'shark' ? 420 : 240) }; c.prey = null; c._fish = null; c.bt = null; if (['hunt', 'boat', 'feed', 'wash', 'spy', 'grab'].includes(c.s)) { c.s = 'swim'; c.t = 0; } attacked(c, p.x, p.y, tick, id); count(grid, `huyeEnElMar:${c.k}`); }
  } else if (tick - (c.awAt ?? -1e9) > 160) { c.awAt = tick; hooks.flee?.(c, { x: p.x, y: p.y, k: id, big: true }, tick); }
}
// A un gigante del mar le pegó otro animal, o ve a uno fuera de sí (los mutantes que nadan tienen lo suyo: seaMeet). Cómo son de verdad:
// · La ballena franca es de las que pelean, no de las que corren: contesta con la cola, y si es la cría la que está en peligro se pone en el medio (Ford y Reeves, 2008; Pitman y otros, 2016).
// · La orca valiente devuelve el mordisco (las marcas de dientes que llevan casi todas se las hacen entre ellas); la que tiene cría, la miedosa y la herida se van.
// · El tiburón se va lejos.
export const seaBig = k => k === 'whale' || k === 'orca' || k === 'shark';
export function seaScare(w, grid, rng, c, from, tick) {
  const x = w && c.foeHit ? foeHitting(w, c, tick) : null, q = x == null ? null : typeof x === 'number' ? w.get(x, 'Position') : x;
  if (c.s === 'beached' || (c.z ?? 0) > 0.1) return;
  if (x != null) for (const o of [c, c.young && c.mom && !c.mom.gone ? c.mom : null]) {   // ella, o su madre si está al lado
    if (!o || o.young || o.mad || o.s === 'beached' || o.k === 'shark' || tick < (o.awAt ?? -1e9) + 45 || (o.vh ?? 1) < 0.4 || gap(o, q) > 4.2 * (o.sz ?? 1)) continue;
    const m = mindOfC(o), kid = o !== c, own = kid || (grid.critters ?? []).some(k => k.mom === o && k.young && !k.gone); if (o.k === 'orca' ? !kid && (own || m.bold <= 0.45) : !kid && rng() > 0.45 + 0.5 * m.bold) continue;
    o.awAt = tick; o.aw = null; o.face = q.x > o.x ? 1 : -1; if (o.k === 'whale') { o.s = 'slap'; o.t = 60; }
    strike(w, grid, rng, tick, o, x, { why: 'dolor', v: 1, dmg: (o.k === 'whale' ? 40 : 28) * (0.6 + 0.7 * rng()) * (o.sz ?? 1), foe: x.e ?? x });
    floatText(o.x, o.y - 0.8, o.k === 'whale' ? '¡Coletazo!' : '¡Ñac!', '#cfe8ff'); count(grid, `${kid ? 'madreDefiendeEnElMar' : 'contestaEnElMar'}:${o.k}`); if (o === c) return;
  }
  spooked(grid, c, from, from.k ?? null, tick, x != null && c.k !== 'orca');
}
// Un paso del que se escapa. Devuelve false cuando ya se le pasó.
export function awayStep(grid, c, tick) {
  const W = c.aw; if (!W) return false; if (!(tick < W.until) || !seaWetAt(grid, c.x, c.y) || c.s === 'beached' || c.z > 0.1) { c.aw = null; return false; }
  const wet = (x, y) => seaWetAt(grid, x, y);
  if (c.s === 'slap' && c.t > 0) return false;                            // primero termina el coletazo
  if (W.tx == null || tick >= W.next || Math.hypot(W.tx - c.x, W.ty - c.y) < 0.8) {
    W.next = tick + 45; let best = null, bs = -1e9;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); let r = 0; while (r < 6 && wet(c.x + dx * (r + 1), c.y + dy * (r + 1))) r++; if (!r) continue; const x = c.x + dx * r, y = c.y + dy * r, s = Math.hypot(x - W.x, y - W.y) + r * 0.5 + (dx * (c.hx ?? 1) + dy * (c.hy ?? 0)) * 1.2; if (s > bs) { bs = s; best = [x, y]; } }
    if (!best) { c.aw = null; return false; } [W.tx, W.ty] = best;
  }
  logTo(c, W.tx, W.ty, FLEE[c.k] * (c.young ? 0.9 : 1), 0.7, wet); if (Math.abs(c.hx) > 0.2) c.face = c.hx > 0 ? 1 : -1; c.tx = W.tx; c.ty = W.ty;
  if (c.k === 'whale' || c.k === 'orca') c.dp = (c.dp ?? 0.3) + ((c.k === 'whale' && (c.air ?? 1) > 0.25 ? 0.62 : 0.25) - (c.dp ?? 0.3)) * 0.02;
  return true;
}

// ---- a quién ataca en el agua ----
function choose(ctx, e, M, hot) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), N = around(w, grid, e, tick), far = hot ? 14 : 6, H = w.get(e, 'Health'), hurt = H && H.hp < H.max * 0.45, by = foeHitting(w, e, tick); let best = null, bd = 1e9;
  for (const c of N.beasts) { const d = gap(c, p), kg = (BODY[c.k] ?? 0) * (c.sz ?? 1); if (d > far || kg < HEAVY || !inSea(c) || hurt && c.k === 'orca' || M.skip?.[c.e] > tick) continue; if (d < bd) { bd = d; best = { k: 'beast', id: c.e, c }; } }
  for (const b of N.boats) { const d = gap(w.get(b, 'Position'), p) - (w.get(b, 'Boat').crew != null ? 3 : 0) - (typeof by === 'number' && (w.get(by, 'Brain')?.canoe === b || w.get(b, 'Boat').hands?.includes(by)) ? 20 : 0); if (!w.has(b, 'Boat') || d > far || M.skip?.[b] > tick) continue; if (d < bd) { bd = d; best = { k: 'boat', id: b }; } }
  for (const o of N.giants) { if (!wading(w, grid, o) || M.skip?.[o] > tick || hurt) continue; const d = gap(w.get(o, 'Position'), p); if (d <= far && d < bd) { bd = d; best = { k: 'giant', id: o }; } }   // entre mutantes tampoco se perdonan
  return best;
}
const quit = (job, M, tick, no) => { if (job.sea) (M.skip ??= {})[job.sea.id] = tick + no; job.sea = null; job.next = null; job.seek = tick + 40; return null; };
// Qué hace ahora. null: sigue su viaje · 'hold': está pegando · { x, y }: para dónde nada.
export function seaHunt(ctx, e, job, M, hot, clear) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), id = kindOf(w, e);
  const by = foeHitting(w, e, tick), aboard = typeof by === 'number' && w.has(by, 'Person') && (w.get(by, 'Brain')?.canoe != null || w.get(by, 'Brain')?.inBoat || around(w, grid, e, tick).boats.some(b => w.get(b, 'Boat')?.hands?.includes(by))), bk = by == null || aboard ? null : by.e ?? by;   // (si le pegan desde un barco, va contra el barco: lo elige choose) // el que le está pegando va primero, aunque estuviera atrás de otro o ya se hubiera cansado de cazar (ai/struck.js)
  if (bk != null && job.sea?.id !== bk && !(M.skip?.[bk] > tick)) { const q = typeof by === 'number' ? w.get(by, 'Position') : by; if (q && wet(grid, q.x, q.y) && (typeof by === 'number' || inSea(by) && seaWetAt(grid, q.x, q.y))) { job.sea = { k: typeof by === 'number' ? 'giant' : 'beast', id: bk, t: 0, n: 0 }; job.next = null; } }
  if (job.sea && job.sea.id !== bk) job.hunted = (job.hunted ?? 0) + 1;
  if (!job.sea) { if (tick < (job.seek ?? 0) || job.hunted > ENOUGH) return null;   // ya se sacó las ganas: ahora sí, a la costa
    job.seek = tick + 12; const c = choose(ctx, e, M, hot); if (!c) return null; job.sea = { k: c.k, id: c.id, t: 0, n: 0 }; }
  const S = job.sea, boat = S.k === 'boat', big = S.k === 'giant', c = boat || big ? null : w.get(S.id, 'Critter'), bt = boat ? w.get(S.id, 'Boat') : null, q = boat || big ? w.get(S.id, 'Position') : c;
  if (big ? !q || !w.has(S.id, 'Health') || w.has(S.id, 'Carcass') : boat ? !bt || !q || bt.ashore : !c || !inSea(c)) return quit(job, M, tick, 300);
  if (!(big ? wet : seaWetAt)(grid, q.x, q.y) || ++S.t > (S.n ? 420 : 260)) return quit(job, M, tick, 900);
  if (boat && manned(bt) && hadEnough(w, S.id, e, mindOf(w, e).bold, hot)) { bt.def.gone = true; bt.def.at = Math.min(bt.def.at, tick - 60); count(grid, 'mutanteSueltaBarco'); job.hunted = ENOUGH + 1; floatText(p.x, p.y - 2.2, '¡Lo suelta!', '#cfe8ff'); return quit(job, M, tick, 0.8 * TPD); }   // le dolió: no vale la pena
  const kind = big ? kindOf(w, S.id) : boat ? bt.kind : c.k, u = touch(p, q, mine(w, e), big ? SELF[kind] ?? [0.7, 0.45] : sized(kind, c?.sz ?? 1), c?.hx ?? 1), hitting = job.next != null && u < 1.75;
  job.label = S.id === bk ? `Se defiende de ${w.has(S.id, 'Person') ? 'una persona' : aName(kind)}` : boat ? BIG.has(kind) ? 'Va contra un barco' : 'Va contra un bote' : `Ataca a ${aName(kind)}`;
  if (u > 1.3 && !hitting) { job.next = null; if (tick % 10 === 0 && !clear(grid, p, q)) return quit(job, M, tick, 300); return { x: q.x, y: q.y }; }
  if (Math.abs(q.x - p.x) > 0.15) p.face = q.x > p.x ? 1 : -1;
  job.next ??= tick + 10; if (tick < job.next) return 'hold';
  job.hitAt = tick; job.next = tick + 26; S.n++; S.t = 0; for (let k = 0; k < 3; k++) burst(q.x + (rng() - 0.5) * 1.4, q.y + (rng() - 0.5) * 0.6, 'splash', rng);
  if (boat) { ram(ctx, e, S, bt, q, id); if (S.n >= 3 || bt.kind === 'umiak' && !bt.war && S.n >= 2) quit(job, M, tick, 0.4 * TPD); return 'hold'; }
  if (big) { slam(ctx, e, S.id, id); if (S.n >= (S.id === bk ? 14 : 8)) quit(job, M, tick, 900); return 'hold'; }
  count(grid, 'mutanteMar'); if (hurtF(w, c, HIT[id] ?? 90, CAUSE[id] ?? id)) { quit(job, M, tick, 0); return 'hold'; }
  attacked(c, p.x, p.y, tick, id); if (TURNS.has(c.k)) hooks.struck?.(w, tick, c, e, 0.4); spooked(grid, c, p, id, tick, true); bites(ctx, e, c, p);
  const H = w.get(e, 'Health'); if (S.n >= 6 || c.k === 'orca' && H && H.hp < H.max * 0.45) quit(job, M, tick, 900);   // muy lastimado, no sigue buscando a toda la familia
  return 'hold';
}
// Le contesta el que mordió y, si es una orca, los suyos que no se fueron.
function bites(ctx, e, c, p) {
  const { w, grid, tick, rng } = ctx, H = w.get(e, 'Health'), D = DEFENSE[c.k]; if (!D?.hit || !H || c.k === 'kraken') return; const gang = [c, ...(c.k === 'orca' ? (grid.critters ?? []).filter(o => o !== c && o.k === 'orca' && o.pod === c.pod && !o.gone && !o.young && !o.aw && gap(o, p) < 6) : [])];
  let v = 0; for (const o of gang) if (rng() < (o === c ? 0.35 : 0.1) + 0.4 * mindOfC(o).bold) { v += D.hit * (o.sz ?? 1) * (0.4 + rng() * 0.4); o.s === 'swim' && (o.look = { x: p.x, y: p.y, until: tick + 60 }); }
  if (!v) return; H.hp -= v; H.cause = c.k; const b = w.get(e, 'Brain'); b.reel = tick; provoke(w, e, c, 0.4, tick, 'dolor'); burst(p.x, p.y, 'splash', rng); count(grid, `contesta:${c.k}`);
}
// Entre los que nadan: el mismo golpe que en tierra (mutant-mind.js).
function slam(ctx, e, o, id) {
  const { w, grid, tick, rng } = ctx, H = w.get(o, 'Health'), b = w.get(o, 'Brain'); count(grid, `mutanteAgua:${id}>${kindOf(w, o)}`);
  H.hp -= ((HIT[id] ?? 90) + H.max * (SPECIES[kindOf(w, o)]?.mutant ? 0.06 : 0.2)) * (0.8 + rng() * 0.4); H.cause = CAUSE[id] ?? id; if (b) { b.asleep = false; b.nextThink = tick; b.reel = tick; } if (H.hp > 0) hooks.struck?.(w, tick, o, e, 0.3);
}
function ram(ctx, e, S, bt, q, id) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), over = bt.kind === 'umiak' && bt.crew != null && (bt.war ? S.n >= 3 || rng() < 0.2 : S.n >= 2 || rng() < 0.35);
  if (bt.crew != null && bt.kind !== 'cargo' && bt.kind !== 'whaler') { bt.hit = { at: tick, how: over ? 'over' : 'bump', from: [p.x, p.y], by: id }; bt.shark = null; if (over) S.n = 9; }
  if (manned(bt)) rammed(w, grid, S.id, e, tick, rng, CAUSE[id] ?? id);
  for (let k = 0; k < 2; k++) burst(q.x + (rng() - 0.5), q.y - 0.3, 'wood', rng); floatText(q.x, q.y - 1.2, over ? '¡Le dio vuelta el bote!' : '¡CRAC!', '#ffb0a0'); count(grid, over ? 'mutanteVuelcaBote' : 'mutanteBote');
  const x = q.x + Math.sign(q.x - p.x || 1) * 0.35, y = q.y + (q.y - p.y) * 0.1; if (seaWetAt(grid, x, y)) { q.x = x; q.y = y; }   // lo corre del golpe
}

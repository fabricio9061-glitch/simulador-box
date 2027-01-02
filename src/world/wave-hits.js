// A quién alcanza la gran ola y qué rompe (el agua: wave.js; quién la presiente y qué hace cada uno: wave-mind.js).
// · Al que agarra lo voltea y lo lleva: tierra adentro mientras entra, mar afuera cuando se retira. Los golpes lo lastiman, y más al chico, al
//   viejo y al flojo. El que pasa al lado de un árbol se puede agarrar. El que termina en el mar nada hasta la orilla (flood.js) o se ahoga.
// · Lo de madera (casas, cercas, empalizadas) se lo lleva; la piedra casi siempre aguanta. Arranca árboles, pierde campos y flores, apaga
//   fuegos, inunda hormigueros, madrigueras y nidos. Los peces que entraron con ella quedan coleteando cuando se va.
import { FARM } from './farm.js';
import { BUILD, placePlan } from './build.js';
import { cutTree, isCactus } from './trees.js';
import { tear, treeFalls } from './torn.js';
import { structures } from './fire.js';
import { stub } from './ruins.js?v=954';
import { topple } from './bombs.js?v=954';
import { drownAnthills } from './flood.js';
import { die, scared } from './critter-mind.js';
import { burst } from '../core/fx.js';
import { HOUR } from '../core/calendar.js?v=954';
import { remember } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { good, bad, times, luckOf } from './luck.js';
import { REACH, OUT, FRONT, depthOf, shoreOf, inland, pushAt, flowWave, endWave, surgeNow, levelAt } from './wave.js';
import { lose as loseHole } from './crab-hole.js';

const PEAK = [8, REACH, 5], WOODEN = new Set([BUILD.FENCE, BUILD.GATE, BUILD.PALISADE, BUILD.TROUGH, BUILD.MANGER]);
const KEEP = new Set(['storage', 'stash', 'camp', 'well', 'plaza', 'shrine', 'memorial', 'pile', 'dock', 'ruin']), S = { the: 'La gran ola', r: 1, hole: 0 };
const SEAFOLK = new Set(['kraken', 'pfish', 'tadpole', 'shark', 'seal', 'leopard', 'turtle', 'seaotter', 'axolotl', 'octopus', 'penguin', 'crab', 'polar', 'caiman', 'duck', 'frog']);   // saben estar en el agua: los lleva, pero no los lastima
const FIXED = new Set(['coral', 'urchin', 'clam', 'whale', 'orca', 'krill', 'ring', 'fish', 'stranded']), UNDER = new Set(['hib', 'hole', 'under']);
const GROUND = new Set(['ant', 'termite', 'caterpillar', 'beetle', 'spider', 'cricket', 'hopper', 'maggot', 'torito']);   // los insectos que andan por el suelo
const sailor = b => b?.canoe != null || b?.over != null || b?.sw || /Boat|WhaleHunt|Umiak|SkinBoat/.test(b?.job?.type ?? '');

// Un paso. Devuelve { news, destroyed, over } si pasó algo.
export function waveTick(w, grid, rng, tick) {
  const V = grid.wave; if (!V) return null;
  const res = { news: [], destroyed: false }, t = tick - V.born;
  if (tick >= V.until) { finish(w, grid, V, tick, res); return res; }
  if (tick % 4 === 0) {
    flowWave(grid, V, tick);
    const s = surgeNow(t); if (s >= 0) flood(w, grid, rng, V, s, tick, res);
  }
  carry(w, grid, rng, V, tick);
  return res.destroyed ? res : null;
}
function finish(w, grid, V, tick, res) {
  for (const e of w.query('Mover')) { const M = w.get(e, 'Mover'); if (M.washed) letGo(w, grid, e, M, tick); }
  for (const c of grid.critters ?? []) c.washed = 0;
  for (const b of grid.bugs ?? []) b.washed = 0;
  endWave(grid, V); res.over = V;
  const r = V.res, t = [], n = (k, one, many) => (k === 1 ? one : `${k} ${many}`);
  if (r.people) t.push(`arrastró a ${n(r.people, 'una persona', 'personas')}`);
  if (r.fell) t.push(`tiró ${n(r.fell, 'un edificio', 'edificios')}`);
  if (r.homeless) t.push(`dejó sin techo a ${n(r.homeless, 'una persona', 'personas')}`);
  res.news.push(t.length ? `La gran ola pasó: ${t.join(', ')}` : 'La gran ola pasó y el mar volvió a su lugar');
}

// ---- lo que rompe ----
function flood(w, grid, rng, V, s, tick, res) {
  const W = grid.w, fresh = [];
  for (const i of V.land) if (grid.surge[i] && V.hit.get(i) !== s) { V.hit.set(i, s); fresh.push(i); }
  if (!fresh.length) return;
  let at = null, nests = false;
  for (const i of fresh) {
    const x = i % W, y = (i / W) | 0, d = PEAK[s] * V.tap[(y - V.y0) * V.w + x - V.x0] - V.f[(y - V.y0) * V.w + x - V.x0]; if (d <= 0) continue;
    nests ||= d > 0.6;
    if (rng() < 0.16) burst(x + 0.5, y + 0.4, 'splash');
    if (grid.fire?.[i]) { grid.fire[i] = 0; burst(x + 0.5, y + 0.3, 'steam'); }
    if (grid.flower?.[i] && rng() < 0.7) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
    if (grid.grass?.[i]) grid.grass[i] *= Math.max(0.15, 1 - d * 0.12);   // la sal lo quema: tarda en volver a crecer
    const torn = tear(grid, i, d, inland(V, x + 0.5, y + 0.5), tick, rng); if (torn) { burst(x + 0.5, y + 0.3, 'leaf'); V.res.plants++; }   // arbustos, cactus bajos y matas (torn.js)
    if ((grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) && d > 0.6) { grid.farm[i] = FARM.ZONED; grid.growth[i] = 0; burst(x + 0.5, y + 0.4, 'grass'); }
    if (grid.tree[i] && treeFalls(grid, i, d, rng)) { const soft = isCactus(grid, i); cutTree(grid, i, tick); burst(x + 0.5, y, 'leaf'); burst(x + 0.5, y, soft ? 'leaf' : 'wood'); V.res.trees++; }
    const k = grid.built[i];
    if ((WOODEN.has(k) && d > 1.2 && rng() < 0.65) || (k === BUILD.WALL && d > 6 && rng() < 0.1)) {
      grid.built[i] = BUILD.NONE; grid.buildVersion++; stub(grid, i, k, 'wind', tick); burst(x + 0.5, y + 0.4, k === BUILD.WALL ? 'stone' : 'wood');
      if (!(grid.terr?.[i] < 0)) placePlan(grid, x, y, k, Math.max(0, grid.terr?.[i] ?? 0));
    }
    at ??= structures(w, grid); const q = at.get(i);
    if (q && w.has(q.e, 'Structure') && V.hit.get('s' + q.e) !== s) {
      V.hit.set('s' + q.e, s); burst(x + 0.5, y, 'splash');
      if (q.st.kind === 'camp' && x === q.ax) q.st.wet = tick + 3 * HOUR; else if (q.st.kind === 'camp') V.hit.delete('s' + q.e); if (q.st.kind === 'plaza') q.st.lit = false;   // la fogata mojada tarda en volver a prender
      if (q.st.hall || KEEP.has(q.st.kind) || rng() > (q.stone ? 0.012 : 0.17) * d) continue;
      const who = q.st.owners?.length ?? 0; topple(w, grid, q, S, false, res, 'wind'); V.res.fell++; V.res.homeless += who; at = null;
    }
  }
  const wet = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && !!grid.surge[Y * W + X] && V.hit.get(Y * W + X) === s; };
  drownAnthills(grid, a => wet(a.x, a.y));
  if (!nests) return;
  for (const e of [...w.query('Egg', 'Position')]) { const p = w.get(e, 'Position'); if (wet(p.x, p.y)) w.destroy(e); }
  const cs = grid.critterState;
  for (const list of [cs?.turtleNests, cs?.tortNests]) for (let k = (list?.length ?? 0) - 1; k >= 0; k--) if (wet(list[k].x, list[k].y) && rng() < 0.6) { list[k].n = 0; list[k].done = true; list.splice(k, 1); }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away) continue;
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null && wet(c.nx, c.ny)) c.eggs = 0;
    if (c.k === 'crab' && c.home != null && wet(c.home % W, (c.home / W) | 0)) { const s = c.s; loseHole(c); if (!UNDER.has(s)) c.s = s; }   // su cueva es de arena: cava otra
    if (UNDER.has(c.s) && !SEAFOLK.has(c.k) && !FIXED.has(c.k) && wet(c.x, c.y) && rng() < bad(luckOf(null, c), 0.2)) die(c, 'ahogado');   // la agarró abajo de la tierra
  }
}

// ---- a quién lleva ----
function letGo(w, grid, e, M, tick) {
  const p = w.get(e, 'Position'), i = Math.floor(p.y) * grid.w + Math.floor(p.x), wet = (grid.lakeId?.[i] ?? -1) >= 0 && grid.lakeWet[i], b = w.get(e, 'Brain');
  M.washed = 0; M.cling = null; M.swim = wet ? 1 : 0; M.out = !wet && !grid.passable(Math.floor(p.x), Math.floor(p.y), false) ? 1 : 0; M.dropped = 1; M.path.length = 0; if (b) b.nextThink = tick + 6;
}
function slip(grid, p, dx, dy) {
  const ok = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); if (!grid.inside(X, Y) || X < 1 || Y < 1 || X > grid.w - 2 || Y > grid.h - 2) return false; const i = Y * grid.w + X; return !grid.blocked[i] && !grid.map.peak?.[i] && !grid.cone?.[i] && !grid.height?.cliff[i]; };
  if (ok(p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; } else if (ok(p.x + dx, p.y)) p.x += dx; else if (ok(p.x, p.y + dy)) p.y += dy;
}
function carry(w, grid, rng, V, tick) {
  const push = pushAt(V, tick), t = tick - V.born, inBox = p => p.x > V.x0 && p.y > V.y0 && p.x < V.x0 + V.w && p.y < V.y0 + V.h, W = grid.w;
  for (const e of w.query('Mover', 'Position', 'Species')) {
    const p = w.get(e, 'Position'), M = w.get(e, 'Mover'); if (M.aloft || (!M.washed && !inBox(p))) continue;
    const b = w.get(e, 'Brain'); if (b?.inside || b?.inDen || b?.job?.type === 'InArms' || b?.job?.type === 'Borne') continue;   // al bebé en brazos lo lleva quien lo tiene
    const f = shoreOf(V, p.x, p.y), d = depthOf(V, p.x, p.y, tick), mass = (SPECIES[w.get(e, 'Species').id].scale ?? 1) * (w.has(e, 'Age') && lifeStage(w, e) === 'young' ? 0.6 : 1);
    if (!M.washed) {
      if (Math.abs(push) < 0.012 || f < -OUT - 3 || d < 0.35 + mass * 0.15 || (f < 0 && (sailor(b) || (!M.swim && t < FRONT)))) continue;
      M.washed = tick; M.dropped = 1; M.swim = 1; M.path.length = 0; if (b) { b.asleep = false; b.nextThink = tick + 2; remember(b, 'danger', p.x, p.y, tick, 1, null); b.wave = tick; }
      burst(p.x, p.y, 'splash');
      if (!V.took.has(e)) { V.took.add(e); if (w.has(e, 'Person')) V.res.people++; else V.res.animals++; }
    }
    if ((f >= 0 && d < 0.12) || (f < 0 && (Math.abs(push) < 0.012 || f < -OUT - 5))) { letGo(w, grid, e, M, tick); continue; }
    M.lx = p.x; M.ly = p.y; M.path.length = 0; M.vx = M.vy = 0;
    const i = Math.floor(p.y) * W + Math.floor(p.x), H = w.get(e, 'Health'), luck = luckOf(w, e), stage = w.has(e, 'Age') ? lifeStage(w, e) : 'adult', weak = stage === 'young' || stage === 'old' ? 1.7 : 1;
    if (M.cling != null) { if (grid.tree[M.cling]) { if (b) b.label = 'Se agarra fuerte de un árbol'; continue; } M.cling = null; }
    if (grid.tree[i] && (tick + e) % 12 === 0 && w.has(e, 'Person') && rng() < good(luck, 0.3 / weak)) { M.cling = i; continue; }
    if (b) { b.asleep = false; b.label = push > 0 ? '¡No hace pie: el agua arrastra!' : '¡El mar tira para afuera!'; }
    const [dx, dy] = inland(V, p.x, p.y), v = push * Math.min(1, 0.35 + d / 2) / (0.75 + mass * 0.25), a = tick * 0.21 + e * 1.7;
    slip(grid, p, dx * v + Math.cos(a) * 0.012, dy * v + Math.sin(a) * 0.012); if (Math.abs(dx * v) > 0.01) p.face = dx * v > 0 ? 1 : -1;
    if (!H || !SPECIES[w.get(e, 'Species').id]) continue;
    let k = 0.0014 * weak * times(luck, 0.4, 1.6); if (rng() < 0.005) { k += (0.06 + rng() * 0.16) * weak * times(luck, 0.4, 1.4); burst(p.x, p.y, 'splash'); }   // un tronco, una piedra, un pedazo de casa
    H.hp -= H.max * k; if (H.hp <= 0) H.cause = 'ola';
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || c.aloft || FIXED.has(c.k)) { if (c.k === 'coral' && t === FRONT + 60 && inBox(c) && shoreOf(V, c.x, c.y) > -OUT) c.vh = Math.max(0.05, (c.vh ?? 1) - 0.25 * rng()); continue; }   // la fuerza del agua rompe el coral
    if (!c.washed) {
      if (!inBox(c) || (c.z ?? 0) > 0.4 || UNDER.has(c.s) || c.s === 'carried' || c.s === 'den' || Math.abs(push) < 0.012) continue;
      const f = shoreOf(V, c.x, c.y); if (f === 99 || f < -OUT - 1) continue;
      const d = depthOf(V, c.x, c.y, tick), sea = SEAFOLK.has(c.k);
      if (f < 0) { if ((tick + (c.e ?? 0)) % 6 || rng() > (push < 0 && t < FRONT ? 0.5 : push > 0 && f > -3 ? 0.14 : 0)) continue; }   // el pez se va con el agua que se retira; unos pocos entran con la que viene
      else if (d < 0.3) continue;
      c.washed = tick; scared(c, c.x, c.y, tick, null, sea ? 0.3 : 0.8); burst(c.x, c.y, 'splash');
      const key = c.e ?? c; if (!V.took.has(key)) { V.took.add(key); if (c.k === 'pfish') V.res.fish++; else V.res.animals++; }
    }
    const f = shoreOf(V, c.x, c.y), d = depthOf(V, c.x, c.y, tick);
    if ((f >= 0 && d < 0.1) || (f < 0 && (Math.abs(push) < 0.012 || f < -OUT - 4 || !(d > 0)))) { c.washed = 0; c.tx = c.x; c.ty = c.y; continue; }
    const [dx, dy] = inland(V, c.x, c.y), v = push * Math.min(1, 0.4 + d / 2), a = tick * 0.17 + (c.e ?? 1) * 2.3;
    slip(grid, c, dx * v + Math.cos(a) * 0.01, dy * v + Math.sin(a) * 0.01); if (Math.abs(dx * v) > 0.01) c.face = dx * v > 0 ? 1 : -1;
    if (SEAFOLK.has(c.k)) continue;
    c.vh = Math.max(0, (c.vh ?? 1) - 0.0009 * times(c.luck ?? 0, 0.4, 1.6) - (rng() < 0.003 ? 0.15 : 0)); if (c.vh <= 0) die(c, 'ola');
  }
  for (const b of grid.bugs ?? []) {
    if (b.gone || b.aloft || !inBox(b)) continue;
    if (!b.washed) { if (!GROUND.has(b.k) || (b.z ?? 0) > 0.2 || b.s === 'in' || UNDER.has(b.s) || push < 0.012 || depthOf(V, b.x, b.y, tick) < 0.2 || shoreOf(V, b.x, b.y) < 0) continue; b.washed = tick; V.res.bugs++; }
    if (depthOf(V, b.x, b.y, tick) < 0.08) { b.washed = 0; if (rng() < bad(luckOf(null, b), 0.35)) die(b, 'ahogada'); continue; }   // el que flotó hasta acá sigue desde donde quedó
    const [dx, dy] = inland(V, b.x, b.y); slip(grid, b, dx * push, dy * push);
  }
}
export const swept = (grid, o) => !!grid.wave && !!o?.washed;

// Las raíces del Raigón (ai/raigon.js) y los que quedan agarrados. Copian a dos plantas de verdad.
// · La venus atrapamoscas: al primer roce no hace nada y al segundo, si llega antes de unos veinte segundos, se cierra. Cuanto más se mueve la presa, más aprieta; si se queda quieta, se
//   vuelve a abrir (biozentrum.uni-wuerzburg.de, «how the venus flytrap counts»). Acá igual: el que tironea aprieta el nudo, y al que tiene la sangre fría de quedarse quieto lo sueltan.
// · El higuerón estrangulador, que abraza a otro árbol con sus raíces hasta cerrarle el paso (nybg.org, «an unwanted hug»).
// Con algo filoso se cortan, y se queman enseguida. A lo grande de verdad (otro mutante, un elefante) no lo sujetan.
// · grid.rootRuns: las que van por abajo de la tierra hacia alguien { x0, y0, x1, y1, at, n: cuánto tardan, by }. No se guardan.
// · grid.rootKnots: los nudos que deja plantados alrededor de su lugar { id, x, y, own, hit: si ya lo rozaron, at, got }. Se guardan con la partida.
// · silk, con root: true, en el Brain del agarrado (o en la criatura, si es chica): { q, str: lo que falta para zafar, tight: de 0 a 1, cuánto aprietan, still: si se quedó quieto, by }.
//   Es el mismo lugar que usa la seda de Aracne (snares.js), así que a todo el que tiene silk no lo mueve su mente. wrap queda siempre en 0: nadie lo da por envuelto.
import { burst, floatText } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { mindOf, remember } from '../ai/mind.js';
import { armedOf } from './armed.js';
import { hooks } from './mad.js';
import { scared } from './critter-mind.js';
import { tooBig } from './snares.js?v=899';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

export const SPEED = 0.42, BITE = 1.15, COUNT = 200, KNOT = 0.62;          // casillas por tick bajo tierra; a cuánto agarra al salir; los veinte segundos de la atrapamoscas; cuánto mide un nudo
const isE = x => typeof x === 'number', holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x), at = (w, x) => (isE(x) ? w.get(x, 'Position') ?? w.get(x, 'Critter') : x), tally = (grid, k) => { const e = grid.eth ??= {}; e[k] = (e[k] ?? 0) + 1; };
export const rooted = (w, x) => { const S = holder(w, x)?.silk; return S?.root ? S : null; };
const outside = (w, e, b, tick) => !b.inside && !b.inDen && !b.burrow && !b.inBoat && b.canoe == null && !b.silk && !(b.silkOff > tick) && b.perched == null && b.held == null && !(b.job?.pz > 0);
const small = c => !c.gone && c.mi && c.e != null && !c.silk && (c.z ?? 0) < 0.4 && !c.under && !c.deep && !c.swim && !c.away && !c.aloft && !c.climb && (c._H?.max ?? 0) >= 2 && !['spider', 'coral', 'pfish', 'tadpole', 'bat'].includes(c.k);
export const canGrab = (w, e, tick) => { const b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); return !!b && w.has(e, 'Health') && !w.has(e, 'Carcass') && !m?.aloft && !m?.swim && outside(w, e, b, tick) && !tooBig(w, e); };

export function grab(w, grid, x, by, tick, q = null, str = 100) {
  const H = holder(w, x), p = at(w, x); if (!H || !p || H.silk) return false; H.silk = { root: true, q: q?.id ?? null, str, wrap: 0, tight: 0.12, still: false, by, at: tick };
  if (isE(x)) { H.asleep = H.resting = false; const m = w.get(x, 'Mover'); if (m) { m.path.length = 0; m.run = false; } hooks.struck?.(w, tick, x, by, 0.12); }
  burst(p.x, p.y + 0.2, 'soil'); burst(p.x, p.y + 0.1, 'dust'); tally(grid, q ? 'raigonNudo' : 'raigonAtrapa'); return true;
}
function loose(w, grid, x, tick, how) {
  const H = holder(w, x), p = at(w, x); H.silk = undefined; H.silkOff = tick + 70; burst(p.x, p.y + 0.2, 'soil');
  if (isE(x)) { remember(H, 'danger', p.x, p.y, tick, 0.7, 'raigon'); H.nextThink = tick; if (how !== 'arma' && !SPECIES[w.get(x, 'Species')?.id]?.mutant) H.retreat = { x: p.x, y: p.y, until: tick + 90 }; } else scared(x, p.x, p.y, tick, 'raigon', 0.6);
  if (how === 'fuerza' || how === 'arma') floatText(p.x, p.y - 1, how === 'arma' ? '¡Cortó la raíz!' : '¡Zafó!', '#dfe8c0'); tally(grid, how === 'quieto' ? 'raigonAfloja' : 'raigonZafa');
}
export const freeRoot = (w, grid, x, tick, how = 'libre') => { if (rooted(w, x)) loose(w, grid, x, tick, how); };
export function freeAll(w, grid, by, tick) { for (const o of w.query('Brain')) if (rooted(w, o)?.by === by) loose(w, grid, o, tick, 'libre'); for (const c of grid.critters ?? []) if (rooted(w, c)?.by === by) loose(w, grid, c, tick, 'libre'); }

// El agarrado, en cada tick. true: sigue sujeto. Lo que hace sale de él: el nervioso tironea, y el que tiene sangre fría se da cuenta de que quieto le aflojan.
export function rootStep(w, grid, e, tick, rng) {
  const b = w.get(e, 'Brain'), S = b.silk, H = w.get(e, 'Health'), m = w.get(e, 'Mover'), p = at(w, e);
  if (!H || H.hp <= 0 || m?.aloft || m?.swim || m?.washed || b.inside || b.canoe != null) { b.silk = undefined; return false; }
  if (H.aflame > tick) { loose(w, grid, e, tick, 'fuego'); return false; }
  if (m) { m.path.length = 0; m.run = false; } b.asleep = b.resting = false; const owns = S.by != null && w.has(S.by, 'Health') && !w.has(S.by, 'Carcass') && !!SPECIES[w.get(S.by, 'Species')?.id]?.mutant, his = owns ? at(w, S.by) : null, near = his ? Math.hypot(his.x - p.x, his.y - p.y) : 99;
  const arm = w.has(e, 'Person') ? armedOf(w, e) : 0, M = mindOf(w, e);
  if ((tick - S.at) % 16 === 8) { const cool = 0.1 + (1 - M.nervous) * 0.45 + Math.min(0.35, (tick - S.at) / 500) - (near < 2.5 ? 0.35 : 0) - arm * 0.3; S.still = rng() < cool; }
  if (S.still) { S.str -= 0.5; S.tight = Math.max(0, S.tight - 0.008); b.label = 'Se queda quieto: las raíces aflojan'; }
  else {
    S.str -= (0.16 + 0.17 * Math.sqrt(H.max / 100)) * (0.6 + rng() * 0.8) * (1 + arm * 1.2) * (near < 1.8 ? 0.45 : 1); if (owns) S.tight = Math.min(1, S.tight + 0.005);
    b.label = arm > 0.3 ? 'Corta las raíces que lo agarraron' : '¡Lo agarraron unas raíces! Cuanto más tironea, más aprietan'; if (tick % 9 === e % 9 && rng() < 0.5) { p.face = rng() < 0.5 ? 1 : -1; burst(p.x, p.y + 0.2, 'soil', rng); }
  }
  if (!owns) S.str -= 0.9; else if (S.tight > 0.3) { H.hp -= H.max * S.tight * 0.0009; H.cause = 'raigon'; }
  if (near < 1.9 && tick >= (S.hitAt ?? S.at + 20)) {                       // sujeto y todo, se defiende como puede
    S.hitAt = tick + 26 + Math.floor(rng() * 12); const F = w.get(S.by, 'Health'), v = w.has(e, 'Person') ? 5 + arm * 9 : Math.min(26, (SPECIES[w.get(e, 'Species').id].attack ?? H.max * 0.08) * 0.5); if (v > 1 && F && M.bold > 0.3) { F.hp -= v; F.cause = 'pelea'; hooks.struck?.(w, tick, S.by, e, v / F.max); }
  }
  if (S.str <= 0) { loose(w, grid, e, tick, S.still ? 'quieto' : arm > 0.3 ? 'arma' : owns ? 'fuerza' : 'libre'); return false; } return true;
}
export function rootCrit(w, grid, c, tick, rng) {
  const S = c.silk; if (c.gone || c.aloft || c.swim || (c.z ?? 0) > 0.6) { c.silk = undefined; return false; }
  S.str -= (0.16 + 0.2 * Math.sqrt((c._H?.max ?? 10) / 100)) * (0.6 + rng() * 0.8); if (S.str <= 0) { loose(w, grid, c, tick, 'fuerza'); return false; } return true;
}

// ---- las que van por abajo ---- Salen en el lugar donde estaba el otro: el que se corre a tiempo, se salva.
export function sendRoot(grid, p, q, by, tick, more) { const r = { x0: p.x + (p.face ?? 1) * 0.9, y0: p.y + 0.15, x1: q.x, y1: q.y, at: tick, by, s: (tick * 7 + Math.round(q.x * 13)) & 63, ...more }; r.n = Math.max(4, Math.ceil(Math.hypot(r.x1 - r.x0, r.y1 - r.y0) / SPEED)); (grid.rootRuns ??= []).push(r); if (grid.rootRuns.length > 40) grid.rootRuns.shift(); return r; }
export const STAY = 26;                                                   // lo que se ve la tierra removida después de salir
export function rootSystem(w, grid, tick, rng) {
  const R = grid.rootRuns;
  if (R?.length) {
    for (const r of R) {
      const u = (tick - r.at) / r.n; if (u < 1) { if (tick % 3 === 0) burst(r.x0 + (r.x1 - r.x0) * u, r.y0 + (r.y1 - r.y0) * u, 'soil', rng); continue; }
      if (r.done || r.house) continue; r.done = true; let n = 0; for (let k = 0; k < 4; k++) burst(r.x1 + (rng() - 0.5) * 1.6, r.y1 + (rng() - 0.5) * 0.8, 'soil', rng);
      for (const e of [...w.query('Position', 'Health', 'Brain', 'Species')]) { if (e === r.by) continue; const p = at(w, e); if (Math.hypot(p.x - r.x1, p.y - r.y1) < BITE && canGrab(w, e, tick) && grab(w, grid, e, r.by, tick)) { n++; floatText(p.x, p.y - 1, '¡Raíces!', '#c8dc90'); } }
      for (const c of grid.critters ?? []) if (Math.hypot(c.x - r.x1, c.y - r.y1) < BITE && small(c) && !(c.silkOff > tick) && !tooBig(w, c)) { grab(w, grid, c, r.by, tick, null, 55); n++; }
      if (!n) tally(grid, 'raigonErra');
    }
    grid.rootRuns = R.filter(r => tick - r.at < r.n + STAY && r.at <= tick);
  }
  const K = grid.rootKnots; if (!K?.length || tick % 4) return;
  for (const k of K) {
    const i = Math.floor(k.y) * grid.w + Math.floor(k.x); if (!(w.has(k.own, 'Health') && !w.has(k.own, 'Carcass') && w.get(k.own, 'Species')?.id === 'raigon') || grid.fire?.[i] || grid.built?.[i]) { k.gone = true; burst(k.x, k.y, grid.fire?.[i] ? 'smoke' : 'dust', rng); continue; }
    if (k.hit && tick - k.at > COUNT) k.hit = 0; if (tick < (k.rest ?? 0)) continue;
    for (const e of w.query('Position', 'Health', 'Brain', 'Species')) {
      const p = at(w, e); if (e === k.own || Math.abs(p.x - k.x) > KNOT || Math.abs(p.y + 0.2 - k.y) > KNOT * 0.8 || !w.get(e, 'Mover')?.path?.length || !canGrab(w, e, tick)) continue;
      if (!k.hit || tick - k.at < 6) { if (!k.hit) { k.hit = 1; k.at = tick; burst(k.x, k.y, 'soil', rng); } continue; }   // el primer roce: apenas se mueve
      k.hit = 0; k.rest = tick + 500; k.got = tick; if (grab(w, grid, e, k.own, tick, k)) { floatText(p.x, p.y - 1, '¡Raíces!', '#c8dc90'); const E = w.get(k.own, 'Brain').eth; if (E) E.felt = { e, at: tick }; } break;
    }
  }
  if (K.some(k => k.gone)) grid.rootKnots = K.filter(k => !k.gone);
}
// Dónde plantar un nudo: tierra libre, sin nada sembrado, construido ni plantado, y lejos de los otros.
export function knotSpot(grid, x0, y0, r, rng) {
  for (let k = 0; k < 40; k++) { const a = rng() * 6.283, d = 2 + rng() * (r - 2), x = Math.floor(x0 + Math.cos(a) * d), y = Math.floor(y0 + Math.sin(a) * d * 0.8), i = y * grid.w + x; if (!grid.inside(x, y) || !grid.passable(x, y, false) || grid.tree[i] || grid.treeCutUntil?.[i] > 0 || grid.bush[i] || grid.farm?.[i] || grid.built?.[i] || grid.plan?.[i] || grid.road?.[i] || grid.blocked?.[i] || grid.ore?.[i] || grid.herb?.[i] || grid.lakeWet?.[i] || (grid.rootKnots ?? []).some(q => Math.hypot(q.x - x - 0.5, q.y - y - 0.5) < 2.2)) continue; return [x + 0.5, y + 0.5]; }
  return null;
}
export function plantKnot(grid, x, y, own) { const L = grid.rootKnots ??= [], q = { id: 1 + Math.max(0, ...L.map(k => k.id)), x, y, own, hit: 0, at: 0 }; L.push(q); tally(grid, 'raigonPlantaNudo'); return q; }
export const rootText = b => (b?.silk?.still ? 'Las raíces del raigón lo tienen, pero aflojan' : 'Agarrado por las raíces del raigón');

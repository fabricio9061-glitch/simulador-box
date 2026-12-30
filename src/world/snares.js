// Las telas de Aracne (ai/aracne.js) y los que quedan pegados. Como las de verdad: la seda no mata, sostiene. El que la pisa queda pegado y tironea; cada tirón hace temblar los
// hilos, y ella lo siente desde lejos. Si no llega a tiempo, el fuerte se suelta y la rompe. A lo grande de verdad (otro mutante, un elefante) no lo para: pasa y se la lleva puesta.
// · grid.snares: las telas. x, y: el centro · r: cuánto mide · built: de 0 a 1, cuánto lleva tejida · tear: de 0 a 1, cuánto está rota · ties: de dónde se agarra, [dx, dy, alto, si es
//   un árbol] · own: quién la hizo. Se guardan con la partida.
// · silk, en el Brain de un animal o una persona, y en la misma criatura si es chica: { q: la tela (o null si se la tiraron), str: lo que falta para soltarse, wrap: de 0 a 1, cuánto lo
//   envolvió, by: ella }. Al que tiene silk no lo mueve su mente: lo frenan systems/ai.js y world/critters.js.
// · grid.silkShots: la seda que tira, volando. grid.wrapped: los que quedaron envueltos, para que el cuerpo siga envuelto si se mueren.
import { burst, floatText } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { SPECIES } from '../data/species.js';
import { remember } from '../ai/mind.js';
import { armedOf } from './armed.js';
import { hooks } from './mad.js';
import { scared } from './critter-mind.js';
import { wetAt } from './anywhere.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

export const RADIUS = 1.75, APART = 4.6;                                  // cuánto mide una tela, en casillas; a cuánto queda de la otra
const HEAVY = 420, STEP = 3;
const isE = x => typeof x === 'number', holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x);
const at = (w, x) => (isE(x) ? w.get(x, 'Position') ?? w.get(x, 'Critter') : x), tally = (grid, k) => { const e = grid.eth ??= {}; e[k] = (e[k] ?? 0) + 1; };
const maxOf = (w, x) => (isE(x) ? w.get(x, 'Health')?.max ?? 1 : x._H?.max ?? 1);
export const silkOf = (w, x) => holder(w, x)?.silk ?? null;
export const tooBig = (w, x) => (isE(x) ? !!SPECIES[w.get(x, 'Species')?.id]?.mutant || w.get(x, 'Species')?.id === 'elephant' : x.k === 'dragon' || !!x.kr) || maxOf(w, x) > HEAVY;

// ---- dónde tejer ---- Un claro con árboles alrededor de donde agarrarse. Nunca sobre algo sembrado, construido o plantado, ni encima de otra.
const soft = (grid, x, y) => { if (!grid.inside(x, y)) return false; const i = y * grid.w + x; return grid.passable(x, y, false) && !grid.tree[i] && !(grid.treeCutUntil?.[i] > 0) && !grid.bush[i] && !grid.farm?.[i] && !grid.built?.[i] && !grid.plan?.[i] && !grid.road?.[i] && !grid.blocked?.[i] && !grid.ore?.[i] && !grid.herb?.[i] && !grid.fire?.[i] && !wetAt(grid, i); };
const fits = (grid, x, y, r) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (Math.hypot(a, b) <= r + 0.35 && !soft(grid, x + a, y + b)) return false; return true; };
export const SMALL = 1.2;                                                 // la que teje cuando no hay lugar para una entera
export function snareSpot(grid, x0, y0, R, rng, size = RADIUS) {
  const from = 0;
  let best = null, bv = -1e9;
  for (let k = 0; k < 400; k++) {
    const a = rng() * 6.283, r = from + rng() * (R - from), x = Math.floor(x0 + Math.cos(a) * r), y = Math.floor(y0 + Math.sin(a) * r); if (!fits(grid, x, y, size)) continue;
    if ((grid.snares ?? []).some(q => !q.gone && Math.hypot(q.x - x - 0.5, q.y - y - 0.5) < APART)) continue;
    let trees = 0; for (let b = -4; b <= 4; b++) for (let c = -4; c <= 4; c++) if (grid.inside(x + c, y + b) && grid.tree[(y + b) * grid.w + x + c]) trees++;
    const wear = grid.wear?.[y * grid.w + x] ?? 0, v = Math.min(5, trees) - r * 0.12 + Math.min(3, wear * 0.02) + rng(); if (v > bv) { bv = v; best = [x + 0.5, y + 0.5]; }   // y mejor si por ahí pasa gente
  }
  return best;
}
// Las amarras: a cada lado, el tronco que tenga más a mano; si no hay, una estaca de seda en el suelo.
function tiesOf(grid, x, y, id, RADIUS) {
  const T = [];
  for (let k = 0; k < 9; k++) {
    const a = (k + (hash(k, id, 5) - 0.5) * 0.5) / 9 * Math.PI * 2; let best = null, bd = 1e9;
    for (let ty = Math.floor(y - 4); ty <= y + 4; ty++) for (let tx = Math.floor(x - 4); tx <= x + 4; tx++) {
      if (!grid.inside(tx, ty) || !grid.tree[ty * grid.w + tx]) continue; const dx = tx + 0.5 - x, dy = ty + 0.85 - y, d = Math.hypot(dx, dy), off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - a), Math.cos(Math.atan2(dy, dx) - a)));
      if (d > RADIUS && d < 3.9 && off < 0.42 && d + off * 2 < bd) { bd = d + off * 2; best = [dx, dy, 0.55 + hash(tx, ty, 9) * 0.5, 1]; }
    }
    T.push((best ?? [Math.cos(a) * (RADIUS + 0.3 + hash(k, id, 7) * 0.35), Math.sin(a) * (RADIUS + 0.3 + hash(k, id, 7) * 0.35) * 0.8, 0, 0]).map(v => Math.round(v * 100) / 100));
  }
  return T;
}
export function newSnare(grid, x, y, own, tick, built = 0, r = RADIUS) {
  const L = grid.snares ??= [], id = 1 + Math.max(0, ...L.map(q => q.id)), q = { id, x, y, r, own, built, tear: 0, at: tick, got: 0, ties: tiesOf(grid, x, y, id, r) }; L.push(q); return q;
}
export const snaresOf = (grid, e) => (grid.snares ?? []).filter(q => !q.gone && q.own === e);
export const snareAt = (grid, x, y, more = 0) => (grid.snares ?? []).find(q => !q.gone && Math.hypot(q.x - x, (q.y - y) * 1.25) < q.r + more) ?? null;

// ---- pegarse y soltarse ----
export function stick(w, grid, x, q, by, tick, str = 100) {
  const H = holder(w, x); if (!H) return false; if (H.silk) { H.silk.str = Math.max(H.silk.str, str); return true; }
  if (tooBig(w, x)) return false; H.silk = { q: q?.id ?? null, str, wrap: 0, by, at: tick }; const p = at(w, x); if (isE(x)) { H.asleep = H.resting = false; const m = w.get(x, 'Mover'); if (m) { m.path.length = 0; m.run = false; } }
  if (q) q.got = tick; burst(p.x, p.y, 'dust'); tally(grid, q ? 'telaAtrapa' : 'sedaPega'); return true;
}
function loose(w, grid, x, H, tick, how) {
  const S = H.silk, p = at(w, x), q = S.q != null ? (grid.snares ?? []).find(o => o.id === S.q && !o.gone) : null; H.silk = undefined; H.silkOff = tick + 110; if (q) q.tear = Math.min(1, q.tear + 0.22);
  if (grid.wrapped) grid.wrapped = grid.wrapped.filter(o => o !== (isE(x) ? x : x.e));
  if (isE(x)) { remember(H, 'danger', p.x, p.y, tick, 0.7, 'aracne'); H.nextThink = tick; if (how !== 'muere' && !SPECIES[w.get(x, 'Species')?.id]?.mutant) H.retreat = { x: p.x, y: p.y, until: tick + 90 }; } else scared(x, p.x, p.y, tick, 'aracne', 0.6);
  if (how === 'tira') { floatText(p.x, p.y - 1, '¡Se soltó!', '#e8eef8'); tally(grid, 'sedaSuelta'); }
}
export const freeSilk = (w, grid, x, tick) => { const H = holder(w, x); if (H?.silk) loose(w, grid, x, H, tick, 'libre'); };
// El que está pegado, en cada tick. true: sigue pegado, y su mente no manda sobre el cuerpo.
export function silkStep(w, grid, e, tick, rng) {
  const b = w.get(e, 'Brain'), S = b.silk; if (!S) return false; const H = w.get(e, 'Health'), m = w.get(e, 'Mover'), p = w.get(e, 'Position');
  if (!H || H.hp <= 0 || m?.aloft || m?.swim || m?.washed || b.inside || b.canoe != null) { b.silk = undefined; return false; }
  if (H.aflame > tick) { loose(w, grid, e, b, tick, 'fuego'); return false; }                   // la seda se quema enseguida
  if (m) { m.path.length = 0; m.run = false; } b.asleep = b.resting = false; const her = S.by != null && w.has(S.by, 'Health') && !w.has(S.by, 'Carcass') ? w.get(S.by, 'Position') : null, near = her ? Math.hypot(her.x - p.x, her.y - p.y) : 99;
  if (S.wrap >= 1) {                                                       // envuelto y con el veneno adentro: apenas se mueve
    b.label = 'Envuelto en seda: no se puede mover'; H.hp -= H.max * 0.55 / TPD; H.cause = 'aracne'; S.str -= her && near < 30 ? 0.02 : 0.25;   // si ella no vuelve, la seda se afloja
    if (S.str <= 0) { loose(w, grid, e, b, tick, 'tira'); return false; } return true;
  }
  b.label = S.wrap > 0 ? '¡Lo está envolviendo en seda!' : S.q != null ? '¡Quedó pegado en una telaraña! Tironea para soltarse' : '¡Tiene seda pegada en el cuerpo!';
  const arm = w.has(e, 'Person') ? armedOf(w, e) : 0; if (tick - S.at > 6 && near > 2.4) S.str -= (0.22 + 0.2 * Math.sqrt(H.max / 100)) * (0.6 + rng() * 0.8) * (1 + arm * 0.5);   // con algo filoso corta los hilos
  if (tick % 9 === e % 9 && rng() < 0.5) { p.face = rng() < 0.5 ? 1 : -1; if (S.q != null) burst(p.x, p.y + 0.1, 'dust', rng); }
  if (S.wrap === 0 && near < 1.9 && tick >= (S.hitAt ?? S.at + 20)) {      // pegado y todo, se defiende como puede
    S.hitAt = tick + 26 + Math.floor(rng() * 12); const F = w.get(S.by, 'Health'), v = (w.has(e, 'Person') ? 5 + arm * 9 : Math.min(26, (SPECIES[w.get(e, 'Species').id].attack ?? H.max * 0.08) * 0.5)); if (v > 1 && F) { F.hp -= v; F.cause = 'pelea'; hooks.struck?.(w, tick, S.by, e, v / F.max); }
  }
  if (S.str <= 0) { loose(w, grid, e, b, tick, 'tira'); return false; } return true;
}
// Lo mismo para una criatura chica.
export function silkCrit(w, grid, c, tick, rng) {
  const S = c.silk; if (!S) return false; if (c.gone || c.aloft || c.swim || (c.z ?? 0) > 0.6) { c.silk = undefined; return false; }
  S.str -= (0.16 + 0.2 * Math.sqrt((c._H?.max ?? 10) / 100)) * (0.6 + rng() * 0.8); if (S.str <= 0) { loose(w, grid, c, c, tick, 'tira'); return false; } return true;
}

// ---- cada tick ----
const SHOT = 11;                                                          // lo que tarda la seda en llegar
export function shoot(grid, p, q, by, tick) { (grid.silkShots ??= []).push({ x0: p.x + (p.face ?? 1) * 0.9, y0: p.y - 0.3, x1: q.x, y1: q.y, at: tick, n: SHOT, by }); }
const outside = (w, e, b, tick) => !b.inside && !b.inDen && !b.burrow && !b.inBoat && b.canoe == null && !b.silk && !(b.silkOff > tick) && b.perched == null && b.held == null && !(b.job?.pz > 0);
const small = c => !c.gone && c.mi && c.e != null && !c.silk && (c.z ?? 0) < 0.4 && !c.under && !c.deep && !c.swim && !c.away && !c.aloft && !c.climb && (c._H?.max ?? 0) >= 2 && !['spider', 'coral', 'pfish', 'tadpole', 'bat'].includes(c.k);
export function snareSystem(w, grid, tick, rng) {
  const D = grid.silkShots;
  if (D?.length) {
    for (const s of D) if (tick >= s.at + s.n) {
      s.done = true; let hit = null, bd = 1.05; for (const e of w.query('Position', 'Health', 'Brain', 'Species')) { if (e === s.by || w.has(e, 'Carcass')) continue; const p = w.get(e, 'Position'), d = Math.hypot(p.x - s.x1, p.y - s.y1); if (d < bd && outside(w, e, w.get(e, 'Brain'), tick) && !w.get(e, 'Mover')?.swim && !w.get(e, 'Mover')?.aloft) { bd = d; hit = e; } }
      for (const c of grid.critters ?? []) { const d = Math.hypot(c.x - s.x1, c.y - s.y1); if (d < bd && small(c) && !(c.silkOff > tick)) { bd = d; hit = c; } }
      if (hit != null) stick(w, grid, hit, null, s.by, tick, 55); else burst(s.x1, s.y1, 'dust', rng);
    }
    grid.silkShots = D.filter(s => !s.done);
  }
  if (tick % STEP) return;
  if (grid.wrapped?.length) { for (const e of grid.wrapped) { const C = w.get(e, 'Carcass'); if (C) C.silk = 1; } grid.wrapped = grid.wrapped.filter(e => w.has(e, 'Position') && (w.has(e, 'Carcass') || w.get(e, 'Brain')?.silk)); }
  const L = grid.snares; if (!L?.length) return;
  const rain = grid.weather === 'rain'; let gone = false;
  for (const q of L) {
    const X = Math.floor(q.x), Y = Math.floor(q.y), i = Y * grid.w + X, her = w.has(q.own, 'Health') && !w.has(q.own, 'Carcass') && w.get(q.own, 'Species')?.id === 'aracne';
    q.tear += STEP * ((her ? 0.1 : 1) + (rain ? 0.4 : 0)) / TPD;           // sin dueña se deshace en un día; la lluvia la gasta
    let burn = false; if (grid.fire) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (grid.fire[i + b * grid.w + a]) burn = true;
    if (burn) { for (let k = 0; k < 5; k++) burst(q.x + (rng() - 0.5) * 2.4, q.y + (rng() - 0.5) * 1.6, 'steam', rng); tally(grid, 'telaQuemada'); }
    if (burn || q.tear >= 1 || grid.built[i] || grid.tree[i] || wetAt(grid, i)) { q.gone = gone = true; continue; }
    if (q.built < 0.6) continue;
    for (const e of w.query('Position', 'Health', 'Brain', 'Species')) {
      const p = w.get(e, 'Position'), dx = Math.abs(p.x - q.x), dy = Math.abs(p.y + 0.2 - q.y); if (dx > q.r || dy > q.r || Math.hypot(dx, dy * 1.25) > q.r * 0.9) continue;
      const S = w.get(e, 'Species').id, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); if (S === 'aracne' || w.has(e, 'Carcass') || m?.aloft || m?.swim || !outside(w, e, b, tick)) continue;
      if (tooBig(w, e)) { if (m?.path.length) { q.tear = Math.min(1, q.tear + 0.12); if (tick % 9 === 0) burst(p.x, p.y, 'dust', rng); } continue; }
      if (hash(e, q.id, Math.floor(tick / 60)) < 0.12 * (1 - q.tear)) { b.silkOff = tick + 40; continue; }   // de casualidad, pisó entre dos hilos
      stick(w, grid, e, q, q.own, tick, 100 * (1 - q.tear * 0.5)); floatText(p.x, p.y - 1, '¡Pegado!', '#e8eef8');
    }
    for (const c of grid.critters ?? []) if (Math.abs(c.x - q.x) < q.r && Math.hypot(c.x - q.x, (c.y - q.y) * 1.25) < q.r * 0.9 && small(c) && !(c.silkOff > tick) && !tooBig(w, c)) stick(w, grid, c, q, q.own, tick, 100 * (1 - q.tear * 0.5));
  }
  if (gone) { const ids = new Set(L.filter(q => q.gone).map(q => q.id)); grid.snares = L.filter(q => !q.gone); for (const e of [...w.query('Brain')]) { const S = w.get(e, 'Brain').silk; if (S && S.wrap < 1 && ids.has(S.q)) loose(w, grid, e, w.get(e, 'Brain'), tick, 'libre'); } for (const c of grid.critters ?? []) if (c.silk && ids.has(c.silk.q)) loose(w, grid, c, c, tick, 'libre'); }
}
// Ella se murió o volvió a ser chiquita: a los que tenía envueltos se les afloja la seda.
export function letAllGo(w, grid, e) { for (const o of w.query('Brain')) { const S = w.get(o, 'Brain').silk; if (S?.by === e) { S.by = null; S.str = Math.min(S.str, 40); } } }
// La ficha: qué dice del que está pegado o envuelto.
export const silkText = b => (!b?.silk ? '' : b.silk.wrap >= 1 ? 'Aracne lo envolvió en seda' : 'Está pegado en la seda de Aracne');

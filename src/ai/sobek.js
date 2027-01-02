// Sobek: el cocodrilo que mutó (world/mutagen.js). Al mutar cambia también por dentro (ai/mutant-mind.js, la mente que comparten los mutantes de tierra). Lo propio de él sale de
// los cocodrilos de verdad (en.wikipedia.org/wiki/Nile_crocodile, scientificamerican.com «The Secret of the Crocodile Death Roll»):
// · Su lugar es una laguna, no un pedazo de tierra. Pasa horas hundido, con los ojos afuera: con los juncos que le crecieron en el lomo parece una islita. Un cocodrilo espera
//   así días enteros, y algunos se ponen ramas en el hocico para engañar a los pájaros.
// · Al que se arrima a tomar agua le salta de golpe, lo agarra y gira con él en la boca (el giro de la muerte). Después lo arrastra al agua y se lo come ahí.
// · En tierra corre poco y a los tirones, pero sale de noche a buscar presas y casas. Al que tiene atrás o a los costados lo barre de un coletazo, y lo manda por el aire.
// · Es de sangre fría (world/cold-blood.js): a la mañana sale a la orilla y se queda al sol con la boca abierta.
// · Brama con el cuerpo medio hundido, y el agua le salta alrededor.
import { kinds } from '../core/kinds.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=952';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { morphTick } from '../world/mutagen.js?v=952';
import { isCold, sunUp } from '../world/cold-blood.js?v=952';
import { backToLake } from '../world/caimans.js';
import { hooks } from '../world/mad.js';
import { rise } from '../world/powers.js?v=952';
import { die } from '../world/critter-mind.js';
import { hourOf } from '../core/calendar.js?v=952';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { thud, scare, flatten } from './coloso.js?v=952';
import { foeHitting } from './struck.js?v=952';
import { mutantScores, trample, guardLair, goWild, stirBeast, nightAt, enraged, quarry, bigC } from './mutant-mind.js?v=952';
import { raids } from './mutant-itch.js?v=952';
import { afloat, inWater, water, waters, track, spot, clear } from './mutant-swim.js?v=952';
import { tileOf } from './senses.js';
import { aName } from './mind.js';

export const isSobek = (w, e) => w.get(e, 'Species')?.id === 'sobek';
const REACH = [1.2, 3.6], TALL = 1.25, MOUTH = 2.9, ROLL = 46, HIT = 120;   // a qué distancia de costado muerde; dónde tiene la boca; cuánto dura el giro; lo que saca un mordisco
const LURK = 6.5, LEAP = 5, TAIL = 4.2;                                  // desde qué distancia salta al que se arrima; cuánto sale del agua en el salto; hasta dónde llega la cola
const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
const sobeks = w => kinds(w, 'sobek', k => k === 'sobek', 'Brain', 'Health').filter(e => !w.has(e, 'Carcass'));
const keyOf = x => (x == null || typeof x === 'number' ? x : x.e), kindOf = (w, x) => w.get(x, 'Species')?.id ?? w.get(x, 'Critter')?.k;
const idx = (grid, p) => { const x = Math.floor(p.x), y = Math.floor(p.y); return grid.inside(x, y) ? y * grid.w + x : -1; };
const wetTile = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && water(grid, Y * grid.w + X); };
const splash = (x, y, rng, n = 3) => { for (let k = 0; k < n; k++) burst(x + (rng() - 0.5) * 2.4, y + (rng() - 0.5) * 0.7, 'splash', rng); };
// Al que puede agarrar. Al que nada también: en el agua es donde mejor pelea.
function fair(w, e, o) {
  if (o == null || o === e) return false; const c = w.get(o, 'Critter'); if (c) return !c.gone && !!c.mi && (c.z ?? 0) < 0.6 && !c.under && !c.deep && !c.away && !c.aloft && (bigC(c) || c.k === 'kraken');
  const b = w.get(o, 'Brain'); return !!b && w.has(o, 'Health') && !w.has(o, 'Carcass') && !b.inside && !b.inDen && !b.burrow && !b.inBoat && b.canoe == null && !w.get(o, 'Mover')?.aloft;
}
// Un paso derecho, por agua o por tierra. false: ahí no se puede.
function crawl(grid, p, x, y, v) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.05) return true; const k = Math.min(d, v) / d, X = p.x + dx * k, Y = p.y + dy * k;
  if (!wetTile(grid, X, Y) && !grid.passable(Math.floor(X), Math.floor(Y), false)) return false;
  p.x = X; p.y = Y; if (Math.abs(dx) > 0.15) p.face = dx > 0 ? 1 : -1; return true;
}
// Nada hasta (x, y) por el agua, sin cruzar tierra. Guarda el camino en job. true: llegó.
function swim(ctx, e, job, x, y, v) {
  const { w, grid, tick, rng } = ctx, p = at(w, e), to = `${Math.floor(x)},${Math.floor(y)}`;
  if (job.to !== to) { job.to = to; const S = waters(grid, idx(grid, p)), j = Math.floor(y) * grid.w + Math.floor(x); job.way = S.prev[j] > -2 ? track(S, j) : null; job.at = 0; }
  if (!job.way) return true;
  let k = job.at; while (k < job.way.length - 1 && dist(spot(grid, job.way[k]), p) < 0.8) k++;
  for (let a = Math.min(job.way.length - 1, k + 6); a > k; a--) if (clear(grid, p, spot(grid, job.way[a]))) { k = a; break; }
  job.at = k; const q = k >= job.way.length - 1 ? { x, y } : spot(grid, job.way[k]); job.v = (job.v ?? 0.01) + (v - (job.v ?? 0.01)) * 0.06; crawl(grid, p, q.x, q.y, job.v);
  if (tick % 26 === 0 && v > 0.05) burst(p.x - (p.face ?? 1) * 2, p.y, 'splash', rng); return Math.hypot(x - p.x, y - p.y) < 0.4;
}
const dive = (M, to, k = 0.05) => { M.dive = Math.round(((M.dive ?? 0) + (to - (M.dive ?? 0)) * k) * 1000) / 1000; };   // 0: nada con el lomo afuera · 1: solo los ojos y los juncos (entity-render.js)

// ---- su laguna ---- La más tranquila de las que tiene cerca: agua dulce, con lugar para él, y lejos de los pueblos. Si no hay ninguna, el mar cerca de la costa.
function pickLake(ctx, e) {
  const { w, grid, rng } = ctx, p = at(w, e), H = []; let best = null, bv = 1e9;
  for (const s of w.query('Structure', 'Position')) if (w.get(s, 'Structure').kind !== 'ruin') H.push(at(w, s));
  for (let k = 0; k < 500; k++) {
    const a = rng() * 6.283, r = 1 + rng() * (k < 250 ? 28 : 75), x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r), i = grid.inside(x, y) ? y * grid.w + x : -1; if (i < 0 || !water(grid, i)) continue;
    const L = grid.lakes?.[grid.lakeId?.[i] ?? -1]; if (!L || !L.sea && (L.size < 26)) continue;
    let shore = 9; for (let b = -5; b <= 5; b++) for (let c = -5; c <= 5; c++) { const X = x + c, Y = y + b; if (grid.inside(X, Y) && !water(grid, Y * grid.w + X)) shore = Math.min(shore, Math.hypot(b, c)); }
    if (shore < 1.6 || shore > 5) continue; let side = 0; for (let c = -4; c <= 4; c++) if (!wetTile(grid, x + c, y)) side++;   // que entre entero, de punta a punta
    let v = side * 2.5 + r * 0.12 + Math.abs(shore - 3) + (L.sea ? 14 : 0) + (L.size < 45 ? 3 : 0); for (const q of H) { const d = Math.hypot(q.x - x, q.y - y); if (d < 16) v += (16 - d) * 0.15; }
    for (const o of sobeks(w)) { const G = memo(w, o).lair; if (o !== e && G && Math.hypot(G[0] - x, G[1] - y) < 20) v += 30; }
    if (v < bv) { bv = v; best = [x + 0.5, y + 0.5]; }
  }
  return best;
}
// Dónde entrar al agua para ir a su lugar: una casilla de tierra pegada, y la de agua de al lado.
function gate(ctx, e, L) {
  const { w, grid } = ctx, S = waters(grid, idx(grid, { x: L[0], y: L[1] })), p = at(w, e), list = S.shore.map(([land, wet, d]) => [dist(spot(grid, land), p) + d * 0.3, land, wet]).sort((a, b) => a[0] - b[0]);
  for (let k = 0; k < Math.min(4, list.length); k++) { const [, land, wet] = list[k * Math.max(1, Math.floor(list.length / 12))] ?? list[k]; if (goTo(ctx, e, land % grid.w, (land / grid.w) | 0, { maxNodes: 7000 })) return wet; }
  return null;
}

// ---- lo que decide ----
export function sobekScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, wet = inWater(w, grid, e), only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  if (M.roar) return only('SobekRoar', 40);
  const wild = enraged(M, tick), by = foeHitting(w, e, tick), hot = by != null && !(M.skip?.[keyOf(by)] > tick) && fair(w, e, keyOf(by)); M.swimAt = tick + TPD;   // las vueltas por el mar son de los otros mutantes: este vive en el agua
  if (job === 'SobekHunt' && b.job.busy) return only('SobekHunt', 45);     // con uno en la boca no lo suelta
  if (hot && (!wet || nearShore(grid, at(w, keyOf(by)), LEAP) || wetTile(grid, at(w, keyOf(by)).x, at(w, keyOf(by)).y))) { M.foe = keyOf(by); b.asleep = b.resting = false; return only('SobekHunt', 44); }
  if (wet) {
    b.asleep = false; if (job === 'SobekHunt') return only('SobekHunt', 30); if (job === 'MutantSwim') return only('MutantSwim', 25);
    if (wild || tick >= (M.nextAt ?? 0)) { const q = near(ctx, e, wild ? 13 : LURK, wild || n.hunger < 0.55); if (q != null) { M.foe = q; return only('SobekHunt', 30); } }
    if (wild) return only('MutantSwim', 25);                               // no hay nadie a tiro: sale a buscarlos
    if (sally(M, clock, tick)) return only('MutantSwim', 25);
    const L = grid.lakes?.[grid.lakeId?.[idx(grid, at(w, e))] ?? -1];
    if (!M.lair && !L?.sea && (L?.size ?? 0) < 26) return only('MutantSwim', 25);   // un charco: acá no entra
    if (job === 'SobekSun' || wantsSun(ctx, b, M)) return only('SobekSun', 21);
    return only('SobekLurk', 20);
  }
  if (!wild) sally(M, clock, tick);
  mutantScores(ctx, e, o); o.Sleep = 0; b.asleep = false;
  if (job === 'SobekHunt') { o.SobekHunt = 9.5; return; }
  if (o.Savage) { o.SobekHunt = o.Savage; o.Savage = 0; }
  if (o.SobekHunt || o.Rampage > 1) return;
  for (const k of ['MutantGo', 'MutantSeek', 'MutantRest', 'Hunt', 'Scavenge', 'Drink', 'Larder']) o[k] = 0;   // come y toma en el agua
  if (job === 'SobekSun' || wantsSun(ctx, b, M)) { o.SobekSun = 3; return; }
  if (!enraged(M, tick)) { if (tick >= (M.homeAt ?? 0)) o.SobekHome = 3.5; else o.MutantRest = 0.9; }
}
const nearShore = (grid, p, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) <= r && wetTile(grid, p.x + a, p.y + b)) return true; return false; };
const wantsSun = ({ grid, tick, clock }, b, M) => sunUp(clock.hour, grid.weather === 'rain') && tick >= (M.sunAt ?? 0) && (isCold(b) || clock.hour > 8.5 && clock.hour < 12.5);
// Cuando le ganan las ganas (mutant-itch.js) y es de noche, sale a tierra: vuelve la furia del principio por un rato.
function sally(M, clock, tick) {
  if (!raids(M, tick) || !clock.isNight) return false;
  M.wild = tick + Math.round(0.42 * TPD); return true;
}
// El que tiene más a tiro desde el agua: nadando, o parado cerca de la orilla.
function near(ctx, e, r, keen) {
  const { w, grid, tick } = ctx, p = at(w, e), M = memo(w, e); let best = null, bd = 1e9;
  const see = (o, q) => { const d = dist(p, q); if (d > r || M.skip?.[o] > tick || !wetTile(grid, q.x, q.y) && !nearShore(grid, q, 3)) return; const v = d - (w.get(o, 'Brain')?.job?.type === 'Drink' ? 3 : 0) + (!keen && d > 3.5 ? 90 : 0); if (v < bd && v < 60) { bd = v; best = o; } };
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (fair(w, e, o)) see(o, at(w, o));
  for (const c of grid.critters ?? []) if (c.e != null && Math.abs(c.x - p.x) < r && Math.abs(c.y - p.y) < r && fair(w, e, c.e)) see(c.e, c);
  return best;
}

// ---- los golpes ----
function hurt(ctx, e, o, v, frac = 0.3) {
  const { w, tick } = ctx, c = w.get(o, 'Critter'); v *= vigor(w.get(e, 'Brain'), tick);
  if (c) { if (!c._H) return false; c._H.hp -= v; if (c._H.hp <= 0) { die(c, 'sobek'); return true; } hooks.struck?.(w, tick, c, e, frac); return false; }
  const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= v; H.cause = 'sobek'; b.asleep = false; b.nextThink = tick; b.reel = tick; if (H.hp > 0) hooks.struck?.(w, tick, o, e, frac); return H.hp <= 0;
}
const bodyMax = (w, o) => w.get(o, 'Health')?.max ?? w.get(o, 'Critter')?._H?.max ?? 1;
const light = (w, o) => w.has(o, 'Person') || !['coloso', 'atomo', 'sobek', 'elephant', 'kraken', 'dragon', 'whale'].includes(kindOf(w, o)) && bodyMax(w, o) < 420;
// El coletazo: barre lo que tiene atrás y a los costados. A los livianos los manda por el aire.
function sweep(ctx, e) {
  const { w, grid, tick, rng } = ctx, p = at(w, e), f = -(p.face ?? 1), X = p.x + f * 2.2; thud(grid, X, p.y, 2.4); for (let k = 0; k < 5; k++) burst(X + (rng() - 0.5) * 4, p.y + rng() * 0.8, inWater(w, grid, e) ? 'splash' : 'dust', rng);
  flatten(grid, X, p.y + 0.3, 1.8, tick, rng, 0.8); let n = 0;
  for (const o of [...w.query('Position', 'Health', 'Brain', 'Species')]) {
    if (!fair(w, e, o)) continue; const q = at(w, o), dx = (q.x - p.x) * f, dy = Math.abs(q.y - p.y); if (dx < -1.4 || dx > TAIL || dy > 1.9) continue; n++;
    const big = !light(w, o); if (hurt(ctx, e, o, big ? 55 : 34 + bodyMax(w, o) * 0.12, 0.35) || big) continue;
    const d = dist(p, q) || 1; rise(w, grid, { e: o }, { by: null, vz: 0.2, vx: (q.x - p.x) / d * 0.13, vy: (q.y - p.y) / d * 0.08 });
  }
  for (const c of [...grid.critters ?? []]) if (c.e != null && !c.gone && c._H && Math.abs(c.y - p.y) < 1.8 && (c.x - p.x) * f > -1 && (c.x - p.x) * f < TAIL && fair(w, e, c.e)) hurt(ctx, e, c.e, 40, 0.4);
  count(grid, 'sobekCola'); return n;
}
const behind = (w, e) => { const p = at(w, e), f = -(p.face ?? 1); let n = 0; for (const o of w.query('Position', 'Health', 'Brain', 'Species')) { if (!fair(w, e, o)) continue; const q = at(w, o), dx = (q.x - p.x) * f; if (dx > -0.8 && dx < TAIL && Math.abs(q.y - p.y) < 1.8) n += w.has(o, 'Person') ? 1 : 1.5; } return n; };
const nameOf = (w, o) => (w.has(o, 'Person') ? 'una persona' : aName(kindOf(w, o)));
const mouthAt = (p, z = 1) => ({ x: p.x + (p.face ?? 1) * MOUTH * z, y: p.y + 0.1 });

export const SOBEK_JOBS = {
  // Acecha, salta, agarra, gira y se lo lleva al agua. En tierra es lo mismo, corriendo.
  SobekHunt: {
    label: '¡Ataca!',
    start(ctx, e, job) { const { w, grid } = ctx, M = memo(w, e); job.foe = fair(w, e, M.foe) ? M.foe : quarry(ctx, e, M); job.ok = job.foe != null; job.t = 0; job.phase = 'go'; job.from = inWater(w, grid, e); job.hits = 0; w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), m = w.get(e, 'Mover'), n = w.get(e, 'Needs'), p = at(w, e), wet = inWater(w, grid, e); if (!job.ok) return 'FAIL'; job.t++; job.roll = null;
      if (job.phase === 'feed') return this.feed(ctx, e, job);
      if (job.phase === 'tail') {                                          // junta la cola y la larga
        m.path = []; job.act = 'tail'; job.label = 'Barre a los que tiene atrás de un coletazo'; if (tick === job.next) sweep(ctx, e);
        if (tick < job.next + 9) return 'RUNNING'; job.phase = 'go'; job.act = null; job.busy = false; job.tailAt = tick + 34; return 'RUNNING';
      }
      if (job.phase === 'roll') return this.roll(ctx, e, job);
      const hitter = keyOf(foeHitting(w, e, tick)); if (hitter != null && hitter !== job.foe && !(M.skip?.[hitter] > tick) && fair(w, e, hitter)) { job.foe = M.foe = hitter; job.t = 0; job.to = null; m.path = []; }
      const q = at(w, job.foe); if (!q || !fair(w, e, job.foe)) return 'DONE';
      const dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y), d = dist(p, q);
      if (job.phase === 'snap') {                                          // ya se tiró: cierra la boca aunque el otro corra
        job.act = 'snap'; const v = 0.15 / (d || 1), Z = size(w, e, tick), far = REACH[1] * Z, reach = dx <= far && dy <= TALL; if (!reach || dx > far - 0.6 * Z) crawl(grid, p, p.x + (q.x - p.x) * v, p.y + (q.y - p.y) * v, 0.15);
        if (tick < job.next) return 'RUNNING'; job.hitAt = tick; m.path = []; thud(grid, q.x, q.y, 1.8); burst(q.x, q.y, 'dust', rng); if (wet) splash(p.x + p.face * 2, p.y, rng, 5);
        if (Math.abs(q.x - p.x) > far + 0.5 || Math.abs(q.y - p.y) > TALL + 0.5) { job.phase = 'go'; job.act = null; job.busy = false; job.miss = (job.miss ?? 0) + 1; job.at2 = tick + 12; if (job.miss > 3) { (M.skip ??= {})[job.foe] = tick + 500; return 'DONE'; } return 'RUNNING'; }   // se le escapó: no corre mucho más
        job.hits++; const lone = light(w, job.foe), dead = hurt(ctx, e, job.foe, lone ? 40 : HIT + bodyMax(w, job.foe) * 0.05); M.bitAt = tick; count(grid, 'sobekMuerde');
        if (dead && w.get(job.foe, 'Critter')) { n.hunger = Math.min(1, n.hunger + 0.08); return 'DONE'; }
        if (lone || job.hits % 3 === 0) { job.phase = 'roll'; job.r0 = tick; job.held = lone; job.busy = true; job.act = 'roll'; count(grid, 'sobekGiro'); floatText(p.x, p.y - 2.6, '¡GRRROOOM!', '#d8f0a0'); }
        else { job.phase = 'go'; job.act = null; job.busy = false; job.at2 = tick + 16; }
        return 'RUNNING';
      }
      // va hacia el otro
      job.act = null; const hidden = wet && job.from && !job.seen; job.label = hidden ? `Se arrima por abajo del agua a ${nameOf(w, job.foe)}` : hitter === job.foe ? `Se defiende de ${nameOf(w, job.foe)}` : `Ataca a ${nameOf(w, job.foe)}`; job.near = d < 4;
      if (tick >= (job.tailAt ?? 0) && tick % 6 === 0 && behind(w, e) >= (dx < REACH[0] * size(w, e, tick) + 0.4 ? 1 : 2)) { job.phase = 'tail'; job.busy = true; job.next = tick + 10; m.path = []; return 'RUNNING'; }
      if (tick < (job.at2 ?? 0)) { if (dx > 0.2) p.face = q.x > p.x ? 1 : -1; return 'RUNNING'; }
      const qWet = wetTile(grid, q.x, q.y), leap = wet && !qWet && d < LEAP + 1.5 && dy < 3.4 || d < REACH[1] * size(w, e, tick) + 0.4 && dy < TALL + 0.5;
      if (dx < REACH[0] * size(w, e, tick) && d < 3) { if (dx > 0.1) p.face = q.x > p.x ? 1 : -1; if (!crawl(grid, p, p.x - p.face, p.y, 0.05)) { job.phase = 'tail'; job.busy = true; job.next = tick + 8; } p.face = q.x > p.x ? 1 : -1; return 'RUNNING'; }   // con el hocico tan largo, se echa para atrás
      if (leap) { job.phase = 'snap'; job.busy = true; job.next = tick + (d > REACH[1] ? 11 : 8); p.face = q.x > p.x ? 1 : -1; m.path = []; m.run = false; dive(M, 0, 1); if (wet) { splash(p.x, p.y, rng, 7); if (hidden) { scare(w, grid, e, tick, 9, 'sobek'); count(grid, 'sobekSalta'); } } job.seen = true; return 'RUNNING'; }
      if (job.t > (hitter === job.foe ? 520 : wet ? 420 : 200)) { (M.skip ??= {})[job.foe] = tick + 600; return 'DONE'; }
      if (wet) {
        dive(M, hidden ? 0.92 : 0.2, 0.08); let to = q; if (!qWet) { const S = job.S?.f === idx(grid, q) ? job.S : (job.S = { f: idx(grid, q), at: bank(grid, p, q) }); to = S.at; if (!to) { (M.skip ??= {})[job.foe] = tick + 300; return 'FAIL'; } if (dist(p, to) < 0.7) { if (d < 9 && crawl(grid, p, q.x, q.y, 0.08)) return 'RUNNING'; (M.skip ??= {})[job.foe] = tick + 300; return 'FAIL'; } }
        if (swim(ctx, e, job, to.x, to.y, hidden ? 0.05 : 0.1) && (!job.way || d > 3)) { (M.skip ??= {})[job.foe] = tick + 400; return 'FAIL'; } return 'RUNNING';   // por el agua no se llega
      }
      if (qWet && d < 6) { if (!crawl(grid, p, q.x, q.y, 0.09)) return 'FAIL'; return 'RUNNING'; }   // se tira al agua atrás del otro
      if (tick >= (job.path ?? 0) || !m.path.length) { job.path = tick + 14; const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 1600 })) { (M.skip ??= {})[job.foe] = tick + 400; return 'FAIL'; } }
      m.run = true; return 'RUNNING';
    },
    // El giro de la muerte: con el otro en la boca, da vueltas sobre sí mismo.
    roll(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), n = w.get(e, 'Needs'), M = memo(w, e), u = tick - job.r0, o = job.foe, wet = inWater(w, grid, e), q = at(w, o); w.get(e, 'Mover').path = []; job.act = 'roll'; job.roll = u; job.label = 'Gira con la presa en la boca';
      const gone = !q || w.has(o, 'Critter') && w.get(o, 'Critter').gone || !w.has(o, 'Critter') && !w.has(o, 'Health') && !w.has(o, 'Carcass');
      if (!gone && job.held) { const g = mouthAt(p, size(w, e, tick)); q.x = g.x; q.y = g.y + 0.05; const m = w.get(o, 'Mover'), b = w.get(o, 'Brain'); if (m) { m.path.length = 0; m.run = false; } if (b) { b.job = null; b.nextThink = tick + 3; b.label = '¡Lo agarró Sobek!'; b.reel = tick; } }
      if (u % 6 === 0) { if (wet) splash(p.x + p.face * 1.5, p.y, rng, 3); else { burst(p.x + (rng() - 0.5) * 4, p.y + 0.2, 'dust', rng); flatten(grid, p.x, p.y + 0.3, 1.5, tick, rng, 0.5); } thud(grid, p.x, p.y, 1); }
      if (!gone && u % 11 === 10 && !w.has(o, 'Carcass')) hurt(ctx, e, o, job.held ? 26 + bodyMax(w, o) * 0.2 : 60, 0.4);
      if (u < ROLL && !gone) return 'RUNNING';
      job.roll = null; job.busy = false; job.act = null; const dead = !gone && w.has(o, 'Carcass'); if (w.has(o, 'Person') || dead && w.get(o, 'Carcass').human) count(grid, 'sobekGente');
      if (dead && n.hunger < 0.9 && !enraged(M, tick)) { job.phase = 'feed'; job.body = o; job.t = 0; job.haul = null; return 'RUNNING'; }
      if (gone || dead || !fair(w, e, o)) return 'DONE'; job.phase = 'go'; job.at2 = tick + 20; return 'RUNNING';
    },
    // Lo arrastra al agua y se lo come ahí, tironeando.
    feed(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), car = w.get(job.body, 'Carcass'), q = w.get(job.body, 'Position'), n = w.get(e, 'Needs'), wet = inWater(w, grid, e), M = memo(w, e); if (!car || !q || car.meat <= 0.5 || n.hunger >= 0.99 || job.t > 900) return 'DONE';
      const g = mouthAt(p, size(w, e, tick)), k = Math.hypot(g.x - q.x, g.y - q.y); if (k > 6) return 'DONE'; if (k > 0.1) { q.x += (g.x - q.x) * 0.3; q.y += (g.y - q.y) * 0.3; }
      if (!wet && job.t < 500) { job.haul ??= bank(grid, p, p) ?? 0; if (job.haul && dist(job.haul, p) < 14 && crawl(grid, p, job.haul.x, job.haul.y, 0.045)) { p.face = job.haul.x > p.x ? -1 : 1; job.act = 'haul'; job.label = 'Arrastra a su presa al agua'; if (tick % 9 === 0) burst(q.x, q.y + 0.2, 'dust', rng); return 'RUNNING'; } }   // para atrás, sin soltarla
      job.act = 'tear'; dive(M, 0.15); job.label = 'Se come lo que agarró'; if (tick % 14 === 0) { const c = Math.min(car.meat, 7); car.meat -= c; n.hunger = Math.min(1, n.hunger + c / 130); if (wet) splash(g.x, g.y, rng, 1); }
      return 'RUNNING';
    },
    end(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e); w.get(e, 'Mover').run = false; M.foe = null; M.turn = true; job.roll = null; M.nextAt = tick + (enraged(M, tick) ? 4 : 500); if (M.skip) for (const k in M.skip) if (M.skip[k] < tick) delete M.skip[k]; },
  },
  // Hundido en su lugar, quieto, con los ojos afuera.
  SobekLurk: {
    label: 'Acecha hundido',
    start(ctx, e, job) { const { w, grid } = ctx, M = memo(w, e); job.t = 0; if (!M.lair || !wetTile(grid, M.lair[0], M.lair[1])) { M.lair = pickLake(ctx, e); if (M.lair) count(grid, 'sobekLaguna'); } },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), n = w.get(e, 'Needs'), p = at(w, e); if (!inWater(w, grid, e)) return 'DONE'; n.thirst = 1; job.t++;
      const L = M.lair; if (L && dist({ x: L[0], y: L[1] }, p) > 0.6 && !job.here) { dive(M, 0.45); job.label = 'Nada hacia su lugar'; if (swim(ctx, e, job, L[0], L[1], 0.05)) { if (!job.way) { job.here = true; M.lair = [Math.floor(p.x) + 0.5, Math.floor(p.y) + 0.5]; } } return job.t < 2400 ? 'RUNNING' : 'FAIL'; }
      dive(M, 1, 0.03); n.energy = Math.min(1, n.energy + 0.0005); job.act = 'lurk'; job.label = 'Hundido en su laguna: solo se le ven los ojos y los juncos del lomo'; if (tick % 90 === e % 90 && rng() < 0.4) burst(p.x + (p.face ?? 1) * 3, p.y, 'splash', rng);
      if (rng() < 0.0006) p.face = -(p.face ?? 1); return job.t < 700 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { },
  },
  // De vuelta a su laguna.
  SobekHome: {
    label: 'Vuelve al agua',
    start(ctx, e, job) { const { w, grid } = ctx, M = memo(w, e); job.t = 0; job.gate = null; if (!M.lair || !wetTile(grid, M.lair[0], M.lair[1])) { M.lair = pickLake(ctx, e); if (M.lair) count(grid, 'sobekLaguna'); } if (M.lair) job.gate = gate(ctx, e, M.lair); job.ok = job.gate != null; if (!job.ok) { M.lair = null; } },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e); if (!job.ok || ++job.t > 2600) return 'FAIL'; if (inWater(w, grid, e)) { afloat(w, grid, e, tick); return 'DONE'; }
      if (walking(ctx, e)) return 'RUNNING'; const q = spot(grid, job.gate); return dist(p, q) < 3 && crawl(grid, p, q.x, q.y, 0.05) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { if (!inWater(ctx.w, ctx.grid, e)) memo(ctx.w, e).homeAt = ctx.tick + 300; },
  },
  // Al sol, en la orilla, con la boca abierta: así se refresca la cabeza mientras calienta el cuerpo.
  SobekSun: {
    label: 'Sale a tomar sol',
    start(ctx, e, job) { const { w, grid } = ctx, p = at(w, e); job.t = 0; if (inWater(w, grid, e)) { job.to2 = shoreOf(ctx, p); job.ok = !!job.to2; } else job.ok = true; w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), p = at(w, e), n = w.get(e, 'Needs'); if (!job.ok || ++job.t > 1500) return 'FAIL';
      if (inWater(w, grid, e) || job.up) { dive(M, 0.2); const [land, wet] = job.to2 ?? []; if (land == null) return 'FAIL'; const a = spot(grid, wet), c = spot(grid, land); if (!job.up) { if (swim(ctx, e, job, a.x, a.y, 0.045) || dist(p, a) < 0.8) job.up = true; return 'RUNNING'; } if (!crawl(grid, p, c.x, c.y, 0.03)) return 'FAIL'; if (dist(p, c) < 0.3) { job.up = false; job.to2 = null; } return 'RUNNING'; }
      b.resting = true; job.act = 'sun'; n.energy = Math.min(1, n.energy + 0.0004); job.lie = (job.lie ?? 0) + 1; job.label = isCold(b) ? 'Echado al sol: todavía tiene el cuerpo frío' : 'Al sol en la orilla, con la boca abierta';
      return job.lie < 640 && sunUp(hourOf(ctx.tick), grid.weather === 'rain') ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Brain').resting = false; memo(ctx.w, e).sunAt = ctx.tick + (job.ok ? Math.round(0.6 * TPD) : 500); },
  },
  SobekRoar: {
    label: 'Brama',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = 'roar'; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); job.t++; dive(memo(w, e), 0, 0.2);
      if (job.t === 9) { job.label = job.first ? 'Se mira las garras y brama' : 'Brama: nadie entra en su laguna'; floatText(p.x, p.y - 3.4, '¡GRRROOOOOM!', '#d8f0a0'); thud(grid, p.x, p.y, 2.2); scare(w, grid, e, tick, 22, 'sobek'); count(grid, 'sobekBrama'); }
      if (job.t > 9 && job.t < 52 && job.t % 4 === 0 && inWater(w, grid, e)) splash(p.x, p.y, rng, 4);   // el agua le baila en el lomo
      return job.t < 62 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
};
// La casilla de agua desde la que se llega más cerca de q, y que se alcanza desde p (o la más cercana a q, si p está en tierra).
function bank(grid, p, q) {
  let best = null, bd = 1e9; const S = wetTile(grid, p.x, p.y) ? waters(grid, idx(grid, p)) : null, X = Math.floor(q.x), Y = Math.floor(q.y), R = S ? 7 : 13;
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const x = X + a, y = Y + b, i = y * grid.w + x; if (!grid.inside(x, y) || !water(grid, i) || S && S.prev[i] === -2) continue; const d = Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y); if (d < bd) { bd = d; best = { x: x + 0.5, y: y + 0.5 }; } }
  return best;
}
function shoreOf(ctx, p) {                                                 // el pedazo de orilla más a mano donde echarse, a cielo abierto
  const { grid } = ctx, S = waters(grid, idx(grid, p)); let best = null, bd = 1e9;
  for (const [land, wet, d] of S.shore) { if (grid.tree[land] || grid.tree[land + grid.w] || grid.built[land]) continue; if (d < bd) { bd = d; best = [land, wet]; } } return best;
}

// Cada tick (main.js). Devuelve { back: [[número de antes, el cocodrilo]] } o null.
export function sobekSystem(w, grid, tick, rng) {
  let out = null;
  for (const e of sobeks(w)) {
    afloat(w, grid, e, tick); const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health');
    if (b.morph) { const r = morphTick(w, e, tick, rng); if (r?.grown) { M.roar = 'first'; goWild(M, tick); } if (r?.crit) { backToLake(grid, r.crit); grid.critters.push(r.crit); (out ??= { back: [] }).back.push([e, r.crit]); continue; } M.hp = H.hp; continue; }
    if (M.hp != null && H.hp < M.hp - 0.5) { const f = foeHitting(w, e, tick) ?? b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 4); const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v; }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    if (!inWater(w, grid, e) || b.job?.type === 'MutantSwim') { if (M.dive) dive(M, 0, 0.2); }
    stirBeast(w, grid, e, M, tick, nightAt(tick)); trample(w, grid, e, tick, rng); if (tick % 20 === e % 20 && b.job?.type === 'SobekLurk' && guardLair(w, grid, e, M, tick) && rng() < 0.35) { M.roar = true; b.nextThink = tick; }
    if (tick % 40 === e % 40 && b.job?.type === 'SobekLurk') b.nextThink = tick;   // aunque esté quieto, mira
  }
  return out;
}

export function sobekThought(w, e) {
  if (!isSobek(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), j = b.job?.type;
  if (b.morph) return b.morph.dir > 0 ? 'La laguna se achica. ¿O soy yo?' : 'El agua vuelve a taparme entero...';
  if (j === 'SobekHunt') return { roll: 'Doy vueltas y no suelto.', feed: 'Abajo del agua sabe mejor.', tail: 'Los que vienen por atrás no me conocen.' }[b.job.phase] ?? (b.job.from && !b.job.seen ? 'Despacio. Todavía no me vio.' : 'Tuyo es el susto. Mía, la carne.');
  if (j === 'SobekLurk') return b.job.act ? 'Soy una isla. Vení a tomar agua.' : 'Quiero volver a mi barro.';
  if (j === 'SobekHome') return 'La tierra me pesa. Agua.'; if (j === 'SobekSun') return 'Sol en el lomo, viento en los dientes.'; if (j === 'SobekRoar') return 'Que el agua tiemble.';
  if (j === 'MutantSwim') return 'Es de noche. Salgo a buscar lo que no viene.'; if (j === 'Rampage') return 'Madera seca. Se rompe fácil.'; return isCold(b) ? null : 'Todo lo que toma agua, un día se agacha.';
}
export function sobekText(w, e) {
  if (!isSobek(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b);
  return `Era un cocodrilo: ${b.morph ? 'está cambiando por el Mutágeno.' : `el Mutágeno le cambió el cuerpo y la cabeza. Acecha hundido, con juncos en el lomo, y de noche sale a tierra.${M.lair ? ' Ya eligió su laguna.' : ''}`}${kidText(b)}${(M.rage ?? 0) > 0.34 ? ' Está furioso.' : ''}`;
}

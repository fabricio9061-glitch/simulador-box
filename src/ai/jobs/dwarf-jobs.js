// Lo que hacen los enanos (world/dwarf-folk.js): cavar abajo, levantar con piedra, cuidar las setas del sótano, forjar, cantar de noche alrededor de la fragua,
// tallar los nombres y salir a saldar un agravio.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { owedBy } from '../own-way.js?v=938';
import { hit } from '../stand.js';
import { aliveX, at, byKey } from '../temper.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { isDwarf } from '../../data/races.js?v=938';
import { feel } from '../../world/feelings.js';
import { armedOf } from '../../world/armed.js';
import { blowNow, engage, jolt } from '../../world/melee.js?v=938';
import { pace, practice } from '../../world/skills.js';
import { takeTool, toolSpeed, wearTool } from '../../world/workshops.js?v=938';
import { SAME } from './alien-jobs.js?v=938';
import { folkOf, storeOf } from '../../world/alien-folk.js?v=938';
import { noneLeft } from '../../world/quarry.js?v=938';
import { heart, tryLore, townKnows, uncarved } from '../../world/race-lore.js?v=938';
import { TOWN_LABEL } from '../../data/race-town.js?v=938';
import { loreScores } from './lore-jobs.js?v=938';
import { propsOf, jobAt, GROW, cellarsOf, COST, CROP, deepen, dwarfTown, forgeOf, hew, hewTime, layStone, leftIn, LOG_MAX, nextSmith, openGrudges, pieceDone, ripeCaps, songOf, steleOf, workOf } from '../../world/dwarf-folk.js?v=938';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const to = (ctx, e, o, n = 5000) => goTo(ctx, e, ...tileOf(ctx.w.get(o, 'Position')), { adjacent: true, maxNodes: n });
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const facing = (p, x) => { p.dir = 'side'; p.face = Math.sign(x - p.x) || p.face; };
const doing = (w, type, not) => { let n = 0; for (const o of w.query('Person', 'Brain')) if (o !== not && w.get(o, 'Brain').job?.type === type) n++; return n; };
const gateOf = ctx => ctx.village.storage;
const room = inv => Math.max(0, (inv.cap ?? 8) - total(inv));
const by = (ctx, e, o, r = 2.8) => gap(ctx.w.get(e, 'Position'), ctx.w.get(o, 'Position')) <= r;

export function dwarfScores(ctx, e, S) {
  const { w, tick, village: v } = ctx; if (!isDwarf(w, e)) return;
  const b = w.get(e, 'Brain'), job = b.job?.type, stand = S.Stand ?? 0, chop = S.Chop ?? 0;
  for (const k in S) if (S[k] && !SAME.has(k) && k !== 'GazeAlien') S[k] = 0;
  if (stand > 0) { S.Stand = stand; return; }                              // se planta: de los que no se achican (ai/stand.js compara ganas y miedo)
  if (!dwarfTown(v) || w.get(e, 'Mood')?.break) return;
  const n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), kid = lifeStage(w, e) === 'young', store = storeOf(w, v), gate = w.get(v.storage, 'Structure'), food = countOf(store, 'shroom'), hungry = n.hunger < 0.35, hour = ctx.clock.hour, people = ctx.villagers ?? 2;
  const cd = b.cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0)); if (!store || !gate?.gate) return;
  const cellars = cellarsOf(w, v), forge = forgeOf(w, v), wood = countOf(store, 'wood');
  if (S.WarmUp > 0) S.WarmUp = 0;                                          // la piedra guarda el calor: se calienta durmiendo
  if (food > 0 || cellars.length) { if (S.Forage > 0) S.Forage = food < people ? (hungry && !food ? S.Forage : 0.28) : 0; if (S.PickFruit > 0 && food >= people && !w.get(e, 'Brain').pickFungi) S.PickFruit = 0; }
  if (forge != null && hour >= 19 && hour < 22 && can('Forgesong') && n.hunger > 0.15) S.Forgesong = 0.85;
  if (kid) return;
  const G = openGrudges(v).find(g => { if (!owedBy(w, e, g)) return false; const X = byKey(ctx.w, g.foe); if (!aliveX(w, X)) return false; const q = at(w, X); return (g.outs ?? 0) < 2 || Math.hypot(q.x - v.center[0], q.y - v.center[1]) < 14; });   // dos salidas sin suerte y lo dejan tallado: vuelven a salir solo si se arrima
  if (job === 'GrudgeHunt') S.GrudgeHunt = 0.95;
  else if (G && can('GrudgeHunt') && hour > 6 && hour < 19 && hp.hp > hp.max * 0.75 && n.hunger > 0.45 && n.energy > 0.35 && (mindOf(w, e).bold > 0.5 || (v.settle != null && mindOf(w, e).bold > 0.3)) && people >= 3 && doing(w, 'GrudgeHunt', e) < 4) S.GrudgeHunt = v.settle === G.foe ? 0.8 : 0.42;
  const PROPS = propsOf(v), site = workOf(w, v), st = site != null ? jobAt(w.get(site, 'Structure')) : null, stone = countOf(store, 'stone'), roofless = w.get(e, 'Home')?.hut == null;
  if (st && can('Mason') && (st.have > st.parts || stone > 0 || job === 'Mason')) S.Mason = hungry ? 0.3 : job === 'Mason' || doing(w, 'Mason', e) < (COST[st.of] >= 12 ? 2 + Math.floor(people / 3) : 2) ? (roofless ? 0.85 : 0.52 + (v.aim ? heart(w, v, e) : 0)) : 0.15;
  if (cellars.length && can('Cellar')) {
    const T = cellars.map(c => w.get(c, 'Structure')), ripe = T.some(c => ripeCaps(c) > 0), dry = T.some(c => c.logs < 2) && wood > 0;
    if (job === 'Cellar') S.Cellar = 0.75; else if (doing(w, 'Cellar', e) < cellars.length && (ripe || dry)) S.Cellar = ripe && food < people * 2 ? 0.8 : dry ? 0.65 : food < people * 12 ? 0.5 : 0.15;
  }
  const needWood = wood < 6 + cellars.length * 3 || (leftIn(gate) < 8 && wood < PROPS + 4);   // para las setas, los puntales y los mangos
  if (needWood && can('Chop')) S.Chop = Math.max(chop, job === 'Chop' || doing(w, 'Chop', e) < 1 + Math.floor(people / 5) ? (wood < 3 ? 0.62 : 0.45) : 0.12);
  if (forge != null && can('Smith') && (job === 'Smith' || (!doing(w, 'Smith', e) && nextSmith(w, v, folkOf(w, v))))) S.Smith = job === 'Smith' ? 0.6 : 0.36 + 0.03 * Math.min(4, b.works ?? 0);   // el que más obras lleva, más ganas
  const s = steleOf(w, v); if (s != null && can('Carve') && (job === 'Carve' || (!doing(w, 'Carve', e) && (w.get(s, 'Structure').cut ?? 0) < (v.grudges?.length ?? 0) + (v.fallen?.length ?? 0) || uncarved(v).some(k => b.lore?.[k])))) S.Carve = 0.4;
  if (can('Delve') && (leftIn(gate) > 0 || wood >= PROPS + 1 || job === 'Delve')) { const low = stone < (st ? 24 : 12) || countOf(store, 'iron') < 3, day = hour > 8 && hour < 18; S.Delve = job === 'Delve' ? 0.5 : stone > 80 ? 0.2 : (low ? 0.42 : 0.28) + (day ? 0.05 : 0); }   // de día, mejor abajo
  if (countOf(w.get(e, 'Inventory'), 'stone') > 0 && !st && job !== 'Mine' && job !== 'Delve') S.Haul = Math.max(S.Haul ?? 0, 0.72);     // con la piedra al hombro no se va a pasear: primero la deja
  // La piedra que está a la vista, primero: van a la sierra o a las rocas sueltas, la cortan y la traen al hombro. Abajo buscan lo que arriba no hay.
  if (job === 'Mine') S.Mine = 0.55; else if (hour > 6 && hour < 19 && room(w.get(e, 'Inventory')) >= 3 && stone < (st ? 30 : 16) && tick >= (cd.Mine ?? 0) && !noneLeft(v, 'stone', tick) && doing(w, 'Mine', e) < 1 + Math.floor(people / 4)) S.Mine = 0.46 + (e % 3) * 0.03;
  loreScores(ctx, e, S, s);
}

export const DWARF_JOBS = {
  // Entra por la boca con el pico (o a golpes de piedra), saca lo que haya en la galería y lo deja en la despensa al salir.
  Delve: {
    label: 'Yendo a la boca del túnel',
    start(ctx, e, job) { job.t = 0; job.ok = to(ctx, e, gateOf(ctx)); if (!job.ok) rest(ctx, e, 'Delve', 400); },
    step(ctx, e, job) {
      const { w, rng, tick, village: v } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), inv = w.get(e, 'Inventory'), g = gateOf(ctx); if (!job.ok || !w.has(g, 'Structure') || ++job.t > 4000) return 'FAIL';
      const st = w.get(g, 'Structure'), q = w.get(g, 'Position'), store = w.get(g, 'Inventory');
      if (!arrived(ctx, e)) return 'RUNNING';
      if (!job.phase) {
        if (!by(ctx, e, g)) return 'FAIL'; takeTool(w, e, store, 'pick', v);
        if (leftIn(st) <= 0) { if (countOf(store, 'wood') < propsOf(v)) return 'FAIL'; job.phase = 'prop'; job.left = 160; job.label = 'Poniendo puntales para una galería más honda'; } else job.phase = 'in';
        w.get(e, 'Mover').path.length = 0; job.k = 0;
      }
      if (job.phase === 'in') {                                             // los pasos hasta que se lo traga la oscuridad
        job.label = 'Bajando al túnel'; p.dir = 'up'; p.x += Math.max(-0.06, Math.min(0.06, q.x - p.x)); p.y += Math.max(-0.06, Math.min(0.06, q.y + 0.5 - p.y));
        if (++job.k < 22 && gap(p, { x: q.x, y: q.y + 0.5 }) > 0.1) return 'RUNNING';
        b.inside = true; job.phase = 'work'; job.loads = 0; job.left = Math.round(hewTime(st, hard(w, e, v)) * pace(w, e, 'mine') * toolSpeed(w, e, 'pick'));
      }
      if (job.phase === 'dump') {                                           // lo saca a la vista y lo amontona al lado de la boca, de donde lo agarran los que levantan
        facing(p, q.x + 0.8); job.act = 'pat'; job.label = 'Amontonando lo que sacó de abajo'; if ((job.put = (job.put ?? 45) - 1) > 0) return 'RUNNING'; unload(w, e, store); burst(q.x + 0.8, q.y + 0.7, 'stone', rng); return 'DONE';
      }
      if (job.phase === 'prop') {
        p.dir = 'up'; b.inside = true; if (--job.left > 0) return 'RUNNING'; if (!deepen(w, v, e, tick)) { out(ctx, e, q); return 'FAIL'; }
        job.phase = 'work'; job.loads = 0; job.left = hewTime(st, hard(w, e, v));
      }
      job.label = 'Picando la roca allá abajo'; if (--job.left > 0) return 'RUNNING';
      const k = room(inv) > 0 ? hew(st, rng) : null; if (k) { put(inv, k, 1); job.loads++; tryLore(ctx, e, 'Delve'); practice(ctx, e, 'mine', 0.012); wearTool(w, e, 'pick'); }
      const n = w.get(e, 'Needs'); if (k && job.loads < 7 && room(inv) > 0 && n.hunger > 0.2 && (n.thirst ?? 1) > 0.15) { job.left = Math.round(hewTime(st, hard(w, e, v)) * pace(w, e, 'mine') * toolSpeed(w, e, 'pick')); return 'RUNNING'; }
      out(ctx, e, q); burst(q.x, q.y + 0.6, 'dust', rng); rest(ctx, e, 'Delve', 60 + Math.floor(rng() * 200)); if (!job.loads) return 'FAIL';
      job.phase = 'dump'; job.label = 'Saliendo del túnel con la carga'; job.slab = true; if (!goTo(ctx, e, Math.floor(q.x) + 2, Math.floor(q.y) + 2, { maxNodes: 300 })) unload(w, e, store); return 'RUNNING';
    },
    end(ctx, e, job) { job.slab = false; job.act = null; const b = ctx.w.get(e, 'Brain'); if (b.inside && ctx.village && ctx.w.has(ctx.village.storage, 'Position')) out(ctx, e, ctx.w.get(ctx.village.storage, 'Position')); },
  },

  Mason: {
    label: 'Yendo a buscar piedras',
    start(ctx, e, job) {
      const { w } = ctx; job.on = workOf(w, ctx.village); job.t = 0; job.ok = false; if (job.on == null) return; const U = jobAt(w.get(job.on, 'Structure')), inv = w.get(e, 'Inventory');
      if (U.have > U.parts || countOf(inv, 'stone')) { job.phase = 'lay'; job.ok = to(ctx, e, job.on); } else if (countOf(storeOf(w, ctx.village), 'stone') > 0) { job.phase = 'fetch'; job.ok = to(ctx, e, gateOf(ctx)); }
      if (!job.ok) rest(ctx, e, 'Mason', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL';
      const st = jobAt(w.get(job.on, 'Structure')), inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'); if (!st) return 'DONE';
      job.slab = countOf(inv, 'stone') > 0 && job.phase === 'lay' && !arrived(ctx, e); if (!arrived(ctx, e)) return 'RUNNING';
      if (job.phase === 'fetch') {
        if (!by(ctx, e, gateOf(ctx))) return 'FAIL'; facing(p, w.get(gateOf(ctx), 'Position').x + 0.8); job.act = 'pat'; job.label = 'Eligiendo piedras del montón'; if ((job.pick = (job.pick ?? 35) - 1) > 0) return 'RUNNING'; job.act = null; const got = take(storeOf(w, v), 'stone', Math.min(room(inv), Math.max(1, COST[st.of] - st.have), 5)); if (!got) return 'FAIL';
        put(inv, 'stone', got); job.phase = 'lay'; job.label = 'Llevando piedra a la obra'; job.slab = true; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL';
      }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x);
      const has = countOf(inv, 'stone'); if (has) st.have += take(inv, 'stone', Math.min(has, COST[st.of] - st.have)) || 0;
      if (st.have <= st.parts) return 'DONE';                              // hay que traer más
      job.act = 'hammer'; job.label = { home: 'Levantando una casa de piedra', cellar: 'Cavando el sótano de las setas', forge: 'Levantando la fragua', stele: 'Tallando la piedra de los agravios', deep1: 'Cavando el patio hondo', ...TOWN_LABEL.dwarf }[st.of] ?? GROW[st.of].label;
      job.left ??= Math.round(130 * pace(w, e, 'build')); if (job.left % 26 === 0) burst(q.x + (rng() - 0.5), q.y + 0.2, 'stone', rng); if (--job.left > 0) return 'RUNNING';
      job.left = null; practice(ctx, e, 'build', 0.02); tryLore(ctx, e, 'Mason'); if (layStone(w, grid, v, job.on, e, tick)) { feel(w, e, 'orgullo', 'terminó algo con sus manos', tick, 300); return 'DONE'; }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.slab = false; },
  },

  // Baja al sótano: corta las setas que están, o les lleva troncos.
  Cellar: {
    label: 'Yendo al sótano de las setas',
    start(ctx, e, job) {
      const { w } = ctx, L = cellarsOf(w, ctx.village), S = c => w.get(c, 'Structure'); job.t = 0;
      const ripe = L.filter(c => ripeCaps(S(c)) > 0).sort((a, b) => ripeCaps(S(b)) - ripeCaps(S(a)))[0], dry = L.filter(c => S(c).logs < 2)[0];
      if (ripe != null) { job.on = ripe; job.phase = 'pick'; job.ok = to(ctx, e, ripe); } else if (dry != null && countOf(storeOf(w, ctx.village), 'wood')) { job.on = dry; job.phase = 'fetch'; job.label = 'Yendo a buscar troncos para las setas'; job.ok = to(ctx, e, gateOf(ctx)); }
      if (!job.ok) rest(ctx, e, 'Cellar', 300);
    },
    step(ctx, e, job) {
      const { w, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL'; job.slab = false; if (!arrived(ctx, e)) return 'RUNNING';
      const st = w.get(job.on, 'Structure'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), inv = w.get(e, 'Inventory');
      if (job.phase === 'fetch') { if (!by(ctx, e, gateOf(ctx))) return 'FAIL'; const n = take(storeOf(w, v), 'wood', Math.min(room(inv), Math.ceil(LOG_MAX - st.logs))); if (!n) return 'FAIL'; put(inv, 'wood', n); job.phase = 'feed'; job.label = 'Llevando troncos al sótano'; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL'; }
      if (job.phase === 'store') { if (!by(ctx, e, gateOf(ctx))) return 'FAIL'; put(storeOf(w, v), 'shroom', take(inv, 'shroom', countOf(inv, 'shroom'))); return 'DONE'; }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x); job.act = 'pat'; job.label = job.phase === 'feed' ? 'Acomodando troncos en el sótano' : 'Cortando setas'; job.left ??= job.phase === 'feed' ? 50 : 26; if (--job.left > 0) return 'RUNNING'; job.left = null;
      if (job.phase === 'feed') { st.logs = Math.min(LOG_MAX, st.logs + take(inv, 'wood', countOf(inv, 'wood'))); return 'DONE'; }
      const i = st.caps.findIndex(g => g >= 1); if (i >= 0 && room(inv) >= CROP) { put(inv, 'shroom', CROP); st.caps[i] = 0.02; tryLore(ctx, e, 'Cellar'); if (ripeCaps(st) > 0 && room(inv) >= CROP) return 'RUNNING'; }   // queda el blanco adentro del tronco, y vuelve a dar
      job.act = null; if (!countOf(inv, 'shroom')) return 'FAIL'; job.phase = 'store'; job.label = 'Llevando setas a la despensa'; return to(ctx, e, gateOf(ctx)) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { job.act = null; },
  },

  Smith: {
    label: 'Yendo a buscar hierro',
    start(ctx, e, job) { job.t = 0; job.phase = 'fetch'; job.ok = forgeOf(ctx.w, ctx.village) != null && to(ctx, e, gateOf(ctx)); if (!job.ok) rest(ctx, e, 'Smith', 400); },
    step(ctx, e, job) {
      const { w, rng, tick, village: v } = ctx, on = forgeOf(w, v); if (!job.ok || on == null || ++job.t > 4000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const store = storeOf(w, v), p = w.get(e, 'Position'), q = w.get(on, 'Position'), st = w.get(on, 'Structure');
      if (job.phase === 'fetch') {
        if (!by(ctx, e, gateOf(ctx))) return 'FAIL'; const m = nextSmith(w, v, folkOf(w, v)); if (!m) return 'FAIL';
        take(store, m.fuel, 1); take(store, 'iron', m.iron); if (m.wood) take(store, 'wood', m.wood); if (m.gold) take(store, 'gold', m.gold);
        job.what = m; job.phase = 'forge'; job.label = 'Llevando hierro a la fragua'; job.left = m.make === 'piece' ? 420 : 240; return to(ctx, e, on) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'store') { if (!by(ctx, e, gateOf(ctx))) return 'FAIL'; put(store, job.what.make, 1); job.what = null; return 'DONE'; }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x); job.act = 'hammer'; st.hot = 1; job.label = job.what.make === 'pick' ? 'Forjando un pico' : job.what.make === 'axe' ? 'Forjando un hacha' : 'Forjando una obra con nombre propio';
      if (job.left % 17 === 0) burst(q.x + (p.face ?? 1) * -0.4, q.y + 0.1, 'spark', rng); if (--job.left > 0) return 'RUNNING';
      job.act = null; practice(ctx, e, 'build', 0.03); tryLore(ctx, e, 'Smith'); if (job.what.make === 'piece') { pieceDone(w, v, e, job.what.gold, rng, tick); job.what = null; rest(ctx, e, 'Smith', Math.round(TPD * 0.3)); return 'DONE'; }
      job.phase = 'store'; job.label = 'Guardando lo que forjó'; return to(ctx, e, gateOf(ctx)) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { job.act = null; const m = job.what, s = storeOf(ctx.w, ctx.village); if (!m || !s) return; if (job.phase === 'store') put(s, m.make, 1); else { put(s, 'iron', m.iron); put(s, m.fuel, 1); if (m.wood) put(s, 'wood', m.wood); if (m.gold) put(s, 'gold', m.gold); } job.what = null; },   // lo dejó por la mitad: el hierro vuelve
  },

  // De noche, en ronda alrededor de la fragua. Canta uno por vez, y los demás lo siguen; cuando es un agravio, levantan el puño.
  Forgesong: {
    label: 'Yendo a la fragua a cantar',
    start(ctx, e, job) {
      const { w, grid } = ctx, a = forgeOf(w, ctx.village); job.on = a; job.t = 0; job.ok = false; if (a == null) return;
      const q = w.get(a, 'Position'), taken = new Set(); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'Forgesong' && j.seat != null) taken.add(j.seat); }
      for (let k = 0; k < 16; k++) { const s = (k * 5 + e) % 16, x = Math.floor(q.x + Math.cos(s / 16 * 2 * Math.PI) * 3), y = Math.floor(q.y + 0.6 + Math.sin(s / 16 * 2 * Math.PI) * 2.4), id = y * grid.w + x; if (taken.has(id) || !grid.passable(x, y) || !goTo(ctx, e, x, y, { maxNodes: 4000 })) continue; job.seat = id; job.ok = true; break; }
      if (!job.ok) rest(ctx, e, 'Forgesong', 400);
    },
    step(ctx, e, job) {
      const { w, tick, clock, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure')) return 'FAIL'; if (!arrived(ctx, e)) return ++job.t > 2500 ? 'FAIL' : 'RUNNING'; if (clock.hour >= 22 || clock.hour < 18.5) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), n = w.get(e, 'Needs'), st = w.get(job.on, 'Structure'), on = tick < st.until && tick >= st.until - 220; facing(p, q.x); n.fun = Math.min(1, (n.fun ?? 1) + 0.0012); st.hot = Math.max(st.hot ?? 0, 0.6);
      if (st.by === e && on) { job.lead = true; job.act = 'speak'; job.label = `Cantando: ${st.song.text}`; return 'RUNNING'; }
      job.lead = false; job.act = on && st.song?.k === 'g' && (tick + e * 13) % 90 < 40 ? 'shake' : on && (tick + e * 13) % 120 < 60 ? 'speak' : null; job.label = on ? 'Cantando con los suyos alrededor de la fragua' : 'Junto al fuego de la fragua';
      if (!on && lifeStage(w, e) !== 'young' && tick - (w.get(e, 'Brain').sungAt ?? -1e9) > 500) { const s = songOf(w, v, e, singers(w, job.on, e), tick); st.by = e; st.until = tick + 220; st.song = s; w.get(e, 'Brain').lastSong = s.k; w.get(e, 'Brain').sungAt = tick; const d = Math.floor(tick / TPD); if (v.sungDay !== d) { v.sungDay = d; (v.log ??= []).push({ day: d + 1, text: `De noche, alrededor de la fragua, cantaron: ${s.text}` }); } }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.lead = false; },
  },

  Carve: {
    label: 'Yendo a la piedra de los agravios',
    start(ctx, e, job) { const s = steleOf(ctx.w, ctx.village); job.on = s; job.t = 0; job.ok = s != null && to(ctx, e, s); if (!job.ok) rest(ctx, e, 'Carve', 400); },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), st = w.get(job.on, 'Structure'); if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x); job.act = 'hammer'; job.label = (st.cut ?? 0) < (v.grudges?.length ?? 0) + (v.fallen?.length ?? 0) ? 'Tallando un nombre en la piedra' : 'Tallando lo que saben, para que no se pierda'; job.left ??= 200;
      if (job.left % 30 === 0) burst(q.x, q.y - 0.3, 'stone', rng); if (--job.left > 0) return 'RUNNING'; tryLore(ctx, e, 'Carve'); const names = (v.grudges?.length ?? 0) + (v.fallen?.length ?? 0);
      if ((st.cut ?? 0) < names) st.cut = (st.cut ?? 0) + 1; else { const k = uncarved(v).find(k => w.get(e, 'Brain').lore?.[k]); if (k) { v.lore[k].carved = Math.floor(ctx.tick / TPD) + 1; st.wise = (st.wise ?? 0) + 1; } } return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // Salen a buscar al animal que los atacó. El primero que se decide arrastra a los que se animan.
  GrudgeHunt: {
    label: 'Saliendo a saldar un agravio',
    start(ctx, e, job) {
      const { w, village: v } = ctx, L = openGrudges(v).filter(q => owedBy(w, e, q) && aliveX(w, byKey(w, q.foe))), g = L.find(q => q.foe === v.settle) ?? L.sort((a, b) => (a.outs ?? 0) - (b.outs ?? 0))[0], c = v.center, q = g ? at(w, byKey(w, g.foe)) : null; job.t = 0; job.next = 0; job.a = armedOf(w, e);
      job.ok = !!q && Math.hypot(q.x - c[0], q.y - c[1]) < 40; if (!job.ok) { rest(ctx, e, 'GrudgeHunt', Math.round(TPD / 4)); return; }
      job.foe = g.foe; job.beast = g.beast; job.label = `Va a saldar un agravio: busca ${g.beast}`; v.settle = g.foe;
    },
    step(ctx, e, job) {
      const { w, tick, rng, grid, village: v } = ctx, X = job.ok ? byKey(w, job.foe) : null, hp = w.get(e, 'Health'), stop = r => { rest(ctx, e, 'GrudgeHunt', Math.round(TPD * 0.4)); return r; };
      if (!job.ok) return 'FAIL'; if (!aliveX(w, X)) return 'DONE'; if (++job.t > 2200 || hp.hp < hp.max * 0.4) return stop('DONE');
      const q = at(w, X), p = w.get(e, 'Position'), d = gap(p, q), mv = w.get(e, 'Mover'); if (Math.hypot(q.x - v.center[0], q.y - v.center[1]) > 48) return stop('DONE');
      if (d > 7) { if (!mv.path.length || tick % 80 === 0) { const [tx, ty] = [Math.floor(q.x), Math.floor(q.y)]; if (!goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 6000 })) return stop('FAIL'); } mv.run = false; return 'RUNNING'; }
      const pals = [...w.query('Person', 'Brain', 'Position')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'GrudgeHunt' && gap(p, w.get(o, 'Position')) < 7).length;
      if (!pals && job.t < 1500 && (job.wait = (job.wait ?? 0) + 1) < 500) { mv.path.length = 0; job.label = 'Espera a los suyos antes de atacar'; return 'RUNNING'; }   // solo no va
      if (!pals && job.wait >= 500 && !job.in) return stop('DONE'); job.in = 1; job.label = `Saldando un agravio con ${job.beast}`;
      const near = engage(ctx, e, X, job, { maxNodes: 900 }); if (near === 'no') return stop('FAIL'); job.act = near === 'there';
      if (blowNow(ctx, e, job, near === 'there', 24 + Math.floor(rng() * 10)) !== 'hit') return 'RUNNING'; jolt(ctx, X, e); hit(w, grid, rng, tick, e, X, job); return 'RUNNING';
    },
    end(ctx, e, job) {                                                      // una salida por día: al otro hay que volver a la piedra y a las setas
      ctx.w.get(e, 'Mover').run = false; ctx.w.get(e, 'Brain').swing = null; if (!(job.t > 150)) return; rest(ctx, e, 'GrudgeHunt', Math.round(TPD * 0.9));
      const g = openGrudges(ctx.village).find(q => q.foe === job.foe), day = Math.floor(ctx.tick / TPD); if (g && g.outDay !== day) { g.outDay = day; g.outs = (g.outs ?? 0) + 1; }
    },
  },
};
const hard = (w, e, v) => townKnows(v, 'bellows') && w.get(e, 'Tool')?.kind === 'pick';
const unload = (w, e, store) => { const inv = w.get(e, 'Inventory'); for (const it of ['stone', 'iron', 'coal', 'gold']) put(store, it, take(inv, it, countOf(inv, it))); };
const singers = (w, on, not) => [...w.query('Person', 'Brain')].filter(o => o !== not && w.get(o, 'Brain').job?.type === 'Forgesong' && w.get(o, 'Brain').job.on === on && !w.get(o, 'Mover').path.length);
function out(ctx, e, q) { const b = ctx.w.get(e, 'Brain'), p = ctx.w.get(e, 'Position'); if (!b.inside) return; b.inside = false; p.x = q.x; p.y = q.y + 1.1; p.dir = 'down'; }

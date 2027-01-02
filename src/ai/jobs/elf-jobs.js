// Lo que hacen los elfos (world/elf-folk.js): plantar y regar lo que crece, guiarle las ramas, curar al que está lastimado, hacer brotar los tocones, cuidar cada uno
// su árbol, esconderse entre las hojas y bailar de noche. Juntar juntan como la gente (Forage, PickFruit, PlantOrchard y Honey, villager-jobs.js).
import { findPath } from '../pathfinding.js';
import { tileOf, threatNear } from '../senses.js';
import { mindOf } from '../mind.js';
import { stands, unmoved } from '../own-way.js?v=916';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { phaseOf } from '../../core/calendar.js';
import { burst, floatText } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { GOOD_FOODS } from '../../data/harvest.js';
import { isElf } from '../../data/races.js?v=916';
import { nearestWater } from '../../world/lakes.js';
import { feel } from '../../world/feelings.js';
import { bond } from '../../world/social.js';
import { boaBough, strong } from '../../world/boughs.js';
import { plantSpot, plantTree } from '../../world/trees.js';
import { headOf, heart, lessonAll, loreOf, townKnows, tryLore } from '../../world/race-lore.js?v=916';
import { TOWN_LABEL, TOWN_PLANT } from '../../data/race-town.js?v=916';
import { loreScores } from './lore-jobs.js?v=916';
import { nameOf } from '../../world/family.js';
import { pace, practice } from '../../world/skills.js';
import { SAME } from './alien-jobs.js?v=916';
import { storeOf } from '../../world/alien-folk.js?v=916';
import { deed, DRINK, elfTown, FARE, feastNow, foodOf, gladeOf, healed, herbsOf, hurtOf, growAt, knot, springOf, mineOf, resprout, seedIn, SOAK, songOf, sproutOf, treeLives, wantsHands, wantsWater } from '../../world/elf-folk.js?v=916';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const to = (ctx, e, o, n = 6000) => goTo(ctx, e, ...tileOf(ctx.w.get(o, 'Position')), { adjacent: true, maxNodes: n });
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const facing = (p, x) => { p.dir = 'side'; p.face = Math.sign(x - p.x) || p.face; };
const doing = (w, type, not, on) => { let n = 0; for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== not && j?.type === type && (on == null || j.on === on)) n++; } return n; };
const by = (ctx, e, o, r = 2.8) => gap(ctx.w.get(e, 'Position'), ctx.w.get(o, 'Position')) <= r;
const mother = ctx => ctx.village.storage;
const thirsty = (w, v) => mineOf(w, v).filter(s => wantsWater(w.get(s, 'Structure')));
const mid = (grid, i) => ({ x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.5 });
const WILD = new Set(['sobek', 'aracne', 'lobizon', 'engendro', 'raigon', 'amasijo', 'encono', 'socavon', 'atomo', 'coloso', 'bigfoot', 'wolf', 'bear', 'lion', 'boar', 'gorilla', 'elephant', 'ratel']);

const STILL = new Set([...SAME, 'PlantOrchard', 'Honey']);
export function elfScores(ctx, e, S) {
  const { w, grid, tick, village: v } = ctx; if (!isElf(w, e)) return;
  const b = w.get(e, 'Brain'), job = b.job?.type, stand = S.Stand ?? 0;
  for (const k in S) if (S[k] && !STILL.has(k) && k !== 'GazeAlien') S[k] = 0;
  if (!elfTown(v) || w.get(e, 'Mood')?.break) { S.Stand = stand; return; }
  const n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), m = mindOf(w, e), kid = lifeStage(w, e) === 'young', store = storeOf(w, v), st = w.get(v.storage, 'Structure'), hour = ctx.clock.hour, people = ctx.villagers ?? 2; if (!store || !st) return;
  const cd = b.cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0)), hungry = n.hunger < 0.35, food = foodOf(store);
  // algo peligroso cerca: al árbol más próximo, y ahí se queda quieto. Si no hay árbol, se planta como cualquiera; el de carácter fuerte, o el que ve en peligro a un hijo, se planta igual (ai/own-way.js).
  const t = b.asleep || S.FleeFire > 0 ? null : job === 'TreeHide' ? 1 : (S.Flee > 0 || can('TreeHide')) && !grid.wave ? threatNear(w, e) : null;
  if (t && job !== 'TreeHide' && !(stand > 0) && hp.hp > hp.max * 0.6 && unmoved(w, e, tick)) S.Flee = 0;   // el de carácter fuerte sigue en lo suyo mientras no lo ataquen
  else if (t && !stands(w, e, stand)) { if (job === 'TreeHide') { S.TreeHide = 3.6; return; } const q = w.get(t.e ?? t, 'Position'), d = t.d ?? (q ? gap(q, w.get(e, 'Position')) : 9); if (!hunting(w, e, t.e ?? t, d)) { if (hp.hp > hp.max * 0.5) S.Flee = 0; } else if (can('TreeHide') && treeBy(ctx, e) >= 0) { S.TreeHide = 3.6; return; } }
  if (stand > 0) { S.Stand = stand; return; }
  if (food < people * 6 && !kid) for (const k of ['Forage', 'PickFruit']) if (S[k] > 0) S[k] = Math.max(S[k], food < people * 2 ? 0.6 : 0.42);
  if (food > people * 6 && !hungry) for (const k of ['Forage', 'PickFruit', 'Honey']) if (S[k] > 0 && job !== k) S[k] *= 0.55;   // con el tronco lleno no arrancan más: el resto es del monte
  if (!st.heart) return;                                                   // todavía están plantando el árbol madre (ai/jobs/start-jobs.js)
  const g = gladeOf(w, v); if (g != null && can('MoonDance') && hour >= 19 && hour < 22 && n.hunger > 0.15 && n.energy > 0.12) S.MoonDance = 0.9;
  if (can('OwnTree') && hour > 6 && hour < 19) S.OwnTree = job === 'OwnTree' ? 0.55 : b.myTree == null ? (seedIn(store) ? 0.5 : 0) : tick - (b.treeAt ?? -1e9) > TPD * 0.7 ? 0.3 + m.social * 0.05 + (w.get(e, 'Mood')?.stress ?? 0) * 0.3 : 0;
  if (kid) return;
  loreScores(ctx, e, S);
  const herbs = herbsOf(w, v), H = v.hurt;
  if (job === 'HealBeast') S.HealBeast = 0.95;
  else if (H != null && herbs != null && w.has(H, 'Health') && H !== e && can('HealBeast') && (w.get(herbs, 'Structure').n ?? 0) >= 1 && !hungry && hp.hp > hp.max * 0.6 && !doing(w, 'HealBeast', e, H) && (!WILD.has(w.get(H, 'Species').id) || m.bold > 0.45)) S.HealBeast = 0.62 + hurtOf(w, H) * 0.35;
  const site = sproutOf(w, v); if (site != null && can('GuideBranch') && (job === 'GuideBranch' || (wantsHands(w.get(site, 'Structure')) && doing(w, 'GuideBranch', e) < 2))) S.GuideBranch = hungry ? 0.3 : 0.78 + (v.aim ? heart(w, v, e) : 0);
  if (can('Nurture') && (job === 'Nurture' || thirsty(w, v).some(s => doing(w, 'Nurture', e, s) < 2))) S.Nurture = hungry ? 0.3 : 0.66;
  if (can('Resprout') && hour > 6 && hour < 19 && (job === 'Resprout' || (v.sprouting?.length && doing(w, 'Resprout', e) < Math.ceil(people / 3)))) S.Resprout = hungry ? 0.1 : 0.4;
}
// Conocen el monte: un lobo que duerme, que come o que pasa de largo no los asusta. Se suben cuando viene por alguien, cuando tiene hambre y está cerca, o si lo tienen encima.
const AFTER = new Set(['Hunt', 'Charge', 'Raid', 'Defend', 'Threaten', 'Frenzy']);
function hunting(w, e, o, d) {
  const B = o != null && w.has(o, 'Brain') ? w.get(o, 'Brain') : null; if (!B) return d < 4; const j = B.job, prey = j?.target ?? j?.prey, mine = w.get(e, 'Brain').job, busy = mine?.type === 'HealBeast'; if (B.asleep || B.owes?.includes(e) || (busy && mine.on === o)) return false;
  return (AFTER.has(j?.type) && (prey === e || (prey != null && w.has(prey, 'Person'))) && d < 9) || (!busy && (((w.get(o, 'Needs')?.hunger ?? 1) < 0.3 && d < 4) || d < 1.8));
}
function treeBy(ctx, e) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), X = Math.floor(p.x), Y = Math.floor(p.y); let best = -1, bd = 5.5;
  for (let y = Y - 5; y <= Y + 5; y++) for (let x = X - 5; x <= X + 5; x++) { if (!grid.inside(x, y) || !grid.inside(x, y + 1)) continue; const i = y * grid.w + x, d = Math.hypot(x + 0.5 - p.x, y + 1 - p.y); if (d < bd && strong(grid, i) && grid.passable(x, y + 1, false)) { bd = d; best = i; } }
  return best;
}

export const ELF_JOBS = {
  // Lleva la semilla y la planta; después, cada vez que creció hasta donde llega sola, le cruza y le ata las ramas.
  GuideBranch: {
    label: 'Yendo a guiar las ramas',
    start(ctx, e, job) {
      const { w, village: v } = ctx; job.on = sproutOf(w, v); job.t = 0; if (job.on == null) { job.ok = false; return; }
      job.phase = growAt(w.get(job.on, 'Structure')).seed ? 'tie' : 'seed'; job.ok = to(ctx, e, job.phase === 'seed' ? mother(ctx) : job.on); if (job.phase === 'seed') job.label = 'Yendo a elegir una semilla'; if (!job.ok) rest(ctx, e, 'GuideBranch', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const st = growAt(w.get(job.on, 'Structure')), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'); if (!st || !wantsHands(w.get(job.on, 'Structure'))) return 'DONE';
      if (job.phase === 'seed') { if (!by(ctx, e, mother(ctx))) return 'FAIL'; const s = storeOf(w, v), k = seedIn(s); if (!k || !take(s, k, 1)) { rest(ctx, e, 'GuideBranch', 400); return 'FAIL'; } job.seed = k; job.phase = 'plant'; job.label = 'Llevando una semilla'; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL'; }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x);
      if (job.phase === 'plant') { job.act = 'pat'; job.label = { home: 'Plantando una casa', herbs: 'Plantando el huerto de hierbas', glade: 'Plantando el claro de la danza', spring: 'Plantando el manantial', grove1: 'Plantando el árbol grande', sacred: 'Plantando el bosque', ...TOWN_PLANT }[st.of] ?? 'Plantando una casa'; job.left ??= 90; if (job.left % 30 === 0) burst(q.x, q.y + 0.2, 'soil', rng); if (--job.left > 0) return 'RUNNING'; st.seed = job.seed; job.seed = null; if (!st.by.includes(e)) st.by.push(e); st.wet = 0.02; return 'DONE'; }
      job.act = 'twine'; job.label = { home: 'Guiando las ramas de la casa', herbs: 'Acomodando las hierbas del huerto', glade: 'Guiando las raíces del claro', spring: 'Tendiendo la red del rocío', grove1: 'Guiando la escalera del árbol', grove2: 'Cruzando las raíces del puente', grove3: 'Guiando la savia que alumbra', ...TOWN_LABEL.elf }[st.of] ?? 'Guiando las ramas de la casa'; job.left ??= Math.round(150 * pace(w, e, 'build')); if (job.left % 40 === 0) burst(q.x + rng() - 0.5, q.y - 0.4, 'leaf', rng); if (--job.left > 0) return 'RUNNING';
      job.left = null; practice(ctx, e, 'build', 0.03); tryLore(ctx, e, 'GuideBranch'); if (knot(w, grid, v, job.on, e, tick)) feel(w, e, 'orgullo', 'terminó algo con sus manos', tick, 300); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.seed) { const s = storeOf(ctx.w, ctx.village); if (s) put(s, job.seed, 1); job.seed = null; } },
  },

  // Agua del lago, en una hoja grande doblada. Sin lago cerca, el rocío del árbol madre, que rinde menos.
  Nurture: {
    label: 'Yendo a buscar agua para lo que crece',
    start(ctx, e, job) {
      const { w, grid, village: v } = ctx; job.on = thirsty(w, v).find(s => doing(w, 'Nurture', e, s) < 2); job.t = 0; job.ok = false; if (job.on == null) return;
      const s = springOf(w, v); job.t = 0; if (s != null && w.get(s, 'Structure').n >= 1) { job.lot = DRINK; job.phase = 'fetch'; job.spring = s; job.label = 'Yendo al manantial'; job.ok = to(ctx, e, s); if (job.ok) return; job.spring = null; }
      const p = w.get(e, 'Position'), q = nearestWater(grid, Math.floor(p.x), Math.floor(p.y), 60); job.lot = DRINK; job.phase = 'fetch';
      job.ok = q != null && gap({ x: q[0], y: q[1] }, w.get(job.on, 'Position')) < 28 && goTo(ctx, e, q[0], q[1], { maxNodes: 9000 });
      if (!job.ok) { job.lot = DRINK / 2; job.dew = true; job.label = 'Yendo a juntar el rocío del árbol madre'; job.ok = to(ctx, e, mother(ctx)); } if (!job.ok) rest(ctx, e, 'Nurture', 300);
    },
    step(ctx, e, job) {
      const { w, rng } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 4000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING'; const st = w.get(job.on, 'Structure'), q = w.get(job.on, 'Position'), p = w.get(e, 'Position');
      if (job.phase === 'fetch') { job.act = 'pat'; job.label = job.dew ? 'Juntando el rocío del árbol madre' : 'Juntando agua en una hoja'; job.left ??= 50; if (--job.left > 0) return 'RUNNING'; if (job.spring != null) { const s = w.has(job.spring, 'Structure') ? w.get(job.spring, 'Structure') : null; if (!(s?.n >= 1)) return 'FAIL'; s.n--; } job.left = null; job.act = null; job.orb = true; job.phase = 'pour'; job.label = 'Llevando agua en una hoja'; return to(ctx, e, job.on, 9000) ? 'RUNNING' : 'FAIL'; }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x); job.orb = false; job.act = 'pat'; job.label = st.kind === 'herbs' ? 'Regando el huerto' : 'Regando lo que crece'; job.left ??= 45; if (--job.left > 0) return 'RUNNING';
      const U = growAt(st) ?? st; U.wet = Math.min(SOAK, (U.wet ?? 0) + job.lot); tryLore(ctx, e, 'Nurture'); burst(q.x, q.y + 0.2, 'splash', rng); practice(ctx, e, 'farm', 0.01); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; job.orb = false; },
  },

  // Corta una hierba del huerto y va hasta el que está mal. Se le acerca despacio y se queda hasta que se la pone.
  HealBeast: {
    label: 'Yendo a cortar una hierba',
    start(ctx, e, job) { const { w, village: v } = ctx; job.on = v.hurt; job.herbs = herbsOf(w, v); job.phase = 'cut'; job.t = 0; job.ok = job.on != null && job.herbs != null && to(ctx, e, job.herbs); if (!job.ok) rest(ctx, e, 'HealBeast', 400); },
    step(ctx, e, job) {
      const { w, tick, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Health') || w.has(job.on, 'Carcass') || ++job.t > 3500) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), B = w.get(job.on, 'Brain'), d = gap(p, q);
      if (job.phase === 'cut') { if (!arrived(ctx, e)) return 'RUNNING'; if (!w.has(job.herbs, 'Structure') || !by(ctx, e, job.herbs)) return 'FAIL'; const H = w.get(job.herbs, 'Structure'); job.act = 'pat'; job.label = 'Cortando una hierba'; job.left ??= 40; if (--job.left > 0) return 'RUNNING'; job.cost = townKnows(v, 'balm') ? 0.5 : 1; if (!(H.n >= job.cost)) return 'FAIL'; H.n -= job.cost; job.herb = true; job.left = null; job.act = null; job.phase = 'go'; job.label = 'Va a curar a alguien'; job.ok = to(ctx, e, job.on, 9000); return job.ok ? 'RUNNING' : 'FAIL'; }
      if (B.inDen || B.job?.type === 'Hunt') return 'FAIL';
      if (d > 1.7) { job.act = null; job.phase = 'go'; if (arrived(ctx, e) || tick % 40 === 0) { if (!to(ctx, e, job.on, 9000)) return 'FAIL'; } return 'RUNNING'; }
      w.get(e, 'Mover').path.length = 0; if (!w.has(job.on, 'Person') || !B.asleep) { w.get(job.on, 'Mover').path.length = 0; B.nextThink = Math.max(B.nextThink ?? 0, tick + 6); }   // le habla bajito, y el animal se deja
      job.phase = 'heal'; facing(p, q.x); job.act = 'pat'; job.label = 'Curando a alguien con hierbas'; job.left ??= 120; if (job.left % 40 === 0) burst(q.x, q.y - 0.4, 'heal', rng); if (--job.left > 0) return 'RUNNING';
      job.herb = false; healed(w, v, e, job.on, tick); v.hurt = null; tryLore(ctx, e, 'HealBeast'); practice(ctx, e, 'gather', 0.02); if (!w.has(job.on, 'Person')) floatText(q.x, q.y - 1, '♥', '#ff9ab0'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.herb && job.herbs != null && ctx.w.has(job.herbs, 'Structure')) { ctx.w.get(job.herbs, 'Structure').n += job.cost ?? 1; job.herb = false; } },
  },

  Resprout: {
    label: 'Yendo a ver un tocón',
    start(ctx, e, job) {
      const { w, grid, village: v } = ctx, p = w.get(e, 'Position'), L = (v.sprouting ?? []).filter(i => ![...w.query('Person', 'Brain')].some(o => o !== e && w.get(o, 'Brain').job?.tile === i)).sort((a, b) => gap(p, mid(grid, a)) - gap(p, mid(grid, b))); job.t = 0; job.ok = false;
      for (const i of L.slice(0, 3)) if (goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 5000 })) { job.tile = i; job.ok = true; break; } if (!job.ok) rest(ctx, e, 'Resprout', 500);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING'; const i = job.tile, q = mid(grid, i), p = w.get(e, 'Position');
      if (grid.tree[i] || !(grid.treeCutUntil[i] > tick) || grid.blocked[i] || gap(p, q) > 2.4) return 'FAIL'; facing(p, q.x); job.act = 'pat'; job.label = 'Haciendo brotar un tocón'; job.left ??= 140; if (job.left % 35 === 0) burst(q.x, q.y + 0.2, 'soil', rng); if (--job.left > 0) return 'RUNNING';
      resprout(grid, i, tick); tryLore(ctx, e, 'Resprout'); v.sprouting = (v.sprouting ?? []).filter(j => j !== i); v.sprouted = (v.sprouted ?? 0) + 1; burst(q.x, q.y, 'leaf', rng); feel(w, e, 'alegria', 'la raíz seguía viva', tick, 300);
      if (v.sprouted === 1 || v.sprouted % 10 === 0) { deed(v, tick, 'stump', nameOf(w, e)); (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: v.sprouted === 1 ? `${nameOf(w, e)} hizo brotar un tocón` : `Ya hicieron brotar ${v.sprouted} tocones` }); } return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // Plantar el suyo, y después ir a sentarse un rato al lado.
  OwnTree: {
    label: 'Yendo a su árbol',
    start(ctx, e, job) {
      const { w, grid, rng, village: v } = ctx, b = w.get(e, 'Brain'); job.t = 0; job.plant = b.myTree == null;
      if (job.plant) { job.phase = 'seed'; job.label = 'Eligiendo la semilla de su árbol'; job.ok = to(ctx, e, mother(ctx)); }
      else { job.phase = 'sit'; job.ok = goTo(ctx, e, b.myTree % grid.w, (b.myTree / grid.w) | 0, { adjacent: true, maxNodes: 7000 }); } if (!job.ok) rest(ctx, e, 'OwnTree', 600);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), n = w.get(e, 'Needs'); if (!job.ok || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      if (job.phase === 'seed') {
        if (!by(ctx, e, mother(ctx))) return 'FAIL'; const i = plantSpot(grid, { center: v.center, coreR: 4 }, rng), s = storeOf(w, v), k = seedIn(s); if (i < 0 || !k) { rest(ctx, e, 'OwnTree', 900); return 'FAIL'; } take(s, k, 1); job.seed = k; job.tile = i; job.phase = 'plant'; job.label = 'Buscando el lugar para su árbol'; return goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 7000 }) ? 'RUNNING' : 'FAIL';
      }
      const q = mid(grid, job.phase === 'plant' ? job.tile : b.myTree ?? 0); if (gap(p, q) > 2.6) return 'FAIL'; facing(p, q.x);
      if (job.phase === 'plant') {
        const i = job.tile; if (grid.tree[i] || grid.blocked[i] || grid.treeCutUntil[i]) return 'FAIL'; job.act = 'pat'; job.label = 'Plantando su árbol'; job.left ??= 120; if (job.left % 30 === 0) burst(q.x, q.y + 0.2, 'soil', rng); if (--job.left > 0) return 'RUNNING';
        plantTree(grid, i, tick, rng); b.myTree = i; b.treeDay = Math.floor(tick / TPD) + 1; b.treeAt = tick; b.lostTree = undefined; job.seed = null; feel(w, e, 'alegria', 'plantó su árbol', tick, TPD / 6); v.planted = (v.planted ?? 0) + 1; deed(v, tick, 'tree', nameOf(w, e)); if (v.planted === 1) (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${nameOf(w, e)} plantó su árbol: ese es suyo para toda la vida` }); return 'DONE';
      }
      if (b.myTree == null || !treeLives(grid, b.myTree, tick)) return 'FAIL'; job.act = 'repose'; job.label = 'Sentado al lado de su árbol'; job.sit = true; n.fun = Math.min(1, (n.fun ?? 1) + 0.0015); n.energy = Math.min(1, n.energy + 0.0002); const M = w.get(e, 'Mood'); if (M?.stress > 0) M.stress = Math.max(0, M.stress - 0.0012);
      job.left ??= 260; if (--job.left > 0) return 'RUNNING'; b.treeAt = tick; tryLore(ctx, e, 'OwnTree'); feel(w, e, 'alegria', 'estuvo un rato con su árbol', tick, 200); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; job.sit = false; if (job.seed) { const s = storeOf(ctx.w, ctx.village); if (s) put(s, job.seed, 1); job.seed = null; } },
  },

  // Al árbol más próximo, para arriba, y quieto entre las hojas hasta que el peligro se va.
  TreeHide: {
    label: 'Corre a esconderse en un árbol',
    start(ctx, e, job) { const { grid } = ctx, i = treeBy(ctx, e); job.tree = i; job.t = 0; job.up = 0; job.safe = 0; job.ok = i >= 0 && goTo(ctx, e, i % grid.w, ((i / grid.w) | 0) + 1, { maxNodes: 900 }); ctx.w.get(e, 'Mover').run = job.ok; if (!job.ok) rest(ctx, e, 'TreeHide', 120); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), i = job.tree; if (!job.ok || !strong(grid, i)) return 'FAIL'; if (!job.up && !arrived(ctx, e)) return ++job.t > 300 ? 'FAIL' : 'RUNNING';
      if (job.up < 22) { job.from ??= { x: p.x, y: p.y }; const u = ++job.up / 22, [bx, by, bz] = boaBough(grid, i); job.pz = Math.max(0.01, u * bz); p.x = job.from.x + (bx - job.from.x) * u; p.y = job.from.y + (by - job.from.y) * u; w.get(e, 'Mover').run = false; p.dir = 'up'; job.label = 'Trepando al árbol'; if (job.up === 22) burst(p.x, p.y - job.pz, 'leaf', rng); return 'RUNNING'; }
      b.inside = true; p.dir = 'down'; job.label = 'Escondido entre las hojas'; if (tick % 10 === 0) { const t = threatNear(w, e), q = t && w.get(t.e ?? t, 'Position'); job.safe = q && hunting(w, e, t.e ?? t, gap(q, p) * 0.75) ? 0 : job.safe + 10; } return job.safe > 60 || ++job.t > 500 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'); w.get(e, 'Mover').run = false; b.inside = false; if (job.pz) { const x = job.tree % grid.w, y = ((job.tree / grid.w) | 0) + 1; p.x = x + 0.5; p.y = grid.passable(x, y) ? y + 0.4 : job.from.y; job.pz = 0; } job.up = 0; rest(ctx, e, 'TreeHide', 260);
    },
  },

  // De noche, en el claro: uno canta y los demás giran por el borde del círculo.
  MoonDance: {
    label: 'Yendo al claro de la danza',
    start(ctx, e, job) {
      const { w, grid } = ctx, a = gladeOf(w, ctx.village); job.on = a; job.t = 0; job.ok = false; if (a == null) return; const q = w.get(a, 'Position'), taken = new Set(); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'MoonDance' && j.seat != null) taken.add(j.seat); }
      for (let k = 0; k < 12; k++) { const s = (k * 5 + e) % 12, [x, y] = spin(q, s, ctx.tick); if (taken.has(s) || !grid.passable(Math.floor(x), Math.floor(y)) || !goTo(ctx, e, Math.floor(x), Math.floor(y), { maxNodes: 5000 })) continue; job.seat = s; job.ok = true; break; } if (!job.ok) rest(ctx, e, 'MoonDance', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick, clock, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure')) return 'FAIL'; if (!job.in && !arrived(ctx, e)) return ++job.t > 2500 ? 'FAIL' : 'RUNNING'; if (clock.hour >= 22 || clock.hour < 18.5) return 'DONE'; job.in = true;
      const G = w.get(job.on, 'Structure'), q = w.get(job.on, 'Position'), p = w.get(e, 'Position'), n = w.get(e, 'Needs'), kid = lifeStage(w, e) === 'young'; n.fun = Math.min(1, (n.fun ?? 1) + 0.0014);
      if (feastNow(v, tick) && doing(w, 'MoonDance') >= 2 && foodOf(storeOf(w, v)) > (ctx.villagers ?? 2) * 2) { v.feast = phaseOf(tick); v.feastDay = Math.floor(tick / TPD); (v.log ??= []).push({ day: v.feastDay + 1, text: 'Empieza otra temporada: esta noche comen todos juntos en el claro', w: 1 }); }
      if (v.feastDay === Math.floor(tick / TPD) && job.ate !== v.feastDay && n.hunger < 0.95) { const s = storeOf(w, v), k = FARE.find(f => GOOD_FOODS[f] && countOf(s, f) > 2) ?? (countOf(s, 'berries') > 4 ? 'berries' : null); job.ate = v.feastDay; if (k && take(s, k, 1)) { n.hunger = Math.min(1, n.hunger + (GOOD_FOODS[k] ?? 0.12)); job.chew = 50; } }
      if (job.chew > 0) { job.chew--; job.act = null; job.label = 'Comiendo con los suyos en el claro'; facing(p, q.x); return 'RUNNING'; }
      const free = G.lead == null || w.get(G.lead, 'Brain')?.job?.type !== 'MoonDance' || tick > (G.until ?? 0);
      if (free && !kid && tick - (w.get(e, 'Brain').sungAt ?? -1e9) > 600 && (e === headOf(w, v) || tick > (G.until ?? 0) + 60)) { G.lead = e; G.until = tick + 420; const k = w.get(e, 'Brain').taught !== Math.floor(tick / TPD) ? lessonAll(w, v, e, [...w.query('Person', 'Brain')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'MoonDance'), tick) : null; if (k) w.get(e, 'Brain').taught = Math.floor(tick / TPD); G.song = k ? `cómo se hace ${loreOf(v)[k].name}` : songOf(w, v, e, rng); tryLore(ctx, e, 'MoonDance'); w.get(e, 'Brain').sungAt = tick; const d = Math.floor(tick / TPD); if (v.sungDay !== d) { v.sungDay = d; (v.log ??= []).push({ day: d + 1, text: `De noche, en el claro, ${nameOf(w, e)} cantó ${G.song}` }); } }
      job.lead = G.lead === e && tick <= G.until;
      if (job.lead) { const dx = q.x + 0.75 - p.x, dy = q.y + 0.35 - p.y, d = Math.hypot(dx, dy); if (d > 0.08) { p.x += dx / d * 0.035; p.y += dy / d * 0.035; job.act = null; return 'RUNNING'; } p.dir = 'down'; job.act = 'flute'; job.label = `Tocando y cantando ${G.song}`; if (tick % 60 === 0) floatText(p.x, p.y - 1.3, '♪', '#d8f0c0'); return 'RUNNING'; }
      const [x, y] = spin(q, job.seat, tick), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), k = Math.min(d, 0.05); if (d > 0.01) { const nx = p.x + dx / d * k, ny = p.y + dy / d * k; if (grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { p.x = nx; p.y = ny; } }
      const vx = -(p.y - q.y), side = Math.abs(p.y - q.y) > 0.35; p.dir = side ? 'side' : p.x > q.x ? 'down' : 'up'; if (side) p.face = vx >= 0 ? 1 : -1; job.pz = Math.abs(Math.sin((tick + job.seat * 7) * 0.16)) * 0.13; job.act = null; job.label = G.lead != null && tick <= G.until ? `Bailando mientras ${nameOf(w, G.lead)} canta` : 'Bailando en el claro';
      if (tick % 300 === e % 300) tryLore(ctx, e, 'MoonDance'); if (tick % 300 === e % 300) for (const o of w.query('Person', 'Brain')) if (o !== e && w.get(o, 'Brain').job?.type === 'MoonDance') { bond(w, e, o, 0.03); break; } return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.lead = false; job.pz = 0; if (job.on != null && ctx.w.has(job.on, 'Structure')) { const G = ctx.w.get(job.on, 'Structure'); if (G.lead === e) G.lead = null; } },
  },
};
// Dónde va cada lugar de la ronda en este momento: giran todos a la vez.
function spin(q, seat, tick) { const a = seat / 12 * Math.PI * 2 + tick * 0.011; return [q.x + Math.cos(a) * 1.75, q.y + 0.15 + Math.sin(a) * 1.0]; }

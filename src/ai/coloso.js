// El coloso: el gorila que mutó (world/mutagen.js). Es el mismo de antes y se acuerda de todo, así que sigue viviendo como un gorila:
// · No es malo. Anda cerca de los suyos, que lo siguen si era el que mandaba, y los defiende.
// · Con ese tamaño las ramas no le alcanzan: arranca un árbol entero, se sienta y se lo come.
// · Se golpea el pecho y se oye en toda la isla. Todos los demás le escapan.
// · Si lo lastiman, junta furia (Brain.eth.rage) y se acuerda de qué pueblo fue (eth.town). Cuando se harta va y le rompe las casas a ese pueblo, a golpes, y
//   si la muralla no lo deja pasar rompe la muralla. Después se calma solo.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { BUILD, placePlan } from '../world/build.js';
import { structures } from '../world/fire.js';
import { topple } from '../world/bombs.js?v=650';
import { stub } from '../world/ruins.js?v=650';
import { allVillages, factionOf } from '../world/kingdoms.js';
import { cutTree, treeAt } from '../world/trees.js';
import { morphTick } from '../world/mutagen.js?v=650';
import { SPECIES } from '../data/species.js';
import { memoOf, count, treeBy, leavesLeft } from './ethology.js';
import { closeIn, treeFood } from './reach.js';
import { goTo, walking } from './meerkats.js';
import { canPush } from './elephants.js';
import { bossOf } from './gorillas.js?v=650';
import { samePride } from './pride.js';
import { provoke, spook } from './temper.js';
import { scared } from '../world/critter-mind.js';
import { remember } from './mind.js';
import { tileOf } from './senses.js';

export const isColoso = (w, e) => w.get(e, 'Species')?.id === 'coloso';
const FURY = 0.34, NEAR_HOME = 13, ROAR = 24, REACH = 60;                  // con cuánta furia va a romper; a cuánto de los suyos ya vuelve; a cuánto se asusta el que lo oye; hasta dónde va a buscar al pueblo
const at = (w, e) => w.get(e, 'Position'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const memo = (w, e) => memoOf(w.get(e, 'Brain'));
const giants = w => [...w.query('Species', 'Brain', 'Health')].filter(e => isColoso(w, e) && !w.has(e, 'Carcass'));
const family = (w, e) => [...w.query('Species', 'Brain', 'Health')].filter(o => o !== e && !w.has(o, 'Carcass') && ['gorilla', 'coloso'].includes(w.get(o, 'Species').id) && samePride(w, e, o));
const thud = (grid, x, y, r) => { (grid.thuds ??= []).push({ x, y, r }); if (grid.thuds.length > 12) grid.thuds.shift(); };

// Los árboles que se lleva por delante: al crecer, los que tenía encima; al andar, alguno de los que roza. En la selva vuelven a crecer enseguida.
function flatten(grid, x, y, r, tick, rng, odds = 1) {
  let n = 0; for (let ty = Math.floor(y - r); ty <= y + r; ty++) for (let tx = Math.floor(x - r); tx <= x + r; tx++) {
    if (!grid.inside(tx, ty) || Math.hypot(tx + 0.5 - x, ty + 0.5 - y) > r) continue; const i = ty * grid.w + tx; if (!grid.tree[i] || !canPush(grid, i) || rng() > odds) continue;
    cutTree(grid, i, tick); burst(tx + 0.5, ty - 0.4, 'leaf', rng); burst(tx + 0.5, ty + 0.4, 'wood', rng); n++;
  }
  return n;
}

// ---- el pueblo que lo lastimó ----
const KEEP = new Set(['storage', 'stash', 'camp', 'ruin', 'plaza', 'dock', 'bridge']);
const WALLS = new Set([BUILD.FENCE, BUILD.WALL, BUILD.GATE, BUILD.PALISADE]);
const housesOf = (w, grid, town) => { const seen = new Set(), out = []; for (const s of structures(w, grid).values()) if (!seen.has(s.e)) { seen.add(s.e); if ((s.st.village ?? 0) === town && !s.st.hall && !KEEP.has(s.st.kind) && !s.st.totem && !s.st.capsule && !s.st.heart) out.push(s); } return out; };
function prey(ctx, e, M) {                                                // la casa que tiene más cerca
  const p = at(ctx.w, e); let best = null, bd = REACH;
  for (const s of housesOf(ctx.w, ctx.grid, M.town)) { const d = Math.hypot(s.ax + 0.5 - p.x, s.ay + 0.5 - p.y); if (d < bd) { bd = d; best = s; } }
  return best;
}
// Una pared que no lo deja llegar: la más cercana a la que sí se puede arrimar.
function wallTo(ctx, e, s) {
  const { w, grid } = ctx, p = at(w, e), list = [];
  for (let y = Math.max(0, s.ay - 24); y < Math.min(grid.h, s.ay + 24); y++) for (let x = Math.max(0, s.ax - 24); x < Math.min(grid.w, s.ax + 24); x++) if (WALLS.has(grid.built[y * grid.w + x])) list.push([Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y) + 0.6 * Math.hypot(x - s.ax, y - s.ay), x, y]);
  list.sort((a, b) => a[0] - b[0]);
  for (let k = 0; k < Math.min(6, list.length); k++) { const [, x, y] = list[k * Math.max(1, Math.floor(list.length / 40))]; if (goTo(ctx, e, x, y, { adjacent: true, maxNodes: 5000 })) return [x, y]; }
  return null;
}
function hurtNear(w, grid, x, y, r, k, tick) {                            // el que estaba pegado
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) {
    const q = at(w, o), H = w.get(o, 'Health'), b = w.get(o, 'Brain'); if (b.inside || b.inDen || w.has(o, 'Carcass') || ['gorilla', 'coloso'].includes(w.get(o, 'Species').id) || Math.hypot(q.x - x, q.y - y) > r) continue;
    H.hp -= H.max * k; H.cause = 'coloso'; b.asleep = false; b.nextThink = tick; b.reel = tick;
  }
}

export function colosoScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, fire = o.FleeFire > 0;
  if (b.morph) { for (const k in o) o[k] = 0; o.Morph = 50; return; }
  if (M.roar && !fire) { for (const k in o) o[k] = 0; o.GiantRoar = 40; return; }
  o.Flee = 0; o.Retreat = 0; b.retreat = null; if (o.Alert > 0.6) o.Alert = 0.6;   // no le escapa a nadie
  o.Mate = 0; b.heat = null; if (n.hunger > 0.25) o.Graze = 0;            // no tiene con quién criar, y con pasto no se llena
  o.Shelter = 0; if (clock.isNight && n.hunger > 0.12) o.Sleep = Math.max(o.Sleep ?? 0, 1.15); else if (n.energy > 0.3 && !b.asleep) o.Sleep = 0;   // la lluvia no le hace nada, y duerme de noche
  if (fire) return;
  if (job === 'Rampage' || (M.rage ?? 0) > FURY && M.town != null && tick >= (M.wreckAt ?? 0)) {
    const t = job === 'Rampage' ? true : prey(ctx, e, M), f = b.ire?.foe, close = typeof f === 'number' && w.has(f, 'Position') && dist(at(w, f), at(w, e)) < 3;
    if (t) { o.Rampage = close && o.Charge > 0.9 ? 1 : 6; if (o.Sleep && o.Rampage > 2) o.Sleep = 0; } else M.wreckAt = tick + 200;
  }
  if (o.Rampage > 2 || o.Charge > 0.9 || o.Protect > 0) return;
  if (n.hunger < (job === 'GiantFeed' ? 0.96 : 0.72) && (job === 'GiantFeed' || tick >= (M.feedAt ?? 0))) { if (job === 'GiantFeed' || bough(ctx, e) >= 0) o.GiantFeed = (1 - n.hunger) ** 2 * 1.8 + 0.45; else M.feedAt = tick + 120; }
  if (b.asleep || clock.isNight || n.hunger < 0.2 || (n.thirst ?? 1) < 0.2) return;
  const boss = M.pride != null ? bossOf(w, M.pride) : null, kin = family(w, e), lead = boss === e || !kin.length;
  if (!lead) { const g = boss ?? kin[0], d = dist(at(w, g), at(w, e)); if (d > (job === 'GiantFollow' ? 5 : NEAR_HOME)) o.GiantFollow = 0.6; }
  if (job === 'GiantRoar' || tick >= (M.beatAt ??= tick + Math.round(0.4 * TPD))) o.GiantRoar = job === 'GiantRoar' ? 2 : 0.55;
  if (clock.hour >= 10.5 && clock.hour < 14.5 && (job === 'GiantRest' || tick >= (M.restAt ?? 0)) && n.hunger > 0.4) o.GiantRest = 0.5;
}
// Un árbol entero para él. Los pegados a una casa los deja, y los baobabs y las ceibas no los puede arrancar.
function bough({ w, grid, tick }, e) {
  const [x, y] = tileOf(at(w, e)), no = memo(w, e).noTree;
  return treeBy(grid, x, y, 16, i => i !== no && canPush(grid, i) && treeAt(grid, i)?.[0] !== 'cactus' && leavesLeft(grid, i, tick) > 0.3);
}
const face = (w, e, x) => { const p = at(w, e); if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };

export const COLOSO_JOBS = {
  // Se retuerce, se agarra la cabeza y va creciendo a tirones. Para volver es lo mismo, encogiéndose.
  Morph: {
    label: 'Algo le pasa en el cuerpo',
    start(ctx, e, job) { job.t = 0; ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), S = b.morph, p = at(w, e); if (!S) return 'DONE'; w.get(e, 'Mover').path = [];
      const t = tick - S.at; job.t++; job.label = S.dir > 0 ? 'Se retuerce: el cuerpo le crece' : 'Se encoge: está volviendo a ser el de antes';
      job.act = S.dir < 0 ? (t % 50 < 34 ? 'cower' : 'hoot') : t < 40 ? 'cower' : t < 78 ? 'hoot' : t < 104 ? 'cower' : t < 146 ? 'pound' : 'hoot';
      if (S.dir > 0 && (t === 42 || t === 85 || t === 128)) { floatText(p.x, p.y - 1.2 - t / 45, t < 50 ? '¡Uogh!' : '¡GRUOOOGH!', '#f0b0dc'); burst(p.x, p.y, 'dust'); thud(ctx.grid, p.x, p.y, t / 45); flatten(ctx.grid, p.x, p.y + 0.4, 0.9 + t / 60, tick, ctx.rng); }
      return 'RUNNING';
    },
  },
  GiantRoar: {
    label: 'Se levanta en dos patas',
    start(ctx, e, job) { job.t = 0; job.first = !!memo(ctx.w, e).roar; ctx.w.get(e, 'Mover').path = []; job.act = 'hoot'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e); job.t++; job.act = job.t < 26 ? 'hoot' : job.t < 90 ? 'beat' : 'hoot';
      if (job.t === 26) {
        job.label = job.first ? 'Se mira las manos, ruge y se golpea el pecho' : 'Se golpea el pecho: lo oye toda la isla'; floatText(p.x, p.y - 5.4, '¡GRUOOOGH!', '#ffd98a');
        scare(w, grid, e, tick, ROAR); memo(w, e).roar = false; count(grid, 'colosoPecho');
      }
      if (job.t > 26 && job.t < 90 && job.t % 12 === 0) thud(grid, p.x, p.y, 1.6);
      return job.t < 110 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { const M = memo(ctx.w, e); M.roar = false; M.beatAt = ctx.tick + Math.round((0.35 + ctx.rng() * 0.5) * TPD); },
  },
  GiantFeed: {
    label: 'Va a buscar un árbol para comer',
    start(ctx, e, job) { const i = bough(ctx, e), W = ctx.grid.w; job.tree = i; job.t = 0; job.ok = i >= 0 && goTo(ctx, e, i % W, (i / W) | 0, { adjacent: true, maxNodes: 2500 }); if (!job.ok) { const M = memo(ctx.w, e); M.noTree = i; M.feedAt = ctx.tick + 60; } },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'); if (!job.ok) return 'FAIL';
      if (!job.sat) {
        if (!grid.tree[job.tree]) return 'DONE';
        if (walking(ctx, e) && !job.near) return 'RUNNING';
        const f = treeFood(grid, job.tree), c = job.pull ? 'there' : closeIn(ctx, e, f, job); if (c !== 'there') { if (c === 'no') memo(w, e).noTree = job.tree; return c === 'no' ? 'FAIL' : 'RUNNING'; }
        face(w, e, f.x);
        if (!job.pull) { job.pull = true; job.smash = true; job.next = tick + 14; job.label = 'Arranca un árbol de un manotazo'; }
        if (tick < job.next) return 'RUNNING';
        job.hitAt = tick; job.pulls = (job.pulls ?? 0) + 1; job.next = tick + 26; thud(grid, f.x, f.y, 2); burst(f.x, f.y - 1.2, 'leaf', rng); burst(f.x, f.y, 'dust', rng);
        if (job.pulls < 2) return 'RUNNING';
        cutTree(grid, job.tree, tick, 9);
        floatText(f.x, f.y - 1.6, '¡Crac!', '#f0d8a0'); burst(f.x, f.y - 0.6, 'wood', rng); job.sat = job.seat = true; job.t = 0; job.label = 'Sentado, se come el árbol que arrancó'; count(grid, 'colosoArbol'); return 'RUNNING';
      }
      if (++job.t % 10 === 0) { n.hunger = Math.min(1, n.hunger + 0.025); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.006); }
      if (job.t % 45 === 12) { const p = at(w, e); burst(p.x + (p.face ?? 1) * 1.6, p.y - 2.4, 'leaf', rng); }
      return job.t < 220 && n.hunger < 0.99 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).feedAt = ctx.tick + 20; },
  },
  GiantRest: {
    label: 'Se sienta a descansar',
    start(ctx, e, job) { job.t = 0; job.seat = true; ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) { const n = ctx.w.get(e, 'Needs'); ctx.w.get(e, 'Brain').resting = true; n.energy = Math.min(1, n.energy + 0.0003); job.label = 'Sentado, mira la isla desde arriba'; return ++job.t < 320 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; memo(ctx.w, e).restAt = ctx.tick + 500; },
  },
  GiantFollow: {
    label: 'Vuelve con los suyos',
    start(ctx, e, job) { job.t = 0; job.at = 0; },
    step(ctx, e, job) {
      const { w, tick } = ctx, M = memo(w, e), boss = M.pride != null ? bossOf(w, M.pride) : null, g = boss != null && boss !== e ? boss : family(w, e)[0]; if (g == null || ++job.t > 1500) return 'FAIL';
      if (dist(at(w, g), at(w, e)) < 4.5) return 'DONE';
      if (tick < job.at && walking(ctx, e)) return 'RUNNING';
      job.at = tick + 50; const [x, y] = tileOf(at(w, g)); return goTo(ctx, e, x, y, { adjacent: true, maxNodes: 5000 }) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { if (job.t < 3) (ctx.w.get(e, 'Brain').cooldown ??= {}).GiantFollow = ctx.tick + 300; },
  },
  // Va a la casa más cercana del pueblo que lo lastimó y la rompe a golpes.
  Rampage: {
    label: '¡Está furioso!',
    start(ctx, e, job) {
      const { w } = ctx, M = memo(w, e), s = prey(ctx, e, M); job.t = 0; job.hits = 0; job.smash = true; job.ok = false; if (!s) return;
      job.house = s.e; job.x = s.ax + 0.5; job.y = s.ay + 0.4; job.need = s.stone ? 4 : 2; job.ok = true;
      if (Math.abs(at(w, e).x - job.x) < 3.2 && Math.abs(at(w, e).y - job.y) < 1.8) { w.get(e, 'Mover').path = []; return; }
      if (goTo(ctx, e, s.ax, s.ay, { adjacent: true, maxNodes: 6000 })) return;
      const q = wallTo(ctx, e, s); if (!q) { job.ok = false; return; }
      job.house = null; job.wall = q[1] * ctx.grid.w + q[0]; job.x = q[0] + 0.5; job.y = q[1] + 0.4; job.need = 1;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), m = w.get(e, 'Mover'), p = at(w, e); if (!job.ok) return 'FAIL';
      if (job.house != null ? !w.has(job.house, 'Structure') || w.get(job.house, 'Structure').kind === 'ruin' : !WALLS.has(grid.built[job.wall])) return 'DONE';
      job.label = job.house != null ? '¡Furioso, va a romper una casa del pueblo que lo lastimó!' : '¡Furioso, va a tirar la muralla abajo!'; if (++job.t > 900) return 'FAIL';
      const close = Math.abs(p.x - job.x) < 3 && Math.abs(p.y - job.y) < 1.6;
      if (!close && walking(ctx, e)) { m.run = true; return 'RUNNING'; }
      if (!close && Math.hypot(p.x - job.x, p.y - job.y) > 4) return 'FAIL';
      m.path = []; m.run = false; face(w, e, job.x); job.label = job.house != null ? 'Rompe una casa a golpes' : 'Tira la muralla abajo';
      job.next ??= tick + 12; if (tick < job.next) return 'RUNNING';
      job.hitAt = tick; job.next = tick + 26; job.hits++; M.rage = Math.max(0, M.rage - 0.01);
      thud(grid, job.x, job.y, 3.4); floatText(job.x, job.y - 2, '¡BUM!', '#ffd98a'); for (let k = 0; k < 3; k++) { burst(job.x - 0.8 + rng() * 1.6, job.y - rng() * 1.6, 'wood', rng); burst(job.x - 0.8 + rng() * 1.6, job.y, 'dust', rng); }
      hurtNear(w, grid, job.x, job.y, 1.5, 0.22 + rng() * 0.15, tick); scare(w, grid, e, tick, 12);
      const R = grid.colosoNews ??= { news: [], destroyed: false }; if (!(tick < (M.toldAt ?? 0))) { R.news.push([M.town]); M.toldAt = tick + TPD; }
      if (job.hits < job.need) return 'RUNNING';
      if (job.house == null) {
        const i = job.wall, b = grid.built[i]; grid.built[i] = BUILD.NONE; grid.buildVersion++; stub(grid, i, b, 'blast', tick); if (!(grid.terr?.[i] < 0)) placePlan(grid, i % grid.w, (i / grid.w) | 0, b, Math.max(0, grid.terr?.[i] ?? 0));
        count(grid, 'colosoMuralla'); return 'DONE';
      }
      const s = [...structures(w, grid).values()].find(q => q.e === job.house); if (!s) return 'DONE';
      const inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (s.st.owners?.includes(o) || b.job?.tav === s.e); });
      topple(w, grid, s, { wreck: false }, false, R, 'beast');
      for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.2 + rng() * 0.35); H.cause = 'coloso'; b.asleep = false; b.nextThink = tick; }
      M.rage = Math.max(0, M.rage - 0.06); count(grid, 'colosoRompeCasa'); return 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); ctx.w.get(e, 'Mover').run = false; M.wreckAt = ctx.tick + (job.ok ? 14 : 200); if (!job.ok) M.rage *= 0.7; if ((M.rage ?? 0) <= FURY && job.hits) { M.roar = true; M.town = null; } },   // se descargó: un rugido y se va
  },
};

// Lo oyen o lo ven furioso: la gente grita y corre, los animales se van.
function scare(w, grid, e, tick, r) {
  const p = at(w, e);
  for (const o of w.query('Species', 'Position', 'Brain', 'Health')) {
    const q = at(w, o), id = w.get(o, 'Species').id; if (o === e || w.has(o, 'Carcass') || dist(p, q) > r || ['gorilla', 'coloso', 'elephant'].includes(id)) continue;
    const b = w.get(o, 'Brain'); if (b.inside || b.inDen || w.get(o, 'Mover')?.aloft) continue;
    remember(b, 'danger', p.x, p.y, tick, 0.6, 'coloso'); b.asleep = false;
    if (w.has(o, 'Person')) { if (dist(p, q) < 14 && !w.has(o, 'Soldier') && !w.has(o, 'Bow') && b.job?.type !== 'Stand') spook(w, grid, o, e, tick, false); }
    else if (!w.get(o, 'Livestock')?.penned) { b.retreat = { x: p.x, y: p.y, until: tick + 120 }; b.nextThink = tick; }
  }
  for (const c of grid.critters ?? []) if (!c.gone && c.mi && (c.z ?? 0) < 2 && dist(c, p) < r * 0.6) scared(c, p.x, p.y, tick, 'coloso', 0.5);
}

// Cada tick (main.js). Devuelve { news, destroyed } o null.
export function colosoSystem(w, grid, tick, rng, root) {
  let out = null; const say = t => (out ??= { news: [], destroyed: false }).news.push(t);
  for (const e of giants(w)) {
    const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health'), p = at(w, e), m = w.get(e, 'Mover');
    if (b.morph) { const r = morphTick(w, e, tick, rng); if (r?.grown) M.roar = true; M.hp = H.hp; continue; }
    // Lo lastimaron: junta furia, y se acuerda de dónde es el que fue.
    if (M.hp != null && H.hp < M.hp - 0.5 && !w.has(e, 'OnFire')) {
      const f = b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 4);
      const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v;
      if (M.rage > FURY && M.town != null && b.job?.type !== 'Rampage') b.nextThink = tick;
    }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    // Las pisadas.
    if (m.path.length && !m.swim && !m.aloft && tick % (m.run ? 7 : 13) === 0) { burst(p.x, p.y + 0.3, 'dust', rng); thud(grid, p.x, p.y, m.run ? 1.3 : 0.7); if (flatten(grid, p.x, p.y + 0.4, 1.5, tick, rng, m.run ? 0.8 : 0.25)) count(grid, 'colosoPisa'); }
    // Alguien le pega a uno de los suyos.
    if (tick % 10 === e % 10 && !b.asleep) for (const o of family(w, e)) { const I = w.get(o, 'Brain').ire; if (I?.why === 'dolor' && I.foe != null && tick - I.at < 60 && dist(at(w, o), p) < 16 && I.foe !== e) provoke(w, e, I.foe, 0.9, tick, 'suyos'); }
  }
  const R = grid.colosoNews; if (R) {
    grid.colosoNews = null; for (const n of R.news) { if (typeof n === 'string') say(n); else { const v = allVillages(root).find(q => (q.id ?? 0) === n[0]); say(`Un coloso furioso rompe las casas de ${v ? factionOf(v).name : 'un pueblo'}`); } }
    if (R.destroyed) { out ??= { news: [], destroyed: false }; out.destroyed = true; }
  }
  return out;
}

export function colosoThought(w, e) {
  if (!isColoso(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b);
  if (b.morph) return b.morph.dir > 0 ? 'Me duele todo. ¿Qué me está pasando?' : 'El cuerpo me está soltando...';
  if ((M.rage ?? 0) > FURY && M.town != null) return 'Me lastimaron. Los que viven ahí me lo van a pagar.';
  if (M.rage > 0.15) return 'Que no me lastimen más, porque no respondo.';
  if (b.mutant && w.get(e, 'Age') && M.hp != null && b.job?.type === 'GiantRest') return 'Desde acá arriba todo se ve chiquito.';
  return b.job?.type === 'GiantFollow' ? 'No quiero perder de vista a los míos.' : null;
}
export function colosoText(w, e) {
  if (!isColoso(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), F = w.get(e, 'Sex')?.sex === 'F';
  const was = SPECIES[b.mutant?.from]?.name?.toLowerCase() ?? 'gorila';
  return `Era ${F ? 'una' : 'un'} ${was}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'creció por el Mutágeno, y sigue siendo el mismo por dentro.'}${(M.rage ?? 0) > FURY ? ' Está furioso.' : M.rage > 0.15 ? ' Está de mal humor: lo lastimaron.' : ''}`;
}

// El gorila, como vive de verdad (San Diego Zoo Wildlife Alliance; Animal Diversity Web; Berggorilla & Regenwald Direkthilfe):
// · En familia: un macho de lomo plateado, tres o cuatro hembras y sus crías. Él decide cuándo se come, se descansa y se duerme, y todos lo siguen.
// · Come sentado tallos, hojas, brotes y fruta, y de paso hormigas y termitas. A la mañana y a la tarde; al mediodía descansan todos juntos, se
//   revisan el pelo y los chicos juegan.
// · Antes de que oscurezca cada uno dobla ramas y se arma un nido. Lo usa una noche sola. La cría duerme en el de su madre.
// · La cría viaja montada en el lomo de la madre.
// · El macho se para y se golpea el pecho con las palmas: se oye de lejos. Los otros machos contestan o se van. Si dos se encuentran, se ululan, se
//   golpean el pecho y se pasean tiesos de costado; casi siempre uno afloja. Pelean pocas veces, y es en serio.
// · Si dos de los suyos se pelean, el lomo plateado va y los separa.
// · El macho que se hace grande se va y anda solo hasta que una hembra lo elige. La hembra joven se va con un macho de otra familia.
// · A la gente la evita. Si se arriman demasiado, avisa y amaga una embestida que frena a un metro (ai/temper.js).
import { kinds } from '../core/kinds.js';
import { dozes } from './sleep.js';
import { hooks } from '../world/mad.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { dislike, rateAt } from '../world/habitat.js';
import { isTermite } from '../world/savanna.js';
import { antEaten } from '../world/insects.js';
import { onCave, buildingTiles } from '../world/ground.js';
import { onNest } from '../world/on-den.js';
import { engage, jolt, facing } from '../world/melee.js?v=944';
import { tileOf } from './senses.js';
import { mindOf, dangerAt, remember } from './mind.js';
import { memoOf, count, treeBy, leavesLeft, takeLeaves } from './ethology.js';
import { closeIn, treeFood, bushFood, spotFood } from './reach.js';
import { goTo, walking } from './meerkats.js';
import { rankOf, kin } from './herd.js';
import { noteMark } from './territory.js';
import { samePride, prideOf } from './pride.js';

const FAR = 7, HEAR = 40, SEE = 11, RIDE = 14, SILVER = 1.35;              // a cuánto del que manda ya vuelve; hasta dónde se oye el pecho; a cuánto ve a otro macho; días que viaja montada la cría; cuántas veces la edad de adulto para tener el lomo plateado
export const isGorilla = (w, e) => w.get(e, 'Species')?.id === 'gorilla';
const at = (w, e) => w.get(e, 'Position');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const grown = (w, e) => lifeStage(w, e) !== 'young';
const male = (w, e) => w.get(e, 'Sex')?.sex === 'M';
const memo = (w, e) => memoOf(w.get(e, 'Brain'));
const days = (w, e) => (w.get(e, 'Age')?.ticks ?? 1e9) / TPD;
const silver = (w, e) => male(w, e) && days(w, e) > SPECIES.gorilla.adultDays * SILVER;
function* apes(w) { for (const e of kinds(w, 'gorilla', k => k === 'gorilla', 'Health', 'Brain')) if (!w.has(e, 'Carcass')) yield e; }
const mates = (w, e, r = 1e9) => { const p = at(w, e), out = []; for (const o of apes(w)) if (o !== e && samePride(w, e, o) && dist(at(w, o), p) < r) out.push(o); return out; };
const nearestOf = (w, e, list) => { const p = at(w, e); let best = null, bd = 1e9; for (const o of list) { const d = dist(at(w, o), p); if (d < bd) { bd = d; best = o; } } return best; };
const away = (w, e, tick) => tick < (w.get(e, 'Brain').retreat?.until ?? 0);
// El que manda: el macho más grande de edad de la familia.
export function bossOf(w, id) { let best = null; for (const o of apes(w)) if (prideOf(w, o) === id && male(w, o) && grown(w, o) && (best == null || days(w, o) > days(w, best))) best = o; return best; }
const females = (w, id) => [...apes(w)].filter(o => prideOf(w, o) === id && !male(w, o) && grown(w, o));
const might = (w, e) => rankOf(w, e) * (silver(w, e) ? 1.25 : 1) * (0.7 + 0.6 * mindOf(w, e).bold);
const upFor = (w, o) => { const b = w.get(o, 'Brain'); return !b.asleep && !b.job?.near; };

// ---- la familia: quién entra, quién se va ----
function belong(ctx, e, M) {
  const { w, tick, rng, grid } = ctx, fam = w.get(e, 'Family'), mom = fam?.mother, p = at(w, e), sp = SPECIES.gorilla;
  if (!grown(w, e)) {
    const id = mom != null && w.has(mom, 'Brain') ? prideOf(w, mom) : null; if (id != null) { M.pride = M.born = id; return; }
    if (M.pride == null) { const o = nearestOf(w, e, [...apes(w)].filter(x => x !== e && grown(w, x) && dist(at(w, x), p) < 14)); if (o != null && prideOf(w, o) != null) M.pride = M.born = prideOf(w, o); }   // huérfana: la recibe el grupo que tiene cerca
    return;
  }
  if (tick < (M.meetAt ?? 0)) return;
  M.meetAt = tick + 60;
  const near = [...apes(w)].filter(o => o !== e && grown(w, o) && dist(at(w, o), p) < SEE);
  if (male(w, e)) {
    const boss = M.pride != null ? bossOf(w, M.pride) : null;
    if (boss != null && boss !== e && days(w, e) > sp.adultDays * 1.12 && rng() < 0.012) { M.left = tick; M.pride = null; M.band = e; count(grid, 'gorilaSeVa'); return; }   // el macho grande se va: hay uno solo que manda
    if (M.pride != null) return;
    const her = near.find(o => !male(w, o) && !kin(w, e, o) && (prideOf(w, o) == null || bossOf(w, prideOf(w, o)) == null));   // una sin familia, o una familia que se quedó sin macho
    if (her != null) { const H = memo(w, her); M.pride = H.pride ??= tick * 1000 + e % 1000; M.tookAt = tick; count(grid, 'gorilaFormaFamilia'); }
    return;
  }
  const boss = M.pride != null ? bossOf(w, M.pride) : null;
  // La hembra elige: la que está sola, la que quedó sin macho, o la joven a la que el que manda es su padre o su hermano.
  if (boss != null && !kin(w, e, boss) && M.born !== M.pride) return;
  const him = nearestOf(w, e, near.filter(o => male(w, o) && !samePride(w, e, o) && !kin(w, e, o) && !(tick < (w.get(o, 'Brain').beatenUntil ?? 0)))); if (him == null) return;
  if (boss != null && (rng() > 0.25 + 0.5 * mindOf(w, e).bold || hasKid(w, e))) return;
  const H = memo(w, him); M.pride = H.pride ??= tick * 1000 + him % 1000; H.tookAt ??= tick; count(grid, 'gorilaCambiaDeFamilia');
}
const hasKid = (w, e) => { for (const o of apes(w)) if (w.get(o, 'Family')?.mother === e && days(w, o) < SPECIES.gorilla.adultDays * SPECIES.gorilla.wean) return true; return false; };

// Otro macho grande que no es de los suyos. A ella también le importa, pero el que sale al cruce es él.
function rival(w, e, tick) {
  const p = at(w, e); let best = null, bd = SEE;
  for (const o of apes(w)) if (o !== e && male(w, o) && grown(w, o) && !samePride(w, e, o) && !kin(w, e, o) && !away(w, o, tick)) { const d = dist(at(w, o), p); if (d < bd) { bd = d; best = o; } }
  return best;
}
// ¿Le hace frente? Mira el tamaño del otro. El que tiene familia que cuidar se anima más.
function dares(w, e, foe, M) {
  const h = w.get(e, 'Health');
  return h.hp > h.max * 0.55 && 0.5 + 0.45 * Math.log2(Math.max(0.05, might(w, e) / Math.max(0.05, might(w, foe)))) + 0.4 * (mindOf(w, e).bold - 0.5) + (M.pride != null && females(w, M.pride).length ? 0.25 : 0) > 0.45;
}

// ---- comida ----
function leafy({ w, grid, tick }, e) {
  const [x, y] = tileOf(at(w, e)), b = w.get(e, 'Brain'), no = memoOf(b).noTree, h = w.get(e, 'Needs').hunger;
  return treeBy(grid, x, y, h < 0.35 ? 14 : 8, (i, tx, ty) => i !== no && leavesLeft(grid, i, tick) > 0.1 && dangerAt(b, tx, ty) < 0.5 && dislike(grid, 'gorilla', x, y, tx, ty, b.likes) < 0.3, i => !!grid.tree[i] || !!grid.bush[i]);
}
function hill(grid, p, M, tick) {
  let best = null, bd = 9;
  for (const a of grid.anthills ?? []) { if (a.dead || a.ants < 40 || M.noHill?.[`${a.x},${a.y}`] > tick) continue; const d = Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y); if (d < bd) { bd = d; best = a; } }
  return best;
}

// ---- nidos ----
const tonight = (M, tick) => M.nestAt != null && tick - M.nestAt < 0.62 * TPD;
const nestOf = (grid, M, tick) => tonight(M, tick) ? (grid.apeNests ?? []).find(n => n.id === M.nest) ?? null : null;
// Dónde duerme esta noche: en su nido, o en el de la madre.
export function apeBed(ctx, e) {
  const { w, grid, tick } = ctx; if (!isGorilla(w, e)) return null;
  const mine = nestOf(grid, memo(w, e), tick); if (mine) return [mine.x, mine.y];
  const mom = w.get(e, 'Family')?.mother; if (grown(w, e) || mom == null || !w.has(mom, 'Brain')) return null;
  const hers = nestOf(grid, memo(w, mom), tick); return hers ? [hers.x, hers.y] : null;
}
function nestSpot(ctx, e) {
  const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), [x, y] = tileOf(at(w, e)), boss = M.pride != null ? bossOf(w, M.pride) : null;
  const his = boss != null && boss !== e ? nestOf(grid, memo(w, boss), ctx.tick) : null, homes = buildingTiles(grid, 1), c = his ? [his.x, his.y] : [x, y]; let best = null, bs = -1e9;
  for (let k = 0; k < 160 && (k < 70 || !best || bs < -2); k++) {                     // en lo más cerrado de la selva, si no hay un claro cerca lo busca más lejos
    const far = k < 70 ? 1 : 1 + (k - 70) / 45, tx = c[0] + Math.round((rng() - 0.5) * 12 * far), ty = c[1] + Math.round((rng() - 0.5) * 10 * far), i = ty * grid.w + tx;
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty, false) || homes.has(i) || grid.ore?.[i] || grid.built?.[i] || onCave(grid, tx, ty, 1) || grid.farm?.[i] || grid.lakeWet?.[i] || grid.tree[i] || grid.bush[i] || onNest(grid, tx, ty)) continue;
    if ((grid.apeNests ?? []).some(n => Math.abs(n.x - tx) < 2 && Math.abs(n.y - ty) < 2) || (grid.burrows ?? []).some(n => Math.abs(n.x - tx) < 2 && Math.abs(n.y - ty) < 2) || (grid.anthills ?? []).some(n => !n.dead && Math.abs(n.x - tx) < 2 && Math.abs(n.y - ty) < 2)) continue;
    let trees = 0, near = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(tx + dx, ty + dy)) { const j = i + dy * grid.w + dx; if (grid.tree[j] || grid.bush[j]) { trees++; if ((dy === 0 || dy === 1) && Math.abs(dx) <= 1) near++; } }   // trees: contra qué se apoya; near: al lado o adelante, donde el tronco o la copa se encimarían con las ramas del nido
    if (near) continue;
    const s = Math.min(3, trees) * 0.7 - Math.hypot(tx - x, ty - y) * 0.06 - (his ? Math.hypot(tx - c[0], ty - c[1]) * 0.18 : 0) - dangerAt(b, tx, ty) * 2 - dislike(grid, 'gorilla', x, y, tx, ty, b.likes) * 2 - (rateAt(grid, 'gorilla', tx, ty, b.likes) === 'bad' ? 5 : 0);   // en la nieve no duerme, salvo que no haya otra cosa cerca
    if (s > bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}

export function gorillaScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, adult = grown(w, e), p = at(w, e), h = clock.hour;
  belong(ctx, e, M); if (adult && male(w, e)) M.silver = silver(w, e);     // (para el dibujo: el joven todavía tiene el lomo negro)
  if (w.has(e, 'Livestock')) return;
  if (!adult && ride(ctx, e, o)) return;                                  // montada: va adonde va su madre, y si la madre huye, también
  if (o.FleeFire > 0) return;
  if (o.Regroup > 0 && !(b.call && tick < b.call.until)) o.Regroup = 0;
  const boss = M.pride != null ? bossOf(w, M.pride) : null, lead = boss === e;
  // Otro macho grande: el que manda, o el que anda solo, le sale al cruce o se va.
  if (adult && male(w, e) && (lead || M.pride == null) && !(o.Retreat > 0) && !b.asleep) {
    const foe = job === 'ApeDuel' ? b.job.foe : (M.duelAt ?? 0) > tick ? null : rival(w, e, tick);
    if (foe != null && w.has(foe, 'Health') && (M.pride != null || prideOf(w, foe) != null)) {
      if (job === 'ApeDuel' || dares(w, e, foe, M)) { o.ApeDuel = 2; return; }
      const q = at(w, foe); M.duelAt = tick + 700; b.retreat = { x: q.x, y: q.y, until: tick + 140 }; o.Retreat = 2.4; count(grid, 'gorilaNoSeAnima'); return;
    }
  }
  if (o.Flee > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9) return;
  const milk = !adult && days(w, e) < SPECIES.gorilla.adultDays * SPECIES.gorilla.wean, fine = n.hunger > 0.22 && (n.thirst ?? 1) > 0.15 && !b.aware;
  // Tallos y hojas, sentado. El pasto lo pellizca si no hay otra cosa.
  if (!milk && n.hunger < (job === 'Stems' ? 0.97 : 0.86) && (job === 'Stems' || tick >= (M.stemAt ?? 0))) {
    if (job === 'Stems' || leafy(ctx, e) >= 0) o.Stems = (1 - n.hunger) ** 2 * 1.6 + 0.32; else M.stemAt = tick + 80;
  }
  if (!milk && n.hunger < 0.9 && fine && (job === 'ApeAnts' || tick >= (M.antAt ?? 0))) { if (job === 'ApeAnts' || hill(grid, p, M, tick)) o.ApeAnts = job === 'ApeAnts' ? 0.75 : 0.46; else M.antAt = tick + 150; }
  // El nido, antes de que oscurezca: empieza el que manda y los demás lo copian. Al que se le hizo de noche sin nido, lo arma igual antes de dormir.
  const dusk = h >= 17.3 || clock.isNight, his = lead || boss == null || tonight(memo(w, boss), tick);
  const snow = rateAt(grid, 'gorilla', p.x, p.y, b.likes) === 'bad';       // la noche lo agarró en la nieve: ahí se hiela, así que no arma nada y sigue hasta salir (world/habitat.js)
  if (!milk && !snow && dusk && !b.asleep && !tonight(M, tick) && n.hunger > 0.12 && (job === 'ApeNest' || tick >= (M.buildAt ?? 0)) && (his || h >= 18.6 || clock.isNight)) o.ApeNest = Math.max(1.25, (o.Sleep ?? 0) + 0.2);
  if (clock.isNight && !snow && n.hunger > 0.12 && dozes(b, n) && apeBed(ctx, e)) o.Sleep = Math.max(o.Sleep ?? 0, 1.15);   // duerme toda la noche
  if (!fine) return;
  const near = mates(w, e), guide = !adult || lead ? null : boss ?? nearestOf(w, e, near);
  if (guide != null && dist(at(w, guide), p) > (job === 'ApeFollow' ? 3.5 : FAR)) o.ApeFollow = job === 'ApeFollow' ? 0.7 : 0.5;
  if (!adult && !milk && boss != null && dist(at(w, boss), p) > FAR + 2) o.ApeFollow = 0.5;
  if (b.asleep || clock.isNight) return;
  if (adult && male(w, e) && M.pride == null && (job === 'ApeRoam' || tick >= (M.roamAt ?? 0))) o.ApeRoam = job === 'ApeRoam' ? 0.55 : 0.36;
  // Dos de los suyos se están peleando.
  if (lead && silver(w, e)) { const q = job === 'ApeCalm' ? b.job.who : quarrel(w, e, near, tick); if (q != null) { o.ApeCalm = 1.1; M.calm = q; } }
  // El pecho: el lomo plateado, para que se sepa dónde está. Los chicos lo copian jugando.
  if (job === 'ChestBeat' || tick >= (M.beatAt ??= tick + Math.round((0.05 + 0.4 * ctx.rng()) * TPD))) {
    if (adult && male(w, e)) o.ChestBeat = job === 'ChestBeat' ? 1.2 : (M.heard && tick - M.heard.at < 400 ? 0.75 : 0.44);
    else if (!adult && !milkling(w, e) && n.energy > 0.4) o.ChestBeat = job === 'ChestBeat' ? 0.9 : 0.4;
  }
  // La siesta del mediodía, todos juntos.
  const noon = h >= 10.2 && h < 14.6;
  if (noon && n.hunger > 0.45 && (n.thirst ?? 1) > 0.35 && !milkling(w, e) && (job === 'ApeRest' || tick >= (M.restAt ?? 0))) o.ApeRest = job === 'ApeRest' ? 0.62 : 0.5;
  if ((job === 'ApeGroom' || tick >= (M.groomAt ?? 0)) && !milkling(w, e) && (job === 'ApeGroom' || groomPal(w, e, near) != null)) o.ApeGroom = job === 'ApeGroom' ? 0.85 : 0.35 + 0.35 * mindOf(w, e).social;
}
const milkling = (w, e) => days(w, e) < 5;
const groomPal = (w, e, near) => nearestOf(w, e, near.filter(o => { const j = w.get(o, 'Brain').job; return j?.type === 'ApeRest' && j.sat && !j.busy && dist(at(w, o), at(w, e)) < 7; }));
function quarrel(w, e, near, tick) {
  const seen = memo(w, e).calmed ?? 0, p = at(w, e);
  for (const o of near) { const y = w.get(o, 'Brain').yieldFrom; if (y?.hit > seen && tick - y.hit < 100 && y.e !== e && isGorilla(w, y.e) && dist(at(w, o), p) < 11) return o; }
  return null;
}

// ---- la cría, montada ----
const rideable = (w, e) => days(w, e) < RIDE && !w.get(e, 'Mover')?.aloft;
function ride(ctx, e, o) {
  const { w, tick } = ctx, mom = w.get(e, 'Family')?.mother, b = w.get(e, 'Brain'), on = b.job?.type === 'RideMother';
  if (!rideable(w, e) || mom == null || !w.has(mom, 'Health') || !isGorilla(w, mom) || w.has(mom, 'Carcass')) return false;
  const mb = w.get(mom, 'Brain'), mv = w.get(mom, 'Mover'), d = dist(at(w, mom), at(w, e)), go = mv.path.length > 0 && !mb.asleep && !mv.aloft && !mv.swim;
  if (go) memo(w, e).momGo = tick;
  if (d < (on ? 9 : 1.5) && !mv.aloft && (go || on && tick - (memo(w, e).momGo ?? -99) < 50)) { for (const k in o) if (k !== 'Nurse') o[k] = 0; o.RideMother = 3.6; return true; }
  if (d > 2.2 && !(o.Flee > 0)) o.Follow = Math.max(o.Follow ?? 0, 0.95);
  return false;
}

// Afloja y se va. Si era el que mandaba y perdió peleando, las hembras se quedan con el otro.
function giveUp(ctx, loser, win, fought) {
  const { w, tick, grid } = ctx, b = w.get(loser, 'Brain'), M = memoOf(b), W = memo(w, win), id = M.pride, q = at(w, win);
  b.ire = null; b.foeHit = undefined; b.retreat = { x: q.x, y: q.y, until: tick + (fought ? 320 : 160) }; M.duelAt = tick + (fought ? 3 : 1) * TPD; W.duelAt = tick + 0.5 * TPD; b.nextThink = tick;
  remember(b, 'danger', q.x, q.y, tick, fought ? 0.8 : 0.35, 'gorilla'); floatText(at(w, loser).x, at(w, loser).y - 1, fought ? 'Se va herido' : 'Prefiere irse', '#c8c8c8');
  count(grid, fought ? 'gorilaPierdePelea' : 'gorilaAfloja'); W.beatAt = tick;
  if (!fought) return;
  b.beatenUntil = tick + 3 * TPD; b.hes = { until: tick + 10, cower: true };
  if (id == null) return;
  const own = W.pride ??= tick * 1000 + win % 1000; W.tookAt = tick; count(grid, 'gorilaTomaFamilia');
  for (const o of females(w, id)) if (!kin(w, o, win)) memo(w, o).pride = own;
  for (const o of [...apes(w)]) if (!grown(w, o)) { const m = w.get(o, 'Family')?.mother; if (m != null && w.has(m, 'Brain') && prideOf(w, m) === own) memo(w, o).pride = own; }
  if (!females(w, id).length) { M.pride = null; M.band = loser; M.lost = tick; }
}

const sit = (ctx, e, job) => { ctx.w.get(e, 'Mover').path = []; job.seat = true; };
export const GORILLA_JOBS = {
  // Se sienta al pie, arranca una rama con la mano y se la lleva a la boca. Cuando no quedan hojas, pela la corteza.
  Stems: {
    label: 'Va a comer hojas y tallos',
    start(ctx, e, job) {
      const i = leafy(ctx, e), { grid } = ctx, W = grid.w; job.tree = i; job.t = 0;
      job.ok = i >= 0 && goTo(ctx, e, i % W, (i / W) | 0, { adjacent: true, maxNodes: 1200 });
      if (!job.ok) { const M = memo(ctx.w, e); M.noTree = i; M.stemAt = ctx.tick + 150; }
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'), tree = !!grid.tree[job.tree], food = tree ? treeFood(grid, job.tree) : bushFood(grid, job.tree);
      if (!tree && !grid.bush[job.tree]) return 'DONE';
      const c = closeIn(ctx, e, food, job); if (c !== 'there') { if (c === 'no') memo(w, e).noTree = job.tree; return c === 'no' ? 'FAIL' : 'RUNNING'; }
      if (!job.t) { count(grid, 'gorilaCome'); remember(w.get(e, 'Brain'), 'food', food.x, food.y, tick, 0.6, 'hojas'); }
      job.sat = true; job.label = job.bark ? 'Sentado, pela la corteza y se la come' : tree ? 'Sentado, come hojas y brotes con la mano' : 'Sentado, come los tallos tiernos de una mata';
      if (job.t % 40 === 8) burst(food.x, food.y - 0.9, 'leaf', rng);
      if (++job.t % 10 === 0) {
        if (takeLeaves(grid, job.tree, tick, 0.02)) { n.hunger = Math.min(1, n.hunger + 0.026); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.006); }   // los tallos traen agua: casi no necesita ir a tomar
        else if (tree && n.hunger < 0.55 && !job.bark) { job.bark = job.t; count(grid, 'gorilaCorteza'); }
        else if (job.bark && job.t - job.bark < 80) n.hunger = Math.min(1, n.hunger + 0.012);
        else return 'DONE';
      }
      return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { memo(ctx.w, e).stemAt = ctx.tick + 30; },
  },
  // Rompe un pedazo del hormiguero y junta lo que sale con la mano.
  ApeAnts: {
    label: 'Va a buscar hormigas',
    start(ctx, e, job) { const { w, grid, tick } = ctx, a = hill(grid, at(w, e), memo(w, e), tick); job.hill = a; job.t = 0; job.ok = !!a && goTo(ctx, e, a.x, a.y, { adjacent: true, maxNodes: 900 }); if (a) job.label = isTermite(grid, a) ? 'Va a buscar termitas' : 'Va a buscar hormigas'; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, a = job.hill, n = w.get(e, 'Needs'); if (!job.ok) return 'FAIL'; if (a.dead) return 'DONE';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const c = closeIn(ctx, e, spotFood(a.x + 0.5, a.y + 0.72, 0.16), job); if (c !== 'there') return c === 'no' ? 'FAIL' : 'RUNNING';
      job.t++; a.alarm = tick + 90; const T = isTermite(grid, a), who = T ? 'termitas' : 'hormigas';
      if (job.t < 34) { job.label = `Rompe un pedazo ${T ? 'del termitero' : 'del hormiguero'}`; if (job.t % 9 === 0) burst(a.x + 0.5, a.y + 0.6, 'soil', rng); return 'RUNNING'; }
      job.sat = true; job.label = `Junta ${who} con la mano y se las come`;
      if (job.t % 18 === 0) { antEaten(a, Math.min(3, Math.max(1, Math.round(a.ants * 0.02))), 'gorila'); n.hunger = Math.min(1, n.hunger + 0.02); }
      if (job.t < 130 && !a.dead) return 'RUNNING';
      count(grid, T ? 'gorilaTermitas' : 'gorilaHormigas'); return 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.antAt = ctx.tick + Math.round((0.3 + ctx.rng() * 0.5) * TPD); if (job.hill) M.noHill = { [`${job.hill.x},${job.hill.y}`]: ctx.tick + 2 * TPD }; },
  },
  // La siesta: se sientan o se echan cerca del que manda.
  ApeRest: {
    label: 'Busca dónde descansar con los suyos',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, M = memo(w, e), boss = M.pride != null ? bossOf(w, M.pride) : null, c = boss != null && boss !== e ? tileOf(at(w, boss)) : null; job.t = 0; job.lie = rng() < 0.45; job.ok = true;
      if (!c || dist(at(w, boss), at(w, e)) < 3.2) { sit(ctx, e, job); return; }
      job.ok = false;
      for (let k = 0; k < 9 && !job.ok; k++) { const tx = c[0] + Math.round((rng() - 0.5) * 5), ty = c[1] + Math.round((rng() - 0.5) * 4); if (grid.passable(tx, ty, false) && !grid.tree[ty * grid.w + tx] && !(tx === c[0] && ty === c[1])) job.ok = goTo(ctx, e, tx, ty, { maxNodes: 900 }); }
    },
    step(ctx, e, job) {
      const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'); if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (!job.sat) { job.sat = job.seat = true; const k = mates(w, e, 5).length; count(grid, k ? 'gorilaSiestaJuntos' : 'gorilaSiestaSolo'); job.base = `${job.lie ? (male(w, e) ? 'Echado' : 'Echada') : (male(w, e) ? 'Sentado' : 'Sentada')} ${k ? 'con los suyos: es la hora de descansar' : 'a la sombra: es la hora de descansar'}`; }
      job.busy = tick < (job.combed ?? 0); job.label = job.busy ? 'Se deja revisar el pelo' : job.base;
      b.resting = true; n.energy = Math.min(1, n.energy + 0.0003); if (n.social != null && job.t % 20 === 0) n.social = Math.min(1, n.social + 0.02);
      return ++job.t > 420 || clock.hour >= 14.8 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Brain').resting = false; memo(ctx.w, e).restAt = ctx.tick + (job.sat ? 60 : 160); },
  },
  // Le abre el pelo con los dedos y le saca lo que encuentra.
  ApeGroom: {
    label: 'Se arrima a uno de los suyos',
    start(ctx, e, job) { const { w } = ctx; job.pal = groomPal(w, e, mates(w, e, 9)); job.t = 0; job.n = 0; job.side = null; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, o = job.pal; if (o == null || !w.has(o, 'Health') || ++job.n > 420 || w.get(o, 'Brain').job?.type !== 'ApeRest') return job.t > 60 ? 'DONE' : 'FAIL';
      const r = engage(ctx, e, o, job, { walk: true, gap: 0.12 }); if (r === 'no') return 'FAIL'; if (r === 'going') return 'RUNNING';
      job.sat = true; facing(w, e, o); w.get(o, 'Brain').job.combed = tick + 12; job.label = 'Le revisa el pelo a uno de los suyos';
      if (++job.t < 170) return 'RUNNING';
      for (const x of [e, o]) { const n = w.get(x, 'Needs'), v = w.get(x, 'Vital'); if (n.social != null) n.social = Math.min(1, n.social + 0.25); if (v?.stress) v.stress = Math.max(0, v.stress - 0.12); }
      count(grid, 'gorilaDespioja'); return 'DONE';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; memo(ctx.w, e).groomAt = ctx.tick + (job.sat ? Math.round((0.12 + ctx.rng() * 0.4) * TPD) : 120); },
  },
  // Va adonde está el que manda.
  ApeFollow: {
    label: 'Sigue al que manda',
    start(ctx, e, job) { job.at = 0; job.t = 0; },
    step(ctx, e, job) {
      const { w, tick } = ctx, M = memo(w, e), boss = M.pride != null ? bossOf(w, M.pride) : null, g = boss != null && boss !== e ? boss : nearestOf(w, e, mates(w, e)); if (g == null || ++job.t > 1800) return 'FAIL';
      if (boss == null) job.label = 'Vuelve con su familia';
      if (dist(at(w, g), at(w, e)) < 3.2) { count(ctx.grid, 'gorilaSigue'); return 'DONE'; }
      if (tick < job.at && walking(ctx, e)) return 'RUNNING';
      job.at = tick + 40; const [x, y] = tileOf(at(w, g)); return goTo(ctx, e, x, y, { adjacent: true, maxNodes: 4000 }) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { if (job.t < 3) (ctx.w.get(e, 'Brain').cooldown ??= {}).ApeFollow = ctx.tick + 200; },
  },
  // Dobla ramas y hojas alrededor suyo, sentado en el medio.
  ApeNest: {
    label: 'Busca dónde armar su nido',
    start(ctx, e, job) {
      const s = nestSpot(ctx, e); job.t = 0; job.spot = s; job.ok = !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 1500 });
      if (!job.ok) { const M = memo(ctx.w, e); M.buildAt = ctx.tick + 120; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), L = grid.apeNests ??= []; if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      const [x, y] = job.spot, p = at(w, e); if (Math.hypot(p.x - x - 0.5, p.y - y - 0.5) > 1.2) return 'FAIL';
      if (!job.nest) {
        if (L.some(n => n.x === x && n.y === y)) return 'FAIL';
        const lead = M.pride != null && bossOf(w, M.pride) === e; if (lead) floatText(p.x, p.y - 1.4, 'Mmmh...', '#e8e0c8');
        job.nest = { id: tick * 1000 + e % 1000, x, y, n: 0, at: tick, big: male(w, e) && grown(w, e) }; L.push(job.nest); if (L.length > 60) L.shift(); job.seat = true;
      }
      job.sat = true; job.label = 'Dobla ramas y hojas para armar su nido de esta noche';
      if (job.t % 14 === 4) burst(x + 0.5, y + 0.6, 'leaf', rng);
      if (++job.t % 22 === 0) job.nest.n++;
      if (job.nest.n < 6) return 'RUNNING';
      const i = treeBy(grid, x, y, 4, q => leavesLeft(grid, q, tick) > 0.06); if (i >= 0) takeLeaves(grid, i, tick, 0.05);
      M.nest = job.nest.id; M.nestAt = tick; job.done = true; count(grid, 'gorilaNido'); return 'DONE';
    },
    end(ctx, e, job) { if (job.nest && !job.done) { memo(ctx.w, e).buildAt = ctx.tick + 60; ctx.grid.apeNests = ctx.grid.apeNests.filter(n => n !== job.nest); } },
  },
  // Se para en dos patas y se golpea el pecho con las palmas ahuecadas.
  ChestBeat: {
    label: 'Ulula y se levanta en dos patas',
    start(ctx, e, job) { job.t = 0; job.kid = !grown(ctx.w, e); ctx.w.get(e, 'Mover').path = []; job.long = job.kid ? 46 : 100; if (job.kid) job.label = 'Juega a golpearse el pecho como los grandes'; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, p = at(w, e); job.t++; job.up = job.kid || job.t >= 34 && job.t < 84;
      if (!job.kid && job.t === 6) floatText(p.x, p.y - 1.4, '¡Uh, uh, uh!', '#ffe0a0');
      if (job.t === 36 || job.kid && job.t === 8) {
        job.label = job.kid ? 'Juega a golpearse el pecho como los grandes' : 'Se golpea el pecho: que se oiga de lejos'; floatText(p.x, p.y - 1.8, job.kid ? '¡Poc, poc!' : '¡Poc, poc, poc!', '#ffe0a0');
        if (!job.kid) for (const o of apes(w)) {
          const d = dist(at(w, o), p), b = w.get(o, 'Brain'), N = memoOf(b); if (o === e || d > HEAR) continue;
          if (samePride(w, e, o)) { if (d > FAR + 3 && !b.asleep) b.nextThink = tick; continue; }
          N.heard = { x: Math.floor(p.x), y: Math.floor(p.y), at: tick }; noteMark(b, p.x, p.y, tick, e); count(grid, 'gorilaOyeAOtro');
          if (male(w, o) && grown(w, o) && !b.asleep && rng() < 0.3 + 0.6 * mindOf(w, o).bold) N.beatAt = Math.min(N.beatAt ?? 0, tick + 50);   // le contesta
        }
      }
      if (job.t < job.long) return 'RUNNING';
      count(grid, job.kid ? 'gorilaJuegaAlPecho' : 'gorilaPecho'); return 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.beatAt = ctx.tick + Math.round((0.25 + ctx.rng() * 0.5) * TPD); M.heard = job.kid ? M.heard : null; },
  },
  // Dos de los suyos se pelean: se mete en el medio, y se terminó.
  ApeCalm: {
    label: 'Va a separar a dos que se pelean',
    start(ctx, e, job) { const { w } = ctx, M = memo(w, e); job.who = M.calm; M.calmed = ctx.tick; job.t = 0; job.n = 0; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, o = job.who; if (o == null || !w.has(o, 'Health') || ++job.n > 260) return 'FAIL';
      if (!job.t) { const r = engage(ctx, e, o, job, { gap: 0.6 }); if (r === 'no') return 'FAIL'; if (r === 'going') return 'RUNNING'; const p = at(w, e); floatText(p.x, p.y - 1.5, '¡Uogh!', '#ffd98a'); }
      facing(w, e, o); job.show = true; job.label = 'Separa a dos de los suyos que se peleaban';
      if (++job.t < 46) return 'RUNNING';
      const y = w.get(o, 'Brain').yieldFrom?.e;
      for (const x of [o, y]) if (x != null && w.has(x, 'Brain')) { const v = w.get(x, 'Vital'); if (v?.stress) v.stress = Math.max(0, v.stress - 0.12); w.get(x, 'Brain').yieldFrom = { e, until: tick + 60 }; }
      count(grid, 'gorilaSepara'); return 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; memo(ctx.w, e).calm = null; },
  },
  // El macho sin familia. Si oyó un pecho, el valiente se arrima a ver; el otro se va para el otro lado.
  ApeRoam: {
    label: 'Anda solo, buscando formar su familia',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), [x, y] = tileOf(at(w, e)); job.ok = false; let best = null, bs = -1e9;
      for (let k = 0; k < 14; k++) {
        const t = grid.nearbyTile(rng, x, y, 24); if (!t) continue; const d = Math.hypot(t[0] - x, t[1] - y);
        const s = d * 0.04 - dislike(grid, 'gorilla', x, y, t[0], t[1], b.likes) * 3 - dangerAt(b, t[0], t[1]) * 2 - (M.heard ? Math.hypot(t[0] - M.heard.x, t[1] - M.heard.y) * 0.06 * (mindOf(w, e).bold - 0.35) * 2 : 0);
        if (d > 6 && s > bs) { bs = s; best = t; }
      }
      if (best) job.ok = goTo(ctx, e, best[0], best[1], { maxNodes: 4000 }); if (job.ok) count(grid, 'gorilaErrante');
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { memo(ctx.w, e).roamAt = ctx.tick + 300 + Math.round(ctx.rng() * 600); },
  },
  // Montada en el lomo de su madre, agarrada del pelo.
  RideMother: {
    label: 'Viaja montada en el lomo de su madre',
    start(ctx, e, job) { job.mom = ctx.w.get(e, 'Family')?.mother; job.t = 0; if (male(ctx.w, e)) job.label = 'Viaja montado en el lomo de su madre'; const v = memo(ctx.w, e); if (!v.rode) { v.rode = 1; count(ctx.grid, 'gorilaMontada'); } },
    step(ctx, e, job) {
      const { w, tick } = ctx, m = job.mom; if (m == null || !w.has(m, 'Position') || w.has(m, 'Carcass')) return 'FAIL';
      const p = at(w, e), q = at(w, m), mv = w.get(m, 'Mover'), me = w.get(e, 'Mover'); if (dist(p, q) > 2.5 && job.t) return 'FAIL';
      me.path = []; me.run = false; if (mv.path.length) memo(w, e).momGo = tick;
      job.t++; const k = Math.min(1, job.t / 8), up = 0.52 * (w.get(m, 'Genes')?.size ?? 1); job.pz = Math.max(0.01, up * k);   // trepa en un momento
      p.x += (q.x - (q.face ?? 1) * 0.1 + (mv.vx ?? 0) - p.x) * (k < 1 ? 0.45 : 1); p.y += (q.y + 0.012 + (mv.vy ?? 0) - p.y) * (k < 1 ? 0.45 : 1); p.face = q.face ?? p.face;
      return w.get(m, 'Brain').asleep || mv.swim ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { const { w, grid } = ctx, p = at(w, e); job.pz = 0; const x = p.x - (p.face ?? 1) * 0.35; if (grid.passable(Math.floor(x), Math.floor(p.y))) p.x = x; },
  },
  // Dos machos grandes: primero se muestran. Casi siempre alcanza.
  ApeDuel: {
    label: 'Le sale al cruce a otro macho',
    start(ctx, e, job) { const { w, tick } = ctx; job.foe = rival(w, e, tick); job.t = 0; job.stage = 'go'; job.next = 1e12; if (job.foe != null) count(ctx.grid, 'gorilaCara'); },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.foe; if (f == null || !w.has(f, 'Health') || away(w, f, tick) || samePride(w, e, f)) return 'DONE';
      const p = at(w, e), q = at(w, f), d = dist(p, q), m = w.get(e, 'Mover'), h = w.get(e, 'Health'), M = memo(w, e);
      if (++job.t > 1500 || d > 18) return 'DONE';
      if (job.stage === 'go') {
        if (d > 4.2) { if (!walking(ctx, e) || job.t % 30 === 0) { const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 1500 })) return 'FAIL'; } return 'RUNNING'; }
        job.stage = 'show'; job.at = tick; m.path = [];
      }
      if (job.stage === 'show') {
        const u = tick - job.at, k = u % 130, round = (u / 130) | 0; facing(w, e, f);
        job.act = k < 40 ? 'hoot' : k < 84 ? 'beat' : k < 118 ? 'strut' : 'pound';
        job.label = k < 40 ? 'Le ulula a otro macho, cada vez más fuerte' : k < 84 ? 'Se golpea el pecho frente a otro macho' : k < 118 ? 'Se pasea tieso, de costado, para que lo vean entero' : 'Golpea el suelo con las manos';
        if (k === 4) floatText(p.x, p.y - 1.5, '¡Uh, uh, uh!', '#ffb070'); if (k === 42) floatText(p.x, p.y - 1.9, '¡Poc, poc, poc!', '#ffb070'); if (k >= 118 && k % 5 === 0) burst(p.x + (p.face ?? 1) * 0.5, p.y + 0.3, 'dust', rng);
        if (k !== 129) return 'RUNNING';
        const nerve = Math.log2(Math.max(0.05, might(w, e) / Math.max(0.05, might(w, f)))) + 0.8 * (mindOf(w, e).bold - 0.5) + (rng() - 0.5) * 0.9 - round * 0.12;
        if (nerve < -0.12) { giveUp(ctx, e, f, false); return 'DONE'; }
        if (round < 2 || w.get(f, 'Brain').job?.type !== 'ApeDuel') return round > 4 ? 'DONE' : 'RUNNING';
        job.stage = 'fight'; job.next = tick + 16; count(ctx.grid, 'gorilaPelea');
      }
      job.label = 'Pelea con otro macho: golpes y mordiscos';
      const r = engage(ctx, e, f, job, { gap: 0.14 }); if (r === 'no') return 'FAIL';   // a un brazo de distancia
      if (r === 'there' && tick >= job.next) {
        job.next = tick + 24 + Math.floor(rng() * 12); job.hitAt = tick; const fh = w.get(f, 'Health');
        fh.hp -= fh.max * (0.035 + 0.04 * rng()) * Math.min(1.6, might(w, e) / Math.max(0.3, might(w, f))); fh.cause = 'gorila'; if (fh.hp > 0) hooks.struck?.(w, tick, f, e, 0.05); jolt(ctx, f, e); burst(q.x, q.y, 'dust', rng);
        if (fh.hp > 0 && fh.hp < fh.max * (0.5 + 0.2 * mindOf(w, f).nervous)) { giveUp(ctx, f, e, true); return 'DONE'; }
      }
      return h.hp < h.max * 0.35 ? (giveUp(ctx, e, f, true), 'DONE') : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; const M = memo(ctx.w, e); M.duelAt = Math.max(M.duelAt ?? 0, ctx.tick + 200); },
  },
};
// Una vez por día: los nidos viejos se deshacen.
export function nestsRot(grid, tick) { if (grid.apeNests?.length) grid.apeNests = grid.apeNests.filter(n => tick - n.at < 2.5 * TPD); }

export function gorillaThought(w, e) {
  if (!isGorilla(w, e)) return '';
  const b = w.get(e, 'Brain'), j = b.job, f = !male(w, e), M = b.eth ?? {}, kid = !grown(w, e);
  switch (j?.type) {
    case 'Stems': return j.bark ? 'Hojas ya no quedan. La corteza también se come.' : 'Los brotes tiernos primero. No hay apuro.';
    case 'ApeAnts': return 'Pican, pero son ricas. Rápido y a la boca.';
    case 'ApeRest': return kid ? 'Los grandes duermen... yo no tengo sueño.' : 'Ya comimos. Ahora, un rato de paz con los míos.';
    case 'ApeGroom': return 'Quieto, que acá tenés algo entre el pelo.';
    case 'ApeFollow': return 'Ya se movió. Mejor no quedarme atrás.';
    case 'ApeNest': return kid ? 'Doblo esta rama... y esta... ¡casi me sale!' : 'Se viene la noche. Unas ramas acá, otras allá, y a dormir.';
    case 'ChestBeat': return j.kid ? '¡Miren qué fuerte me golpeo!' : 'Que sepan que acá estoy, y que soy grande.';
    case 'ApeCalm': return 'Basta. En mi familia no se pelea.';
    case 'ApeRoam': return M.lost ? 'Perdí a mi familia. Hay que empezar de nuevo.' : 'Ya soy grande. En algún lado hay una familia para mí.';
    case 'RideMother': return 'Desde acá arriba se ve todo.';
    case 'ApeDuel': return j.stage === 'fight' ? 'No quiso irse. Ahora va en serio.' : 'Si me ve bien grande, capaz se va solo.';
    case 'Threaten': return f ? 'Ni un paso más.' : 'No quiero pelear. Quiero que te vayas.';
  }
  return '';
}
// Para la ficha: con quiénes vive y qué lugar tiene.
export function gorillaText(w, e, tick) {
  if (!isGorilla(w, e)) return '';
  const M = w.get(e, 'Brain').eth ?? {}, f = !male(w, e), kid = !grown(w, e), all = M.pride != null ? mates(w, e) : [], out = [];
  if (!all.length) return kid ? '' : f ? 'Anda sola, sin familia.' : 'Anda solo: todavía no formó una familia.';
  const a = all.filter(o => grown(w, o)), F = a.filter(o => !male(w, o)).length, m = a.length - F, k = all.length - a.length, one = (n, s, p) => n === 1 ? `1 ${s}` : `${n} ${p}`;
  const list = [m && one(m, 'macho', 'machos'), F && one(F, 'hembra', 'hembras'), k && one(k, 'cría', 'crías')].filter(Boolean);
  out.push(`Vive en una familia con ${list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list.at(-1)}` : list[0]}.`);
  if (bossOf(w, M.pride) === e) out.push('Es el que manda: decide cuándo se come, se descansa y se duerme.');
  if (!f && !kid && !silver(w, e)) out.push('Todavía no tiene el lomo plateado.');
  if (M.tookAt != null && !f) { const d = Math.max(1, Math.round((tick - M.tookAt) / TPD)); out.push(`Formó su familia hace ${d} ${d > 1 ? 'días' : 'día'}.`); }
  return out.join(' ');
}

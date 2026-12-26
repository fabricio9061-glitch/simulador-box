// La osera: el lugar donde duerme el oso. La cava él, o elige una cueva de piedra si le conviene más (world/bear-cave.js). Se guarda en grid.bearDens.
// · Cada oso decide cuándo: algunos empiezan un rato en primavera o verano, si están tranquilos y bien comidos; en otoño se
//   apuran, y el que se dejó estar cava con la primera nieve (la tierra helada cuesta más). La osa preñada va antes que nadie.
// · Elige dónde: en una ladera, o abajo de las raíces de un árbol, lejos del agua, de la gente, de otros osos y de donde lo
//   asustaron. Primero huele y prueba la tierra con la garra: si abajo hay roca, se va a buscar otro lugar.
// · Cava de a ratos, en días distintos: un raspón, un pozo, el hueco en la barranca y al final la cámara. Con la mitad hecha ya
//   cabe: cava adentro y sale empujando la tierra. Después junta pasto y hojas secas (pasto de verdad, que sale del suelo)
//   y se hace la cama.
// · Ahí hiberna y, con mal tiempo, duerme. La osa pare adentro en pleno invierno; los oseznos maman de la grasa de ella y
//   asoman recién en primavera. El que no llegó a cavar hiberna al raso, al pie de un árbol.
// · La que nadie usa se va hundiendo con la lluvia hasta que no queda nada. En otoño algunos arreglan la suya, otros se
//   quedan con una abandonada y otros cavan una nueva.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { tileOf } from '../ai/senses.js';
import { mindOf, dangerAt } from '../ai/mind.js';
import { marksNear } from '../ai/territory.js';
import { count } from '../ai/ethology.js';
import { SEASON_DAYS } from './seasons.js';
import { B } from './biomes.js';
import { chooseDen, duelOn, squatter, caveThought, caveNoText } from './bear-cave.js';
import { caveForm } from './caves.js';
import { troubleText } from './den-trouble.js';

const DIG_DAYS = 0.8, ROCKY = 0.2, CUB_IN = 1.5;                   // días de trabajo; cuántos lugares tienen roca abajo; edad mínima para asomarse
const NAMES = ['de las Raíces', 'del Helecho', 'de la Barranca', 'del Pino Viejo', 'de la Loma', 'del Musgo', 'Honda', 'del Zarzal', 'de la Umbría', 'del Tronco Caído', 'de la Hojarasca', 'del Risco'];
const SOIL = new Set([B.forest, B.hills, B.meadow, B.savanna, B.cherry, B.jungle]);
const isBear = (w, e) => w.get(e, 'Species')?.id === 'bear';
const list = grid => (grid.bearDens ??= []);
export const denById = (grid, id) => id == null ? null : (grid.bearDens ?? []).find(o => o.id === id) ?? null;
// Cuánto frío hace adentro, comparado con una osera cavada: la cueva de boca ancha es más fría; la abrigada, casi igual.
export const denCold = (grid, id) => { const o = denById(grid, id); return o?.cave != null ? 1.6 - 0.65 * caveForm(grid, o.cave).warm : 1; };
export const isDone = o => o.prog >= 1;
export const fits = o => !!o && o.prog >= 0.5 && (o.dmg ?? 0) < 0.7;  // con la mitad cavada ya se mete
const ready = o => !!o && isDone(o) && (o.dmg ?? 0) < 0.35;
const note = (o, tick, txt) => { (o.log ??= []).unshift({ t: tick, txt }); if (o.log.length > 6) o.log.length = 6; };
const ageOf = (w, e) => (w.get(e, 'Age')?.ticks ?? 0) / TPD;
const winterDay = tick => (tick / TPD) % SEASON_DAYS;
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const momOf = (w, e) => { const m = w.get(e, 'Family')?.mother; return m != null && w.has(m, 'Health') ? m : null; };

// La osera de este oso: la suya o, si es cría, la de su madre.
export function bearDen(w, grid, e) {
  const b = w.get(e, 'Brain'), mom = lifeStage(w, e) === 'young' ? momOf(w, e) : null;
  return denById(grid, b?.osera) ?? (mom != null ? denById(grid, w.get(mom, 'Brain')?.osera) : null);
}
export function insideDen(w, id) {
  const out = [];
  for (const e of w.query('Brain', 'Health')) { const b = w.get(e, 'Brain'); if (b.inDen && b.den === id) out.push(e); }
  return out;
}

const goTo = (ctx, e, x, y, opts) => {
  const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const far = (ctx, e, o) => { const p = ctx.w.get(e, 'Position'); return Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y); };
const enter = (b, o, tick) => { b.inDen = true; b.den = o.id; o.used = tick; };
const leave = b => { b.inDen = false; b.den = null; };
// Se acomoda de a poco al costado de la boca (o adelante), para no tapar lo que cava.
function stand(ctx, e, o, dx, dy) {
  const p = ctx.w.get(e, 'Position'), tx = o.x + 0.5 + dx, ty = o.y + 0.5 + dy;
  p.x += clamp(tx - p.x, -0.04, 0.04); p.y += clamp(ty - p.y, -0.04, 0.04);
  p.face = dx > 0 ? -1 : 1;
}

// ---------------- dónde ----------------
// Cuánto le gusta una casilla para cavar (menos de 0: no se puede).
export function digScore(ctx, e, x, y) {
  const { w, grid, tick } = ctx, W = grid.w, b = w.get(e, 'Brain');
  if (x < 4 || y < 4 || x >= W - 4 || y >= grid.h - 4) return -1;
  const i = y * W + x, taken = j => grid.blocked[j] || grid.built[j] || grid.plan?.[j] || grid.farm?.[j] || grid.road?.[j] || grid.ore?.[j] || grid.lava?.[j] || grid.basalt?.[j];
  if (!SOIL.has(grid.map.bio[i]) || (grid.lakeId?.[i] ?? -1) >= 0 || !grid.passable(x, y) || !grid.passable(x, y + 1)) return -1;
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (taken(i + dy * W + dx)) return -1;
  if (grid.tree[i] || grid.treeCutUntil?.[i] || grid.bush?.[i] || (grid.fire?.[i] ?? 0) > 0) return -1;
  if ((grid.caves ?? []).some(c => Math.abs(c.x - x) < 6 && Math.abs(c.y - y) < 6)) return -1;
  if ((grid.burrows ?? []).some(o => Math.hypot(o.x - x, o.y - y) < 3) || (grid.anthills ?? []).some(a => !a.dead && Math.hypot(a.x - x, a.y - y) < 3)) return -1;
  if ((grid.hives ?? []).some(h => !h.dead && Math.hypot(h.x - x, h.y - y) < 2.5)) return -1;
  if (list(grid).some(o => Math.hypot(o.x - x, o.y - y) < (o.owner != null && o.owner !== e ? 12 : 5))) return -1;
  if (b.denNo?.some(([a, c]) => Math.hypot(a - x, c - y) < 2.5)) return -1;   // ahí ya probó: hay roca
  let s = 1, trees = 0, water = 0;
  const elev = grid.map.elev, up = elev[i - 2 * W] - elev[i + 2 * W];
  s += clamp(up * 14, -0.6, 1.1);                                       // la ladera que baja hacia la entrada: no se le junta el agua
  s += { [B.hills]: 0.5, [B.forest]: 0.6, [B.meadow]: 0, [B.savanna]: -0.3, [B.cherry]: 0.4, [B.jungle]: 0.2 }[grid.map.bio[i]] ?? 0;
  if (grid.tree[i - W]) s += 0.9;                                       // las raíces del árbol de atrás sostienen el techo
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const j = i + dy * W + dx;
    if (grid.tree[j]) trees++;
    if (!grid.passable(x + dx, y + dy, false) && Math.hypot(dx, dy) < 3.5) water++;
  }
  s += Math.min(5, trees) * 0.08 - Math.min(4, water) * 0.5;
  for (const [dx, dy] of [[-1, 1], [0, 1], [1, 1], [0, 2], [-1, 2], [1, 2], [-1, 3], [0, 3], [1, 3]]) if (grid.tree[i + dy * W + dx] || grid.bush?.[i + dy * W + dx]) s -= dy < 3 ? 1.1 : 0.7;   // con la entrada despejada
  for (const dx of [-1, 1]) if (grid.tree[i + dx] || grid.bush?.[i + dx]) s -= 1.3;
  return s - dangerAt(b, x, y) * 2 - Math.min(3, marksNear(b, x, y, 6, tick)) * 0.3;
}
function pickSite(ctx, e) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), [hx, hy] = b.home ?? [p.x, p.y];
  const folks = [...w.query('Structure', 'Position')].map(s => w.get(s, 'Position'));   // la gente se oye y se huele de lejos
  let best = null, bs = 0.6;
  for (const o of list(grid)) if (o.owner == null && o.cave == null && !insideDen(w, o.id).length) {   // una que quedó sin dueño: cuesta menos arreglarla
    const s = 1.6 + o.prog - (o.dmg ?? 0) * 1.5 - Math.hypot(o.x - p.x, o.y - p.y) * 0.05;
    if (s > bs) { bs = s; best = { x: o.x, y: o.y, id: o.id, s }; }
  }
  for (let k = 0; k < 140; k++) {
    const a = rng() * 6.283, r = 2 + rng() * 14, near = k % 3 === 0, x = Math.round((near ? hx : p.x) + Math.cos(a) * r), y = Math.round((near ? hy : p.y) + Math.sin(a) * r);
    let s = digScore(ctx, e, x, y);
    if (s <= 0) continue;
    s -= Math.hypot(x - p.x, y - p.y) * 0.03;
    if (s > bs && !folks.some(q => Math.hypot(q.x - x, q.y - y) < 13)) { bs = s; best = { x, y, s }; }
  }
  return best;
}

// ---------------- sus ganas (desde ai/utility.js, después de las de siempre) ----------------
export function bearScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), job = b.job?.type, s = grid.season ?? 0;
  if (w.has(e, 'Livestock')) return;
  let own = denById(grid, b.osera);
  if (b.osera != null && !own) b.osera = null;
  if (squatter(ctx, e, own)) own = null;
  if (lifeStage(w, e) === 'young' && momOf(w, e) != null) { cubScores(ctx, e, o, b, n); return; }
  if (b.cub) b.cub = false;
  if (duelOn(w, e, tick) && !(o.FleeFire > 0)) { o.BearDuel = 9; return; }   // otro oso le quiere sacar la cueva (o él a otro)
  if (o.Flee > 0 || o.FleeFire > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9 || o.Alert > 1) return;
  // La que tiene a los recién nacidos adentro no los deja, salvo que ya no dé más de hambre o de sed.
  const babies = kidsIn(w, e, own);
  if (babies.length && s !== 3) {
    const lim = job === 'BearNurse' ? 0.15 : 0.3;
    if (babies.some(c => ageOf(w, c) < CUB_IN) && n.hunger > lim && (n.thirst ?? 1) > lim) o.BearNurse = 1.6;
  }
  const preg = w.has(e, 'Pregnancy'), late = s === 3 ? winterDay(tick) : 0;
  const fine = !b.aware && n.hunger > (s === 3 ? 0.2 : job === 'BearDig' ? 0.35 : 0.5) && (n.thirst ?? 1) > 0.3 && n.energy > (job === 'BearDig' ? 0.2 : 0.35);
  // Al llegar el otoño mira la que tiene: si le sirve la arregla; el inquieto prefiere otra.
  const year = Math.floor(tick / TPD / (SEASON_DAYS * 4));
  if (s === 2 && own && b.denYear !== year) {
    const dug = Math.floor((own.dug ?? 0) / TPD / (SEASON_DAYS * 4));
    b.denYear = year;
    if (dug !== year && isDone(own) && mindOf(w, e).active > (own.cave != null ? 0.55 : 0.35) + 0.5 * hash(e, year, 91)) { own.owner = null; b.osera = null; note(own, tick, `${fem(w, e) ? 'La osa' : 'El oso'} la dejó para buscarse otra`); return; }
  }
  if (fine) {
    const m = mindOf(w, e), want = [0.08, 0.18, 0.55, 1.2][s] + 0.08 * m.nervous + (preg && s ? 0.25 : 0);
    if (!own && (!b.denPlan || tick - b.denPlan.at > 1500) && job !== 'BearDig' && job !== 'BearCave') {   // compara: ¿una cueva o cavar?
      const t = pickSite(ctx, e); b.denPlan = chooseDen(ctx, e, t?.s ?? null, t?.id != null);
    }
    if (!own && b.denPlan?.k != null) o.BearCave = want + (job === 'BearCave' ? 0.4 : 0.1);
    else if (!ready(own)) o.BearDig = want + (own ? 0.08 : 0) + (job === 'BearDig' ? 0.1 : 0);
    else if ((own.bed ?? 0) < 0.95 && (s >= 2 || preg)) o.BearBed = want * 0.9;
  }
  // Con la nieve encima y sin dónde meterse, prefiere cavar apurado un par de días antes que dormir al raso.
  if (o.Hibernate > 0 && !b.hibernating && !fits(own) && late < 2.2 && (o.BearDig > 0 || o.BearCave > 0)) o.Hibernate = 0;
}
const kidsIn = (w, e, o) => o ? insideDen(w, o.id).filter(c => w.get(c, 'Brain').cub && w.get(c, 'Family')?.mother === e) : [];

function cubScores(ctx, e, o, b, n) {
  const { w, grid, tick } = ctx, mom = momOf(w, e), mb = w.get(mom, 'Brain'), own = denById(grid, mb.osera), s = grid.season ?? 0, age = ageOf(w, e);
  if (!b.cub && !b.outOnce && age < 0.3 && mb.inDen && own) {            // nació adentro
    b.cub = true; b.home = [own.x, own.y];
    own.births = (own.births ?? 0) + 1; note(own, tick, `Nació ${fem(w, e) ? 'una osita' : 'un osito'}`); count(grid, 'ositoNace');
  }
  if (b.cub) {
    const stay = own && (s === 3 || age < CUB_IN || (mb.inDen && mb.asleep) || grid.weather === 'snow');
    if (stay && !(n.hunger < 0.15 && !mb.inDen)) { for (const k of Object.keys(o)) o[k] = 0; o.BearCub = 5; return; }
    b.cub = false; b.outOnce = true; leave(b); b.asleep = false; b.born = own?.cave != null ? 'cueva' : 'cavada';
    if (own) { floatText(own.x + 0.5, own.y - 0.6, 'Se asoma por primera vez', '#f0d8b0'); note(own, tick, `${fem(w, e) ? 'La osita' : 'El osito'} salió por primera vez`); count(grid, 'ositoSale'); }
  }
}

// ¿Duerme en su osera? Con frío, lluvia o en otoño, si la tiene a mano; si no, a la sombra de un árbol, como siempre.
export function bearSleepsIn(ctx, e) {
  const o = bearDen(ctx.w, ctx.grid, e), s = ctx.grid.season ?? 0;
  if (!fits(o)) return null;
  const d = far(ctx, e, o);
  return d < (s >= 2 ? 30 : ctx.grid.weather === 'rain' || ctx.clock?.isNight ? 14 : 5) ? o : null;
}
export function enterBearDen(ctx, e, id) {
  const o = denById(ctx.grid, id);
  if (!fits(o) || far(ctx, e, o) > 1.8) return null;
  if (o.cave != null && o.owner !== e && lifeStage(ctx.w, e) !== 'young') return null;   // ya es de otro oso
  enter(ctx.w.get(e, 'Brain'), o, ctx.tick);
  return o;
}

// ---------------- las tareas ----------------
export const BEAR_JOBS = {
  BearDig: {
    label: 'Buscando dónde cavar su osera',
    start(ctx, e, job) {
      const own = denById(ctx.grid, ctx.w.get(e, 'Brain').osera), t = own ?? pickSite(ctx, e);
      job.t = 0; job.sniff = 0; job.id = t?.id; job.at = t && { x: t.x, y: t.y }; job.side = ctx.rng() < 0.5 ? -1 : 1;
      job.ok = !!t && goTo(ctx, e, t.x, t.y, { maxNodes: 4000 });
      if (!job.ok) (ctx.w.get(e, 'Brain').cooldown ??= {}).BearDig = ctx.tick + 500;   // por acá no hay: camina y mira en otro lado
      job.label = own ? 'Va a seguir cavando su osera' : t?.id != null ? 'Va a revisar una osera abandonada' : 'Va a probar la tierra para su osera';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), at = job.at, s = grid.season ?? 0, she = fem(w, e);
      if (far(ctx, e, at) > 1.8) return 'FAIL';
      let o = denById(grid, job.id);
      if (job.id != null && !o) return 'FAIL';
      if (!o) {                                                            // huele, raspa y decide
        if (job.sniff++ < 70) { stand(ctx, e, at, 0.5 * job.side, 0.25); job.label = 'Huele la tierra y la prueba con la garra'; if (job.sniff % 24 === 0) burst(at.x + 0.5, at.y + 0.75, 'soil', rng); return 'RUNNING'; }
        if (digScore(ctx, e, at.x, at.y) < 0) return 'FAIL';
        if (hash(at.x, at.y, (grid.map.seed ?? 1) + 733) < ROCKY) {
          (b.denNo ??= []).push([at.x, at.y]); if (b.denNo.length > 8) b.denNo.shift();
          floatText(at.x + 0.5, at.y - 0.6, 'Acá abajo hay roca', '#d8d0c0'); count(grid, 'oseraRoca');
          return 'DONE';
        }
        let id = tick; while (denById(grid, id)) id++;
        o = { id, x: at.x, y: at.y, name: NAMES[Math.floor(hash(at.x, at.y, 57) * NAMES.length)], prog: 0, bed: 0, dmg: 0, owner: e, dug: tick, used: tick, root: !!grid.tree[(at.y - 1) * grid.w + at.x], births: 0, log: [] };
        list(grid).push(o); job.id = id; note(o, tick, `${she ? 'Una osa' : 'Un oso'} empezó a cavar`); count(grid, 'oseraEmpieza');
      }
      if (b.osera !== o.id) {
        if (o.owner != null && o.owner !== e) return 'FAIL';               // otro llegó antes
        if (o.owner == null) { o.owner = e; note(o, tick, `${she ? 'Una osa' : 'Un oso'} se quedó con ella y la arregla`); count(grid, 'oseraReusa'); }
        b.osera = o.id; b.home = [o.x, o.y];
      }
      job.t++; o.used = tick;
      const k = (s === 3 ? 0.6 : 1) * (0.8 + 0.4 * mindOf(w, e).active) / (DIG_DAYS * TPD);   // con la tierra helada cuesta más
      if (o.prog < 1) o.prog = Math.min(1, o.prog + k); else o.dmg = Math.max(0, o.dmg - k * 2);
      o.dmg = Math.max(0, o.dmg - k);
      n.energy = Math.max(0, n.energy - 0.00005);
      const c = job.t % 110, deep = o.prog > 0.5 && c < 60;                // ya cabe: cava adentro y sale empujando la tierra
      if (deep) { enter(b, o, tick); const p = w.get(e, 'Position'); p.x = o.x + 0.5; p.y = o.y + 0.7; }
      else { if (b.inDen) leave(b); const push = o.prog > 0.5 ? clamp((c - 60) / 25, 0, 1) : 0; stand(ctx, e, o, (0.45 + push * 0.35) * job.side, 0.2 + push * 0.35); }
      if (job.t % (deep ? 22 : 12) === 0) burst(o.x + 0.5 + (rng() - 0.5) * 0.7, o.y + 1, 'soil', rng);
      job.label = o.prog < 1 ? `Cava su osera (${Math.round(o.prog * 100)}%)` : 'Arregla su osera';
      if (ready(o)) {
        leave(b);
        floatText(o.x + 0.5, o.y - 0.7, o.told ? '¡Quedó como nueva!' : '¡Terminó su osera!', '#f0d8b0'); note(o, tick, `${she ? 'La osa' : 'El oso'} la terminó`); count(grid, 'oseraLista'); o.told = 1; o.news = 1;
        return 'DONE';
      }
      return n.energy < 0.2 || (n.thirst ?? 1) < 0.3 || job.t > 900 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'); leave(b);
      if (job.t > 300) (b.cooldown ??= {}).BearDig = ctx.tick + (ctx.grid.season === 3 ? 60 : 400);   // descansa las garras
    },
  },
  // Pasto y hojas secas para la cama: los rastrilla del suelo, los lleva en la boca y los mete.
  BearBed: {
    label: 'Busca pasto y hojas para su cama',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, o = denById(grid, w.get(e, 'Brain').osera);
      job.id = o?.id; job.phase = 'go'; job.t = 0; job.ok = false;
      if (!o) return;
      let best = null, bs = 0.15;
      for (let k = 0; k < 40; k++) {
        const x = o.x + Math.round((rng() - 0.5) * 14), y = o.y + Math.round((rng() - 0.5) * 12);
        if (!grid.inside(x, y) || !grid.passable(x, y) || Math.hypot(x - o.x, y - o.y) < 1.5) continue;
        const i = y * grid.w + x, s = (grid.grass[i] ?? 0) - Math.hypot(x - o.x, y - o.y) * 0.02;
        if (s > bs) { bs = s; best = [x, y]; }
      }
      job.ok = !!best && goTo(ctx, e, best[0], best[1], { maxNodes: 1500 }); job.at = best;
      if (!job.ok) (w.get(e, 'Brain').cooldown ??= {}).BearBed = ctx.tick + 900;   // está todo pelado: después prueba
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), o = denById(grid, job.id);
      if (!o) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (job.phase === 'go') {
        job.phase = 'rake'; job.label = 'Junta pasto y hojas secas para su cama';
      }
      if (job.phase === 'rake') {
        if (++job.t < 45) return 'RUNNING';
        const i = job.at[1] * grid.w + job.at[0], g = Math.min(0.5, grid.grass[i] ?? 0);
        if (g < 0.05) return 'FAIL';                                        // otro lo comió antes
        grid.grass[i] -= g; b.litter = g; job.phase = 'back'; job.label = 'Lleva pasto a su osera';
        return goTo(ctx, e, o.x, o.y, { maxNodes: 1500 }) ? 'RUNNING' : 'FAIL';
      }
      if (far(ctx, e, o) > 1.8) return 'FAIL';
      if (job.phase === 'back') { job.phase = 'in'; job.t = 0; enter(b, o, tick); job.label = 'Acomoda la cama adentro de la osera'; }
      if (++job.t < 60) return 'RUNNING';
      o.bed = Math.min(1, (o.bed ?? 0) + b.litter * 0.5); b.litter = 0; count(grid, 'oseraCama');
      if (o.bed >= 0.95) { floatText(o.x + 0.5, o.y - 0.7, 'La cama está lista', '#f0d8b0'); note(o, tick, 'Terminó la cama de pasto y hojas'); }
      if (job.t % 7 === 0) burst(o.x + 0.5, o.y + 0.8, 'dust', rng);
      return 'DONE';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.litter = 0; leave(b); },
  },
  // Echada adentro con los recién nacidos, cuando el invierno se termina y todavía no pueden salir.
  BearNurse: {
    label: 'Vuelve con sus oseznos',
    start(ctx, e, job) { const o = denById(ctx.grid, ctx.w.get(e, 'Brain').osera); job.id = o?.id; job.ok = !!o && goTo(ctx, e, o.x, o.y, { maxNodes: 4000 }); },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (!enterBearDen(ctx, e, job.id)) return 'FAIL';
      const b = ctx.w.get(e, 'Brain'); b.asleep = ctx.w.get(e, 'Needs').energy < 0.95;
      job.label = 'En la osera, dándoles calor y leche a sus oseznos';
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; leave(b); },
  },
  // El osezno que todavía no salió nunca: duerme contra la panza de la madre y mama. La leche sale de la grasa de ella.
  BearCub: {
    label: 'En la osera, con su madre',
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), o = bearDen(w, grid, e), n = w.get(e, 'Needs'), mom = momOf(w, e);
      if (!o || !b.cub || mom == null) return 'DONE';
      const p = w.get(e, 'Position'), mb = w.get(mom, 'Brain'), mn = w.get(mom, 'Needs');
      p.x = o.x + 0.5; p.y = o.y + 0.7; w.get(e, 'Mover').path.length = 0;
      enter(b, o, tick);
      const here = mb.inDen && mb.den === o.id;
      if (here && n.hunger < (job.suck ? 0.97 : 0.7) && ((mn.fat ?? 0) > 0.02 || mn.hunger > 0.12)) {
        const g = 0.004; job.suck = true; b.asleep = false;
        n.hunger = Math.min(1, n.hunger + g); n.thirst = Math.min(1, (n.thirst ?? 1) + g * 1.5);
        if ((mn.fat ?? 0) > 0.02) mn.fat -= g * 0.25; else mn.hunger -= g * 0.3;
        job.label = 'Mama, calentito contra la panza de su madre';
      } else { job.suck = false; b.asleep = true; job.label = here ? 'Duerme contra la panza de su madre' : 'Espera a su madre en la osera'; }
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; leave(b); },
  },
};

// ---------------- lo que le pasa a la osera ----------------
export function bearDenSystem(ctx, news) {
  const { w, grid, tick } = ctx, l = grid.bearDens;
  if (!l?.length || tick % 20) return;
  for (let k = l.length - 1; k >= 0; k--) {
    const o = l[k], i = o.y * grid.w + o.x, inside = insideDen(w, o.id);
    const rock = o.cave != null, wet = !grid.passable(o.x, o.y, false), lava = grid.lava?.[i] > 0;
    if (wet || lava || grid.built[i] || grid.farm?.[i] || (!rock && grid.craterAt?.[i])) {   // el agua, la lava, una obra o el cráter de una bomba: los de adentro salen
      for (const e of inside) { const b = w.get(e, 'Brain'); leave(b); b.job = null; b.asleep = false; b.hibernating = false; b.cub = false; b.outOnce = true; b.nextThink = tick; }
      if (wet) { floatText(o.x + 0.5, o.y - 0.3, '¡Se inundó la osera!', '#a8d8ff'); news?.(`Se inundó la osera ${o.name}`); }
      l.splice(k, 1); continue;
    }
    if (o.owner != null && (!w.has(o.owner, 'Health') || w.get(o.owner, 'Brain')?.osera !== o.id)) { o.owner = null; note(o, tick, 'Quedó sin dueño'); }
    if (o.say) { news?.(o.say); o.say = null; }
    if (o.news) { o.news = 0; news?.(rock ? `${fem(w, o.owner) ? 'Una osa' : 'Un oso'} eligió vivir en la ${o.name.replace(/^./, c => c.toLowerCase())}` : `${o.owner != null && fem(w, o.owner) ? 'Una osa' : 'Un oso'} terminó de cavar su osera`); }
    if (inside.length) { o.used = tick; continue; }
    if (rock) { if (o.owner == null) o.bed = Math.max(0, (o.bed ?? 0) - 0.05 * 20 / TPD); continue; }   // la piedra no se hunde; la cama vieja se va pudriendo
    // El techo cede con la lluvia; sin nadie que la arregle, se hunde del todo. La cama se pudre.
    const rate = (grid.weather === 'rain' ? 0.12 : 0.03) * (o.owner == null ? 2.5 : 1) * (o.root ? 0.6 : 1) * 20 / TPD;
    if (tick - o.used > TPD * 1.5) { o.dmg = Math.min(1, (o.dmg ?? 0) + rate); o.bed = Math.max(0, (o.bed ?? 0) - rate); }
    if (o.dmg >= 1 && tick - o.used > 3 * TPD) { if (o.owner != null) w.get(o.owner, 'Brain').osera = null; l.splice(k, 1); }
  }
}

// ---------------- lo que piensa, la ficha ----------------
export function bearDenThought(w, grid, e) {
  if (!isBear(w, e)) return '';
  const b = w.get(e, 'Brain'), j = b.job, she = fem(w, e);
  const own = denById(grid, b.osera), ct = caveThought(w, grid, e);
  if (ct) return ct;
  if (b.hibernating) return b.inDen && own?.cave != null ? 'Zzz... afuera nieva y acá, en mi cueva, no entra el frío. Hasta la primavera.' : b.inDen ? 'Zzz... afuera nieva y acá abajo, en mi osera, no se siente. Hasta la primavera.' : 'Zzz... no llegué a cavarme una osera: paso el invierno hecho un ovillo al pie de un árbol.'.replace('hecho', she ? 'hecha' : 'hecho');
  switch (j?.type) {
    case 'BearDig': return j.sniff > 0 && j.id == null ? '¿Será blanda esta tierra? Pruebo con la garra antes de ponerme a cavar.' : b.osera == null ? 'Busco una ladera seca o unas raíces grandes: ahí me voy a hacer la osera.'
      : w.has(e, 'Pregnancy') ? 'Cavo para mí y para los que vienen: tiene que estar lista antes de la nieve.' : grid.season === 3 ? 'Ya nieva y no tengo dónde dormir: la tierra está dura, pero sigo.' : 'Cavo mi osera: honda, justa para mi cuerpo, así guarda el calor.';
    case 'BearBed': return 'Junto pasto seco: con una buena cama no me llega el frío del suelo.';
    case 'BearNurse': return 'Todavía son muy chiquitos para salir. Me quedo con ellos.';
    case 'BearCub': return b.asleep ? 'Zzz... calentito contra mamá.' : 'Leche.';
    case 'Hibernate': return own?.cave != null ? 'Hace frío: me voy a mi cueva a dormir hasta la primavera.' : own ? 'Hace frío: me voy a mi osera a dormir hasta la primavera.' : 'Hace frío y no tengo osera: busco reparo para dormir el invierno.';
    default: return '';
  }
}
export function bearDenText(w, grid, e) {
  if (!isBear(w, e)) return '';
  const o = bearDen(w, grid, e), b = w.get(e, 'Brain');
  if (b.cub) return 'Nació en la osera y todavía no salió nunca';
  if (o?.cave != null) return `${o.owner !== e ? 'Duerme con su madre en' : 'Eligió vivir en'} la ${o.name.replace(/^./, c => c.toLowerCase())}${o.bed > 0.9 ? ', con cama de pasto y hojas' : ''}${o.births ? ` · ahí nacieron ${o.births} ${o.births === 1 ? 'cría' : 'crías'}` : ''}`;
  if (!o && b.caveNo && caveNoText(w, grid, e)) return `Todavía no tiene osera. ${caveNoText(w, grid, e)}`;
  if (!o) return b.denNo?.length ? 'Todavía no tiene osera: probó un lugar y abajo había roca' : 'Todavía no se cavó una osera';
  if (o.owner !== e) return `Duerme en la osera de su madre, ${o.name}`;
  return !isDone(o) ? `Está cavando su osera ${o.name} (${Math.round(o.prog * 100)}%)` : `Se cavó su osera ${o.name}${o.bed > 0.9 ? ', con cama de pasto y hojas' : ''}${o.births ? ` · ahí nacieron ${o.births} ${o.births === 1 ? 'cría' : 'crías'}` : ''}`;
}
export function bearDenAct(w, grid, o) {
  const ins = insideDen(w, o.id), kids = ins.filter(e => w.get(e, 'Brain').cub).length, big = ins.filter(e => !w.get(e, 'Brain').cub);
  const zz = big.some(e => w.get(e, 'Brain').hibernating), digging = big.some(e => w.get(e, 'Brain').job?.type === 'BearDig');
  if (digging) return `Hay un oso cavando adentro (${Math.round(o.prog * 100)}%)`;
  const bits = [big.length && `${big.length === 1 ? fem(w, big[0]) ? 'una osa' : 'un oso' : `${big.length} osos`} ${zz ? 'hibernando' : 'durmiendo'}`, kids && `${kids === 1 ? 'un osezno' : `${kids} oseznos`}`].filter(Boolean);
  if (bits.length) return `Adentro: ${bits.join(' y ')}`;
  return !isDone(o) ? `A medio cavar (${Math.round(o.prog * 100)}%)` : o.dmg > 0.6 ? 'Se está hundiendo' : o.owner == null ? 'Abandonada' : 'Vacía ahora';
}
export function bearDenCard(w, grid, o, tick, nameOf) {
  const day = t => Math.floor(tick / TPD) - Math.floor(t / TPD), when = t => day(t) <= 0 ? 'hoy' : day(t) === 1 ? 'ayer' : `hace ${day(t)} días`;
  const body = `<p>${o.root ? 'Un oso la cavó abajo de las raíces de un árbol, que le sostienen el techo.' : 'Un oso la cavó con las garras en la ladera.'} Adentro hay una cámara justa para su cuerpo${o.bed > 0.05 ? ', con una cama de pasto y hojas secas' : ''}. Ahí pasa el invierno.</p>`
    + (o.owner != null && w.has(o.owner, 'Health') ? `<p class="why">De quién es: ${nameOf(o.owner).replace(/^Os/, 'un$&').replace('unOsa', 'una osa').replace('unOso', 'un oso')}.</p>` : '')
    + troubleText(o, tick)
    + (o.log?.length ? `<p class="why">Lo que pasó: ${o.log.slice(0, 5).map(x => `${when(x.t)}, ${x.txt[0].toLowerCase()}${x.txt.slice(1)}`).join('; ')}.</p>` : '');
  return { title: `Osera ${o.name}`, act: bearDenAct(w, grid, o), body, bars: [['Cavada', clamp(o.prog, 0, 1), '#b08a5a'], ['Cama', o.bed ?? 0, '#d8b860'], ['Techo', 1 - (o.dmg ?? 0), '#8ac060']] };
}
export const bearDenAt = (grid, x, y, r = 1.2) => {
  let best = null, bd = r;
  for (const o of grid.bearDens ?? []) { if (o.cave != null) continue; const d = Math.hypot(o.x + 0.5 - x, o.y + 0.35 - y); if (d < bd) { bd = d; best = o; } }
  return best;
};

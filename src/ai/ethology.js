// Lo propio de cada especie: conductas que en la naturaleza hace ese animal y no otro. Acá está cuándo le dan ganas a cada
// uno (según su cuerpo, su carácter, la hora y lo que ve); cómo las hace está en ai/jobs/ethology-jobs.js.
// · Lobo y zorro: el que viene comido les devuelve comida a los cachorros que piden (sale de su propia panza). En los lobos
//   lo hacen todos los de la manada, y una parte va para la madre que cría. (USGS: Regurgitative food transfer among wild wolves)
// · Zorro: a los ratones los caza de oído. Se queda duro escuchando y salta alto para caerles encima.
// · Oso: se para en dos patas y se rasca el lomo contra un árbol. Los machos mucho más, y en la época de celo todavía más:
//   el olor que queda ahí les cuenta a los otros osos quién anda. (PMC5628802)
// · Jabalí y cerdo: se rascan contra un tronco después del barro. La hembra por parir se aparta y arma un nido de pasto.
// · Vaca: lame a sus amigas. Las dos se calman, y la lamida muchas veces la devuelve. (PMC7417353)
// · Cabra: se para en dos patas para comer las hojas de las ramas. El ciervo ramonea las que alcanza; la vaca, la oveja y el conejo, cuando el pasto está corto (ai/forage.js).
// · Cierva y cabra: la cría recién nacida no anda con la madre. Queda echada e inmóvil entre el pasto, casi sin olor, y la
//   madre pasta aparte y vuelve varias veces por día a darle de mamar. (Virginia DWR, Merck)
// · Oveja: reconoce caras, también de personas: le teme a la que cazó a una de las suyas. (Nature 35102669)
// · Gallo: canta antes de que amanezca, primero el que manda (srep11683), y llama a las gallinas cuando encuentra comida.
// · Gallina: se baña en tierra. · Conejo: pega saltos de contento. · Conejo y ratón: se lavan la cara y las orejas.
// · Serpiente: de mañana, o si tiene frío, se estira al sol; caliente es más rápida y digiere mejor (world/cold-blood.js).
import { kinds } from '../core/kinds.js';
import { easeText } from './at-ease.js';
import { SPECIES } from '../data/species.js';
import { isSnake } from '../data/snake-kinds.js?v=949';
import { goingHome, dislike } from '../world/habitat.js';
import { isCold, warmOf } from '../world/cold-blood.js?v=949';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, dangerAt } from './mind.js';
import { PLANT_FOOD } from './forage.js';
import { groupOf, rankOf, kin } from './herd.js';
import { threatNear } from './senses.js';
import { stressOf } from './vitality.js';
import { bugToPeck } from '../world/insects.js';

const TPD = TICKS_PER_DAY;
export const memoOf = b => (b.eth ??= {});                          // lo que cada uno lleva anotado de estas cosas (se guarda con la partida)
export const count = (grid, k) => { const c = (grid.eth ??= {}); c[k] = (c[k] ?? 0) + 1; };   // cuántas veces pasó cada cosa en la isla

// ---- la cría escondida ----
const HIDE_DAYS = { lion: 1.3, otter: 2.5, deer: 2, goat: 1, boar: 1.2, pig: 1.2, cerdoli: 1.2};         // el cervato, unos días; el cabrito, uno; los jabatos, en el nido
export const hidingYoung = (w, e) => {
  const d = HIDE_DAYS[w.get(e, 'Species')?.id];
  if (!d || w.has(e, 'Livestock') || w.get(e, 'Brain')?.kit || !((w.get(e, 'Age')?.ticks ?? 1e9) < d * TPD)) return false;
  const m = w.get(e, 'Family')?.mother;
  return m != null && w.has(m, 'Health') && ((HIDE_DAYS[w.get(e, 'Species').id] && !SPECIES[w.get(e, 'Species').id].wallows) || !!w.get(m, 'Brain')?.farrow);
};
// ---- la que anda al lado de su madre desde que nace (elefante, vaca, alce, oveja) ----
// El recién nacido duerme mucho: si la madre se fue a comer lejos, vuelve por él (hacen lo mismo las que escondían a la
// suya, cuando ya la sacaron del escondite).
const WALKERS = new Set(['gorilla', 'elephant', 'cow', 'moose', 'unicorn', 'sheep', 'goat', 'deer', 'boar', 'pig', 'cerdoli']), CLOSE_DAYS = 2.5;
export function straggler(w, e, r = 0) {
  // Entre los grandes, no entre todos los que tienen madre (los bichos también). Con dos a la misma distancia importa el orden, y ahí se recorren como siempre.
  const F = w.stores.get('Family'), look = L => {
    let best = null, bd = r;
    for (const o of L) {
      if (F.get(o)?.mother !== e || w.get(o, 'Age').ticks > CLOSE_DAYS * TPD || hidingYoung(w, o)) continue;
      const d = dist(w, e, o);
      if (d > bd) { bd = d; best = o; } else if (d === bd && best != null) same = true;
    }
    return best;
  };
  if (!F) return null; let same = false;
  const best = look(kinds(w, 'todos', () => true, 'Family', 'Health', 'Age')); return same ? look(w.query('Family', 'Species', 'Health', 'Age')) : best;
}
// Echada y quieta en su escondite: no se la ve ni se la huele casi (ai/senses.js, ai/smell.js).
export const lyingLow = (w, e) => w.get(e, 'Brain')?.job?.type === 'LieLow' && !!w.get(e, 'Brain').job.down;
export function hiddenKids(w, e) {
  const out = [];
  for (const o of w.query('Family', 'Species', 'Health')) if (w.get(o, 'Family').mother === e && hidingYoung(w, o)) out.push(o);
  return out;
}
const dist = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };

// ---- caras (el ganado) ----
// Cada animal del corral conoce a las personas una por una: f.v de -1 (le escapa) a 1 (confía). Sube cuando esa persona le da de comer o de tomar
// y, más despacio y hasta ahí nomás, cuando la huele seguido y no pasa nada; baja si lo lastima o mata a otro delante de él. El nervioso tarda más.
// (Las ovejas sueltas también reconocen al que caza. Para sumar otros animales libres alcanza con que `knowsFaces` los deje pasar.)
export const KNOWN = 0.25, KEEPER = 0.3;                                 // desde cuánto ya no es un peligro, y desde cuánto es quien lo cuida
const knowsFaces = (w, e) => w.has(e, 'Brain') && (w.has(e, 'Livestock') || w.get(e, 'Species')?.id === 'sheep');
const learnK = (w, e) => (1.3 - 0.6 * (mindOf(w, e)?.nervous ?? 0.5)) * (w.get(e, 'Species').id === 'sheep' ? 0.8 : 0.6);   // la oveja es la que mejor recuerda caras
// Le hicieron daño a una de las suyas (o a ella) delante de sus ojos: esa persona, no todas.
export function sawHarm(w, person, prey, tick) {
  if (!knowsFaces(w, prey)) return;
  const q = w.get(prey, 'Position'), near = !w.has(prey, 'Livestock') ? groupOf(w, prey, 9)
    : [...w.query('Livestock', 'Brain', 'Position')].filter(o => { const p = w.get(o, 'Position'); return o !== prey && Math.hypot(p.x - q.x, p.y - q.y) < 7; });   // en el corral, los que estaban cerca, sean de la especie que sean
  for (const o of [prey, ...near]) {
    const b = w.get(o, 'Brain');
    if (!b || !w.has(o, 'Health') || !knowsFaces(w, o) || (b.asleep && o !== prey)) continue;
    face(b, person, o === prey ? -0.9 : -0.6, tick);
  }
}
export function sawCare(w, person, e, tick, k = 0.12) { if (knowsFaces(w, e)) face(w.get(e, 'Brain'), person, k * learnK(w, e), tick); }
// Le llenaron el bebedero o el comedero: lo ven los que están despiertos y cerca, en ese corral.
export function penCare(w, grid, person, x, y, tick, k) {
  const pen = grid.pen?.[Math.floor(y) * grid.w + Math.floor(x)]; if (!(pen >= 0)) return;
  for (const o of w.query('Livestock', 'Brain', 'Position')) {
    const p = w.get(o, 'Position'); if (Math.hypot(p.x - x, p.y - y) > 6 || w.get(o, 'Brain').asleep || grid.pen[Math.floor(p.y) * grid.w + Math.floor(p.x)] !== pen) continue;
    sawCare(w, person, o, tick, k);
  }
}
// La olió otra vez y no pasó nada: se acostumbra, pero de ahí a confiar falta que lo cuide.
export function smeltAgain(w, e, person, tick) { const b = w.get(e, 'Brain'), v = faceOf(b, person); if (v < 0) face(b, person, 0.003 * learnK(w, e), tick);   // al que lo lastimó le afloja muy de a poco, en días
  else if (v < KNOWN + 0.02) face(b, person, 0.014 * learnK(w, e), tick); }
// Le pegó.
export function hurtFace(w, e, person, tick) { if (knowsFaces(w, e)) face(w.get(e, 'Brain'), person, -0.5, tick); }
// Al que lo cuida, si lo ve cerca, se le arrima: dónde está, o null (ai/kith.js lo usa como a un amigo).
export function keeperNear(w, e) {
  const b = w.get(e, 'Brain'), F = b?.eth?.faces; if (!F || !w.has(e, 'Livestock')) return null;
  const p = w.get(e, 'Position'); let best = null;
  for (const k in F) { const v = F[k].v; if (v < KEEPER || v <= (best?.v ?? 0) || !w.has(+k, 'Person')) continue; const q = w.get(+k, 'Position'); if (q && Math.hypot(q.x - p.x, q.y - p.y) < 7) best = { e: +k, v, x: q.x, y: q.y, now: true, keeper: true }; }
  return best;
}
function face(b, person, v, tick) {
  const F = (memoOf(b).faces ??= {}), f = (F[person] ??= { v: 0 });
  f.v = Math.max(-1, Math.min(1, Math.round((f.v + v) * 1000) / 1000)); f.at = tick;
  const ks = Object.keys(F); if (ks.length > 14) { let out = null; for (const k of ks) if (+k !== person && (out == null || Math.abs(F[k].v) < Math.abs(F[out].v))) out = k; delete F[out]; }   // de las que menos le importan se olvida
}
export const faceOf = (b, person) => b?.eth?.faces?.[person]?.v ?? 0;

// ---- árboles donde se rascan los osos ----
export const rubAt = (grid, i) => (grid.rubs ?? []).find(r => r.i === i) ?? null;

// Las hojas que quedan en el árbol i hoy: la misma cuenta que gastan los monos (world/monkeys.js).
const LEAVES = 0.45;
export function leavesLeft(grid, i, tick) {
  const day = Math.floor(tick / TPD), B = grid.browse?.day === day ? grid.browse : (grid.browse = { day, m: new Map() });
  return LEAVES - (B.m.get(i) ?? 0);
}
export function takeLeaves(grid, i, tick, n) {
  if (leavesLeft(grid, i, tick) < n) return false;
  grid.browse.m.set(i, (grid.browse.m.get(i) ?? 0) + n);
  return true;
}
// La planta con hojas para este animal: árboles y matas, según lo que come (ai/forage.js: leaf). Con hambre, más lejos.
export function leafBy(ctx, e) {
  const { w, grid, tick } = ctx, id = w.get(e, 'Species').id, kind = PLANT_FOOD[id]?.leaf; if (!kind) return -1;
  const p = w.get(e, 'Position'), b = w.get(e, 'Brain'), x = Math.floor(p.x), y = Math.floor(p.y), h = w.get(e, 'Needs').hunger, no = b.noFruit;
  return treeBy(grid, x, y, h < 0.35 ? 16 : h < 0.55 ? 11 : 6, (i, tx, ty) => leavesLeft(grid, i, tick) > 0.12 && !(no && no.i === i && tick < no.until) && dangerAt(b, tx, ty, tick) < 0.5 && dislike(grid, id, x, y, tx, ty, b.likes) < 0.3,
    i => (kind === 'both' && !!grid.tree[i]) || !!grid.bush[i]);
}
export function treeBy(grid, x, y, r, ok, plant = i => !!grid.tree[i]) {
  let best = -1, bd = r + 0.5;
  const R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx, d = Math.hypot(dx, dy);
    if (!plant(i) || grid.fire?.[i] || d >= bd || !ok(i, tx, ty)) continue;
    bd = d; best = i;
  }
  return best;
}

// Se fija cada tanto, no en cada pensamiento: buscar alrededor cuesta.
const seen = new WeakMap();
function lookEvery(b, key, tick, every, fn) {
  let m = seen.get(b); if (!m) seen.set(b, m = {});
  const c = m[key];
  if (c && tick < c.at + every && tick >= c.at) return c.v;
  const v = fn(); m[key] = { at: tick, v };
  return v;
}

// Las ganas (desde ai/utility.js, después de las de siempre). o: el puntaje de cada tarea.
export function ethologyScores(ctx, e, o) {
  const { w, tick, grid } = ctx, id = w.get(e, 'Species').id, sp = SPECIES[id], b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b);
  const job = b.job?.type, stage = lifeStage(w, e), hour = ctx.clock.hour, male = w.get(e, 'Sex')?.sex === 'M';
  const penned = !!w.get(e, 'Livestock')?.penned, wild = !w.has(e, 'Livestock'), p = w.get(e, 'Position'), mind = mindOf(w, e);
  const wet = grid.weather === 'rain' || grid.weather === 'snow';

  // ---- la cría que se queda escondida ----
  if (hidingYoung(w, e) && !(o.FleeFire > 0)) {
    const mom = w.get(e, 'Family').mother, md = dist(w, e, mom), low = lyingLow(w, e);
    if (n.hunger > 0.3 && (n.thirst ?? 1) > 0.2) {
      if (md < 2.6 && n.hunger < (job === 'Nurse' ? 0.97 : 0.9)) { o.LieLow = 0.5; o.Nurse = 1.3; }   // vino la madre: a mamar
      else {
        o.LieLow = 1.1; o.Nurse = 0;
        const t = low && o.Flee > 0 ? threatNear(w, e) : null;       // lo que mejor lo salva es no moverse; corre recién si lo pisan
        if (low && (!t || t.d > 1.4)) { o.Flee = 0; o.Alert = 0; }
      }
      o.Follow = 0; o.Regroup = 0; o.Play = 0; o.Investigate = 0; o.Graze = 0; o.Loaf = 0; o.Shelter = 0; o.Sleep = o.Sleep > 1.6 ? o.Sleep : 0; o.Drink = 0;
    }
    return;
  }
  if (o.Flee > 0 || o.FleeFire > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9 || o.Alert > 1) return;

  // ---- la madre que dejó a su cría escondida ----
  if (!male && stage !== 'young' && HIDE_DAYS[id] && wild) {
    const kids = lookEvery(b, 'kids', tick, 60, () => hiddenKids(w, e)).filter(k => w.has(k, 'Health'));
    if (kids.length) {
      let far = 0, hungry = 1;
      for (const k of kids) { far = Math.max(far, dist(w, e, k)); hungry = Math.min(hungry, w.get(k, 'Needs').hunger); }
      const due = hungry < 0.72 || tick - (M.visit ?? 0) > 0.23 * TPD;   // cuatro o cinco veces por día
      o.VisitKid = n.hunger < 0.12 || (n.thirst ?? 1) < 0.1 ? 0 : job === 'VisitKid' ? 1 : due ? 0.95 : far > 15 ? 0.8 : 0;
      if (far > 11) o.Regroup = 0;                                   // no se va con el resto y la deja sola
    }
  }
  // ---- el recién nacido que quedó atrás ----
  if (!male && stage !== 'young' && WALKERS.has(id) && !penned && tick >= (M.fetch ?? 0)) {
    if (job === 'FetchKid' || lookEvery(b, 'behind', tick, 40, () => straggler(w, e, 7)) != null) o.FetchKid = n.hunger < 0.12 || (n.thirst ?? 1) < 0.12 ? 0 : job === 'FetchKid' ? 1.05 : 0.92;
    if (o.FetchKid) o.Regroup = 0;
  }
  // ---- por parir: el nido (jabalina y chancha) ----
  if ((id === 'boar' || id === 'pig' || id === 'cerdoli') && wild && w.has(e, 'Pregnancy')) {
    const left = w.get(e, 'Pregnancy').dueAt - tick;
    if (left < TPD) {
      o.NestBuild = n.hunger > 0.25 && (n.thirst ?? 1) > 0.25 ? (left < 0.08 * TPD ? 1.7 : job === 'NestBuild' ? 1.1 : 0.95) : 0;   // con los dolores, deja todo y vuelve al nido
      if (o.NestBuild) { o.Regroup = 0; o.Follow = 0; }
    }
  } else if (b.farrow && !w.has(e, 'Pregnancy') && !hiddenKids(w, e).length) b.farrow = null;

  if (b.lure && tick < b.lure.until && n.hunger < 0.9 && !(M.fooled >= 3)) o.Lured = 1.7;   // una pata con un ala caída: ¡presa fácil! (ai/critter-ethology.js)

  // ---- dar de comer a los cachorros ----
  if ((id === 'wolf' || id === 'fox') && wild && stage !== 'young' && n.hunger > 0.6 && tick >= (M.fed ?? 0)) {
    const k = lookEvery(b, 'pups', tick, 40, () => begging(w, e, id));
    o.FeedPups = job === 'FeedPups' ? 1.2 : k != null ? 1.05 : 0;
  }

  const calm = !b.aware && n.hunger > 0.5 && (n.thirst ?? 1) > 0.45 && n.energy > 0.25 && !o.Convalesce, day = hour >= 7 && hour < 18.5;
  const due = k => tick >= (M[k] ?? 0);
  const px = Math.floor(p.x), py = Math.floor(p.y);
  switch (id) {
    case 'bear': {                                                   // rascarse el lomo contra un árbol
      if (stage === 'young' || !calm || !due('rub')) break;
      if (lookEvery(b, 'tree', tick, 200, () => treeBy(grid, px, py, 9, () => true)) >= 0) o.Rub = job === 'Rub' ? 0.8 : 0.42 + (male ? 0.12 : 0);
      break;
    }
    case 'boar': case 'pig': case 'cerdoli':                                         // con el barro seco encima, contra un tronco
      if (!penned && calm && (b.mudUntil ?? 0) > tick && due('rub') && lookEvery(b, 'tree', tick, 200, () => treeBy(grid, px, py, 9, () => true)) >= 0) o.Rub = job === 'Rub' ? 0.7 : 0.45;
      break;
    case 'cow': {
      if (stage === 'young' || !calm || !due('lick')) break;
      const owe = M.owe && tick < M.owe.until && w.has(M.owe.e, 'Health') ? M.owe.e : null;
      const f = owe ?? lookEvery(b, 'pal', tick, 80, () => palNear(w, e, M));
      if (f != null) o.Lick = job === 'Lick' ? 0.75 : owe != null ? 0.6 : 0.24 + 0.2 * mind.social + 0.1 * Math.min(1, w.get(e, 'Age').ticks / w.get(e, 'Age').max);   // las mayores lamen más
      break;
    }
    case 'goat': case 'deer': case 'cow': case 'sheep': case 'rabbit': {
      if (n.hunger >= (job === 'Browse' ? 0.96 : 0.86) || stage === 'young') break;
      const t = penned ? -1 : lookEvery(b, 'leaf', tick, 60, () => leafBy(ctx, e)), g = grid.grass[py * grid.w + px] ?? 0;
      // la cabra las prefiere al pasto; los demás, sobre todo cuando el pasto está ralo o comido
      if (t >= 0 || job === 'Browse') o.Browse = (1 - n.hunger) ** 2 * 1.6 + 0.2 + (id === 'goat' ? 0.1 : id === 'deer' ? -0.02 : -0.1) + (g < 0.35 ? (id === 'goat' || id === 'deer' ? 0.1 : 0.14) : 0);
      break;
    }
    case 'chicken': {
      if (stage !== 'young' && male && hour >= 4.6 && hour < 6.6 && M.crow !== ctx.clock.day && n.hunger > 0.1) {   // antes que nadie canta el que manda; los demás esperan
        const boss = lookEvery(b, 'boss', tick, 20, () => { let r = null, br = rankOf(w, e); for (const q of groupOf(w, e, 14)) if (w.get(q, 'Sex')?.sex === 'M' && lifeStage(w, q) !== 'young' && memoOf(w.get(q, 'Brain')).crow !== ctx.clock.day && rankOf(w, q) > br) { br = rankOf(w, q); r = q; } return r; });
        if (boss == null || hour > 6) o.Crow = 3.2;
      }
      if (job === 'Crow') o.Crow = 3.2;
      if (!day || wet || !calm) break;
      if (hour >= 10 && hour < 16.5) {                               // se baña en tierra cada par de días; si ve a otra, se contagia
        const pal = lookEvery(b, 'bath', tick, 60, () => groupOf(w, e, 5).some(q => w.get(q, 'Brain').job?.type === 'DustBath'));
        if (job === 'DustBath' || due('dust') || (pal && tick >= (M.dust ?? 0) - 1.2 * TPD)) o.DustBath = job === 'DustBath' ? 0.8 : pal ? 0.6 : 0.45;
      }
      if (male && stage !== 'young' && !penned && due('tid')) {      // encontró comida buena: llama a las gallinas
        const f = lookEvery(b, 'find', tick, 80, () => goodBite(ctx, e, px, py));
        if (f || job === 'Tidbit') o.Tidbit = job === 'Tidbit' ? 0.9 : 0.55;
      }
      break;
    }
    case 'snake': case 'cobra': case 'viper': case 'boa':
      // Primero, entrar en calor: la culebra y la cobra, todas las mañanas; la víbora y la boa, que viven de noche, solo si se enfriaron.
      if (!wet && hour >= 6.8 && hour < 17 && tick > (b.noSun ?? 0) && !goingHome(b) && n.hunger > 0.12 && (n.thirst ?? 1) > 0.2
        && (job === 'Bask' ? warmOf(b) < 0.85 : isCold(b) || (hour < 11 && (id === 'snake' || id === 'cobra') && warmOf(b) < 0.7))) o.Bask = job === 'Bask' ? 1.4 : 1.25;
      break;
    case 'rabbit': case 'mouse':
      if (!calm || b.inDen) break;
      if (due('wash')) o.Wash = job === 'Wash' ? 0.6 : 0.3 + 0.1 * (1 - mind.active);
      if (id === 'rabbit' && n.hunger > 0.7 && stressOf(w, e) < 0.25 && due('binky')) o.Binky = job === 'Binky' ? 0.7 : 0.2 + 0.3 * mind.active + (stage === 'young' ? 0.12 : 0);
      break;
  }
}
// ¿Quién le pide comida? Los cachorros con hambre de su manada (el zorro, los de su familia) y la madre que está criando.
function begging(w, e, id) {
  let best = null, bs = 0;
  for (const o of groupOf(w, e, 22)) {
    if (!w.has(o, 'Health')) continue;
    const h = w.get(o, 'Needs').hunger, young = lifeStage(w, o) === 'young';
    if (id === 'fox' && !kin(w, e, o)) continue;
    if (!young && !(id === 'wolf' && h < 0.35 && w.get(o, 'Sex')?.sex === 'F' && nursing(w, o))) continue;
    if (h > (young ? 0.6 : 0.35) || w.get(o, 'Brain').inDen) continue;
    const s = (1 - h) * (young ? 1 : 0.6) - dist(w, e, o) * 0.01;
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
function nursing(w, m) { for (const o of w.query('Family', 'Species', 'Health')) if (w.get(o, 'Family').mother === m && lifeStage(w, o) === 'young') return true; return false; }
// La vaca elige: la que la lamió, la de siempre, la de su edad.
function palNear(w, e, M) {
  let best = null, bs = 0.1;
  const age = w.get(e, 'Age').ticks / w.get(e, 'Age').max;
  for (const o of groupOf(w, e, 8)) {
    const ob = w.get(o, 'Brain');
    if (lifeStage(w, o) === 'young' || ob.asleep || ob.aware || ob.job?.type === 'Flee' || ob.job?.type === 'Lick' || !w.has(o, 'Health')) continue;
    const s = 0.4 + (M.pals?.[o]?.v ?? 0) + (kin(w, e, o) ? 0.2 : 0) - Math.abs(age - w.get(o, 'Age').ticks / w.get(o, 'Age').max) * 0.6 - dist(w, e, o) * 0.03;
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}
export function bondPal(b, o, v, tick) {
  const P = (memoOf(b).pals ??= {}), q = (P[o] ??= { v: 0, n: 0 });
  q.v = Math.min(1, Math.round((q.v + v) * 100) / 100); q.n++; q.at = tick;
  const ks = Object.keys(P); if (ks.length > 6) { let lo = ks[0]; for (const k of ks) if (P[k].v < P[lo].v) lo = k; delete P[lo]; }
}
// Un lugar con comida buena a pocos pasos y gallinas que tengan hambre cerca.
function goodBite(ctx, e, x, y) {
  const { w, grid } = ctx, hens = groupOf(w, e, 9).filter(o => w.get(o, 'Needs').hunger < 0.85 && (w.get(o, 'Sex')?.sex === 'F' || lifeStage(w, o) === 'young') && !w.get(o, 'Brain').asleep && !w.get(o, 'Brain').nest);
  if (!hens.length) return null;
  const bug = bugToPeck(grid, x + 0.5, y + 0.5, 4);
  if (bug) return { x: Math.floor(bug.x), y: Math.floor(bug.y), bug: true };
  let best = null, bs = 0.6;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    if (!grid.passable(x + dx, y + dy, false)) continue;
    const g = grid.grass[(y + dy) * grid.w + x + dx] - Math.hypot(dx, dy) * 0.02;
    if (g > bs) { bs = g; best = { x: x + dx, y: y + dy }; }
  }
  return best;
}
export const findBite = goodBite;

// La serpiente entibiada anda más rápido, y la que tiene frío, a la mitad (world/cold-blood.js). Los demás, igual que siempre.
export const warmth = b => (b?.warm == null ? 1 : 0.5 + 0.62 * b.warm);

const a_ = (f, m, h) => f ? h : m;
const M_ = (w, e) => memoOf(w.get(e, 'Brain'));
// ---- en palabras ----
// Lo que piensa mientras hace lo suyo (ai/inner.js: thoughtE).
export function ethologyThought(w, e, tick, fem) {
  const b = w.get(e, 'Brain'), j = b.job, id = w.get(e, 'Species').id, a = (m, f) => fem ? f : m;
  switch (j?.type) {
    case 'LieLow': return !j.down ? 'Mamá me dejó acá: busco dónde echarme.' : w.get(e, 'Needs').hunger < 0.6 ? 'Tengo hambre, pero no me muevo ni hago ruido: mamá ya va a volver.'
      : id === 'boar' || id === 'pig' || id === 'cerdoli' ? 'Me quedo en el nido, calentito con mis hermanos.' : 'Me quedo echadito, sin moverme: así nadie me ve ni me huele. Mamá vuelve sola.';
    case 'FetchKid': return 'Mi cría quedó atrás: es muy chica para andar sola. Vuelvo con ella.';
    case 'VisitKid': return j.near ? 'Acá estoy: le doy de mamar y después me voy a pastar lejos, para no llamar la atención sobre el escondite.' : 'Dejé a mi cría escondida: ya es hora de volver a darle de mamar.';
    case 'NestBuild': return j.lying ? 'El nido está listo. Me echo a esperar que nazcan.' : 'Falta poco para parir: me aparto de los demás y junto pasto para el nido.';
    case 'FeedPups': return j.near ? 'Comí por los dos: le devuelvo parte de lo que traigo en la panza.' : 'Vengo con la panza llena y los chicos piden: les llevo comida.';
    case 'Rub': return id === 'bear' ? (j.rival ? 'Este árbol huele a otro oso. Me rasco fuerte encima: que sepa que ando yo.' : 'Me rasco bien el lomo contra el árbol: queda mi olor y todos saben que ando por acá.') : 'El barro ya se secó: me rasco contra el tronco y se van los bichos.';
    case 'Lick': return j.back ? 'Ella me lamió recién: ahora me toca a mí.' : 'Voy a lamer a mi amiga: a las dos nos tranquiliza.';
    case 'Browse': return id === 'goat' ? 'Esas hojas de arriba son las más ricas: me paro en dos patas y las alcanzo.' : id === 'rabbit' ? 'Mordisqueo los brotes de la mata.' : id === 'sheep' ? 'Las hojas de esta mata también son ricas.' : id === 'cow' ? 'Acá el pasto está corto: como hojas.' : 'Como las hojas tiernas de las ramas bajas.';
    case 'DustBath': return 'Me doy un baño de tierra: saca los piojos y deja las plumas lindas.';
    case 'Crow': return j.first ? '¡Kikirikí! Acá mando yo: canto primero.' : '¡Kikirikí! Ya cantó el que manda: ahora yo.';
    case 'Tidbit': return j.came ? 'Vinieron: que coman ellas primero.' : '¡Encontré comida buena! Llamo a las gallinas y las espero.';
    case 'Bask': return j.down ? `Me estiro al sol: hasta que no entro en calor soy ${a('lento', 'lenta')} y digiero mal.` : 'Amanecí con el cuerpo frío: busco un lugar al sol.';
    case 'Lured': return M_(w, e).fooled ? 'Esa pata va arrastrando un ala... la otra vez era mentira, pero esta parece de verdad.' : 'Esa pata tiene un ala rota: ¡presa fácil!';
    case 'Wash': return 'Me lavo la cara y las orejas.';
    case 'Binky': return '¡Qué bien me siento! Salto porque sí.';
  }
  if (id === 'fox' && j?.type === 'Hunt' && j.listen) return 'Lo oigo moverse abajo del pasto... quieto... quieto... ¡ahora!';
  return '';
}
// Para la ficha: a quién quiere, a quién reconoce.
export function ethologyText(w, e, tick) {
  const b = w.get(e, 'Brain'), M = b?.eth, id = w.get(e, 'Species').id, fem = w.get(e, 'Sex')?.sex === 'F', out = [];
  if (hidingYoung(w, e)) out.push('Es de recién nacid' + (fem ? 'a' : 'o') + ' que se esconde: la madre anda aparte y vuelve a darle de mamar.');
  if (b?.ease) { const t = easeText(w, e, tick); if (t) out.push(t); }
  if (!M) return out.join(' ');
  for (const [k, f] of Object.entries(M.faces ?? {})) {
    if (Math.abs(f.v) < 0.3 || !w.has(+k, 'Person') || !w.has(+k, 'Health')) continue;
    out.push(f.v < 0 ? `Reconoce la cara de ${w.get(+k, 'Person').name}: ${w.has(e, 'Livestock') ? `le hizo daño, a ${a_(fem, 'él', 'ella')} o a otro,` : 'vio que cazaba'} y le escapa.` : `Reconoce a ${w.get(+k, 'Person').name}, que ${a_(fem, 'lo', 'la')} cuida: a su lado está ${a_(fem, 'tranquilo', 'tranquila')}.`);
  }
  if (M.fedN) out.push(`Les dio de comer a los cachorros ${M.fedN === 1 ? 'una vez' : `${M.fedN} veces`}.`);
  if (id === 'fox' && M.jumps) out.push(`Saltó sobre ${M.jumps === 1 ? 'un ratón' : `${M.jumps} ratones`} que oyó: ${M.hits ? `agarró ${M.hits}` : 'no agarró ninguno'}.`);
  if (M.fooled) out.push(M.fooled >= 3 ? 'Aprendió que la pata que arrastra un ala está fingiendo: ya no la sigue.' : `Una pata que fingía un ala rota ${a_(fem, 'lo', 'la')} engañó ${M.fooled === 1 ? 'una vez' : `${M.fooled} veces`}.`);
  if (isSnake(id) && b.warm != null && (b.warm > 0.8 || isCold(b))) out.push(isCold(b) ? 'Tiene frío: anda lento, casi no caza y busca el sol.' : 'Está tibia del sol: anda más rápido y digiere mejor.');
  return out.join(' ');
}

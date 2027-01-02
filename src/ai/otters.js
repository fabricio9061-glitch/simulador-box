// La nutria de río, como vive de verdad (Animal Diversity Web y Wildlife Online):
// · Anda sola, sobre todo al anochecer, de noche y a la mañana temprano. Al mediodía duerme en su guarida, un túnel en la orilla.
// · Pesca buceando: baja, persigue a un pez y larga un hilo de burbujas. Lo chico lo come flotando; lo grande lo saca a tierra. Come varias veces por
//   día, y el agua donde no pescó nada la deja por un tiempo.
// · Al salir se sacude, se revuelca y se peina largo rato: el pelo limpio es lo que la abriga.
// · Deja marcas de olor en la orilla. Las otras las huelen y saben quién es, si es macho o hembra y si hace mucho que pasó.
// · Juega de grande: se tira al agua, da vueltas, se persiguen. El macho y la hembra se cortejan así.
// · Las crías nacen en la guarida y le tienen miedo al agua: la madre las mete la primera vez. Después aprenden a pescar a su lado y ella les convida.
// · Si la asustan, se tira al agua y sale lejos.
// · Pesca también en el mar, pero la sal se le queda en el pelo, que así abriga menos. Las de la costa van a lagunas y charcos dulces a enjuagarse
//   (MarLIN; «Factors influencing use of freshwater pools by otters», Universidad de Aberdeen). memoOf(b).salt: cuánta lleva, de 0 a 1.
import { kinds } from '../core/kinds.js';
import { axoHidden } from '../world/axolotls.js?v=949';
import { onesOf } from '../world/kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { FISH_ID } from '../data/foodweb.js';
import { FISH_SP } from '../world/pond-life.js';
import { lifeStage } from '../entities/spawn.js';
import { suckling } from '../world/animal-life.js';
import { die } from '../world/critter-mind.js';
import { leaveHalf } from '../world/remains.js';
import { dislike } from '../world/habitat.js';
import { burrowById, kitDen } from '../world/warren.js';
import { shores, waterWay, clearWater, wetAt, dipIn, dipOut, paddle, along, cross } from '../world/otter-swim.js?v=949';
import { isleAt } from '../world/ice-isle.js';
import { threatNear } from './senses.js';
import { mindOf, dangerAt, remember } from './mind.js';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';

export const isOtter = (w, e) => w.get(e, 'Species')?.id === 'otter';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const CRUISE = 0.05, RUSH = 0.082, LAZY = 0.034;                          // por paso: paseando, detrás de un pez, jugando tranquila
const WATER_JOBS = new Set(['LeaveIce', 'Rinse', 'Fish', 'WaterPlay', 'DiveAway', 'SwimLesson']);
const EATS = new Set(['carpa', 'trucha', 'pezsol', 'bagre', 'lisa', 'sardina', 'caballa', 'lenguado', 'pezloro']);
const grown = (w, e) => lifeStage(w, e) !== 'young';
const swimsWell = (w, e) => grown(w, e) || !!memoOf(w.get(e, 'Brain')).swims;
export function* otters(w) { for (const e of kinds(w, 'otter', k => k === 'otter', 'Health', 'Brain')) if (!w.has(e, 'Carcass')) yield e; }
const ready = (w, k) => !w.get(k, 'Brain').kit && !memoOf(w.get(k, 'Brain')).swims && w.get(k, 'Age').ticks > 2.5 * TPD;   // ya caminan bien y todavía no saben nadar
const kidsOf = (w, e) => [...otters(w)].filter(o => w.get(o, 'Family')?.mother === e && !grown(w, o));

// Dónde la esperan sus crías: la guarida, si todavía no salen, o el lugar donde quedó la que no sabe nadar.
function nursery({ w, grid, tick }, e) {
  if (!grown(w, e) || w.get(e, 'Sex')?.sex !== 'F') return null;
  const o = burrowById(grid, kitDen(w, e, tick)); if (o) return o;
  const k = kidsOf(w, e).find(k => !swimsWell(w, k)); return k != null ? w.get(k, 'Position') : null;
}
// ---- la sal ----
const isSea = (grid, l) => !!grid.lakes?.[l]?.sea;
// La dulce más cercana a la que iría a lavarse. Con mucha picazón la busca más lejos. Se fija cada tanto; null: no conoce ninguna.
function freshFor(ctx, e, M) {
  if (M.fresh === undefined || ctx.tick > (M.freshAt ?? 0)) {
    const s = pickShore(ctx, e, { fresh: true, r: M.salt > 0.7 ? 90 : 45 }), p = ctx.w.get(e, 'Position');
    M.fresh = s ? Math.round(Math.hypot(s.x - p.x, s.y - p.y)) : null; M.freshAt = ctx.tick + 300;
  }
  return M.fresh;
}
// ---- a qué orilla ir ----
// La que le queda cerca, no la que la asustó ni la que tiene un agua donde hace poco no encontró nada.
function pickShore(ctx, e, { away = null, near = null, r = 40, pesca = false, fresh = false } = {}) {
  const { w, grid, tick } = ctx, p = near ?? w.get(e, 'Position'), b = w.get(e, 'Brain'), M = memoOf(b), gut = pesca ? Math.max(0, 0.45 - w.get(e, 'Needs').hunger) / 0.45 : 0; let best = null, bs = -1e9;   // gut: cuánto le aprieta el hambre
  const jaws = s => M.jaws && tick < M.jaws.until && Math.hypot(s.x - M.jaws.x, s.y - M.jaws.y) < 10;   // ahí casi la agarran: por más pesca que haya, prueba en otra orilla o en otra agua
  const nest = nursery(ctx, e);                                            // con crías, no se va lejos: tiene que volver a darles de mamar
  const fish = pesca ? onesOf(grid, 'pfish').filter(c => c.k === 'pfish' && !c.gone && EATS.has(FISH_ID[c.sp ?? 0]) && Math.abs(c.x - p.x) < 16 && Math.abs(c.y - p.y) < 16) : [];   // los que alcanza a ver u oír saltar
  const salty = away || near ? 0 : (6 + 14 * (M.salt ?? 0)) * (1 - gut);   // prefiere lo dulce, y más si ya le pica; con mucha hambre le da lo mismo
  for (const s of shores(grid)) {
    const d = Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y); if (d > r || fresh && isSea(grid, s.lake) || tick < (M.noWay?.[`${s.x},${s.y}`] ?? 0)) continue;
    const k = -d - (salty && isSea(grid, s.lake) ? salty : 0) - (isleAt(grid, s.x, s.y) && !isleAt(grid, p.x, p.y) ? 30 : 0) - (nest ? Math.max(0, Math.hypot(s.x - nest.x, s.y - nest.y) - 8) * (0.9 - 0.5 * gut) : 0) - (emptyAt(M, s, tick) ? 25 + 40 * gut : 0) - (pesca ? pool(grid, s.lake) : 0) - dangerAt(b, s.x, s.y) * 8 - dislike(grid, 'otter', p.x, p.y, s.x, s.y) * 40 + (away ? Math.min(8, Math.hypot(s.wx - away.x, s.wy - away.y)) * 0.8 : 0) - (jaws(s) ? 40 : tick < (M.jawed?.[s.lake] ?? 0) ? 14 : 0) + (fish.length ? Math.min(5, fish.reduce((n, c) => n + (Math.abs(c.x - s.wx) < 5 && Math.abs(c.y - s.wy) < 5), 0)) * 2.4 : 0) + (pesca && !jaws(s) && M.good?.some(g => Math.hypot(g[0] - s.x, g[1] - s.y) < 6) ? 6 + 24 * gut : 0) + ((s.x * 7 + s.y * 13 + Math.floor(tick / 600)) % 5) * 0.5;
    if (k > bs) { bs = k; best = s; }
  }
  return best;
}
// Dónde no pescó nada hace poco: un lago entero, o en el mar ese pedazo de costa (el mar es uno solo, pero más allá puede haber peces).
const emptyAt = (M, s, tick) => tick < (M.dry?.[s.lake] ?? 0) || !!M.bare?.some(q => tick < q.until && Math.hypot(q.x - s.wx, q.y - s.wy) < 9);
// Un charco da poco: de lejos ya se ve que es chico, y en la vida real casi no paran ahí. Cuánto le quita a las ganas de ir.
const pool = (grid, l) => { const L = grid.lakes?.[l]; return !L || L.sea ? 0 : 12 * Math.max(0, 1 - L.tiles.length / 40); };
// Cuántas vueltas da antes de convencerse de que ahí no hay nada: un charco lo recorre enseguida; con hambre no insiste donde no vio ni un pez.
const patience = (grid, l, hunger) => { const L = grid.lakes?.[l], n = !L || L.sea ? 9 : Math.min(9, 1 + Math.ceil(L.tiles.length / 14)); return hunger < 0.35 && L && !L.sea ? Math.min(n, 4) : n; };
function toShore(ctx, e, job, opt) {
  let s = pickShore(ctx, e, opt); const M = memoOf(ctx.w.get(e, 'Brain')); Object.assign(job, { t: 0, shore: s, phase: 'go', ok: false });
  if (!s) return;
  const p = ctx.w.get(e, 'Position'); job.ok = Math.floor(p.x) === s.x && Math.floor(p.y) === s.y || goTo(ctx, e, s.x, s.y, { maxNodes: 3500 });
  if (!job.ok) { const N = M.noWay ??= {}; for (const k in N) if (N[k] < ctx.tick) delete N[k]; N[`${s.x},${s.y}`] = ctx.tick + 0.5 * TPD;
    s = nearestShore(ctx.grid, p, 3.5); if (!s) return;                    // a pie no llega (quedó en un islote): se mete por donde está y sigue nadando
    job.shore = s; job.ok = Math.floor(p.x) === s.x && Math.floor(p.y) === s.y || goTo(ctx, e, s.x, s.y, { maxNodes: 200 });
  }
}
// Camina hasta la orilla y se mete. true cuando ya está nadando.
function gettingIn(ctx, e, job) {
  const { w, grid } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  if (b.sw) return true;
  if (job.phase === 'go') { if (walking(ctx, e)) return false; if (Math.hypot(job.shore.x + 0.5 - p.x, job.shore.y + 0.5 - p.y) > 1.3) { job.ok = false; return false; } job.phase = 'in'; job.slide = 0; }
  job.pz = Math.sin(Math.min(1, ++job.slide / 14) * Math.PI) * 0.18;       // un saltito, y adentro
  const there = cross(ctx, e, job.shore.wx, job.shore.wy, 0.06);
  if (wetAt(grid, p.x, p.y)) { job.pz = 0; dipIn(ctx, e); return true; }
  if (there || job.slide > 60) job.ok = false;                             // el agua bajó mientras venía
  return false;
}
// Nada hasta una orilla y sale. true cuando pisa tierra. from: de quién se aleja.
function gettingOut(ctx, e, job, v = CRUISE, from = null) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), s = b.sw; if (!s && !job.land) return true;
  if (!job.land) {
    const by = new Map(); for (const h of shores(grid)) { const i = h.wy * grid.w + h.wx, d = from ? Math.hypot(h.x - from.x, h.y - from.y) : 9; if (d > 7 && !h.islet && (job.meal || !isleAt(grid, h.x, h.y)) && dangerAt(b, h.x, h.y) < 0.7 && !grid.tree[h.y * grid.w + h.x]) by.set(i, h); }
    const way = waterWay(grid, s.x, s.y, i => by.has(i)) ?? waterWay(grid, s.x, s.y, (i, x, y) => grid.passable(x + 1, y) || grid.passable(x - 1, y) || grid.passable(x, y + 1) || grid.passable(x, y - 1));
    if (!way) { dipOut(ctx, e); return true; }
    const [x, y] = way.at(-1); job.way = way; job.land = by.get(Math.floor(y) * grid.w + Math.floor(x)) ?? { x: Math.floor(x), y: Math.floor(y) }; job.outT = 0;
  }
  if (++job.outT > 900) { dipOut(ctx, e); job.land = null; return true; }
  if (s) {
    if (job.way.length && !along(ctx, e, job.way, v)) return false;
    job.way = [];
    const p = w.get(e, 'Position'), done = cross(ctx, e, job.land.x, job.land.y, 0.04); s.x = p.x; s.y = p.y;
    if (!wetAt(grid, p.x, p.y)) dipOut(ctx, e); else if (done) { dipOut(ctx, e); job.land = null; return true; }
    return false;
  }
  if (!cross(ctx, e, job.land.x, job.land.y, 0.04)) return false;         // los últimos pasos, ya en tierra
  if (!isleAt(grid, job.land.x, job.land.y)) b.home = [job.land.x, job.land.y]; job.land = null; b.wetAt = tick; return true;
}
const leaveWater = (ctx, e, job) => { job.pz = 0; if (ctx.w.get(e, 'Brain').sw) dipOut(ctx, e); };

// ---- pescar ----
const lenOf = f => f.k === 'pfish' ? FISH_SP[f.sp ?? 0].len * (f.sz ?? 1) : f.k === 'crab' ? 0.7 : 0.5;
const worth = L => Math.min(0.7, 0.2 + 0.5 * L);                          // cuánto la llena
const BIG = 0.62;                                                         // de acá para arriba lo come en tierra, y puede dejar una parte; lo más chico lo termina siempre
// No mata uno que no va a terminar: espera a otro más chico, o a tener más hambre. Con una cría con hambre cerca sí lo agarra: es para ella.
const fits = (n, f) => worth(lenOf(f)) * 0.85 <= 1 - n.hunger;
function preyIn(grid, s, r, n = null) {
  let best = null, bd = r;
  for (const c of grid.critters ?? []) {
    if (c.gone || c.z > 0.2 || Math.abs(c.x - s.x) > r || Math.abs(c.y - s.y) > r) continue;
    if (c.k === 'pfish' ? !EATS.has(FISH_ID[c.sp ?? 0]) || (c.sz ?? 1) < 0.3 : c.k !== 'frog' && c.k !== 'crab' && c.k !== 'axolotl') continue;
    if (c.k === 'axolotl' && axoHidden(c) || n && !fits(n, c)) continue;
    if (c.k === 'frog' && c.s === 'under' && Math.hypot(c.x - s.x, c.y - s.y) > 1.4) continue;   // quieta en el fondo parece una piedra: la nota casi cuando la toca
    const d = Math.hypot(c.x - s.x, c.y - s.y) - lenOf(c) * 0.8 + (c.k === 'pfish' ? 0 : 3); if (d < bd && wetAt(grid, c.x, c.y) && clearWater(grid, s.x, s.y, c.x, c.y)) { bd = d; best = c; }
  }
  return best;
}
// Los que la pueden agarrar en el agua.
const JAWS = new Set(['caiman', 'shark', 'orca']);
const jawsNear = (grid, s, r = 4) => (grid.critters ?? []).find(c => JAWS.has(c.k) && !c.gone && !c.young && Math.hypot(c.x - s.x, c.y - s.y) < r && wetAt(grid, c.x, c.y)) ?? null;
const NAME = { axolotl: 'un ajolote', frog: 'una rana', crab: 'un cangrejo' }, nameOf = f => NAME[f.k] ?? `${FISH_ID[f.sp ?? 0] === 'lisa' || /a$/.test(FISH_SP[f.sp ?? 0].name) ? 'una' : 'un'} ${FISH_SP[f.sp ?? 0].name.toLowerCase()}`;
// A dónde nadar cuando no ve nada: un punto al azar de la misma agua, a unas casillas.
// been: por dónde ya buscó. Va a lo que le falta recorrer, sin alejarse de la costa, en vez de dar vueltas por el mismo lugar.
const coastal = (grid, x, y) => { for (let a = 0; a < 8; a++) if (!wetAt(grid, x + Math.cos(a * 0.785) * 4, y + Math.sin(a * 0.785) * 4)) return true; return false; };
function roam(ctx, s, r0 = 4, r1 = 9, been = null) {
  const { grid, rng } = ctx;
  if (been) {
    let best = null, bs = -1e9;
    for (let k = 0; k < 14; k++) {
      const a = rng() * 6.283, r = r0 + rng() * (r1 - r0), x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r; if (!wetAt(grid, x, y) || !clearWater(grid, s.x, s.y, x, y)) continue;
      const v = Math.min(...been.map(q => Math.hypot(q[0] - x, q[1] - y))) - (coastal(grid, x, y) ? 0 : 5); if (v > bs) { bs = v; best = [x, y]; }
    }
    if (best) return best;
  }
  for (let k = 0; k < 12; k++) { const a = rng() * 6.283, r = r0 + rng() * (r1 - r0), x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r; if (wetAt(grid, x, y) && clearWater(grid, s.x, s.y, x, y)) return [x, y]; }
  for (let k = 0; k < 12; k++) { const a = rng() * 6.283, x = s.x + Math.cos(a) * 1.8, y = s.y + Math.sin(a) * 1.8; if (wetAt(grid, x, y) && clearWater(grid, s.x, s.y, x, y)) return [x, y]; }
  return null;
}
// Un paso en el agua: en la dulce toma y se le va la sal; en el mar se le pega al pelo, y no puede tomar.
const soak = ({ w, grid }, e) => {
  const n = w.get(e, 'Needs'), p = w.get(e, 'Position'), M = memoOf(w.get(e, 'Brain')), l = grid.lakeId?.[Math.floor(p.y) * grid.w + Math.floor(p.x)] ?? -1;
  if (isSea(grid, l)) { M.salt = Math.min(1, (M.salt ?? 0) + 1 / 700); return; }
  if (n.thirst != null) n.thirst = Math.min(1, n.thirst + 0.02);
  if (M.salt) M.salt = Math.max(0, M.salt - 1 / 140);
};

export function otterScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, eat = o.Grub ?? 0; o.Grub = 0;
  if (b.sw && !WATER_JOBS.has(job)) dipOut(ctx, e);                        // (al cargar una partida las tareas empiezan de nuevo)
  if (!b.sw && !b.inDen) { const p = w.get(e, 'Position'), m = w.get(e, 'Mover'); if (!m.swim && wetAt(grid, p.x, p.y)) { m.stroke = false; m.swim = 2; } }   // quedó en el agua sin estar nadando (una cría que rodó desde la guarida): flood.js la lleva a la orilla
  if (b.kit || o.FleeFire > 0) return;
  const adult = grown(w, e), able = swimsWell(w, e);
  if (job === 'DiveAway') { o.DiveAway = 6; return; }
  if (o.Flee > 0 && n.hunger < 0.35 && !b.sw) { const t = threatNear(w, e); if (!t || t.d > 5) { o.Flee = 0; o.Alert = Math.min(o.Alert ?? 0, 0.5); } }   // con hambre no se queda encerrada por uno que anda lejos: sale igual, y en el agua no la agarra
  if (o.Flee > 0) {                                                       // al agua, si la tiene más cerca que al que la corre
    if (b.sw) { o.Flee = 0; o.Alert = 0; return; }                        // ya está adentro: desde la orilla no la agarran
    if (able && tick > (M.diveAt ?? 0)) { const t = threatNear(w, e), s = t && pickShore(ctx, e, { away: w.get(t.e, 'Position'), r: 10 }); if (s) o.DiveAway = o.Flee + 0.8; }
    return;
  }
  if (b.sw) { o[job] = 3; o.Alert = 0; o.Sleep = 0; o.Drink = 0; return; }   // en el medio del agua termina lo que hacía
  if (M.lesson && tick < M.lesson.until) { o.SwimLesson = 3; return; }
  if (job === 'Fish' && b.job.meal && (b.job.phase === 'bank' || b.job.phase === 'out')) { for (const k in o) o[k] = 0; b.hold = null; o.Fish = 3; return; }   // con el pescado en las manos termina de comer: si una cría la llamaba para mamar lo dejaba tirado, y no comía nunca
  const h = clock.hour, active = clock.isNight || h < 10 || h >= 16, own = burrowById(grid, b.warren), hungry = n.hunger < 0.45;
  if (active) { o.HoleUp = 0; o.Shelter = 0; } else if (own && !hungry) for (const k of ['Wander', 'Play', 'Investigate', 'Loaf', 'Regroup']) o[k] = 0;
  o.Play = 0;                                                             // juega a su manera
  if (!able) return;
  const go = tick > (M.fishAt ?? 0), out = active || hungry || !own;
  o.Fish = job === 'Fish' ? Math.max(0.8, eat) : eat > 0 && go && out && !suckling(w, e) ? eat : 0;
  if (b.wetAt != null && tick - b.wetAt < 500) o.Groom = job === 'Groom' ? 1 : n.hunger > 0.3 ? 0.75 : 0;
  if (M.salt && !b.inDen && grid.weather === 'rain') M.salt = Math.max(0, M.salt - Math.min(60, tick - (M.rainAt ?? tick)) / 900);   // la lluvia también la lava
  M.rainAt = tick;
  // En la isla de hielo no hay tierra para cavar ni agua dulce: ahí descansa y come, pero cuando está bien se va a la costa a nado.
  if (job === 'LeaveIce') o.LeaveIce = 1.2;
  else if (isleAt(grid, w.get(e, 'Position').x, w.get(e, 'Position').y)) {
    o.Dig = 0; if (n.hunger > 0.35 && n.energy > 0.35 && tick > (M.leaveAt ?? 0) && !nursery(ctx, e)) o.LeaveIce = 0.6 + 0.3 * mindOf(w, e).active + 0.3 * (M.salt ?? 0);
  }
  if (job === 'Rinse') o.Rinse = n.hunger < 0.15 ? 0.3 : 1.1;
  else if (M.salt > 0.2 && out && n.hunger > 0.25 && tick > (M.rinseAt ?? 0)) {   // le pica: cuánto le molesta depende de ella, de lo lejos que queda y de si comió
    const d = freshFor(ctx, e, M), m = mindOf(w, e);
    if (d != null) o.Rinse = M.salt * (0.8 + 0.4 * m.nervous + 0.2 * m.active) * (0.4 + 0.6 * n.hunger) / (1 + d / 70);
    else if (M.salt > 0.35 && tick > (M.combAt ?? 0)) o.Groom = Math.max(o.Groom ?? 0, 0.5 * M.salt);   // no hay dónde lavarse: se peina más, que algo saca
  }
  if (adult && w.get(e, 'Sex')?.sex === 'F' && tick > (M.teachAt ?? 0)) { const k = kidsOf(w, e).filter(k => ready(w, k) && dist(w.get(k, 'Position'), w.get(e, 'Position')) < 12); if (k.length) o.SwimLesson = job === 'SwimLesson' ? 1.6 : 1.1; }
  if (adult && w.get(e, 'Sex')?.sex === 'F' && n.hunger > 0.2 && tick > (M.seekAt ?? 0)) {   // una cría le quedó lejos (la corrieron, o se perdió): la va a buscar
    const p = w.get(e, 'Position'), far = kidsOf(w, e).find(k => !w.get(k, 'Brain').kit && dist(w.get(k, 'Position'), p) > (job === 'FindKid' ? 2 : 13));
    if (far != null) { o.FindKid = (job === 'FindKid' ? 1.5 : w.get(far, 'Needs').hunger < 0.6 ? 1.35 : 0.95) * Math.min(1, 0.5 + n.hunger); M.far = far; }
  }
  if (!active || n.energy < 0.3) return;
  if (adult) o.Spraint = job === 'Spraint' ? 0.7 : tick > (M.markAt ?? 0) && n.hunger > 0.4 ? 0.42 : 0;
  const m = mindOf(w, e), call = M.join && tick < M.join.until && w.has(M.join.e, 'Health');
  o.WaterPlay = job === 'WaterPlay' ? 0.8 : n.hunger < 0.5 ? 0 : call ? 0.45 + 0.4 * m.social : tick > (M.playAt ?? 0) ? 0.2 + 0.25 * m.active + (adult ? 0 : 0.2) : 0;
  if (adult && M.scent && tick < M.scent.until && w.has(M.scent.e, 'Health')) o.Court = job === 'Court' ? 0.75 : tick > (M.courtAt ?? 0) && n.hunger > 0.5 ? 0.6 : 0;
}

export const OTTER_JOBS = {
  // Dejar la isla de hielo: busca la costa de tierra más cercana y va nadando.
  LeaveIce: {
    label: 'Deja el hielo: busca una costa con tierra',
    start(ctx, e, job) {
      const { w, grid } = ctx, s = nearestShore(grid, w.get(e, 'Position'), 40); Object.assign(job, { t: 0, phase: 'go', shore: s, ok: false, way: null }); if (!s) return;
      const land = new Set(); for (const h of shores(grid)) if (!h.islet && !isleAt(grid, h.x, h.y)) land.add(h.wy * grid.w + h.wx);
      job.trip = waterWay(grid, s.wx + 0.5, s.wy + 0.5, i => land.has(i), 20000);
      const p = w.get(e, 'Position'); job.ok = !!job.trip && (Math.floor(p.x) === s.x && Math.floor(p.y) === s.y || goTo(ctx, e, s.x, s.y, { maxNodes: 3500 }));
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), M = memoOf(b);
      if (!job.ok) { M.leaveAt = tick + 600; return 'FAIL'; }
      if (job.phase === 'go' || job.phase === 'in') { if (gettingIn(ctx, e, job)) { job.phase = 'swim'; job.t = 0; } return 'RUNNING'; }
      soak(ctx, e);
      if (job.phase === 'out') { job.label = 'Sale a la costa'; if (!gettingOut(ctx, e, job)) return 'RUNNING'; count(grid, 'nutriaDejaElHielo'); return 'DONE'; }
      const s = b.sw; if (!s) return 'FAIL';
      if (tick % 10 === 0) job.jaws = !!jawsNear(grid, s, 5);
      s.under = job.jaws || job.t % 160 > 110; job.label = job.jaws ? 'Bucea para que no la vean' : 'Nada hacia la costa';
      if (++job.t % 60 === 0) {                                           // entre las placas a veces no le da la curva: sigue casilla por casilla hasta que se abre
        if (job.at && dist(job.at, s) < 0.8) { const land = job.trip.at(-1), i0 = Math.floor(land[1]) * grid.w + Math.floor(land[0]); job.trip = waterWay(grid, s.x, s.y, i => i === i0, 20000); job.inch = 8; if (!job.trip) { job.phase = 'out'; return 'RUNNING'; } }
        job.at = { x: s.x, y: s.y };
      }
      if (job.inch > 0 && job.trip.length > 1) {
        const [x, y] = job.trip[0], p = w.get(e, 'Position'), there = cross(ctx, e, Math.floor(x), Math.floor(y), CRUISE); s.hx = x - s.x || s.hx; s.hy = y - s.y; const d = Math.hypot(s.hx, s.hy) || 1; s.hx /= d; s.hy /= d; s.x = p.x; s.y = p.y;
        if (there) { job.trip.shift(); job.inch--; }
        return 'RUNNING';
      }
      if (along(ctx, e, job.trip, job.jaws ? RUSH : CRUISE) || job.t > 5000) { s.under = false; job.phase = 'out'; }
      return 'RUNNING';
    },
    end: leaveWater,
  },
  // Ir a una laguna o a un charco dulce a sacarse la sal del pelo.
  Rinse: {
    label: 'Va a agua dulce a sacarse la sal',
    start(ctx, e, job) { toShore(ctx, e, job, { fresh: true, r: memoOf(ctx.w.get(e, 'Brain')).salt > 0.7 ? 90 : 45 }); if (job.shore && isSea(ctx.grid, job.shore.lake)) job.ok = false; },   // toShore, si no llega, ofrece la orilla de al lado: si es de mar no sirve
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), M = memoOf(b);
      if (!job.ok) { M.rinseAt = tick + 400; M.freshAt = 0; return 'FAIL'; }
      if (job.phase === 'go' || job.phase === 'in') { job.label = 'Va a agua dulce a sacarse la sal'; if (gettingIn(ctx, e, job)) { job.phase = 'wash'; job.t = 0; } return 'RUNNING'; }
      soak(ctx, e);
      if (job.phase === 'out') { job.label = 'Sale con el pelo limpio'; return gettingOut(ctx, e, job, LAZY) ? 'DONE' : 'RUNNING'; }
      const s = b.sw; if (!s) return 'FAIL';
      job.t++; s.under = Math.sin(job.t / 14) > 0; job.label = s.under ? 'Se enjuaga dando vueltas bajo el agua' : 'Se refriega el pelo con las manos';
      if (tick % 10 === 0 && jawsNear(grid, s)) { M.rinseAt = tick + 400; job.phase = 'out'; return 'RUNNING'; }
      if (!M.salt || job.t > 400) { count(grid, 'nutriaSeEnjuaga'); s.under = false; job.phase = 'out'; return 'RUNNING'; }
      if (!job.to || paddle(ctx, e, job.to[0], job.to[1], LAZY)) job.to = roam(ctx, s, 0.8, 2);
      if (!job.to) paddle(ctx, e, s.x + s.hx * 0.3, s.y + s.hy * 0.3, 0.006);   // en un charquito, casi en el lugar
      return 'RUNNING';
    },
    end: leaveWater,
  },
  Fish: {
    label: 'Va a pescar',
    start(ctx, e, job) {
      const mom = w0(ctx, e); toShore(ctx, e, job, mom ? { near: mom, pesca: true } : { r: ctx.w.get(e, 'Needs').hunger < 0.35 ? 70 : 40, pesca: true }); job.miss = 0; job.scared = false; job.meal = null; job.fish = null; job.got = 0; job.big = false; job.been = null; job.legs = 0; job.to = null; job.label = 'Va a la orilla a pescar';
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), p = w.get(e, 'Position');
      if (!job.ok) { M.fishAt = tick + 200; return 'FAIL'; }
      if (job.phase === 'bank') return bankMeal(ctx, e, job);
      if (job.phase === 'look') { job.label = 'Mira para todos lados antes de volver a meterse'; if (++job.t < 40) return 'RUNNING'; job.phase = 'go'; job.shore = nearestShore(grid, p) ?? job.shore; return 'RUNNING'; }
      if (job.phase === 'go' && n.hunger < 0.5 && tick % 15 === 0) {        // va por la orilla y ve un pez ahí nomás: se mete por donde está
        const h = nearestShore(grid, p, 1.6), j = h && tick < (M.jaws?.until ?? 0) && Math.hypot(h.x - M.jaws.x, h.y - M.jaws.y) < 10;
        if (h && !j && preyIn(grid, { x: h.wx + 0.5, y: h.wy + 0.5 }, 6)) { job.shore = h; w.get(e, 'Mover').path = []; job.phase = 'in'; job.slide = 0; }
      }
      if (job.phase === 'go' || job.phase === 'in') { if (gettingIn(ctx, e, job)) { job.phase = 'search'; job.t = 0; } return 'RUNNING'; }
      soak(ctx, e); const s = b.sw;
      if (job.phase === 'out') {
        job.label = job.scared ? job.meal ? `Escapa con ${job.name} en la boca` : 'Sale del agua: hay alguien que la puede agarrar' : job.meal ? `Lleva ${job.name} a la orilla` : 'Vuelve a la orilla'; if (s) s.under = !!job.scared;
        if (!gettingOut(ctx, e, job, job.scared ? RUSH : job.meal ? 0.042 : CRUISE)) return 'RUNNING';
        if (!job.meal) return 'DONE';
        job.phase = 'bank'; job.t = 0; return 'RUNNING';
      }
      if (!s) return 'FAIL';
      // Muerta de hambre se arriesga más: sigue pescando mientras no lo tenga encima.
      if (tick % 10 === 0) { const j = jawsNear(grid, s, n.hunger < 0.15 ? 1.8 : 3); if (j) { M.jaws = { x: j.x, y: j.y, until: tick + 0.8 * TPD }; const D = M.jawed ??= {}; for (const k in D) if (D[k] < tick) delete D[k]; const l = grid.lakeId[Math.floor(j.y) * grid.w + Math.floor(j.x)]; if (grid.lakes[l] && !grid.lakes[l].sea) D[l] = M.jaws.until; remember(b, 'danger', j.x, j.y, tick, 0.7, j.k); s.under = true; job.scared = true; job.phase = 'out'; count(grid, 'nutriaEsquiva'); return 'RUNNING'; } }
      if (job.phase === 'float') {                                        // lo chico, flotando con la cabeza afuera
        s.under = false; job.label = `Come ${job.name} flotando`; paddle(ctx, e, s.x + s.hx * 0.5, s.y + s.hy * 0.5, 0.008);
        return chew(ctx, job, n, 45) ? 'RUNNING' : more(ctx, e, job);
      }
      if (job.phase === 'chase') {
        const f = job.fish; s.under = true; job.label = 'Bucea detrás de un pez';
        if (!f || f.gone || ++job.t > 150 || !wetAt(grid, f.x, f.y) || !clearWater(grid, s.x, s.y, f.x, f.y)) { job.phase = 'search'; job.t = 0; job.fish = null; job.miss++; return 'RUNNING'; }
        paddle(ctx, e, f.x, f.y, RUSH * (grown(w, e) ? 1 : 0.85));
        if (dist(s, f) > 0.42) { if (f.k === 'pfish' && dist(s, f) < 1.3 && rng() < 0.06 && f.s !== 'flee') dart(f, s, rng); return 'RUNNING'; }
        job.t = 0; job.fish = null;
        if (rng() > (grown(w, e) ? 0.74 : 0.4)) { if (f.k === 'pfish') dart(f, s, rng); job.miss++; job.phase = 'search'; count(grid, 'nutriaFalla'); return 'RUNNING'; }
        const L = lenOf(f); job.name = nameOf(f); die(f, 'nutria'); if (!f.gone) { job.miss++; job.phase = 'search'; return 'RUNNING'; }   // se le salvó de milagro
        job.meal = { v: worth(L), left: 1, sp: f.k === 'pfish' ? f.sp ?? 0 : -1, k: f.k, L, look: { k: f.k, sex: f.sex, young: !!f.young, sz: f.sz ?? 1, sp: f.sp ?? 0, seed: ((f.ph ?? 0.5) * 7.13) % 1 } }; if (f.k === 'pfish') { const lake = grid.lakes[f.L]; if (lake) lake.fish = Math.max(0, (lake.fish ?? 0) - 1); }
        job.got++; count(grid, 'nutriaPesca'); burst(s.x, s.y, 'splash', rng); remember(b, 'food', s.x, s.y, tick, 1, 'peces'); (M.good ??= []).push([Math.round(s.x), Math.round(s.y)]); if (M.good.length > 4) M.good.shift();
        const kid = L > 0.35 && grown(w, e) && hungryKid(ctx, e);
        job.phase = L > BIG || kid ? 'out' : 'float'; return 'RUNNING';
      }
      // busca: por abajo, y cada tanto sube a respirar
      job.t++; s.under = job.t % 130 > 28; job.label = s.under ? 'Busca peces bajo el agua' : 'Sube a respirar';
      if (tick % 6 === 0) { const f = preyIn(grid, s, grown(w, e) ? 7 : 5, grown(w, e) && hungryKid(ctx, e) != null ? null : n); if (!f && !job.big && preyIn(grid, s, 7)) job.big = true; if (f) { job.fish = f; job.phase = 'chase'; job.t = 0; return 'RUNNING'; } }
      if (!job.to || paddle(ctx, e, job.to[0], job.to[1], CRUISE)) { (job.been ??= []).push([s.x, s.y]); job.to = roam(ctx, s, 4, 9, job.been); job.legs = (job.legs ?? 0) + 1; }
      const L = grid.lakeId[Math.floor(s.y) * grid.w + Math.floor(s.x)];
      if (!job.to || job.legs > (job.miss ? 9 : patience(grid, L, n.hunger)) || job.miss > 7) { if (!job.got && job.big) M.fishAt = tick + 400; else if (!job.got) { if (grid.lakes?.[L]?.sea) M.bare = [...(M.bare ?? []).filter(q => tick < q.until), ...(job.been ?? []).map(q => ({ x: Math.round(q[0]), y: Math.round(q[1]), until: tick + 0.6 * TPD }))].slice(-24); else (M.dry ??= {})[L] = tick + 0.6 * TPD; M.fishAt = tick + (n.hunger < 0.35 ? 0 : 120); count(grid, 'nutriaDejaElAgua'); } job.phase = 'out'; }
      return 'RUNNING';
    },
    end(ctx, e, job) { drop(ctx, e, job); leaveWater(ctx, e, job); },      // si algo la corta con el pescado en la boca, lo suelta ahí
  },
  // Buscar a la cría que quedó lejos, llamándola con el silbido.
  FindKid: {
    label: 'Busca a su cría',
    start(ctx, e, job) { job.kid = memoOf(ctx.w.get(e, 'Brain')).far; job.t = 0; job.at = 0; },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, M = memoOf(w.get(e, 'Brain')), q = w.has(job.kid, 'Health') ? w.get(job.kid, 'Position') : null, p = w.get(e, 'Position');
      if (!q || ++job.t > 1600) { M.seekAt = tick + 200; return 'FAIL'; }
      if (dist(p, q) < 2) { w.get(job.kid, 'Brain').nextThink = tick; count(grid, 'nutriaEncuentraCria'); return 'DONE'; }
      if (job.t % 90 === 1) floatText(p.x, p.y - 0.8, '¡Fiii!', '#d8e8f0');
      if (tick < job.at && walking(ctx, e)) return 'RUNNING';
      job.at = tick + 50; if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 5000 })) { M.seekAt = tick + 400; return 'FAIL'; }
      return 'RUNNING';
    },
  },
  // Al salir: se sacude, se revuelca en el pasto y se peina.
  Groom: {
    label: 'Se sacude el agua',
    start(ctx, e, job) { job.t = 0; job.long = 170 + ctx.rng() * 120; ctx.w.get(e, 'Mover').path = []; burst(ctx.w.get(e, 'Position').x, ctx.w.get(e, 'Position').y, 'splash', ctx.rng); },
    step(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'); job.t++; job.label = job.t < 90 ? 'Se revuelca para secarse' : 'Se peina el pelo, mechón por mechón';
      if (job.t < job.long) return 'RUNNING';
      const M = memoOf(b); if (M.salt > 0.35) { M.salt = Math.max(0.35, M.salt - 0.15); M.combAt = ctx.tick + 0.2 * TPD; }   // sin agua dulce, solo sale una parte
      b.wetAt = null; count(ctx.grid, 'nutriaSePeina'); return 'DONE';
    },
  },
  // Las marcas de olor de la orilla (grid.spraints): huele la de otra, si hay, y deja la suya.
  Spraint: {
    label: 'Va a dejar su marca en la orilla',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, p = w.get(e, 'Position'), L = marks(grid, tick); let k = null, bd = 16;
      for (const m of L) { const d = Math.hypot(m.x - p.x, m.y - p.y); if (m.e !== e && d < bd && tick > (memoOf(w.get(e, 'Brain')).knows?.[m.id] ?? 0)) { bd = d; k = m; } }
      job.mark = k; job.t = 0; if (k) { job.ok = goTo(ctx, e, Math.floor(k.x), Math.floor(k.y), { adjacent: true, maxNodes: 1500 }); job.label = 'Huele que pasó otra nutria'; } else { toShore(ctx, e, job, { r: 18 }); job.label = 'Va a dejar su marca en la orilla'; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), p = w.get(e, 'Position');
      if (!job.ok) { M.markAt = tick + 300; return 'FAIL'; }
      if (walking(ctx, e)) return 'RUNNING';
      const m = job.mark;
      if (m && !job.read) {
        p.face = m.x >= p.x ? 1 : -1; job.label = 'Huele la marca de otra nutria'; if (++job.t < 60) return 'RUNNING';
        job.read = true; job.t = 0; (M.knows ??= {})[m.id] = tick + 2 * TPD; for (const k in M.knows) if (M.knows[k] < tick) delete M.knows[k]; count(grid, 'nutriaHueleMarca');
        if (m.sex !== w.get(e, 'Sex').sex && w.has(m.e, 'Health') && w.get(e, 'Sex').sex === 'M') M.scent = { e: m.e, until: tick + TPD };   // una hembra: a ver por dónde anda
      }
      job.sat = true; job.label = 'Deja su marca'; if (++job.t < 45) return 'RUNNING';
      const L = marks(grid, tick); L.push({ id: (grid.spraintSeq = (grid.spraintSeq ?? 0) + 1), x: p.x - (p.face ?? 1) * 0.3, y: p.y + 0.06, t: tick, e, sex: w.get(e, 'Sex').sex }); if (L.length > 40) L.shift();
      count(grid, 'nutriaMarca'); M.markAt = tick + (0.35 + rng() * 0.4) * TPD; return 'DONE';
    },
  },
  // El macho sigue el olor de una hembra; si la encuentra, la invita a jugar en el agua.
  Court: {
    label: 'Sigue el olor de una hembra',
    start(ctx, e, job) { const t = memoOf(ctx.w.get(e, 'Brain')).scent?.e, q = ctx.w.get(t, 'Position'); job.t = 0; job.who = t; job.ok = !!q && !ctx.w.get(t, 'Brain').inDen && !ctx.w.get(t, 'Brain').sw && goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 4000 }); },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, M = memoOf(w.get(e, 'Brain')), q = w.get(job.who, 'Position'), p = w.get(e, 'Position');
      if (!job.ok || !q || ++job.t > 900) { M.courtAt = tick + 250; return 'FAIL'; }
      if (walking(ctx, e)) return 'RUNNING';
      if (dist(p, q) > 3) { M.courtAt = tick + 40; return 'DONE'; }        // se movió: la busca de nuevo
      floatText(p.x, p.y - 0.8, '¡Fiii!', '#d8e8f0'); invite(w, job.who, e, tick); M.scent = null; M.playAt = 0; M.join = { e: job.who, until: tick + 200 }; count(grid, 'nutriaCorteja'); return 'DONE';
    },
  },
  // Jugar: se tira, da vueltas, y si hay otra adentro se persiguen por turnos.
  WaterPlay: {
    label: 'Va a jugar al agua',
    start(ctx, e, job) {
      const { w, tick, rng } = ctx, M = memoOf(w.get(e, 'Brain')), c = M.join && tick < M.join.until ? w.get(M.join.e, 'Position') : null; toShore(ctx, e, job, c ? { near: c, r: 14 } : { r: 16 });
      job.long = 220 + rng() * 260; job.to = null; const p = w.get(e, 'Position');
      for (const o of otters(w)) if (o !== e && !w.get(o, 'Brain').inDen && !w.get(o, 'Brain').asleep && swimsWell(w, o) && dist(p, w.get(o, 'Position')) < 10) invite(w, o, e, tick);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b);
      if (!job.ok) { M.playAt = tick + 500; return 'FAIL'; }
      if (job.phase === 'go' || job.phase === 'in') { if (gettingIn(ctx, e, job)) { job.phase = 'play'; job.t = 0; count(grid, 'nutriaJuega'); } return 'RUNNING'; }
      soak(ctx, e);
      if (job.phase === 'out') { job.label = 'Vuelve a la orilla'; return gettingOut(ctx, e, job, LAZY) ? 'DONE' : 'RUNNING'; }
      const s = b.sw; if (!s) return 'FAIL';
      if (++job.t > job.long || tick % 10 === 0 && jawsNear(grid, s)) { s.under = false; job.phase = 'out'; M.playAt = tick + (0.3 + rng() * 0.5) * TPD; M.join = null; return 'RUNNING'; }
      let pal = null, bd = 9; for (const o of otters(w)) { const q = w.get(o, 'Brain').sw, d = q && o !== e ? dist(q, s) : 99; if (d < bd) { bd = d; pal = q; } }
      s.under = Math.sin(job.t / 21 + e) > 0.35;
      if (pal && clearWater(grid, s.x, s.y, pal.x, pal.y)) {
        const chase = (Math.floor(tick / 90) + (s.x > pal.x ? 1 : 0)) % 2; if (bd < 1.2 && !job.met) { job.met = true; count(grid, 'nutriasJuntas'); }
        if (chase && bd > 0.9) { job.label = 'Persigue a otra nutria, jugando'; paddle(ctx, e, pal.x - pal.hx * 0.7, pal.y - pal.hy * 0.7, RUSH * 0.8); return 'RUNNING'; }
        job.label = 'Se deja perseguir, jugando';
      } else job.label = s.under ? 'Da vueltas bajo el agua' : 'Nada panza arriba, haciendo ondas';
      if (!job.to || paddle(ctx, e, job.to[0], job.to[1], pal ? RUSH * 0.75 : LAZY)) job.to = roam(ctx, s, 1.2, pal ? 4 : 2.6);
      if (!job.to) job.phase = 'out';
      return 'RUNNING';
    },
    end: leaveWater,
  },
  // Asustada: al agua, y sale lejos.
  DiveAway: {
    label: '¡Corre al agua!',
    start(ctx, e, job) { const t = threatNear(ctx.w, e), q = t && ctx.w.get(t.e, 'Position'); job.from = q ? { x: q.x, y: q.y } : null; toShore(ctx, e, job, { away: job.from, r: 10 }); ctx.w.get(e, 'Mover').run = true; job.wait = 160 + ctx.rng() * 160; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), m = w.get(e, 'Mover');
      if (!job.ok) { M.diveAt = tick + 100; return 'FAIL'; }
      if (job.phase === 'go' || job.phase === 'in') { m.run = true; if (gettingIn(ctx, e, job)) { job.phase = 'away'; job.t = 0; count(grid, 'nutriaSeZambulle'); } return 'RUNNING'; }
      const s = b.sw; soak(ctx, e);
      if (job.phase === 'out') { job.label = 'Sale por otro lado'; return gettingOut(ctx, e, job, CRUISE, job.from) ? 'DONE' : 'RUNNING'; }
      if (!s) return 'DONE';
      if (job.phase === 'away') {
        s.under = true; job.label = 'Escapa buceando';
        if (!job.to) { let best = null, bs = 0; for (let k = 0; k < 6; k++) { const q = roam(ctx, s, 3, 9), v = q ? Math.hypot(q[0] - (job.from?.x ?? s.x), q[1] - (job.from?.y ?? s.y)) : 0; if (v > bs) { bs = v; best = q; } } job.to = best; }
        if (!job.to || paddle(ctx, e, job.to[0], job.to[1], RUSH) || ++job.t > 200) { job.phase = 'hide'; job.t = 0; }
        return 'RUNNING';
      }
      s.under = false; job.label = 'Asoma apenas la nariz y espera'; paddle(ctx, e, s.x + s.hx, s.y + s.hy, 0.004);
      if (++job.t > job.wait) job.phase = 'out';
      return 'RUNNING';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; leaveWater(ctx, e, job); },
  },
  // La primera vez en el agua. La madre va a la orilla con sus crías, se mete y las llama; ellas entran pataleando, al lado de ella.
  SwimLesson: {
    label: 'Lleva a sus crías al agua',
    start(ctx, e, job) {
      const { w } = ctx, L = memoOf(w.get(e, 'Brain')).lesson; job.kid = !grown(w, e);
      if (job.kid) { const q = L && w.get(L.mom, 'Brain')?.sw; toShore(ctx, e, job, { near: q ?? w.get(e, 'Position'), r: 9 }); job.label = 'No quiere mojarse...'; } else toShore(ctx, e, job, { r: 16 });
      job.long = 260;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b);
      if (!job.ok) { M.teachAt = tick + 200; M.lesson = null; return 'FAIL'; }
      if (job.phase === 'go') { const kids = job.kid ? [] : kidsOf(w, e).filter(k => ready(w, k)); if (!job.kid && !walking(ctx, e) && job.t++ < 240 && kids.some(k => dist(w.get(k, 'Position'), w.get(e, 'Position')) > 4)) { job.label = 'Llama a sus crías'; if (job.t % 60 === 1) { const p = w.get(e, 'Position'); floatText(p.x, p.y - 0.8, '¡Fiii!', '#d8e8f0'); } return 'RUNNING'; } }
      if (job.phase === 'go' || job.phase === 'in') {
        if (!gettingIn(ctx, e, job)) return 'RUNNING';
        job.phase = 'float'; job.t = 0;
        if (!job.kid) for (const k of kidsOf(w, e)) { const kb = w.get(k, 'Brain'), K = memoOf(kb); if (ready(w, k) && dist(w.get(k, 'Position'), w.get(e, 'Position')) < 7) { K.lesson = { mom: e, until: tick + 700 }; kb.asleep = false; kb.nextThink = tick; } }
        return 'RUNNING';
      }
      soak(ctx, e);
      if (job.phase === 'out') { if (!gettingOut(ctx, e, job, LAZY)) return 'RUNNING'; if (job.kid) { M.swims = true; M.lesson = null; count(grid, 'nutriaAprendeANadar'); } else M.teachAt = tick + 400; return 'DONE'; }
      const s = b.sw; if (!s) return 'FAIL';
      s.under = false; if (++job.t > job.long) { job.phase = 'out'; return 'RUNNING'; }
      if (job.kid) {
        const q = w.has(M.lesson?.mom, 'Brain') ? w.get(M.lesson.mom, 'Brain').sw : null; job.label = job.t < 110 ? '¡Patalea para no hundirse!' : 'Ya flota: nada al lado de su madre'; if (job.t < 110 && job.t % 22 === 0) burst(s.x, s.y, 'splash', rng);
        const a = job.t / 26 + e, x = (q?.x ?? s.x) + Math.cos(a) * 0.8, y = (q?.y ?? s.y) + Math.sin(a) * 0.6; if (wetAt(grid, x, y)) paddle(ctx, e, x, y, job.t < 110 ? 0.012 : 0.026);
      } else { job.label = 'Les enseña a nadar a sus crías'; if (!job.to || paddle(ctx, e, job.to[0], job.to[1], 0.012)) job.to = roam(ctx, s, 0.8, 1.8); }
      return 'RUNNING';
    },
    end: leaveWater,
  },
};
// La cría que ya nada pesca donde está su madre.
const w0 = ({ w }, e) => { const m = w.get(e, 'Family')?.mother; return !grown(w, e) && m != null && w.has(m, 'Health') && !w.get(m, 'Brain').inDen ? w.get(m, 'Position') : null; };
const nearestShore = (grid, p, r = 3) => { let best = null, bd = r; for (const s of shores(grid)) { const d = Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y); if (d < bd) { bd = d; best = s; } } return best; };
const dart = (f, s, rng) => { const a = Math.atan2(f.y - s.y, f.x - s.x) + (rng() - 0.5) * 1.4; f.s = 'flee'; f.prey = null; f.t = 40; f.tx = f.x + Math.cos(a) * 1.8; f.ty = f.y + Math.sin(a) * 1.8; };
const invite = (w, o, by, tick) => { memoOf(w.get(o, 'Brain')).join = { e: by, until: tick + 260 }; };
const hungryKid = ({ w }, e) => kidsOf(w, e).find(k => !w.get(k, 'Brain').kit && w.get(k, 'Needs').hunger < 0.7 && dist(w.get(k, 'Position'), w.get(e, 'Position')) < 12) ?? null;
// Las marcas que todavía huelen.
export function marks(grid, tick) { const L = (grid.spraints ??= []); if (L.length && tick - L[0].t > 3 * TPD) grid.spraints = L.filter(m => tick - m.t < 3 * TPD); return grid.spraints; }
function more(ctx, e, job) {
  const n = ctx.w.get(e, 'Needs'); drop(ctx, e, job); job.t = 0; job.to = null; job.legs = 0; job.miss = Math.max(0, job.miss - 2);
  if (job.scared) return 'DONE';                                            // de esa agua la corrieron: termina de comer y elige otra
  job.phase = n.hunger < 0.9 ? ctx.w.get(e, 'Brain').sw ? 'search' : 'look' : 'out'; return !ctx.w.get(e, 'Brain').sw && job.phase === 'out' ? 'DONE' : 'RUNNING';
}
// Un bocado: de a poco, así lo que ya comió no se pierde si la interrumpen. false cuando terminó: no queda nada, o era grande y no le entra más.
function chew(ctx, job, n, long) {
  const m = job.meal; m.left -= 1 / long; n.hunger = Math.min(1, n.hunger + m.v / long);
  if (m.left > 1e-6 && !(n.hunger >= 1 && m.left > 0.12 && m.L > BIG)) return true;
  if (m.left > 1e-6) job.full = true; else job.meal = null;
  return false;
}
// Deja en el lugar lo que no comió. Es carne de verdad: la encuentra otro, o se pudre.
function drop({ w, grid, tick }, e, job) {
  const m = job.meal; job.meal = null; if (!m || m.left <= 0.12) return;
  const p = w.get(e, 'Position'); if (!p) return;
  leaveHalf(w, m.look, p.x, p.y, p.face ?? 1, m.left, 'nutria', tick); count(grid, job.full ? 'nutriaDejaSobra' : 'nutriaSueltaPez'); job.full = false;
}
// Come en tierra, agarrando el pescado con las manos. Si tiene crías con hambre cerca, se lo deja a la que más lo necesita.
function bankMeal(ctx, e, job) {
  const { w, tick, grid } = ctx, n = w.get(e, 'Needs'), k = hungryKid(ctx, e), p = w.get(e, 'Position');
  job.call = false;
  if (k != null && n.hunger > 0.35) {
    job.call = true;                                                       // parada, con el pez en la boca (render/mouthful.js)
    job.label = 'Llama a su cría para darle el pescado'; const kb = w.get(k, 'Brain'), q = w.get(k, 'Position'); if (job.t % 60 === 0) floatText(p.x, p.y - 0.8, '¡Fiii!', '#d8e8f0');
    if (dist(p, q) < 1.6) { const kn = w.get(k, 'Needs'); kn.hunger = Math.min(1, kn.hunger + job.meal.v * job.meal.left * 1.3); kb.hold = { until: tick + 70, label: 'Come lo que le trajeron', score: 4, fare: { k: job.meal.k, sp: job.meal.sp, L: job.meal.L, left: job.meal.left } }; kb.nextThink = tick; job.meal = null; count(grid, 'nutriaConvida'); return more(ctx, e, job); }
    if (!kb.sw && job.t % 40 === 0 && !w.get(k, 'Mover').path.length) { kb.asleep = false; kb.hold = null; goTo(ctx, k, Math.floor(p.x), Math.floor(p.y), { adjacent: true, maxNodes: 600 }); }
    if (++job.t < 200) return 'RUNNING';
    job.call = false;
  }
  const long = 60 + job.meal.L * 70; job.label = `Come ${job.name} en la orilla`; if (chew(ctx, job, n, long)) return 'RUNNING';
  count(grid, 'nutriaComeEnTierra'); return more(ctx, e, job);
}

export function otterThought(w, e, tick) {
  if (!isOtter(w, e)) return '';
  const b = w.get(e, 'Brain'), j = b.job, M = memoOf(b);
  switch (j?.type) {
    case 'LeaveIce': return j.phase === 'out' ? 'Tierra, por fin.' : 'Esto es puro hielo: acá no puedo cavar. Me voy a la costa.';
    case 'Rinse': return j.phase === 'wash' ? 'Ahh. Agua dulce, por fin.' : j.phase === 'out' ? 'Ya no me pica nada.' : 'La sal del mar me pica y me enfría. Voy a lavarme.';
    case 'Fish': return j.phase === 'chase' ? '¡Ese! ¡Ese no se me escapa!' : j.phase === 'bank' ? 'Mmm. Lo grande se come sentada, en tierra.' : j.phase === 'float' ? 'Este es chico: me lo como acá nomás.' : j.phase === 'search' ? 'Con los bigotes siento por dónde pasan.' : j.meal ? 'Pesa. A la orilla con él.' : 'Tengo hambre: al agua.';
    case 'Groom': return M.salt > 0.35 ? M.fresh === null ? 'Tengo sal hasta en las orejas, y acá no hay agua dulce.' : 'Esta sal no sale peinándome: voy a tener que lavarme.' : 'Si el pelo no queda limpio, el agua fría me llega a la piel.';
    case 'Spraint': return j.mark && !j.read ? 'Por acá pasó otra. A ver quién era...' : 'Que sepan que esta orilla la uso yo.';
    case 'Court': return 'Este olor... ¿por dónde andará?';
    case 'WaterPlay': return j.met ? '¡A que no me agarrás!' : 'Porque sí. Porque es lindo.';
    case 'DiveAway': return j.phase === 'hide' ? 'Quieta. Solo la nariz afuera.' : '¡Al agua, al agua!';
    case 'SwimLesson': return j.kid ? j.phase === 'float' ? j.t < 110 ? '¡Mamá! ¡Está fría y no hay piso!' : '¡Floto! ¡Miren, floto!' : 'Yo ahí no me meto...' : 'Dale, que no pasa nada. Yo estoy acá.';
    case 'FindKid': return '¿Dónde te metiste? ¡Fiii! ¡Contestame!';
    case 'HoleUp': return 'A dormir a la guarida. Salgo cuando baje el sol.';
  }
  return '';
}

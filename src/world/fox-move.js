// La mudanza de los cachorros. A una zorra que siente que descubrieron su madriguera (gente, lobos u osos que dan vueltas por la entrada,
// alguien que escarba, la boca rota o inundada) no le sirve quedarse: busca otra cueva lejos de ahí, la agranda o la cava, y lleva a los
// cachorros de a uno, colgando de la boca por el cuero del cuello. El cachorro se queda duro y quieto. Los más grandes la siguen a pie.
// · brain.fuss: la intranquilidad de la madre (0 a más de 1). Sube con cada susto junto a la boca y se le va en un día sin sustos.
// · brain.moving: { from, since } la madriguera que deja. brain.held (en el cachorro): quién lo lleva.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { findPath } from '../ai/pathfinding.js';
import { tileOf } from '../ai/senses.js';
import { mindOf, remember } from '../ai/mind.js';
import { count } from '../ai/ethology.js';
import { lifeStage } from '../entities/spawn.js';
import { burrowById, hideable, note } from './warren.js';

const BIG = 3.2, FAR = 9;                                                  // BIG: desde qué día caminan solos; FAR: cuánto se aleja, por lo menos (casillas)
const ageOf = (w, e) => (w.get(e, 'Age')?.ticks ?? 0) / TPD, live = (w, e) => e != null && w.has(e, 'Health');
const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

// Lo intranquila que está (desde denScores, cada vez que piensa). scare: qué hay ahora junto a la boca, o null.
export function fussOver(ctx, e, home, cubs, scare) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), dt = Math.min(60, tick - (b.fussAt ?? tick)); b.fussAt = tick;
  const hurt = (home.dmg ?? 0) > 0.4 || (home.raid?.until ?? 0) > tick;
  b.fuss = Math.min(2, Math.max(0, (b.fuss ?? 0) + (scare || hurt ? dt / (TPD * 0.16) : -dt / TPD)));
  if (b.moving) {
    const left = cubs.some(c => w.get(c, 'Brain').warren === b.moving.from);
    const dug = b.warren !== b.moving.from && burrowById(ctx.grid, b.warren)?.prog > 0;   // si la nueva ya está empezada no la deja a medias: cavarla le puede llevar más de dos días
    if (!left || tick - b.moving.since > (dug ? 4 : 2.5) * TPD) { b.moving = null; b.fuss = 0; b.movedAt = tick; }
    return;
  }
  if (b.fuss < 1.5 - mindOf(w, e).nervous || tick - (b.movedAt ?? -1e9) < TPD || cubs.some(c => ageOf(w, c) < 0.25)) return;   // la nerviosa se va antes
  b.moving = { from: home.id, since: tick, why: scare ?? (hurt ? 'daño' : null) }; remember(b, 'danger', home.x, home.y, tick, 1.5, scare ?? 'fox');
  note(home, tick, 'La madre no se siente segura y busca otra madriguera'); count(ctx.grid, 'zorraInquieta');
}
// ¿Le sirve ese lugar para mudarse? Lejos de la que deja.
export const awayFrom = (grid, b, x, y) => { const o = b.moving && burrowById(grid, b.moving.from); return !o || Math.hypot(o.x - x, o.y - y) >= FAR; };
// La madriguera nueva, si ya hay lugar para esconder a los cachorros.
const newDen = (grid, b) => { const o = b.moving && b.warren !== b.moving.from ? burrowById(grid, b.warren) : null; return o?.sp === 'fox' && hideable(o) ? o : null; };
const toCarry = (w, b, cubs) => cubs.filter(c => live(w, c) && w.get(c, 'Brain').warren === b.moving?.from);
export const readyToMove = (ctx, e, cubs) => { const b = ctx.w.get(e, 'Brain'); return !!newDen(ctx.grid, b) && toCarry(ctx.w, b, cubs).length > 0; };

function drop(w, c, tick) {
  const cb = w.get(c, 'Brain'); if (cb?.held == null) return;
  cb.held = null; cb.asleep = false; if (cb.job?.type === 'DenCarried') cb.job = null; cb.nextThink = tick;
  if (cb.warren != null) cb.kit = false;                                    // lo soltó por el camino: vuelve a pie a la que era su casa
}
export const MOVE_JOBS = cubsOf => ({
  DenMove: {
    label: 'Va a buscar a un cachorro para mudarlo',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), o = newDen(grid, b), p = w.get(e, 'Position');
      const list = o ? toCarry(w, b, cubsOf(w, e, tick)).sort((x, y) => gap(w.get(x, 'Position'), p) - gap(w.get(y, 'Position'), p)) : [];
      job.t = 0; job.id = o?.id; job.cub = list[0]; job.ok = !!list.length && goTo(ctx, e, ...tileOf(w.get(job.cub, 'Position')), { maxNodes: 3000 });
    },
    step(ctx, e, job) {
      if (!job.ok || ++job.t > 2500) return 'FAIL';
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), o = burrowById(grid, job.id), c = job.cub, p = w.get(e, 'Position');
      if (!o || !live(w, c) || lifeStage(w, c) !== 'young') return 'FAIL';
      const cb = w.get(c, 'Brain'), q = w.get(c, 'Position'), M = w.get(e, 'Mover');
      if (!job.hold) {
        if (M.path.length && gap(p, q) > 0.9) return 'RUNNING';               // con el hocico al lado alcanza: el centro de la casilla lo ocupa el cachorro
        if (gap(p, q) > 1.8) { job.again = (job.again ?? 0) + 1; return job.again > 4 || !goTo(ctx, e, ...tileOf(q), { maxNodes: 1500 }) ? 'FAIL' : 'RUNNING'; }
        if (!goTo(ctx, e, o.x, o.y, { maxNodes: 4000 })) return 'FAIL';
        if (ageOf(w, c) >= BIG) {                                          // ya camina bien: lo llama y va detrás
          for (const k of toCarry(w, b, cubsOf(w, e, tick))) if (ageOf(w, k) >= BIG) { const kb = w.get(k, 'Brain'); kb.warren = o.id; kb.home = [o.x, o.y]; kb.kit = false; kb.inDen = false; kb.burrow = null; kb.asleep = false; kb.job = null; kb.nextThink = tick; }
          job.hold = 'call'; job.label = 'Se muda, con los cachorros atrás';
        } else {
          Object.assign(cb, { held: e, kit: cb.kit, inDen: false, burrow: null, asleep: true, job: { type: 'DenCarried' } });
          job.hold = 'mouth'; job.label = 'Lleva a un cachorro en la boca a la madriguera nueva';
        }
      }
      if (job.hold === 'mouth' && cb.held !== e) return 'FAIL';
      const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y);
      if (M.path.length && d > 0.9) return 'RUNNING';
      if (d > 1.6) return 'FAIL';
      if (job.hold === 'mouth') {
        cb.held = null; cb.warren = o.id; cb.home = [o.x, o.y]; cb.job = null; cb.nextThink = tick; q.x = o.x + 0.5; q.y = o.y + 0.5; cb.asleep = false;
        if (cb.kit) { cb.inDen = true; cb.burrow = o.id; }
        count(grid, 'zorraMudaCachorro');
      }
      o.used = tick; o.owner = e;
      if (!toCarry(w, b, cubsOf(w, e, tick)).length) { b.moving = null; b.fuss = 0; b.movedAt = tick; note(o, tick, 'La madre mudó acá a sus cachorros, uno por uno'); count(grid, 'zorraSeMuda'); }
      return 'DONE';
    },
    end(ctx, e, job) { if (job.cub != null && ctx.w.has(job.cub, 'Brain') && ctx.w.get(job.cub, 'Brain').held === e) drop(ctx.w, job.cub, ctx.tick); },
  },
  // Colgando de la boca de la madre: duro y quieto.
  DenCarried: {
    label: 'Colgando de la boca de su madre, bien quieto',
    step(ctx, e) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), m = b.held, j = live(w, m) ? w.get(m, 'Brain').job : null;
      if (j?.type !== 'DenMove' || j.cub !== e) { drop(w, e, tick); return 'DONE'; }
      const p = w.get(m, 'Position'), q = w.get(e, 'Position'), f = p.face ?? 1;
      q.x = p.x + f * 0.42; q.y = p.y + 0.04; q.face = f; q.dir = 'side'; w.get(e, 'Mover').path.length = 0; b.asleep = true;
      return 'RUNNING';
    },
  },
});

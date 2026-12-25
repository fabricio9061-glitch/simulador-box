// Lo que hace el cazador con lo que le sobró de la presa (ai/larder.js): el oso lo tapa con tierra y ramas y se echa al
// lado a cuidarlo; el lobo se echa cerca con la manada; el zorro lo lleva un poco más allá, lo entierra y se acuerda dónde;
// la serpiente, con la presa entera adentro, se queda quieta haciendo la digestión. Cuando le vuelve el hambre, vuelve a
// comer (el trabajo de cazar, animal-jobs.js: Hunt, va primero a su presa).
import { findPath } from '../pathfinding.js';
import { closeIn, bodyFood } from '../reach.js';
import { SPECIES } from '../../data/species.js';
import { tileOf, threatNear } from '../senses.js';
import { KEEP, myKill, forgetKill, cover, guardKill, dirt } from '../larder.js';
import { remember, dangerAt } from '../mind.js';
import { learnFear } from '../learning.js';
import { floatText } from '../../core/fx.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const gates = ctx.w.get(e, 'Mover').gates ?? !!SPECIES[ctx.w.get(e, 'Species').id].opensGates;
  const path = findPath(ctx.grid, x, y, tx, ty, { gates, ...opts });
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const moving = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const LIE = 0.22;                                                         // echado al lado: el cuerpo contra el de la presa, sin taparla
const DIG = { cover: 150, bury: 110 };                                    // lo que tarda en taparlo (o enterrarlo)

// Un lugar para el escondite del zorro: unos pasos más allá, al pie de una mata o un árbol si hay, donde no lo asustaron.
function cacheSpot(ctx, e, x, y) {
  const { grid, rng } = ctx, b = ctx.w.get(e, 'Brain');
  let best = null, bs = 1e9;
  for (let k = 0; k < 24; k++) {
    const a = rng() * Math.PI * 2, r = 3 + rng() * 6, tx = Math.floor(x + Math.cos(a) * r), ty = Math.floor(y + Math.sin(a) * r);
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty)) continue;
    const i = ty * grid.w + tx, near = (grid.bush?.[i] || grid.tree?.[i - grid.w]) ? 0 : 2;
    const s = near + dangerAt(b, tx, ty) * 4 + rng();
    if (s < bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}
// Un lugar para dormir pegado a la presa, del lado donde está.
function bedSpot(ctx, e, k) {
  const { grid } = ctx, p = ctx.w.get(e, 'Position'), r = 1;
  const a = Math.atan2(p.y - k.y, p.x - k.x);
  for (let t = 0; t < 8; t++) {
    const aa = a + t * 0.8, tx = Math.floor(k.x + Math.cos(aa) * r), ty = Math.floor(k.y + Math.sin(aa) * r);
    if (grid.inside(tx, ty) && grid.passable(tx, ty)) return [tx, ty];
  }
  return tileOf(k);
}

export const LARDER_JOBS = {
  Larder: {
    label: 'Cuida lo que cazó',
    start(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id;
      job.t = 0; job.style = KEEP[id];
      if (b.digest && tick < b.digest) { job.phase = 'digest'; w.get(e, 'Mover').path.length = 0; return; }
      const k = myKill(w, b, tick);
      if (!k) { job.phase = 'none'; return; }
      job.kid = k.car.kid;
      if (job.style === 'bury' && !k.car.hid) { job.phase = 'fetch'; goTo(ctx, e, ...tileOf(k), { adjacent: true, maxNodes: 1200 }); job.label = 'Vuelve a buscar lo que le sobró'; }
      else if (job.style === 'cover' && !k.car.hid) { job.phase = 'go'; goTo(ctx, e, ...tileOf(k), { adjacent: true, maxNodes: 1200 }); job.label = 'Va a tapar lo que le sobró'; }
      else { job.phase = 'guard'; if (!goTo(ctx, e, ...tileOf(k), { adjacent: true, maxNodes: 1200 })) job.phase = 'none'; job.label = 'Se echa al lado de su presa'; }
    },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), p = w.get(e, 'Position'), id = w.get(e, 'Species').id;
      const fem = w.get(e, 'Sex')?.sex === 'F';
      job.t++;
      if (job.phase === 'none') return 'FAIL';
      if (job.phase === 'digest') {                                      // la serpiente con la presa adentro: quieta
        b.resting = true;
        job.label = 'Haciendo la digestión: se tragó la presa entera';
        if (tick >= (b.digest ?? 0) || job.t > 900 || threatNear(w, e)) { if (tick >= (b.digest ?? 0)) b.digest = null; return 'DONE'; }
        return 'RUNNING';
      }
      const k = myKill(w, b, tick);
      if (!k || k.car.kid !== job.kid) return 'DONE';
      const car = k.car, q = w.get(k.e, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (job.phase === 'fetch') {                                       // el zorro va a buscarlo para llevárselo
        if (moving(ctx, e) && !job.near && job.t < 600) return 'RUNNING';
        if (d > 2.3) return job.t < 600 ? (goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 1200 }) ? 'RUNNING' : 'FAIL') : 'FAIL';
        const at = closeIn(ctx, e, bodyFood(w, k.e), job);               // la agarra con la boca
        if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
        job.near = null;
        const s = cacheSpot(ctx, e, q.x, q.y);
        if (!s || !goTo(ctx, e, s[0], s[1], { maxNodes: 800 })) { job.phase = 'dig'; job.dug = 0; return 'RUNNING'; }   // no hay dónde: lo entierra ahí mismo
        job.phase = 'carry'; job.label = 'Se lleva lo que sobró en la boca, para esconderlo';
        return 'RUNNING';
      }
      if (job.phase === 'carry') {                                       // lo lleva colgando de la boca
        const f = p.face ?? 1;
        q.x = p.x + f * 0.35; q.y = p.y + 0.05; q.face = f;
        if (moving(ctx, e) && job.t < 900) return 'RUNNING';
        job.phase = 'dig'; job.dug = 0; return 'RUNNING';
      }
      if (job.phase === 'go') {
        if (moving(ctx, e) && !job.near && job.t < 600) return 'RUNNING';
        if (d > 2.3) return 'FAIL';
        const at = closeIn(ctx, e, bodyFood(w, k.e), job);
        if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
        job.phase = 'dig'; job.dug = 0; return 'RUNNING';
      }
      if (job.phase === 'dig') {                                         // escarba y lo tapa con las manos y el hocico
        w.get(e, 'Mover').path.length = 0;
        if (Math.abs(q.x - p.x) > 0.05) p.face = q.x >= p.x ? 1 : -1;
        job.dug++;
        car.how = job.style === 'bury' ? 'buried' : 'soil';
        const need = DIG[job.style] ?? 120;
        car.hid = Math.min(0.95, job.dug / need);
        dirt(q.x, q.y - 0.2, rng);
        job.label = job.style === 'bury' ? 'Cava un pozo, entierra lo que sobró y lo tapa con el hocico' : 'Tapa lo que sobró con tierra, pasto y ramas';
        if (job.dug < need) return 'RUNNING';
        cover(car, job.style === 'bury' ? 'buried' : 'soil', tick);
        remember(b, 'food', q.x, q.y, tick, 1, job.style === 'bury' ? 'escondite' : car.id);
        if (rng() < 0.5) floatText(q.x, q.y - 0.9, job.style === 'bury' ? `${fem ? 'La zorra' : 'El zorro'} escondió su comida` : `${fem ? 'La osa' : 'El oso'} tapó su presa`, '#d8c8a0');
        if (job.style === 'bury') return 'DONE';                         // el zorro se va: se acuerda dónde quedó
        job.phase = 'guard'; job.near = null;
        return 'RUNNING';
      }
      // guard: echado cerca, panza llena, con un ojo en la presa
      if (moving(ctx, e) && !job.near) { if (job.t > 700) return 'DONE'; job.label = 'Vuelve junto a su presa'; return 'RUNNING'; }
      if (d > 2.3) { job.near = null; if (!goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 800 })) return 'FAIL'; return 'RUNNING'; }
      const at = closeIn(ctx, e, bodyFood(w, k.e), job, { gap: LIE });   // echado contra ella, no a unos pasos
      if (at === 'no') return 'FAIL';
      if (at === 'going') { b.resting = false; return job.t > 700 ? 'DONE' : 'RUNNING'; }
      if (tick % 15 === 0) {
        const r = guardKill(w, grid, k.e, { ecs: e }, tick, rng);
        if (r === 'lost') {                                              // otro más fuerte: se la deja y se aleja
          const thief = car.ownK; forgetKill(b); b.lostKill = { at: tick, k: car.id, why: 'gone', to: thief };
          if (thief) learnFear(b, thief, 0.08, tick);
          b.retreat = { x: q.x, y: q.y, until: tick + 200 };
          b.resting = false; return 'DONE';
        }
        if (r === 'shoo') { job.shoo = tick; b.resting = false; }
      }
      const alert = tick - (job.shoo ?? -1e9) < 60;
      b.resting = !alert;
      job.alert = alert;
      job.label = alert ? '¡Defiende su presa!' : id === 'bear' ? `${fem ? 'Echada' : 'Echado'} junto a su presa tapada, cuidándola` : id === 'wolf' ? `${fem ? 'Echada' : 'Echado'} al lado de la presa, con la panza llena` : `Cuida lo que cazó`;
      if (n.hunger < 0.8 || job.t > 500) return 'DONE';                // le vuelve el hambre (a comer) o piensa de nuevo
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },
};

// A dormir junto a su presa (el oso y el lobo): devuelve el lugar o null.
export function sleepByKill(ctx, e) {
  const { w, tick } = ctx, id = w.get(e, 'Species').id, style = KEEP[id];
  if (style !== 'cover' && style !== 'stay') return null;
  const k = myKill(w, w.get(e, 'Brain'), tick), p = w.get(e, 'Position');
  if (!k || Math.hypot(k.x - p.x, k.y - p.y) > 16) return null;
  return bedSpot(ctx, e, k);
}

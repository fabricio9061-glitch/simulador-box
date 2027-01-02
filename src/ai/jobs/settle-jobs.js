// Irse a fundar otro pueblo (quién, por qué y adónde: world/settlers.js). Primero pasa por el almacén a cargar provisiones, espera a los demás y
// viaja caminando. Lo que lleva encima es todo lo que va a tener al llegar.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { put, take, countOf } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { CROPS, GOOD_FOOD_LIST } from '../../data/harvest.js';

const FOOD = ['bread', 'wheat', 'berries', 'fish', 'meat', ...GOOD_FOOD_LIST];
// También deja las gavillas que llevaba en brazos, aunque sean de algodón o de semillas.
const UNLOAD = new Set(['wood', 'stone', 'iron', 'gold', 'clay', ...FOOD, ...CROPS.flatMap(c => Object.keys(c.out))]);
const goTo = (ctx, e, tx, ty) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 20000 }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;

// Las ganas: mientras dura el viaje, solo lo frenan la sed, el hambre, el cansancio o un peligro.
export function settleScore(ctx, e) {
  const T = ctx.village?.trek;
  if (!T || !T.members.includes(e)) return 0;
  const n = ctx.w.get(e, 'Needs'), hour = ctx.clock.hour;
  if (n.sleep < (ctx.w.get(e, 'Brain').asleep ? 0.5 : 0.12) || (!T.go && !T.ready.includes(e) && (hour < 5 || hour > 16 || (n.sleep < 0.5 && ctx.tick - T.at < 600)))) return 0;   // antes de salir termina de dormir
  return T.banished && T.go && !T.home ? 1.9 : 1.15;                     // al que echaron, o se escapó, no se queda arando: se va antes que nada
}

export const SETTLE_JOBS = {
  Settle: {
    label: 'Se va a fundar otro pueblo',
    start(ctx, e, job) {
      const { w, village } = ctx, T = (job.T = village?.trek), young = lifeStage(w, e) === 'young';
      if (!T) { job.ok = false; return; }
      job.phase = T.ready.includes(e) || T.home || (T.go && young) ? 'go' : 'pack';
      job.label = job.phase === 'pack' ? (young ? 'Se va con su familia' : 'Junta provisiones para el viaje') : 'De viaje a su nuevo hogar';
      const st = w.get(e, 'Home')?.storage;
      job.ok = job.phase === 'go' ? goTo(ctx, e, ...T.to) : st != null && w.has(st, 'Position') && goTo(ctx, e, ...tileOf(w.get(st, 'Position')));
    },
    step(ctx, e, job) {
      const { w, tick, village } = ctx, T = job.T;
      if (!job.ok) return 'FAIL';
      if (village?.trek !== T) return 'DONE';                             // se fundó, o se dejó para otro día
      if (!arrived(ctx, e)) return 'RUNNING';
      if (job.phase === 'pack') { if (lifeStage(w, e) !== 'young') pack(w, e, T); if (!T.ready.includes(e)) T.ready.push(e); job.phase = 'wait'; job.label = 'Espera a los demás para salir'; }
      if (job.phase === 'wait') {
        if (!T.go) return 'RUNNING';
        job.phase = 'go'; job.label = 'De viaje a su nuevo hogar';
        if (!goTo(ctx, e, ...T.to)) return 'FAIL';
        return 'RUNNING';
      }
      const p = w.get(e, 'Position');
      if (Math.hypot(p.x - T.to[0] - 0.5, p.y - T.to[1] - 0.5) > 3) return tick % 40 ? 'RUNNING' : (goTo(ctx, e, ...T.to) ? 'RUNNING' : 'FAIL');
      if (T.home) T.members = T.members.filter(o => o !== e);
      else if (lifeStage(w, e) !== 'young') T.arrived = tick;
      else { job.label = 'Espera a los grandes'; return 'RUNNING'; }
      return 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').path = []; },
  },
};

// Deja en el almacén lo que traía y carga lo del viaje: madera para la primera fogata y comida, sin vaciarles la despensa a los que se quedan.
function pack(w, e, T) {
  const inv = w.get(e, 'Inventory'), st = w.get(w.get(e, 'Home').storage, 'Inventory');
  if (!inv || !st) return;
  // Descuenta de un lado solo lo que entró en el otro.
  const move = (from, to, k, limit = Infinity) => {
    const n = Math.min(limit, countOf(from, k));
    if (n > 0) take(from, k, put(to, k, n));
  };
  for (const k of Object.keys(inv.items)) if (UNLOAD.has(k)) move(inv, st, k);
  const adults = Math.max(1, T.members.filter(o => lifeStage(w, o) !== 'young').length), wood = Math.min(5, Math.ceil(8 / adults) + 1);
  move(st, inv, 'wood', wood); move(st, inv, 'seeds', 1); move(st, inv, 'vseeds', 1);
  for (const k of FOOD) move(st, inv, k, Math.floor(countOf(st, k) / 3));
}

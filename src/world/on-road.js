// El que anda de viaje comerciando (ai/jobs/trade-jobs.js): duerme donde lo agarra la noche y se calienta en el fuego del pueblo que tiene más cerca,
// en vez de desandar el camino hasta su casa. Antes iba y venía sin llegar nunca a ningún lado.
import { allVillages } from './kingdoms.js';

export const onRoad = (w, e) => { const T = w.get(e, 'Brain')?.trade; return !!T && T.phase !== 'load' && T.phase !== 'dock'; };
export function nearTown(ctx, e) {
  if (!onRoad(ctx.w, e)) return ctx.village;
  const T = ctx.w.get(e, 'Brain').trade, u = allVillages(ctx.root).find(v => (v.id ?? 0) === T.to), p = ctx.w.get(e, 'Position'), far = v => (v?.center ? Math.hypot(v.center[0] - p.x, v.center[1] - p.y) : Infinity);
  return far(u) < far(ctx.village) ? u : ctx.village;
}

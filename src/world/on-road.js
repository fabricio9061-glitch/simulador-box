// El que anda de viaje comerciando (ai/jobs/trade-jobs.js) o llevando un recado (ai/jobs/envoy-jobs.js): duerme donde lo agarra la noche y se calienta en el fuego del pueblo que tiene más cerca,
// en vez de desandar el camino hasta su casa. Antes iba y venía sin llegar nunca a ningún lado.
import { allVillages } from './kingdoms.js';

const tripOf = (w, e) => w.get(e, 'Brain')?.trade ?? w.get(e, 'Brain')?.envoy ?? w.get(e, 'Brain')?.tie ?? null;
export const onRoad = (w, e) => { const T = tripOf(w, e); return !!T && T.phase !== 'load' && T.phase !== 'dock' && T.phase !== 'build'; };
export function nearTown(ctx, e) {
  if (!onRoad(ctx.w, e)) return ctx.village;
  const T = tripOf(ctx.w, e), u = allVillages(ctx.root).find(v => (v.id ?? 0) === T.to), p = ctx.w.get(e, 'Position'), far = v => (v?.center ? Math.hypot(v.center[0] - p.x, v.center[1] - p.y) : Infinity);
  return far(u) < far(ctx.village) ? u : ctx.village;
}

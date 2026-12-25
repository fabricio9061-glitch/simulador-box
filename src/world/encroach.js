// Construir del otro lado de la frontera. Quien manda en un pueblo puede mirar con ganas la tierra del vecino: lo decide su carácter, cuánto lugar
// le queda, cómo se llevan y si ya lo echaron (landHunger). Si se anima, la próxima casa va apenas pasada la frontera (landSite).
// · Mientras la levantan la tierra sigue siendo del vecino: si los ven, van a echarlos (claims.js) y la obra se abandona (dropSite).
// · Terminada, la casa trae su tierra (claimLand, townplan.js): la frontera se corre, el vecino pierde ese pedazo y no lo perdona.
// village.eyeing: de quién quiere tierra y hasta cuándo. village.grabs: las obras que hizo del otro lado y todavía no terminó.
import { TICKS_PER_DAY } from '../core/time.js';
import { allVillages, factionOf, territorySystem } from './kingdoms.js';
import { realmId } from './realm.js?v=323';
import { temperOf } from './society.js?v=323';
import { nameOf } from './family.js';
import { mindOf } from '../ai/mind.js';
import { BUILD, KINDS, demolish } from './build.js';
import { put } from '../entities/inventory.js';
import { canHut, hutSite, spacious } from './housing.js';
import { chooseSite, landField } from './townplan.js';
import { log, offend } from './claims.js?v=323';

const TPD = TICKS_PER_DAY, NEAR = 5, SHY = 8 * TPD, REST = 4 * TPD;      // NEAR: cuánto se mete como mucho; SHY: lo que dura el escarmiento; REST: entre una casa y la otra
const WALLS = new Set([BUILD.PALISADE, BUILD.WALL, BUILD.GATE]);
const realmAt = (grid, id) => grid.terrRealm?.[id] ?? id;

// Con qué pueblos de otro reino comparte frontera y cuántas casillas.
function neighbours(grid, v) {
  const W = grid.w, T = grid.terr, id = v.id ?? 0, out = new Map();
  for (let i = W; i < T.length - W; i++) if (T[i] === id) for (const d of [1, -1, W, -W]) { const o = T[i + d]; if (o >= 0 && o !== id && realmAt(grid, o) !== realmId(v)) out.set(o, (out.get(o) ?? 0) + 1); }
  return out;
}
// Las ganas de quien manda de quedarse con tierra de otro.
export function landHunger(w, v, o, cramped, tick) {
  const r = v.relations?.[o];
  if (r?.state === 'ally') return -1;
  const t = temperOf(w, v.leader);
  let s = 0.1 + mindOf(w, v.leader).bold * 0.3 + (t === 'tirano' ? 0.3 : t === 'generoso' ? -0.35 : 0) - (r?.opinion ?? 0) * 0.5 + (cramped ? 0.45 : 0);
  if (r?.state === 'war') s += 0.15;
  if (r?.peaceAt != null && tick - r.peaceAt < 6 * TPD) s -= 0.4;           // recién firmaron la paz
  if ((v.landShy?.[o] ?? 0) > tick) s -= 0.5;                               // ya los echaron una vez
  return s;
}
// Dónde poner la casa: apenas pasada la frontera, lejos de los edificios y la muralla del otro.
export function landSite(grid, v, tick) {
  const E = v.eyeing, T = grid.terr, W = grid.w, id = v.id ?? 0;
  if (!E || E.until < tick || !T || v.grabs?.length) return null;
  const close = (x, y) => {
    let mine = false;
    for (let dy = -NEAR; dy <= NEAR; dy++) for (let dx = -NEAR; dx <= NEAR; dx++) { if (!grid.inside(x + dx, y + dy)) continue; const j = (y + dy) * W + x + dx; if (WALLS.has(grid.built[j]) || WALLS.has(grid.plan[j])) return false; if (T[j] === id) mine = true; }
    return mine;
  };
  return chooseSite(grid, v, 'hut', { land: landField(grid, v.center, 50), fits: (x, y) => T[y * W + x] === E.o && canHut(grid, x, y) && spacious(grid, x, y) && close(x, y) });
}
export function startGrab(grid, v, i, tick) {
  (v.grabs ??= []).push({ i, o: v.eyeing.o, at: tick }); v.grabAt = tick; v.eyeing = null;
}
export const grabAt = (v, i) => v?.grabs?.find(g => g.i === i) ?? null;
// Abandonan la obra: el material que ya habían llevado vuelve al almacén.
export function dropSite(w, grid, v, i, tick, chased = false) {
  const g = grabAt(v, i); if (!g) return;
  v.grabs = v.grabs.filter(q => q !== g);
  const k = KINDS[grid.plan[i]], st = v.storage != null ? w.get(v.storage, 'Inventory') : null;
  if (k && grid.planHave[i] > 0 && st) put(st, k.item, grid.planHave[i]);
  if (grid.plan[i]) demolish(grid, i % grid.w, (i / grid.w) | 0);
  if (chased) (v.landShy ??= {})[g.o] = tick + SHY;
}

export function encroachSystem(w, grid, root, tick) {
  if (!root || !grid.terr || tick % 100) return;
  const towns = allVillages(root), byId = id => towns.find(t => (t.id ?? 0) === id);
  for (const v of towns) for (const g of [...v.grabs ?? []]) {
    const tv = byId(g.o);
    if (grid.plan[g.i] === BUILD.HUT) { if (!tv || realmId(tv) === realmId(v)) v.grabs = v.grabs.filter(q => q !== g); else if (tick - g.at > 5 * TPD) dropSite(w, grid, v, g.i, tick); continue; }   // nadie se animó a hacerla
    if (grid.newHuts?.includes(g.i)) continue;                               // recién terminada: housing.js la está por entregar
    v.grabs = v.grabs.filter(q => q !== g);
    const x = g.i % grid.w, y = (g.i / grid.w) | 0;
    const up = v.huts?.some(h => { const p = w.has(h, 'Structure') && w.get(h, 'Position'); return p && Math.floor(p.x) === x && Math.floor(p.y) === y; });
    if (!up || !tv || realmId(tv) === realmId(v)) continue;
    territorySystem(grid, root, tick, true, true);
    offend(w, root, tv, v, 'land', 1.5); (grid.eth ??= {}).tomaTierra = (grid.eth.tomaTierra ?? 0) + 1;
    for (const t of [v, tv]) log(t, tick, `${factionOf(v).name} levantó una casa en tierra de ${factionOf(tv).name}: ese pedazo ahora es de ${factionOf(v).name}`);
  }
  if (tick % TPD !== TPD / 4 || towns.length < 2) return;
  for (const v of towns) {
    if (!v.center || v.auto === false || v.leader == null || !w.has(v.leader, 'Person') || v.grabs?.length || tick - (v.grabAt ?? -1e9) < REST) continue;
    if (w.get(v.storage, 'Structure')?.kind === 'stash') continue;            // todavía ni armaron el campamento
    const near = neighbours(grid, v); if (!near.size) continue;
    const cramped = !hutSite(grid, v);
    const best = [...near].map(([o, n]) => [landHunger(w, v, o, cramped, tick) + Math.min(0.05, n * 0.002), o]).sort((a, b) => b[0] - a[0])[0];
    if (best[0] <= 0.55) continue;
    if (v.eyeing?.o !== best[1]) log(v, tick, `${nameOf(w, v.leader)} mira con ganas la tierra de ${factionOf(byId(best[1])).name}${cramped ? ': acá ya no hay lugar para otra casa' : ''}`);
    v.eyeing = { o: best[1], until: tick + 1.2 * TPD };
  }
}

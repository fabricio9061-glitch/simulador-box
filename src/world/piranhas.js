// Pirañas: lo que las distingue de los otros peces del lago (que nadan, crecen y desovan igual: pond-life.js). Cómo son de verdad:
// · Andan en cardumen para cuidarse de las garzas, los cocodrilos y los peces grandes, no para cazar.
// · Son sobre todo carroñeras: limpian entre todas el animal que se murió en el agua. También comen peces chicos, bichos y algas.
// · Casi nunca muerden a alguien vivo. Lo hacen cuando están muertas de hambre, cuando el lago baja y quedan apretadas, o cuando
//   se les acercan al nido, que cuida el macho. Y casi siempre es un mordisco suelto.
import { fed } from './vitals.js';
import { attacked, die } from './critter-mind.js';
import { steer } from './steer.js';
import { burst } from '../core/fx.js';
import { nipped } from '../ai/struck.js?v=810';

export const PIRANHA = 5;
const CATFISH = 11;                                                       // el bagre también limpia lo muerto (lo demás de él, en fish-ways.js)
const LOW = 35;                                                          // con el lago a menos de esto, quedan apretadas
const lakeAt = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); if (!grid.inside(tx, ty)) return -1; const i = ty * grid.w + tx; return grid.lakeWet?.[i] ? grid.lakeId[i] : -1; };
// Cada 10 ticks: qué hay flotando muerto y quién anda nadando en cada lago con pirañas.
export function piranhaTick(w, grid, tick, env) {
  const cs = grid.critterState;
  if (tick % 10 && cs._pir) return;
  const by = cs._pir = new Map();
  for (const [id, P] of env.pond ?? []) if (P.fish.some(f => f.sp === PIRANHA || f.sp === CATFISH)) by.set(id, { meat: [], swim: [], roe: (cs.roe?.[id] ?? []).filter(r => r.sp === PIRANHA) });
  if (!by.size || !w) return;
  for (const e of w.query('Carcass', 'Position')) { const p = w.get(e, 'Position'), l = by.get(lakeAt(grid, p.x, p.y)); if (l && w.get(e, 'Carcass').meat > 0.2) l.meat.push({ e, x: p.x, y: p.y }); }
  for (const e of w.query('Mover', 'Position', 'Health')) { if (!(w.get(e, 'Mover').swim > 1) || w.has(e, 'Carcass')) continue; const p = w.get(e, 'Position'); by.get(lakeAt(grid, p.x, p.y))?.swim.push({ e, x: p.x, y: p.y }); }
  for (const c of grid.critters) if (c.swim > 1 && !c.gone) by.get(lakeAt(grid, c.x, c.y))?.swim.push({ c, x: c.x, y: c.y });
}
const near = (l, c, r) => { let best = null, bd = r; for (const q of l) { const d = Math.hypot(q.x - c.x, q.y - c.y); if (d < bd) { bd = d; best = q; } } return best; };
// true si se ocupó (va hacia la carroña, la come, muerde o cuida el nido).
export function piranhaStep(grid, rng, c, tick, L) {
  const l = grid.critterState._pir?.get(L.id), w = grid._w;
  if (L.sea) { c.salt = (c.salt ?? 0) + 1; if (c.salt > 900) { die(c, 'agua salada'); return true; } } else if (c.salt) c.salt = 0;   // es de agua dulce
  if (!l || !w || (c.sz ?? 1) < 0.5) return false;
  const swim = (x, y, v) => steer(c, x, y, v, { turn: 0.4, wet: (a, b) => lakeAt(grid, a, b) === L.id, near: 0.1 });
  if (c.s === 'pick') {                                                  // arranca un pedacito, se corre y vuelve
    const car = c.meat0 != null && w.has(c.meat0, 'Carcass') ? w.get(c.meat0, 'Carcass') : null, p = car && w.get(c.meat0, 'Position');
    if (!car || car.meat <= 0.1 || (c.vf ?? 1) >= 0.99 || lakeAt(grid, p.x, p.y) !== L.id || --c.t <= 0) { c.s = 'swim'; c.t = 0; c.meat0 = null; return false; }
    if (c.back > 0) { c.back--; swim(c.tx, c.ty, 0.03); return true; }
    if (!swim(p.x, p.y, 0.045) && Math.hypot(p.x - c.x, p.y - c.y) > 0.3) return true;
    car.meat = Math.max(0, car.meat - 0.08); fed(c, 0.08); c.ate = 'carroña'; c.fx = p.x; c.fy = p.y; c.fAt = tick;
    const a = rng() * 6.283; c.tx = p.x + Math.cos(a) * 0.8; c.ty = p.y + Math.sin(a) * 0.6; c.back = 18 + Math.floor(rng() * 20);
    if (rng() < 0.25) burst(p.x, p.y, 'splash');
    return true;
  }
  if (c.s === 'nip') {
    const v = near(l.swim, { x: c.tx, y: c.ty }, 1.2);
    if (!v || --c.t <= 0) { c.s = 'swim'; c.t = 30; return false; }
    c.tx = v.x; c.ty = v.y;
    if (!swim(v.x, v.y, 0.055) && Math.hypot(v.x - c.x, v.y - c.y) > 0.35) return true;
    bite(w, c, v, tick); c.nipAt = tick + 900 + Math.floor(rng() * 900);   // un mordisco y se va
    const a = Math.atan2(c.y - v.y, c.x - v.x); c.s = 'flee'; c.tx = c.x + Math.cos(a) * 2; c.ty = c.y + Math.sin(a) * 2; c.t = 40;
    return true;
  }
  if (c.s === 'flee' || c.s === 'jump' || c.s === 'flop' || c.s === 'chase' || (tick + (c.e ?? 0)) % 10) return false;
  const pir = c.sp === PIRANHA, guard = pir && c.sex === 'M' && near(l.roe, c, 3);
  if (pir && tick >= (c.nipAt ?? 0) && l.swim.length) {
    const v = near(l.swim, c, 5), hungry = (c.vf ?? 1) < 0.3, low = L.level < LOW, nest = v && near(l.roe, v, 2);
    if (v && (hungry || low || (nest && c.sex === 'M')) && rng() < (nest ? 0.6 : 0.3)) { c.s = 'nip'; c.tx = v.x; c.ty = v.y; c.t = 160; c.why0 = nest ? 'nest' : hungry ? 'hungry' : 'low'; return true; }
  }
  if ((c.vf ?? 1) < 0.92 && !((c.gd ?? 0) > tick)) { const m = near(l.meat, c, 9); if (m) { c.s = 'pick'; c.meat0 = m.e; c.t = 1500; c.back = 0; return true; } }
  if (guard && Math.hypot(guard.x - c.x, guard.y - c.y) > 1) { c.tx = guard.x + (rng() - 0.5) * 0.8; c.ty = guard.y + (rng() - 0.5) * 0.8; c.nestBy = tick + 60; }
  else if (guard) c.nestBy = tick + 60;
  return false;
}
function bite(w, c, v, tick) {
  nipped(w, v.e ?? v.c, c, tick, 'piranha');                              // no se queda ahí: sale del agua (ai/struck.js)
  burst(v.x, v.y, 'splash'); fed(c, 0.12); c.ate = 'mordisco';
  if (v.c) { if (v.c._H) { v.c.vh = Math.max(0, (v.c.vh ?? 1) - 0.05); v.c.hitBy = 'pirañas'; } attacked(v.c, c.x, c.y, tick, 'piranha'); return; }
  const h = w.get(v.e, 'Health'); if (!h) return;
  h.hp -= h.max * 0.04; if (h.hp <= 0) h.cause = 'pirañas';
}
// Los lagos donde viven: el más grande que toque la selva o le quede al lado.
export function piranhaLake(grid, bioJungle) {
  let best = null, bs = 0;
  for (const L of grid.lakes ?? []) {
    if (L.sea || L.size < 14 || !L.spring) continue;
    let n = 0;
    for (const i of L.tiles) { const x = i % grid.w, y = (i / grid.w) | 0; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (grid.inside(x + dx, y + dy) && grid.map.bio[i + dy * grid.w + dx] === bioJungle) { n++; break; } }
    const s = n * 3 + Math.min(L.size, 60) * 0.2; if (n >= 3 && s > bs) { bs = s; best = L; }
  }
  return best;
}

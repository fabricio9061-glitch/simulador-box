// Un mutante camina por encima de un hormiguero, un termitero, una madriguera, una osera o un nido de pasto: lo destruye. Lo pidió el dueño (30 dic).
// Lo llaman los que andan por tierra (trample, en ai/mutant-mind.js) y el Kraken cuando se arrastra (kraken.js). No es a propósito: pesa toneladas y no mira dónde pisa.
// · Hormiguero: el pie aplasta a la mitad. Si la reina, que está bien abajo, se salva, las que quedan cavan otro cerca, como hacen las de verdad cuando les rompen el suyo.
// · Termitero: se parte la torre. Las que quedan, sin techo y al sol, no duran.
// · Madriguera y osera: se hunde el techo. Alguno queda abajo; los demás salen por donde pueden y cada uno decide si escapa o se le planta (ai/struck.js). Se pierde la despensa.
// Queda la tierra apisonada (grid.filled), que se va tapando de pasto.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst, floatText } from '../core/fx.js';
import { remember } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { newAnthill, bindAnthill } from './insects.js';
import { transfer, kill } from './colony-members.js';
import { antSpotNear } from './spacing.js';
import { isTermite } from './savanna.js';
import { residents } from './warren.js';
import { insideDen } from './bear-den.js';
import { hooks } from './mad.js';

const BIG = 100;                                                          // desde cuánta vida se lo cuenta como grande (el oso): el techo lo lastima, no lo mata
const MARK_DAYS = 5, count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const NAME = { rabbit: 'la madriguera', mouse: 'la cueva de los ratones', meerkat: 'la madriguera de las suricatas', fox: 'la zorrera', ratel: 'la madriguera del tejón', otter: 'la madriguera de las nutrias', aardvark: 'la madriguera del cerdo hormiguero' };

// by: quién pisa (entidad o criatura) · rx, ry: medio largo y medio ancho de lo que apoya · cause: con qué nombre queda en los muertos. Devuelve cuántas cosas rompió.
export function crushHomes(w, grid, by, x, y, rx, ry, cause, kind, tick, rng) {
  const on = (o, fy) => Math.hypot((o.x + 0.5 - x) / rx, (o.y + fy - y) / ry) < 1; let n = 0;
  const mark = (o, k, what) => {
    grid.filled = (grid.filled ?? []).filter(f => tick - f.at < MARK_DAYS * TPD && (f.x !== o.x || f.y !== o.y)); grid.filled.push({ x: o.x, y: o.y, at: tick, k });
    for (let i = 0; i < 4; i++) burst(o.x + 0.2 + rng() * 0.6, o.y + 0.3 + rng() * 0.5, i % 2 ? 'dust' : 'soil', rng); floatText(o.x + 0.5, o.y - 0.4, `¡Aplastó ${what}!`, '#e8c9a0', 'event'); count(grid, 'aplasta_' + k); n++;
  };
  for (const a of [...grid.anthills ?? []]) if (!a.dead && on(a, 0.6)) { const t = isTermite(grid, a); mark(a, t ? 'termite' : 'ant', t ? 'el termitero' : 'el hormiguero'); if (t) a.dead = true; else antsOut(grid, a, cause, tick, rng); }
  for (const l of [grid.burrows, grid.bearDens]) for (let k = (l?.length ?? 0) - 1; k >= 0; k--) {
    const o = l[k], bear = l === grid.bearDens; if (o.gone || o.cave != null || !on(o, 0.6)) continue;   // la cueva de piedra aguanta
    l.splice(k, 1); mark(o, bear ? 'bear' : o.sp ?? 'rabbit', bear ? 'la osera' : NAME[o.sp] ?? 'la madriguera'); caveIn(w, grid, by, o, bear, x, y, cause, kind, tick, rng);
  }
  for (const k of ['sowNests', 'apeNests']) if (grid[k]?.some(o => on(o, 0.5))) { const m = grid[k].length; grid[k] = grid[k].filter(o => !on(o, 0.5)); n += m - grid[k].length; burst(x, y, 'grass', rng); count(grid, 'aplasta_nido'); }
  return n;
}
function antsOut(grid, a, cause, tick, rng) {
  bindAnthill(grid, a); const queen = (a._m ?? []).find(b => b.core), out = (a._m ?? []).filter(b => !b.inside && !b.gone);
  for (const b of [...a._m ?? []]) if (b.core ? rng() < 0.35 : rng() < (b.inside ? 0.5 : Math.hypot(b.x - a.x - 0.5, b.y - a.y - 0.5) < 1.2 ? 0.7 : 0)) kill(grid, a, b, cause);
  const to = queen && !queen.gone && !(queen._H?.hp <= 0) ? antSpotNear(grid, a.x, a.y, 7, 3, a) : null; a.dead = true; if (!to) return;
  const n = newAnthill(grid, to[0], to[1], 0, Math.min(2, (a.food ?? 0) * 0.2), 'ant'); bindAnthill(grid, n); n.name = a.name; transfer(grid, a, n, 1e6);
  for (const b of out) if (!b.gone && b.a === a) { a._m = a._m.filter(o => o !== b); b.a = n; n._m.push(b); b.s = 'lost'; b.p = 0; b.way = undefined; b.via = null; b.sc = null; }   // las que andaban afuera siguen el olor hasta el nuevo
  count(grid, 'hormigasRehacen');
}
function caveIn(w, grid, by, o, bear, x, y, cause, kind, tick, rng) {
  const R = bear ? null : residents(w, o.id, tick), inside = new Set(bear ? insideDen(w, o.id) : [...R.inside, ...R.kits]);
  const home = bear ? [...w.query('Brain', 'Health')].filter(e => w.get(e, 'Brain').osera === o.id) : R.home; let dead = 0;
  for (const e of home) { const b = w.get(e, 'Brain'); if (!b) continue; if (bear) { b.osera = null; b.denPlan = null; } else { if (b.warren === o.id) b.warren = null; b.moveOut = null; } b.home = null; b.carry = null; remember(b, 'danger', o.x, o.y, tick, 1.5, kind); }
  for (const e of home) {                                                 // el dueño que estaba en la boca, cavando o empujando la tierra: lo tiene encima, así que larga lo que hacía y se ocupa de eso
    const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (!inside.has(e) && p && b && !b.asleep && !b.inside && Math.hypot(p.x - o.x - 0.5, p.y - o.y - 0.5) < 3.5) { b.job = null; b.nextThink = tick; hooks.struck?.(w, tick, e, by, 0.1); }
  }
  for (const e of inside) {
    const b = w.get(e, 'Brain'), H = w.get(e, 'Health'), p = w.get(e, 'Position'); if (!b || !H || !p) continue;
    const young = b.kit || b.cub || lifeStage(w, e) === 'young', big = H.max > BIG;
    Object.assign(b, { inDen: false, burrow: null, den: null, kit: false, asleep: false, job: null, nextThink: tick }); if (bear) { b.cub = false; b.outOnce = true; }
    const s = way(grid, o, x, y, rng); if (rng() < (young ? 0.45 : big ? 0 : 0.25)) { H.hp = 0; H.cause = cause; dead++; continue; }
    if (s) { p.x = s[0]; p.y = s[1]; } if (w.has(e, 'Mover')) w.get(e, 'Mover').path = []; if (big && !young) { H.hp -= H.max * 0.15; H.cause = cause; } burst(p.x, p.y, 'soil', rng);
    if (H.hp > 0) hooks.struck?.(w, tick, e, by, 0.15);
  }
  if (dead) floatText(o.x + 0.5, o.y + 0.2, dead === 1 ? 'Uno quedó abajo' : `${dead} quedaron abajo`, '#ffb0a0');
}
// Por dónde sale el de adentro: del lado contrario al que pisa.
function way(grid, o, x, y, rng) {
  const a0 = Math.atan2(o.y + 0.5 - y, o.x + 0.5 - x);
  for (let k = 0; k < 14; k++) { const a = a0 + (rng() - 0.5) * (1.5 + k * 0.3), r = 2.2 + rng() * 1.4, X = o.x + 0.5 + Math.cos(a) * r, Y = o.y + 0.5 + Math.sin(a) * r; if (grid.inside(Math.floor(X), Math.floor(Y)) && grid.passable(Math.floor(X), Math.floor(Y))) return [X, Y]; }
  return null;
}

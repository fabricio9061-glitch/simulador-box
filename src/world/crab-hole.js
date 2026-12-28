// El agua en la cueva del cangrejo. La cueva es arena: si le entra mucha agua, las paredes se ablandan, se desmoronan y se cae.
// · Cuánta le entra depende de dónde la cavó: la que está pegada al mar recibe las olas, más con el mar crecido (dos veces por día, como la
//   marea) y con lluvia, que lo pone bravo; la que está más arriba casi no se entera. El agua de Divinidad la llena en un momento.
// · Lo que entra, la arena lo chupa de a poco. Mientras está casi llena, se gasta (o.dmg); al llegar a 1 se derrumba y queda la hoyita.
// · Qué hace lo decide cada uno: el nervioso, o al que ya se le cayó una, tapa la boca antes; el confiado se queda como está. Después la arregla
//   o, si es de los que prueban cosas y ya perdió otra, se muda más arriba. El que andaba afuera recién se entera al volver.
// Los de verdad hacen la boca del ancho del caparazón (PMC6494038) y tras un temporal arreglan la cueva o cavan otra (WHOI, «Burrows on the beach»).
// En el cangrejo: flood (agua, 0 a 1), dmg (0 a 1), seal (tapada contra el agua), washed (cuántas perdió así), ruin (se cayó y todavía no lo sabe).
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { burst } from '../core/fx.js';
import { WET_R } from './elements.js';
import { mindOfC } from './critter-mind.js';
import { tally } from '../ai/wild-ethology.js';

const EVERY = 20, FULL = 0.5, WEAR = 0.033;                               // cada cuántos pasos se mira; desde cuánta agua se gasta, y cuánto por vez
export const FALL_DAYS = 1.5;                                             // cuánto se ve la hoyita de la que se derrumbó
const under = o => o.s === 'hole';

// Cuánta agua le entra por vez a una cueva abierta en la casilla i.
function intake(grid, b, i, tick, rain) {
  const near = b.near.get(i) ?? 3, W = grid.w; let sea = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.lakeWet?.[i + dy * W + dx]) sea++;
  const open = 0.6 + Math.min(8, sea) * 0.1, swell = 1 + 0.5 * Math.sin(tick / (DAY * 0.52) * Math.PI * 2);
  const waves = near === 1 ? 0.016 * open * swell * (rain ? 2.8 : 1) : near === 2 && rain ? 0.014 * swell : 0;
  return waves + (rain ? 0.006 : 0);
}
const settles = inn => (inn - 0.008) / 0.03;                              // hasta dónde se llenaría, si sigue entrando así
function poured(grid, i, tick) {                                          // el chorro de Divinidad: cuánto le pega (0 a 1)
  const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.6; let k = 0;
  for (const p of grid.pours ?? []) if (p.k === 'water' && tick >= p.from && tick < p.until) k = Math.max(k, 1 - Math.hypot(p.x - x, p.y - y) / WET_R);
  return k;
}
function collapse(grid, o, tick) {
  const l = grid.critterState.crabFalls ??= [], x = o.home % grid.w + 0.5, y = ((o.home / grid.w) | 0) + 0.6;
  l.push({ i: o.home, at: tick, kid: !!o.young }); while (l.length && (tick - l[0].at > FALL_DAYS * DAY || l.length > 40)) l.shift();
  burst(x, y, 'dust'); burst(x, y, 'splash'); tally(grid, 'cuevaCangrejoCae');
  const inn = under(o); Object.assign(o, { flood: 0, dmg: 0, seal: false, plug: false, ruin: true });
  if (inn) { o.vh = Math.max(0.05, (o.vh ?? 1) - 0.05); lose(o); }         // tiene branquias: no se ahoga, sale escarbando
}
// Se quedó sin cueva: shore-life.js busca dónde cavar otra. El que la perdió por el agua prefiere más arriba (higher).
export function lose(o) { Object.assign(o, { home: null, site: null, dug: 0, ruin: false, seal: false, plug: false, flood: 0, dmg: 0, s: 'walk' }); o.washed = (o.washed ?? 0) + 1; }
export const higher = (o, b, i) => (o.washed ? Math.min(3, o.washed) * (3.4 - 2.2 * mindOfC(o).bold) * ({ 1: 1, 2: 0.3 }[b.near.get(i)] ?? 0) : 0);

// Un paso. Devuelve true si perdió la cueva.
export function holeWater(grid, rng, o, tick, b, env) {
  if (o.ruin) { if (Math.hypot(o.home % grid.w + 0.5 - o.x, ((o.home / grid.w) | 0) + 0.6 - o.y) > 1) return false; lose(o); return true; }
  if (tick % EVERY !== 7) return false;
  const inn = intake(grid, b, o.home, tick, env.wet), jet = poured(grid, o.home, tick), was = o.flood ?? 0, m = mindOfC(o);
  const f = o.flood = Math.max(0, Math.min(1, was + inn * (o.plug ? 0.35 : 1) + jet * 0.3 - 0.008 - was * 0.03));
  if (f > FULL || jet) o.dmg = Math.min(1, (o.dmg ?? 0) + Math.max(0, f - FULL) * WEAR + jet * 0.3);
  if (o.dmg >= 1) { collapse(grid, o, tick); return !o.ruin; }
  if (f < 0.15) o.wary = null;
  const risk = settles(inn) > 0.6 || jet > 0;
  if (f > 0.35 && risk && o.wary == null) {                               // una vez por crecida: ¿la tapa o no le da importancia?
    o.wary = m.nervous * 0.9 + Math.min(3, o.washed ?? 0) * 0.25 + (1 - m.bold) * 0.3 + rng() * 0.4 > 0.8;
    if (o.wary && !under(o) && !o.swim && !o.aloft && o.s !== 'dip') { o.s = 'home'; o.v = 0.05; o.prey = null; o.meal = null; }
  }
  if (o.wary && under(o) && !o.seal && risk && (o.vf ?? 1) > 0.35) { o.seal = o.plug = true; tally(grid, 'cangrejoTapaPorAgua'); }
  if (o.seal && (!risk || (o.vf ?? 1) < 0.3)) o.seal = false;
  return false;
}
// Al salir: ¿la arregla, se muda más arriba o la deja así? Devuelve 'mend', 'move' o null.
export function tendHole(rng, o, b) {
  const d = o.dmg ?? 0, m = mindOfC(o);
  if (d < 0.25 || (o.flood ?? 0) > FULL || (o.vf ?? 1) < 0.25) return null;
  if (d > 0.5 && b.near.get(o.home) === 1 && rng() < (m.curious * 0.4 + m.nervous * 0.3) * Math.min(2, (o.washed ?? 0) + 0.4) / 2) return 'move';
  return rng() < 0.45 + m.active * 0.5 ? 'mend' : null;
}
// Saca la arena caída y aprieta las paredes. Devuelve true mientras sigue.
export function mendStep(grid, o, tick) {
  if (tick % 24 === 0) burst(o.x, o.y, 'dust');
  o.dmg = Math.max(0, (o.dmg ?? 0) - 0.0035);
  if (o.dmg > 0 && (o.flood ?? 0) < FULL + 0.1) return true;
  if (!o.dmg) { o.mended = (o.mended ?? 0) + 1; tally(grid, 'cangrejoArregla'); }
  return false;
}

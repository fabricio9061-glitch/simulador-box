// La mente del murciélago: qué quiere hacer ahora. Hasta la v795 sabía dónde zumbaba cada mosca a setenta casillas, todas las hembras de una cueva parían la misma noche
// con el macho que tocara por sorteo, y las crías se largaban todas el mismo día. Ahora cada uno pesa lo que siente (ai/critter-brain.js):
// · Cada cual tiene su hora. La que cría sale unos veinte minutos antes que los machos, y los nuevos salen últimos y vuelven primero (ncbi.nlm.nih.gov/pmc/articles/PMC12050262).
// · Con el eco oye cerca. Lejos, va adonde ya le fue bien (ai/spots.js), sobre el agua, o adonde oye que otro está atrapando.
// · El macho canta colgado y ella elige (smithsonianmag.com/science-nature/like-birds-bats-warble-woo-mates-180969333). Una cría por año, si viene comiendo bien.
import { decide } from './critter-brain.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=827';
import { hash } from '../core/rng.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, own = (o, k) => hash(o.e ?? 0, 431, k);
export const learnRate = (o, got) => { o.rate = Math.round(((o.rate ?? 0.5) * (got ? 0.9 : 0.97) + (got ? 0.1 : 0)) * 1000) / 1000; };
const ageOf = (c, tick) => (tick - (c.born ?? -1e9)) / DAY;
export const matesIn = (grid, b) => onesOf(grid, 'bat').filter(c => c.k === 'bat' && !c.gone && c.cave === b.cave);
export const pupOf = (grid, b) => b.sex === 'F' ? onesOf(grid, 'bat').find(c => c.k === 'bat' && !c.gone && c.young && c.mom === b) ?? null : null;

// ¿Es su hora? Con hambre se apura. Con lluvia el eco no sirve bien: sale solo el que no da más.
export function batHour(b, env, pup) {
  const push = Math.max(clamp((0.5 - (b.vf ?? 1)) / 0.5), clamp((0.45 - (b.vw ?? 1)) / 0.35)), late = clamp(1 - (ageOf(b, env.tick) - 1.5) / 3) * 0.5;
  if (env.wet && Math.min(b.vf ?? 1, (b.vw ?? 1) + 0.05) > 0.25 + mindOfC(b).bold * 0.15) return false;
  return env.hour >= 19.4 + own(b, 1) * 0.9 - (pup ? 0.35 : 0) - push * 0.4 + late || env.hour < 4.5 + own(b, 2) * 0.8 + push * 0.4 - late;
}
export function batWant(grid, rng, b, env, bug) {
  const m = mindOfC(b), vf = b.vf ?? 1, pup = pupOf(grid, b), out = batHour(b, env, pup), S = {}, add = { Rest: 0.1 + vf * 0.12 };
  if (out && vf < 0.95) { const k = bug ? 'Hunt' : 'Explore'; add[k] = (0.95 - vf) * 1.5 + (pup || b.preg ? 0.12 : 0); }
  const dry = clamp((0.7 - (b.vw ?? 1)) / 0.5); if (out && dry) add[bug ? 'Hunt' : 'Explore'] = (add[bug ? 'Hunt' : 'Explore'] ?? 0) + dry;   // con sed sale a rozar el agua con la boca, aunque no tenga hambre
  if (pup && b.s === 'out') add.Rest += clamp((env.tick - (b.outAt ?? env.tick)) / (DAY * 0.2)) * (0.3 + m.social * 0.4) * vf;   // hace rato que la cría está sola
  if (b.s === 'roost' && b.sex === 'M' && !b.young && vf > 0.45 && env.hour > 12) S.Call = 0.24 + m.social * 0.2 + m.bold * 0.08;
  return decide(b, env.tick, rng, {
    can: out ? ['Hunt', 'Explore', 'Rest', 'Sleep', 'Groom', 'Call'] : ['Rest', 'Sleep', 'Groom', 'Call'], prey: bug && out ? 1 : 0, huntBelow: 0.95, night: env.hour > 5.5 && env.hour < 19, extra: S, add, scale: { Explore: 0.7 },
  });
}
const kin = (a, b) => a.fam && b.fam && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
// Escucha a los que cantan en su cueva y se queda con uno, o con ninguno. Cuanto más avanza el año, menos pide.
export function singer(grid, f, yearAt) {
  let best = null, bs = 0.62 - yearAt * 0.3;
  for (const m of matesIn(grid, f)) if (m.sex === 'M' && !m.young && m.want === 'Call') { const s = 0.25 * (m.vh ?? 1) + 0.25 * (m.vf ?? 0.6) + 0.15 * (m.rate ?? 0.5) + hash(f.e ?? 0, m.e ?? 0, 47) * 0.35 - (kin(f, m) ? 0.6 : 0); if (s > bs) { bs = s; best = m; } }
  return best;
}
export const canBreed = (f, year, yearAt, crowd, tick) => f.sex === 'F' && !f.young && !f.preg && !f.lab && f.bredYear !== year && yearAt > own(f, 3) * 0.25 && yearAt < 0.75 && tick - (f.born ?? -1e9) > YEAR * 0.7 && (f.vf ?? 0.6) > 0.55 && (f.rate ?? 0.5) > 0.3 && crowd < 26 && !breedBlockC(f);
// La cría se larga a volar cuando se anima.
export const weaned = (c, tick) => { const d = ageOf(c, tick), m = mindOfC(c); return d > 1.4 && (d > 3.5 || (d - 1.4) * 0.8 + m.bold * 0.35 + (c.vf ?? 0.6) * 0.3 - m.nervous * 0.25 > 0.6); };

export function batThought(c, tick) {
  if (c.s === 'out' && tick - (c.heard ?? -1e9) < 200) return 'Oí a otro atrapando bichos por allá: voy yo también.';
  if (c.young) return '';
  if (c.s === 'out') return c.prey ? '' : c.rich === 2 ? 'Ese de mi cueva anda gordo. Lo sigo, a ver adónde va.' : c.rich ? 'Vuelvo adonde la otra noche había de sobra.' : '';
  if (c.want === 'Call') return 'Canto bajito, colgado de mi piedra. Alguna de acá me escucha.';
  if (c.preg) return 'Llevo una cría en la panza: necesito comer por las dos.';
  return '';
}
export function batLife(c, times) {
  const n = (c.spots?.length ?? 0) / 4, out = [];
  if (n) out.push(`Conoce ${times(n, 'un buen lugar', 'buenos lugares')} para cazar`);
  return out;
}

// La mente de la golondrina: qué quiere hacer ahora. Hasta la v790 seguía una rutina: salían y volvían todas a la misma hora, ponían todas el mismo día, los huevos
// nacían solos, la copa de barro aparecía hecha y con hambre sabían dónde zumbaba cada mosca. Ahora cada una pesa lo que siente (ai/critter-brain.js):
// · El macho elige el lugar y vuela en círculos cantando; ella mira a los que están solos y elige (inaturalist.org/guide_taxa/840673).
// · La copa la hacen los dos, bolita por bolita de barro que buscan en la orilla: de verdad les lleva de una a dos semanas
//   (stanford.edu/group/stanfordbirds/text/species/Barn_Swallow.html). Se turnan en los huevos, ella mucho más; si nadie los cuida, se enfrían.
// · Caza cerca del nido si tiene cría. Lo que sabe es lo que ve, dónde le fue bien (o.spots) y lo que hacen las otras: si una está comiendo, va para allá.
// · Cuántos huevos pone, o si pone, sale de cómo le viene yendo a ella (o.rate): en un año de pocos bichos, menos.
import { decide } from './critter-brain.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { hash } from '../core/rng.js';
import { YEAR } from '../core/calendar.js?v=900';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const PELLETS = 10, WARM = 2700, CHILL = 1500;                     // bolitas de barro de una copa; cuánto calor hace falta para que nazcan; cuánto frío aguantan
const own = (o, k) => hash(o.e ?? 0, 377, k);                             // lo suyo: a una le gusta madrugar y a otra quedarse hasta tarde
export const awakeAt = (o, hour) => hour >= 5.7 + own(o, 1) * 1.1 && hour < 18.4 + own(o, 2) * 1.2;
export const learnRate = (o, got) => { o.rate = Math.round(((o.rate ?? 0.5) * (got ? 0.93 : 0.985) + (got ? 0.07 : 0)) * 1000) / 1000; };
export const kidsOf = (grid, o) => o.young ? [] : onesOf(grid, 'swallow').filter(c => c.k === 'swallow' && c.young && c.inNest && c.nest === o.nest && !c.gone);
export const mateIn = (grid, o) => onesOf(grid, 'swallow').find(c => c.k === 'swallow' && c !== o && !c.gone && !c.away && !c.young && c.nest === o.nest && c.sex !== o.sex) ?? null;

// Lo que quiere ahora. n: su nido. can: puede volar con este tiempo.
export function swallowWant(grid, rng, o, env, n, dares) {
  const m = mindOfC(o), light = awakeAt(o, env.hour), out = light && dares ? 1 : 0, vf = o.vf ?? 1, S = {}, add = {}, mate = o.young ? null : mateIn(grid, o), kids = kidsOf(grid, o);
  const cry = kids.reduce((a, c) => Math.max(a, 1 - (c.vf ?? 1)), 0);
  if (cry > 0.1) add.Hunt = cry * (0.8 + m.social * 0.4);                  // los oye pedir
  if (n.eggs && !o.young) { const sat = mate?.s === 'roost' && mate.want === 'Brood'; S.Brood = sat ? 0 : (o.sex === 'F' ? 0.62 : 0.25) + Math.min(0.5, (n.cool ?? 0) / CHILL * 0.8) - (vf < 0.35 ? 0.4 : 0); }
  if (!o.young && !n.built && vf > 0.4) S.Den = 0.38 + m.active * 0.2;
  if (o.sex === 'M' && !o.young && !mate) S.Call = 0.26 + m.social * 0.2;
  if (!out) S.Den = S.Call = 0;                                             // de noche o con lluvia fuerte no sale
  return decide(o, env.tick, rng, {
    can: ['Rest', 'Sleep', 'Hunt', 'Explore', 'Groom', 'Brood', 'Den', 'Call'], prey: out, food: 0, huntBelow: 0.95, night: !light, extra: S, add: out ? add : {},
    scale: out ? {} : { Hunt: 0, Explore: 0 },
  });
}
export const sits = w => w === 'Rest' || w === 'Sleep' || w === 'Brood' || w === 'Groom';

// Cuánto le gusta ese macho: cómo canta y lo largas que tiene las colas, cómo está, si queda cerca y su propio gusto.
export const appeal = (f, m) => 0.25 * own(m, 5) + 0.2 * (m.vh ?? 1) + 0.2 * (m.vf ?? 0.6) + (hash(f.e ?? 0, m.e ?? 0, 71) - 0.5) * 0.35 + (m.want === 'Call' ? 0.12 : 0) + (f.exE === m.e ? 0.4 : 0) - Math.hypot(f.x - m.x, f.y - m.y) / 130;

// ¿Pone? Cuántos huevos, o 0 si todavía no. Cada una a su tiempo.
export function clutch(f, m, n, env, yearAt) {
  if (!n.built || n.eggs || yearAt < own(f, 3) * 0.35 || breedBlockC(f)) return 0;
  const vf = f.vf ?? 0.6, rate = f.rate ?? 0.5, again = n.bredYear === env.year;
  if (vf < 0.6 || (m.vf ?? 0.6) < 0.4 || rate < 0.3 || env.tick - (f.born ?? -1e9) < YEAR * 0.75) return 0;   // la nacida este año todavía no cría
  if (again && (n.twice === env.year || rate < 0.75 || vf < 0.85 || yearAt > 0.7)) return 0;   // una segunda nidada, solo si les va muy bien
  return clamp(Math.round(0.6 + rate * 3.4 + (vf - 0.6)), 1, 4);
}
// El pichón que ya puede: el valiente y bien comido se tira antes.
export const leavesNest = (c, days) => days > 1.5 && (days - 1.5) * 0.9 + mindOfC(c).bold * 0.35 + (c.vf ?? 0.6) * 0.3 - mindOfC(c).nervous * 0.25 > 0.6;

export function swallowThought(c) {
  if (c.mobbing || c.young && c.inNest) return '';
  if (c.den) return c.den === 2 ? 'Una bolita más. Esto va quedando.' : 'Barro bien húmedo, de la orilla: ese pega.';
  switch (c.want) {
    case 'Brood': return 'Abajo están tibios. Si me levanto mucho rato, se enfrían.';
    case 'Call': return 'Canto fuerte y doy vueltas acá arriba, para que alguna mire mi lugar.';
    case 'Den': return 'A nuestro nido le faltan bolitas de barro.';
    case 'Hunt': return c.follow ? 'Aquella está comiendo bien: algo hay por allá.' : '';
    default: return '';
  }
}
export function swallowLife(c, times) {
  const out = [], n = (c.spots?.length ?? 0) / 4;
  if (n) out.push(`Conoce ${times(n, 'un buen lugar', 'buenos lugares')} para cazar`);
  if (c.pellets) out.push(`Llevó ${times(c.pellets, 'una bolita', 'bolitas')} de barro al nido`);
  return out;
}

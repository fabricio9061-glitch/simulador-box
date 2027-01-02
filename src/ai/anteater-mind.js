// La mente del oso hormiguero: qué quiere hacer ahora. Hasta la v782 seguía una rutina: dormía de noche, comía el mismo rato en cada hormiguero, las hembras
// parían todas el mismo día si había un macho en la isla y las crías se bajaban del lomo todas juntas. Ahora cada uno pesa lo que siente (ai/critter-brain.js):
// · A qué hora anda. Con calor los de verdad salen de noche; con fresco, de día (en.wikipedia.org/wiki/Giant_anteater, estudio del Pantanal de 2006). Cada uno
//   lleva la cuenta de cuánto calor viene pasando de día (o.sun) y con eso elige su hora de dormir (o.owl: duerme de día).
// · Cuánto se queda en un hormiguero: hasta que las picaduras le molestan más que el hambre. En el termitero, con soldados, molestan antes.
// · Vive solo (animaldiversity.org/accounts/Myrmecophaga_tridactyla): si se cruza con otro, casi siempre lo ignora o se aleja; dos machos a veces se plantan, y
//   el que afloja se va.
// · La pareja: el macho huele a una hembra que puede criar, la busca y la sigue; ella lo deja acercarse o lo echa. Andan juntos un tiempo corto y cada uno
//   sigue por su lado: a la cría la lleva ella sola.
// · La cría se baja del lomo de su madre cuando se anima, o cuando ella ya espera otra.
import { decide } from './critter-brain.js';
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { feltOf } from '../world/body-heat.js?v=946';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=946';
import { hash } from '../core/rng.js';

const need = v => (1 - v) ** 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const PREG = YEAR / 2;                                             // los de verdad: 6 meses
const others = (grid, o) => onesOf(grid, 'anteater').filter(q => q.k === 'anteater' && q !== o && !q.gone && !q.young);

// ---- su hora ----
export function feelSun(o, env, every) {                                  // se llama cada tanto: de día anota si pasa calor
  if (env.night) return;
  const hot = feltOf(o) > 0.2 ? 1 : 0; o.sun = Math.round(((o.sun ?? 0) + (hot - (o.sun ?? 0)) * Math.min(1, every / DAY * 1.2)) * 1000) / 1000;
  const m = mindOfC(o), lim = 0.5 + (m.nervous - 0.5) * -0.2; if (o.sun > lim + 0.08) o.owl = true; else if (o.sun < lim - 0.12) o.owl = undefined;
}
export const bedHour = (o, env) => o.owl ? env.hour > 8.5 && env.hour < 18 : !!env.night;

// ---- las picaduras ----
export const sting = (o, a) => (a.sp === 'termite' ? 0.15 : 0.105) * (0.6 + Math.min(1, a.ants / 25) * 0.6);   // cuanta más gente hay adentro, más salen a morder
export const bears = o => 0.42 + need(o.vf ?? 1) * 1.2 + mindOfC(o).bold * 0.25 - mindOfC(o).nervous * 0.12;      // lo que aguanta: muerto de hambre, mucho más

// ---- la pareja ----
export const pupOf = (grid, f) => onesOf(grid, 'anteater').find(c => c.k === 'anteater' && !c.gone && c.young && c.mom === f) ?? null;
export const inHeat = (grid, f, env) => f.sex === 'F' && !f.young && f.preg == null && !f.lab && f.bredYear !== env.year && (f.vf ?? 0) > 0.45 && !breedBlockC(f) && !pupOf(grid, f);
export const kin = (a, b) => a.fam && b.fam && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || a.fam[0] >= 0 && a.fam[0] === b.fam[0]);
// Ella lo deja quedarse: por cómo está él, si ya se conocen, su propio gusto, y cuántas veces volvió.
export const lets = (f, m, rng) => rng() < 0.2 + 0.25 * (m.vh ?? 1) + 0.15 * (m.vf ?? 0.6) + (hash(f.e ?? 0, m.e ?? 0, 37) - 0.5) * 0.4 + (f.exE === m.e ? 0.3 : 0) + (m.calls ?? 0) * 0.15 - mindOfC(f).nervous * 0.2;
function scented(grid, o, tick, env) {                                    // la hembra que huele: de lejos, si puede criar
  let best = null, bs = 0;
  for (const f of others(grid, o)) {
    const d = gap(o, f); if (d > 70 || f.sex !== 'F' || o.shunE === f.e && tick - (o.shunAt ?? -1e9) < DAY * 0.3 || kin(o, f)) continue;
    if (!inHeat(grid, f, env)) continue;
    const s = 1 - d / 90; if (s > bs) { bs = s; best = f; }
  }
  return best && [best, bs];
}

// ---- otro cerca ----
const near = (grid, o) => { let b = null, bd = 5; for (const q of others(grid, o)) { const d = gap(o, q); if (d < bd && q.s !== 'sleep' && !kin(o, q)) { bd = d; b = q; } } return b; };
export const nerve = o => (o.vh ?? 1) * 0.5 + mindOfC(o).bold * 0.4 - mindOfC(o).nervous * 0.2;

// Lo que quiere ahora. see: { hill: sabe de un hormiguero al que ir }. Devuelve [ganas, con quién].
export function anteaterWant(grid, rng, o, tick, env, see) {
  const m = mindOfC(o), vf = o.vf ?? 1, with_ = {}, S = {}, pair = o.stayE != null && tick < (o.stayTo ?? 0);
  const mine = pair ? others(grid, o).find(q => q.e === o.stayE) : null;
  if (o.sex === 'M' && vf > 0.35 && !breedBlockC(o)) {
    if (mine) { S.Court = 0.42 + m.social * 0.15; with_.Court = mine; }
    else { const q = scented(grid, o, tick, env); if (q) { S.Court = 0.2 + q[1] * 0.25 + m.bold * 0.1 + m.social * 0.1; with_.Court = q[0]; } }
  }
  const R = tick < (o.chaseAt ?? 0) ? null : near(grid, o);
  let shy = 0;
  if (R && R !== mine && with_.Court !== R && !(o.sex === 'F' && R.sex === 'M' && inHeat(grid, o, env))) {
    const her = others(grid, o).some(f => gap(o, f) < 14 && inHeat(grid, f, env));
    if (o.sex === 'M' && R.sex === 'M') { S.Spar = m.bold * 0.4 + need(vf) * 0.3 + (her ? 0.3 : 0) - m.nervous * 0.2; with_.Spar = R; }
    shy = 0.1 + m.nervous * 0.35 - m.social * 0.1; with_.Hide = R;
  }
  const want = decide(o, tick, rng, {
    can: ['Eat', 'Explore', 'Rest', 'Sleep', 'Groom', 'Hide', 'Court', 'Spar'],
    food: see.hill ? 1 : 0, night: bedHour(o, env), extra: S,
    scale: { Eat: vf < 0.88 || o.want === 'Eat' && vf < 0.96 ? 1 : 0.3, Explore: 0.8 },
    add: { Eat: (see.hill && vf < 0.4 ? (0.4 - vf) * 1.8 : 0) + (vf < 0.88 ? (o.preg != null ? 0.08 : 0) + Math.max(0, 0.5 - vf) * (o.vs ?? 1) : 0), ...(shy > 0 ? { Hide: shy } : {}), ...(o.want === 'Eat' && vf < 0.96 ? { Eat: (see.hill && vf < 0.4 ? (0.4 - vf) * 1.8 : 0) + 0.1 + Math.max(0, 0.5 - vf) * (o.vs ?? 1) } : {}) },
  });
  return [want, with_[want] ?? null];
}
// La cría: ¿se anima a bajarse? Cuanto más grande y más valiente, antes.
export const leaves = (c, tick) => {
  const m = mindOfC(c), age = (tick - (c.born ?? tick)) / YEAR;
  return age > 0.5 && (age - 0.5) * 2.4 + m.bold * 0.25 + m.curious * 0.2 - m.nervous * 0.3 + (c.mom?.preg != null ? 0.4 : 0) > 0.75;
};

// ---- lo que piensa y lo que hizo (la ficha) ----
export function anteaterThought(c, tick) {
  const she = c.sex === 'F';
  if (c.young && c.mom) return (tick - (c.born ?? tick)) / YEAR > 0.5 ? 'Desde acá arriba se ve todo. Un día de estos me bajo.' : 'Me agarro fuerte del lomo de mamá.';
  if (c.s === 'rear') return c.sex === 'M' ? 'Me paro en dos patas y abro los brazos: que vea qué garras tengo.' : 'Hasta acá. Un paso más y conocés mis garras.';
  if (c.s === 'dig') return c.hill?.sp === 'termite' ? 'Los soldados muerden fuerte. Unas lamidas más y me voy.' : 'La lengua entra y sale. Cuando piquen mucho, sigo a otro.';
  if (tick - (c.lostAt ?? -1e9) < 400) return 'No valía la pena pelear. Me voy para otro lado.';
  if (tick - (c.shunAt ?? -1e9) < 400) return 'No me quiere cerca. Le doy un poco de aire.';
  switch (c.want) {
    case 'Court': return tick < (c.stayTo ?? 0) ? 'Ando con ella unos días, y después cada uno por su lado.' : 'Ese olor… hay una hembra por allá.';
    case 'Hide': return 'Hay otro cerca. Mejor me alejo: la zona da para uno.';
    case 'Eat': return c.hill ? 'Huelo hormigas por allá.' : 'Nariz al piso: por algún lado tiene que haber hormigas.';
    case 'Sleep': return c.owl ? 'De día hace demasiado calor. Duermo ahora y salgo de noche.' : '';
    case 'Rest': return 'Me echo un rato y me tapo con la cola.';
    default: return c.preg != null ? 'Adentro algo se mueve. Tengo que comer bien.' : tick < (c.stayTo ?? 0) && she ? 'Me sigue a todos lados. Que ande, por ahora.' : '';
  }
}
export function anteaterLife(c, times) {
  const out = [];
  if (!c.young) out.push(c.owl ? 'Se hizo de andar de noche: de día pasaba calor' : 'Anda de día y duerme de noche');
  if (c.nests?.length) out.push(`Conoce ${times(c.nests.length / 4, 'un hormiguero', 'hormigueros')}`);
  if (c.chased) out.push(`Hizo retroceder ${times(c.chased, 'una vez', 'veces')} a otro macho`);
  if (c.preg != null) out.push('Espera una cría');
  return out;
}

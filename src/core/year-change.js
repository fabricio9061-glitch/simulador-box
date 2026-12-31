// Partidas de cuando el año duraba 24 días (hasta la v470): al abrirlas se pasan al calendario de ahora, una sola vez, y nadie nota el cambio.
//
// Solo se tocan las vidas que se miden en años (las criaturas chicas y las del mar): el mono que tenía 6 años de 11 sigue teniendo 6 de 11, aunque
// ahora eso sean menos días. Sin esto, al abrir la partida casi todas tendrían de golpe el triple de su edad y morirían de viejas la misma noche.
// Las personas, los animales grandes, los insectos, los embarazos y los huevos se miden en días: quedan como estaban.
import { TICKS_PER_DAY } from './time.js';
import { OLD_YEAR_DAYS, YEAR, YEAR_DAYS } from './calendar.js?v=756';

const IN_DAYS = new Set(['bee', 'ant', 'termite', 'fly', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'maggot', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm', 'stranded', 'ring', 'fish']);
const COUNTERS = ['bredYear', 'lastNest', 'nestYear', 'laidY', 'mateY', 'pickY', 'spawned'];   // «en qué año crió por última vez»: el número del año
const LONG = new Set(['orca', 'whale', 'seaotter', 'urchin', 'clam']);    // sus embarazos y puestas sí van en años

export const livesYears = c => !IN_DAYS.has(c.k) && c.agemax >= 2 * YEAR;   // en su ficha la edad va en años (los demás, en días)

export function changeYear(save) {
  const from = save.yearDays ?? OLD_YEAR_DAYS;
  if (from === YEAR_DAYS) return save;
  const tick = save.tick, k = YEAR_DAYS / from, was = Math.floor(tick / TICKS_PER_DAY / from), now = Math.floor(tick / TICKS_PER_DAY / YEAR_DAYS);
  const back = t => tick - Math.round((tick - t) * k);                    // algo que pasó (o va a pasar) a tantos días de hoy
  const year = y => now - (was - y);                                      // el mismo «hace dos años» de antes
  const count = (o, keys) => { for (const c of keys) if (Number.isFinite(o?.[c])) o[c] = year(o[c]); };
  for (const c of save.critters?.list ?? []) {
    if (!c || IN_DAYS.has(c.k)) continue;
    count(c, COUNTERS); if (c.k === 'tortoise') count(c, ['mated']);
    if (c.k === 'tadpole') { if (c.agemax != null) c.agemax = Math.max(Math.round(c.agemax * k), 7 * TICKS_PER_DAY); continue; }   // el renacuajo se hace rana a los tantos días
    if (Number.isFinite(c.born)) c.born = back(c.born);
    if (c.age != null) c.age = Math.round(c.age * k);
    if (c.agemax != null) c.agemax = Math.round(c.agemax * k);
    if (LONG.has(c.k)) for (const f of ['preg', 'calved', 'restUntil', 'due', 'bred', 'laid']) if (Number.isFinite(c[f]) && c[f]) c[f] = back(c[f]);
  }
  const cs = save.critters?.cs;
  if (cs) { count(cs, ['year', 'coralIn']); for (const q of cs.turtleYouth ?? []) count(q, ['y']);  }
  for (const n of save.grid?.swallowNests ?? []) count(n, COUNTERS);
  for (const [, b] of save.world?.stores?.Brain ?? []) count(b, ['denYear']);
  save.yearDays = YEAR_DAYS;
  return save;
}

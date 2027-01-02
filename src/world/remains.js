// El cuerpo que deja una criatura chica al morir (pato, mono, jaguar, cocodrilo, garza, pez de lago...). Antes desaparecía en el aire.
// · Si nadie se la comió (vejez, hambre, frío, una pelea, un cazador que la mató y la dejó), el cuerpo queda en el mundo como el
//   de cualquier animal grande: es carne de verdad (Carcass), la encuentran los buitres, las moscas, los cangrejos y los
//   carnívoros con hambre, y si nadie la come se pudre.
// · Si la cazó uno que se la come ahí mismo, esa carne ya está en su panza: el cuerpo se ve mientras come, cada vez más roído,
//   y al final quedan unos huesos que se deshacen (grid.scraps: solo para verlo, no alimenta a nadie más).
import { FISH_ID } from '../data/foodweb.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { burntBody } from './sear.js';
import { marked } from '../ai/larder.js';
import { critSoul } from './soul.js';

// Carne de cada una, en la misma medida que los animales grandes (un conejo tiene 8, un lobo 35), y días hasta pudrirse.
const MEAT = { camazotz: 60, dragon: 170, orca: 160, seal: 32, leopard: 70, seaotter: 12, kraken: 180, axolotl: 0.6, octopus: 1.5, penguin: 5, polar: 60, parrot: 2, toucan: 1.5, sloth: 8, jaguar: 40, caiman: 40, anteater: 25, turtle: 25, tortoise: 7, monkey: 9, heron: 4, eagle: 5, vulture: 7, duck: 4, owl: 3, pfish: 2, scorpion: 0.3, chameleon: 0.6, lizard: 0.15, fairy: 0.5, squirrel: 0.9, hedgehog: 1, mole: 0.6, crab: 1, frog: 0.8, swallow: 0.6, bat: 0.6 };
const NAMES = { camazotz: 'Camazotz', dragon: 'dragón', orca: 'orca', seal: 'foca', leopard: 'foca leopardo', seaotter: 'nutria marina', kraken: 'Kraken', axolotl: 'ajolote', octopus: 'pulpo', penguin: 'pingüino', polar: 'oso polar', parrot: 'loro', toucan: 'tucán', sloth: 'perezoso', jaguar: 'jaguar', caiman: 'cocodrilo', anteater: 'oso hormiguero', turtle: 'tortuga marina', tortoise: 'tortuga de tierra', monkey: 'mono', heron: 'garza', eagle: 'águila', vulture: 'buitre', duck: 'pato', owl: 'búho', pfish: 'pez', scorpion: 'escorpión', chameleon: 'camaleón', lizard: 'lagartija', fairy: 'hada', squirrel: 'ardilla', hedgehog: 'erizo', mole: 'topo', crab: 'cangrejo', frog: 'rana', swallow: 'golondrina', bat: 'murciélago' };
const HERE = new Set(['oso polar', 'jaguar', 'cocodrilo', 'zorro', 'lobo', 'oso']);      // se la come donde la cazó
const WHOLE = new Set(['foca', 'nutria marina', 'pulpo', 'pingüino', 'tucán', 'piraña', 'pato', 'trucha', 'águila', 'búho', 'garza', 'rana', 'murciélago', 'tiburón', 'golondrina', 'tortuga', 'serpiente', 'gallina', 'ratón', 'oso hormiguero', 'buitre', 'ballena', 'mono', 'carpa', 'caballa', 'sardina', 'lisa', 'lenguado', 'mero', 'pez sol', 'bagre', 'pez globo', 'pez loro', 'viaje al sur', 'otros del mar', 'se los comieron chiquitos', 'carneada', 'pescado']);   // se la tragó entera, se la llevó en las garras o murió lejos
const BIG = new Set(['camazotz', 'kraken', 'dragon', 'orca', 'seal', 'leopard', 'polar', 'jaguar', 'caiman']);                                  // a estos nadie se los come de un bocado
const SCRAP = 320;
// Los que se comen lo chico ahí mismo y ya se llenaron con eso (hasta cuánta carne): si además quedara el cuerpo, el mismo bicho alimentaría dos
// veces. A lo más grande que eso lo mataron para defenderse: ese cuerpo sí queda.
const GULP = { nutria: 2.5, suricata: 2, tejón: 2, boa: 4.2, 'víbora cornuda': 2, cobra: 2, culebra: 2,
  topo: 1, 'cría de libélula': 1, cangrejo: 1, ajolote: 2.5, 'pie grande': 4.5, gato: 1.2, perro: 1.2, león: 1.2 };

const NESTLING = new Set(['owl', 'eagle', 'vulture', 'heron', 'swallow', 'parrot', 'toucan']);
export function leaveRemains(w, grid, c, tick) {
  const meat = MEAT[c.k], cause = c._H?.cause ?? 'otra';
  if (cause === 'balanza' || cause === 'nave nodriza' || cause === 'orca' || cause === 'foca leopardo') return;                                       // se hizo luz (balance.js)
  if (!meat || !grid || c.bodied || c.x == null || c.s === 'away' || c.away || c.s === 'egg') return;
  const size = (c.sz ?? 1) * (c.young ? 0.45 : 1), look = { k: c.k, sex: c.sex, young: !!c.young, sz: c.sz ?? 1, sp: c.sp ?? 0, seed: ((c.ph ?? 0.5) * 7.13) % 1, ...(c.young && (c.nest || c.inNest) && NESTLING.has(c.k) && { nest: 1 }) };   // nest: el pichón que no salió del nido tiene otro cuerpo
  const face = (c.face ?? 1) < 0 ? -1 : 1, x = c.x, y = c.y;
  if (!grid.arena && !BIG.has(c.k) && WHOLE.has(cause)) return;            // en el simulador de peleas nadie se come a nadie: queda el cuerpo
  if (!grid.arena && !BIG.has(c.k) && HERE.has(cause)) {
    if (meat >= 3) (grid.scraps ??= []).push({ ...look, x, y, face, at: tick, until: tick + SCRAP, cause });
    return;
  }
  if (!grid.arena && meat * size <= (GULP[cause] ?? 0)) return;
  const e = w.create();
  w.add(e, 'Position', { x, y, face });
  w.add(e, 'Carcass', { ...marked({ meat: meat * size, rotAt: tick + Math.round((meat >= 9 ? 3 : meat >= 3 ? 2 : 1.2) * TICKS_PER_DAY), cause, human: false, ...burntBody(cause, tick) }, c.k === 'pfish' ? FISH_ID[c.sp ?? 0] : c.k), crit: look, soul: critSoul(c, tick) }); return e;
}
// Lo que dejó uno que comió una parte (la nutria que se llenó o que soltó el pescado del susto): queda solo lo que no comió, y lo aprovecha otro.
// look: qué era ({ k, sp, sz, sex, young, seed }); left: cuánto queda, de 0 a 1.
export function leaveHalf(w, look, x, y, face, left, cause, tick) {
  const m0 = (MEAT[look.k] ?? 1) * (look.sz ?? 1) * (look.young ? 0.45 : 1), e = w.create();
  w.add(e, 'Position', { x, y, face: face < 0 ? -1 : 1 });
  const car = marked({ meat: m0, rotAt: tick + Math.round(1.2 * TICKS_PER_DAY), cause, human: false }, look.k === 'pfish' ? FISH_ID[look.sp ?? 0] : look.k);
  w.add(e, 'Carcass', { ...car, meat: m0 * left, crit: look }); return e;
}
// Los restos de lo que se están comiendo: cuánto queda ahora (para dibujarlos), y se borran al terminar.
export function scrapsNow(grid, tick) {
  if (!grid?.scraps?.length) return [];
  if (grid.scraps.some(s => tick >= s.until || tick < s.at)) grid.scraps = grid.scraps.filter(s => tick < s.until && tick >= s.at);
  return grid.scraps;
}
export const scrapCar = (s, tick) => ({ meat: Math.max(0.05, 1 - (tick - s.at) / (SCRAP * 0.75)), m0: 1, rotAt: tick + 9 * TICKS_PER_DAY, cause: s.cause });
export const critName = look => `${NAMES[look.k] ?? 'animal'}${look.young ? ' (cría)' : ''}`;

import { BED, RESTED, sleepStep } from '../ai/sleep.js';
import { toxHeal } from './mad.js';
import { woundOf } from './bite-wound.js';
import { hourOf } from '../core/calendar.js?v=942';
import { TICKS_PER_DAY } from '../core/time.js';
import { inBed } from './critter-mind.js';
import { FARM } from './farm.js';
import { hungerMulC } from '../ai/vitality.js';
import { illHeal } from './sick-ways.js';
import { changing } from './tadpoles.js';
import { live, saveFat } from './reserves.js';
import { thrift } from './cold-blood.js?v=942';
const cropAt = (g, i) => g.farm[i] === FARM.SOWN || g.farm[i] === FARM.RIPE;
// Salud, hambre y energía de las criaturas chicas (patos, ranas, búhos, murciélagos y bichos), para que su ficha
// muestre barras como la de los animales grandes. Se llevan con lo que cada una está haciendo: come cuando picotea,
// toma néctar o caza; descansa cuando duerme o está quieta. Si pasa mucha hambre, pierde salud y se muere (todas, hasta las hormigas y las abejas).
const STEP = 20;
// [come, descansa] según el estado de cada criatura. Solo cuenta como comer si se come algo que existe y se gasta:
// el pasto de su casilla, el néctar de la flor donde está posada, las algas que ya se descontaron del lago. Los que
// cazan se llenan en el momento en que atrapan la presa (no por estar «comiendo»).
const graze = (o, g, amt) => {
  const i = g ? Math.floor(o.y) * g.w + Math.floor(o.x) : -1;
  if (i < 0 || !g.grass) return false;
  if ((g.grass[i] ?? 0) > amt) { g.grass[i] -= amt; return true; }
  if (g.farm?.[i] && cropAt(g, i)) return true;                          // en el sembrado (el daño lo lleva farm.js)
  return false;
};
const sip = (o, g) => {
  const i = (o.f ?? -1) >= 0 ? o.f : g ? Math.floor(o.y) * g.w + Math.floor(o.x) : -1;   // la flor donde se posó
  if (!g?.nectar || i < 0 || !g.flower?.[i] || g.nectar[i] < 1) return false;
  g.nectar[i] -= 1; return true;
};
const MODES = {
  duck: o => [o.s === 'dabble' && !o.young && o.caught != null, o.s === 'sleep' || o.s === 'rest' || o.s === 'idle' || o.s === 'brood'],
  frog: o => [false, o.s === 'sit' || o.s === 'under'],
  owl: o => [false, o.s === 'roost' || o.s === 'perch'],
  bat: o => [false, o.s === 'roost' || o.s === 'home'],   // comen lo que cazan al vuelo (critters.js); colgados descansan
  bee: o => [o.s === 'sip' || (o.sw ? o.full : (o.hv?.honey ?? 0) >= 1), o.s === 'in' || o.s === 'huddle'],          // comen de la miel del panal mientras haya
  butterfly: (o, g) => [o.s === 'sit' && sip(o, g), o.s === 'sit'],
  hopper: (o, g) => [o.s === 'sit' && graze(o, g, 0.004), o.s === 'sit'],
  cricket: (o, g) => [o.s === 'sit' && graze(o, g, 0.003), o.s === 'sit'],
  caterpillar: (o, g) => [o.s === 'pupa' || graze(o, g, 0.004), true],
  ant: o => [!!o.carry || (o.sw ? o.full : (o.a?.food ?? 0) > 0.3), o.s === 'huddle' || o.s === 'walk' && !o.carry && (o.p ?? 1) < 0.05],   // comen de lo que guarda el hormiguero
  termite: o => [false, o.s === 'guard' && !o.path?.length],              // come el pasto que corta, y lo guardado cuando está adentro (termites.js)
  spider: o => [false, ['hub', 'nook', 'rest', 'guard', 'eat', 'ball', 'drift', 'court', 'mate'].includes(o.s)],   // come en su tela (spiders.js)
  dragonfly: o => [false, o.s === 'rest' || o.s === 'sit' || o.s === 'dry' || o.s === 'wheel'], nymph: () => [false, true], isoca: () => [false, true], worm: () => [false, true], torito: o => [false, o.s === 'under' || o.s === 'wait' || o.s === 'nest'],   // cazan de verdad (dragonflies.js)
  wriggler: () => [false, true], mosquito: o => [false, o.s === 'rest'],   // comen en mosquitoes.js
  maggot: () => [false, true],                          // come en maggots.js
  beetle: o => [false, ['under', 'rest', 'play', 'pupa', 'eat'].includes(o.s)],   // come larvas en beetles.js
  fly: o => [false, o.s === 'rest'],                    // come de verdad en flies.js (carroña y néctar)
  eagle: o => [false, o.s === 'nest'],
  vulture: o => [false, o.s === 'nest' || o.s === 'wait'],
  heron: o => [false, o.s === 'roost' || o.s === 'nest' || (o.s === 'wade' && o.want !== 'Hunt')],
  swallow: o => [false, o.s === 'roost'],
  shark: o => [false, o.s === 'swim' && !o._fish],
  orca: o => [false, o.s === 'rest' || o.s === 'swim' || o.s === 'spy'],
  whale: o => [false, o.s === 'rest' || o.s === 'belly' || o.s === 'nurse' || o.s === 'blow'],   // (soplando en la superficie también descansa)                // come cuando cuela krill (whales.js: cada krill que traga)
  krill: (o, g) => [(g?.tickNow ?? 0) - (o.gotAt ?? -1e9) < 25, o.s === 'sink'],   // el bocado de plancton que ya se descontó del mar; descansa cuando deja de nadar y se hunde
  anteater: o => [false, o.s === 'sleep'],
  scorpion: o => [false, ['hole', 'wait', 'ride', 'under'].includes(o.s)],
  chameleon: o => [false, o.s === 'sleep'],                                // come lo que atrapa con la lengua (chameleons.js)
  lizard: o => [false, o.s === 'den' || o.s === 'bask'],                   // come lo que caza (lizards.js)
  squirrel: o => [false, ['drey', 'pup', 'sleep'].includes(o.s)], hedgehog: o => [false, ['den', 'pup'].includes(o.s)],                   // come cuando agarra algo (hedgehog.js)
  fairy: o => [false, o.s === 'sleep' || o.s === 'sit'],                   // come cuando termina el bocado (fairies.js)
  mole: o => [false, ['nest', 'still', 'pup'].includes(o.s)],             // come cuando agarra algo (star-mole.js)
  crab: o => [false, o.s === 'hole'],
  turtle: o => [false, o.s === 'bask' || o.s === 'swim' && o.want !== 'Explore'],
  tortoise: (o, g) => [o.s === 'graze' && graze(o, g, 0.012), ['sleep', 'rest', 'bask', 'shell'].includes(o.s)],   // el pasto de su casilla, que se gasta
  parrot: o => [false, o.s === 'roost' || o.s === 'perch' || o.s === 'nest'],
  toucan: o => [false, o.s === 'roost' || o.s === 'perch' || o.s === 'nest'],
  seaotter: o => [false, ['float', 'sleep', 'groom', 'belly', 'wait'].includes(o.s)],   // come cuando termina de abrir lo que sacó (sea-otters.js)
  camazotz: o => [false, o.s === 'hang' || o.s === 'sit'],
  kraken: o => [false, o.s === 'lurk'],                                    // (kraken.js: come lo que agarra)
  axolotl: o => [false, o.s === 'rest'],                                    // come cuando se traga algo (axolotls.js)
  octopus: o => [false, ['den', 'still', 'brood', 'eat'].includes(o.s)],   // come cuando termina lo que se llevó a la cueva (octopus.js)
  coral: o => [false, o.s === 'rest' || o.s === 'sun' || o.s === 'hide'],   // la luz y cada bocado de plancton: corals.js
  urchin: o => [false, o.s !== 'walk'], clam: o => [false, o.s !== 'walk'],   // shellfish.js: cada bocado de algas o de plancton
  seal: o => [false, o.s === 'out' || o.s === 'rest' || o.s === 'nurse' || o.s === 'pup' || !!o.nap], leopard: o => [false, o.s === 'out' || o.s === 'rest' || o.s === 'nurse' || o.s === 'pup' || o.s === 'lurk' || !!o.nap],
  penguin: o => [false, ['sleep', 'stand', 'sit', 'nest'].includes(o.s)],
  dragon: o => [false, o.s === 'sleep' || o.s === 'lie' || o.s === 'eat'],
  polar: o => [false, o.s === 'rest' || o.s === 'wait'],
  sloth: o => [false, o.s === 'sleep' || o.s === 'hang'],
  monkey: o => [false, o.s === 'sleep' || o.s === 'tree'],
  jaguar: o => [false, o.s === 'rest'],
  caiman: o => [false, o.s === 'bask' || o.s === 'nest' || o.s === 'eat' || (o.s === 'float' && o.want !== 'Explore')],
  pfish: o => [o.s === 'eat' && o.ate == null, o.s === 'rest' || o.s === 'fan'],   // el que cuida su nido casi no se mueve: descansa ahí
  tadpole: o => [o.s === 'graze', o.s !== 'flee' && o.s !== 'nab'],
};
// Sed: cuántos días aguanta sin tomar agua. Las que viven en el agua o en la orilla la tienen siempre a mano (AQUA);
// los bichos toman el rocío de la mañana y el jugo de lo que comen; el resto va a buscarla (drinking.js).
const DRY = { camazotz: 9, dragon: 9, seal: 9, leopard: 9, seaotter: 9, kraken: 30, axolotl: 9, octopus: 9, urchin: 0.7, clam: 1.5, penguin: 9, polar: 9, parrot: 1.8, toucan: 1.8, sloth: 6, heron: 2, tortoise: 5, monkey: 1.3, jaguar: 2, anteater: 1.6, owl: 3, eagle: 3, vulture: 3.5, swallow: 1.2, bat: 1, duck: 1, frog: 1, turtle: 2, scorpion: 9, chameleon: 9, lizard: 9, fairy: 9, squirrel: 9, hedgehog: 9, mole: 9, crab: 2, shark: 9, orca: 30, caiman: 4, whale: 30, krill: 30 };
const AQUA = {
  dragon: () => true,                                                      // le alcanza con la sangre de lo que come
  coral: () => true, urchin: o => o.s !== 'dry', clam: o => o.s !== 'dry', seaotter: () => true, camazotz: () => true, kraken: () => true, axolotl: o => !(o.dry > 0), octopus: () => true,   // (en seco, el erizo y la almeja se resecan)
  seal: () => true, leopard: () => true, penguin: () => true, polar: () => true,               // el agua la sacan de lo que comen, y de la nieve
  maggot: () => true, wriggler: () => true, beetle: o => o.s === 'pupa' || (o.vf ?? 1) > 0.05,   // el escarabajo saca el agua de lo que caza
  nymph: () => true, isoca: () => true, worm: () => true, torito: () => true, dragonfly: () => true,          // la adulta toma rozando el agua, y del jugo de lo que caza
  sloth: o => (o.vf ?? 1) > 0.15,                                        // las hojas que come son casi todo agua
  duck: o => !o.land || o.s === 'dabble', frog: () => true, caiman: o => o.s !== 'trek', crab: () => true, scorpion: o => (o.vf ?? 1) > 0.1, chameleon: () => true, lizard: () => true, fairy: () => true, squirrel: () => true, hedgehog: () => true, mole: () => true, shark: () => true, orca: () => true, whale: () => true, krill: () => true, pfish: () => true, tadpole: () => true,
  turtle: o => !(o.young && o.s === 'run'),
  heron: o => o.s === 'wade' || o.s === 'stir' || o.s === 'bait' || o.s === 'walk' || o.s === 'strike' || o.s === 'eat',   // parada en la orilla: toma cuando quiere
};
const BUGS = new Set(['bee', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'ant', 'termite', 'fly', 'mosquito', 'maggot', 'wriggler', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm']);
// Cuánto aguanta sin comer (en pasos de 20 ticks) y cuánto le rinde comer.
const BURN = { camazotz: 0.0011, dragon: 0.00042, seal: 0.0006, leopard: 0.0005, seaotter: 0.0012, kraken: 0.0007, axolotl: 0.0005, octopus: 0.001, urchin: 0.0005, coral: 0.0009, clam: 0.0005, penguin: 0.0009, polar: 0.0005, parrot: 0.001, toucan: 0.0012, sloth: 0.0004, heron: 0.0008, tortoise: 0.0007, maggot: 0.012, beetle: 0.0012, dragonfly: 0.002, nymph: 0.0011, isoca: 0.0038, worm: 0.0016, torito: 0.0012, fly: 0.0015, mosquito: 0.0012, wriggler: 0.012, spider: 0.00045, owl: 0.001, bat: 0.002, duck: 0.0022, frog: 0.0007, eagle: 0.0009, vulture: 0.0005, shark: 0.0007, orca: 0.0004, swallow: 0.0015, anteater: 0.001, scorpion: 0.00016, chameleon: 0.0006, lizard: 0.0011, fairy: 0.0007, squirrel: 0.002, hedgehog: 0.0013, mole: 0.0016, crab: 0.0006, turtle: 0.0005, monkey: 0.0011, jaguar: 0.0008, caiman: 0.0004, pfish: 0.0008, tadpole: 0.001, whale: 0.0028, krill: 0.0008 };
// La rana es de sangre fría: con la panza floja su cuerpo se pone a ahorrar, y quieta gasta menos. Las de verdad aguantan semanas sin comer.
const frogThrift = o => ((o.vf ?? 1) < 0.45 ? 0.4 : 1) * (o.s === 'sit' || o.s === 'under' ? 0.85 : 1);
const SLOW = { frog: frogThrift, tadpole: o => (changing(o) ? 0.3 : 1.6), squirrel: o => (o.s === 'drey' || o.s === 'pup' ? 0.6 : 1), hedgehog: o => (o.slow ? 0.15 : o.s === 'den' ? 0.6 : 1), axolotl: o => ((o.vf ?? 1) < 0.4 ? 0.5 : 1) * (o.cam ? 0.7 : 1) * (o.young ? 3 : 1), octopus: o => (o.s === 'brood' ? 0.3 : o.young ? 0.6 : 1), coral: o => (o.s === 'drift' ? 3 : 1), chameleon: thrift, lizard: o => thrift(o) * (o.slow ? 0.35 : 1), tortoise: thrift, turtle: thrift, caiman: thrift, spider: o => (o.s === 'ball' ? 1.8 : o.guard || (o.sex === 'M' && (o.g ?? 1) >= 1) ? 0.4 : 1), maggot: o => (o.s === 'pupa' ? 0 : 1), wriggler: o => (o.s === 'pupa' ? 0 : 1), mosquito: o => (o.s === 'rest' ? 0.4 : 1), fly: o => (o.s === 'rest' ? 0.6 : 1), beetle: o => (o.s === 'pupa' ? 0 : (o.young ? 2.5 : 1) * (o.s === 'under' ? 0.25 : o.s === 'fly' ? 1.5 : 1)), nymph: o => (o.g >= 1 ? 0.2 : 1), worm: o => (o.s === 'egg' ? 0 : o.s === 'deep' ? 0.2 : 1), isoca: o => (o.s === 'egg' || o.s === 'pupa' ? 0 : 1), torito: o => (o.s === 'wait' ? 0.05 : o.s === 'under' ? 0.4 : 1), dragonfly: o => (o.s === 'rest' || o.s === 'dry' ? 0.3 : 1), bat: o => (o.s === 'roost' ? 0.2 : 1), whale: o => (o.s === 'rest' || o.s === 'belly' || o.s === 'nurse' ? 0.5 : 1) * (o.young ? 0.6 : 1), pfish: o => (o.sp === 1 ? 0.6 : o.sp === 8 || o.sp === 9 ? 0.5 : 1) * ((o.sz ?? 1) >= 0.75 ? 0.75 : 1) };   // la trucha caza al acecho: gasta poco; el pez grande tiene reservas

function step(o, tick, grid) {
  const mode = MODES[o.k];
  if (!mode || o.mad?.z) return;                                          // un zombie no come ni se cura (zombie.js)
  if (o.vf == null) o.vf = 0.65 + ((o.ph ?? 0.5) % 1) * 0.3;
  if (o.vh == null) { o.ve ??= 0.8; o.vh = 1; o.vb ??= tick; }               // las crías nacen con el hambre puesta pero sin lo demás
  if (o.away) { o.vf = Math.max(o.vf ?? 1, 0.8); o.vw = 1; return; }   // migró: come y toma en el sur
  if (o.s === 'hib') return;                       // hibernando (la rana en el barro) casi no gasta
  const [eat, rest0] = mode(o, grid), rest = rest0 || !!o.tired, burn = (BURN[o.k] ?? 0.005) * (SLOW[o.k]?.(o) ?? 1) * hungerMulC(o);
  o.vf = Math.max(0, Math.min(1, eat ? o.vf + (o.k === 'bat' ? 0.012 : 0.03) : live(o, burn)));
  o.ve = Math.max(0, Math.min(1, o.ve + (rest ? 0.012 : -0.004)));
  const bed = inBed(o), v = o.vs ?? 1;                                   // el sueño: solo vuelve durmiendo (ai/sleep.js)
  if (bed) o.wk = o.wk ? !(v < BED) : v >= RESTED || o.wk == null && v >= BED; else if (o.wk != null) o.wk = undefined;
  o.vs = sleepStep(v, o.k, bed ? !o.wk : bed == null && rest0, !!o.young, STEP);
  thirst(o, tick, grid, eat);
  const dry = (o.vw ?? 1) < 0.03;
  o.vh = Math.max(0, Math.min(1, o.vh + (o.vf < 0.1 || dry ? -0.006 : woundOf(o, tick) || !toxHeal(o) ? 0 : 0.004 * illHeal(o.vt))));
  if (o.vh <= 0 && grid && !o.gone) {               // se murió de hambre (o de sed)
    if (o._H) o._H.cause = dry && o.vf >= 0.1 ? 'sed' : 'hambre'; else o.gone = true;   // las criaturas: su muerte la cierra critter-mind (como la de todo animal)
    if (dry && o.vf >= 0.1) { o.dried = true; grid.dried = grid.dried ?? {}; grid.dried[o.k] = (grid.dried[o.k] ?? 0) + 1; }
    else { o.starved = true; grid.starved = grid.starved ?? {}; grid.starved[o.k] = (grid.starved[o.k] ?? 0) + 1; }
  }
}
function thirst(o, tick, grid, eat) {
  o.vw ??= 1;
  if (o.young && o.mom) { o.vw = o.mom.vw ?? 1; return; }               // la cría toma con la madre (y la leche)
  if (o.young && (o.inNest || o.s === 'nest' || o.s === 'roost')) { o.vw = 1; return; }   // a los pichones los padres les traen comida jugosa
  if (AQUA[o.k]?.(o)) { o.vw = 1; return; }
  const hour = hourOf(tick), rain = grid?.weather === 'rain';
  if (BUGS.has(o.k)) {                                                   // gotas de rocío al amanecer, néctar y hojas
    o.vw = Math.max(0, Math.min(1, o.vw + (eat || rain || (hour >= 4.5 && hour < 7.5) ? 0.02 : -STEP / (3 * TICKS_PER_DAY))));
    return;
  }
  if (o.s === 'hib') return;
  if (o.k === 'monkey' && eat) return;                                   // la fruta y los brotes que come en el árbol le dan agua
  if (o.k === 'tortoise' && eat) { o.vw = Math.min(1, o.vw + 0.004); return; }   // el pasto fresco es casi todo agua
  const days = DRY[o.k] ?? 2, sleeping = o.s === 'sleep' || o.s === 'roost' || o.s === 'home';
  o.vw = Math.max(0, Math.min(1, o.vw - STEP / (days * TICKS_PER_DAY) * (sleeping ? 0.5 : 1) + (rain ? 0.012 : 0)));   // con lluvia toman de los charcos y las hojas
}
export function vitalsSystem(grid, tick) {
  if (tick % STEP) return;
  for (const o of grid.critters ?? []) step(o, tick, grid);
  for (const o of grid.bugs ?? []) step(o, tick, grid);
}
// Con hambre sale a cazar (lo usan la rana y otras para decidir).
export const hungry = o => (o.vf ?? 1) < 0.4;
// La rana come cuando atrapa un bicho con la lengua.
export const fed = (o, n = 0.25) => { const v = (o.vf ?? 0.6) + n; o.vf = Math.min(1, v); saveFat(o, v - 1); };   // lo que no le entra, a las reservas
// Barras para la ficha: [nombre, valor, color]. Vida: cuánto le queda (si tiene fecha de muerte).
export function vitalsOf(o, tick) {
  if (!MODES[o.k]) return null;
  if (o.vf == null) step(o, tick);                                      // recién salida: arranca con lo suyo
  const out = [['Salud', o.vh, '#e05d5d'], ['Hambre', o.vf, '#f2c94c'], ['Energía', o.ve, '#5db3e0'], ['Sueño', o.vs ?? 1, '#8f8ae0'], ['Sed', o.vw ?? 1, '#4aa0e0']];
  if (o.dies) out.push(['Vida', Math.max(0, Math.min(1, (o.dies - tick) / Math.max(1, o.dies - (o.vb ?? o.born ?? tick)))), '#8fd45f']);
  return out;
}

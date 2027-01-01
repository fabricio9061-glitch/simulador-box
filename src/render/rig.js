// Cuerpos con animación procedural (de cerca). Cada animal grande lleva un esqueleto simple que se calcula en cada cuadro a
// partir de lo que está haciendo en el mundo, no de cuadros dibujados a mano:
// · las patas pisan según la distancia que recorre: la pata apoyada queda quieta contra el suelo mientras el cuerpo avanza y,
//   cuando quedó atrás, se levanta doblando la rodilla y se adelanta. Al paso va de a una pata, al trote en diagonal, al galope
//   las de atrás juntas y después las de adelante, el oso las de un mismo lado; el conejo salta y la serpiente ondula.
// · el lomo sube y baja con cada pisada; quieto, respira (más rápido si viene de correr, más lento si duerme).
// · la cabeza mira alrededor, baja a pastar o a tomar agua y la levanta de a ratos para vigilar (más seguido el que es más
//   nervioso), desgarra la presa, muerde, embiste o picotea.
// · las orejas se mueven solas y van para atrás al correr; parpadea a su ritmo.
// · la cola es una cadena con física de resorte: se queda atrás al arrancar, se balancea con el paso y espanta las moscas.
// Cada animal tiene sus propios tiempos al azar, así que nunca hay dos que se muevan igual ni uno que repita lo mismo.
import { sobekAct } from './sobek-acts.js?v=884';
import { lobizonAct } from './lobizon-acts.js?v=884';
import { socavonAct } from './socavon-acts.js?v=884';
import { enconoAct } from './encono-acts.js?v=884';
import { raigonAct } from './raigon-acts.js?v=884';
import { amasijoAct } from './amasijo-acts.js?v=884';
import { engendroAct } from './engendro-acts.js?v=884';
import { aracneAct } from './aracne-acts.js?v=884';
import { atomoAct } from './atomo-acts.js?v=884';
import { paintRig, restPose, HEAD_DOWN, RIG_W, RIG_H, RIG_OX, RIG_OY, SHUT, GLINT } from './hd-animals.js';
import { isSnake } from '../data/snake-kinds.js?v=884';
import { paintSmall, hasSmall } from './small-animals.js';
import { tickNow } from '../ai/mind.js';
import { lionAct } from './lion-acts.js?v=884';
import { gorillaAct } from './gorilla-acts.js?v=884';
import { bigfootAct } from './bigfoot-acts.js?v=884';
import { FIGHTS, fightAct } from './fight-acts.js?v=884';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const frac = v => v - Math.floor(v);
const rnd = (a, b) => a + Math.random() * (b - a);

// Andares. duty: parte del ciclo con la pata apoyada; offs: cuándo pisa cada pata [trasera lejana, trasera cercana,
// delantera lejana, delantera cercana]; beats: cuántas veces sube y baja el lomo por ciclo.
const WALK = { duty: 0.7, offs: [0, 0.5, 0.25, 0.75], beats: 2 };
const TROT = { duty: 0.5, offs: [0, 0.5, 0.5, 0], beats: 2 };
const GALLOP = { duty: 0.4, offs: [0, 0.1, 0.5, 0.6], beats: 1 };
const AMBLE = { duty: 0.65, offs: [0, 0.5, 0.12, 0.62], beats: 2 };
const BIPED = { duty: 0.6, offs: [0, 0.5], beats: 2 };
const PAWS = { duty: 0.5, offs: [0, 0.5], beats: 2 };
// walk / run: [andar, largo del paso (píxeles del dibujo), cuánto levanta la pata]. breath: segundos por respiración.
// nerv: qué tan seguido mira alrededor, vigila y mueve las orejas (0 tranquilo, 1 nervioso). tail: cola articulada
// (chain, con su ángulo de partida), bandera (flag: el ciervo la levanta al huir) o meneo (wag: la cabra).
const SP = {
  cow: { walk: [WALK, 5, 1], run: [TROT, 7, 2], breath: 3.4, nerv: 0.25, tail: 'chain', a0: Math.PI / 2, swish: true },
  sheep: { walk: [WALK, 4, 1], run: [TROT, 6, 2], breath: 2.8, nerv: 0.5 },
  chicken: { walk: [BIPED, 4, 1], run: [BIPED, 6, 2], breath: 1.3, nerv: 0.8 },
  wolf: { walk: [TROT, 5, 1], run: [GALLOP, 8, 2], breath: 2.4, nerv: 0.4, tail: 'chain', a0: 3.785, ears: true },
  fox: { walk: [TROT, 4, 1], run: [GALLOP, 7, 2], breath: 2, nerv: 0.7, tail: 'chain', a0: 3.785, ears: true },
  rabbit: { hop: [10, 2], hopRun: [16, 4], breath: 0.9, nerv: 1, ears: true },
  mouse: { walk: [PAWS, 3, 1], run: [PAWS, 4, 1], breath: 0.7, nerv: 1, tail: 'chain', a0: Math.PI, ears: true },
  snake: { breath: 3.5, nerv: 0.3 }, viper: { breath: 4, nerv: 0.2 }, cobra: { breath: 3, nerv: 0.4 }, boa: { breath: 5, nerv: 0.1 },
  deer: { walk: [WALK, 6, 1], run: [GALLOP, 9, 3], breath: 2.4, nerv: 0.9, tail: 'flag', ears: true },
  unicorn: { walk: [WALK, 6, 1], run: [GALLOP, 10, 3], breath: 2.6, nerv: 0.4, tail: 'chain', a0: 2.2, ears: true },
  moose: { walk: [WALK, 6, 1], run: [TROT, 8, 3], breath: 2.8, nerv: 0.4, tail: 'flag', ears: true },
  goat: { walk: [WALK, 4, 1], run: [TROT, 6, 2], breath: 2.4, nerv: 0.6, tail: 'wag', ears: true },
  boar: { walk: [TROT, 4, 1], run: [GALLOP, 6, 2], breath: 2.6, nerv: 0.5, tail: 'chain', a0: Math.PI, wiggle: true },
  pig: { walk: [TROT, 4, 1], run: [GALLOP, 5, 2], breath: 2.8, nerv: 0.3, tail: 'chain', a0: Math.PI, wiggle: true },
  elephant: { walk: [WALK, 5, 1], run: [WALK, 7, 1], breath: 3.4, nerv: 0.4, tail: 'flag', ears: true },
  cerdoli: { walk: [TROT, 4, 1], run: [GALLOP, 6, 2], breath: 2.7, nerv: 0.6, tail: 'chain', a0: Math.PI, wiggle: true },
  lion: { walk: [WALK, 5, 1], run: [GALLOP, 9, 2], breath: 3, nerv: 0.25, tail: 'chain', a0: 2.6 },
  socavon: { walk: [WALK, 11, 2], run: [GALLOP, 15, 4], breath: 3.8, nerv: 0.2, tail: 'chain', a0: 3 }, encono: { walk: [WALK, 11, 2], run: [GALLOP, 15, 4], breath: 3.8, nerv: 0.2, tail: 'chain', a0: 3 }, raigon: { walk: [WALK, 11, 2], run: [GALLOP, 15, 4], breath: 3.8, nerv: 0.2, tail: 'chain', a0: 3 }, amasijo: { walk: [WALK, 11, 2], run: [GALLOP, 15, 4], breath: 3.8, nerv: 0.2, tail: 'chain', a0: 3 }, engendro: { walk: [WALK, 11, 2], run: [GALLOP, 15, 4], breath: 3.8, nerv: 0.2, tail: 'chain', a0: 3 }, lobizon: { walk: [WALK, 9, 2], run: [GALLOP, 17, 4], breath: 3.4, nerv: 0.4, tail: 'chain', a0: 3 }, aracne: { walk: [WALK, 9, 1], run: [GALLOP, 13, 2], breath: 4, nerv: 0.2, tail: 'chain', a0: 3 }, sobek: { walk: [WALK, 13, 2], run: [GALLOP, 22, 5], breath: 5, nerv: 0.1, tail: 'chain', a0: 3 }, atomo: { walk: [WALK, 14, 3], run: [GALLOP, 24, 5], breath: 5, nerv: 0.12, tail: 'chain', a0: 3 }, bigfoot: { walk: [WALK, 8, 2], run: [GALLOP, 12, 4], breath: 3.6, nerv: 0.4 },
  coloso: { walk: [WALK, 15, 3], run: [GALLOP, 24, 6], breath: 4.6, nerv: 0.15 },
  gorilla: { walk: [WALK, 5, 1], run: [GALLOP, 8, 2], breath: 3.2, nerv: 0.25 },
  bear: { walk: [AMBLE, 5, 1], run: [GALLOP, 7, 2], breath: 3.6, nerv: 0.2 },
  meerkat: { walk: [TROT, 4, 1], run: [GALLOP, 6, 2], breath: 1.1, nerv: 1, tail: 'chain', a0: 2.6 },
  dog: { walk: [TROT, 4, 1], run: [GALLOP, 8, 2], breath: 2, nerv: 0.5, tail: 'chain', a0: 3.8, ears: true },
  cat: { walk: [WALK, 4, 1], run: [GALLOP, 7, 2], breath: 1.8, nerv: 0.5, tail: 'chain', a0: 3.4, ears: true },
  otter: { walk: [TROT, 4, 1], run: [GALLOP, 7, 2], breath: 2.2, nerv: 0.7, tail: 'chain', a0: 2.9 },
  aardvark: { walk: [WALK, 5, 1], run: [GALLOP, 8, 2], breath: 2.4, nerv: 0.7, tail: 'chain', a0: 2.8, ears: true },
  ratel: { walk: [TROT, 4, 1], run: [GALLOP, 6, 2], breath: 2.2, nerv: 0.4, tail: 'chain', a0: 2.6 },
};

// Lo propio de cada especie (ai/ethology.js), hecho postura. Mientras camina hacia el lugar, camina.
const HOOVED = new Set(['elephant', 'boar', 'pig', 'cerdoli', 'cow', 'deer', 'moose', 'unicorn', 'goat', 'sheep']);   // los que rascan el suelo y embisten con la cabeza
// Peleando de cerca: el golpe se ve en el momento en que llega (job.hitAt); entre uno y otro muestra los dientes, y el oso se levanta en dos patas para tirar el zarpazo.
const blowPose = (sp, j) => { if (sp === 'lion') return lionAct(j, false); const u = tickNow() - (j.hitAt ?? -99); return u >= 0 && u < 5 ? (HOOVED.has(sp) ? 'butt' : 'bite') : sp === 'bear' && (j.next ?? 0) > tickNow() && j.next - tickNow() < 9 ? 'rear' : HOOVED.has(sp) ? 'scrape' : 'snarl'; };
const OWN = {
  DigNest: (sp, j, mv) => mv ? null : j.eat ? 'tear' : j.t ? 'dig' : 'sniff',
  RaidBurrow: (sp, j, mv) => !mv && j.eat ? 'tear' : null,
  Hunt: (sp, j, mv) => sp === 'lion' ? (j.glare > tickNow() ? 'menace' : lionAct(j, mv)) : j.squeeze ? 'squeeze' : j.leap ? 'leap' : j.listen ? 'listen' : null,
  DenDig: (sp, j, mv) => mv ? null : 'dig',
  BearDig: (sp, j, mv) => mv ? null : j.id == null && j.sniff ? (j.sniff % 24 < 9 ? 'dig' : 'sniff') : 'dig',
  BearCave: (sp, j, mv) => mv ? null : 'sniff',
  BearDuel: (sp, j, mv) => mv ? null : j.up ? 'rear' : j.stage === 'fight' ? 'bite' : 'alert',   // por la cueva: rugen, se paran en dos patas y se tiran mordiscos
  Contest: (sp, j, mv) => mv ? null : j.stage === 'fight' ? 'bite' : sp === 'bear' && j.up ? 'rear' : 'snarl',   // por la comida (ai/spoils.js): muestra los dientes, y si ninguno afloja, tarascones
  Threaten: (sp, j, mv) => mv ? null : j.paw && HOOVED.has(sp) ? 'scrape' : 'snarl',   // el aviso (ai/temper.js): muestra los dientes y rasca el suelo
  Charge: (sp, j, mv) => mv ? null : blowPose(sp, j),
  Frenzy: (sp, j, mv) => mv ? null : j.foe == null ? 'snarl' : blowPose(sp, j),   // fuera de sí (world/frenzy.js)
  Zombie: (sp, j, mv) => mv || j.foe == null ? null : blowPose(sp, j),   // world/zombie.js
  Arena: (sp, j, mv) => mv ? null : blowPose(sp, j),                     // el simulador de peleas (world/arena.js)
  Protect: (sp, j, mv) => mv ? null : blowPose(sp, j),
  Unbind: (sp, j, mv) => mv || !j.near ? null : 'tear',                     // tironea de la telaraña o de la raíz (ai/jobs/unbind-jobs.js)
  Scraps: (sp, j, mv) => mv ? (j.close ? 'stalk' : null) : j.lie ? 'lie' : 'alert',   // espera las sobras a unos pasos, sin sacarle los ojos de encima
  BearBed: (sp, j, mv) => mv ? null : j.phase === 'rake' ? 'dig' : null,
  DenEat: (sp, j, mv) => mv ? null : j.at ? 'tear' : 'idle',
  LieLow: (sp, j, mv) => mv ? null : j.nest ? 'lie' : 'low',
  Labor: (sp, j, mv) => mv ? null : j.down ? 'strain' : 'idle',         // pariendo (ai/jobs/birth-jobs.js)
  Newborn: (sp, j) => j.pose ?? 'lie',
  AfterBirth: (sp, j, mv) => mv ? null : j.licks ? 'lick' : j.sit ? (sp === 'gorilla' ? 'gsit' : 'lie') : 'idle',
  Attend: (sp, j, mv) => mv ? null : j.touch ? 'touch' : 'idle',
  NestBuild: (sp, j, mv) => mv ? null : j.lying ? 'lie' : 'root',
  FeedPups: (sp, j, mv) => mv ? null : j.near ? 'feed' : 'idle',
  Rub: (sp, j, mv) => mv || !j.at ? null : sp === 'bear' ? 'rub' : 'scrape',
  Lick: (sp, j, mv) => mv ? null : j.t ? 'lick' : 'idle',
  EatBerries: (sp, j, mv) => mv || !j.high ? null : sp === 'goat' || sp === 'bear' ? 'rear' : 'reach',   // la fruta que cuelga (ai/forage.js)
  Browse: (sp, j, mv) => mv ? null : j.bush ? 'eat' : sp === 'goat' ? 'rear' : 'reach',
  DustBath: (sp, j, mv) => mv ? null : 'dust',
  EatBranch: (sp, j, mv) => mv ? null : j.push ? 'butt' : j.down ? 'graze' : 'reach',   // el elefante (ai/elephants.js)
  Twigs: (sp, j, mv) => mv ? null : 'reach',                             // el alce (ai/moose.js)
  DipHorn: (sp, j, mv) => mv ? null : 'dip',                            // el unicornio (ai/unicorn.js)
  PureDrink: (sp, j, mv) => mv ? null : 'drink',
  LapRest: (sp, j, mv) => mv || !j.lie ? null : 'inlap',
  WaterPlants: (sp, j) => j.up ? 'idle' : 'drink',
  EatSnow: () => 'graze',
  Shade: (sp, j, mv) => mv ? null : 'lie',
  CoolOff: (sp, j, mv) => mv ? null : j.how === 'water' ? (sp === 'bear' || sp === 'wolf' ? 'lie' : 'drink') : 'lie',   // (ai/comfort.js)
  GetWarm: (sp, j, mv) => mv ? null : 'lie',
  StandGround: (sp, j) => j.kick > 14 ? 'butt' : 'snarl',
  RutPit: (sp, j) => j.lie ? 'lie' : j.t < 110 ? 'scrape' : j.t < 150 ? 'idle' : 'air',
  OpenMound: (sp, j, mv) => mv ? (j.hill ? null : 'sniff') : j.eat ? 'lap' : 'dig',   // el cerdo hormiguero (ai/aardvarks.js)
  Fish: (sp, j, mv) => mv ? null : j.meal ? j.phase === 'bank' && !j.call ? 'tear' : 'idle' : j.phase === 'look' ? 'alert' : null,   // la nutria (ai/otters.js)
  NabBug: (sp, j, mv) => j.got ? 'tear' : mv ? 'stalk' : 'sniff',           // la comida chica (ai/small-fare.js)
  OpenAnts: (sp, j, mv) => mv ? null : j.eat ? 'lap' : 'dig',
  BearGraze: (sp, j, mv) => mv ? null : 'graze',
  PawFish: (sp, j, mv) => tickNow() - j.hitAt < 8 ? 'bite' : j.phase === 'dash' || j.phase === 'back' || mv ? null : j.phase === 'eat' ? 'tear' : 'alert',
  PetBark: (sp, j, mv) => mv ? null : 'bark',                            // el perro y el gato (ai/pets.js)
  PetHiss: () => 'arch',
  PetScrap: (sp, j, mv) => mv ? null : j.eat ? 'tear' : 'sniff',
  PetBeg: (sp, j, mv) => mv ? null : j.sit ? 'sit' : 'idle',
  PetGreet: (sp, j, mv) => mv ? null : j.glad ? 'glad' : 'idle',
  PetNear: (sp, j, mv, b) => mv ? null : b.resting ? 'lie' : sp === 'cat' && j.lie ? 'wash' : 'idle',
  Groom: (sp, j, mv) => mv ? null : j.t < 90 ? 'dust' : 'lick',
  Spraint: (sp, j, mv) => mv ? 'sniff' : j.sat ? 'lie' : 'sniff',
  PrideRest: (sp, j, mv) => mv ? null : j.lie ? 'lie' : 'idle',          // el león (ai/lions.js)
  LionLair: (sp, j, mv) => mv ? null : 'lie',
  Roar: (sp, j) => j.up ? 'crow' : 'proud',
  HeadRub: (sp, j, mv) => mv ? null : j.rub ? 'lick' : 'idle',
  NurseAunt: (sp, j, mv) => mv ? null : j.fed ? 'lap' : 'idle',
  TailPlay: (sp, j, mv) => mv ? 'stalk' : j.leap ? 'leap' : j.on ? 'low' : 'idle',
  LionDuel: (sp, j, mv) => lionAct(j, mv),                              // (lion-acts.js)
  OustCub: (sp, j, mv) => mv ? null : blowPose(sp, j),
  HoodUp: () => 'hood',                                                  // las serpientes (ai/snakes.js)
  Trodden: (sp, j, mv) => mv ? null : j.strike ? 'bite' : sp === 'cobra' ? 'hood' : 'snarl',   // la pisaron (ai/trodden.js)
  BurySand: (sp, j, mv, b) => mv ? null : b.buried ? 'buried' : 'wriggle',
  Perch: (sp, j, mv, b) => mv ? null : j.squeeze ? 'squeeze' : b.perched != null ? 'coil' : 'climb',
  PlayDead: () => 'belly',
  FrogHunt: (sp, j, mv) => mv ? 'stalk' : 'alert',
  PeekOut: (sp, j, mv) => mv ? null : 'alert',
  DigIn: (sp, j, mv) => mv ? null : j.up > 0 ? 'rear' : 'dig',
  Grub: (sp, j, mv) => mv ? null : j.eat ? 'tear' : j.t ? 'dig' : 'sniff',   // las que escarban (ai/meerkats.js, ai/ratel.js)
  Sentinel: (sp, j, mv) => mv ? null : 'tall',
  Babysit: (sp, j, mv) => mv ? null : j.sit ? 'lie' : 'tall',
  SunBath: (sp, j, mv) => mv ? null : 'tall',
  Mob: (sp, j, mv) => mv && !j.close ? null : 'mob',
  Oust: (sp, j, mv) => mv ? null : 'mob',                                 // en la puerta, después de echar a un intruso (ai/lodgers.js)
  GivePup: (sp, j, mv) => mv ? null : 'feed',
  FaceOff: (sp, j, mv) => mv ? null : 'snarl',
  TrunkBath: (sp, j, mv) => mv ? null : 'spray',
  Vigil: (sp, j, mv) => mv ? null : 'touch',
  Greet: (sp, j, mv) => mv ? null : 'touch',
  Crow: (sp, j) => j.sing ? 'crow' : 'proud',
  Tidbit: (sp, j, mv) => mv ? null : j.came ? 'alert' : 'peck',
  Wash: () => 'wash',
  Binky: (sp, j) => j.pz > 0.05 ? 'leap' : 'idle',
  Hold: (sp, j, mv, b) => mv ? null : b.hold?.grip ? 'snarl' : b.hold?.roar ? 'crow' : b.hold?.label === 'Se deja acariciar' ? 'glad' : b.hold?.label === 'Se deja lamer' ? 'idle' : b.hold?.label === 'Come lo que le trajeron' || b.hold?.label === 'Come lo que atrapó' ? 'feed' : null,
};
const AIR_OK = new Set(['Wander', 'Graze', 'Alert', 'Loaf', 'Investigate', 'Drink', 'EatBerries', 'Track', 'Hold', 'Regroup', 'Follow']);
// Qué está haciendo, según su tarea (lo que se ve: no es lo mismo pastar que huir).
export function activity(species, brain, mover, sex) {
  if (mover?.aloft) return 'held';                                      // por el aire (world/powers.js)
  const moving = mover?.path.length > 0;
  if (!brain) return moving ? 'walk' : 'idle';
  if (brain.asleep) return 'sleep';
  if (brain.hes?.cower) return 'cower';                                 // perdió la pelea: aplastado, antes de irse (ai/lions.js)
  if (mover && tickNow() - (mover.clung ?? -9) < 3) {                    // tiene a su cazador prendido encima (ai/lion-moves.js): se hunde, o se da vuelta y pega
    const a = !moving && FIGHTS.has(species) && (brain.job?.type === 'StandGround' || brain.fight?.role === 'def') ? fightAct(species, brain.job, false, brain, sex) : null; return a && a !== 'square' ? a : 'sink';
  }
  if (brain.hes) return 'hes';                                          // dudando: frena y mira a un lado y al otro
  const job = brain.job, ty = job?.type;
  if (brain.air && !moving && AIR_OK.has(ty ?? 'Wander')) return 'air';  // le llegó un olor: el hocico en alto, oliendo el viento
  if (ty === 'Track') return moving ? 'track' : 'sniff';                // siguiendo un rastro: la nariz al suelo
  if (ty === 'Flee' || ty === 'FleeFire' || ty === 'Retreat') return moving ? 'flee' : 'alert';
  if (species === 'gorilla' || species === 'coloso') { const a = gorillaAct(job, moving, brain.eth?.silver, brain); if (a !== undefined) return a ?? (moving ? (mover.run ? 'run' : 'walk') : 'idle'); }   // (gorilla-acts.js)
  if (species === 'socavon') { const a = socavonAct(job, moving); if (a) return a; }
  if (species === 'encono') { const a = enconoAct(job, moving); if (a) return a; }
  if (species === 'raigon') { const a = raigonAct(job, moving); if (a) return a; }
  if (species === 'amasijo') { const a = amasijoAct(job, moving); if (a) return a; }
  if (species === 'engendro') { const a = engendroAct(job, moving); if (a) return a; }   // (engendro-acts.js)
  if (species === 'lobizon') { const a = lobizonAct(job, moving); if (a) return a; }   // (lobizon-acts.js)
  if (species === 'aracne') { const a = aracneAct(job, moving); if (a) return a; }   // (aracne-acts.js)
  if (species === 'sobek') { const a = sobekAct(job, moving, brain); if (a) return a; }   // (sobek-acts.js)
  if (species === 'atomo') { const a = atomoAct(job, moving); if (a) return a; }   // (atomo-acts.js)
  if (species === 'bigfoot') { const a = bigfootAct(job, moving, brain); if (a !== undefined) return a ?? (moving ? (mover.run ? 'run' : 'walk') : 'idle'); }   // (bigfoot-body.js)
  if (FIGHTS.has(species)) { const a = fightAct(species, job, moving, brain, sex); if (a) return a; }   // peleando o prendido de su presa (fight-acts.js)
  const own = OWN[ty]?.(species, job, moving, brain);                  // lo propio de cada especie (ai/ethology.js)
  if (own) return own;
  if (ty === 'Hunt') {
    if (job.glare > tickNow()) return 'snarl';                          // le gruñe al que se arrima a su comida
    if (moving) return mover.run ? 'chase' : 'stalk';
    return job.eat ? 'tear' : 'bite';
  }
  if (ty === 'Larder') {                                                // lo que sobró de la presa (ai/jobs/larder-jobs.js)
    if (moving) return mover.run ? 'run' : 'walk';
    return job.phase === 'dig' ? 'dig' : job.alert ? 'alert' : 'lie';
  }
  if (moving) return mover.run ? 'run' : 'walk';
  if (ty === 'Graze') return species === 'chicken' ? 'peck' : species === 'boar' || species === 'pig' || species === 'cerdoli' ? 'root' : 'graze';
  if (ty === 'Drink') return 'drink';
  if (ty === 'EatBerries' || ty === 'RaidHive' || ty === 'Root') return ty === 'Root' && job.near ? 'tear' : 'eat';
  if (ty === 'RaidBurrow') return species === 'boar' || species === 'pig' || species === 'cerdoli' ? 'root' : 'sniff';   // hoza o escarba la madriguera con la nariz en el suelo
  if (ty === 'Rut') return 'butt';
  if (ty === 'Hold' || ty === 'Protect') return 'alert';
  if (ty === 'Alert') return 'stare';
  if (ty === 'Brood' && brain.aware && tickNow() < brain.aware.until + 120) return 'flat';   // la clueca con un cazador cerca: aplastada y quieta
  if (ty === 'Wallow' && !mover?.path.length) return 'lie';   // revolcándose en el barro
  if (ty === 'Loaf' || ty === 'Brood' || ty === 'Convalesce') return 'lie';   // (el enfermo o el rengo, echado aparte)                   // echada (la gallina, sobre sus huevos)
  if (ty === 'Investigate') return 'sniff';
  return 'idle';
}

const ST = new Map();
let sweepAt = 0;
function newState(sp, x, y, t) {
  return { sp, x, y, t, seen: t, v: 0, pv: 0, ph: Math.random(), dist: 0, amp: 0, run: 0, ex: 0, bph: Math.random(),
    hx: 0, hy: 0, hs: 0, look: [0, 0], lookAt: t + rnd(0.3, 3), vig: false, vigAt: t + rnd(1, 4),
    earAt: t + rnd(0.5, 5), earUntil: 0, earDir: [0, -1], blinkAt: t + rnd(0.3, 4), blinkUntil: 0,
    tt: 0, tw: 0, tl: [0, 0, 0, 0], swishAt: t + rnd(1, 5), flickAt: t + rnd(1, 6), flickUntil: 0,
    peckAt: t + rnd(0.2, 2), peckUntil: 0, tongueAt: t + rnd(0.5, 3), tongueUntil: 0, sniffAt: t + rnd(1, 5), sniffUntil: 0,
    lungeAt: t + rnd(0.2, 0.8), lungeUntil: 0, key: '', base: null, small: null, out: null };
}
// Avanza lo que caminó desde el cuadro anterior (en píxeles del dibujo: una casilla son 32, menos en las crías que se dibujan
// achicadas) y su velocidad, suavizada.
function travel(s, x, y, t, shrink) {
  const dt = clamp(t - s.t, 0, 0.1);
  let d = Math.hypot(x - s.x, y - s.y);
  if (d > 1.5) d = 0;                                                     // apareció en otro lado: no cuenta como paso
  s.x = x; s.y = y; s.t = t; s.seen = t;
  const px = d * 32 / shrink;
  if (dt > 0) s.v += (px / dt - s.v) * Math.min(1, dt * 12);
  s.dist += px;
  return [dt, px];
}

// La fase del paso de quien camina sin esqueleto (los aldeanos, y los animales de lejos): 0..1 por ciclo de dos pasos.
// Se mide por la distancia, así los pies no resbalan: corriendo, el ciclo es más rápido porque avanza más.
export function walkPhase(e, x, y, tMs, shrink = 1, cycle = 14) {
  const t = tMs / 1000;
  let s = ST.get(e);
  if (!s) ST.set(e, s = newState(null, x, y, t));
  const [dt, px] = travel(s, x, y, t, shrink);
  s.ph += Math.min(px / cycle, dt * 5);
  return frac(s.ph);
}

// El cuadro del animal en este momento, ya con su borde (un lienzo propio que se vuelve a dibujar solo si cambió algo).
// o: { species, sex, look, young, shrink, x, y, run, brain, mover, mind (carácter), t (ms), ink (color del borde) }
export function animalRig(e, o) {
  const t = o.t / 1000, sp = o.species, P = SP[sp] ?? SP.cow;
  let s = ST.get(e);
  if (!s || s.sp !== sp) { const old = s; ST.set(e, s = newState(sp, o.x, o.y, t)); if (old) s.ph = old.ph; }
  const [dt, px] = travel(s, o.x, o.y, t, o.shrink);
  const act = activity(sp, o.brain, o.mover), asleep = act === 'sleep';
  const moving = s.v > 1.5 && !asleep;
  s.amp += ((moving ? 1 : 0) - s.amp) * Math.min(1, dt * 7);
  s.run += ((moving && o.run ? 1 : 0) - s.run) * Math.min(1, dt * 6);
  s.ex = clamp(s.ex + (s.run > 0.5 ? dt * 0.25 : -dt * 0.035), 0, 1);     // agitado después de correr
  const K = restPose();
  K.sex = o.sex; K.young = o.young; K.low = asleep || act === 'lie' || act === 'flat'; K.legs = [];
  const fast = s.run > 0.5, nerv = clamp(P.nerv + ((o.mind?.nervous ?? 0.5) - 0.5) * 0.7, 0, 1);   // su carácter: el nervioso mira más seguido

  // ---- patas, saltos u ondulación ----
  let by = 0, gait = null;
  if (sp === 'rabbit') {                                                 // salta: las patas se estiran en el aire
    const [len, h] = fast ? P.hopRun : P.hop;
    s.ph += Math.min(px / len, dt * 5);                                  // a toda velocidad (x10) no más de 5 saltos por segundo
    const u = frac(s.ph), air = u > 0.3 ? Math.sin(Math.PI * (u - 0.3) / 0.7) : 0;
    by = -Math.round(air * h * s.amp); K.reach = Math.round(air * s.amp * 2) / 2;
  } else if (isSnake(sp)) {                                           // la onda queda quieta contra el suelo mientras avanza
    K.wave = Math.round(s.dist * 2) / 2;
  } else {
    const [G, stride, lift] = fast ? P.run : P.walk;
    gait = G;
    s.ph += Math.min(px / (stride / G.duty), dt * 5);                    // en un ciclo el cuerpo avanza un paso por cada apoyo (a x10, tope de 5 por segundo)
    for (const off of G.offs) {
      const u = frac(s.ph + off);
      let dx, lf = 0;
      if (u < G.duty) dx = stride / 2 - stride * (u / G.duty);           // apoyada: se va quedando atrás
      else { const k = (u - G.duty) / (1 - G.duty); dx = -stride / 2 + stride * k * k * (3 - 2 * k); lf = Math.sin(Math.PI * k) * lift; }   // en el aire: se adelanta
      K.legs.push([Math.round(dx * s.amp), Math.round(lf * s.amp)]);
    }
    if (s.amp > 0.25) by = -Math.round(s.amp * (G.beats === 1 ? 1.6 : 1) * (0.5 - 0.5 * Math.cos(TAU * G.beats * s.ph)));
  }
  // respiración (quieto o durmiendo)
  s.bph += dt / (P.breath * (asleep ? 1.4 : 1) / (1 + 1.6 * s.ex));
  if (s.amp <= 0.25 && sp !== 'rabbit' && Math.sin(TAU * s.bph) > 0.5) by = -1;
  K.by = by;

  // ---- cabeza ----
  const down = HEAD_DOWN[sp] ?? [1, 5, 0.3];
  let tx = 0, ty = 0, ts = 0, rate = 26;
  const lookAround = (often, up) => {
    if (t >= s.lookAt) {
      const opts = up ? [[0, -1], [1, -1], [-1, -1], [0, 0], [1, 0]] : [[0, 0], [0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [1, 1]];
      s.look = opts[Math.floor(Math.random() * opts.length)];
      s.lookAt = t + rnd(1, 4.5) / (0.45 + nerv) / often;
    }
    [tx, ty] = s.look;
  };
  switch (act) {
    case 'sleep': ty = isSnake(sp) ? 0 : 1; break;
    case 'idle': lookAround(1, false); break;
    case 'alert': lookAround(2.5, true); break;
    case 'hes': tx = Math.floor(t * 1.6 + s.ph * 3) % 2 ? 1 : -1; ty = -1; if (P.ears && Math.floor(t * 1.6) % 2) { K.ex = -1; K.ey = 0; } break;   // mira a un lado y al otro
    case 'stare': tx = 1; ty = -1; if (P.ears) { K.ex = 0; K.ey = -1; } break;   // mira fijo hacia el peligro, orejas paradas
    case 'sniff': case 'track': tx = 1; ty = Math.round(down[1] * 0.3); ts = down[2] * 0.3; break;   // estira el cuello para olfatear
    case 'air': tx = 1; ty = -2 + (Math.sin(t * 22) > 0.4 ? 1 : 0); if (P.ears) { K.ex = 0; K.ey = -1; } break;   // el hocico en alto, oliendo a golpecitos
    case 'flat': tx = 1; ty = down[1] - 2; ts = 0; rate = 40; break;       // aplastada sobre el nido: el cuello estirado hacia adelante, pegado al suelo, sin moverse
    case 'lie':                                                             // echado: rumia (la boca sube y baja) o mira tranquilo
      lookAround(0.4, false); ty = Math.max(0, ty);
      if (sp === 'cow' || sp === 'sheep' || sp === 'goat' || sp === 'deer') ty += Math.sin(t * 6 + s.bph) > 0.3 ? 1 : 0;
      break;
    case 'walk':
      if (Math.random() < dt * 0.15) s.lookAt = t;                       // caminando mira menos, pero a veces mira
      lookAround(0.5, false);
      if (sp === 'wolf' || sp === 'fox' || sp === 'bear' || sp === 'lion' || sp === 'boar' || sp === 'pig' || sp === 'cerdoli') {   // olfatea el suelo de a ratos
        if (t >= s.sniffAt) { s.sniffUntil = t + rnd(0.6, 1.6); s.sniffAt = t + rnd(2, 7); }
        if (t < s.sniffUntil) { tx = 1; ty = Math.round(down[1] * 0.5); ts = down[2] * 0.5; }
      }
      break;
    case 'run': case 'chase': tx = 1; ty = sp === 'deer' || sp === 'cow' ? 0 : 1; break;
    case 'flee': tx = 1; ty = sp === 'deer' || sp === 'goat' ? -1 : 1; break;
    case 'stalk': tx = 1; ty = Math.round(down[1] * 0.35); ts = down[2] * 0.3; break;
    case 'graze': case 'root': case 'drink': {
      const scan = o.brain?.job?.scan;                                     // la IA decide cuándo vigila (ai/mind.js): la cabeza la sigue
      if (scan != null && act !== 'drink') { if (scan && !s.vig) s.lookAt = t; s.vig = scan; }
      else if (act !== 'drink' && t >= s.vigAt) {                        // levanta la cabeza para vigilar de a ratos
        s.vig = !s.vig;
        s.vigAt = t + (s.vig ? rnd(0.7, 2.2) : rnd(2.5, 7.5) * (1.35 - nerv));
        if (s.vig) s.lookAt = t;
      }
      if (s.vig && act !== 'drink') { lookAround(2, true); break; }
      [tx, ty, ts] = down;
      if (act === 'root') ty += Math.sin(t * 7) > 0.2 ? -2 : 0;           // hoza: la jeta sube y baja
      else if (act === 'drink') ty += Math.sin(t * 9) > 0.6 ? -1 : 0;     // toma a lengüetazos
      else ty += Math.sin(t * 8 + s.bph) > 0.55 ? -1 : 0;                 // mastica
      break;
    }
    case 'eat': tx = 1; ty = -1 + (Math.sin(t * 7) > 0.4 ? 1 : 0); break;  // come de la mata, masticando
    case 'tear': {                                                         // desgarra: tira de la presa para atrás
      [tx, ty, ts] = down;
      if (frac(t * 1.2 + s.bph) < 0.2) { tx -= 1; ty -= 3; }
      rate = 40;
      break;
    }
    case 'bite': case 'butt': {                                            // se lanza adelante, muerde o embiste
      if (t >= s.lungeAt) { s.lungeUntil = t + 0.16; s.lungeAt = t + rnd(0.35, 0.9); }
      const lunge = t < s.lungeUntil;
      tx = lunge ? 3 : 0; ty = act === 'butt' ? Math.round(down[1] * 0.4) : lunge ? 1 : 0; ts = act === 'butt' ? down[2] * 0.5 : 0;
      K.mouth = act === 'bite' && lunge; rate = 60;
      break;
    }
    case 'peck': break;
  }
  if (sp === 'chicken' && !asleep) {                                      // gallina: picotea seguido (más si está comiendo) y cabecea al caminar
    if (t >= s.peckAt && act !== 'stare' && act !== 'alert' && act !== 'flat') { s.peckUntil = t + 0.16; s.peckAt = t + (act === 'peck' ? rnd(0.3, 1.1) : rnd(2, 7)); }
    if (t < s.peckUntil && !moving) { [tx, ty, ts] = down; rate = 120; }
    if (s.amp > 0.3) tx += Math.round((1 - 2 * frac(2 * s.ph)) * s.amp);
  }
  if (isSnake(sp)) {                                                   // serpiente: saca la lengua, más cuando acecha
    if (t >= s.tongueAt) { s.tongueUntil = t + rnd(0.3, 0.6); s.tongueAt = t + rnd(1, 4) / (act === 'stalk' || act === 'chase' || act === 'bite' ? 3 : 1); }
    K.tongue = !asleep && t < s.tongueUntil && Math.sin(t * 45) > -0.3;
    if (act === 'idle' || act === 'alert' || act === 'stare' || act === 'lie') { tx = 0; ty = Math.min(0, ty); }
  }
  const st = rate * dt;
  s.hx += clamp(tx - s.hx, -st, st); s.hy += clamp(ty - s.hy, -st, st); s.hs += clamp(ts - s.hs, -st * 0.06, st * 0.06);
  K.hx = Math.round(s.hx); K.hy = Math.round(s.hy); K.hs = Math.round(s.hs * 20) / 20;

  // ---- orejas, ojos, nariz, bigotes ----
  if (t >= s.earAt) {
    s.earUntil = t + rnd(0.1, 0.22); s.earAt = t + rnd(1.5, 7) / (0.35 + nerv) * (asleep ? 3 : 1);
    s.earDir = Math.random() < 0.6 ? [0, -1] : [1, 0];
  }
  if (t < s.earUntil && act !== 'stare') [K.ex, K.ey] = s.earDir;
  if (P.ears && (act === 'run' || act === 'flee' || act === 'chase')) { K.ex = -1; K.ey = 1; }   // al correr, orejas atrás
  if (asleep) K.closed = true;
  else {
    if (t >= s.blinkAt) { s.blinkUntil = t + 0.13; s.blinkAt = t + (Math.random() < 0.2 ? 0.3 : rnd(2, 6.5)); }   // a veces parpadea dos veces
    K.closed = t < s.blinkUntil;
  }
  if (sp === 'rabbit' && !asleep && !moving) K.nose = Math.sin(t * 38) > 0.3 ? -1 : 0;   // el conejo mueve la nariz
  if (sp === 'mouse' && !asleep) {                                         // el ratón olfatea a ráfagas (le tiemblan los bigotes)
    if (t >= s.sniffAt) { s.sniffUntil = t + rnd(0.4, 1); s.sniffAt = t + rnd(1, 4); }
    K.wh = t < s.sniffUntil && Math.sin(t * 50) > 0 ? 1 : 0;
  }

  // ---- cola ----
  if (P.tail === 'chain') {
    let target = s.amp * Math.sin(TAU * s.ph) * 0.14;                     // se balancea con el paso
    if (sp === 'wolf' || sp === 'fox') target += act === 'flee' ? -1.5 : act === 'stalk' || act === 'chase' ? -0.7 : act === 'bite' || act === 'tear' ? -0.4 : s.amp * -0.45;
    if (sp === 'cow') target += s.run * 0.5;
    if (P.wiggle && !asleep) target += Math.sin(t * 13 + s.bph) * 0.5;    // el jabalí no para de mover la colita
    const acc = dt > 0 ? clamp((s.v - s.pv) / dt, -400, 400) : 0;
    s.pv = s.v;
    s.tw += (-(s.tt - target) * 60 - s.tw * 6 + acc * 0.15 * Math.sin(P.a0)) * dt;   // resorte: al arrancar queda atrás
    if (P.swish && !asleep && t >= s.swishAt) { s.tw += (Math.random() < 0.5 ? -1 : 1) * rnd(5, 10); s.swishAt = t + rnd(1.5, 6); }   // espanta moscas
    s.tt = clamp(s.tt + s.tw * dt, -2.2, 2.2);
    s.tl[0] = s.tt;
    for (let i = 1; i < 4; i++) s.tl[i] += (s.tl[i - 1] - s.tl[i]) * Math.min(1, dt * 12);   // la punta sigue a la base con retraso
    K.tail = s.tl.map(a => Math.round(a * 10) / 10);
  } else if (P.tail === 'flag') {                                         // ciervo: levanta la cola blanca al huir; si no, la sacude
    if (act === 'flee' || act === 'alert') K.tdy = -2;
    else {
      if (t >= s.flickAt) { s.flickUntil = t + 0.25; s.flickAt = t + rnd(2, 8); }
      if (t < s.flickUntil && !asleep) K.tdy = -1;
    }
  } else if (P.tail === 'wag') {                                          // cabra: la menea a ratos
    if (t >= s.flickAt) { s.flickUntil = t + rnd(0.4, 0.8); s.flickAt = t + rnd(2, 7); }
    if (t < s.flickUntil && !asleep) K.tdx = Math.sin(t * 40) > 0 ? 1 : 0;
  }
  if (sp === 'chicken' && s.amp > 0.3 && frac(2 * s.ph) < 0.5) K.tdy = -1;   // la cola sube y baja al caminar
  // Poses de los que se dibujan a su tamaño (small-animals.js): la gallina aletea al huir; el ratón corre estirándose y
  // encogiéndose, se para en dos patas para vigilar, come sentado y duerme hecho un bollo.
  K.fast = fast;
  if (sp === 'chicken' && act === 'flee' && moving) K.var = Math.sin(t * 50 + s.bph * 9) > 0 ? 'f1' : 'f0';
  else if (sp === 'mouse') {
    const feeding = act === 'graze' || act === 'eat';
    if (K.low) K.var = 'ball';
    else if (moving && fast) K.var = frac(s.ph) < 0.5 ? 'b0' : 'b1';
    else if (!moving && (act === 'stare' || act === 'alert' || (feeding && s.vig))) K.var = 'up';
    else if (!moving && feeding) K.var = 'sit';
  }

  // ---- dibujo (solo si cambió algo) ----
  const key = `${K.closed ? 1 : 0}${K.low ? 1 : 0}${K.by}|${K.legs.join(';')}|${K.hx},${K.hy},${K.hs}|${K.ex},${K.ey}|${K.tail ?? ''}|${K.tdx},${K.tdy}|${K.wave}|${K.tongue ? 1 : 0}${K.mouth ? 1 : 0}|${K.reach},${K.nose},${K.wh}|${K.var ?? ''}${fast ? 1 : 0}|${o.ink}|${o.shrink}|${o.look.color}`;
  if (s.key !== key) { s.key = key; render(s, o, K); }
  return s.out;
}

// Los que ya no se ven se olvidan (cada tanto).
export function rigSweep(tMs) {
  const t = tMs / 1000;
  if (t < sweepAt) return;
  sweepAt = t + 2;
  for (const [e, s] of ST) if (t - s.seen > 4) ST.delete(e);
}

// ---- dibujo en memoria ----
// Cada cuadro se pinta píxel a píxel en un arreglo (mucho más rápido que cientos de rectángulos en un lienzo), se achica si es
// una cría o una especie chica (mismo tamaño de píxel, menos píxeles), se le pone el borde de un píxel y se copia de una vez.
const W = RIG_W, H = RIG_H, base = new Uint32Array(W * H);
const COL = new Map();
export function rgba(c) {                                                  // color de CSS → píxel (rojo en el byte bajo)
  let v = COL.get(c);
  if (v !== undefined) return v;
  let r = 0, g = 0, b = 0, a = 255;
  if (c[0] === '#') { const h = c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7), n = parseInt(h, 16); r = n >> 16 & 255; g = n >> 8 & 255; b = n & 255; }
  else { const m = c.match(/[\d.]+/g).map(Number); [r, g, b] = m; a = Math.round((m[3] ?? 1) * 255); }
  v = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  COL.set(c, v);
  return v;
}
// Achicado, el ojo no se pinta con el resto: se anota (centro, color, área) y después se pone un solo píxel oscuro donde cae
// su centro, así no se pierde ni toma el brillo blanco al achicar.
let small = false;
const eyes = [];
const fillBase = (x, y, w, h, c, k) => {
  x = (x | 0) + RIG_OX; y = (y | 0) + RIG_OY;
  if (k && small) {
    if (k !== GLINT) eyes.push(x + w / 2, k === SHUT ? y : y + h / 2, rgba(c), w * h);   // cerrado: la línea va en la mitad del ojo abierto
    return;
  }
  const x0 = x < 0 ? 0 : x, x1 = x + w > W ? W : x + w, y0 = y < 0 ? 0 : y, y1 = y + h > H ? H : y + h;
  if (x0 >= x1 || y0 >= y1) return;
  const v = rgba(c);
  for (let r = y0; r < y1; r++) base.fill(v, r * W + x0, r * W + x1);
};
// Los que se dibujan a su tamaño pintan directo en el lienzo chico (CW x CH, en la esquina de base).
let CW = W, CH = H;
const fillSmall = (x, y, w, h, c) => {
  x |= 0; y |= 0;
  const x0 = x < 0 ? 0 : x, x1 = x + w > CW ? CW : x + w, y0 = y < 0 ? 0 : y, y1 = y + h > CH ? CH : y + h;
  if (x0 >= x1 || y0 >= y1) return;
  const v = rgba(c);
  for (let r = y0; r < y1; r++) base.fill(v, r * W + x0, r * W + x1);
};
// El borde: el color de tinta con la transparencia que tendría pintado una vez por cada vecino (como outlined() de sprites.js).
const INKS = new Map();
function inks(c) {
  let k = INKS.get(c);
  if (k) return k;
  const v = rgba(c), a = (v >>> 24) / 255, rgb = v & 0xffffff;
  k = [0, 1, 2, 3, 4].map(n => ((Math.round((1 - Math.pow(1 - a, n)) * 255) << 24) | rgb) >>> 0);
  INKS.set(c, k);
  return k;
}
// El píxel achicado (de n) cuya muestra del dibujo grande (de N) cae más cerca de c: ahí se ve lo que está en c.
function near(c, n, N) {
  let best = 0, bd = Infinity;
  for (let i = Math.max(0, Math.floor(c * n / N) - 1), e = Math.min(n - 1, i + 2); i <= e; i++) {
    const d = Math.abs(Math.min(N - 1, Math.floor((i + 0.5) * N / n)) + 0.5 - c);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
function render(s, o, K) {
  base.fill(0);
  const sh = o.shrink, ws = sh === 1 ? W : Math.max(1, Math.round(W * sh)), hs = sh === 1 ? H : Math.max(1, Math.round(H * sh));
  const own = sh < 1 && hasSmall(o.species);                               // gallina y ratón: dibujo propio a su medida
  eyes.length = 0;
  if (own) { CW = ws; CH = hs; paintSmall(fillSmall, o.species, o.sex, o.look, K, ws, hs); }
  else { small = sh < 1; paintRig(fillBase, o.species, o.sex, o.look, K); small = false; }
  const ow = ws + 2, oh = hs + 2;
  if (s.out?.width !== ow || s.out?.height !== oh) {
    s.out = document.createElement('canvas'); s.out.width = ow; s.out.height = oh;
    s.img = new ImageData(ow, oh); s.px = new Uint32Array(s.img.data.buffer); s.mask = new Uint8Array(ow * oh);
  }
  const px = s.px, mask = s.mask, ink = inks(o.ink);
  px.fill(0); mask.fill(0);
  const same = sh === 1 || own;
  for (let j = 0; j < hs; j++) {                                           // la figura (achicada al vecino más cercano), corrida 1 px
    const sy = same ? j : Math.min(H - 1, Math.floor((j + 0.5) * H / hs)), row = (j + 1) * ow + 1;
    for (let i = 0; i < ws; i++) {
      const v = base[sy * W + (same ? i : Math.min(W - 1, Math.floor((i + 0.5) * W / ws)))];
      if (v) { px[row + i] = v; mask[row + i] = 1; }
    }
  }
  if (eyes.length) {                                                       // el ojo: un píxel, el que tomaría el centro del ojo al achicar
    let cx = 0, cy = 0, a = 0, col = 0;
    for (let k = 0; k < eyes.length; k += 4) { cx += eyes[k] * eyes[k + 3]; cy += eyes[k + 1] * eyes[k + 3]; a += eyes[k + 3]; col = eyes[k + 2]; }
    const k = (near(cy / a, hs, H) + 1) * ow + near(cx / a, ws, W) + 1;
    px[k] = col; mask[k] = 1;
  }
  for (let j = 0; j < oh; j++) for (let i = 0; i < ow; i++) {               // el borde alrededor
    const k = j * ow + i;
    if (mask[k]) continue;
    const n = (i > 0 && mask[k - 1]) + (i < ow - 1 && mask[k + 1]) + (j > 0 && mask[k - ow]) + (j < oh - 1 && mask[k + ow]);
    if (n) px[k] = ink[n];
  }
  s.out.getContext('2d').putImageData(s.img, 0, 0);
}

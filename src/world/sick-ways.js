// Cómo pasa la peste cada animal (v563): qué deja de hacer, dónde se echa y qué dice su ficha. El contagio y el curso están en plague.js.
// Copiado de los de verdad: el enfermo come menos, se mueve poco, no juega ni se acicala y tiembla de fiebre (es una defensa, no solo debilidad).
// La gallina se queda encogida, con las plumas infladas, la cabeza metida en el pecho y los ojos cerrados, y no se baña en tierra
// (Universidad de Maryland). El de manada queda rezagado; el roedor y el zorro se hacen una bola (PMC8292637). El elefante sigue con su
// familia. El reptil no puede levantar fiebre solo: se va al sol a buscarla, y si no lo dejan se muere (PMC5886345).
// Los nombres de las tareas son los de ai/utility.js (los grandes) y ai/critter-brain.js (los chicos).
import { burrowOf } from './warren.js';
import { senescence } from '../ai/vitality.js';
import { mindOf } from '../ai/mind.js';
import { mindOfC } from './critter-mind.js';
import { isSnake } from '../data/snake-kinds.js?v=942';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

// aparte: se aleja de los suyos · mata: se esconde entre las matas · cueva: no se despega de su madriguera · junto: se queda con los suyos ·
// sol: busca calor · agua: flota casi quieto · rama: no baja de su percha.
const WAY = {};
const put = (way, ids) => { for (const id of ids.split(' ')) WAY[id] = way; };
put('mata', 'chicken cat jaguar bear polar duck tortoise frog');
put('rama', 'squirrel'); put('cueva', 'rabbit mouse meerkat fox ratel aardvark hedgehog mole crab octopus scorpion');
put('rama', 'fairy');
put('junto', 'elephant gorilla dog wolf lion pig cerdoli monkey penguin seal seaotter otter');
put('agua', 'axolotl');
put('sol', 'caiman turtle chameleon lizard');
put('agua', 'pfish tadpole shark orca whale urchin clam');
put('rama', 'owl eagle vulture swallow bat parrot toucan heron sloth');
export const wayOf = id => WAY[id] ?? (isSnake(id) ? 'sol' : 'aparte');
// Al elegir dónde echarse (ai/jobs/vital-jobs.js): cuánto pesan el reparo y tener cerca a los suyos (negativo: los busca).
const PLACE = { aparte: [1, 0.6], mata: [2.4, 0.5], cueva: [1.6, 0.3], junto: [0.6, -0.5], sol: [-1, 0.3], agua: [1, 0], rama: [1.6, 0.3] };
export function restPlace(w, e, id) {
  const way = wayOf(id), [shade, near] = PLACE[way], own = way === 'cueva' ? burrowOf(w.get(e, 'Brain')?.warren) : null;
  return { way, shade, near: near * (1.4 - (mindOf(w, e)?.social ?? 0.5) * 0.8), home: own ? [own.x, own.y] : null };   // al sociable le cuesta más apartarse
}

// Enfermo se cura más despacio; con la peste no se cura nada hasta que el cuerpo le gana (systems/needs.js y world/vitals.js).
export const illHeal = v => !v?.ill ? 1 : v.ill.k === 'mutageno' ? (v.ill.won === 1 ? 1 : 0) : v.ill.k === 'peste' && v.ill.won !== 1 ? 0 : 0.3;
const pest = v => v?.ill?.k === 'peste' ? v.ill : null, bad = v => v?.ill?.k === 'mutageno' ? v.ill : pest(v);   // bad: también el Mutágeno, que lo deja igual de tirado (mutagen-sick.js)
// Las ganas que se apagan. El valiente disimula más tiempo; el que se está curando las recupera de a poco.
const LIVELY = ['Play', 'Crow', 'DustBath', 'Tidbit', 'Hoard', 'Lick', 'Loaf', 'Binky', 'Groom', 'ApeGroom', 'HeadRub', 'Rub', 'TailPlay', 'WaterPlay', 'Roar', 'Patrol', 'ChestBeat', 'Contest', 'Rut', 'RutPit', 'Spraint',
  'Court', 'Greet', 'SwimLesson', 'PetGreet', 'PetBark', 'TrunkBath', 'Wallow', 'Mob', 'Sentinel', 'Hold', 'ApeRoam', 'LionRoam', 'DenRoam', 'BearDig', 'DigNest', 'Investigate', 'Mate', 'FollowLuck'];
const FEED = ['Browse', 'Stems', 'Twigs', 'EatBranch', 'Grub', 'Fish', 'FrogHunt', 'OpenMound', 'ApeAnts', 'RaidBurrow'];
export function sickScores(ctx, e, o) {
  const s = bad(ctx.w.get(e, 'Vital')); if (!s) return;
  const m = mindOf(ctx.w, e), k = Math.max(0, Math.min(1, (s.sev - 0.12 - (m?.bold ?? 0.5) * 0.15) / 0.2));
  for (const j of LIVELY) if (o[j] > 0) o[j] *= 1 - k;
  for (const j of FEED) if (o[j] > 0) o[j] *= 1 - 0.55 * s.sev;
  if (o.Wander > 0) o.Wander *= 1 - 0.7 * k;
  const way = wayOf(ctx.w.get(e, 'Species').id);
  if (way === 'sol') for (const j of ['Bask', 'SunBath']) if (o[j] > 0) o[j] += 0.3 * k;
  if (o.Convalesce > 0) o.Convalesce = Math.max(o.Convalesce, 0.45 + 0.35 * s.sev);
}
// Lo mismo para las criaturas chicas (ai/vitality.js vitalScoresC): S, sus ganas.
export function sickScoresC(c, S) {
  const s = bad(c.vt); if (!s || s.sev <= 0.12 + mindOfC(c).bold * 0.15) return;   // el valiente disimula más tiempo
  const way = wayOf(c.k), ill = Math.min(1, s.sev);
  for (const j of ['Groom', 'Steal', 'Spar', 'Weave', 'Den', 'Clean', 'Guard']) if (S[j]) S[j] *= 1 - ill;
  if (S.Rest != null) S.Rest += 0.45 * ill;
  if (way === 'junto' && S.Social) S.Social *= 1.6 / (1 - Math.min(0.8, ill));   // éste no se aparta: busca a los suyos
  if (way === 'cueva' && S.Hide > 0) S.Hide += 0.3 * ill;
  if (way === 'sol' && S.Bask) S.Bask += 0.4 * ill;
}

// ---- la ficha ----
const DOES = {
  aparte: 'se queda atrás y se echa lejos de los suyos, con la cabeza baja', mata: 'se esconde entre las matas, sin moverse y con los ojos cerrados',
  cueva: 'no se despega de su refugio y se hace una bola para no perder calor', junto: 'no se aparta: se echa al lado de los suyos',
  sol: 'busca el sol: su cuerpo no hace fiebre solo y el calor le ayuda a pelearla', agua: 'nada apenas, sin seguir a los demás', rama: 'se queda en su lugar con el cuerpo encogido, casi sin salir a comer',
};
const HEN = 'se queda encogida, con las plumas infladas y los ojos cerrados: ni canta ni se baña en tierra', COCK = 'se queda encogido, con las plumas infladas y los ojos cerrados: ni canta ni se baña en tierra';
export const stageOf = s => s.won === 1 ? 'mejora' : s.won === 0 ? 'pierde' : s.sev < 0.2 ? 'empieza' : s.sev < 0.6 ? 'fiebre' : 'grave';
const STAGE = {
  empieza: ['Recién empieza', 'se acaba de contagiar: todavía casi no se le nota', 'come un poco menos'],
  fiebre: ['Con fiebre', 'le subió la fiebre: tiembla y le salen manchas moradas', 'pierde salud de a poco, come menos y se mueve más lento'],
  grave: ['Grave', 'está grave: falta poco para saber si se salva', 'pierde salud, casi no come y apenas camina'],
  mejora: ['Se está curando', 'pasó lo peor: la fiebre le está bajando', 'recupera la salud si come y toma agua'],
  pierde: ['Se está muriendo', 'su cuerpo no pudo: cada hora está peor', 'pierde salud muy rápido'],
};
// Los renglones de «Su enfermedad»: { sum, rows: [[dibujo, texto, título]] }, o null si no tiene la peste.
export function plagueRows(w, e, tick, fem) {
  const v = w.get(e, 'Vital'), s = pest(v); if (!s) return null;
  const c = w.get(e, 'Critter'), id = c?.k ?? w.get(e, 'Species')?.id, [sum, now, does] = STAGE[stageOf(s)], d = Math.floor((tick - s.at) / TPD), fed = c?.vf ?? w.get(e, 'Needs')?.hunger ?? 1;
  const rows = [['tense', now, 'Cómo va:'], ['info', d < 1 ? 'desde hoy' : d === 1 ? 'desde hace 1 día' : `desde hace ${d} días`, 'La tiene:'], ['heart', does, 'Qué le hace:']];
  if (s.sev >= 0.2) rows.push(['calm', id === 'chicken' ? (fem ? HEN : COCK) : DOES[wayOf(id)], 'Cómo la pasa:']);
  if (s.won == null) {
    rows.push(fed > 0.6 ? ['up', 'viene comiendo bien', 'Le juega a favor:'] : ['down', 'tiene hambre', 'Le juega en contra:']);
    if (senescence(w, e) > 0.3) rows.push(['down', 'los años', 'Le juega en contra:']); else if ((v.chronic ?? 0) > 0.4) rows.push(['down', 'los nervios de estos días', 'Le juega en contra:']);
  }
  return { sum, rows };
}
// Lo que piensa mientras está echado (ai/vitality.js vitalThought).
export function restThought(w, e) {
  const id = w.get(e, 'Species')?.id ?? w.get(e, 'Critter')?.k;
  return { junto: 'Ardo de fiebre. Me quedo cerca de los míos, que me cuidan.', cueva: 'Ardo de fiebre. De mi cueva no me muevo.', sol: 'Tengo frío por dentro. Necesito sol.', mata: 'Ardo de fiebre. Que nadie me vea acá.' }[wayOf(id)] ?? 'Ardo de fiebre y no quiero que nadie se me acerque. Me echo aparte.';
}

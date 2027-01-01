// Etapa 3: un solo cerebro. Cada criatura chica decide qué hacer con la misma forma de pensar que los animales grandes
// (ai/utility.js): puntúa sus ganas según su cuerpo (hambre, sed, cansancio), su carácter (valiente, curioso, nervioso,
// sociable, inquieto), lo que recuerda (dónde la asustaron, dónde comió) y la hora; le suma sus caprichos del momento
// (las ganas que cambian solas, distintas en cada individuo), no larga a la mitad lo que está haciendo (inercia) y elige
// la mayor. Cada especie dice qué puede hacer y cómo lo hace con su cuerpo (nadar, picotear, volar); la decisión es una sola.
// Así dos patos con la misma hambre no hacen lo mismo: el curioso sale a explorar, el sociable se queda con los demás,
// el nervioso se esconde donde una vez lo asustaron.
import { bedC } from './sleep.js';
import { applyWhims, dangerAt, bestMemory } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';
import { hesitate, sniff } from './body.js';
import { smellFear } from './smell.js';
import { dareOfC } from './dare.js';
import { critterPlan, critterPlanChose } from './inner.js';
import { vitalScoresC } from './vitality.js';
import { calmOf, FED } from '../world/mad.js';

const need = v => (1 - v) ** 2;                                          // 0 si está lleno, 1 si está vacío
// Lo que puede querer una criatura, con su nombre para la ficha.
export const WANTS = {
  Eat: 'comer', Drink: 'tomar agua', Rest: 'descansar', Sleep: 'dormir', Hide: 'esconderse', Explore: 'explorar',
  Social: 'estar con los suyos', Hunt: 'cazar', Avenge: 'vengarse', Graze: 'comer del fondo', Forage: 'buscar comida en la orilla',
  Lay: 'poner huevos', Brood: 'empollar', Play: 'juguetear', Groom: 'acicalarse', Call: 'cantar para las hembras',
  Weave: 'tejer su tela', Steal: 'quedarse con la tela de otra', Move: 'buscar otro lugar', Lay: 'poner sus huevos', Guard: 'cuidar sus huevos',
  Den: 'arreglar su cueva', Beg: 'pedirles comida a sus padres', Bask: 'tomar sol', Clean: 'sacarse las algas de encima', Spar: 'pelear por su lugar', Spawn: 'largar sus huevos',
  Swim: 'nadar por larvas', Breathe: 'subir a respirar', Court: 'cortejar', Store: 'guardar comida', Nurse: 'darle de mamar a su cría', Ring: 'bailar en ronda', Mend: 'ayudar a un herido', Prank: 'hacer una travesura', Migrate: 'irse lejos', Calve: 'ir a la costa a tener su cría',
};
const INERTIA = { Hunt: 0.35, Hide: 0.4, Brood: 0.6, Sleep: 0.4, Rest: 0.2, Eat: 0.25, Graze: 0.25, Forage: 0.25 };

// c: la criatura. tick, rng: los del mundo. o: lo que su especie le ofrece y le permite.
//   o.can: lista de lo que puede hacer (lo demás no se puntúa).
//   o.food: hay comida a mano (0..1). o.prey: hay presa a la vista (0..1). o.fear: algo que da miedo a la vista (0..1).
//   o.night: es su hora de dormir. o.alone: cuán lejos está de los suyos (0..1, sin dato si los perdió de vista). o.extra: puntajes propios de la especie.
export function decide(c, tick, rng, o) {
  const m = mindOfC(c), hunger = c.vf ?? 1, energy = c.ve ?? 1, thirst = c.vw ?? 1, drowsy = bedC(c, !!o.night);
  const fearHere = c.mem ? Math.min(1.5, dangerAt(c, c.x, c.y, tick)) : 0;   // acá la asustaron: se siente inseguro
  const fear = Math.max(o.fear ?? 0, fearHere * 0.4, smellFear(c, tick) * 0.8) * (1 - 0.8 * dareOfC(c));   // muerta de hambre o de sed se arriesga (ai/dare.js)   // (o huele a su cazador: ai/smell.js)
  const S = {
    Eat: hunger < 0.97 ? need(hunger) * 1.6 + 0.1 + (o.food ?? 0) * 0.25 : 0,
    Drink: thirst < 0.6 ? need(thirst) * 1.8 + 0.2 : 0,
    Rest: energy < 0.08 ? 2 : need(energy) * 0.9 + (o.night && drowsy ? 0.3 : 0) + (1 - m.active) * 0.08,
    Sleep: drowsy ? 0.55 + need(c.vs ?? 1) * 0.8 - m.nervous * 0.12 + ((c.vs ?? 1) < 0.08 ? 1 : 0) : 0,   // con sueño y a su hora; a deshora, si no aguanta más (ai/sleep.js)
    Hide: fear > 0 ? fear * (0.5 + m.nervous * 0.9 - m.bold * 0.4) : 0,
    Explore: 0.1 + m.curious * 0.22 + m.active * 0.12 - fearHere * 0.1,
    Social: (o.alone ?? 0) * (0.15 + m.social * 0.5),
    Hunt: (o.prey ?? 0) > 0 && hunger < (o.huntBelow ?? 0.75) ? need(hunger) * 1.6 + (o.prey ?? 0) * 0.2 + m.bold * 0.1 : 0,   // lleno no caza
    Play: c.young ? 0.12 + m.active * 0.25 + m.curious * 0.1 : 0,
    Groom: 0.06 + (1 - m.active) * 0.08,
  };
  // Lo mismo bajo otro nombre según la especie: pastar del fondo o buscar en la orilla también es comer.
  for (const k of ['Graze', 'Forage']) if (o.can.includes(k)) S[k] = S.Eat * (o.share?.[k] ?? 1);
  for (const [k, f] of Object.entries(o.scale ?? {})) if (S[k] != null) S[k] *= f;   // lo que hay para eso acá (fruta en el árbol...)
  Object.assign(S, o.extra ?? {});
  for (const [k, v] of Object.entries(o.add ?? {})) S[k] = (S[k] ?? 0) + v;   // ganas que se suman a las suyas (la pata que oye piar de hambre a sus patitos)
  if (c.whisp?.k === 'rest' && c.whisp.yes && !c.whisp.done) { const k = o.can.includes('Rest') ? 'Rest' : 'Sleep'; S[k] = (S[k] ?? 0) + 4; }   // se lo susurraron y le hizo caso (world/whisper.js)
  if (calmOf(c, tick)) { S.Spar = S.Steal = 0; if (hunger >= FED) S.Hunt = 0; else if (S.Hunt) S.Hunt *= 0.7; S.Social *= 1.6; }   // en paz: solo caza por hambre
  vitalScoresC(c, S);                                                      // enfermo, rengo, estresado o viejo: lo que le pide el cuerpo
  for (const k of Object.keys(S)) if (!o.can.includes(k) || !(S[k] > 0)) delete S[k];
  if (c.cd) for (const [k, until] of Object.entries(c.cd)) if (tick < until) delete S[k];
  critterPlan(c, tick, S, o, m, fear);                                     // su plan de varios pasos (ai/inner.js)
  applyWhims(S, c.e ?? 0, tick, rng);                                      // sus ganas del momento (cada uno las suyas)
  if (c.want && S[c.want] > 0) S[c.want] += INERTIA[c.want] ?? 0.1;        // no larga a la mitad lo que estaba haciendo
  let best = o.can[0], top = -1;
  for (const [k, s] of Object.entries(S)) if (s > top) { top = s; best = k; }
  const prev = c.want, order = Object.entries(S).sort((a, b) => b[1] - a[1]);
  c.want = best;
  critterPlanChose(c, best);
  c.why = order.slice(0, 3).map(([k, s]) => [k, Math.round(s * 100) / 100]);   // para la ficha
  if (prev && prev !== best && order[1]) hesitate(c, tick, best, order[1][0], order[0][1] - order[1][1], rng);   // casi lo mismo: duda (se ve)
  if ((best === 'Eat' || best === 'Forage' || best === 'Explore' || best === 'Hunt') && !(o.food > 0) && !(o.prey > 0) && rng() < 0.3) sniff(c, tick, rng);   // nada a la vista: busca el rastro
  return best;
}
// Dónde recuerda que comió (para volver), o null.
export const foodMemory = (c, tick, maxD = 12) => c.mem ? bestMemory(c, 'food', c.x, c.y, maxD, tick) : null;
// Lo que quiere ahora, en palabras (la ficha).
export function wantsText(c) {
  if (!c.why?.length) return '';
  const tot = c.why.reduce((t, [, s]) => t + Math.max(0, s), 0) || 1;
  return c.why.map(([k, s]) => `${WANTS[k] ?? k} ${Math.round(Math.max(0, s) / tot * 100)}%`).join(' · ');
}

// Tres cuentas aparte, que antes eran una sola (v754):
// · la energía (Needs.energy; ve en los chicos): lo cansado que tiene el cuerpo. La gasta caminar, trabajar y correr; vuelve echándose un rato, sin dormir.
// · el sueño (Needs.sleep; vs en los chicos): 1 es despejado, 0 muerto de sueño. Lo gasta estar despierto y solo vuelve durmiendo.
// · el aliento (Needs.wind): lo que puede correr de un tirón. Se va en segundos y vuelve en un rato. Sin aliento (Needs.puff) trota.
// Dormirse sale de dos cosas, como en los de verdad (modelo de dos procesos: pmc.ncbi.nlm.nih.gov/articles/PMC9540767): el sueño que juntó y la hora. De noche (o de día,
// el nocturno) le alcanza con algo de sueño; a deshora, solo si no da más. El que está despejado no se duerme aunque sea su hora.
import { TICKS_PER_DAY } from '../core/time.js';

// Horas que duerme por día. Las de verdad: faculty.washington.edu/chudler/chasleep.html; el que no está ahí, como su pariente más parecido.
const HOURS = {
  human: 8, cow: 3.9, sheep: 5.9, goat: 5.3, deer: 4.5, moose: 4.5, unicorn: 3.5, elephant: 3.5, pig: 7.8, boar: 8, cerdoli: 8, rabbit: 8.4, mouse: 12.1, chicken: 11, fox: 9.8, wolf: 10.5, dog: 10.6,
  cat: 12.1, lion: 13, bear: 9, gorilla: 11, meerkat: 10, ratel: 11, aardvark: 12, otter: 11, snake: 12, viper: 11, cobra: 11, boa: 11, bigfoot: 10,
  duck: 10.8, owl: 12, bat: 13, monkey: 9.9, jaguar: 10.8, fairy: 9, squirrel: 13, hedgehog: 10.1, mole: 10.3, sloth: 14, penguin: 10, seal: 6.2, leopard: 7, polar: 8, eagle: 10, vulture: 11, caiman: 11, seaotter: 10, dragon: 12, frog: 12, anteater: 13, whale: 3, orca: 5, shark: 6, pfish: 7,
};
// Cuántos pasos corre a fondo antes de quedarse sin aliento: el león y el gato, un pique; el lobo, el perro y la persona aguantan mucho más.
const WIND = {
  lion: 170, cat: 160, bear: 260, fox: 330, wolf: 800, dog: 700, human: 1600, cow: 300, sheep: 280, goat: 340, pig: 220, boar: 300, cerdoli: 260, deer: 520, moose: 560, unicorn: 420, elephant: 320, rabbit: 260, mouse: 200, chicken: 160,
  gorilla: 220, meerkat: 220, ratel: 360, aardvark: 220, otter: 220, snake: 90, viper: 60, cobra: 110, boa: 50, bigfoot: 520,
};
const BACK = 2.5;                                                        // recuperar todo el aliento lleva esto por lo que duró
const SWING = 0.7;                                                       // lo que baja y sube el sueño en un día normal
export const BED = 0.7, NAP = 0.2, RESTED = 0.98, UP = 0.85;             // a su hora se duerme desde BED; a deshora, desde NAP. Se levanta en RESTED, o en UP si ya no es su hora
export const SPENT = 0.22, FRESH = 0.85;                                 // el cansado se echa desde SPENT y se levanta en FRESH

export const hoursOf = (id, young = false) => Math.min(17, (HOURS[id] ?? 9) * (young ? 1.35 : 1));   // las crías duermen más
export function sleepStep(v, id, asleep, young, ticks = 1) {
  const h = hoursOf(id, young), k = SWING * 24 / TICKS_PER_DAY * ticks;
  return Math.max(0, Math.min(1, v + (asleep ? k / h : -k / (24 - h))));
}
// Cuántas horas le faltan dormir para quedar repuesto.
export const oweHours = (v, id, young = false) => Math.max(0, RESTED - v) / SWING * hoursOf(id, young);
// ¿Tiene que dormir ahora? asleep: ya está durmiendo. v: su sueño. own: es su hora.
export const sleeps = (asleep, v, own, nap = NAP) => v < (asleep ? own ? RESTED : UP : own ? BED : nap);
// Lo mismo, para una tarea que lo tiene quieto en su lugar (el nido, la madriguera): duerme si tiene sueño y si no, espera despierto.
export const dozes = (b, n, low = BED) => (n.sleep ?? 1) < (b.asleep ? RESTED : low);
// La partida guardada antes de la v754 no traía el sueño: el que le tocaría a esta hora.
export const dueSleep = (h, own) => { const since = own ? h < 12 ? h + 4 : h - 20 : h - 6; return own ? Math.min(1, 0.35 + 0.08 * Math.max(0, since)) : 1 - 0.045 * Math.max(0, Math.min(14, since)); };

// El aliento, un paso. Los mutantes y gigantes aguantan mucho.
// Con calor corriendo se recalienta y se le va antes; la persona suda y no: por eso puede cazar a pie al que corre más que ella, como los san.
export function windStep(n, id, running, easy, stamina = 1, hot = false) {
  const T = (WIND[id] ?? 900) * stamina, was = n.wind ?? 1;
  if (!running && was >= 1) return;
  n.wind = Math.max(0, Math.min(1, was + (running ? hot && id !== 'human' ? -1.5 : -1 : easy ? 1.6 / BACK : 1 / BACK) / T));
  if (n.wind <= 0) n.puff = true; else if (n.puff && n.wind > 0.35) n.puff = false;
}
// A cuánto corre: sin aliento, al trote.
export const pace = (n, sp) => (n?.puff ? sp.walk + (sp.run - sp.walk) * 0.2 : sp.run);

// ---- las criaturas chicas ----
export const bedC = (c, own) => sleeps(c.s === 'sleep' || c.want === 'Sleep' || c.want === 'Rest' && c.s === 'rest', c.vs ?? 1, own);

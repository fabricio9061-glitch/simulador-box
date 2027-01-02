// El cuerpo por dentro: estrés, heridas, enfermedades y vejez de los animales grandes (los aldeanos tienen lo suyo en
// world/stress.js y world/disease.js). Todo sale de lo que le pasa a cada uno, como en los animales de verdad:
// · Estrés: sube cuando lo persiguen, cuando ve u oye a un cazador, cuando lo lastiman, con hambre o sed, o solo, lejos de
//   los suyos (el nervioso, más). Baja tranquilo, descansando y con su manada al lado. Si dura días (estrés crónico), deja
//   de entrar en celo, vigila más y come menos, se enferma más fácil, y la madre estresada tiene crías más nerviosas. Así
//   pasa con las liebres de verdad: el solo hecho de sentir al cazador les sube mucho la hormona del estrés, crían menos y
//   sus crías sobreviven menos (Sheriff y otros, 2009).
// · Heridas: la mordida o la cornada que le saca mucha vida le deja una pata lastimada. Renguea (más lento, no puede
//   seguirle el paso a la manada), descansa más y se cura de a poco si come bien; si viene mal comido, la herida se le
//   puede infectar.
// · Enfermedades, cada una con su especie y su forma de pasar de uno a otro:
//     sarna (zorro, lobo, oso, jabalí): el ácaro pasa por contacto y donde duermen juntos; pica (se rasca), se le cae el
//       pelo a manchas, adelgaza y, grave, pierde el miedo. Muchos se curan solos si comen bien; el zorro es el que peor la pasa.
//     tos y fiebre (vaca, oveja, cabra, ciervo, cerdo, jabalí, gallina): se contagia en la manada, más con frío, lluvia y estrés.
//     mixomatosis (conejo): se pasa dentro de la madriguera; se le hinchan los ojos (ve poco) y mata a muchos.
//     infección: la herida que se infecta, a cualquiera.
//   El enfermo hace lo que hacen todos los animales enfermos: come y toma menos, se mueve poco, duerme más y se aparta de
//   los suyos a un lugar con reparo (ai/jobs/vital-jobs.js: Convalesce). Si se cura, por un tiempo no se vuelve a enfermar.
// · Vejez: ya no se mueren de golpe al cumplir los años. Desde el final de la vida adulta se van gastando: caminan más
//   lento, ven y oyen menos, se cansan antes, se curan peor y las hembras dejan de criar (como las elefantas más viejas);
//   la muerte llega de a poco, cada día un poco más probable (Gompertz). Lo que tienen es experiencia: el más viejo de la
//   manada sabe dónde hay agua cuando los demás no saben (las matriarcas de los elefantes llevan a la familia al agua en
//   la sequía).
// · Los cazadores lo notan: prefieren al que renguea, al enfermo, al viejo y a la cría, como los lobos de Yellowstone que
//   cazan sobre todo terneros y ciervos viejos.
// Vital { stress, chronic, why, injury: { leg, sev, at, by }, ill: { k, sev, at }, imm: { k: hasta }, hpSeen } (con la partida).
import { faded, frail } from '../world/unicorn-curse.js?v=928';
import { coldAt } from '../world/frost.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { bad, luckOf, noCure, times } from '../world/luck.js';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { alarmFresh, mindOf } from './mind.js';
import { rollOf } from '../core/roll.js';
import { mindOfC, dozing } from '../world/critter-mind.js';
import { kindred } from '../data/cerdoli.js';
import { sickScoresC, restThought, illHeal } from '../world/sick-ways.js';
import { COR, PUL, wearOf } from '../world/lifespan.js?v=928';
import { rush } from './unicorn.js?v=928';
import { toxThought } from '../world/mutagen-sick.js?v=928';

export const STEP = 20;                                   // cada cuánto se actualiza (ticks)
const DT = STEP / TICKS_PER_DAY;                          // en días

// Enfermedades. sp: quiénes la agarran. r: distancia de contagio (casillas). touch: chance por paso de agarrarla al lado
// de uno enfermo (los dos dormidos o en la madriguera: el doble). wild: chance por día de agarrarla sola (del suelo, de una
// pulga, del pasto). grow / heal: cuánto empeora / mejora por día (la mejoría depende de que coma bien y esté tranquilo).
// dmg: cuánta vida le saca por día cuando está grave (de 0,5 para arriba). imm: días que queda inmune después.
export const ILLS = {
  sarna: { name: 'sarna', sp: ['lion', 'dog', 'cat', 'ratel', 'aardvark', 'otter', 'fox', 'wolf', 'bear', 'boar', 'cerdoli'], r: 1.4, touch: 0.03, wild: 0.004, grow: 0.07, heal: 0.1, dmg: 0.06, imm: 25, itch: true, hunger: 1.25,
    sev: { fox: 1.4, wolf: 1, bear: 0.7, boar: 0.8, cerdoli: 0.8} },
  fiebre: { name: 'tos y fiebre', sp: ['cow', 'gorilla', 'elephant', 'sheep', 'goat', 'deer', 'moose', 'unicorn', 'pig', 'cerdoli', 'boar', 'chicken'], r: 2.2, touch: 0.005, wild: 0.0015, grow: 0.22, heal: 0.3, dmg: 0.22, imm: 20, cough: true, hunger: 1.1 },
  mixo: { name: 'mixomatosis', sp: ['rabbit'], r: 1.2, touch: 0.015, wild: 0.0008, grow: 0.16, heal: 0.12, dmg: 0.3, imm: 60, blind: true, hunger: 1.1,
    bite: { r: 7, odds: 0.0012 } },   // además la llevan de un conejo a otro los mosquitos y las pulgas, que pican al enfermo y después al sano (Fenner, Day y Woodroofe, 1956): donde hay muchos juntos corre sola, y donde hay pocos se apaga. Con frío no pican
  infeccion: { name: 'infección', sp: null, r: 0, touch: 0, wild: 0, grow: 0.22, heal: 0.26, dmg: 0.35, imm: 6, hunger: 1.15 },
  // La peste la manda quien juega (world/plague.js): de ahí sale cómo se contagia, cómo sigue y cuánto daño hace.
  peste: { name: 'peste', sp: null, r: 0, touch: 0, wild: 0, grow: 0, heal: 0, dmg: 0, imm: 9999, hunger: 1.1 },
  // La del Mutágeno en los que no pueden mutar, igual: world/mutagen-sick.js.
  mutageno: { name: 'Mutágeno', sp: null, r: 0, touch: 0, wild: 0, grow: 0, heal: 0, dmg: 0, imm: 0, weak: true, hunger: 1 },
  // Radiación: no se contagia ni sale sola. La agarra el que juntó mucha dosis en la tierra que dejó la bomba gigante (radiation.js):
  //   vómitos, debilidad y se cae el pelo. Lejos de ahí se cura despacio; si se queda, no.
  radiacion: { name: 'radiación', sp: null, r: 0, touch: 0, wild: 0, grow: 0.02, heal: 0.2, dmg: 0.4, imm: 0, weak: true, hunger: 1.1 },
  // Las de las demás especies (las mismas reglas: cada una con lo que de verdad le pasa a ese animal).
  // Botulismo aviar: con calor, con el agua baja y caliente, la toxina pasa de las larvas del barro a los patos y las
  //   garzas; los paraliza (el «cuello flojo») y mata a muchos. No se contagia de pato a pato: sale del lago.
  botulismo: { name: 'botulismo', sp: ['duck', 'heron'], r: 0, touch: 0, wild: 0.0015, grow: 0.3, heal: 0.22, dmg: 0.45, imm: 40, weak: true, hunger: 1, when: 'botulismo' },
  // Gripe aviar: los patos la llevan casi sin síntomas y se la pasan en la bandada; a las rapaces y a los buitres, que
  //   comen aves enfermas o muertas, les ataca la cabeza y los mata.
  gripe: { name: 'gripe aviar', sp: ['duck', 'owl', 'eagle', 'vulture', 'heron', 'swallow', 'parrot', 'toucan', 'penguin'], r: 1.6, touch: 0.003, wild: 0.0004, grow: 0.18, heal: 0.24, dmg: 0.3, imm: 60, cough: true, hunger: 1.1,
    sev: { parrot: 0.9, toucan: 0.9, duck: 0.35, swallow: 0.8, heron: 0.9, owl: 1.6, eagle: 1.6, vulture: 1.4 }, when: 'gripe' },
  // Fiebre amarilla: la traen los mosquitos del monte; los monos (como los carayá de Misiones y
  //   Corrientes) caen enfermos de a varios en la misma tropa y muchos se mueren.
  amarilla: { name: 'fiebre amarilla', sp: ['monkey'], r: 3, touch: 0.0012, wild: 0.0004, grow: 0.25, heal: 0.2, dmg: 0.5, imm: 9999, cough: false, fever: true, hunger: 1.1, when: 'mosquitos' },
  // Quitridio: un hongo de la piel que se pasa por el agua; mata ranas sobre todo con el agua fresca. Los renacuajos lo
  //   llevan en la boca sin morirse.
  quitridio: { name: 'hongo de la piel (quitridio)', sp: ['frog', 'tadpole', 'axolotl'], r: 1.5, touch: 0.003, wild: 0.0008, grow: 0.16, heal: 0.15, dmg: 0.35, imm: 30, skin: true, hunger: 1.05,
    sev: { frog: 1, tadpole: 0.3, axolotl: 0.5 }, when: 'fresco' },
  // Punto blanco: un parásito del agua que les llena la piel de puntitos; se pasa más cuando están apiñados y cuando el
  //   agua cambia de temperatura.
  punto: { name: 'punto blanco', sp: ['pfish'], r: 1.2, touch: 0.002, wild: 0.0006, grow: 0.18, heal: 0.2, dmg: 0.3, imm: 40, skin: true, hunger: 1.05, when: 'cambio' },
  // Nariz blanca: un hongo que crece en los murciélagos que duermen apiñados en una cueva fría; los despierta y gastan la
  //   grasa.
  nariz: { name: 'nariz blanca', sp: ['bat'], r: 1, touch: 0.004, wild: 0.0004, grow: 0.12, heal: 0.18, dmg: 0.25, imm: 60, skin: true, hunger: 1.6, when: 'helada' },
};
// El jaguar también se agarra la sarna (como los felinos de verdad, aunque menos que el zorro).
ILLS.sarna.sp.push('jaguar', 'seal'); ILLS.sarna.sev.jaguar = 0.8; ILLS.sarna.sev.seal = 0.7;
// Lo que no deja una pata lastimada (lo demás —mordidas, cornadas, garras, lanzas— sí).
const NO_WOUND = new Set(['hambre', 'sed', 'serpiente', 'culebra', 'víbora cornuda', 'cobra', 'boa', 'escorpión', 'fuego', 'vejez', 'picaduras', 'frío', 'calor', 'agotamiento', 'tos y fiebre', 'sarna', 'mixomatosis', 'infección', 'peste', 'zombie', 'mutágeno', 'radiación', 'explosión']);
const LEGS = ['trasera lejana', 'trasera', 'delantera lejana', 'delantera'];
// La parte lastimada, en palabras: la pata (los de cuatro patas), el ala (las aves y los murciélagos) o una aleta.
const limbOf = j => j.limb === 'ala' ? `el ala ${j.leg % 2 ? 'derecha' : 'izquierda'}` : j.limb === 'aleta' ? 'una aleta' : `la pata ${LEGS[j.leg]}`;
// Quién lo lastimó, en palabras ('lobo' → 'un lobo', 'cazado' → 'un cazador').
const byWho = c => !c ? '' : /^(un|una|el|la|los|las) /.test(c) ? c : c === 'cazado' ? 'un cazador' : c === 'soldados' ? 'los soldados' : `${/a$/.test(c) && c !== 'puma' ? 'una' : 'un'} ${c}`;

export const vitalOf = (w, e) => w.get(e, 'Vital');
const wild = (w, e) => w.has(e, 'Brain') && !w.has(e, 'Person') && !w.has(e, 'Critter') && !w.get(e, 'Brain').mad?.z;
// Macho o hembra (los animales con Sex; las demás criaturas lo llevan en su ficha).
const femE = (w, e) => (w.get(e, 'Sex')?.sex ?? w.get(e, 'Critter')?.sex) === 'F';

// Vejez: 0 mientras es adulto en lo mejor de la vida; sube hasta 1 cuando pasa los años que suele vivir su especie.
export function senescence(w, e) {
  const a = w.get(e, 'Age');
  if (!a?.max) return 0;
  return clamp((a.ticks / a.max - 0.78) / 0.3, 0, 1);
}
// Lo que pesa la pata lastimada, la enfermedad y la vejez al caminar o correr (1 = normal).
export function speedMul(w, e, run) {
  const v = w.get(e, 'Vital');
  let k = 1 - 0.3 * senescence(w, e);
  if (run) k *= 1 - 0.25 * wearOf(w, e, COR);
  if (v?.injury) k *= 1 - (run ? 0.55 : 0.42) * v.injury.sev;
  if (v?.ill) k *= 1 - 0.35 * Math.max(0, v.ill.sev - 0.2);
  k *= frail(w.get(e, 'Brain'));                                         // con media vida (world/unicorn-curse.js)
  if (w.get(e, 'Species')?.id === 'unicorn') { const m = w.get(e, 'Mover'); if (m) k *= rush(m, run); }   // arranca despacio y cada vez corre más (ai/unicorn.js)
  return k;
}
// Cuánto ven y oyen (los viejos y el conejo con mixomatosis, menos).
export function senseMul(w, e) {
  const v = w.get(e, 'Vital');
  let k = 1 - 0.3 * senescence(w, e);
  if (v?.ill && ILLS[v.ill.k].blind) k *= 1 - 0.6 * v.ill.sev;
  return k;
}
// Qué tan fácil de cazar se lo ve (1 = un adulto sano): lo que el cazador nota al mirar la manada.
export function frailty(w, e) {
  const v = w.get(e, 'Vital');
  let k = 1;
  if (w.has(e, 'Age') && lifeStage(w, e) === 'young') k += 0.5;
  k += 0.8 * senescence(w, e);
  if (v?.injury) k += 1.2 * v.injury.sev;
  if (v?.ill) k += 0.9 * v.ill.sev;
  return k;
}
// El estrés que viene arrastrando estos días no lo deja entrar en celo; la hembra muy vieja ya no cría; la enferma o muy
// lastimada, tampoco.
export function breedBlock(w, e) {
  const v = w.get(e, 'Vital');
  if (v && (v.chronic > 0.65 || (v.ill?.sev ?? 0) > 0.3 || (v.injury?.sev ?? 0) > 0.5)) return true;
  return femE(w, e) && senescence(w, e) > 0.5;
}
// Lo que gasta de más el cuerpo (la sarna: el pelo que no abriga; la fiebre). Para el hambre (systems/needs.js).
export function hungerMul(w, e) {
  const v = w.get(e, 'Vital');
  return v?.ill ? 1 + (ILLS[v.ill.k].hunger - 1) * v.ill.sev * 1.5 : 1;
}
// Los viejos se cansan antes (systems/needs.js) y se curan más despacio.
export const tireMul = (w, e) => 1 + 0.5 * senescence(w, e) + 0.5 * wearOf(w, e, PUL);
export const healMul = (w, e) => faded(w.get(e, 'Brain')) ? 0 : (1 - 0.5 * senescence(w, e)) * illHeal(w.get(e, 'Vital')) * times(luckOf(w, e), 1.7, 0.6);
// Estrés de ahora (0..1): los nerviosos de por sí más; para la vigilancia y la huida.
export const stressOf = (w, e) => w.get(e, 'Vital')?.stress ?? 0;

function get(w, e, tick) {
  let v = w.get(e, 'Vital');
  if (!v) v = w.add(e, 'Vital', { stress: 0, chronic: 0, why: null, injury: null, ill: null, imm: {}, hpSeen: w.get(e, 'Health').hp, at: tick });
  return v;
}
const sameKindNear = (w, e, id, r) => {
  const p = w.get(e, 'Position'), out = [];
  const all = rollOf(w, `kin ${id}`, k => kindred(k, id));
  for (let i = 0; i < all.length; i += 2) {
    const o = all[i], q = all[i + 1];
    if (o === e || Math.abs(q.x - p.x) > r || Math.abs(q.y - p.y) > r || Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
    if (w.has(o, 'Vital') && w.has(o, 'Brain')) out.push(o);
  }
  return out;
};
const rnd = (e, tick, s) => hash(e, Math.floor(tick / STEP), s);

export function infect(w, e, k, tick, sev = 0.12) {
  const v = get(w, e, tick);
  if (v.ill || (v.imm[k] ?? 0) > tick) return false;
  v.ill = { k, sev, at: tick };
  return true;
}

// Un solo cuerpo para todos los animales: lo que le pasa a cada uno (s) mueve su estrés, sus heridas y sus enfermedades
// de la misma forma, sea una vaca, un pato, un pez o un mono. s: { hp, max, cause, fleeing, alert, aware, alarm, hunger,
// thirst, cond, alone, ill/injury, nervous, resting, id, sick (riesgos de la estación), shout (dónde mostrar textos) }.
function bodyStep(w, e, v, s, tick) {
  // ---- lo lastimaron: ¿le quedó una pata mal? ----
  const drop = (v.hpSeen ?? s.hp) - s.hp, luck = luckOf(w, e);
  if (drop > s.max * 0.06 && s.hp > 0 && !NO_WOUND.has(s.cause) && !s.noWound) {
    const f = drop / s.max;
    if (rnd(e, tick, 11) < bad(luck, Math.min(0.95, f * 3))) {
      const sev = clamp(f * 2.2 + (v.injury?.sev ?? 0), 0.25, 1);
      v.injury = { leg: v.injury?.leg ?? Math.floor(rnd(e, tick, 12) * 4), sev: Math.round(sev * 100) / 100, at: tick, by: s.cause ?? null, ...(s.limb && s.limb !== 'pata' ? { limb: s.limb } : {}) };
      if (s.at) floatText(s.at.x, s.at.y - 1.2, s.limb === 'ala' ? 'Ala lastimada' : s.limb === 'aleta' ? 'Aleta lastimada' : 'Quedó rengo', '#e0a060');
    }
    v.stress = Math.min(1, v.stress + f * 1.5); v.why = 'lo lastimaron';
  }
  v.hpSeen = s.hp;
  // ---- estrés ----
  // Cada cosa que le pasa empuja el estrés hasta un nivel (correr por su vida, mucho; ver a un cazador, bastante; pasar
  // hambre o estar solo, algo). Sube enseguida hasta ese nivel y baja despacio cuando todo se calma: en medio día
  // tranquilo se le pasa (más rápido echado y con los suyos al lado). El nervioso lo siente más.
  let top = 0, why = null, extra = 0;
  const push = (k, w0) => { if (k > top) { top = k; why = w0; } extra += k > 0.1 ? 0.06 : 0; };
  if (s.fleeing && s.told) push(0.45, 'oyó alarmas');                    // corrió por el aviso de otro, sin ver a nadie: se sobresalta, no es lo mismo que una persecución
  else if (s.fleeing) push(0.95, s.fleeing === true ? 'lo persiguieron' : s.fleeing);
  else if (s.alert) push(0.45, 'vio a un cazador cerca');
  else if (s.aware) push(0.3, 'tiene a un cazador a la vista');
  if (s.alarm) push(0.35, 'oyó alarmas');
  if (s.hunger < 0.25) push(0.35, 'pasa hambre');
  if (s.thirst < 0.2) push(0.35, 'pasa sed');
  if (s.alone) push(0.3, 'está solo, lejos de los suyos');
  if (s.cold || s.cal < -0.3) push(0.25, 'pasa frío'); else if (s.cal > 0.35) push(0.25, 'pasa calor');
  if (v.ill) push(0.3 * v.ill.sev, 'está enfermo');
  if (v.injury) push(0.25 * v.injury.sev, s.limb === 'ala' ? 'le duele el ala' : s.limb === 'aleta' ? 'le duele la aleta' : 'le duele la pata');
  const target = Math.min(1, (top + Math.max(0, extra - 0.06)) * (0.7 + 0.6 * s.nervous));
  if (target > v.stress) { v.stress += (target - v.stress) * 0.25; if (why) v.why = why; }
  else v.stress = Math.max(target, v.stress - 0.006 * (s.resting ? 1.3 : 1) * (s.together ? 1.4 : 1));
  v.chronic += (v.stress - v.chronic) * DT / 2.5;          // lo que viene arrastrando los últimos días
  v.stress = Math.round(v.stress * 1000) / 1000; v.chronic = Math.round(v.chronic * 1000) / 1000;
  // ---- la herida se cura (o se infecta) ----
  const fed = s.cond > 0.45 && s.hunger > 0.3;
  if (v.injury) {
    v.injury.sev -= (fed ? 0.14 : 0.03) * (s.resting ? 1.8 : 1) * healMul(w, e) * DT;
    if (v.injury.sev > 0.5 && !fed && !v.ill && rnd(e, tick, 13) < bad(luck, 0.25 * DT)) infect(w, e, 'infeccion', tick, 0.2);
    if (v.injury.sev <= 0.04) v.injury = null;
    else v.injury.sev = Math.round(v.injury.sev * 1000) / 1000;
  }
  // ---- enfermedad: empeora o se cura ----
  let dmg = 0;
  if (v.ill?.k === 'peste' || v.ill?.k === 'mutageno') { /* plague.js y mutagen-sick.js */ } else if (v.ill) {
    const d = ILLS[v.ill.k];
    const cond = clamp((s.cond - 0.25) / 0.6, 0, 1) * (1 - 0.6 * v.chronic) * (1 - 0.4 * senescence(w, e));   // bien comido y tranquilo se defiende mejor
    const k = d.sev?.[s.id] ?? 1;
    v.ill.sev += (d.grow * k * times(noCure(luck), 0.6, 1.4) - d.heal * cond * (s.resting ? 1.3 : 1)) * DT;
    if (v.ill.sev <= 0) { v.imm[v.ill.k] = tick + d.imm * TICKS_PER_DAY; v.ill = null; }
    else {
      v.ill.sev = Math.round(Math.min(1, v.ill.sev) * 1000) / 1000;
      if (v.ill.sev > 0.5) dmg = s.max * d.dmg * (v.ill.sev - 0.5) * 2 * DT;
    }
  }
  // ---- se enferma solo (del suelo, de una pulga, del agua, de un mosquito; con frío, flaco o estresado) ----
  else if (rnd(e, tick, 14) < DT * 2) {                       // se mira dos veces por día, más o menos
    for (const [k, d] of Object.entries(ILLS)) {
      if (!d.sp?.includes(s.id) || (v.imm[k] ?? 0) > tick) continue;
      const odds = d.when ? (s.sick?.[d.when] ?? 0) : 1;
      if (!(odds > 0)) continue;
      const risk = d.wild * odds * (1 + 3 * v.chronic) * (fed ? 1 : 2.5) * (1 + senescence(w, e)) * (k === 'fiebre' ? (s.weatherBad ? 2 : 1) * (s.chilly ? 1.5 : 1) : 1);
      if (rnd(e, tick, 15 + k.length) < bad(luck, risk / (DT * 2) * DT)) { infect(w, e, k, tick); break; }
    }
  }
  return dmg;
}

// Cada STEP ticks: el cuerpo de cada animal (los de la Brain y todas las demás criaturas).
export function vitalitySystem(ctx) {
  const { w, tick, grid } = ctx;
  if (tick % STEP) return;
  const weatherBad = grid?.weather === 'rain', chilly = p => !!grid && coldAt(grid, p.x, p.y);
  for (const e of [...w.query('Brain', 'Health', 'Species')]) {
    if (!wild(w, e)) continue;
    const v = get(w, e, tick), h = w.get(e, 'Health'), n = w.get(e, 'Needs'), b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, sp = SPECIES[id];
    const mind = mindOf(w, e), job = b.job?.type, ls = w.get(e, 'Livestock');
    const social = (sp.herd || sp.pack) && !ls?.penned;
    const dmg = bodyStep(w, e, v, {
      hp: h.hp, max: h.max, cause: h.cause, at: w.get(e, 'Position'), id, weatherBad, chilly: chilly(w.get(e, 'Position')),
      fleeing: job === 'Flee' || job === 'FleeFire' || job === 'Retreat', told: job === 'Flee' && b.job?.told != null, alert: job === 'Alert', aware: !!(b.aware && tick < b.aware.until), alarm: alarmFresh(b, tick),
      hunger: n?.hunger ?? 1, thirst: n?.thirst ?? 1, cond: n?.cond ?? n?.hunger ?? 1, alone: social && (n?.social ?? 1) < 0.3, together: social && (n?.social ?? 0) > 0.6,
      nervous: mind.nervous, resting: b.asleep || b.resting || job === 'Convalesce',
    }, tick);
    if (dmg && h.hp > 0) { h.hp -= dmg; if (h.hp <= 0) h.cause = ILLS[v.ill.k].name; }
  }
  // ---- contagio: el enfermo se lo pasa a los suyos que tiene pegados ----
  for (const [e, v] of w.stores.get('Vital') ?? []) {
    if (!v.ill || !ILLS[v.ill.k].touch || v.ill.sev < 0.15 || !w.has(e, 'Brain')) continue;
    const d = ILLS[v.ill.k], b = w.get(e, 'Brain');
    for (const o of sameKindNear(w, e, w.get(e, 'Species').id, d.r)) {
      const ov = w.get(o, 'Vital');
      if (ov.ill || (ov.imm[v.ill.k] ?? 0) > tick) continue;
      const ob = w.get(o, 'Brain'), close = (b?.asleep && ob?.asleep) || (b?.inDen && ob?.inDen) || (b?.burrow != null && b.burrow === ob?.burrow);
      const chance = d.touch * v.ill.sev * (close ? 2 : 1) * (1 + 2 * ov.chronic);
      if (rnd(o, tick, 31 + e % 97) < bad(luckOf(w, o), chance)) infect(w, o, v.ill.k, tick);
    }
    if (d.bite && !chilly(w.get(e, 'Position'))) for (const o of sameKindNear(w, e, w.get(e, 'Species').id, d.bite.r)) {
      const ov = w.get(o, 'Vital');
      if (!ov.ill && !((ov.imm[v.ill.k] ?? 0) > tick) && rnd(o, tick, 53 + e % 97) < bad(luckOf(w, o), d.bite.odds * v.ill.sev)) infect(w, o, v.ill.k, tick);
    }
  }
  critterBodies(w, grid, tick, weatherBad, chilly);
}

// ---- las demás criaturas (patos, ranas, peces, monos, búhos, ballenas...): el mismo cuerpo ----
// Quiénes lo tienen: todos los que tienen mente y vida propia menos el krill (un superindividuo: cada uno vale por miles,
// sin cabeza para el estrés) y los insectos (viven días).
const NO_BODY = new Set(['krill', 'ring', 'fish', 'stranded', 'coral']);
const WINGS = new Set(['camazotz', 'dragon', 'parrot', 'fairy', 'toucan', 'duck', 'owl', 'eagle', 'vulture', 'heron', 'swallow', 'bat']);
const FINS = new Set(['pfish', 'shark', 'whale', 'orca', 'tadpole', 'turtle']);
// De sangre caliente y sin cueva ni sur: sienten el frío de una nevada a la intemperie.
const WARM = new Set(['camazotz', 'dragon', 'seal', 'leopard', 'seaotter', 'penguin', 'polar', 'parrot', 'toucan', 'sloth', 'duck', 'owl', 'eagle', 'vulture', 'heron', 'swallow', 'monkey', 'fairy', 'squirrel', 'jaguar', 'anteater']);
export const hasBody = c => !!c && !c.gone && c.e != null && !!c._H && !NO_BODY.has(c.k);
export function critterVital(w, c, tick) {
  let v = c.vt;
  if (!v) {
    v = { stress: 0, chronic: 0, why: null, injury: null, ill: null, imm: {}, hpSeen: c._H.hp, at: tick };
    Object.defineProperty(c, 'vt', { value: v, writable: true, configurable: true, enumerable: false });
  }
  if (w.get(c.e, 'Vital') !== v) w.add(c.e, 'Vital', v);
  return v;
}
// Lo que trae el tiempo (y cada lago) para las enfermedades de las criaturas.
function weatherRisks(grid, list) {
  const hot = !!grid?.hot;
  let ducks = 0, sickDucks = 0;
  for (const c of list) if (c.k === 'duck' && !c.gone) { ducks++; if (c.vt?.ill?.k === 'gripe') sickDucks++; }
  return {
    botulismo: hot ? 0.8 : 0.1,
    gripe:  (1 + 40 * sickDucks / Math.max(1, ducks)),   // las rapaces se la agarran comiendo aves enfermas
    mosquitos: hot ? 0.8 : 0.4,
    fresco: 0.9,
    cambio: 0.9,
  };
}
function critterBodies(w, grid, tick, weatherBad, chilly) {
  const list = grid?.critters;
  if (!list?.length) return;
  const sick = weatherRisks(grid, list), bySp = new Map();
  for (const c of list) {
    if (!hasBody(c) || c.away) continue;
    const v = critterVital(w, c, tick), H = c._H;
    const m = c.mi ? mindOfC(c) : null, fright = tick - (c.scareAt ?? -1e9) < 120;
    const lowLake = (c.k === 'duck' || c.k === 'heron') && (grid.lakes?.[c.L]?.level ?? 50) < 40;
    const s = {
      hp: H.hp, max: 1, cause: c.hitBy ?? H.cause, at: c, id: c.k, weatherBad, chilly: chilly(c), noWound: (c.scorch ?? 0) > tick,
      fleeing: fright ? (c.scareK === 'hit' ? 'lo atacaron' : 'se asustó') : false,
      alert: false, aware: c.want === 'Hide', alarm: false,
      hunger: c.vf ?? 1, thirst: c.vw ?? 1, cond: c.vf ?? 1, alone: false, together: false,
      cal: c.cal ?? 0, cold: weatherBad && chilly(c) && WARM.has(c.k) && !c.inNest && c.s !== 'hib' && c.s !== 'in',
      nervous: m?.nervous ?? 0.5, resting: dozing(c) || c.want === 'Rest' || c.want === 'Sleep',
      limb: WINGS.has(c.k) ? 'ala' : FINS.has(c.k) ? 'aleta' : 'pata',
      sick: { ...sick, helada: chilly(c) ? 1 : 0, botulismo: lowLake ? sick.botulismo * 2 : sick.botulismo },
    };
    const dmg = bodyStep(w, c.e, v, s, tick);
    if (dmg && H.hp > 0) { H.hp = Math.max(0, H.hp - dmg); if (H.hp <= 0) H.cause = ILLS[v.ill.k].name; }
    c.hitBy = null;
    // lo que pesa en el cuerpo al moverse (las funciones de cada especie multiplican su velocidad por esto)
    const k = speedMul(w, c.e, false);
    if (k < 0.99) c.sk = Math.round(k * 100) / 100; else if (c.sk != null) c.sk = undefined;
    if (v.ill && ILLS[v.ill.k].touch && v.ill.sev >= 0.15) { if (!bySp.has(c.k)) bySp.set(c.k, []); bySp.get(c.k).push(c); }
  }
  // contagio entre los de la misma especie que están pegados (en el nido, en la cueva, en el cardumen, en la tropa)
  if (!bySp.size) return;
  for (const c of list) {
    const sickOnes = bySp.get(c.k);
    if (!sickOnes || !hasBody(c) || !c.vt || c.vt.ill) continue;
    for (const o of sickOnes) {
      if (o === c) continue;
      const d = ILLS[o.vt.ill.k];
      if ((c.vt.imm[o.vt.ill.k] ?? 0) > tick) continue;
      if (Math.abs(o.x - c.x) > d.r || Math.abs(o.y - c.y) > d.r || Math.hypot(o.x - c.x, o.y - c.y) > d.r) continue;
      const close = dozing(c) && dozing(o);
      if (rnd(c.e, tick, 31 + o.e % 97) < d.touch * o.vt.ill.sev * (close ? 2 : 1) * (1 + 2 * c.vt.chronic)) { infect(w, c.e, o.vt.ill.k, tick); break; }
    }
  }
}
// Para el resto del código de las criaturas: no crían (estrés de días, enfermas, muy lastimadas o hembras muy viejas).
export function breedBlockC(c) {
  const v = c?.vt;
  if (v && (v.chronic > 0.65 || (v.ill?.sev ?? 0) > 0.3 || (v.injury?.sev ?? 0) > 0.5)) return true;
  const a = c?._H ? c.age / Math.max(1, c.agemax) : 0;
  return c?.sex === 'F' && clamp((a - 0.78) / 0.3, 0, 1) > 0.5;
}
// Cuánto gasta de más (la enfermedad): para el hambre de las criaturas (world/vitals.js).
export const hungerMulC = c => c?.vt?.ill ? 1 + (ILLS[c.vt.ill.k].hunger - 1) * c.vt.ill.sev * 1.5 : 1;
// Lo que el cuerpo le pide a la cabeza de una criatura (ai/critter-brain.js): lo mismo que a los demás animales.
export function vitalScoresC(c, S) {
  const v = c.vt;
  const old = c._H && c.agemax ? clamp((c.age / c.agemax - 0.78) / 0.3, 0, 1) : 0;
  if (!v && !old) return;
  const ill = v?.ill?.sev ?? 0, hurt = v?.injury?.sev ?? 0, stress = v?.stress ?? 0;
  if (ill > 0.15) {
    const k = 1 - 0.55 * Math.min(1, ill);
    for (const j of ['Eat', 'Hunt', 'Graze', 'Forage']) if (S[j]) S[j] *= k;
    if (S.Social) S.Social *= 1 - ill;
    for (const j of ['Play', 'Explore', 'Court', 'Call']) if (S[j]) S[j] = 0;
    if (S.Rest != null) S.Rest += 0.35 * ill;                    // descansa mucho más
  }
  if (hurt > 0.3) { if (S.Play) S.Play = 0; if (S.Rest != null) S.Rest += 0.25 * hurt; if (S.Explore) S.Explore *= 0.5; }
  if (stress > 0.5) { if (S.Play) S.Play = 0; if (S.Explore) S.Explore *= 0.3; }
  if (old > 0.4) { if (S.Play) S.Play = 0; if (S.Rest != null) S.Rest += 0.15 * old; }
  if (v?.ill?.k === 'peste' || v?.ill?.k === 'mutageno') sickScoresC(c, S);
}

// La madre estresada (o enferma) tiene crías más nerviosas: el carácter de la cría se corre hacia lo miedoso.
export function stressedMother(w, mom, baby) {
  const v = w.get(mom, 'Vital'), g = w.get(baby, 'Genes');
  if (!v || !g?.mind || v.chronic < 0.2) return;
  g.mind.nervous = Math.round(clamp(g.mind.nervous + 0.25 * v.chronic, 0.02, 0.98) * 100) / 100;
  g.mind.bold = Math.round(clamp(g.mind.bold - 0.12 * v.chronic, 0.02, 0.98) * 100) / 100;
}

// Lo que el cuerpo le pide a la cabeza (ai/utility.js): el enfermo come menos, se aparta y descansa; el rengo descansa la
// pata; el estresado no juega ni curiosea. o: las ganas de cada tarea.
const EAT = ['Graze', 'Hunt', 'Track', 'EatBerries', 'Root', 'RaidHive', 'NabBug', 'OpenAnts', 'BearGraze', 'PawFish'];
export function vitalScores(ctx, e, o) {
  const { w, tick } = ctx, v = w.get(e, 'Vital');
  const old = senescence(w, e);
  if (!v && !old) return;
  const ill = v?.ill?.sev ?? 0, hurt = v?.injury?.sev ?? 0, stress = v?.stress ?? 0;
  if (ill > 0.15) {
    const k = 1 - 0.55 * Math.min(1, ill);                       // sin apetito
    for (const j of EAT) if (o[j]) o[j] *= k;
    if (o.Drink) o.Drink *= 1 - 0.25 * ill;
    if (o.Regroup) o.Regroup *= 1 - ill;                         // no busca a los suyos: se aparta
    o.Play = 0; o.Investigate = 0; o.Rut = 0; o.Mate = 0;
    if (o.Sleep != null && o.Sleep < 0.9) o.Sleep += 0.25 * ill;   // duerme más
  }
  if (hurt > 0.3) { o.Rut = 0; o.Play = 0; if (o.Mate) o.Mate *= 0.3; }
  const n = w.get(e, 'Needs'), safe = !(o.Flee > 0) && !(o.FleeFire > 0) && !(o.Protect > 0) && !(o.Charge > 0.9);
  const need = Math.max(ill, hurt * 0.85, old > 0.6 && (n?.energy ?? 1) < 0.7 ? 0.25 : 0);
  o.Convalesce = safe && need > 0.25 && (n?.hunger ?? 1) > 0.35 && (n?.thirst ?? 1) > 0.35 && tick >= (w.get(e, 'Brain').convAt ?? 0)
    ? (w.get(e, 'Brain').job?.type === 'Convalesce' ? 0.55 : 0.28 + 0.45 * need) : 0;
  if (stress > 0.5) { o.Play = 0; if (o.Investigate) o.Investigate *= 0.3; if (o.Loaf) o.Loaf *= 0.6; }   // con los nervios de punta no se echa tranquilo
  if (old > 0.4 && o.Play) o.Play = 0;
}

// La causa de sus nervios (v.why, «lo persiguieron»), dicha por él: «me persiguieron».
const ME = { 'se asustó': 'me asusté', 'vio a un cazador cerca': 'vi a un cazador cerca', 'tiene a un cazador a la vista': 'tengo a un cazador a la vista', 'oyó alarmas': 'oí alarmas',
  'perdió una pelea en su tropa': 'perdí una pelea en mi tropa', 'perdió una pelea con uno de los suyos': 'perdí una pelea con uno de los míos' };
const asMe = (why, a) => !why ? 'algo me tiene mal' : ME[why] ?? (why === 'está solo, lejos de los suyos' ? `estoy ${a('solo', 'sola')}, lejos de los míos` : why === 'está enfermo' ? `estoy ${a('enfermo', 'enferma')}`
  : why.replace(/^l[aeo] /, 'me ').replace(/^pasa /, 'paso '));

// Lo que dice en la ficha cuando el cuerpo pesa más que todo (ai/inner.js: thoughtE).
export function vitalThought(w, e, tick, fem) {
  const v = w.get(e, 'Vital'), job = w.get(e, 'Brain')?.job?.type, old = senescence(w, e);
  const a = (m, f) => fem ? f : m;
  if (v?.ill && v.ill.sev > 0.2) {
    const k = v.ill.k;
    if (k === 'mutageno') return toxThought(w.get(e, 'Brain') ?? w.get(e, 'Critter'), tick, false);
    if (job === 'Convalesce') return k === 'sarna' ? `Me pica todo y se me cae el pelo. Me aparto a un lugar tranquilo a rascarme.`
      : k === 'mixo' ? 'Tengo los ojos hinchados, casi no veo. Me quedo quieto en un rincón.'
      : k === 'infeccion' ? 'La herida se me infectó: tengo fiebre. Me echo lejos de los demás.'
      : k === 'peste' ? restThought(w, e)
      : k === 'radiacion' ? 'Me siento muy mal desde que estuve en esa tierra gris. Me echo a descansar.'
      : `Tengo fiebre y tos, no tengo hambre. Me aparto de los demás a descansar.`;
    if (k === 'sarna') return v.ill.sev > 0.6 ? `La sarna me tiene ${a('flaco', 'flaca')} y sin fuerzas. Ya ni miedo tengo.` : 'Me pica todo. No paro de rascarme.';
    if (k === 'radiacion') return v.ill.sev > 0.6 ? 'Vomito, se me cae el pelo y no me dan las patas.' : 'Tengo náuseas. Esa tierra gris me hizo mal.';
    if (k === 'peste') return v.ill.won === 1 ? 'La fiebre me está bajando. Creo que de esta salgo.' : v.ill.sev > 0.6 ? 'Tengo bultos en el cuello y me arde todo. No me dan las patas.' : 'Me siento raro: tengo fiebre y me duele todo.';
    if (k === 'mixo') return 'Veo borroso, se me hinchan los ojos.';
    if (k === 'botulismo') return v.ill.sev > 0.5 ? 'No puedo levantar el cuello ni abrir las alas. Me quedo flotando en la orilla.' : 'Siento las alas flojas y pesadas.';
    if (k === 'gripe') return v.ill.sev > 0.5 ? 'Me da vueltas la cabeza, no puedo volar derecho.' : 'Estoy medio decaído, estornudo.';
    if (k === 'amarilla') return v.ill.sev > 0.5 ? 'Tengo mucha fiebre: me quedo quieto en una rama, sin fuerzas.' : 'Me picaron los mosquitos y tengo fiebre.';
    if (k === 'quitridio' || k === 'punto' || k === 'nariz') return v.ill.sev > 0.5 ? 'La piel me arde y me pesa: me cuesta moverme.' : 'Me pica la piel.';
    return v.ill.sev > 0.6 ? `Estoy muy ${a('enfermo', 'enferma')}. Casi no como.` : `No me siento bien: ${k === 'fiebre' ? 'toso y tengo fiebre' : 'tengo fiebre'}.`;
  }
  if (v?.injury && v.injury.sev > 0.25) {
    if (v.injury.limb === 'ala') return v.injury.sev > 0.6 ? `Tengo ${limbOf(v.injury)} lastimada: vuelo torcido y me canso enseguida.` : `Todavía me duele ${limbOf(v.injury)}${v.injury.by ? ` desde que me lastimó ${byWho(v.injury.by)}` : ''}.`;
    if (v.injury.limb === 'aleta') return v.injury.sev > 0.6 ? 'Tengo una aleta lastimada: nado despacio y torcido.' : `Todavía me duele una aleta${v.injury.by ? ` desde que me lastimó ${byWho(v.injury.by)}` : ''}.`;
    if (job === 'Convalesce') return `Me duele ${limbOf(v.injury)}. Me echo a descansarla donde no me vean.`;
    return v.injury.sev > 0.6 ? `Renqueo de ${limbOf(v.injury)}: no les puedo seguir el paso a los demás.` : `Todavía renqueo un poco${v.injury.by ? ` desde que me lastimó ${byWho(v.injury.by)}` : ''}.`;
  }
  if (v && v.stress > 0.7 && job !== 'Flee') return `Estoy con los nervios de punta: ${asMe(v.why, a)}. Levanto la cabeza a cada rato.`;
  if (old > 0.5 && (job === 'Convalesce' || job === 'Loaf')) return `Estoy ${a('viejo', 'vieja')}: me canso enseguida. Descanso un rato.`;
  return '';
}

// Para la ficha: cómo está el cuerpo, en palabras.
export function vitalText(w, e, tick) {
  const v = w.get(e, 'Vital'), old = senescence(w, e), fem = femE(w, e), out = [];
  const a = (m, f) => fem ? f : m;
  if (v?.injury) out.push(`${v.injury.limb ? `Tiene ${limbOf(v.injury)} lastimada` : `${a('Rengo', 'Renga')} de ${limbOf(v.injury)}`} (${Math.round(v.injury.sev * 100)}%)${v.injury.by ? `: ${a('lo', 'la')} lastimó ${byWho(v.injury.by)}` : ''}. ${v.injury.limb === 'ala' ? 'Vuela' : v.injury.limb === 'aleta' ? 'Nada' : 'Camina'} más lento y se cura de a poco si come bien.`);
  if (v?.ill && v.ill.k !== 'peste' && v.ill.k !== 'mutageno') {                                     // la peste tiene su propia sección (world/sick-ways.js)
    const d = ILLS[v.ill.k], days = Math.max(0, Math.floor((tick - v.ill.at) / TICKS_PER_DAY));
    out.push(`${a('Enfermo', 'Enferma')} de ${d.name} (${Math.round(v.ill.sev * 100)}%) hace ${days === 0 ? 'menos de un día' : days === 1 ? '1 día' : `${days} días`}${d.itch ? ': le pica, se rasca y se le cae el pelo' : d.blind ? ': los ojos hinchados, ve poco' : d.weak ? ': se le aflojan el cuello y las alas, casi no se mueve' : d.skin ? ': tiene la piel lastimada' : d.fever ? ': tiene fiebre y la piel amarilla' : d.cough ? ': tose, tiene fiebre' : ''}. Come poco, se aparta de los suyos y descansa.`);
  }
  const imm = Object.entries(v?.imm ?? {}).filter(([k, t]) => t > tick && k !== 'peste').map(([k]) => ILLS[k].name);
  if (imm.length) out.push(`Ya tuvo ${imm.join(' y ')}: por un tiempo no se le pega.`);
  if (v?.imm?.peste > tick) out.push('Se salvó de la peste: no se la agarra nunca más.');
  if (v && v.chronic > 0.5) out.push(`Viene muy ${a('estresado', 'estresada')} estos días (${v.why ?? 'muchos sustos'}): no entra en celo, vigila más y come menos.`);
  if (old > 0.05) out.push(old > 0.6 ? `Muy ${a('viejo', 'vieja')}: camina lento, ve y oye menos, se cansa enseguida${fem ? ' y ya no cría' : ''}.${w.has(e, 'Brain') ? ` Sabe mucho: los suyos ${a('lo', 'la')} siguen al agua cuando no saben dónde hay.` : ''}` : `Se está poniendo ${a('viejo', 'vieja')}: un poco más lento y se cansa antes.`);
  return out.join(' ');
}

// Para dibujar el cuerpo (render/beasts.js): pata mala, vejez, enfermedad, nervios.
export function bodyState(w, e) {
  const v = w.get(e, 'Vital'), old = senescence(w, e);
  if (!v && !old) return null;
  return { limp: v?.injury && v.injury.sev > 0.12 ? v.injury : null, old, ill: v?.ill && v.ill.sev > 0.12 ? v.ill : null, stress: v?.stress ?? 0 };
}

// El más viejo de los suyos que tiene cerca y sabe dónde hay agua (la matriarca): para el que no sabe (ai/utility.js).
export function elderWater(w, e, r = 10) {
  const sp = SPECIES[w.get(e, 'Species').id];
  if (!sp.herd && !sp.pack) return null;
  const id = w.get(e, 'Species').id, p = w.get(e, 'Position'), mine = w.get(e, 'Age')?.ticks ?? 0;
  let best = null, ba = mine;
  for (const o of w.query('Species', 'Position', 'Brain', 'Age')) {
    if (o === e || !kindred(w.get(o, 'Species').id, id)) continue;
    const q = w.get(o, 'Position'), a = w.get(o, 'Age').ticks, wt = w.get(o, 'Brain').water?.t;
    if (a <= ba || !wt || Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
    ba = a; best = { e: o, t: wt };
  }
  return best;
}

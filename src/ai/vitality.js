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
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { alarmFresh, mindOf } from './mind.js';

export const STEP = 20;                                   // cada cuánto se actualiza (ticks)
const DT = STEP / TICKS_PER_DAY;                          // en días

// Enfermedades. sp: quiénes la agarran. r: distancia de contagio (casillas). touch: chance por paso de agarrarla al lado
// de uno enfermo (los dos dormidos o en la madriguera: el doble). wild: chance por día de agarrarla sola (del suelo, de una
// pulga, del pasto). grow / heal: cuánto empeora / mejora por día (la mejoría depende de que coma bien y esté tranquilo).
// dmg: cuánta vida le saca por día cuando está grave (de 0,5 para arriba). imm: días que queda inmune después.
export const ILLS = {
  sarna: { name: 'sarna', sp: ['fox', 'wolf', 'bear', 'boar'], r: 1.4, touch: 0.03, wild: 0.004, grow: 0.07, heal: 0.1, dmg: 0.06, imm: 25, itch: true, hunger: 1.25,
    sev: { fox: 1.4, wolf: 1, bear: 0.7, boar: 0.8 } },
  fiebre: { name: 'tos y fiebre', sp: ['cow', 'sheep', 'goat', 'deer', 'pig', 'boar', 'chicken'], r: 2.2, touch: 0.005, wild: 0.0015, grow: 0.22, heal: 0.3, dmg: 0.22, imm: 20, cough: true, hunger: 1.1 },
  mixo: { name: 'mixomatosis', sp: ['rabbit'], r: 1.2, touch: 0.015, wild: 0.0008, grow: 0.16, heal: 0.12, dmg: 0.3, imm: 60, blind: true, hunger: 1.1 },
  infeccion: { name: 'infección', sp: null, r: 0, touch: 0, wild: 0, grow: 0.22, heal: 0.26, dmg: 0.35, imm: 6, hunger: 1.15 },
};
// Lo que no deja una pata lastimada (lo demás —mordidas, cornadas, garras, lanzas— sí).
const NO_WOUND = new Set(['hambre', 'sed', 'serpiente', 'fuego', 'vejez', 'picaduras', 'frío', 'agotamiento', 'tos y fiebre', 'sarna', 'mixomatosis', 'infección']);
const LEGS = ['trasera lejana', 'trasera', 'delantera lejana', 'delantera'];
// Quién lo lastimó, en palabras ('lobo' → 'un lobo', 'cazado' → 'un cazador').
const byWho = c => !c ? '' : /^(un|una|el|la|los|las) /.test(c) ? c : c === 'cazado' ? 'un cazador' : c === 'soldados' ? 'los soldados' : `${/a$/.test(c) && c !== 'puma' ? 'una' : 'un'} ${c}`;

export const vitalOf = (w, e) => w.get(e, 'Vital');
const wild = (w, e) => w.has(e, 'Brain') && !w.has(e, 'Person') && !w.has(e, 'Critter');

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
  if (v?.injury) k *= 1 - (run ? 0.55 : 0.42) * v.injury.sev;
  if (v?.ill) k *= 1 - 0.35 * Math.max(0, v.ill.sev - 0.2);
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
  return w.get(e, 'Sex')?.sex === 'F' && senescence(w, e) > 0.5;
}
// Lo que gasta de más el cuerpo (la sarna: el pelo que no abriga; la fiebre). Para el hambre (systems/needs.js).
export function hungerMul(w, e) {
  const v = w.get(e, 'Vital');
  return v?.ill ? 1 + (ILLS[v.ill.k].hunger - 1) * v.ill.sev * 1.5 : 1;
}
// Los viejos se cansan antes (systems/needs.js) y se curan más despacio.
export const tireMul = (w, e) => 1 + 0.5 * senescence(w, e);
export const healMul = (w, e) => (1 - 0.5 * senescence(w, e)) * (w.get(e, 'Vital')?.ill ? 0.3 : 1);
// Estrés de ahora (0..1): los nerviosos de por sí más; para la vigilancia y la huida.
export const stressOf = (w, e) => w.get(e, 'Vital')?.stress ?? 0;

function get(w, e, tick) {
  let v = w.get(e, 'Vital');
  if (!v) v = w.add(e, 'Vital', { stress: 0, chronic: 0, why: null, injury: null, ill: null, imm: {}, hpSeen: w.get(e, 'Health').hp, at: tick });
  return v;
}
const sameKindNear = (w, e, id, r) => {
  const p = w.get(e, 'Position'), out = [];
  for (const o of w.query('Species', 'Position', 'Vital', 'Brain')) {
    if (o === e || w.get(o, 'Species').id !== id) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) <= r && Math.abs(q.y - p.y) <= r && Math.hypot(q.x - p.x, q.y - p.y) <= r) out.push(o);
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

// Cada STEP ticks: el cuerpo de cada animal grande.
export function vitalitySystem(ctx) {
  const { w, tick, grid } = ctx;
  if (tick % STEP) return;
  const weatherBad = grid?.weather === 'rain' || grid?.weather === 'snow', winter = (grid?.season ?? 0) === 3;
  for (const e of [...w.query('Brain', 'Health', 'Species')]) {
    if (!wild(w, e)) continue;
    const v = get(w, e, tick), h = w.get(e, 'Health'), n = w.get(e, 'Needs'), b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, sp = SPECIES[id];
    const mind = mindOf(w, e), job = b.job?.type, ls = w.get(e, 'Livestock');
    // ---- lo lastimaron: ¿le quedó una pata mal? ----
    const drop = (v.hpSeen ?? h.hp) - h.hp;
    if (drop > h.max * 0.06 && h.hp > 0 && !NO_WOUND.has(h.cause)) {
      const f = drop / h.max;
      if (rnd(e, tick, 11) < Math.min(0.95, f * 3)) {
        const sev = clamp(f * 2.2 + (v.injury?.sev ?? 0), 0.25, 1);
        v.injury = { leg: v.injury?.leg ?? Math.floor(rnd(e, tick, 12) * 4), sev: Math.round(sev * 100) / 100, at: tick, by: h.cause ?? null };
        const p = w.get(e, 'Position'); floatText(p.x, p.y - 1.2, 'Quedó rengo', '#e0a060');
      }
      v.stress = Math.min(1, v.stress + f * 1.5); v.why = 'lo lastimaron';
    }
    v.hpSeen = h.hp;
    // ---- estrés ----
    // Cada cosa que le pasa empuja el estrés hasta un nivel (correr por su vida, mucho; ver a un cazador, bastante; pasar
    // hambre o estar solo, algo). Sube enseguida hasta ese nivel y baja despacio cuando todo se calma: en medio día
    // tranquilo se le pasa (más rápido echado y con los suyos al lado). El nervioso lo siente más.
    const fleeing = job === 'Flee' || job === 'FleeFire' || job === 'Retreat';
    let top = 0, why = null, extra = 0;
    const push = (k, w0) => { if (k > top) { top = k; why = w0; } extra += k > 0.1 ? 0.06 : 0; };
    if (fleeing) push(0.95, 'lo persiguieron');
    else if (job === 'Alert') push(0.45, 'vio a un cazador cerca');
    else if (b.aware && tick < b.aware.until) push(0.3, 'tiene a un cazador a la vista');
    if (alarmFresh(b, tick)) push(0.35, 'oyó alarmas');
    if ((n?.hunger ?? 1) < 0.25) push(0.35, 'pasa hambre');
    if ((n?.thirst ?? 1) < 0.2) push(0.35, 'pasa sed');
    if ((sp.herd || sp.pack) && !ls?.penned && (n?.social ?? 1) < 0.3) push(0.3, 'está solo, lejos de los suyos');
    if (v.ill) push(0.3 * v.ill.sev, 'está enfermo');
    if (v.injury) push(0.25 * v.injury.sev, 'le duele la pata');
    const target = Math.min(1, (top + Math.max(0, extra - 0.06)) * (0.7 + 0.6 * mind.nervous));
    if (target > v.stress) { v.stress += (target - v.stress) * 0.25; if (why) v.why = why; }
    else {
      const calm = (b.asleep || b.resting ? 1.3 : 1) * ((sp.herd || sp.pack) && (n?.social ?? 0) > 0.6 ? 1.4 : 1);
      v.stress = Math.max(target, v.stress - 0.006 * calm);
    }
    v.chronic += (v.stress - v.chronic) * DT / 2.5;          // lo que viene arrastrando los últimos días
    v.stress = Math.round(v.stress * 1000) / 1000; v.chronic = Math.round(v.chronic * 1000) / 1000;
    // ---- la pata se cura (o se infecta) ----
    const fed = (n?.cond ?? n?.hunger ?? 1) > 0.45 && (n?.hunger ?? 1) > 0.3;
    if (v.injury) {
      const rest = b.asleep || b.resting || job === 'Convalesce';
      v.injury.sev -= (fed ? 0.14 : 0.03) * (rest ? 1.8 : 1) * healMul(w, e) * DT;
      if (v.injury.sev > 0.5 && !fed && !v.ill && rnd(e, tick, 13) < 0.25 * DT) infect(w, e, 'infeccion', tick, 0.2);
      if (v.injury.sev <= 0.04) v.injury = null;
      else v.injury.sev = Math.round(v.injury.sev * 1000) / 1000;
    }
    // ---- enfermedad: empeora o se cura ----
    if (v.ill) {
      const d = ILLS[v.ill.k], resting = b.asleep || b.resting || job === 'Convalesce';
      const cond = clamp(((n?.cond ?? n?.hunger ?? 1) - 0.25) / 0.6, 0, 1) * (1 - 0.6 * v.chronic) * (1 - 0.4 * senescence(w, e));   // bien comido y tranquilo se defiende mejor
      const k = d.sev?.[id] ?? 1;
      v.ill.sev += (d.grow * k - d.heal * cond * (resting ? 1.3 : 1)) * DT;
      if (v.ill.sev <= 0) { v.imm[v.ill.k] = tick + d.imm * TICKS_PER_DAY; v.ill = null; }
      else {
        v.ill.sev = Math.round(Math.min(1, v.ill.sev) * 1000) / 1000;
        if (v.ill.sev > 0.5 && h.hp > 0) { h.hp -= h.max * d.dmg * (v.ill.sev - 0.5) * 2 * DT; if (h.hp <= 0) h.cause = d.name; }
      }
    }
    // ---- se enferma solo (del suelo, de una pulga, con frío o lluvia, flaco o estresado) ----
    else if (rnd(e, tick, 14) < DT * 2) {                       // se mira dos veces por día, más o menos
      for (const [k, d] of Object.entries(ILLS)) {
        if (!d.sp?.includes(id) || (v.imm[k] ?? 0) > tick) continue;
        const risk = d.wild * (1 + 3 * v.chronic) * (fed ? 1 : 2.5) * (1 + senescence(w, e)) * (k === 'fiebre' ? (weatherBad ? 2 : 1) * (winter ? 1.5 : 1) : 1);
        if (rnd(e, tick, 15 + k.length) < risk / (DT * 2) * DT) { infect(w, e, k, tick); break; }
      }
    }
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
      if (rnd(o, tick, 31 + e % 97) < chance) infect(w, o, v.ill.k, tick);
    }
  }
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
const EAT = ['Graze', 'Hunt', 'Track', 'EatBerries', 'Root', 'RaidHive'];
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
  const n = w.get(e, 'Needs'), safe = !(o.Flee > 0) && !(o.FleeFire > 0) && !(o.Protect > 0);
  const need = Math.max(ill, hurt * 0.85, old > 0.6 && (n?.energy ?? 1) < 0.7 ? 0.25 : 0);
  o.Convalesce = safe && need > 0.25 && (n?.hunger ?? 1) > 0.35 && (n?.thirst ?? 1) > 0.35 && tick >= (w.get(e, 'Brain').convAt ?? 0)
    ? (w.get(e, 'Brain').job?.type === 'Convalesce' ? 0.55 : 0.28 + 0.45 * need) : 0;
  if (stress > 0.5) { o.Play = 0; if (o.Investigate) o.Investigate *= 0.3; if (o.Loaf) o.Loaf *= 0.6; }   // con los nervios de punta no se echa tranquilo
  if (old > 0.4 && o.Play) o.Play = 0;
}

// Lo que dice en la ficha cuando el cuerpo pesa más que todo (ai/inner.js: thoughtE).
export function vitalThought(w, e, tick, fem) {
  const v = w.get(e, 'Vital'), job = w.get(e, 'Brain')?.job?.type, old = senescence(w, e);
  const a = (m, f) => fem ? f : m;
  if (v?.ill && v.ill.sev > 0.2) {
    const k = v.ill.k;
    if (job === 'Convalesce') return k === 'sarna' ? `Me pica todo y se me cae el pelo. Me aparto a un lugar tranquilo a rascarme.`
      : k === 'mixo' ? 'Tengo los ojos hinchados, casi no veo. Me quedo quieto en un rincón.'
      : k === 'infeccion' ? 'La herida se me infectó: tengo fiebre. Me echo lejos de los demás.'
      : `Tengo fiebre y tos, no tengo hambre. Me aparto de los demás a descansar.`;
    if (k === 'sarna') return v.ill.sev > 0.6 ? `La sarna me tiene ${a('flaco', 'flaca')} y sin fuerzas. Ya ni miedo tengo.` : 'Me pica todo. No paro de rascarme.';
    if (k === 'mixo') return 'Veo borroso, se me hinchan los ojos.';
    return v.ill.sev > 0.6 ? `Estoy muy ${a('enfermo', 'enferma')}. Casi no como.` : `No me siento bien: ${k === 'fiebre' ? 'toso y tengo fiebre' : 'tengo fiebre'}.`;
  }
  if (v?.injury && v.injury.sev > 0.25) {
    if (job === 'Convalesce') return `Me duele la pata ${LEGS[v.injury.leg]}. Me echo a descansarla donde no me vean.`;
    return v.injury.sev > 0.6 ? `Renqueo de la pata ${LEGS[v.injury.leg]}: no les puedo seguir el paso a los demás.` : `Todavía renqueo un poco${v.injury.by ? ` desde que me lastimó ${byWho(v.injury.by)}` : ''}.`;
  }
  if (v && v.stress > 0.7 && job !== 'Flee') return `Estoy con los nervios de punta: ${v.why ?? 'algo me tiene mal'}. Levanto la cabeza a cada rato.`;
  if (old > 0.5 && (job === 'Convalesce' || job === 'Loaf')) return `Estoy ${a('viejo', 'vieja')}: me canso enseguida. Descanso un rato.`;
  return '';
}

// Para la ficha: cómo está el cuerpo, en palabras.
export function vitalText(w, e, tick) {
  const v = w.get(e, 'Vital'), old = senescence(w, e), fem = w.get(e, 'Sex')?.sex === 'F', out = [];
  const a = (m, f) => fem ? f : m;
  if (v?.injury) out.push(`${a('Rengo', 'Renga')} de la pata ${LEGS[v.injury.leg]} (${Math.round(v.injury.sev * 100)}%)${v.injury.by ? `: ${a('lo', 'la')} lastimó ${byWho(v.injury.by)}` : ''}. Camina más lento y se cura de a poco si come bien.`);
  if (v?.ill) {
    const d = ILLS[v.ill.k], days = Math.max(0, Math.floor((tick - v.ill.at) / TICKS_PER_DAY));
    out.push(`${a('Enfermo', 'Enferma')} de ${d.name} (${Math.round(v.ill.sev * 100)}%) hace ${days === 0 ? 'menos de un día' : days === 1 ? '1 día' : `${days} días`}${d.itch ? ': le pica, se rasca y se le cae el pelo' : d.blind ? ': los ojos hinchados, ve poco' : d.cough ? ': tose, tiene fiebre' : ''}. Come poco, se aparta de los suyos y descansa.`);
  }
  const imm = Object.entries(v?.imm ?? {}).filter(([, t]) => t > tick).map(([k]) => ILLS[k].name);
  if (imm.length) out.push(`Ya tuvo ${imm.join(' y ')}: por un tiempo no se le pega.`);
  if (v && v.chronic > 0.5) out.push(`Viene muy ${a('estresado', 'estresada')} estos días (${v.why ?? 'muchos sustos'}): no entra en celo, vigila más y come menos.`);
  if (old > 0.05) out.push(old > 0.6 ? `Muy ${a('viejo', 'vieja')}: camina lento, ve y oye menos, se cansa enseguida${fem ? ' y ya no cría' : ''}. Sabe mucho: los suyos ${a('lo', 'la')} siguen al agua cuando no saben dónde hay.` : `Se está poniendo ${a('viejo', 'vieja')}: un poco más lento y se cansa antes.`);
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
    if (o === e || w.get(o, 'Species').id !== id) continue;
    const q = w.get(o, 'Position'), a = w.get(o, 'Age').ticks, wt = w.get(o, 'Brain').water?.t;
    if (a <= ba || !wt || Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
    ba = a; best = { e: o, t: wt };
  }
  return best;
}

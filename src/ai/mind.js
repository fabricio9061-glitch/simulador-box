// Mente propia de cada animal: nadie es igual a otro ni hace siempre lo mismo.
// · Carácter heredable (genes): valiente o miedoso, curioso u hogareño, nervioso o tranquilo, sociable o solitario,
//   inquieto o perezoso. Cambia cuándo huye, cuánto se aleja, cada cuánto levanta la cabeza a vigilar...
// · Sentidos: ve hacia donde mira (las presas casi todo alrededor, los cazadores al frente); pastando con la cabeza gacha
//   ve poco, salvo cuando la levanta a vigilar; de noche, los que viven de día ven menos. Oye lo que hace ruido: correr o
//   pelear se oye de lejos; el que acecha pisando despacio, recién de cerca. Lo que ya vio lo sigue teniendo presente un
//   rato aunque se le pierda de vista.
// · Alarmas: el que descubre un peligro grita o golpea el suelo; lo oyen los de cualquier especie, que se ponen alerta y
//   miran hacia ahí (los de su manada que están al lado salen corriendo con él: así arranca una estampida).
// · Memoria: recuerda dónde vio un peligro o lo atacaron, dónde comió bien y dónde tomó agua. Con los días se le borra.
//   Las crías aprenden de la madre (nacen sabiendo lo que ella sabe, un poco más borroso).
// · Caprichos: unas ganas propias que cambian de a poco (hoy pasea más, mañana se echa a rumiar).
import { scareK } from './lived.js?v=923';
import { teachWays } from './craft.js';
import { SPECIES } from '../data/species.js';
import { SNAKES } from '../data/snake-kinds.js?v=923';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { floatText } from '../core/fx.js';
import { TRAITS } from '../systems/genetics.js';
import { lifeStage } from '../entities/spawn.js';
import { alarmClass, callFor } from './inner.js';
import { senseMul, stressOf } from './vitality.js';
import { kindred } from '../data/cerdoli.js';
import { coverECS, inView } from '../world/view.js';
import { shookAt } from './shook.js?v=923';

// El tick y si es de noche, para los sentidos (los pone la IA al empezar cada tick).
let now = 0, night = false;
export const setNow = (tick, isNight) => { now = tick; night = !!isNight; };
export const tickNow = () => now;

// ---- carácter ----
const NEUTRAL = { bold: 0.5, curious: 0.5, nervous: 0.5, social: 0.5, active: 0.5 };
// El carácter de un animal (los de partidas viejas reciben uno fijo, sacado de su número).
export function mindOf(w, e, born = false) {                            // born: sin lo que le presta un susurro por un día (world/whisper.js)
  const g = w.get(e, 'Genes');
  if (!g) return NEUTRAL;
  if (!g.mind) {
    const m = {};
    TRAITS.forEach((k, i) => { m[k] = Math.round(clamp(0.5 + (hash(e, i, 4242) + hash(e, i, 4243) + hash(e, i, 4244) - 1.5) * 0.36, 0.03, 0.97) * 100) / 100; });
    g.mind = m;
  }
  if (g.sway && !born) return { ...g.mind, bold: clamp(g.mind.bold + g.sway[0], 0.03, 0.97), nervous: clamp(g.mind.nervous + g.sway[1], 0.03, 0.97) };
  return g.mind;
}
const WORDS = {
  bold: [['miedoso', 'miedosa'], ['valiente', 'valiente']],
  curious: [['hogareño', 'hogareña'], ['curioso', 'curiosa']],
  nervous: [['tranquilo', 'tranquila'], ['nervioso', 'nerviosa']],
  social: [['solitario', 'solitaria'], ['sociable', 'sociable']],
  active: [['perezoso', 'perezosa'], ['inquieto', 'inquieta']],
};
// Los rasgos que más se le notan, en palabras ("muy valiente", "curiosa"...).
export function traitWords(mind, female, max = 3) {
  return TRAITS.map(k => [k, (mind[k] ?? 0.5) - 0.5]).filter(([, d]) => Math.abs(d) >= 0.12)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, max)
    .map(([k, d]) => (Math.abs(d) >= 0.28 ? 'muy ' : '') + WORDS[k][d > 0 ? 1 : 0][female ? 1 : 0]);
}

// Qué tan atento vive cada especie (la gallina, el conejo y el ciervo levantan la cabeza mucho más que la vaca o el oso);
// el carácter lo mueve para un lado o para el otro.
const VIGIL = { socavon: 0.3, encono: 0.3, raigon: 0.3, amasijo: 0.3, engendro: 0.3, lobizon: 0.8, aracne: 0.6, sobek: 0.3, atomo: 0.3, bigfoot: 0.7, coloso: 0.2, lion: 0.25, gorilla: 0.4, dog: 0.5, cat: 0.6, meerkat: 0.95, otter: 0.7, aardvark: 0.6, ratel: 0.2, cow: 0.25, sheep: 0.5, chicken: 0.8, wolf: 0.4, fox: 0.7, rabbit: 1, mouse: 1, snake: 0.3, viper: 0.2, cobra: 0.5, boa: 0.2, deer: 0.9, moose: 0.5, unicorn: 0.6, goat: 0.6, boar: 0.5, pig: 0.3, cerdoli: 0.4, elephant: 0.3, bear: 0.2 };
export const vigilance = (w, e) => clamp((VIGIL[w.get(e, 'Species').id] ?? 0.5) + (mindOf(w, e).nervous - 0.5) * 0.6 + stressOf(w, e) * 0.45, 0, 1);   // con los nervios de punta, levanta más la cabeza (y come menos)

// ---- sentidos ----
const PREY_FOV = 2.6, HUNTER_FOV = 1.75;                     // medio ángulo de vista: ~300° las presas, ~200° los cazadores
export const hunter = sp => !!sp.prey;
export const fovOf = (sp, job) => (sp.fov ?? (hunter(sp) ? HUNTER_FOV : PREY_FOV)) + (job?.scan || job?.type === 'Alert' ? 0.45 : 0);
// Hacia dónde mira: hacia donde camina; quieto, hacia el lado que muestra el dibujo.
export function heading(w, e) {
  const m = w.get(e, 'Mover'), f = w.get(e, 'Position').face ?? 1;
  const a = m?.hd;
  return a == null || Math.cos(a) * f < -0.2 ? (f > 0 ? 0 : Math.PI) : a;
}
// Qué tan lejos se oye a alguien (en casillas): correr y pelear se oye de lejos; acechar o estar quieto, casi nada.
export function noiseOf(w, o) {
  const sp = SPECIES[w.get(o, 'Species').id], m = w.get(o, 'Mover'), b = w.get(o, 'Brain');
  if (b?.asleep) return 0.3;
  const job = b?.job, moving = m?.path.length > 0;
  let r = moving ? (m.run ? 7 : 2.4) : 0.6;
  if (job?.type === 'Rut' || job?.type === 'Protect' || job?.type === 'Charge' || job?.type === 'Frenzy' || job?.type === 'Threaten' || job?.label === '¡Atacando!') r = 8;   // una pelea
  if (sp.stealth) r *= 0.35;
  else if (job?.type === 'Hunt' && !m?.run) r *= 0.5;                  // acecha: pisa despacio
  else if (m?.sneak && !m.run) r *= 0.4;                               // el cazador agachado, pisando con cuidado
  return r * (0.55 + 0.45 * Math.min(1.4, sp.heft ?? sp.scale ?? 1));
}
// Hasta dónde oye un ruido (por defecto, un animal mediano corriendo). Dormido, mucho menos.
export function hearRange(w, e, noise = 7, mind = mindOf(w, e)) {
  const sp = SPECIES[w.get(e, 'Species').id], hear = (sp.hearing ?? 1) * (0.85 + 0.3 * mind.nervous);
  const k = w.has(e, 'Vital') ? senseMul(w, e) : 1;                    // el viejo oye menos
  return (w.get(e, 'Brain').asleep ? Math.max(noise, 1.2) * hear * (sp.alert ?? 0.5) * 1.4 : noise * hear) * k;
}
// Qué tan lejos ve ahora (casillas), según lo que está haciendo, la hora y su carácter.
export function sightOf(w, e, mind = mindOf(w, e)) {
  const sp = SPECIES[w.get(e, 'Species').id], job = w.get(e, 'Brain').job, m = w.get(e, 'Mover');
  let r = sp.sight * (0.85 + 0.3 * mind.nervous);
  if (job?.type === 'Graze' || job?.type === 'Grub' || job?.type === 'Drink' || job?.type === 'EatBerries') r *= job.scan ? 1.1 : job.ok && !m?.path.length ? 0.55 : 0.9;   // con la cabeza gacha
  else if (job?.type === 'Alert') r *= 1.15;
  else if (job?.type === 'Sentinel') r *= job.pz > 1 ? 1.7 : 1.35;      // el centinela: parado y, si puede, arriba de un termitero
  else if (m?.path.length) r *= 0.9;
  if (night && !sp.nocturnal) r *= 0.7;
  if (w.get(e, 'Health')?.scar) r *= 1 - 0.4 * w.get(e, 'Health').scar;    // se salvó de la radiación, pero le quedaron cataratas
  return w.has(e, 'Vital') ? r * senseMul(w, e) : r;                  // el viejo ve menos; el conejo con mixomatosis, casi nada
}
// ¿e se da cuenta de o (a distancia d)? 0: no; 1: lo ve; 2: lo oye.
export function perceives(w, e, o, d, q = w.get(o, 'Position'), sightOnly = false) {
  const sp = SPECIES[w.get(e, 'Species').id], b = w.get(e, 'Brain'), mind = mindOf(w, e);
  if (b.asleep) return !sightOnly && d <= hearRange(w, e, noiseOf(w, o), mind) ? 2 : 0;   // dormido: solo oye, y de cerca
  if (!sightOnly && d <= hearRange(w, e, noiseOf(w, o), mind)) return 2;
  const osp = SPECIES[w.get(o, 'Species').id], oj = w.get(o, 'Brain')?.job;
  // la serpiente entre el pasto se ve recién de cerca (pero con la cabeza gacha, mirando el suelo, se la ve igual)
  let r = osp.stealth ? sp.sight * (0.85 + 0.3 * mind.nervous) * osp.stealth * (night && !sp.nocturnal ? 0.7 : 1) : sightOf(w, e, mind);
  if (!osp.stealth && oj?.type === 'Hunt' && !w.get(o, 'Mover')?.run) r *= 0.8;   // agazapado
  else if (w.get(o, 'Mover')?.sneak && !w.get(o, 'Mover').run) r *= 0.7 - 0.2 * (w.get(o, 'Skills')?.hunt ?? 0);   // cazador agachado entre el pasto (el que sabe, se ve menos)
  if (w.get(o, 'Brain')?.buried) r *= 0.12; else if (w.get(o, 'Brain')?.perched != null) r *= 0.5;   // la víbora bajo la arena, la boa en su rama (ai/snakes.js)
  if (d > r) return 0;
  if (d < 1.3) return 1;                                                // pegado: se da cuenta igual
  const p = w.get(e, 'Position');
  let diff = Math.abs(Math.atan2(q.y - p.y, q.x - p.x) - heading(w, e)) % (2 * Math.PI);
  if (diff > Math.PI) diff = 2 * Math.PI - diff;
  return diff <= fovOf(sp, b.job) && inView(coverECS(w, e, o, p, q), d, r) ? 1 : 0;   // y que no haya nada en el medio (world/view.js)
}

// A qué distancia sale corriendo de un peligro que ve: el valiente lo deja acercarse más (lo mira, listo para huir).
export function fleeDistance(w, e) {
  const sp = SPECIES[w.get(e, 'Species').id], mind = mindOf(w, e), hp = w.get(e, 'Health');
  const young = w.has(e, 'Age') && lifeStage(w, e) === 'young';
  const v = w.get(e, 'Vital'), mangy = v?.ill?.k === 'sarna' && v.ill.sev > 0.55;   // nervioso: huye antes; la sarna grave le quita el miedo
  return Math.max(2.5, sp.sight * (0.5 + 0.45 * (1 - mind.bold)) * (young ? 1.2 : 1) * (hp && hp.hp < hp.max * 0.6 ? 1.25 : 1) * (1 + 0.35 * (v?.stress ?? 0)) * (mangy ? 0.5 : 1) * scareK(w.get(e, 'Brain')));
}
// ¿Viene a la carrera? (un cazador lanzado o cualquiera que corre hacia él)
export function charging(w, o, e) {
  const m = w.get(o, 'Mover');
  if (!m?.run || !m.path.length) return false;
  const p = w.get(e, 'Position'), q = w.get(o, 'Position');
  return (m.vx ?? 0) * (p.x - q.x) + (m.vy ?? 0) * (p.y - q.y) > 0;
}

// ---- alarmas ----
const CALL = {
  bigfoot: ['¡GRUAAA!', 12], gorilla: ['¡Uogh!', 14], coloso: ['¡GRUOOOGH!', 22], atomo: ['¡SKRAAARK!', 22], sobek: ['¡GRRROOOM!', 22], socavon: ['¡BRRRUM!', 20], encono: ['¡MUUAAARGH!', 20], raigon: ['¡KROOOAK!', 20], amasijo: ['¡UUUOOOOMM!', 20], engendro: ['¡GRAAAH!', 20], lobizon: ['¡GRRRAAU!', 20], aracne: ['¡KRRRSSS!', 18],
  chicken: ['¡Coo-co-co-có!', 9], deer: ['¡Fff!', 9], moose: ['¡Bruuf!', 10], unicorn: ['¡Hrronk!', 14], goat: ['¡Beee!', 8], sheep: ['¡Beee!', 7], cow: ['¡Muuu!', 8], elephant: ['¡Pruuuh!', 16],
  rabbit: ['¡Pum, pum!', 4.5], boar: ['¡Grrr-oinc!', 7], pig: ['¡Oinc, oinc!', 6], cerdoli: ['¡Grrr-oinc!', 7], mouse: ['¡Iii!', 3],                // el conejo golpea el suelo con las patas
};
export const alarmFresh = (b, tick, max = 80) => b?.alarm && tick - b.alarm.at < max ? b.alarm : null;
// Cuánto le dura el susto de haber visto u oído él mismo un ave de presa (en ticks: 150 son una hora). Los ratones de
// verdad se quedan duros unos minutos y siguen: si pasó volando o ululó lejos, poco; si se le vino encima o se posó
// cerca, un rato más. El miedoso, más; el valiente, menos. (Los otros avisos duran lo de siempre.)
const SAW_HOLD = { loom: 40, land: 45, hoot: 20, pass: 18 };
export const alarmNow = (w, e, b, tick) => {
  const al = alarmFresh(b, tick);
  return al?.saw && SAW_HOLD[al.saw] && tick - al.at >= SAW_HOLD[al.saw] * (0.6 + 0.8 * mindOf(w, e).nervous) ? null : al;
};
// ¿Ese cazador es peligroso para esa especie? (si no se sabe quién era, por las dudas sí)
const dangerFor = (kind, id) => !kind || !SPECIES[kind] || !!(SPECIES[kind]?.prey?.includes(id) || SPECIES[kind]?.preyYoung?.includes(id) || SPECIES[kind]?.hungryPrey?.includes(id) || SPECIES[id]?.fears?.includes(kind));
// e descubrió un peligro en (sx, sy): avisa. Lo oyen los animales de cualquier especie (no los cazadores).
export function raiseAlarm(ctx, e, sx, sy, kind) {
  const { w, tick } = ctx, id = w.get(e, 'Species').id, cls = alarmClass(kind), c = callFor(id, cls) ?? CALL[id];   // un grito distinto según quién viene
  if (!c) return;
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  if (tick < (b.alarmAt ?? 0)) return;
  b.alarmAt = tick + 30;
  if (tick >= (b.callAt ?? 0)) { floatText(p.x, p.y - 1.1, c[0], '#ffd98a'); b.callAt = tick + 260; }
  const R = c[1] * (w.has(e, 'Age') && lifeStage(w, e) === 'young' ? 0.6 : 1);
  alertAnimals(w, tick, p.x, p.y, R, sx, sy, kind, id, e);
}
// Las alarmas que sonaron hace poco (de animales grandes y de criaturas chicas): las oyen todos los que están cerca.
export const alarms = [];
// Una alarma en (x, y) que se oye a R casillas, por un peligro en (sx, sy) (kind: quién era); by: la especie que avisó.
// La oyen los animales grandes (no los cazadores) y queda anotada para las criaturas chicas.
export function alertAnimals(w, tick, x, y, R, sx, sy, kind, id, e = null) {
  const cls = alarmClass(kind);
  alarms.push({ x, y, R, sx, sy, k: kind, by: id, at: tick, cls });
  while (alarms.length && (tick - alarms[0].at > 20 || alarms[0].at > tick)) alarms.shift();
  for (const o of w.query('Brain', 'Position', 'Species')) {
    if (o === e || w.has(o, 'Person') || !w.has(o, 'Health')) continue;
    const q = w.get(o, 'Position'), d = Math.hypot(q.x - x, q.y - y);
    if (d > R) continue;
    const ob = w.get(o, 'Brain'), oid = w.get(o, 'Species').id, osp = SPECIES[oid];
    if (hunter(osp) || !dangerFor(kind, oid) || (ob.asleep && d > R * 0.6) || alarmFresh(ob, tick, 20)) continue;   // a la oveja no le importa el zorro
    const same = kindred(oid, id);
    ob.alarm = { x: Math.round(sx * 10) / 10, y: Math.round(sy * 10) / 10, at: tick, k: kind, by: id, cls, panic: same && d <= 5 };
    ob.nextThink = Math.min(ob.nextThink ?? tick, tick + 2 + Math.floor((1 - mindOf(w, o).nervous) * 8));   // reacciona enseguida (el nervioso antes)
    remember(ob, 'danger', sx, sy, tick, same ? 0.3 : 0.2, kind);
  }
}

// Un ratón o un conejo vio u oyó por su cuenta a un ave de presa de las que no son animales grandes (el búho: ver
// world/critters.js). Como los de verdad: la sombra que se agranda encima lo hace reaccionar enseguida (a la cueva si la
// tiene a un paso; si no, se queda duro); el ulular o un búho que se posa cerca lo ponen alerta (el miedoso se acerca a
// su cueva). how: 'loom' (se le viene encima), 'land' (lo vio llegar y posarse), 'hoot' (lo oyó cantar).
// Se da cuenta según dónde tenía la cabeza (comiendo, gacha) y su carácter; si se dio cuenta, queda avisado y se acuerda
// del lugar (ahí come con más cuidado unos días). Qué hace lo decide su cabeza (ai/utility.js). roll: un número al azar
// de 0 a 1. Devuelve si se dio cuenta.
const SKY = { loom: 0.6, land: 0.3, hoot: 0.45, pass: 0.3 };   // pass: lo vio pasar volando bajo
export const sawText = al => al.saw === 'hoot' ? `oyó ulular ${aName(al.k)}` : al.saw === 'land' ? `vio ${aName(al.k)} posarse cerca` : al.saw === 'pass' ? `vio ${aName(al.k)} pasar volando bajo` : `se le venía encima ${aName(al.k)}`;
export function sensedRaptor(w, e, x, y, tick, kind, how, roll) {
  const b = w.get(e, 'Brain');
  if (!b || b.asleep || b.inDen || (b.alarm?.saw && tick - b.alarm.at < 20)) return false;
  const job = b.job?.type, head = job === 'Graze' || job === 'Hoard' ? 0.65 : job === 'Alert' ? 1.4 : 1;   // comiendo ve menos el cielo; alerta, más
  if (roll >= SKY[how] * head * (0.55 + 0.6 * vigilance(w, e))) return false;
  const p = w.get(e, 'Position'), loom = how === 'loom';
  b.alarm = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, at: tick, k: kind, by: kind, cls: alarmClass(kind), panic: loom, saw: how };
  b.nextThink = loom ? tick : Math.min(b.nextThink ?? tick, tick + 2 + Math.floor((1 - mindOf(w, e).nervous) * 8));   // la sombra encima: ya
  remember(b, 'danger', loom ? p.x : x, loom ? p.y : y, tick, loom ? 0.7 : how === 'land' ? 0.3 : 0.2, kind);
  return true;
}

// ---- memoria ----
const KEEP = { danger: 4, food: 5, water: 3, smell: 4 }, FADE = { danger: 3 * TICKS_PER_DAY, food: 4 * TICKS_PER_DAY, water: 10 * TICKS_PER_DAY, smell: TICKS_PER_DAY };   // smell: lo que olió (ai/smell.js)
export const strength = (m, kind, t = now) => m.w * Math.exp(-(t - m.at) / (FADE[kind] * Math.min(4, m.n ?? 1)));   // lo que le pasó varias veces en el mismo lugar no se le olvida
// Ver al mismo cazador mientras pasa o seguir comiendo ahí cuenta una vez. La pausa se mide desde el último aviso.
const EPISODE_GAP = 120;
// seen reúne sólo a los que pudo distinguir en este encuentro. Alternar la mirada
// entre dos lobos suma dos peligros. Un ruido o una alarma no identifica a un tercero.
export function remember(b, kind, x, y, at, w = 1, k = null, source = null) {
  const list = ((b.mem ??= {})[kind] ??= []), xi = Math.round(x), yi = Math.round(y);
  const old = list.find(m => Math.abs(m.x - xi) <= 3 && Math.abs(m.y - yi) <= 3);
  if (old) {
    const recent = kind !== 'smell' && at - old.at < EPISODE_GAP;
    let same = recent && (!k || !old.k || k === old.k);
    if (!recent && old.seen) delete old.seen;
    if (source != null && kind === 'danger') {
      if (old.seen) same = old.seen.includes(source);
      if (!old.seen || !same) (old.seen ??= []).push(source);
    }
    const s = strength(old, kind, at);
    old.w = Math.round(Math.min(3, same ? Math.max(s, w) : s + w) * 100) / 100;
    old.at = at; old.x = xi; old.y = yi;
    if (k) old.k = k;
    if (!same && w >= 0.3) old.n = Math.min(9, (old.n ?? 1) + 1);
    return;
  }
  list.push({ x: xi, y: yi, at, w: Math.round(w * 100) / 100, ...(k ? { k } : {}), ...(kind === 'danger' && source != null ? { seen: [source] } : {}) });
  if (list.length > KEEP[kind]) { let wi = 0; list.forEach((m, i) => { if (strength(m, kind, at) < strength(list[wi], kind, at)) wi = i; }); list.splice(wi, 1); }
}
export function forget(b, kind, x, y) {
  const list = b.mem?.[kind];
  if (list) b.mem[kind] = list.filter(m => Math.abs(m.x - x) > 3 || Math.abs(m.y - y) > 3);
}
// Borra lo que ya casi no recuerda.
export function tidyMemory(b, t = now) {
  for (const kind of Object.keys(b.mem ?? {})) b.mem[kind] = b.mem[kind].filter(m => strength(m, kind, t) > 0.06);
}
// Cuánto miedo le da un lugar (lo que recuerda de peligros cerca).
export function dangerAt(b, x, y, t = now) {
  let s = b.shook ? shookAt(b, x, y, t) : 0;                            // y más todavía donde acaba de dejar a uno (ai/shook.js)
  for (const m of b.mem?.danger ?? []) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < 7) s += strength(m, 'danger', t) * (1 - d / 7);
  }
  return s;
}
// ¿Recién hubo ahí algo que lo asustó? El que se escapó no vuelve enseguida a trabajar al lado: espera un rato o hace otra cosa. El valiente se arrima más y antes.
// (Volvían derecho al mismo tronco y salían corriendo de nuevo: en la isla 777, 26 de 29 veces; v894.)
// Con `from`, mira también el camino: si la fiera quedó en el medio, pasar por al lado es volver a correr (con un oso echado entre uno y su árbol, salían nueve veces seguidas).
// Si quedó a sus espaldas no cuenta: yendo para allá se aleja.
export function stillHot(b, mind, x, y, t = now, from = null) {
  const r = 9 - 5 * mind.bold, wait = 300 - 200 * mind.bold;
  return (b.mem?.danger ?? []).some(m => {
    if (t - m.at >= wait) return false;
    if (Math.hypot(m.x - x, m.y - y) < r) return true;
    if (!from) return false;
    const dx = x - from[0], dy = y - from[1], k = ((m.x - from[0]) * dx + (m.y - from[1]) * dy) / (dx * dx + dy * dy || 1);
    return k > 0 && k < 1 && Math.hypot(from[0] + dx * k - m.x, from[1] + dy * k - m.y) < r;
  });
}
// El lugar de ese tipo que mejor recuerda (más fresco y más cerca), a menos de maxD casillas.
export function bestMemory(b, kind, x, y, maxD = 40, t = now) {
  let best = null, bs = 0.08;
  for (const m of b.mem?.[kind] ?? []) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d > maxD) continue;
    const s = strength(m, kind, t) / (1 + d / 15) - (kind === 'danger' ? 0 : dangerAt(b, m.x, m.y, t) * 0.25);
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}
// La cría nace sabiendo lo que sabe la madre (un poco más borroso).
export function teachYoung(mb, cb, tick) {
  teachWays(cb, mb);                                                    // las mañas de la madre para cazar y escapar (ai/craft.js)
  if (!mb?.mem) return;
  cb.mem = {};
  for (const kind of ['water', 'food', 'danger'])
    for (const m of mb.mem[kind] ?? []) { const s = strength(m, kind, tick) * (kind === 'danger' ? 0.5 : 0.7); if (s > 0.1) remember(cb, kind, m.x, m.y, tick, s, m.k); }
  if (mb.home) cb.home = [...mb.home];
}
// Resumen para la ficha.
export function memorySummary(b, t = now) {
  const n = kind => (b.mem?.[kind] ?? []).filter(m => strength(m, kind, t) > 0.1);
  const d = n('danger'), f = n('food'), wa = n('water'), out = [];
  if (d.length) {
    const who = [...new Set(d.map(m => m.k).filter(Boolean))].map(k => SPECIES[k]?.name.toLowerCase() ?? OTHER[k] ?? k).slice(0, 3);
    out.push(`${d.length} ${d.length === 1 ? 'lugar peligroso' : 'lugares peligrosos'}${who.length ? ` (${who.join(', ')})` : ''}`);
  }
  if (f.length) out.push(`${f.length} con comida`);
  if (wa.length) out.push(`${wa.length} ${wa.length === 1 ? 'aguada' : 'aguadas'}`);
  const sm = n('smell');
  if (sm.length) out.push(`${sm.length} ${sm.length === 1 ? 'olor' : 'olores'}`);
  return out;
}

// ---- caprichos ----
// Ganas propias que cambian de a poco (en medio día, más o menos). Valor de -1 a 1, siempre igual para el mismo
// animal en el mismo momento (al cargar la partida sigue igual).
const KEYS = new Map();
const keyOf = s => { let h = KEYS.get(s); if (h == null) { h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0; KEYS.set(s, h); } return h; };
export function whim(e, job, tick) {
  const k = keyOf(job), T = 1200 + Math.floor(hash(e, k, 5) * 1800);
  const u = tick / T + hash(e, k, 9) * 7, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f);
  return (hash(e, i, k) * (1 - s) + hash(e, i + 1, k) * s) * 2 - 1;
}
// Mueve un poco los puntajes de lo que tiene ganas de hacer: lo urgente casi nada, lo demás bastante.
export function applyWhims(scores, e, tick, rng) {
  for (const k of Object.keys(scores)) {
    const s = scores[k];
    if (!(s > 0)) continue;
    const amp = s >= 1.5 ? 0.03 : 0.22;
    scores[k] = s * (1 + amp * whim(e, k, tick) + (rng() - 0.5) * 0.06);
  }
}

// Artículo y nombre de una especie ("un lobo", "una serpiente").
const FEM = new Set(['fairy', 'isoca', 'worm', 'meerkat', 'otter', 'fly', 'dragonfly', 'nymph', 'butterfly', 'bee', 'ant', 'termite', 'spider', 'maggot', 'wriggler', 'caterpillar', 'seal', 'leopard', 'seaotter', 'clam', ...SNAKES, 'cow', 'sheep', 'chicken', 'goat', 'frog', 'turtle', 'tortoise', 'swallow', 'whale', 'orca', 'heron', 'piranha']);   // vaca, oveja, gallina, cabra, serpiente, rana...
// Las criaturas chicas (patos, monos, ranas...) no están en SPECIES: sus nombres.
export const OTHER = { camazotz: 'Camazotz', dragon: 'dragón', orca: 'orca', seal: 'foca', leopard: 'foca leopardo', seaotter: 'nutria marina', kraken: 'Kraken', axolotl: 'ajolote', octopus: 'pulpo', urchin: 'erizo de mar', coral: 'coral', clam: 'almeja', penguin: 'pingüino', polar: 'oso polar', parrot: 'loro', toucan: 'tucán', sloth: 'perezoso', piranha: 'piraña', heron: 'garza', caiman: 'cocodrilo', duck: 'pato', frog: 'rana', scorpion: 'escorpión', chameleon: 'camaleón', lizard: 'lagartija', fairy: 'hada', squirrel: 'ardilla', hedgehog: 'erizo africano', mole: 'topo de nariz estrellada', crab: 'cangrejo', turtle: 'tortuga marina', tortoise: 'tortuga de tierra', monkey: 'mono', swallow: 'golondrina', owl: 'búho', eagle: 'águila', vulture: 'buitre', jaguar: 'jaguar', shark: 'tiburón', whale: 'ballena', krill: 'krill', bat: 'murciélago', anteater: 'oso hormiguero', boat: 'bote', fly: 'mosca', butterfly: 'mariposa', bee: 'abeja', hopper: 'saltamontes', cricket: 'grillo', ant: 'hormiga', termite: 'termita', spider: 'araña', maggot: 'larva', caterpillar: 'oruga', dragonfly: 'libélula', nymph: 'cría de libélula', isoca: 'isoca', worm: 'lombriz', torito: 'bicho torito' };
export const aName = id => id === 'human' ? 'un aldeano' : id === 'bigfoot' ? 'Pie Grande' : `${FEM.has(id) ? 'una' : 'un'} ${SPECIES[id]?.name.toLowerCase() ?? OTHER[id] ?? 'animal'}`;
export const RUMINANT = new Set(['cow', 'sheep', 'goat', 'deer', 'moose']);

// Cómo crece cada raza: los saberes, las etapas y quien la guía. Vale para las cuatro; acá está lo común y en LORE, STAGES y LEAD lo de cada una.
// · Un saber lo tiene cada uno en su cabeza (Brain.lore), no el pueblo. Lo descubre quien lo practica: cuanto más lo hizo y más curioso es, más cerca está
//   (Brain.tried). Después lo enseña: caminando al lado de otro (TeachLore, ai/jobs/lore-jobs.js), o a todos juntos en la ronda de la noche.
// · Si se muere el último que lo sabía, se pierde y hay que volver a descubrirlo, salvo que esté tallado. Pasa de verdad: en los grupos chicos se van perdiendo
//   saberes porque quedan pocos de quien aprender (Henrich, 2004, sobre Tasmania: henrich.fas.harvard.edu/resource/pdf-69).
// · A quién siguen lo decide cada adulto: la gente se arrima al que más sabe y mejor hace las cosas (el prestigio, en el mismo trabajo), y también al que quiere.
//   Quien guía elige la obra que sigue. (v.leader es de los pueblos de la gente; acá es v.head.)
import { wary } from './life.js?v=890';
import { esteem } from './renown.js?v=890';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { opinion, bond } from './social.js';
import { due, picks, seated, strongest, turnOf } from './polity.js?v=890';
import { childrenOf } from './family.js';
import { wantsRule } from './own-call.js?v=890';

// by: haciendo qué se descubre; need: qué hay que saber antes; ease: cuánto cuesta (más alto, más fácil); does: para qué sirve; tip: lo que se le ocurre.
export const LORE = {
  dwarf: {
    arch: { name: 'el arco de piedra', by: ['Mason', 'Delve'], need: [], ease: 1, does: 'agrandan las casas y pueden abrir la ciudad hacia abajo', tip: 'Dos piedras que se caen una contra la otra no se caen.' },
    stair: { name: 'la escalera honda', by: ['Delve'], need: [], ease: 0.8, does: 'las galerías llevan la mitad de los puntales y dan más mineral', tip: 'Si bajo dando vueltas, la roca se sostiene sola.' },
    bellows: { name: 'el fuelle doble', by: ['Smith'], need: [], ease: 3.4, does: 'la fragua calienta más: los picos salen más duros y las obras, más finas', tip: 'Un fuelle sopla mientras el otro toma aire. ¡El fuego no descansa!' },
    channel: { name: 'el canal de abajo', by: ['Cellar', 'Delve'], need: ['stair'], ease: 1.1, does: 'el agua llega a la ciudad y las setas dan más', tip: 'El agua también quiere bajar. Solo hay que mostrarle por dónde.' },
    vault: { name: 'la gran bóveda', by: ['Mason', 'Delve'], need: ['arch', 'channel'], ease: 0.7, does: 'pueden abrir un salón enorme bajo la tierra', tip: 'Un arco que gira sobre sí mismo aguanta una montaña.' },
    runes: { name: 'las runas que alumbran', by: ['Smith', 'Carve', 'Mason'], need: ['bellows', 'vault'], ease: 1.3, does: 'la ciudad de abajo tiene su propia luz', tip: 'Oro molido adentro del tallado: de noche no se apaga.' },
  },
  orc: {
    point: { name: 'la punta atada', by: ['Whittle', 'HuntGame'], need: [], ease: 13, does: 'las lanzas pegan más y duran el doble', tip: 'Si la ato mojada y se seca, no la saca nadie.' },
    smoke: { name: 'el humo lento', by: ['Roast', 'WarDrum'], need: [], ease: 14, does: 'pueden ahumar la carne, y ya no se echa a perder', tip: 'La que quedó arriba del humo no se pudrió. Y está rica.' },
    frame: { name: 'las costillas que sostienen', by: ['Pitch', 'Whittle'], need: [], ease: 3, does: 'arman toldos mucho más grandes', tip: 'La bestia se tenía parada con esto. Un toldo, también.' },
    signal: { name: 'el tambor que habla', by: ['WarDrum', 'Scout'], need: [], ease: 11, does: 'encuentran antes dónde hay caza, y ven más lejos', tip: 'Dos golpes, vengan. Tres, hay carne.' },
    wheel: { name: 'la rueda', by: ['Pitch', 'Decamp'], need: ['frame'], ease: 3.2, does: 'cargan todo en carros y se mudan en la mitad del tiempo', tip: 'El tronco rodaba solo. ¿Y si le corto una rodaja?' },
    wagon: { name: 'el gran carro', by: ['Pitch', 'WarDrum', 'SmokeMeat'], need: ['wheel', 'signal'], ease: 3.4, does: 'el campamento entero entra arriba de un solo carro', tip: '¿Para qué desarmar? Que ande todo junto.' },
  },
  elf: {
    graft: { name: 'el injerto', by: ['GuideBranch', 'OwnTree', 'Nurture'], need: [], ease: 14, does: 'las casas crecen un piso más y pueden vivir arriba de un árbol', tip: 'Dos ramas que se rozan mucho terminan siendo una sola.' },
    fog: { name: 'la red del rocío', by: ['Nurture'], need: [], ease: 12, does: 'juntan el agua del aire en un manantial propio', tip: 'La telaraña amanece llena de agua, y nadie la cargó.' },
    balm: { name: 'el bálsamo de resina', by: ['HealBeast', 'Resprout', 'OwnTree'], need: [], ease: 16, does: 'curan más con la mitad de las hierbas', tip: 'El árbol se tapa solo las heridas. ¿Y si me presta un poco?' },
    bridge: { name: 'el puente vivo', by: ['GuideBranch', 'Nurture', 'OwnTree'], need: ['graft'], ease: 13, does: 'unen un árbol con otro por arriba', tip: 'Si la raíz cruza hasta el otro lado, yo también.' },
    roots: { name: 'la voz de las raíces', by: ['Resprout', 'OwnTree', 'Nurture'], need: ['fog'], ease: 11, does: 'los árboles vecinos alimentan a los tocones, y algunos brotan solos', tip: 'Abajo están todos de la mano. Por eso el tocón no se muere.' },
    glow: { name: 'la savia que alumbra', by: ['MoonDance', 'Nurture'], need: ['bridge', 'roots'], ease: 15, does: 'el bosque puede tener su propia luz', tip: 'Los hongos del claro brillan. ¿Y si se lo cuento al árbol?' },
  },
  // La brea de abedul la hacían de verdad hace unos 200.000 años, calentando la corteza, y con ella pegaban la punta de piedra al palo (pmc.ncbi.nlm.nih.gov/articles/PMC5579016).
  neander: {
    pitch: { name: 'la brea de corteza', by: ['Knap', 'HearthCook'], need: [], ease: 12, does: 'pegan la punta de piedra al palo, y las lanzas duran el doble', tip: 'De la corteza caliente sale algo negro que no suelta los dedos.' },
    ember: { name: 'la carne entre brasas', by: ['HearthCook', 'FireNight'], need: [], ease: 12, does: 'la carne asada alimenta más', tip: 'Tapada con brasas queda más blanda. Hasta el viejo la puede masticar.' },
  },
  // Lo de los aliens sale de cosas que pasan de verdad: el rayo que cae en la arena la derrite y deja vidrio (las fulguritas, en.wikipedia.org/wiki/Fulgurite), y el sonido
  // levanta gotas y pedacitos en el aire (en.wikipedia.org/wiki/Acoustic_levitation). Que levante una torre, y lo demás, lo pensamos nosotros.
  alien: {
    glass: { name: 'la tierra hecha vidrio', by: ['Meld', 'Ring'], need: [], ease: 9, does: 'las vainas pueden crecer, con burbujas nuevas y ventanas', tip: 'Donde cae un rayo en la arena queda vidrio. ¿Y si yo soy el rayo?' },
    spores: { name: 'las esporas hermanas', by: ['TendDome'], need: [], ease: 6, does: 'cada hongo da uno más y las cúpulas gastan la mitad del agua', tip: 'Por abajo están todos unidos. Si uno tiene agua, le pasa al de al lado.' },
    lens: { name: 'el ojo grande', by: ['Observe'], need: ['glass'], ease: 9, does: 'pueden levantar un observatorio y mirar lejos sin molestar a nadie', tip: 'Una gota de vidrio, y la hormiga se vuelve enorme.' },
    hum: { name: 'el zumbido que levanta', by: ['Meld', 'Ring'], need: ['glass'], ease: 9, does: 'levantan todo en la mitad del tiempo y pueden alzar una torre', tip: 'Si canto parejo, el polvo no cae. Se queda ahí, escuchando.' },
    store: { name: 'la luz guardada', by: ['CradleCare', 'TendDome', 'Ring'], need: ['spores'], ease: 7, does: 'la antena recuerda lo que saben, las crías aguantan el doble con la luz que les dan y la torre puede tener jardines', tip: 'La piedra que estuvo al sol brilla un rato en lo oscuro. Yo también puedo hacer eso.' },
    sky: { name: 'el mapa del cielo', by: ['Scan', 'Ring', 'Observe'], need: ['lens', 'hum'], ease: 10, does: 'saben dónde quedó su mundo, y pueden hacer una ciudad con la forma de ese cielo', tip: 'Esa, la que casi no se ve. De ahí vinimos.' },
  },
};
// Las etapas salen de lo que hay en pie (S: lo que junta cada raza en su sistema), nunca de un contador.
export const STAGES = {
  orc: [
    { name: 'Recién llegados', ok: () => true, next: 'armar un toldo, el asador y el círculo de lucha' },
    { name: 'Campamento', ok: S => S.homes > 0 && S.pit && S.ring, next: 'descubrir las costillas que sostienen, y levantar un gran toldo', said: 'ya es un campamento de orcos' },
    { name: 'Clan del gran toldo', ok: S => S.horde >= 1, next: 'tener su ahumadero, descubrir la rueda y subir el gran toldo a un carro', said: 'levantó su gran toldo: ya es un clan' },
    { name: 'Clan con ruedas', ok: S => S.horde >= 2 && S.smoker, next: 'descubrir el gran carro', said: 'le puso ruedas a su casa' },
    { name: 'La ciudad que camina', ok: S => S.horde >= 3 && S.smoker, said: 'ya es una ciudad que camina' },
  ],
  dwarf: [
    { name: 'Recién llegados', ok: () => true, next: 'levantar una casa, un sótano de setas y la fragua' },
    { name: 'Aldea de piedra', ok: S => S.homes > 0 && S.cellar && S.forge, next: 'descubrir el arco de piedra y la escalera honda, y abrir la tierra', said: 'ya es una aldea de piedra' },
    { name: 'Salones de abajo', ok: S => S.deep >= 1, next: 'llevar el agua abajo y cerrar la gran bóveda', said: 'empezó a vivir bajo la tierra' },
    { name: 'Ciudad bajo la tierra', ok: S => S.deep >= 3, next: 'descubrir las runas que alumbran', said: 'ya es una ciudad bajo la tierra' },
    { name: 'La ciudad que alumbra', ok: S => S.deep >= 4, said: 'prendió sus runas: es una ciudad que alumbra desde abajo' },
  ],
  elf: [
    { name: 'Recién llegados', ok: () => true, next: 'plantar una casa, el huerto de hierbas y el claro de la danza' },
    { name: 'Arboleda', ok: S => S.homes > 0 && S.herbs && S.glade, next: 'descubrir el injerto, y hacer crecer un árbol para vivir arriba', said: 'ya es una arboleda' },
    { name: 'Casas en la copa', ok: S => S.grove >= 1, next: 'tener su manantial y unir los árboles con puentes vivos', said: 'empezó a vivir en la copa de los árboles' },
    { name: 'Bosque unido', ok: S => S.grove >= 2 && S.spring, next: 'descubrir la savia que alumbra', said: 'unió sus árboles: se camina de uno a otro sin bajar' },
    { name: 'Bosque sagrado', ok: S => S.grove >= 3 && S.spring, said: 'ya es un bosque sagrado, y de noche alumbra' },
  ],
  neander: [
    { name: 'Recién llegados', ok: () => true, next: 'armar un refugio de ramas y cueros' },
    { name: 'Grupo del fuego', ok: S => S.homes > 0, next: 'tener dos refugios y descubrir la brea de corteza', said: 'ya tiene techo y fuego: es un grupo' },
    { name: 'Familia grande', ok: S => S.homes > 1 && S.pitch, said: 'ya es una familia grande, con buenas lanzas' },   // vivían en grupos chicos: no llegan a ciudad
  ],
  alien: [
    { name: 'Recién llegados', ok: () => true, next: 'levantar una vaina, una cúpula de hongos y la antena' },
    { name: 'Colonia', ok: S => S.homes > 0 && S.domes > 0 && S.antenna, next: 'descubrir la tierra hecha vidrio y el zumbido que levanta, y alzar una torre', said: 'ya es una colonia' },
    { name: 'Torre de luz', ok: S => S.spire >= 1, next: 'tener su observatorio y hacerle jardines a la torre', said: 'alzó su torre de luz' },
    { name: 'Jardines de luz', ok: S => S.spire >= 2 && S.scope, next: 'descubrir el mapa del cielo', said: 'ya cosecha al pie de su torre, y mira las estrellas de cerca' },
    { name: 'Ciudad de estrellas', ok: S => S.spire >= 3 && S.scope, said: 'dibujó su cielo en el piso: es una ciudad de estrellas' },
  ],
};
export const LEAD = {
  orc: { title: ['Jefe del clan', 'Jefa del clan'], how: 'Se gana en el círculo: quien lo desafía y gana, manda. Se pelea a mano limpia y nadie muere ahí', hours: [19, 22],
    first: n => `${n} clavó el tótem: por ahora manda`, pick: (n, k, m) => `Alrededor del asador eligieron a ${n} para guiarlos: lo siguen ${k} de ${m}` },   // lo lleva orc-folk.js (chiefs)
  dwarf: { title: ['Gran maestro', 'Gran maestra'], how: 'Lo eligen de noche, alrededor de la fragua: cada uno sigue a quien mejor trabaja y más sabe', hours: [19, 22],
    first: n => `${n} fue quien los trajo hasta acá: por ahora los guía`, pick: (n, k, m) => `Alrededor de la fragua eligieron a ${n} para guiarlos: lo siguen ${k} de ${m}` },
  elf: { title: ['Guardián del bosque', 'Guardiana del bosque'], how: 'Lo eligen de noche, en el claro de la danza: cada uno sigue a quien más curó, mejor cuida y más sabe', hours: [19, 22],
    first: n => `${n} trajo la primera semilla: por ahora los guía`, pick: (n, k, m) => `En el claro eligieron a ${n} para guiarlos: lo siguen ${k} de ${m}` },
  alien: { title: ['Primera luz', 'Primera luz'], how: 'Lo eligen de noche, alrededor de la antena: cada uno sigue a quien más contó, más levantó, mejor cuidó a las crías y más sabe', hours: [19, 22],
    first: n => `${n} prendió la primera luz en este mundo: por ahora los guía`, pick: (n, k, m) => `Alrededor de la antena eligieron a ${n} para guiarlos: lo siguen ${k} de ${m}` },
  neander: { title: ['El que va adelante', 'La que va adelante'], how: 'De noche, alrededor del fuego, cada uno sigue a quien más cuidó, más caza trajo y más sabe', hours: [19, 22],
    first: n => `${n} prendió el primer fuego: por ahora va adelante`, pick: (n, k, m) => `Alrededor del fuego eligieron a ${n} para que vaya adelante: lo siguen ${k} de ${m}` },
};
// Dónde queda un saber para que no se pierda, en las razas que lo guardan.
const CUT = { is: 'tallado', go: 'leerlo', going: 'Yendo a leer lo que dejaron tallado', doing: 'Leyendo en la piedra', think: 'Quien talló esto ya no está, y todavía me enseña.' };
export const KEPT = { alien: { is: 'guardado en la antena', go: 'escucharlo', going: 'Yendo a escuchar la antena', doing: 'Escuchando en la antena', think: 'La antena repite una luz de alguien que ya no está.' } };
export const keptIn = r => KEPT[r] ?? CUT;
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
const grown = (w, e) => lifeStage(w, e) !== 'young';
export const loreOf = v => LORE[v?.race] ?? {};
export const knows = (w, e, k) => !!w.get(e, 'Brain')?.lore?.[k];
export const townKnows = (v, k) => (v?.lore?.[k]?.n ?? 0) > 0;             // alguien vivo lo sabe hoy
export const headOf = (w, v) => (v?.head != null && w.has(v.head, 'Person') && w.has(v.head, 'Health') && !w.has(v.head, 'Carcass') && (w.get(v.head, 'Home')?.village ?? 0) === (v.id ?? 0) ? v.head : null);
export const headTitle = (w, v, e) => LEAD[v.race]?.title[w.get(e, 'Sex')?.sex === 'F' ? 1 : 0] ?? '';

// ---- descubrir y aprender ----
const count = (v, k) => (v.lore ??= {})[k] ??= { n: 0 };
export function learn(w, v, e, k, tick, from = null) {
  const b = w.get(e, 'Brain'); if (b.lore?.[k]) return false; (b.lore ??= {})[k] = { at: tick, ...(from != null && { from: nameOf(w, from) }) }; if (b.studying) delete b.studying[k]; count(v, k).n++; return true;
}
function discover(w, v, e, k, tick) {
  const L = count(v, k), again = L.by, who = nameOf(w, e), D = loreOf(v)[k]; learn(w, v, e, k, tick); Object.assign(L, { by: who, day: Math.floor(tick / TPD) + 1 }); w.get(e, 'Brain').lore[k].own = 1;
  feel(w, e, 'orgullo', `descubrió ${D.name}`, tick, TPD / 3); w.get(e, 'Brain').idea = { k, until: tick + 500 };
  say(v, tick, again ? `${who} volvió a descubrir ${D.name}, que se había perdido` : `${who} descubrió ${D.name}: ahora ${D.does}`, true);
}
// Lo llama cada trabajo al terminar una vuelta (una piedra puesta, un pedazo sacado). act: el nombre del trabajo.
export function tryLore(ctx, e, act) {
  const { w, rng, tick, village: v } = ctx, b = w.get(e, 'Brain'), T = loreOf(v); if (!b || !grown(w, e)) return;
  for (const [k, D] of Object.entries(T)) {
    if (!D.by.includes(act) || b.lore?.[k] || !D.need.every(q => b.lore?.[q])) continue;
    const n = ((b.tried ??= {})[k] = (b.tried[k] ?? 0) + 1); if (townKnows(v, k)) { studied(w, v, e, k, 0.05, tick); continue; }   // otro ya lo sabe: mirando su trabajo, algo se pega
    if (rng() < 0.0011 * n * D.ease * (0.5 + mindOf(w, e).curious)) { discover(w, v, e, k, tick); return; }
  }
}
// Un rato de estudio. Devuelve true si con eso ya lo sabe.
export function studied(w, v, e, k, amount, tick, from = null) {
  const b = w.get(e, 'Brain'); if (b.lore?.[k]) return false; const L = (b.studying ??= {}), kid = !grown(w, e);
  L[k] = (L[k] ?? 0) + amount * (0.7 + mindOf(w, e).curious * 0.6) * (kid ? 1.3 : 1); if (L[k] < 1) return false;
  learn(w, v, e, k, tick, from); feel(w, e, 'alegria', `aprendió ${loreOf(v)[k].name}`, tick, 300); if (from != null) bond(w, e, from, 0.08); return true;
}
// Qué le puede enseñar uno a otro: algo que sabe y el otro no, si el otro ya tiene lo de antes.
export function lessonFor(w, v, e, o) { const A = w.get(e, 'Brain').lore, B = w.get(o, 'Brain').lore; if (!A) return null; for (const [k, D] of Object.entries(loreOf(v))) if (A[k] && !B?.[k] && D.need.every(q => B?.[q])) return k; return null; }
// A quién le enseña: al que tiene más cerca y despierto.
export function pupilOf(w, v, e, people) {
  const p = w.get(e, 'Position'); let best = null, bs = 24;
  for (const o of people) { if (o === e || !w.has(o, 'Health') || w.has(o, 'Carcass')) continue; const b = w.get(o, 'Brain'); if (b.asleep || b.inside || b.teacher != null) continue; const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y) - (w.get(o, 'Family')?.mother === e ? 4 : 0); if (d < bs && lessonFor(w, v, e, o)) { bs = d; best = o; } }
  return best;
}
// En la ronda de la noche: el que habla explica algo a los que están sentados y no lo saben. Devuelve qué, o null.
export function lessonAll(w, v, e, ears, tick, much = 0.4) {
  const k = Object.keys(loreOf(v)).find(k => knows(w, e, k) && ears.some(o => !knows(w, o, k) && loreOf(v)[k].need.every(q => knows(w, o, q)))); if (!k) return null;
  for (const o of ears) if (loreOf(v)[k].need.every(q => knows(w, o, q))) studied(w, v, o, k, much, tick, e);
  return k;
}
// Lo que falta tallar, en el orden en que se descubrió.
export const uncarved = v => Object.entries(v.lore ?? {}).filter(([, L]) => L.n > 0 && !L.carved).sort((a, b) => (a[1].day ?? 0) - (b[1].day ?? 0)).map(([k]) => k);
export const carvedLost = v => Object.entries(v.lore ?? {}).filter(([, L]) => !L.n && L.carved).map(([k]) => k);

// ---- a quién siguen ----
// merit(e): lo que cada raza valora, de 0 para arriba. Lo pasa el sistema de la raza.
const loreMerit = (w, e) => { let n = 0; for (const L of Object.values(w.get(e, 'Brain').lore ?? {})) n += L.own ? 1.4 : 0.35; return n; };
function choose(w, v, tick, adults, merit) {
  const M = new Map(adults.map(e => [e, merit(e) + loreMerit(w, e)])), top = Math.max(0.5, ...M.values()), votes = new Map(), was = headOf(w, v);
  for (const e of adults) {
    let best = e, bs = -9;
    for (const o of adults) { const m = mindOf(w, e), s = M.get(o) / top * 0.8 + opinion(w, e, o) * 0.55 + 0.3 * esteem(w, e, o) - 0.6 * wary(w, e, o, tick).k + (o === was ? 0.18 : 0) + (o === e ? m.bold * 0.3 - 0.12 : 0); if (s > bs) { bs = s; best = o; } }
    w.get(e, 'Brain').follows = best; votes.set(best, (votes.get(best) ?? 0) + 1);
  }
  const rank = [...votes].sort((a, b) => b[1] - a[1] || M.get(b[0]) - M.get(a[0])), win = rank[0], rest = [...M.keys()].filter(e => !votes.has(e)).sort((a, b) => M.get(b) - M.get(a)); return { e: win[0], n: win[1], of: adults.length, rank: [...rank.map(q => q[0]), ...rest] };
}
export function headSystem(w, v, tick, people, merit) {
  const L = LEAD[v.race], adults = people.filter(e => grown(w, e)); if (!L || !adults.length) return; const now = headOf(w, v), hour = hourOf(tick), day = Math.floor(tick / TPD);
  if (v.polity && v.headDay != null) return governed(w, v, tick, adults, merit, now, people);   // ya decidieron cómo gobernarse (polity.js)
  if (v.headDay == null) { const C = choose(w, v, tick, adults, merit); Object.assign(v, { head: C.e, headDay: day, headAt: tick, votes: [C.n, C.of] }); say(v, tick, L.first(nameOf(w, C.e))); }
  else if (now == null ? hour > L.hours[0] - 12 : hour >= L.hours[0] + 1 && hour < L.hours[1] && v.headDay !== day) {
    const C = choose(w, v, tick, adults, merit); v.headDay = day; v.votes = [C.n, C.of];
    if (C.e !== now) { v.head = C.e; v.headAt = tick; (v.heads ??= []).push({ name: nameOf(w, C.e), day: day + 1 }); if (v.heads.length > 12) v.heads.shift(); say(v, tick, L.pick(nameOf(w, C.e), C.n, C.of), true); feel(w, C.e, 'orgullo', 'los suyos lo eligieron para guiarlos', tick, TPD / 3); if (now != null) feel(w, now, 'tristeza', 'los suyos ahora siguen a otro', tick, TPD / 6); }
  }
  marks(w, v, people);
}
const marks = (w, v, people) => { for (const e of people) { const b = w.get(e, 'Brain'); b.head = v.head === e || undefined; if (b.follows != null && !w.has(b.follows, 'Health')) b.follows = undefined; } };
// Quién guía según el sistema que eligieron: de por vida y después su familia, por votos cada tanto, por turnos entre los del consejo, el que se impuso, o a quien siguen esa noche.
function seat(w, v, e, was, tick, text) {
  if (e == null || e === was) return; v.head = e; v.headAt = tick; (v.heads ??= []).push({ name: nameOf(w, e), day: Math.floor(tick / TPD) + 1 }); if (v.heads.length > 12) v.heads.shift(); if (text) say(v, tick, text, true);
  feel(w, e, 'orgullo', 'ahora guía a los suyos', tick, TPD / 3); if (was != null && !seated(v.polity.k)) feel(w, was, 'tristeza', 'los suyos ahora siguen a otro', tick, TPD / 6);
}
function governed(w, v, tick, adults, merit, now, people) {
  const P = v.polity, R = v.recall, ok = e => adults.includes(e), hour = hourOf(tick), L = LEAD[v.race]; v.recall = null; if (now != null) v.headKids = childrenOf(w, now);
  const vote = (out = null) => { const Q = adults.filter(e => e !== out && e !== P.king), C = choose(w, v, tick, Q.length ? Q : adults, merit); P.votedAt = tick; v.votes = [C.n, C.of]; v.headDay = Math.floor(tick / TPD); return C; };
  const pick = out => {
    const C = vote(out), up = C.rank.filter(e => wantsRule(w, e)), Q = picks(w, P, up.length ? up : C.rank, up.length > 1 ? up : C.rank, tick); if (Q) { if (Q.seats) P.seats = Q.seats; say(v, tick, Q.text, true); seat(w, v, Q.lead ?? Q.seats[0], now, tick); return; }
    if (C.e === now) { if (P.k === 'vote' || P.k === 'parl') say(v, tick, `Votaron de nuevo: ${nameOf(w, now)} los sigue guiando, con ${C.n} de ${C.of} votos`, true); } else seat(w, v, C.e, now, tick, L.pick(nameOf(w, C.e), C.n, C.of));
  };
  if (R) { if (ok(R.lead)) seat(w, v, R.lead, now, tick); else pick(R.out); }
  else if (now == null) {
    const kids = (v.headKids ?? []).filter(ok), heir = P.k === 'crown' ? kids.find(e => wantsRule(w, e)) ?? kids[0] : P.k === 'force' ? strongest(w, adults) : null;
    if (heir != null) seat(w, v, heir, null, tick, P.k === 'crown' ? `${nameOf(w, heir)} sigue a su familia: ahora guía a los suyos` : `${nameOf(w, heir)} se quedó con el mando: nadie se animó a discutirle`); else pick();
  } else if (seated(P.k)) { if (!P.seats || due(P, tick) && hour >= L.hours[0]) pick(); else { const e = turnOf(w, P, tick, ok); if (e != null) seat(w, v, e, now, tick); } }
  else if (P.k !== 'folk' ? due(P, tick) && hour >= L.hours[0] : hour >= L.hours[0] + 1 && hour < L.hours[1] && v.headDay !== Math.floor(tick / TPD)) pick();
  marks(w, v, people);
}
// Cuántas ganas más le pone a la obra que mandó hacer aquel a quien sigue.
export const heart = (w, v, e) => { const b = w.get(e, 'Brain'); return v.head == null || b.follows == null ? 0 : b.follows === v.head ? 0.08 + Math.max(0, opinion(w, e, v.head)) * 0.08 : -0.04; };

// ---- cada 100 pasos ----
// S: lo que hay en pie, para la etapa. stageUp avisa la primera vez que se llega.
export function loreSystem(w, v, tick, people, S) {
  const T = loreOf(v);
  for (const k of Object.keys(T)) {
    const L = v.lore?.[k]; if (!L) continue; const n = people.filter(e => knows(w, e, k)).length;
    if (L.n > 0 && !n) say(v, tick, L.carved ? `Ya no queda nadie que sepa ${T[k].name}, pero está ${keptIn(v.race).is}: alguien va a ${keptIn(v.race).go}` : `Con quien se fue se perdió ${T[k].name}: nadie más lo sabía`, true); L.n = n;
  }
  const R = STAGES[v.race] ?? []; let at = 0; while (at + 1 < R.length && R[at + 1].ok(S)) at++;
  if (at > (v.stageMax ?? 0)) { for (let i = (v.stageMax ?? 0) + 1; i <= at; i++) (v.stages ??= {})[i] = Math.floor(tick / TPD) + 1; v.stageMax = at; v.stageNews = at; }
  v.stage = at;
}
export const stageOf = v => STAGES[v?.race]?.[v.stage ?? 0] ?? null;

export function loreThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, D = LORE[w.get(e, 'Person')?.race]; if (!D) return '';
  if (b.idea && tick < b.idea.until && D[b.idea.k]) return D[b.idea.k].tip;
  if (j?.type === 'TeachLore') return 'Mirá cómo lo hago, y después probás vos.'; if (j?.type === 'ReadLore') return keptIn(w.get(e, 'Person')?.race).think;
  if (b.teacher != null) return 'Despacio, que lo quiero entender.';
  return b.head && Math.floor(tick / 400 + e) % 4 === 0 ? 'Si me siguen, tengo que saber adónde vamos.' : '';
}

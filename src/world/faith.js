// En qué cree cada uno: en vos, en dioses que se inventan ellos, o en nada. Lo pidió el dueño (31 dic): «que pudieran ellos creer en otra cosa, otro Dios, y que los que
// creen en mí piensen que son herejes», «y si yo los castigo por creer en otra deidad?» y «que se inventen dioses como los indios o los vikingos».
// · Nadie llega creyendo. Lo que alguien ve y no entiende (deed) se lo explica a su modo: fuiste vos, fue uno de sus dioses o fue la naturaleza. Dos que ven el mismo rayo
//   pueden pensar distinto. Ellos no saben qué cosas hacés vos: un rayo de tormenta también te lo pueden atribuir.
// · Lo que a uno le da vueltas (wonder: hambre, muertes, tormentas, partos, ataques) puede hacer que imagine un dios que lo cuide. Le pone nombre, carácter y familia, y lo
//   cuenta. Donde no hay guerras es raro que aparezca un dios de la guerra. El dios es del pueblo donde nació, pero de charla en charla puede llegar a otros.
// · Al que cree distinto, uno lo llama hereje y otro lo deja en paz. Un castigo tuyo asusta a uno, enoja a otro y a otro lo hace creer más en lo suyo.
// De la vida real: los dioses que cuidan el tiempo y las cosechas son más comunes entre los que siembran, y los que castigan, donde hay más pestes y desastres (Jackson y Gray).
//   La gente le atribuye a sus dioses los problemas que tiene cerca (Purzycki). La persecución no siempre achica ni agranda una fe: los historiadores ven de los dos casos
//   (christianitytoday.com/2014/12/sorry-tertullian). Cuánto pesa cada cosa lo decidimos nosotros.
// root.gods = { n, list: [{ id, name, sex, dom, trait, town, by, day, why, kin: { k, of }, tales: [{ day, text }] }] }
// Brain.hum.fe = { d: { you o id: cuánto cree, 0 a 1 }, view: -1 (te cree cruel) a 1 (bueno), w: { dom: cuánto le da vueltas }, at, told, last: { k, at, ... }, pray }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { hash } from '../core/rng.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, tickNow } from '../ai/mind.js';
import { share } from '../ai/own-way.js?v=901';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { opinion, bond } from './social.js';
import { feel } from './feelings.js';
import { lifeOf, tieWord } from './life.js?v=901';
import { askText, prayedText, witnessed } from './prayers.js?v=901';
import { giveRow } from './offerings.js?v=901';
import { zealRow } from './zealot.js?v=901';
import { dreadRow } from './devotion.js?v=901';
import { lifeRow } from './sacrifice.js?v=901';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000, F = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const HARSH = 0.2, SURE = 0.32;                                                        // desde acá se puede decir que cree
// De qué se ocupa un dios. of: «dios de...» · why: lo que hizo que alguien lo imaginara · myth: lo que cuentan de él ({g}: su nombre)
export const DOMS = {
  storm: { of: 'las tormentas', icon: 'wind', why: 'miraba la lluvia y los rayos', myth: ['{g} golpea las nubes con un martillo, y eso es el trueno', '{g} cruza el cielo en un carro, y las ruedas sacan los rayos', 'Llueve cuando {g} da vuelta su cuerno para tomar'] },
  harvest: { of: 'la cosecha', icon: 'bread', why: 'pensaba en de dónde sale la comida', myth: ['{g} camina de noche por los campos, y donde pisa crece el trigo', '{g} escondió una semilla en cada fruto para que nunca falte', 'Cuando {g} duerme, la tierra también descansa'] },
  hunt: { of: 'la caza', icon: 'meat', why: 'pensaba en la caza', myth: ['{g} corre con los ciervos y elige cuál se deja cazar', '{g} tiró una flecha tan lejos que todavía no cayó', '{g} le enseñó al primer cazador a esperar callado'] },
  sea: { of: 'la pesca y los viajes por agua', icon: 'fish', why: 'pasaba horas mirando el agua', myth: ['{g} guarda los peces en una red enorme y la abre cuando quiere', '{g} tiene un barco que entra doblado en un bolsillo', '{g} calma las olas cantando'] },
  war: { of: 'la guerra', icon: 'sword', why: 'pensaba en las peleas', myth: ['{g} perdió una mano por cumplir su palabra', '{g} elige antes de cada pelea quién vuelve', '{g} tiene mil brazos y un arma en cada uno'] },
  death: { of: 'los muertos', icon: 'skull', why: 'se preguntaba adónde van los que mueren', myth: ['{g} recibe a los que mueren en una casa larga con fuego', '{g} pesa lo que hizo cada uno en su vida', '{g} lleva una lámpara para que nadie se pierda en el camino'] },
  birth: { of: 'los nacimientos', icon: 'life', why: 'se preguntaba de dónde vienen los chicos', myth: ['{g} hizo a la primera gente con barro y le sopló en la cara', '{g} le canta a cada chico antes de que nazca', '{g} elige a qué casa va cada recién nacido'] },
  love: { of: 'el amor', icon: 'heart', why: 'pensaba en alguien a quien quiere', myth: ['{g} ata a dos personas con un hilo que nadie ve', '{g} lloró oro cuando se fue su amor', '{g} reparte flores que hacen decir la verdad'] },
  forge: { of: 'la piedra y el fuego', icon: 'fire', why: 'miraba el fuego después de trabajar', myth: ['{g} forjó el sol en una fragua', '{g} hizo la primera herramienta con un pedazo de noche', '{g} robó una brasa del cielo y se la regaló a la gente'] },
  heal: { of: 'la salud', icon: 'heal', why: 'se preguntaba por qué la gente se enferma', myth: ['{g} guarda unas manzanas que sacan los años', '{g} se toma las enfermedades para que no las tenga la gente', '{g} conoce el nombre de todas las hierbas'] },
  trick: { of: 'las trampas y los engaños', icon: 'see', why: 'quería entender por qué la gente engaña', myth: ['{g} se disfraza de vecino para ver quién miente', '{g} le cambió el sombrero a otro dios y empezó una guerra', '{g} esconde las cosas que uno acaba de dejar'] },
  night: { of: 'la noche y los sueños', icon: 'calm', why: 'no podía dormir y miraba el cielo', myth: ['{g} cuelga las estrellas una por una', '{g} cuenta los sueños al oído', '{g} esconde el sol en una bolsa hasta la mañana'] },
  wise: { of: 'el saber', icon: 'think', why: 'quería saber cómo empezó todo', myth: ['{g} dio un ojo para tomar del pozo del saber', '{g} inventó las palabras y las repartió', '{g} tiene cuatro caras y mira para todos lados a la vez'] },
  sky: { of: 'el cielo', icon: 'star', why: 'vio en el cielo algo que nadie supo explicar', myth: ['{g} levantó el cielo con las manos para que entrara la gente', '{g} tira piedras de fuego cuando pierde a los dados', '{g} anda de paseo por el arcoíris'] },
};
const DS = Object.keys(DOMS);
const TRAITS = [['justo', 'justa'], ['celoso', 'celosa'], ['burlón', 'burlona'], ['generoso', 'generosa'], ['peleador', 'peleadora'], ['orgulloso', 'orgullosa'], ['melancólico', 'melancólica'], ['tranquilo', 'tranquila']];
const LEAN = { orc: { war: 0.2, hunt: 0.1 }, dwarf: { forge: 0.22, wise: 0.05 }, elf: { harvest: 0.08, night: 0.14, birth: 0.05 }, alien: { sky: 0.22, wise: 0.1 }, neander: { hunt: 0.14, death: 0.14 } };   // un empujón de la raza, distinto en cada uno
const A = ['Thra', 'Var', 'Ald', 'Ish', 'Kar', 'Om', 'Sul', 'Vel', 'Bran', 'Nir', 'Rav', 'Yor', 'Hal', 'Mand', 'Eir', 'Dhar', 'Skol', 'Ush', 'Gan', 'Tyr'], B = ['a', 'i', 'u', 'e', 'an', 'ir', 'em'], EM = ['dur', 'gar', 'mun', 'thar', 'vik', 'dan', 'rok', 'yan'], EF = ['dra', 'ya', 'shi', 'nna', 'lith', 'mira', 'vati', 'gerda'];

// ---- lo que hay ----
export const fe = (w, e) => ((w.get(e, 'Brain').hum ??= { y: {} }).fe ??= { d: {}, view: 0, w: {} });
export const feOf = (w, e) => w.get(e, 'Brain')?.hum?.fe ?? null;
const grown = (w, e) => lifeStage(w, e) !== 'young', townId = (w, e) => w.get(e, 'Home')?.village ?? 0;
const folkOf = w => [...w.query('Person', 'Health', 'Home', 'Brain', 'Needs')].filter(e => !w.has(e, 'Carcass') && !w.get(e, 'Brain').mad?.z);
let ROOT = null;
const gods = () => (ROOT ? (ROOT.gods ??= { n: 0, list: [] }) : { n: 0, list: [] });
export const godById = id => gods().list.find(g => g.id === +id) ?? null;
export const godsOf = t => gods().list.filter(g => g.town === t);
export const godTitle = g => `${g.sex === 'F' ? 'diosa' : 'dios'} de ${DOMS[g.dom].of}`.replace(' de el ', ' del ');
// En quién cree más: { k: 'you', un id o null, c }
export function creed(w, e) {
  let k = null, c = 0; const D = feOf(w, e)?.d; for (const q in D) if (D[q] > c) { k = q; c = D[q]; }
  return c >= SURE ? { k, c } : { k: null, c };
}
const add = (w, e, k, x) => { const D = fe(w, e).d, z = fe(w, e).zeal; if (z) { if (z.k === String(k) ? x < 0 : x > 0) return; } D[k] = r3(clamp((D[k] ?? 0) + (x > 0 ? x * (1 - (D[k] ?? 0) * 0.6) : x), 0, 1)); if (D[k] < 0.03) delete D[k]; };
export const nudge = (w, e, k, x) => add(w, e, k, x);
// Los dioses de un mismo pueblo son una sola familia: comparten altar.
export const foldOf = k => (k === 'you' ? 'you' : `g${godById(k)?.town ?? ''}`);
// En qué dice que cree: el que se esconde dice lo que quieren oír (world/worship.js).
const shown = (w, e) => { const q = feOf(w, e); return q?.hide ? { k: q.hide.k, c: 0.5 } : creed(w, e); };
// El que cree a ciegas (zealot.js): nada le hace pensar mal de ese dios.
export const blind = (w, e, k) => feOf(w, e)?.zeal?.k === String(k);
const see = (w, e, x) => { const q = fe(w, e); if (x < 0 && blind(w, e, 'you')) return; q.view = r3(clamp((q.view ?? 0) + x, -1, 1)); };
const wonder = (w, e, d, x) => { const W = fe(w, e).w ??= {}; W[d] = r3(Math.min(1, (W[d] ?? 0) + x)); };
export const tale = (g, tick, text) => { if (g.tales.some(t => t.text === text)) return false; g.tales.push({ day: Math.floor(tick / TPD) + 1, text }); if (g.tales.length > 8) g.tales.splice(1, 1); return true; };
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); };

// ---- lo que ven ----
// what: qué pasó. d: de qué dios sería · v: bueno (1) o malo (-1) para quien le toca · awe: lo difícil que es de explicar · r: desde dónde se ve
const DEEDS = {
  bolt: ['storm', -1, 0.3, 14, 'el rayo'], rain: ['storm', 1, 0.05, 1e9, 'la lluvia'], tornado: ['storm', -1, 0.3, 24, 'el tornado'], quake: ['forge', -1, 0.4, 26, 'el terremoto'], wave: ['sea', -1, 0.35, 34, 'la gran ola'],
  fire: ['forge', -1, 0.45, 12, 'el fuego que cayó de la nada'], lava: ['forge', -1, 0.5, 14, 'la lava que cayó de la nada'], water: ['sea', 0, 0.35, 12, 'el agua que apareció de la nada'],
  dynamite: ['sky', -1, 0.4, 16, 'la explosión'], bomb: ['sky', -1, 0.5, 20, 'la explosión'], nuke: ['sky', -1, 0.7, 60, 'la luz que quemó todo'], meteor: ['sky', -1, 0.5, 34, 'la piedra de fuego'], shower: ['sky', -1, 0.55, 60, 'las piedras de fuego'],
  volcano: ['forge', 0, 0.5, 40, 'la montaña que salió del suelo'], erupt: ['forge', -1, 0.35, 40, 'la erupción'], bless: ['heal', 1, 0.6, 7, 'la luz que bajó del cielo'], curse: ['death', -1, 0.6, 7, 'la sombra que bajó del cielo'],
  revive: ['death', 1, 0.9, 12, 'la vuelta de un muerto'], cure: ['heal', 1, 0.6, 7, 'esa cura de golpe'], ripe: ['harvest', 1, 0.55, 14, 'la comida que maduró de golpe'], shoo: ['hunt', 1, 0.3, 14, 'la fiera que se fue sola'], hush: ['heal', 1, 0.5, 0, 'la calma que le llegó de golpe'], plague: ['heal', -1, 0.3, 5, 'la peste'], voice: ['wise', 0, 0.55, 0, 'la voz'],
};
const gap = (w, e, x, y) => { const p = w.get(e, 'Position'); return p ? Math.hypot(p.x - x, p.y - y) : 1e9; }, near = (w, e, x, y, r) => gap(w, e, x, y) <= r;
// A quién se lo atribuye uno: 'you', el id de un dios suyo, o null (así es la naturaleza).
export function blame(w, e, what, mine, tick) {
  const [dom, , awe] = DEEDS[what], m = mindOf(w, e), D = feOf(w, e)?.d ?? {}, luck = k => (hash(e, tick, k) - 0.5) * 0.3;
  let k = null, s = 0.42 + 0.3 * m.curious + 0.12 * m.bold - 0.25 * m.nervous - awe * 0.55 + luck(841);   // «son cosas que pasan»
  const ask = feOf(w, e)?.pray, you = 0.14 + 0.85 * (D.you ?? 0) + 0.18 * m.nervous + awe * 0.3 + (mine ? 0.16 : 0) + (ask?.k === 'you' && DEEDS[what][1] > 0 ? 0.25 : 0) + (DEEDS[what][1] > 0 && feOf(w, e)?.give?.done && tick - feOf(w, e).give.done < TPD ? 0.2 : 0) + luck(842); if (you > s) { k = 'you'; s = you; }
  for (const id in D) { if (id === 'you') continue; const g = godById(id); if (!g) continue; const x = 0.85 * D[id] + (g.dom === dom ? 0.35 : D[id] > 0.5 ? 0.05 : -0.2) + luck(843 + g.id); if (x > s) { k = id; s = x; } }
  return k;
}
// Pasó algo raro en (x, y). o: a quién le tocó, si fue a alguien. Cada uno que lo ve lo piensa por su cuenta.
export function deed(w, root, what, x, y, o, tick) {
  if (!root || !DEEDS[what]) return; ROOT = root;
  const [dom, good, awe, r] = DEEDS[what]; if (o == null && good < 0) o = folkOf(w).filter(e => near(w, e, x, y, 2)).sort((a, b) => gap(w, a, x, y) - gap(w, b, x, y))[0] ?? null;   // le cayó encima a alguien
  const P = o != null && w.has(o, 'Person') ? o : null, faith0 = P != null ? creed(w, P).k : null, seen = {};
  for (const e of folkOf(w)) {
    const mine = e === P; if (w.get(e, 'Health').hp <= 0) continue; if (!mine && (w.get(e, 'Brain').asleep || !near(w, e, x, y, r))) continue;
    const m = mindOf(w, e), k = blame(w, e, what, mine, tick), q = fe(w, e), close = mine || near(w, e, x, y, Math.max(3, r * 0.3)), gain = (0.12 + awe * 0.4) * (close ? 1 : 0.6), before = creed(w, e).k; let how = null;
    if (k === null) { wonder(w, e, dom, awe * 0.4 * (1 - 0.5 * m.curious)); if ((q.d.you ?? 0) > 0) add(w, e, 'you', -0.02); }
    else if (k !== 'you') { add(w, e, k, gain * 0.7); const g = godById(k); if (awe > 0.25 && g.tales.length < 7) tale(g, tick, `${nameOf(w, e)} dice que ${DEEDS[what][4]} del día ${Math.floor(tick / TPD) + 1} fue cosa de ${g.name}`); if (mine) how = good < 0 ? 'test' : 'gift'; }
    else if (P == null || good >= 0) { add(w, e, 'you', gain); see(w, e, good * (close ? 0.16 : 0.07)); if (mine) how = good > 0 ? 'gift' : 'voice'; }
    else how = mine ? struck(w, e, gain, tick) : watched(w, e, P, faith0, gain, tick);
    if (how || k !== null) q.last = { k: how ?? (good < 0 ? 'saw' : 'sawgood'), by: k, what, at: tick, who: P !== e ? P : null };
    if (how === 'gift') feel(w, e, 'alegria', k === 'you' ? 'siente que alguien lo cuida desde arriba' : `cree que ${godById(k)?.name} lo cuida`, tick, 500);
    if (k === 'you') seen[townId(w, e)] = (seen[townId(w, e)] ?? 0) + 1; const now = creed(w, e).k; if (now !== before) q.turn = { from: before, to: now, at: tick };
  }
  for (const v of allVillages(root)) if (seen[v.id ?? 0]) witnessed(v, DEEDS[what][4], good, seen[v.id ?? 0], tick);   // tu fama (prayers.js)
}
// Lo castigaste a él, y sabe que fuiste vos. Según cómo es: se asusta y te sigue, se enoja, o se aferra más a lo suyo.
function struck(w, e, gain, tick) {
  const m = mindOf(w, e), c = creed(w, e), luck = (hash(e, tick, 851) - 0.5) * 0.3;
  if (c.k === 'you') {                                                    // creía en vos: ¿qué hizo mal?
    if (blind(w, e, 'you') || m.nervous + luck > 0.42) { add(w, e, 'you', 0.1); see(w, e, -0.12); feel(w, e, 'miedo', 'cree que hizo algo mal y por eso lo castigaron', tick, 700); return 'guilt'; }
    add(w, e, 'you', -0.3 - 0.2 * m.bold); see(w, e, -0.4); feel(w, e, 'enojo', 'creía en vos y lo castigaste', tick, 700); return 'betrayed';
  }
  const fear = 0.5 + 0.7 * m.nervous - 0.6 * m.bold - (c.k ? 0.35 * c.c : 0) + luck; see(w, e, -0.35);
  if (fear > 0.38) { add(w, e, 'you', gain + 0.3); if (c.k) add(w, e, c.k, -0.35); feel(w, e, 'miedo', 'siente que alguien muy poderoso lo castigó', tick, 700); return 'fear'; }
  add(w, e, 'you', 0.05); if (c.k) { add(w, e, c.k, 0.25); feel(w, e, 'orgullo', `no va a dejar de creer en ${godById(c.k)?.name}`, tick, 700); return 'firm'; }
  feel(w, e, 'enojo', 'no piensa arrodillarse ante nadie', tick, 700); return 'defy';
}
// Vio que castigabas a otro. faith0: en qué creía el otro antes.
function watched(w, e, P, faith0, gain, tick) {
  const m = mindOf(w, e), c = creed(w, e), love = opinion(w, e, P) + (tieWord(w, e, P) ? 0.4 : 0), n = nameOf(w, P);
  if (blind(w, e, 'you')) { feel(w, e, love > 0.25 ? 'tristeza' : 'miedo', `castigaron a ${n}, y cree que por algo fue`, tick, 500); return 'deserves'; }
  if (love > 0.25) { see(w, e, -0.35); add(w, e, 'you', m.nervous > 0.55 ? gain * 0.6 : -0.12); feel(w, e, m.bold > 0.5 ? 'enojo' : 'tristeza', `castigaron a ${n}, a quien quiere`, tick, 600); return 'cruel'; }
  if (c.k === 'you' && faith0 !== 'you' && believesHeretic(w, e, P)) { add(w, e, 'you', 0.14); see(w, e, 0.08); feel(w, e, 'orgullo', `cree que ${n} se lo merecía por hereje`, tick, 500); return 'deserved'; }
  if (0.4 * m.social + 0.4 * (1 - m.nervous) + (w.get(e, 'Person').temper === 'generoso' ? 0.25 : 0) + (hash(e, tick, 852) - 0.5) * 0.3 > 0.45) { see(w, e, -0.2); if (c.k === 'you') add(w, e, 'you', -0.08); return 'cruel'; }
  add(w, e, 'you', gain * 0.7); see(w, e, -0.08); feel(w, e, 'miedo', `vio cómo castigaban a ${n}`, tick, 500); return 'fear';
}

// ---- el que cree distinto ----
// Cuánto aguanta a los que creen en otra cosa: cuanto más convencido y nervioso, menos; al curioso y al sociable le cuesta menos.
export const tolerance = (w, e) => { const m = mindOf(w, e), t = w.get(e, 'Person')?.temper; return clamp(0.3 + 0.35 * m.curious + 0.3 * m.social - 0.3 * m.nervous - 0.28 * creed(w, e).c - (feOf(w, e)?.zeal ? 0.25 : 0) + (t === 'generoso' ? 0.12 : t === 'tirano' ? -0.15 : 0) + (hash(e, 5, 853) - 0.5) * 0.4, 0, 1); };
// Los dioses de un mismo pueblo conviven: no es hereje quien prefiere a otro de la misma familia de dioses.
export function believesHeretic(w, e, o) {
  const a = creed(w, e), b = shown(w, o); if (!a.k || a.k === b.k) return false;
  if (a.k !== 'you' && b.k && b.k !== 'you' && godById(a.k)?.town === godById(b.k)?.town) return false;
  return tolerance(w, e) + clamp(opinion(w, e, o), -0.5, 1) * 0.3 + (b.k ? 0 : 0.1) + (feOf(w, e)?.calm > tickNow() ? 0.25 : 0) < HARSH;   // calm: aceptó respetar a todos (proposals.js)
}
const SAY = { you: 'Alguien nos mira desde arriba...', god: 'Te voy a contar de mi dios...', none: 'Yo nunca vi a ningún dios...', heretic: '¡Hereje!', ok: 'Cada uno con lo suyo...' };
export const faithSay = q => SAY[q.r === 'heretic' ? 'heretic' : q.r === 'ok' ? 'ok' : q.k === 'you' ? 'you' : q.k ? 'god' : 'none'];
// De charla en charla (ai/human-mind.js). El que cree lo cuenta; el otro lo toma según cuánto lo quiere, cómo es y lo que ya cree.
export function tellFaith(w, e, o, trust, tick) {
  if (!grown(w, e)) return null; const q = fe(w, e), a = creed(w, e), b = creed(w, o), m = mindOf(w, e), n = mindOf(w, o); if (tick < (q.told ?? 0) || (q.hide && b.k !== a.k)) return null;   // al que se esconde no se le escapa
  if (!a.k) {                                                             // el que no cree también lo dice, si es de los que discuten
    if (!b.k || m.curious + m.bold < 1.1) return null; q.told = tick + TPD / 3;
    if (believesHeretic(w, o, e)) return clash(w, o, e, tick, null); add(w, o, b.k, -0.06 * trust * (0.5 + n.curious)); return { t: 'faith', k: null };
  }
  if (a.k === b.k) { if (hash(e, tick, 854) > 0.4) return null; q.told = tick + TPD / 3; add(w, o, a.k, 0.04 * trust); add(w, e, a.k, 0.02); bond(w, e, o, 0.02); return { t: 'faith', k: a.k, same: 1 }; }
  if (a.c < 0.38 && !(m.social > 0.7)) return null; q.told = tick + TPD / 4;
  if (b.k && believesHeretic(w, o, e)) return clash(w, o, e, tick, a.k);   // el que escucha se enoja
  if (b.k && believesHeretic(w, e, o)) return clash(w, e, o, tick, a.k);
  const open = 0.55 + 0.35 * n.social + 0.25 * n.nervous - 0.25 * n.bold - 0.25 * n.curious - (b.k && !(b.k !== 'you' && a.k !== 'you') ? 0.55 * b.c : 0) + (grown(w, o) ? 0 : 0.2) + (hash(e, o, 855) - 0.5) * 0.4;
  if (open > 0.15) { add(w, o, a.k, 0.6 * trust * clamp(open, 0, 1) * (0.5 + a.c * 0.6)); if (a.k === 'you') see(w, o, (q.view ?? 0) * 0.1); }
  return { t: 'faith', k: a.k, r: b.k && open <= 0.15 ? 'ok' : null };
}
// e trata de hereje a o. Se quieren menos, y al que se lo dicen puede aferrarse más.
function clash(w, e, o, tick, k) {
  bond(w, e, o, -0.1, false); bond(w, o, e, -0.12, false); const q = fe(w, e), z = fe(w, o); q.told = tick + TPD / 3;
  q.clash = { o, name: nameOf(w, o), at: tick }; z.called = { o: e, name: nameOf(w, e), at: tick }; const c = creed(w, o); if (c.k) add(w, o, c.k, mindOf(w, o).bold > 0.5 ? 0.05 : -0.05);
  feel(w, o, mindOf(w, o).bold > 0.5 ? 'enojo' : 'tristeza', `${nameOf(w, e)} lo trató de hereje`.replace('lo trató', F(w, o) ? 'la trató' : 'lo trató'), tick, 400);
  return { t: 'faith', k, r: 'heretic', by: e };
}

// ---- lo que les da vueltas ----
function dayLived(w, e, grid, v, tick) {
  const q = fe(w, e), m = mindOf(w, e), n = w.get(e, 'Needs'), race = w.get(e, 'Person').race, S = w.get(e, 'Skills') ?? {}, since = tick - TPD, W = q.w ??= {};
  for (const k in q.d) add(w, e, k, -0.006 - 0.012 * m.curious);          // si nada lo renueva, de a poco se le va
  for (const k in W) { W[k] = r3(W[k] * 0.9); if (W[k] < 0.02) delete W[k]; }
  q.view = r3((q.view ?? 0) * 0.97);
  if (n.hunger < 0.4) wonder(w, e, race === 'orc' || race === 'neander' ? 'hunt' : 'harvest', 0.3);
  if (w.has(e, 'Sick')) wonder(w, e, 'heal', 0.35);
  if (grid.weather === 'rain' || grid.weather === 'snow' || (grid.dryDays ?? 0) > 2) wonder(w, e, 'storm', 0.18);
  for (const L of lifeOf(w, e)) if (L.at > since) { wonder(w, e, L.k === 'killed' || L.k === 'raid' || L.k === 'hit' ? 'war' : L.k === 'exiled' ? 'trick' : 'love', 0.3); if (L.k === 'killed') wonder(w, e, 'death', 0.4); }
  if (w.has(e, 'Grief')) wonder(w, e, 'death', 0.4); if (w.has(e, 'Pregnancy')) wonder(w, e, 'birth', 0.25);
  if (v?.raidedAt != null && v.raidedAt > since) wonder(w, e, 'war', 0.4); if (w.has(e, 'Soldier')) wonder(w, e, 'war', 0.1);
  if (w.get(e, 'Family')?.partner != null) wonder(w, e, 'love', 0.05 + 0.06 * m.social);
  let top = null; for (const k in S) if (typeof S[k] === 'number' && S[k] > (top ? S[top] : 0.12)) top = k;   // de lo que más sabe
  const by = { farm: 'harvest', gather: 'harvest', herd: 'birth', hunt: 'hunt', fish: 'sea', build: 'forge', mine: 'forge', wood: 'storm', trade: 'trick' }[top]; if (by) wonder(w, e, by, 0.13);
  wonder(w, e, 'night', 0.1 * m.nervous); wonder(w, e, 'wise', 0.11 * m.curious); for (const k in LEAN[race]) wonder(w, e, k, LEAN[race][k] * share(e));
}

// ---- inventar ----
function newName(seed) { const used = new Set(gods().list.map(g => g.name)); for (let i = 0; ; i++) { const h = n => hash(seed + i, n, 861), f = h(1) < 0.5, L = f ? EF : EM, n = A[h(2) * A.length | 0].concat(h(3) < 0.35 ? B[h(4) * B.length | 0] : '', L[h(5) * L.length | 0]).replace(/([a-z])\1+/g, '$1'); if (!used.has(n) || i > 60) return { name: n, sex: f ? 'F' : 'M' }; } }
const KIN = { hijo: ['hijo de', 'hija de'], hermano: ['hermano de', 'hermana de'], pareja: ['esposo de', 'esposa de'], rival: ['enemigo de', 'enemiga de'] };
export const kinText = g => { const o = g.kin && godById(g.kin.of); return o ? `${KIN[g.kin.k][g.sex === 'F' ? 1 : 0]} ${o.name}` : null; };
// Uno imagina un dios, si le da muchas vueltas a algo y en su pueblo nadie lo cuida todavía.
export function imagine(w, e, v, tick) {
  const q = fe(w, e), m = mindOf(w, e), town = v.id ?? 0, own = godsOf(town), D = q.d, W = q.w ?? {}; let best = null;
  for (const d of DS) if (W[d] && !own.some(g => g.dom === d) && !Object.keys(D).some(k => D[k] > 0.3 && godById(k)?.dom === d) && (!best || W[d] > W[best])) best = d; if (!best) return null;
  const bent = 0.3 * m.curious + 0.3 * m.social + 0.2 * m.nervous + (hash(e, 9, 862) - 0.5) * 0.4 - 0.4 * (D.you ?? 0); if (bent + W[best] * 0.8 - 0.35 * creed(w, e).c < 0.62 + own.length * 0.15) return null;   // donde ya hay dioses, y al que ya cree en uno, le hace menos falta otro
  const G = gods(), id = ++G.n, N = newName([...nameOf(w, e) + (v.faction?.name ?? '')].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 1e6, hash(e, tick, 863) * 1e6 | 0)), g = { id, ...N, dom: best, trait: hash(id, e, 864) * TRAITS.length | 0, town, by: nameOf(w, e), day: Math.floor(tick / TPD) + 1, why: DOMS[best].why, tales: [] };
  const o = own.length ? own[hash(id, e, 865) * own.length | 0] : null, R = o && hash(id, e, 866);
  if (o) g.kin = { k: R < 0.4 ? 'hijo' : R < 0.65 ? 'hermano' : R < 0.85 && o.sex !== g.sex && !own.some(x => x.kin?.k === 'pareja' && (x.kin.of === o.id || x === o)) ? 'pareja' : 'rival', of: o.id };
  tale(g, tick, DOMS[best].myth[hash(id, e, 867) * 3 | 0].replace('{g}', g.name)); G.list.push(g); delete W[best]; add(w, e, id, 0.7 - 0.4 * creed(w, e).c); q.made = id; q.last = { k: 'made', by: id, at: tick }; return g;
}
// Las historias entre dioses: se cuentan de noche, y explican algo de verdad que pasó ahí.
const PLOT = [(a, b) => `${a.name} y ${b.name} se pelearon tres noches, y nadie ganó`, (a, b) => `${b.name} le hizo una broma a ${a.name}, y todavía se la tiene jurada`, (a, b) => `${a.name} perdió una apuesta con ${b.name} y tuvo que servirle la comida un año`, (a, b) => `${a.name} bajó a buscar a ${b.name} donde no llega la luz, y lo trajo de vuelta`.replace('lo trajo', b.sex === 'F' ? 'la trajo' : 'lo trajo'), (a, b) => `${a.name} le regaló a ${b.name} un anillo que se copia solo cada nueve noches`, (a, b) => `${b.name} se disfrazó de ${a.name} para entrar a una fiesta`];
function fireside(w, v, L, tick) {
  const own = godsOf(v.id ?? 0); if (own.length < 2) return; const t = L.filter(e => { const k = creed(w, e).k; return k && k !== 'you' && mindOf(w, e).social + mindOf(w, e).curious > 0.9; }); if (!t.length) return;
  const e = t[hash(tick, v.id ?? 0, 871) * t.length | 0], a = godById(creed(w, e).k); if (!a) return; const o = own.filter(g => g !== a), b = o[hash(tick, e, 872) * o.length | 0]; if (b && hash(tick, e, 873) < 0.6) tale(a, tick, PLOT[hash(tick, e, 874) * PLOT.length | 0](a, b));
}

export function faithSystem(w, grid, root, tick) {
  if (!root) return; ROOT = root; const B = grid.bolt;
  if (B && !B.told) { B.told = 1; deed(w, root, 'bolt', B.x ?? B.i % grid.w + 0.5, B.y ?? Math.floor(B.i / grid.w) + 0.5, null, tick); }   // también los de las tormentas: ellos no saben cuál es tuyo
  if (tick % 100 !== 25) return;
  if (grid.weather !== root.skySaw) { if (grid.weather === 'rain' && root.skySaw) deed(w, root, 'rain', 0, 0, null, tick); root.skySaw = grid.weather; }
  const h = hourOf(tick), day = Math.floor(tick / TPD); if (h < 20 || h >= 23.5) return; let all = null;
  for (const v of allVillages(root)) {
    if (!v.center || v.faithDay === day) continue; v.faithDay = day; all ??= folkOf(w); const L = all.filter(e => townId(w, e) === (v.id ?? 0) && grown(w, e)); for (const e of L) dayLived(w, e, grid, v, tick);
    const G = [...L].sort((a, b) => Math.max(0, ...Object.values(fe(w, b).w)) - Math.max(0, ...Object.values(fe(w, a).w)));
    for (const e of G) { const g = imagine(w, e, v, tick); if (!g) continue; log(v, tick, `${g.by} contó que hay ${g.sex === 'F' ? 'una' : 'un'} ${godTitle(g)}: ${g.name}`);
      for (const o of L) if (o !== e && !w.get(o, 'Brain').asleep) { const p = w.get(e, 'Position'), n = mindOf(w, o); if (near(w, o, p.x, p.y, 9)) add(w, o, g.id, clamp(0.16 + 0.35 * opinion(w, o, e) + 0.2 * n.social - 0.2 * n.curious - 0.4 * (feOf(w, o)?.d.you ?? 0), 0, 0.4)); } break; }
    fireside(w, v, L, tick);
  }
}

// ---- en palabras ----
const cap1 = t => t[0].toUpperCase() + t.slice(1);
const creedText = k => (k === 'you' ? 'en vos' : k ? `en ${godById(k)?.name ?? 'un dios que ya nadie nombra'}` : 'en nada');
const icon = k => (k === 'you' ? 'crown' : k && godById(k) ? DOMS[godById(k).dom].icon : 'think');
export function faithRows(w, v) {
  const t = v.id ?? 0, L = folkOf(w).filter(e => townId(w, e) === t && grown(w, e)); if (!L.length) return null;
  const N = {}; let her = 0; for (const e of L) { const k = creed(w, e).k ?? ''; N[k] = (N[k] ?? 0) + 1; if (feOf(w, e)?.called && L.some(o => believesHeretic(w, o, e))) her++; }
  const T = Object.entries(N).sort((a, b) => b[1] - a[1]), own = godsOf(t).sort((a, b) => a.id - b.id), some = L.length - (N[''] ?? 0), views = L.map(e => feOf(w, e)?.view ?? 0), mean = views.reduce((a, b) => a + b, 0) / L.length;
  const who = T.map(([k, n]) => [icon(k), `${n} de ${L.length}`, `${k ? 'Creen' : 'No creen'} ${creedText(k || null)}:`]);
  if (her) who.push(['tense', `${her}`, 'Tratados de herejes:']); if (Math.abs(mean) > 0.05) who.push([mean > 0 ? 'heart' : 'tense', mean > 0 ? 'la mayoría siente que los cuidás' : 'la mayoría te tiene por cruel', 'Qué piensan de vos:']);
  const list = own.map(g => ({ g, head: g.name, rows: [[DOMS[g.dom].icon, `${cap1(godTitle(g))}, y es ${TRAITS[g.trait][g.sex === 'F' ? 1 : 0]}${kinText(g) ? `. ${cap1(kinText(g))}` : ''}`, ''], ...g.tales.slice(-3).reverse().map(q => ['book', q.text, '']), ['pals', `${g.by}, el día ${g.day}, cuando ${g.why}`, 'Quién lo contó primero:']] }));
  const M = T.find(q => q[0]); return { sum: !some ? 'Todavía no creen en ningún dios' : M[1] * 2 > L.length ? `La mayoría cree ${creedText(M[0])}` : 'Creen en cosas distintas', who, gods: list };
}
const LAST = {
  gift: q => (q.by === 'you' ? 'siente que lo ayudaste' : `cree que lo ayudó ${godById(q.by)?.name}`), voice: () => 'oyó una voz y cree que eras vos', test: q => `cree que ${godById(q.by)?.name} lo puso a prueba`, guilt: () => 'cree que lo castigaste porque hizo algo mal', betrayed: () => 'creía en vos, lo castigaste y ya no sabe qué pensar',
  fear: (q, n) => (n ? `vio cómo castigabas a ${n} y te tiene miedo` : 'lo castigaste y desde ahí te tiene miedo'), firm: () => 'lo castigaste y ahora cree más que antes en lo suyo', defy: () => 'lo castigaste y no piensa seguirte', cruel: (q, n) => `vio cómo castigabas a ${n ?? 'un vecino'} y le pareció cruel`, deserved: (q, n) => `vio cómo castigabas a ${n ?? 'un vecino'} y cree que lo merecía por hereje`,
  deserves: (q, n) => `vio cómo castigabas a ${n ?? 'un vecino'} y cree que por algo fue`,
  saw: q => `cree que ${DEEDS[q.what][4]} fue cosa ${q.by === 'you' ? 'tuya' : `de ${godById(q.by)?.name}`}`, sawgood: q => `cree que ${DEEDS[q.what][4]} fue cosa ${q.by === 'you' ? 'tuya' : `de ${godById(q.by)?.name}`}`, hide: () => 'lo trataron de hereje y ahora cree a escondidas', recant: q => `lo trataron de hereje y empezó a creer ${creedText(q.by)}`, stands: () => 'lo trataron de hereje y no piensa cambiar', open: () => 'dejó de esconder en qué cree', caught: (q, n) => `${n ?? 'un vecino'} lo vio rezar a escondidas`, toppled: q => `volteó el altar ${q.by === 'you' ? 'tuyo' : `de ${godById(q.by)?.name}`}`, made: q => `imaginó a ${godById(q.by)?.name} y se lo cuenta a todos`,
};
// Lo último que le pasó con lo que cree, para explicar en qué cree el pueblo (explain.js). null si ya quedó viejo.
export function lastFaith(w, e, tick) {
  const q = feOf(w, e)?.last; if (!q || tick - q.at > 3 * TPD || !LAST[q.k]) return null; const t = LAST[q.k](q, q.who != null && w.has(q.who, 'Person') ? nameOf(w, q.who) : null);
  return { at: q.at, text: F(w, e) ? t.replace(/\blo (ayud|castig|cuid|puso|escuch|trat|vio)/g, 'la $1') : t };
}
export const heardFaith = q => (q.r === 'heretic' ? 'que creer distinto es de herejes' : q.k === 'you' ? 'que alguien los mira desde arriba' : q.k ? `la historia de ${godById(q.k)?.name ?? 'un dios'}` : 'que no cree en ningún dios');
// Para la ficha de cada uno.
export function creedRows(w, e, tick) {
  const c = creed(w, e), q = feOf(w, e), f = F(w, e), g = c.k && c.k !== 'you' ? godById(c.k) : null, rows = [], fresh = x => x && tick - x.at < 3 * TPD, nm = x => (x != null && w.has(x, 'Person') ? nameOf(w, x) : null);
  rows.push([icon(c.k), c.k ? `${c.c > 0.7 ? 'Cree con todo' : c.c > 0.5 ? 'Cree' : 'Cree un poco'} ${creedText(c.k)}${g ? `, ${godTitle(g)}` : ''}` : q && c.c > 0.12 ? 'Tiene dudas, pero no cree en ningún dios' : 'No cree en ningún dios', '']);
  const also = q ? Object.entries(q.d).filter(([k, x]) => k !== c.k && x >= SURE && (k === 'you' || godById(k))).map(([k]) => creedText(k).slice(3)) : []; if (also.length) rows.push(['star', also.join(', '), 'También cree en:']);
  if (q && Math.abs(q.view ?? 0) > 0.12) rows.push([q.view > 0 ? 'heart' : 'tense', q.view > 0.4 ? 'que sos bueno y lo cuidás' : q.view > 0 ? 'que sos bueno' : q.view < -0.4 ? 'que sos cruel' : 'que hay que tenerte cuidado', 'Piensa de vos:']);
  if (fresh(q?.last) && LAST[q.last.k]) rows.push(['book', LAST[q.last.k](q.last, nm(q.last.who)), 'Lo último:']);
  if (q?.pray) rows.push(['think', `${askText(w, q.pray)}, y se lo pidió ${q.pray.k === 'you' ? q.pray.air ? 'a quien quiera escuchar' : 'a vos' : `a ${godById(q.pray.k)?.name}`}`, 'Pidió:']); else if (fresh(q?.prayed)) rows.push(['think', prayedText(w, e, q.prayed), `Pidió ${askText(w, q.prayed)}:`]);
  const gr = giveRow(w, e, tick); if (gr) rows.push(gr); const lr = lifeRow(w, e, tick); if (lr) rows.push(lr); const zr = zealRow(w, e, tick); if (zr) rows.push(zr); const dr = dreadRow(w, e, tick); if (dr) rows.push(dr);
  if (fresh(q?.clash)) rows.push(['tense', `trató de hereje a ${q.clash.name}`, 'Discusión:']); if (fresh(q?.called)) rows.push(['tense', `${q.called.name} ${f ? 'la' : 'lo'} trató de hereje`, 'Discusión:']);
  if (c.k && grown(w, e)) rows.push(['pals', tolerance(w, e) < HARSH ? 'le parecen herejes' : tolerance(w, e) < 0.4 ? 'no le gustan mucho' : 'cada uno con lo suyo', 'Los que creen otra cosa:']);
  const fix = t => (f ? t.replace(/\blo (ayud|castig|cuid|puso|escuch|trat|vio)/g, 'la $1') : t); return { icon: icon(c.k), sum: rows[0][1], rows: rows.map(([a, b, d]) => [a, fix(b), d]) };
}

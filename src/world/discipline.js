// El jefe de los soldados y lo que pasa cuando uno le dice que no (31 dic). Quien guía el pueblo es como un presidente: decide si hay guerra y pide el ataque.
// A los soldados los manda otro, su jefe, que eligen ellos entre los que quieren mandar (choose). El jefe también piensa: puede contestarle que no a quien guía.
// · Quien guía, según cómo es: el generoso lo acepta, el justo lo releva a la segunda y el tirano enseguida (refused).
// · El jefe con el soldado que no quiso ir (handle): el generoso habla con él; el justo lo reta, después le da tareas feas y al final lo saca; el tirano amenaza
//   y elige a uno como ejemplo. Echar o matar lo tiene que aprobar quien guía, que puede perdonarlo (example); la condena sigue como todas (orders.js).
// · Si la mitad o más se planta, el que escucha frena el ataque y los deja descansar unos días (v.raidRest).
// Por qué así: en Francia, en 1917, los que no quisieron atacar siguieron defendiendo, casi ninguna condena se cumplió y se arregló con descanso
// (en.wikipedia.org/wiki/1917_French_Army_mutinies); en Roma el castigo iba de a poco (imperiumromanum.pl, «penalties and rewards»); y se escapan menos los
// que se quieren entre ellos (nber.org/papers/w10425). El que no quiere atacar igual defiende su pueblo: eso no cambia.
// En las demás razas también hay quien manda a los guerreros, cada una a su manera (war-chief.js). Se guarda igual, en village.captain.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { bond, opinion } from './social.js';
import { nameOf } from './family.js';
import { allVillages, factionOf } from './kingdoms.js';
import { temperOf } from './society.js?v=952';
import { deciders, freeWay } from './polity.js?v=952';
import { rankLabel } from './realm.js?v=952';
import { humOf, kin } from './brawl.js?v=952';
import { adultsOf, sentence } from './orders.js?v=952';
import { joinsRaid, raidTired, rulesWill } from './own-call.js?v=952';

const FORGET = 8 * TPD, REST = 3 * TPD, MIN = 3, clip = x => Math.max(0, Math.min(1, x));
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', first = (w, e) => nameOf(w, e).split(' ')[0];
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const title = (w, L) => `${fem(w, L) ? 'La' : 'El'} ${rankLabel(w, L)} ${nameOf(w, L)}`, low = s => s[0].toLowerCase() + s.slice(1), to = s => `a ${s}`.replace(/^a el /, 'al ');
const chiefWord = (w, e) => (fem(w, e) ? 'jefa de los soldados' : 'jefe de los soldados');
const stress = (w, e, d) => { const M = w.get(e, 'Mood'); if (M) M.stress = clip(M.stress + d); };
const lives = (w, v, e) => e != null && w.has(e, 'Health') && !w.has(e, 'Carcass') && (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0);
const say = (w, e, how, by, tick) => { humOf(w.get(e, 'Brain')).scold = { how, by, name: nameOf(w, by), at: tick }; };

const held = (w, e) => w.get(e, 'Brain')?.captive != null && w.get(e, 'Brain').captive !== false;                  // preso en otro pueblo: ni manda ni lo mandan
export const soldiersOf = (w, v) => [...w.query('Soldier', 'Health', 'Home', 'Brain')].filter(e => lives(w, v, e) && !held(w, e));
// Quien manda a los soldados, o null. Hay jefe desde tres soldados.
export const captainOf = (w, v) => (v && lives(w, v, v.captain) && (v.race === 'neander' || w.has(v.captain, 'Soldier')) && !held(w, v.captain) ? v.captain : null);

// Lo eligen ellos: a quién quieren y respetan más, entre los que tienen ganas de mandar.
const respect = (w, L, c) => L.reduce((s, o) => s + (o === c ? 0 : opinion(w, o, c)), 0) / Math.max(1, L.length - 1) + 0.35 * mindOf(w, c).bold + Math.min(0.25, (w.get(c, 'Soldier').xp ?? 0) / 400);
const liked = (w, L, c) => { const O = L.filter(o => o !== c); return O.reduce((s, o) => s + opinion(w, o, c), 0) / Math.max(1, O.length); };
function choose(w, v, L, tick) {
  const C = captainOf(w, v), others = L.filter(o => o !== C);
  if (C != null && !others.length) return;
  if (C != null) {
    if (tick - (v.capAt ?? 0) < 2 * TPD || liked(w, others, C) > -0.25) return;           // le dan un par de días antes de sacarlo
    log(v, tick, `Los soldados no quisieron más a ${nameOf(w, C)} como ${fem(w, C) ? 'jefa' : 'jefe'}`); v.captain = null; (v.capNo ??= {})[C] = tick + 8 * TPD;
  }
  if (C == null) v.captain = null;
  if (L.length < MIN) return;
  const can = L.filter(e => e !== v.leader && rulesWill(w, e) > 0.42 && !(tick < v.capNo?.[e]) && liked(w, L, e) > -0.1); if (!can.length) return;   // si no quieren a ninguno, les habla quien guía
  v.captain = can.sort((a, b) => respect(w, L, b) - respect(w, L, a) || a - b)[0]; v.capAt = tick;
  log(v, tick, `Los soldados eligieron a ${nameOf(w, v.captain)} para que los mande`);
}

// Lo propuso quien juega y lo votaron los soldados (proposals.js).
export function nameCaptain(w, v, e, tick) { const C = captainOf(w, v); v.captain = e; v.capAt = tick; if (C != null && C !== e) bond(w, C, e, -0.12, false); }
// Para explicar quién los manda (explain.js): cuánto lo quieren los soldados y quién más podría.
export const likedBy = (w, L, c) => L.filter(o => o !== c && opinion(w, o, c) > 0.1);
export const couldLead = (w, v, L, tick) => L.filter(e => e !== v.leader && e !== v.captain && rulesWill(w, e) > 0.42 && !(tick < v.capNo?.[e]));

// ---- el pedido de quien guía ----
// Devuelve los que van. Vacío: no va nadie (y ya quedó contado por qué).
export function muster(w, grid, v, raid, L, tick, foe) {
  const R = lives(w, v, v.leader) ? v.leader : null, C = captainOf(w, v), boss = C ?? R, who = R == null ? 'El pueblo' : deciders(w, v).length > 1 ? (v.polity?.k === 'folk' ? 'La asamblea' : 'El consejo') : title(w, R);
  if (C != null && L.includes(C) && !joinsRaid(w, v, C, raid, L, tick)) {                // el jefe piensa primero: sin él no sale nadie
    const tired = raidTired(w, C, tick) > 0;
    log(v, tick, `${who} pidió atacar ${foe}, pero ${nameOf(w, C)}, ${chiefWord(w, C)}, le dijo que no${tired ? ': su gente está cansada' : ''}`);
    if (R != null && R !== C) refused(w, v, R, C, tick);
    v.raidRest = tick + TPD; return [];
  }
  const go = L.filter(e => joinsRaid(w, v, e, raid, L, tick)), no = L.filter(e => !go.includes(e) && e !== boss);
  if (boss == null || !no.length) return go;
  const t = temperOf(w, boss), many = no.length >= 2 && no.length * 2 >= L.length;
  if (many && t !== 'tirano' && (t === 'generoso' || mindOf(w, boss).social > 0.5)) {    // se plantó la mitad: los escucha
    v.raidRest = tick + REST; for (const e of no) { bond(w, e, boss, 0.05, false); say(w, e, 'escucha', boss, tick); stress(w, e, -0.1); }
    log(v, tick, `${no.length} de ${L.length} soldados no quisieron atacar ${foe}. ${nameOf(w, boss)} los escuchó, frenó el ataque y los dejó descansar`); return [];
  }
  handle(w, grid, v, boss, no, many, tick);
  for (const g of go) for (const e of no) if (g !== boss && opinion(w, g, e) < 0.35) bond(w, g, e, -0.04, false);   // al que va le molesta el que se queda, salvo que sean amigos
  return go;
}
// El jefe de los soldados le dijo que no a quien guía.
function refused(w, v, R, C, tick) {
  const t = temperOf(w, R), H = humOf(w.get(R, 'Brain')), d = mark(w, H, C, tick), out = t === 'tirano' || (t === 'justo' && d.n >= 2 && opinion(w, R, C) < 0.5);
  bond(w, R, C, t === 'tirano' ? -0.15 : -0.04, false); say(w, C, out ? 'releva' : t === 'generoso' ? 'acepta' : 'insiste', R, tick);
  if (!out) return;
  v.captain = null; (v.capNo ??= {})[C] = tick + 8 * TPD; bond(w, C, R, -0.2, false);
  for (const o of soldiersOf(w, v)) if (o !== C) bond(w, o, R, -Math.max(0, opinion(w, o, C)) * 0.25, false);        // a los que lo quieren les cae mal
  log(v, tick, `${title(w, R)} le sacó el mando de los soldados a ${nameOf(w, C)} por no hacerle caso`);
}
// Cuántas veces le dijo que no. Se olvida a los ocho días.
function mark(w, H, e, tick) {
  const D = (H.defied ??= {}); for (const k of Object.keys(D)) if (tick - D[k].at > FORGET || !w.has(+k, 'Health')) delete D[k];
  const d = (D[e] ??= { n: 0 }); d.n++; d.at = tick; return d;
}
function handle(w, grid, v, boss, no, many, tick) {
  const t = temperOf(w, boss), H = humOf(w.get(boss, 'Brain')), n = new Map(no.map(e => [e, mark(w, H, e, tick).n]));
  if (t === 'tirano') {
    for (const e of no) { say(w, e, 'amenaza', boss, tick); bond(w, e, boss, -0.12, false); stress(w, e, 0.1); }
    v.fear = clip((v.fear ?? 0) + 0.08);
    const worst = no.filter(e => !kin(w, boss, e) && (many || n.get(e) >= 2)).sort((a, b) => opinion(w, boss, a) - opinion(w, boss, b) || a - b)[0];
    if (worst != null) example(w, grid, v, boss, worst, tick); else log(v, tick, `${nameOf(w, boss)} amenazó a los soldados que no quisieron atacar`);
    return;
  }
  for (const e of no) {
    if (t === 'generoso') { say(w, e, 'habla', boss, tick); bond(w, e, boss, 0.04, false); stress(w, e, -0.05); continue; }
    if (n.get(e) === 1) { say(w, e, 'reta', boss, tick); bond(w, e, boss, -0.03, false); }
    else if (n.get(e) === 2) chores(w, v, boss, e, tick);
    else { say(w, e, 'saca', boss, tick); leaveArms(w, e, tick); bond(w, e, boss, -0.08, false); log(v, tick, `${nameOf(w, boss)} sacó a ${nameOf(w, e)} de los soldados: ya le había dicho que no varias veces`); }
  }
}
const leaveArms = (w, e, tick) => { w.remove(e, 'Soldier'); w.get(e, 'Brain').armsNo = tick + 6 * TPD; };
// Un día de tareas feas. El que no lo aguanta deja las armas: nadie lo obliga.
function chores(w, v, boss, e, tick) {
  if (mindOf(w, e).bold > 0.7 && opinion(w, e, boss) < 0) { say(w, e, 'renuncia', boss, tick); leaveArms(w, e, tick); log(v, tick, `${nameOf(w, boss)} mandó a ${nameOf(w, e)} a hacer tareas de castigo por no querer atacar, y prefirió dejar las armas`); return; }
  humOf(w.get(e, 'Brain')).duty = { task: v.lowFood ? 'gatherer' : e % 2 ? 'miner' : 'logger', until: tick + TPD }; say(w, e, 'castiga', boss, tick); bond(w, e, boss, -0.05, false);
  log(v, tick, `${nameOf(w, boss)} mandó a ${nameOf(w, e)} a hacer tareas de castigo por un día, por no querer atacar`);
}
export const dutyOf = (b, tick) => (b?.hum?.duty && tick < b.hum.duty.until ? b.hum.duty.task : null);
// El castigo grande lo aprueba quien guía. El generoso perdona; el justo no mata a nadie y solo echa si hay poco aprecio; el tirano deja hacer.
function example(w, grid, v, boss, e, tick) {
  const R = lives(w, v, v.leader) ? v.leader : null, people = adultsOf(w, v).length; if (R == null || R === e || v.sentence || people < 4) return;
  let kind = mindOf(w, boss).bold > 0.6 && people >= 10 && tick - (v.killAt ?? -1e9) > 4 * TPD ? 'kill' : 'exile';
  const t = temperOf(w, R), pity = t === 'generoso' || kin(w, R, e) || (t === 'justo' && opinion(w, R, e) > -0.1);
  if (R !== boss) log(v, tick, `${nameOf(w, boss)}, ${chiefWord(w, boss)}, quiso ${kind === 'kill' ? 'condenar a muerte' : 'echar'} a ${nameOf(w, e)} por no ir a atacar`);
  if (pity && R !== boss) {
    log(v, tick, `${title(w, R)} no lo permitió y perdonó a ${nameOf(w, e)}`); say(w, e, 'perdona', R, tick); bond(w, e, R, 0.2, false); bond(w, boss, R, -0.08, false); return;
  }
  if (t === 'justo' || !freeWay(w.get(R, 'Leader')?.pol)) kind = 'exile';                // al que lo pusieron los demás no se le permite matar (polity.js)
  for (const o of soldiersOf(w, v)) if (o !== e && o !== boss) bond(w, o, boss, -(0.04 + Math.max(0, opinion(w, o, e)) * 0.4), false);   // sus compañeros no se lo perdonan al jefe
  sentence({ w, grid, tick, village: v }, R, e, kind);
}

// Cada tanto: eligen jefe, y al terminar una salida el jefe les agradece a los que fueron y habla con los que se volvieron antes.
export function disciplineSystem(w, grid, root, tick) {
  if (tick % 150) return;
  for (const v of allVillages(root)) {
    if (v.race) continue;
    const L = soldiersOf(w, v); if (L.length || v.captain != null) choose(w, v, L, tick);
    const W = v.raidWent; if (!W || tick < W.until) continue; v.raidWent = null;
    const boss = captainOf(w, v) ?? (lives(w, v, v.leader) ? v.leader : null), S = W.go.filter(e => lives(w, v, e) && !held(w, e)), ran = S.filter(e => w.get(e, 'Brain').raidSay?.ran), kept = S.filter(e => !ran.includes(e));
    for (const a of kept) for (const b of kept) if (a < b) bond(w, a, b, 0.05);          // pelear juntos los une
    if (boss == null) continue;
    for (const e of kept) if (e !== boss) { bond(w, e, boss, 0.05); say(w, e, 'gracias', boss, tick); }
    const out = ran.filter(e => e !== boss && w.has(e, 'Soldier')); if (out.length) handle(w, grid, v, boss, out, false, tick);
  }
}

// ---- en palabras ----
export function disciplineThought(w, e, tick) {
  const b = w.get(e, 'Brain'), S = b.hum?.scold; if (!S || tick - S.at > 0.5 * TPD) return ''; const q = S.name.split(' ')[0];
  if (dutyOf(b, tick)) return `${q} me dio tareas de castigo. Igual no me arrepiento.`;
  return { habla: `${q} me preguntó por qué no quise ir. Me escuchó.`, escucha: `${q} nos escuchó. Ahora toca descansar.`, reta: `${q} me retó por no ir. Igual voy a cuidar el pueblo.`, saca: `${q} me sacó de los soldados. Mejor así.`, renuncia: 'Prefiero dejar las armas a que me traten así.',
    amenaza: mindOf(w, e).nervous > 0.5 ? `${q} me da miedo. La próxima quizás tenga que ir.` : `${q} no me va a asustar.`, perdona: `${q} me salvó. No me lo olvido.`, gracias: `${q} nos agradeció. Volvimos juntos.`,
    releva: `${q} me sacó el mando. No iba a mandar a mi gente a morir.`, acepta: `Le dije que no a ${q} y lo entendió.`, insiste: `Le dije que no a ${q}. No le gustó nada.` }[S.how] ?? '';
}
// Para la ficha del soldado: quién lo manda y qué pasó la última vez. [etiqueta, texto]
export function armyRows(w, v, e, tick) {
  const out = [], C = captainOf(w, v), S = w.get(e, 'Brain').hum?.scold, f = fem(w, e), o = f ? 'a' : 'o', la = f ? 'la' : 'lo';
  if (C === e) out.push(['Manda', 'Los soldados l' + (f ? 'a' : 'o') + ' eligieron para que los mande']); else if (C != null) out.push(['Le hace caso a', nameOf(w, C)]);
  if (S && tick - S.at < 4 * TPD) out.push([S.name, { habla: 'habló con ' + (f ? 'ella' : 'él') + ' porque no quiso atacar', escucha: 'escuchó a los que no querían atacar y frenó el ataque', reta: `${la} retó por no querer atacar`, castiga: `${la} mandó a hacer tareas de castigo por no querer atacar`,
    amenaza: `${la} amenazó por no querer atacar`, perdona: `${la} perdonó cuando ${la} querían castigar`, gracias: 'le agradeció por haber ido a pelear', releva: `le sacó el mando`, acepta: 'aceptó que le dijera que no', insiste: 'se enojó porque le dijo que no' }[S.how] ?? '']);
  return out.filter(r => r[1]);
}
export const armyLine = (w, v) => { const C = captainOf(w, v); return C != null ? `${nameOf(w, C)} manda a los soldados` : ''; };

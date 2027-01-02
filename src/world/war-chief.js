// Quién manda a los guerreros en cada raza (31 dic): no es quien guía el pueblo, igual que en la gente (discipline.js), y cada raza lo elige y lo trata a su manera.
// · Orcos: el caudillo se gana con hazañas. Si otro hizo más y se anima, le saca el lugar; y si vuelve sin nada o con muertos, los suyos lo dejan.
// · Enanos: juran seguir al que lleva más tiempo con las armas y en quien confían. Un juramento cuesta romperlo. Quien no va queda debiéndole una marcha.
// · Elfos: hablan hasta que nadie se opone. Si a uno no le cae bien, buscan a otro; si no se ponen de acuerdo, no hay. Al que no va le preguntan por qué.
// · Aliens: les toca un par de días a cada uno de los que quieren. A nadie se lo reta.
// · Neandertales: no tienen guerreros. A cazar los guía quien más caza trajo, y a los que lo quieren les dan más ganas de ir con él.
// La raza empuja, pero pesa el carácter de cada uno: hay orcos que perdonan y elfos que se enojan (harsh). Quien manda puede decirle que no a quien guía (asked).
// De dónde sale: entre los germanos el rey era por familia y el jefe de guerra por valiente, y mandaba más con el ejemplo que con órdenes (Tácito, «Germania», 7:
// sourcebooks.web.fordham.edu/source/tacitus1.asp); los cheroquis tenían un jefe para la paz y otro para la guerra (en.wikipedia.org/wiki/Cherokee_military_history).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { useOf } from './customs.js?v=910';
import { captainOf, soldiersOf } from './discipline.js?v=910';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { factionOf } from './kingdoms.js';
import { humOf } from './brawl.js?v=910';
import { rulesWill } from './own-call.js?v=910';
import { adultsOf, rulerOf, rulerText } from './peoples.js?v=910';
import { fame } from './renown.js?v=910';
import { bond, opinion } from './social.js';
import { temperOf } from './society.js?v=910';

const TURN = 2 * TPD, clip = x => Math.max(0, Math.min(1, x)), cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const log = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); if (v.log.length > 40) v.log.shift(); };
const stress = (w, e, d) => { const M = w.get(e, 'Mood'); if (M) M.stress = clip(M.stress + d); };
const say = (w, e, how, by, tick) => { humOf(w.get(e, 'Brain')).scold = { how, by, name: nameOf(w, by), at: tick }; };
const TITLE = { orc: ['Caudillo de guerra', 'Caudilla de guerra'], dwarf: ['Capitán de los guerreros', 'Capitana de los guerreros'], elf: ['Voz de los centinelas', 'Voz de los centinelas'], alien: ['Luz de guardia', 'Luz de guardia'], neander: ['Guía de la caza', 'Guía de la caza'] };
export const CRY = { orc: '¡Por el tótem!', dwarf: '¡Hombro con hombro!', elf: 'Juntos, y en silencio', alien: '¡Todos la misma luz!' };
export const HOW = {
  orc: 'Se gana con hazañas, y si les va mal, los guerreros buscan a otro', dwarf: 'Los guerreros juran seguir a alguien: confían en quien lleva más tiempo con las armas', elf: 'Los centinelas hablan hasta que nadie se opone',
  alien: 'Le toca un par de días a cada uno de los que quieren', neander: 'A cazar siguen a quien más caza trajo',
};
export const chiefTitle = (w, v, e) => TITLE[v?.race]?.[fem(w, e) ? 1 : 0] ?? '';
const hunts = (w, e) => w.get(e, 'Brain').hunts ?? 0;
const crewOf = (w, v) => (v.race === 'neander' ? adultsOf(w, v).filter(e => hunts(w, e) > 0 || w.has(e, 'Spear')) : soldiersOf(w, v));

// ---- a quién eligen ----
const liked = (w, L, c) => { const O = L.filter(o => o !== c); return O.reduce((s, o) => s + opinion(w, o, c), 0) / Math.max(1, O.length); };
// Lo que hizo con las armas: lo que peleó, lo que mató y las marchas que salieron bien. La fama también cuenta, para el que se enteró.
const deeds = (w, e) => { const s = w.get(e, 'Soldier'); return (s?.xp ?? 0) / 250 + (s?.kills ?? 0) * 0.12 + (s?.wins ?? 0) * 0.3; };
const glory = (w, L, e) => deeds(w, e) + 0.3 * mindOf(w, e).bold + 0.2 * L.reduce((s, o) => s + (o === e ? 0 : fame(w, o, e)), 0) / Math.max(1, L.length - 1);
const PICK = {
  orc: (w, L, e) => glory(w, L, e) + 0.3 * liked(w, L, e),
  dwarf: (w, L, e, tick) => 0.7 * liked(w, L, e) + Math.min(0.4, (tick - (w.get(e, 'Soldier').since ?? tick)) / TPD * 0.05) + 0.25 * (1 - mindOf(w, e).nervous) + 0.3 * deeds(w, e),
  elf: (w, L, e) => 0.8 * liked(w, L, e) + 0.4 * (1 - mindOf(w, e).nervous) + 0.25 * mindOf(w, e).social,
  neander: (w, L, e) => 0.12 * hunts(w, e) + 0.4 * liked(w, L, e),
};
function name(w, v, e, tick, text) { v.captain = e; v.capAt = tick; if (text) log(v, tick, text); feel(w, e, 'orgullo', v.race === 'neander' ? `los suyos ${fem(w, e) ? 'la' : 'lo'} siguen a cazar` : 'ahora manda a los guerreros', tick, 400); }
function drop(w, v, C, tick, text, days = 6) { v.captain = null; (v.capNo ??= {})[C] = tick + days * TPD; log(v, tick, text); }
function choose(w, v, tick) {
  const L = crewOf(w, v), R = rulerOf(w, v), was = v.captain; let C = captainOf(w, v); if (C != null && C === R) { drop(w, v, C, tick, `${nameOf(w, C)} ahora guía a los suyos: ${v.race === 'neander' ? 'para cazar' : 'los guerreros'} van a seguir a otro`, 0); C = null; }
  if (C == null && was != null) { v.captain = null; const gone = !w.has(was, 'Health') || w.has(was, 'Carcass'); if (gone) for (const e of L) { stress(w, e, 0.08); if (opinion(w, e, was) > 0.3) feel(w, e, 'tristeza', v.race === 'neander' ? 'murió quien los guiaba a cazar' : 'murió quien los mandaba', tick, 500); } }
  if (L.length < 2) return;
  const race = v.race, can = L.filter(e => e !== R && !(tick < v.capNo?.[e]) && rulesWill(w, e) > (race === 'alien' || race === 'neander' ? 0.3 : 0.4)); if (!can.length) return;
  if (race === 'alien') {                                                  // por turnos: a quien hace más que no le toca
    if (C != null && (tick - (v.capAt ?? 0) < TURN || v.band || v.went)) return; const T = (v.capTurn ??= {}); for (const k of Object.keys(T)) if (!w.has(+k, 'Health')) delete T[k];
    const e = can.filter(e => e !== C).sort((a, b) => (T[a] ?? -1) - (T[b] ?? -1) || a - b)[0]; if (e == null) return; T[e] = tick; name(w, v, e, tick, C == null ? `${nameOf(w, e)} es la luz de guardia: después le toca a otro` : null); return;
  }
  const by = PICK[race], best = Q => Q.map(e => [by(w, L, e, tick), e]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0]?.[1];
  if (C != null && (v.band || v.went)) return;                             // en plena marcha nadie lo cambia
  if (C != null) {
    if (tick - (v.capAt ?? 0) < TPD) return; const l = liked(w, L, C);
    if (race === 'orc') {                                                  // otro hizo más que él, y se anima a decírselo
      const e = can.filter(e => e !== C && mindOf(w, e).bold > 0.5 && glory(w, L, e) > glory(w, L, C) + 0.3).sort((a, b) => glory(w, L, b) - glory(w, L, a))[0];
      if (e != null) { bond(w, C, e, -0.12, false); feel(w, C, 'tristeza', 'otro lo pasó en hazañas', tick, 400); name(w, v, e, tick, `${nameOf(w, e)} contó sus hazañas delante de todos y nadie pudo decir más: ahora los guerreros lo siguen a él, y no a ${nameOf(w, C)}`.replace('lo siguen a él', fem(w, e) ? 'la siguen a ella' : 'lo siguen a él')); return; }
    }
    if (race === 'neander') { const e = best(can); if (e !== C && by(w, L, e) > by(w, L, C) + 0.35) name(w, v, e, tick, `Para cazar ahora siguen a ${nameOf(w, e)}, que trajo más que nadie`); return; }
    if (l > { orc: -0.25, dwarf: -0.5, elf: -0.2 }[race]) return;           // a los enanos les cuesta romper lo que juraron
    drop(w, v, C, tick, { orc: `Los guerreros no quieren seguir más a ${nameOf(w, C)}`, dwarf: `Los guerreros rompieron el juramento que le habían hecho a ${nameOf(w, C)}: ya no confían`, elf: `Los centinelas hablaron, y ${nameOf(w, C)} deja de ser su voz` }[race]); return;
  }
  const ok = race === 'elf' ? can.filter(e => L.every(o => o === e || opinion(w, o, e) > -0.15)) : can.filter(e => liked(w, L, e) > -0.15), e = best(ok); if (e == null || (race === 'neander' && !hunts(w, e))) return;
  name(w, v, e, tick, { orc: `Los guerreros siguen a ${nameOf(w, e)}: nadie tiene más hazañas para contar`, dwarf: `Los guerreros golpearon sus escudos y juraron seguir a ${nameOf(w, e)}`, elf: `Los centinelas hablaron hasta que nadie se opuso: ${nameOf(w, e)} es su voz`, neander: `Para cazar siguen a ${nameOf(w, e)}, que es quien más caza trajo` }[race]);
}

// ---- quien guía le pide marchar ----
// Devuelve quién llama a los suyos, o null si no sale nadie. sent: la guerra la pidió quien juega; entonces, si quien manda no quiere, los llama quien guía.
const PUSH = { orc: 0.12, dwarf: 0, elf: -0.08, alien: -0.12 };
export function asked(w, v, u, tick, sent, fitTo) {
  const R = rulerOf(w, v), C = v.race && v.race !== 'neander' ? captainOf(w, v) : null; if (C == null || C === R || R == null || w.get(C, 'Brain').march || !fitTo(w, C, tick)) return R;
  const S = soldiersOf(w, v), m = mindOf(w, C), H = humOf(w.get(C, 'Brain')), was = (H.led ?? []).filter(t => tick - t < 4 * TPD), hurt = S.filter(e => { const h = w.get(e, 'Health'); return h.hp < h.max * 0.6; }).length / Math.max(1, S.length);
  const want = 0.22 + 0.5 * m.bold + 0.3 * opinion(w, C, R) + (PUSH[v.race] ?? 0) + 0.15 * useOf(w, C, 'arms') - 0.4 * hurt - 0.08 * was.length - (temperOf(w, C) === 'generoso' ? 0.05 : 0), U = factionOf(u).name;
  if (want > 0.45) { H.led = [...was, tick]; log(v, tick, `${cap(rulerText(w, v, R))} le pidió a ${nameOf(w, C)} que lleve a los suyos contra ${U}, y aceptó`); return C; }
  const why = hurt > 0.3 ? 'tiene gente lastimada' : was.length > 1 ? 'su gente está cansada' : opinion(w, C, R) < -0.1 ? 'no confía en quien se lo pide' : 'no quiere que maten a los suyos';
  const self = sent || (v.race === 'orc' && mindOf(w, R).bold > 0.6 && fitTo(w, R, tick)), t = temperOf(w, R);   // un jefe orco bravo no espera a nadie
  log(v, tick, `${cap(rulerText(w, v, R))} le pidió a ${nameOf(w, C)} que lleve a los suyos contra ${U}, y le dijo que no: ${why}${self ? '. Los llamó igual, por su cuenta' : ''}`);
  bond(w, R, C, t === 'tirano' ? -0.15 : v.race === 'elf' || v.race === 'alien' || t === 'generoso' ? 0 : -0.05, false); say(w, C, 'rNo', R, tick);
  if (v.race === 'orc') for (const o of S) if (o !== C) bond(w, o, C, mindOf(w, o).bold > 0.65 ? -0.08 : 0.04, false);   // el bravo lo ve flojo; el que no quería ir se lo agradece
  return self ? R : null;
}
// Al que juró una marcha le pesa.
export const vowed = (w, e, tick) => { const V = w.get(e, 'Brain').hum?.vow; return V && tick < V.until ? 0.15 : 0; };

// ---- los que no fueron ----
const HARD = { orc: 0.12, dwarf: 0.05, elf: -0.1, alien: -0.15 };
const harsh = (w, v, C, e) => ({ tirano: 0.55, justo: 0.25, generoso: 0 }[temperOf(w, C)] ?? 0.25) + (HARD[v.race] ?? 0) + 0.3 * (mindOf(w, C).bold - 0.5) - 0.35 * Math.max(0, opinion(w, C, e));
function answer(w, v, C, e, tick) {
  const k = harsh(w, v, C, e), kind = v.race === 'elf' || v.race === 'alien';
  if (k > 0.42) { say(w, e, 'rEnoja', C, tick); bond(w, e, C, -0.1, false); bond(w, C, e, -0.08, false); stress(w, e, 0.08); return 'enoja'; }
  if (!kind && k < 0.18) { say(w, e, 'rDeja', C, tick); bond(w, e, C, 0.03, false); return 'deja'; }
  if (v.race === 'orc') { const m = mindOf(w, e); say(w, e, 'rBurla', C, tick); bond(w, e, C, -0.05, false); stress(w, e, 0.05 * (0.5 + m.nervous)); return 'burla'; }
  if (v.race === 'dwarf') {                                                // jurar que va a la próxima lo decide él
    if (opinion(w, e, C) > -0.15 && mindOf(w, e).social > 0.3) { humOf(w.get(e, 'Brain')).vow = { until: tick + 6 * TPD, to: C }; say(w, e, 'rJura', C, tick); return 'jura'; }
    say(w, e, 'rNiega', C, tick); bond(w, C, e, -0.1, false); return 'niega';
  }
  if (v.race === 'elf') { say(w, e, 'rPregunta', C, tick); bond(w, e, C, 0.04, false); stress(w, e, -0.05); return 'pregunta'; }
  say(w, e, 'rLuz', C, tick); stress(w, e, -0.08); stress(w, C, -0.04); return 'luz';
}
const TOLD = { enoja: (n, c) => `${c} se enojó con ${n} por no ir a pelear`, burla: (n, c) => `${c} se burló de ${n} por no ir a pelear`, jura: n => `${n} no fue a pelear, y juró que va a ir a la próxima`, niega: (n, c) => `${n} no fue a pelear ni quiso jurarle nada a ${c}`, pregunta: (n, c, la) => `${c} le preguntó a ${n} por qué no quiso ir a pelear, y ${la} escuchó` };
export function left(w, v, B, tick) {
  if (!v.race) return; const who = adultsOf(w, v).filter(e => w.get(e, 'Brain').march?.what === 'raid'); v.went = { at: B.at, left: B.left, to: B.to, by: B.by, who, race: v.race };
  const C = captainOf(w, v); if (C == null || B.by !== C) return;
  for (const e of soldiersOf(w, v)) {
    const c = w.get(e, 'Brain').called, h = w.get(e, 'Health'); if (e === C || c?.at !== B.at || !c.no || h.hp < h.max * 0.7) continue;   // al lastimado nadie le dice nada
    const r = answer(w, v, C, e, tick); if (TOLD[r]) log(v, tick, TOLD[r](nameOf(w, e), nameOf(w, C), fem(w, e) ? 'la' : 'lo'));
  }
  for (const e of who) { const h = w.get(e, 'Brain').hum; if (h?.vow) h.vow = undefined; }                                  // cumplió
}
// Volvieron todos (o los que quedaron): cómo les fue cambia lo que piensan de quien los llevó.
function back(w, v, W, tick) {
  v.went = null; const ok = e => w.has(e, 'Health') && !w.has(e, 'Carcass'), home = W.who.filter(ok), dead = W.who.filter(e => !ok(e)).length, won = (v.relations?.[W.to]?.sated ?? -1) >= W.left, C = W.by;
  for (const a of home) for (const b of home) if (a < b) bond(w, a, b, 0.05);
  if (won) for (const e of home) { const s = w.get(e, 'Soldier'); if (s) s.wins = (s.wins ?? 0) + 1; }
  if (!ok(C) || C !== captainOf(w, v)) return;
  for (const e of home) if (e !== C) {
    const d = v.race === 'orc' ? (won ? 0.08 : -0.12) - dead * 0.05 : v.race === 'dwarf' ? 0.05 : v.race === 'elf' ? 0.02 - dead * 0.1 : 0.03 - dead * 0.05; bond(w, e, C, d, false); say(w, e, won ? 'rBien' : dead ? 'rMuertos' : 'rNada', C, tick);
  }
  if (dead) { stress(w, C, 0.15); feel(w, C, 'tristeza', dead === 1 ? 'uno de los suyos no volvió' : `${dead} de los suyos no volvieron`, tick, TPD / 3); }
  const n = nameOf(w, C), some = home.length > 1;
  if (some) log(v, tick, { orc: won ? `${n} volvió con los suyos, y lo cuentan alrededor del fuego` : `${n} volvió sin nada: los guerreros ${fem(w, C) ? 'la' : 'lo'} miran mal`, dwarf: dead ? `${n} nombró uno por uno a los que no volvieron` : `${n} los trajo a todos de vuelta`, elf: `${n} habló con cada uno de los que volvieron`, alien: `${n} juntó su luz con la de los que volvieron` }[v.race] ?? `${n} volvió con los suyos`);
}

// Cada 10 pasos, desde race-war.js.
export function chiefSystem(w, towns, tick) {
  for (const v of towns) {
    if (!v.race) continue; if (v.band?.left && v.went?.at !== v.band.at) left(w, v, v.band, tick);
    if (v.went && !v.went.who.some(e => w.has(e, 'Health') && !w.has(e, 'Carcass') && w.get(e, 'Brain')?.march)) back(w, v, v.went, tick);
    if (tick % 150 === 0) choose(w, v, tick);
  }
}
// Cuántas ganas más le dan de hacer lo suyo al lado de quien los manda, si esa persona está en eso y la quiere. (army-jobs.js, neander-jobs.js)
export function alongside(w, v, e, job) { const C = captainOf(w, v); return C == null || C === e || w.get(C, 'Brain').job?.type !== job ? 0 : 0.12 * Math.max(-0.5, opinion(w, e, C)); }

// ---- en palabras ----
export function chiefThought(w, e, tick) {
  const b = w.get(e, 'Brain'), S = b.hum?.scold; if (!S || S.how[0] !== 'r' || tick - S.at > 0.5 * TPD) return ''; const q = S.name.split(' ')[0], m = mindOf(w, e);
  return { rNo: `Le dije que no a ${q}. A los míos los cuido yo.`, rEnoja: `${q} se enojó conmigo. Igual no iba a ir.`, rDeja: `${q} no me dijo nada por no ir. Se lo agradezco.`, rBurla: m.bold > 0.6 ? `Que ${q} se ría. Ya va a ver.` : m.nervous > 0.5 ? `Todos se rieron de mí. Y ${q} más que nadie.` : `${q} se burla, pero yo sigo entero.`,
    rJura: `Le di mi palabra a ${q}: a la próxima voy.`, rNiega: `A ${q} no le debo nada.`, rPregunta: `${q} me preguntó qué me pasaba, y me escuchó.`, rLuz: `${q} apoyó su luz en la mía. Ya no me siento mal.`,
    rBien: `Con ${q} se vuelve entero, y con algo en las manos.`, rMuertos: `No volvimos todos. No sé si ${q} hizo bien.`, rNada: `Tanto caminar atrás de ${q} para nada.` }[S.how] ?? '';
}
export function chiefRows(w, v, e, tick) {
  const out = [], C = captainOf(w, v), S = w.get(e, 'Brain').hum?.scold, la = fem(w, e) ? 'la' : 'lo', V = w.get(e, 'Brain').hum?.vow, seek = v.race === 'neander';
  if (C === e) out.push([chiefTitle(w, v, e), HOW[v.race]]); else if (C != null && (!seek || hunts(w, e))) out.push([seek ? 'Para cazar sigue a' : v.race === 'dwarf' ? 'Le juró a' : v.race === 'elf' ? 'Habla por todos' : v.race === 'alien' ? 'Está de guardia' : 'Pelea detrás de', nameOf(w, C)]);
  if (V && tick < V.until) out.push(['Dio su palabra', 'va a ir a la próxima marcha']);
  if (S?.how[0] === 'r' && tick - S.at < 4 * TPD) out.push([S.name, { rNo: 'le pidió marchar, y le dijo que no', rEnoja: `se enojó porque no fue a pelear`, rDeja: 'no le dijo nada por no ir a pelear', rBurla: `se burló porque no fue a pelear`, rJura: 'aceptó su palabra de ir a la próxima', rNiega: 'le pidió que jurara ir a la próxima, y no quiso', rPregunta: 'le preguntó por qué no quiso ir, y ' + la + ' escuchó', rLuz: `${la} calmó con su luz`, rBien: `${la} llevó a pelear, y les fue bien`, rMuertos: `${la} llevó a pelear, y no volvieron todos`, rNada: `${la} llevó a pelear, y volvieron sin nada` }[S.how] ?? '']);
  return out.filter(r => r[1]);
}
export const chiefLine = (w, v) => { const C = captainOf(w, v); return C == null ? '' : v.race === 'neander' ? `Para cazar siguen a ${nameOf(w, C)}` : `${chiefTitle(w, v, C)}: ${nameOf(w, C)}`; };

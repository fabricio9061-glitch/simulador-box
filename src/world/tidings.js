// Las noticias. Lo pidió el dueño (31 dic): que lo que pasa en un pueblo no lo sepan todos a la vez. Se entera el que estuvo ahí, y los demás cuando alguien se lo
// cuenta; algunos no se enteran nunca. Y sobre lo mismo, cada uno saca su conclusión.
// · En la gente de verdad más de la mitad de lo que se charla es sobre otras personas (Dunbar, 2004, doi.org/10.1037/1089-2680.8.2.100), y lo nuevo se cuenta mucho al
//   principio y deja de interesar en días. Por eso lo viejo casi no se cuenta, y el que anda solo se entera tarde o nunca.
// · Lo que cada uno sabe vive en su cabeza: Brain.hum.news = [{ id, k, t, at, got, from, fromN, saw, c, d, take, b }]
//     k: 'raid' (los atacaron), 'deal' (un trato), 'aid' (les trajeron comida), 'exile' (quien manda castigó a alguien) · t: en qué pueblo pasó
//     at: cuándo pasó · got: cuándo se enteró · saw: 1 si estuvo, 2 si solo oyó el grito · c: cuánto lo cree, de 0 a 1 · d: lo que sabe del asunto · take: cómo lo tomó
//     did: lo que le dejó, para deshacerlo si cambia de idea · arg: con quiénes ya discutió que no fue así · was: qué creía antes y quién le hizo cambiar de idea
//     way, guilt: lo que hace con uno de los suyos que mató (world/blame.js) · mum: por qué se lo calla · lied: { why, who } si miente, y a quién le echa la culpa · hush: quién se lo contó en secreto
//   'war' (guerra, paz o alianza con otro reino; d.st: 'war', 'peace', 'ally' o 'broke'). El que no se enteró sigue creyendo lo de antes: ver believes.
//   'theft' (alguien le sacó comida a otro) y 'liar' (descubrieron a uno que mintió) son noticias de personas: d.who es de quién se habla.
// · hum.liars = { quién: { at, k } }: a quién ya no le cree tanto.
// · Lo de todos los días (v841): 'beast' (alguien se cruzó con una fiera; d.end: 'ran' corrió, 'stood' le hizo frente, 'killed' la mató, 'hunt' volvió de cazar algo grande),
//   'brawl' (dos se fueron a las manos; d.who empezó, d.won ganó) y 'pair' (dos formaron pareja, o alguien los vio siempre juntos y sacó su conclusión: d.sure). Antes solo eran
//   noticia las guerras, los ataques, los tratos y los castigos: en un pueblo tranquilo no había de qué hablar, ni qué agrandar, ni por qué mentir. De día la gente de verdad
//   habla sobre todo de los demás y de quién hizo qué (Wiessner, 2014, doi.org/10.1073/pnas.1404212111), y la mayoría de las mentiras son para quedar mejor (DePaulo, 1996).
//   Un invento (slander) es un 'theft' que no pasó: en v.talk lleva d.made, quién lo inventó.
// · 'flesh' (v898): alguien comió del cuerpo de un muerto, o mató para eso (world/cannibal.js). d.vict: el muerto; kill, tried: 1 o 0; poor: por hambre; near: { quién: qué era el muerto para él }.
//   d es suyo: el que oyó el grito no sabe quién salió a pelear hasta que alguien se lo dice. Nunca leas la noticia de otro para decidir por este.
// · v.brew: el ataque que está pasando y quién ve qué. v.talk: lo que pasó de verdad, solo para la ficha y para el que extraña a alguien que echaron.
// Lo que cambia, siempre a través de esa persona: lo que quiere a quien guía o al que los defendió (social.js), cómo ve a los otros (life.js) y su costumbre (customs.js).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { aName, mindOf } from '../ai/mind.js';
import { SPECIES } from '../data/species.js';
import { byKey, idOf } from '../ai/temper.js';
import { spite } from '../ai/own-way.js?v=951';
import { lifeStage } from '../entities/spawn.js';
import { nameOf } from './family.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalOf, capitalsOf, realmId, sameRealm, townsOf } from './realm.js?v=951';
import { rulerOf } from './peoples.js?v=951';
import { bond, foesOf, friendsOf, opinion } from './social.js';
import { feel } from './feelings.js';
import { invaders } from './invaders.js?v=951';
import { exiledOne, lived, tieWord, viewOf, wary, lifeOf } from './life.js?v=951';
import { WHY, kin, wrong } from './brawl.js?v=951';
import { learnUse } from './customs.js?v=951';
import { mourns } from './unicorn-folk.js?v=951';
import { toldSlain } from './unicorn-curse.js?v=951';

const EYES = 13, MAX = 14, KEEP = 12 * TPD, BELIEVE = 0.3, EVERY = 60;
const FRESH = 3 * TPD;                                                     // a los tres días de empezada una guerra ya la da por sabida cualquiera
const CLOSE = 0.12;                                                       // desde cuánto cariño se les nota
// De qué bicho vale la pena contar que uno se lo cruzó: de los que le hacen algo a una persona. Un pato que se enoja, no.
const FEARED = new Set(['wolf', 'bear', 'polar', 'lion', 'jaguar', 'caiman', 'boar', 'cerdoli', 'moose', 'elephant', 'gorilla', 'viper', 'cobra', 'boa', 'hyena', 'shark', 'orca', 'dragon', 'kraken', 'camazotz', 'bigfoot']);
const HEAT = { flesh: 1.3, war: 1.2, raid: 1, exile: 1, theft: 0.8, brawl: 0.75, pair: 0.65, liar: 0.6, beast: 0.6, aid: 0.7, deal: 0.45 };                  // cuánto da que hablar
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, id = v => v?.id ?? 0, cap = s => s[0].toUpperCase() + s.slice(1);
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', at = (w, e) => w.get(e, 'Position');
const gap = (w, a, b) => { const p = at(w, a), q = at(w, b); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 1e9; };
const GRUDGE = new Set(['flesh', 'theft', 'liar', 'brawl', 'beast']);
const DAILY = new Set(['beast', 'brawl', 'pair', 'theft', 'liar']);
const ABOUT = new Set(['flesh', 'exile', 'theft', 'liar', 'brawl', 'pair', 'beast']);                         // se habla de alguien: no se lo cuentan a esa persona
const byId = (root, t) => allVillages(root).find(v => id(v) === t) ?? null;
const tally = (grid, k) => { if (grid) { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; } };
const up = b => b && !b.asleep && !b.mad?.z;                                // despierto y en sus cabales
const alive = (w, e) => e != null && w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass');
const talks = (w, e) => { const a = w.get(e, 'Age'); return !a || a.ticks > 0.15 * SPECIES.human.adultDays * TPD; };   // el bebé no cuenta ni entiende
export const newsOf = (w, e) => w.get(e, 'Brain')?.hum?.news ?? [];
const find = (w, e, n) => newsOf(w, e).find(q => q.id === n) ?? null;
// Cuánto le interesa todavía: lo de su pueblo más, y cada día que pasa menos.
// El que le tiene cariño a alguien le avisa lo que andan diciendo de él, si es que le robó a otro.
const warns = (w, a, o, N) => N.k === 'theft' && N.d.who === o && N.d.vict !== a && opinion(w, a, o) > 0.35;
const mates = (w, e, d) => { const p = w.get(e, 'Family')?.partner; return p != null && (p === d.who || p === d.wth) && e !== d.who && e !== d.wth; };
const taken = (w, d) => [d.who, d.wth].some(x => { const p = w.get(x, 'Family')?.partner; return p != null && p !== d.who && p !== d.wth; });   // alguno de los dos ya tiene pareja, y no es el otro
const heat = (w, e, N, tick) => HEAT[N.k] * (N.t === townOf(w, e) || N.k === 'war' ? 1 : 0.5) * Math.exp(-(tick - N.at) / (2.2 * TPD));

// ---- cómo lo toma cada uno ----
// Compiten varias maneras de tomárselo y gana la que más va con él. h: su propio modo, siempre el mismo ante la misma noticia.
const ours = (root, a, b) => { const p = byId(root, a), q = byId(root, b); return !!p && !!q && sameRealm(p, q); };
function takeOf(w, e, N, root) {
  if (N.c < BELIEVE) return 'doubt'; if (N.t !== townOf(w, e) && !(N.k === 'war' && ours(root, N.t, townOf(w, e)))) return 'far';
  const d = N.d, m = mindOf(w, e), S = {}, op = o => (o != null && w.has(o, 'Person') ? opinion(w, e, o) : 0), h = k => 0.22 * hash(e, N.at, k.length * 31 + k.charCodeAt(0));
  if (N.k === 'raid') {
    const L = rulerOf(w, byId(root, N.t)); N.b = L ?? undefined;
    if (d.me) S.proud = 0.35 + 0.45 * m.bold;
    if (L != null && L !== e && w.has(L, 'Person')) S.blame = 0.18 + 0.2 * m.nervous + 0.15 * m.bold - 0.6 * op(L) + (d.boss === 'hid' ? 0.35 : d.boss === 'fought' ? -0.4 : 0) + 0.5 * wary(w, e, L, N.got).k;
    if (d.foe != null) S.foe = 0.22 + 0.4 * m.bold + 0.2 * spite(w, e) - 0.4 * viewOf(w, e, d.race ?? null, d.foe, N.got).k;
    if (d.hero != null && d.hero !== e) S.hero = 0.22 + 0.4 * m.social + 0.15 * m.curious + 0.35 * op(d.hero);
    const big = clamp((d.n ?? 3) - 3, 0, 8) * 0.03;                        // cuantos más dice que eran, más miedo
    S.fear = 0.12 + 0.6 * m.nervous + 0.25 * (1 - m.bold) + big; S.calm = 0.2 + 0.3 * (1 - m.nervous) + 0.25 * (1 - m.active) - big;
  } else if (N.k === 'deal') {
    const V = viewOf(w, e, d.race ?? null, d.foe, N.got).k; S.gain = 0.25 + 0.35 * m.social + 0.3 * m.curious + 0.4 * V; S.wary = 0.12 + 0.4 * m.nervous + 0.3 * (1 - m.social) - 0.4 * V; S.calm = 0.3 + 0.3 * (1 - m.curious);
  } else if (N.k === 'aid') {
    S.thanks = 0.35 + 0.5 * m.social; S.shame = 0.1 + 0.45 * m.bold + 0.35 * (1 - m.social) + 0.15 * spite(w, e);
  } else if (N.k === 'war') {
    const L = rulerOf(w, byId(root, N.t)), V = viewOf(w, e, d.race ?? null, d.foe, N.got).k; N.b = L ?? undefined; S.calm = 0.2 + 0.25 * (1 - m.active);
    if (d.st === 'war') { S.fear = 0.05 + 0.55 * m.nervous + 0.2 * (1 - m.bold); S.ready = 0.1 + 0.5 * m.bold + 0.25 * spite(w, e) - 0.5 * V; if (L != null && L !== e) S.blame = 0.2 + 0.3 * m.social + 0.3 * V - 0.6 * op(L); }
    else if (d.st === 'peace') { S.relief = 0.3 + 0.3 * m.social + 0.25 * m.nervous + 0.3 * V; S.wary = 0.15 + 0.3 * m.bold + 0.3 * spite(w, e) - 0.5 * V; }
    else { S.gain = d.st === 'ally' ? 0.3 + 0.4 * m.social + 0.4 * V : 0; S.wary = 0.15 + 0.35 * m.nervous + 0.2 * (1 - m.social) - 0.3 * V; }
  } else if (N.k === 'beast') {
    if (d.who === e) return 'own'; const o = op(d.who), big = 0.05 * clamp((d.n ?? 1) - 1, 0, 4) + (d.big ? 0.12 : 0), fled = d.end === 'ran';
    const ache = d.beast === 'unicorn' && d.end === 'hunt' ? mourns(w, e) : 0; if (d.beast === 'unicorn' && d.end === 'hunt') S.mad = 0.15 + 0.2 * m.social + 1.1 * ache - 0.5 * o;   // mató al unicornio (world/unicorn-folk.js)
    if (!fled) S.awe = -ache + 0.18 + 0.3 * m.social + 0.2 * m.curious + 0.35 * o + big; else S.mock = 0.12 + 0.35 * m.bold + 0.2 * spite(w, e) - 0.6 * o;
    if (d.end !== 'hunt') S.fear = 0.08 + 0.5 * m.nervous + 0.2 * (1 - m.bold) + big; S.calm = 0.25 + 0.25 * (1 - m.active);
  } else if (N.k === 'brawl') {
    if (d.who === e || d.vict === e) return 'own'; const a = op(d.who), b = op(d.vict);
    S.mad = 0.2 + 0.2 * m.social + 0.4 * b - 0.7 * a + (tieWord(w, e, d.vict) ? 0.4 : 0); S.pity = 0.1 + 0.15 * m.bold + 0.6 * a - 0.4 * b + (tieWord(w, e, d.who) ? 0.4 : 0); S.calm = 0.25 + 0.25 * (1 - m.active);
  } else if (N.k === 'pair') {
    if (d.who === e || d.wth === e) return 'own'; if (mates(w, e, d)) return m.nervous + 0.4 * (1 - m.social) + 0.3 * N.c > 0.6 ? 'jealous' : 'trust';
    S.glad = 0.2 + 0.35 * m.social + 0.3 * (op(d.who) + op(d.wth)) - (taken(w, d) ? 0.5 : 0); S.scold = taken(w, d) ? 0.35 + 0.2 * m.nervous + 0.2 * spite(w, e) : 0; S.calm = 0.3 + 0.25 * (1 - m.curious);
  } else if (N.k === 'flesh') {
    if (d.who === e) return 'own'; if (d.vict === e) return 'mad'; const o = op(d.who), R = d.near?.[e] ?? (d.vict != null && w.has(d.vict, 'Person') ? tieWord(w, e, d.vict) : null), dear = R === 'amigo' ? 0.6 : R ? 1 : 0, mine = tieWord(w, e, d.who) ? 0.45 : 0;
    if (d.kill || d.tried) { S.mad = 0.35 + 0.3 * m.bold + 0.15 * m.social + dear - 0.4 * o; S.fear = 0.3 + 0.5 * m.nervous + 0.2 * (1 - m.bold) - 0.2 * o; S.horror = 0.35 + 0.25 * m.social + 0.1 * m.nervous - 0.2 * o; S.pity = -0.5 + o + mine; }
    else { S.horror = 0.22 + 0.4 * m.nervous + 0.15 * (1 - m.social) - 0.4 * o; S.mad = 0.1 + 0.1 * m.bold + 0.9 * dear - 0.5 * o; S.pity = 0.15 + 0.45 * m.social + 0.5 * o + mine + ((w.get(e, 'Needs')?.hunger ?? 1) < 0.25 ? 0.3 : 0) + (w.get(e, 'Brain').flesh?.n ? 0.4 : 0) - 0.4 * dear; S.calm = 0.05 + 0.2 * (1 - m.active); }   // el que también pasa hambre lo entiende más
  } else if (N.k === 'theft' || N.k === 'liar') {
    if (d.who === e || d.vict === e) return 'own'; if (N.k === 'liar' && N.saw === 1) return 'mad'; const o = op(d.who);
    S.mad = 0.28 + 0.2 * m.bold + 0.5 * op(d.vict) - 0.7 * o; S.pity = 0.12 + 0.35 * m.social + 0.6 * o + (d.poor ? 0.2 : 0); S.calm = 0.2 + 0.3 * (1 - m.active);
  } else {
    if (d.who === e || d.by === e) return 'own';
    const love = op(d.who), like = op(d.by), out = d.how === 'spared' ? -0.5 : 0;
    S.unfair = 0.25 + 0.25 * m.social + 0.8 * love - 0.5 * like + (d.how === 'dead' ? 0.25 : 0) + (tieWord(w, e, d.who) ? 0.8 : 0) + out;
    S.fair = 0.15 - 0.8 * love + 0.6 * like + 0.2 * (1 - m.social) + (d.voted ? 0.3 : 0) - out;
    S.fear = 0.1 + 0.5 * m.nervous - 0.25 * m.bold + (d.how === 'dead' ? 0.2 : 0) + out; S.calm = 0.2 + 0.25 * (1 - m.active);
  }
  let best = 'calm', bs = -9; for (const k in S) { const s = S[k] + h(k); if (s > bs) { bs = s; best = k; } }
  return best;
}
// Lo que le deja. c: el que lo vio, entero; al que se lo contaron, según cuánto lo creyó.
const ARMS = { proud: 1.3, foe: 1.35, fear: 1.2, hero: 1, blame: 0.85, calm: 0.45 }, HOST = { foe: 1.6, fear: 1.2, proud: 0.7, hero: 0.7, blame: 0.7, calm: 0.3 };
// Lo malo que solo se oyó pesa cada vez menos: del que ya se piensa mal, un cuento más casi no cambia nada. Para odiar a alguien hay que haber visto o vivido algo.
const love = (w, e, N, o, k) => { if (k < 0 && N.saw !== 1) k *= clamp(1 + 2.2 * opinion(w, e, o), 0, 1); bond(w, e, o, k, false); N.did = [o, r2(k)]; };
const distrust = (w, e, o, k, tick) => { const L = ((w.get(e, 'Brain').hum ??= { y: {} }).liars ??= {}); L[o] = { at: tick, k: r2(clamp((L[o]?.k ?? 0) * 0.6 + k, 0, 1)) }; };
// Cuánto le cree a alguien, por las veces que lo agarró mintiendo (1: como a cualquiera). Con los días se lo vuelve a ganar.
export const faithIn = (w, e, o, tick) => { const q = w.get(e, 'Brain')?.hum?.liars?.[o]; return q ? 1 - 0.65 * q.k * Math.exp(-(tick - q.at) / (6 * TPD)) : 1; };
function settle(w, e, N, tick, again = 0) {                               // again: ya lo sabía y cambió de idea
  const { take, d } = N, c = N.c * (again || 1), m = mindOf(w, e), M = w.get(e, 'Mood'), told = N.saw === 1 ? {} : { told: N.fromN?.split(' ')[0] }; if (take === 'doubt' || take === 'far') return;
  if (N.k === 'raid') {
    learnUse(w, e, 'raids', c, { arms: ARMS[take], host: HOST[take], trade: HOST[take] });
    if (take === 'blame') love(w, e, N, N.b, -0.2 * c);
    else if (take === 'hero') love(w, e, N, d.hero, 0.22 * c);
    else if (take === 'proud') feel(w, e, 'orgullo', 'defendió a los suyos', tick, TPD / 4);
    else if (take === 'foe') lived(w, e, { k: 'raid', who: null, tie: 'yo', by: null, name: d.place, town: d.foe, place: d.place, race: d.race ?? null, w: 0.55 * c, ...told }, tick);
    else if (take === 'fear' && M) { M.stress = Math.min(0.9, M.stress + 0.12 * c); feel(w, e, 'miedo', 'atacaron su pueblo', tick, 400); }
  } else if (N.k === 'deal') learnUse(w, e, 'deals', c, take === 'gain' ? { trade: 1.45 } : take === 'wary' ? { trade: -0.3, arms: -0.5, host: -1 } : { trade: 0.7 });
  else if (N.k === 'aid') {
    learnUse(w, e, 'aids', c, take === 'thanks' ? { host: 1.15 } : { host: 0.2, trade: 0.4 });
    if (take === 'thanks') lived(w, e, { k: 'aid', who: null, tie: 'yo', by: null, name: d.place, town: d.foe, place: d.place, race: d.race ?? null, w: 0.5 * c, ...told }, tick);
  } else if (N.k === 'war') {
    if (take === 'blame') love(w, e, N, N.b, -0.12 * c);
    else if (take === 'fear' && M) { M.stress = Math.min(0.9, M.stress + 0.1 * c); feel(w, e, 'miedo', `empezó la guerra con ${d.place}`, tick, 400); }
    else if (take === 'relief' && M) { M.stress = Math.max(0, M.stress - 0.15 * c); feel(w, e, 'alegria', `terminó la guerra con ${d.place}`, tick, 400); }
  } else if (N.k === 'beast') {
    if (take === 'mad') { love(w, e, N, d.who, -0.25 * c); feel(w, e, 'tristeza', `${d.name} mató al unicornio`, tick, TPD / 4); toldSlain(w, e, tick); } else if (take === 'awe') love(w, e, N, d.who, 0.09 * c); else if (take === 'mock') love(w, e, N, d.who, -0.05 * c); else if (take === 'fear' && M) M.stress = Math.min(0.9, M.stress + 0.05 * c);
  } else if (N.k === 'brawl') { if (take === 'mad') love(w, e, N, d.who, -0.1 * c); }
  else if (N.k === 'pair') {
    const x = d.who === w.get(e, 'Family')?.partner ? d.wth : d.who;
    if (take === 'jealous' && w.has(x, 'Person')) { love(w, e, N, x, -0.15 * c); wrong(w, e, x, 'celos', tick, 0.2 + 0.35 * m.nervous * c); } else if (take === 'scold') { love(w, e, N, d.who, -0.05 * c); }
  } else if (N.k === 'theft') {
    if (d.who === e && N.saw !== 1 && !again) { feel(w, e, 'enojo', 'dicen que robó comida, y no es cierto', tick, 400); expose(w, HERE?.root, e, d.vict, 'made', N, tick); return; }   // él sabe que no fue: se enoja con el que dice que le robaron
    if (take === 'mad') love(w, e, N, d.who, -0.16 * c);
    else if (d.vict === e && N.saw !== 1 && w.has(d.who, 'Person')) { love(w, e, N, d.who, -0.2 * c); wrong(w, e, d.who, 'robo', tick, 0.5 * c); }   // recién ahora se entera de quién fue
  } else if (N.k === 'flesh') {
    if (take === 'own') { if (N.saw !== 1 && !again) feel(w, e, 'miedo', 'saben lo que hizo', tick, 600); return; }
    const bad = d.kill || d.tried ? 1 : 0, R = d.near?.[e]; if (w.has(d.who, 'Person')) love(w, e, N, d.who, -({ mad: 0.45, horror: 0.3, fear: 0.25, pity: 0.04, calm: 0.08 }[take] ?? 0.1) * (bad ? 1.8 : 1) * c);
    if (M) M.stress = Math.min(0.95, M.stress + ({ fear: 0.16, horror: 0.14, mad: 0.1 }[take] ?? 0.05) * (bad ? 1.4 : 1) * c);
    feel(w, e, take === 'mad' ? 'enojo' : take === 'pity' ? 'tristeza' : 'miedo', bad ? `${d.name} ${d.kill ? 'mató' : 'quiso matar'} a ${d.victN}` : `${d.name} comió del cuerpo de ${d.victN}`, tick, TPD / 5);
    if (take === 'mad' && (R || d.vict === e) && w.has(d.who, 'Person')) wrong(w, e, d.who, bad ? 'muerte' : 'cuerpo', tick, (bad ? 0.9 : 0.55) * c);
    if (R && d.kill) lived(w, e, { k: 'killed', who: d.victN, tie: R, fem: d.victF, by: d.who, name: d.name, town: N.t, w: 0.9 * c, ...told }, tick);
  } else if (N.k === 'liar') {
    if (N.saw !== 1) { if (take === 'mad') love(w, e, N, d.who, -0.12 * c); if (take !== 'pity') distrust(w, e, d.who, 0.5 * c, tick); }
  } else {
    if (!again && (d.how === 'dead' || d.how === 'gone' || d.how === 'fled')) exiledOne(w, e, { ...d, town: N.t }, tick, told.told);   // a los suyos no se les va (life.js)
    if (d.voted || take === 'own') return;                                // lo decidió el pueblo: nadie le echa la culpa a quien manda
    const k = d.how === 'dead' ? 1 : d.kind === 'kill' ? 0.6 : 0.4, dear = opinion(w, e, d.who) + (tieWord(w, e, d.who) ? 0.3 : 0);
    if (w.has(d.by, 'Person')) love(w, e, N, d.by, (take === 'fair' ? 0.05 : take === 'calm' ? -0.03 : take === 'fear' ? -0.08 : -(0.1 + Math.max(0, dear) * 0.5)) * k * c);
    if (M) M.stress = Math.min(1, M.stress + (take === 'fear' ? 0.18 : take === 'unfair' ? 0.12 : 0.03) * k);
    ((w.get(e, 'Brain').hum ??= { y: {} }).tyranny = { who: d.name, by: d.by, how: d.how, at: tick, F: d.F });
  }
}
// ---- cuando dos cuentan distinto ----
// En qué no coinciden: 'n' cuántos eran, 'foe' quiénes fueron, 'hero' quién salió a pelear, 'boss' qué hizo quien manda, 'how' cómo terminó, 'who' quién fue, 'ran' si uno que dice que peleó salió corriendo.
export function differs(p, q) {
  const out = [], no = k => p[k] != null && q[k] != null && p[k] !== q[k];
  if (p.n && q.n && Math.max(p.n, q.n) >= Math.min(p.n, q.n) * 1.5 && Math.abs(p.n - q.n) > 1) out.push('n');
  if (p.pals && q.solo || q.pals && p.solo) out.push('solo');
  if (p.runs?.includes(q.hero) || q.runs?.includes(p.hero)) out.push('ran');
  for (const k of ['foe', 'hero', 'boss', 'how', 'who', 'end', 'won', 'beast', 'kill']) if (no(k)) out.push(k);
  return out;
}
// Cambia de idea. Lo que ya había sentido se le va, pero no del todo: en la gente de verdad lo primero que se creyó sigue pesando aunque después se aclare.
function undo(w, e, N) {
  const X = w.get(e, 'Brain').hum?.wrong; if (N.k === 'flesh' && X?.who === N.d.who && (X.why === 'muerte' || X.why === 'cuerpo')) w.get(e, 'Brain').hum.wrong = undefined; if (N.k === 'theft' && N.d.vict === e && X?.why === 'robo' && X.who === N.d.who) w.get(e, 'Brain').hum.wrong = undefined;
  if (N.did && w.has(N.did[0], 'Person')) bond(w, e, N.did[0], -0.6 * N.did[1], false); N.did = undefined;
  if (N.k === 'raid' && N.take === 'foe') for (const q of lifeOf(w, e)) if (q.k === 'raid' && q.town === N.d.foe) q.w = r2(q.w * 0.4);
}
function change(w, root, e, N, d, from, c, tick) {
  const was = differs(N.d, d), old = N.d, take = N.take, had = N.did, liar = N.from, lie = liar != null && liar !== from ? caught(w, e, d, old, liar) : null; undo(w, e, N);
  N.was = { k: was[0], d: { n: old.n, place: old.place, heroN: old.heroN, boss: old.boss, how: old.how, name: old.name, end: old.end, kill: old.kill, wonN: old.wonN, beast: old.beast }, from, at: tick };
  N.d = { ...old, ...d }; if (N.d.pals && N.d.solo) { if (d.solo) delete N.d.pals; else delete N.d.solo; } if (N.d.runs?.includes(N.d.hero)) { if (d.runs?.includes(N.d.hero)) { delete N.d.hero; delete N.d.heroN; delete N.d.heroF; } else N.d.runs = N.d.runs.filter(x => x !== d.hero); }   // o peleó o corrió: se queda con lo último
  N.c = c; if (from != null) { N.from = from; N.fromN = nameOf(w, from); } N.got = tick;
  N.take = takeOf(w, e, N, root); if (N.take !== take || had || was.includes('foe') || was.includes('who')) settle(w, e, N, tick, 0.7);
  if (N.k === 'flesh' && N.d.who !== old.who) { N.way = N.guilt = undefined; for (const q of lifeOf(w, e)) if (q.k === 'killed' && q.by === old.who && q.who === old.victN) { q.by = N.d.who; q.name = N.d.name; } }   // creía que había sido otro
  if (d.how === 'dead' && old.how !== 'dead') for (const q of lifeOf(w, e)) if (q.k === 'exiled' && q.who === d.name) q.dead = true;
  if (lie) expose(w, root, e, liar, lie, N, tick);
}
// Se entera. how: { saw } o { from: quién se lo contó, c: cuánto lo cree }. Devuelve si para él era nuevo.
export function hear(w, root, e, F, d, how, tick) {
  const b = w.get(e, 'Brain'); if (!b || !alive(w, e)) return false;
  const H = (b.hum ??= { y: {} }), L = (H.news ??= []), old = L.find(q => q.id === F.id), c = r2(clamp(how.c ?? 1, 0, 1));
  if (old) {                                                              // no lo creía, y se lo cuenta otro: empieza a creer
    if (how.from == null) return false;
    if (old.take !== 'doubt') return argue(w, root, e, old, d, how, c, tick); if (how.from === old.from) return false;
    old.c = r2(1 - (1 - old.c) * (1 - c)); if (old.c < BELIEVE) { old.from = how.from; return false; }
    Object.assign(old, { d: { ...d }, from: how.from, fromN: nameOf(w, how.from), got: tick }); old.take = takeOf(w, e, old, root); settle(w, e, old, tick); return true;
  }
  const N = { id: F.id, k: F.k, t: F.t, at: F.at, got: tick, c, d: { ...d }, ...(how.saw && { saw: how.saw }), ...(how.from != null && { from: how.from, fromN: nameOf(w, how.from) }), ...(how.hush != null && { hush: how.hush }) };
  N.take = takeOf(w, e, N, root); L.push(N); settle(w, e, N, tick);
  if (L.length > MAX) L.splice(L.reduce((k, q, i) => (q !== N && heat(w, e, q, tick) < heat(w, e, L[k], tick) ? i : k), 0), 1);
  return true;
}

// ¿Le mintió? Solo puede estar seguro si lo que le dijo era de sí mismo: que peleó y corrió, que el robo fue de otro, lo que hizo mandando. Lo demás pudo ser un error.
// mine: lo que él cree. said: lo que el otro le dijo. Si está equivocado, puede tratar de mentiroso a alguien que decía la verdad.
const tall = (m, s, from) => (m.beast == null || m.who !== from ? null : m.end === 'ran' && s.end === 'stood' ? 'brag' : m.pals && s.solo ? 'solo' : null);
function caught(w, e, mine, said, from) {
  const T = tall(mine, said, from); if (T) return T;
  if (mine.why && (mine.who === from || mine.vict === from)) return mine.who === from && said.who !== from ? 'brawl' : mine.won != null && said.won === from && mine.won !== from ? 'won' : null;
  if (said.hero === from && mine.runs?.includes(from)) return 'ran';
  if (mine.near) return mine.who !== from ? null : said.who !== from ? 'flesh' : mine.kill && !said.kill ? 'body' : null;
  if (mine.vict != null && mine.who === from && said.who !== from) return 'theft';
  if (mine.how && said.how && mine.how !== said.how) return mine.by === from ? 'boss' : mine.how === 'dead' && tieWord(w, e, mine.who) && tieWord(w, e, from) ? 'care' : null;
  return null;
}
function expose(w, root, e, x, what, N, tick) {
  if (!root || !w.has(x, 'Person') || x === e) return; const o = opinion(w, e, x), name = nameOf(w, x);
  if (what === 'care') { bond(w, e, x, -0.03 - 0.08 * mindOf(w, e).nervous, false); return; }   // se lo ocultó para no hacerlo sufrir: casi no se enoja
  bond(w, e, x, -(0.14 + 0.25 * Math.max(0, o)), false); distrust(w, e, x, 0.8, tick);   // de alguien querido duele más
  feel(w, e, 'enojo', `descubrió que ${name.split(' ')[0]} le mintió`, tick, 400);
  hear(w, root, e, { id: `l${x}-${N.id}`, k: 'liar', t: N.t, at: tick }, { tp: N.d.tp, who: x, name, F: fem(w, x), what }, { saw: 1 }, tick);
}
// Ya lo sabía, y este se lo cuenta de otra manera. Al que estuvo ahí no lo convencen; el resto se queda con el que más le cree.
function argue(w, root, e, N, d, how, c, tick) {
  const what = differs(N.d, d); if (!what.length) return false;
  N.arg = [...(N.arg ?? []), how.from].slice(-6);
  if (N.saw === 1 || c <= N.c * 1.05) { const lie = N.saw === 1 || N.c > 0.55 ? caught(w, e, N.d, d, how.from) : null; if (lie) expose(w, root, e, how.from, lie, N, tick); N.c = r2(Math.max(BELIEVE, N.c * (N.saw === 1 ? 1 : 0.92))); return true; }
  change(w, root, e, N, d, how.from, c, tick); return true;
}
// Vio con sus propios ojos al que le habían dicho que estaba muerto.
function meets(w, root, e, N, tick) {
  if (N.k !== 'exile' || N.d.how !== 'dead' || !alive(w, N.d.who) || gap(w, e, N.d.who) > 9) return;
  change(w, root, e, N, { ...N.d, how: 'gone' }, null, 1, tick); N.saw ??= 3;
  for (const q of lifeOf(w, e)) if (q.k === 'exiled' && q.who === N.d.name && q.dead) { q.dead = undefined; q.w = r2(q.w * 0.75); }
}

// ---- la historia cambia al contarla ----
// Lo que se cuenta de boca en boca pierde detalles, agranda lo que impresiona y se acomoda a lo que cada uno ya pensaba (Allport y Postman, «The Psychology of Rumor», 1947).
// Nadie lo hace a propósito acá: el que cuenta cree en lo que dice. El que estuvo ahí se equivoca menos. Devuelve lo que sale de su boca.
const UP = { fox: 'wolf', wolf: 'bear', boar: 'bear', jaguar: 'lion' }, swap = d => ({ who: d.vict, name: d.victN, F: d.victF, vict: d.who, victN: d.name, victF: d.F });
function retell(w, root, a, o, N, tick) {
  const { me, ran, ...d } = N.d, m = mindOf(w, a), eye = N.saw === 1, h = k => hash(a * 31 + o, tick, k), wild = (0.1 + 0.25 * m.social + 0.25 * m.nervous) * (eye ? 0.45 : 1);
  if (N.k === 'raid') {
    if (me && d.hero == null) { d.hero = a; d.heroN = nameOf(w, a); d.heroF = fem(w, a); }   // «yo salí a pelear»
    if (d.n && h(1) < wild) d.n = Math.min(30, Math.max(d.n + 1, Math.round(d.n * (1.3 + h(2) * 0.7))));   // agranda
    else if (d.n && !eye && h(1) > 0.94) delete d.n;                       // se olvida
    if (!eye && d.hero != null && d.hero !== a) {
      if (h(3) < 0.14) { delete d.hero; delete d.heroN; delete d.heroF; }
      else if (h(3) < 0.14 + wild * 0.35) { const f = friendsOf(w, a).filter(q => q !== o && q !== d.hero && townOf(w, q) === N.t && lifeStage(w, q) !== 'young').sort((x, y) => opinion(w, a, y) - opinion(w, a, x))[0]; if (f != null) Object.assign(d, { hero: f, heroN: nameOf(w, f), heroF: fem(w, f) }); }   // le da el mérito a quien quiere
    }
    if (d.boss == null && h(4) < 0.45 && townOf(w, a) === N.t) {           // no vio qué hizo quien manda, pero lo da por hecho según lo que piensa
      const L = rulerOf(w, byId(root, N.t)), k = L != null && L !== a && L !== o ? opinion(w, a, L) : 0; if (N.take === 'blame' || k < -0.15) d.boss = 'hid'; else if (k > 0.4) d.boss = 'fought';
    }
  }
  if (N.k === 'beast') {                                                   // era uno y ya son tres; era un zorro y ya es un lobo
    if (d.end !== 'hunt' && h(1) < wild * 0.8) d.n = Math.min(8, (d.n ?? 1) + 1 + Math.round(h(2) * 1.4)); if (h(3) < wild) d.big = 1;
    if (!eye && UP[d.beast] && h(7) < wild * 0.45) d.beast = UP[d.beast];
    if (!eye && d.pals && h(8) < 0.35) delete d.pals;
  }
  if (N.k === 'brawl' && !eye) {                                          // cuenta la pelea a favor del que quiere
    if (h(3) < 0.15) { delete d.won; delete d.wonN; }
    if (w.has(d.who, 'Person') && w.has(d.vict, 'Person') && opinion(w, a, d.who) - opinion(w, a, d.vict) > 0.2 && h(1) < wild * 1.3) Object.assign(d, swap(d));
  }
  if (N.k === 'pair' && !eye && !d.sure && h(1) < wild) d.sure = 1;        // «para mí que andan juntos», y a la tercera boca ya son pareja
  if (N.k !== 'exile' && N.k !== 'war' && !['beast', 'brawl', 'pair', 'flesh'].includes(N.k) && (N.k === 'raid' || !eye) && h(5) < (d.foe == null ? 0.6 : eye ? 0 : wild * 0.3)) {   // «seguro que fueron los de siempre»
    const bad = N.k === 'raid', q = lifeOf(w, a).filter(q => q.place && q.town != null && q.town !== N.t && q.town !== d.foe && (bad ? ['raid', 'hit', 'killed'] : ['aid', 'welcomed', 'saved']).includes(q.k)).sort((x, y) => y.w - x.w)[0];
    if (q) Object.assign(d, { foe: q.town, place: q.place, race: q.race ?? null });
  }
  if (N.k === 'flesh' && !eye && !d.kill && !d.tried && h(6) < wild * 0.6 && N.take !== 'pity' && N.take !== 'calm') d.kill = 1;   // comió de un muerto, y a la tercera boca ya lo mató
  if (N.k === 'exile' && !eye && d.how === 'gone' && h(6) < wild * 0.5 && (N.take === 'unfair' || N.take === 'fear')) d.how = 'dead';   // lo echaron, y a la tercera boca ya lo mataron
  return d;
}

// ---- contarlo ----
// Antes de abrir la boca, cada uno decide si lo cuenta, si se lo calla o si miente. Nadie está obligado: pesa su carácter, lo que quiere al otro y lo que se juega.
// En la gente de verdad casi todas las mentiras de todos los días son para quedar bien o para cuidar a otro, y a los más queridos se les miente menos
// (DePaulo y otros, 1996, «Lying in everyday life»). Devuelve null si lo cuenta, { hush } si se lo calla, { d, lie } si miente, { d } si cuenta una parte, { secret } si se lo confía.
function mouth(w, root, a, o, N, tick) {
  const d = N.d, m = mindOf(w, a), dear = opinion(w, a, o) + (tieWord(w, a, o) ? 0.25 : 0), h = k => hash(a, N.at, k), honest = 0.42 + 0.5 * Math.max(0, dear) + 0.2 * (h(41) - 0.5), op = x => opinion(w, a, x);
  if (N.hush != null && N.hush !== o && w.has(N.hush, 'Person') && op(N.hush) + 0.35 * h(42) - 0.2 * (m.social - 0.5) > 0.3) return { hush: 'se lo pidieron' };
  if (N.k === 'raid' && d.ran) {
    const shame = 0.05 + 0.3 * m.social + 0.15 * m.nervous + 0.4 * h(43); d.runs ??= [];
    if (shame < honest) { const p = plain(w, a, N); p.runs = [...new Set([...d.runs, a])]; return { d: p }; }   // «yo salí corriendo»
    if (m.bold * 0.6 + h(44) > 0.85) return { d: { ...plain(w, a, N), hero: a, heroN: nameOf(w, a), heroF: fem(w, a) }, lie: 'por vergüenza' };
    N.mum = 'vergüenza'; return null;                                       // cuenta el ataque, y de lo suyo ni palabra
  }
  if (N.k === 'theft' && d.who === a) {
    if (dear > 0.55 && tick - N.at > TPD / 6 && m.social * 0.5 + h(45) > 0.7 && d.vict !== o) return { secret: 1, d: plain(w, a, N) };
    if (0.35 * (1 - m.social) + 0.25 * m.bold + 0.25 * m.nervous + 0.5 * h(46) - 0.3 * Math.max(0, dear) > 0.8) {
      const x = N.lied?.who ?? foeIn(w, a, N.t, [a, d.vict]); if (x != null && x !== o && w.has(x, 'Person')) return { d: { ...plain(w, a, N), who: x, name: nameOf(w, x), F: fem(w, x), poor: undefined }, lie: 'por miedo a que lo descubran', who: x };
    }
    return { hush: 'miedo a que lo descubran' };
  }
  if (N.k === 'flesh') {                                                  // el que lo hizo por hambre, a alguien muy querido se lo puede confiar; el que mató, a nadie
    const me = w.get(a, 'Brain').flesh, seen = find(w, o, N.id)?.saw === 1, pin = (x, lie) => ({ d: { ...plain(w, a, N), who: x, name: nameOf(w, x), F: fem(w, x), poor: undefined, tried: undefined, kill: 1 }, lie, who: x });
    if (d.who === a && (d.kill || d.tried) && (me?.found || me?.caught || me?.told)) {   // ya se habla del asunto: callarse no alcanza (world/blame.js)
      if (seen) return { hush: 'miedo a que lo descubran' };
      if (d.kill && 0.3 * m.bold + 0.35 * (1 - m.social) + 0.6 * h(61) > 0.55) { const x = goatOf(w, a, N.t, d, me); if (x != null && x !== o && !kin(w, o, x)) return pin(x, 'para que no le echen la culpa'); return { hush: 'miedo a que lo descubran' }; }
      if (d.kill && me.caught) return { d: { ...plain(w, a, N), kill: 0, poor: 1 }, lie: 'para que no lo condenen' };   // «ya estaba muerto, yo me moría de hambre»
    }
    if (d.who !== a && N.way) {                                          // es uno de los suyos
      if (N.way === 'turn') return null; const K = w.get(d.who, 'Brain')?.flesh, x = K?.goat;
      if (d.kill && x != null && x !== o && x !== a && alive(w, x) && !seen && !kin(w, o, x) && !kin(w, a, x) && 0.4 * h(62) + 0.5 * op(d.who) - 0.4 * op(x) > 0.25) return pin(x, `para cuidar a ${d.name?.split(' ')[0]}`);
      return { hush: `cuida a ${d.name?.split(' ')[0]}` };
    }
    if (d.who === a) return !d.kill && !d.tried && dear > 0.5 && tick - N.at > TPD / 3 && !d.near?.[o] && 0.5 * m.social + h(45) > 0.75 ? { secret: 1, d: plain(w, a, N) } : { hush: d.kill || d.tried ? 'miedo a que lo descubran' : 'vergüenza' };
    if (d.vict === a || d.near?.[a]) return null; if (op(d.who) + (tieWord(w, a, d.who) ? 0.4 : 0) > 0.4 + 0.3 * h(47) + (d.kill ? 0.25 : 0)) return { hush: `cuida a ${d.name?.split(' ')[0]}` };
    return N.take === 'fear' && m.nervous - m.bold + 0.5 * h(48) > 0.5 ? { hush: `le tiene miedo a ${d.name?.split(' ')[0]}` } : null;
  }
  if (N.k === 'beast') {
    if (d.who !== a) return d.end === 'ran' && op(d.who) > 0.4 + 0.3 * h(52) ? { hush: `cuida a ${d.name?.split(' ')[0]}` } : null;
    const proud = 0.35 * m.bold + 0.25 * m.social + 0.45 * h(53);         // las ganas de quedar bien, contra lo sincero que es con ese
    if (d.end === 'ran') { if (0.1 + 0.3 * m.nervous + 0.2 * m.social + 0.35 * h(43) < honest) return { d: plain(w, a, N) }; return proud > 0.52 ? { d: { ...plain(w, a, N), end: 'stood' }, lie: 'por vergüenza' } : { hush: 'vergüenza' }; }
    if (proud > honest + 0.12) { const p = plain(w, a, N); if (p.pals) { delete p.pals; p.solo = 1; } else if (d.end === 'hunt') return null; else { p.n = (p.n ?? 1) + 1 + Math.floor(3 * h(59)); p.big = 1; } return { d: p, lie: 'para quedar bien' }; }
    return null;
  }
  if (N.k === 'brawl') {
    if (d.who === a || d.vict === a) {
      const guilt = 0.02 + 0.25 * m.nervous + 0.25 * m.social + 0.35 * h(54); if (d.who === a && guilt > honest) return { d: { ...plain(w, a, N), ...swap(d) }, lie: 'para que no le echen la culpa' };
      if (d.won != null && d.won !== a && 0.45 * m.bold + 0.45 * h(55) > honest) return { d: { ...plain(w, a, N), won: a, wonN: nameOf(w, a) }, lie: 'por orgullo' };
      return d.won != null && d.won !== a && m.social < 0.4 && h(56) > 0.4 ? { hush: 'vergüenza' } : null;
    }
    return op(d.who) + (tieWord(w, a, d.who) ? 0.3 : 0) > 0.45 + 0.3 * h(47) ? { hush: `cuida a ${d.name?.split(' ')[0]}` } : null;
  }
  if (N.k === 'pair') {
    const x = [d.who, d.wth].find(x => op(x) > 0.45 + 0.3 * h(47)); if (x != null && !d.sure && taken(w, d)) return { hush: `cuida a ${nameOf(w, x).split(' ')[0]}` };
    return mates(w, o, d) && dear < 0.35 && m.bold < 0.6 ? { hush: `no quiere líos con ${nameOf(w, o).split(' ')[0]}` } : null;
  }
  if (N.k === 'theft' && d.vict === a && N.lied) return { d: plain(w, a, N), lie: N.lied.why, who: d.who };   // ya lo inventó: lo sostiene
  if (N.k === 'theft' || N.k === 'liar') {
    if (op(d.who) + (tieWord(w, a, d.who) ? 0.3 : 0) > 0.35 + 0.3 * h(47) && d.vict !== a && o !== d.who) return { hush: `cuida a ${d.name?.split(' ')[0]}` };
    if (d.vict !== a && op(d.who) < -0.05 && m.nervous - m.bold + 0.5 * h(48) > 0.45) return { hush: `le tiene miedo a ${d.name?.split(' ')[0]}` };
    return null;
  }
  if (N.k !== 'exile') return null;
  if (d.by === a && !d.voted && d.how !== 'fled' && d.how !== 'spared') {   // quien manda cuenta lo suyo como le conviene
    const t = w.get(a, 'Person')?.temper; if (0.6 * h(49) + 0.2 * m.nervous + (t === 'tirano' ? 0.25 : t === 'justo' ? -0.2 : 0) - 0.25 * Math.max(0, dear) > 0.42) return { d: { ...plain(w, a, N), how: d.how === 'stopped' || d.how === 'beaten' ? 'spared' : 'fled' }, lie: 'porque le conviene' };
    return null;
  }
  if (d.how === 'dead' && tieWord(w, o, d.who) && dear > 0.15 && m.social + 0.5 * h(50) > 0.75) return { d: { ...plain(w, a, N), how: 'gone' }, lie: 'para no hacerlo sufrir' };
  if ((N.take === 'fear' || N.take === 'unfair') && (o === d.by || (d.by != null && w.has(d.by, 'Person') && tieWord(w, d.by, o))) && m.bold - 0.4 * h(51) < 0.45) return { hush: `le tiene miedo a ${d.byN?.split(' ')[0]}` };
  return null;
}
// A quién le carga una muerte: al que menos quieren todos en el pueblo, que es a quien más fácil le van a creer. Lo elige una vez y lo sostiene.
function goatOf(w, a, t, d, K) {
  if (K.goat != null) return alive(w, K.goat) && townOf(w, K.goat) === t ? K.goat : null; const L = [...w.query('Person', 'Home', 'Brain')].filter(x => townOf(w, x) === t && alive(w, x) && lifeStage(w, x) !== 'young'); let x = null, low = 0.3;
  for (const q of L) { if (q === a || q === d.vict || kin(w, a, q) || (d.near?.[q] && d.near[q] !== 'amigo')) continue; let s = 0; for (const o of L) if (o !== q) s += opinion(w, o, q); s = 0.6 * s / Math.max(1, L.length - 1) + 0.4 * opinion(w, a, q); if (s < low) { low = s; x = q; } }
  if (x != null) { K.goat = x; K.goatN = nameOf(w, x); } return x;
}
// A quién le echa la culpa: al que peor le cae de los suyos. Si se lleva bien con todos, no acusa a nadie.
function foeIn(w, a, t, not) {
  let x = null, low = -0.04; for (const [k, v] of Object.entries(w.get(a, 'Bonds')?.of ?? {})) if (v < low && !not.includes(+k) && alive(w, +k) && townOf(w, +k) === t && lifeStage(w, +k) !== 'young') { low = v; x = +k; }
  return x;
}
// Alguien que no soporta a otro puede inventarle algo. Hace falta bronca de verdad y ser rencoroso, y frena lo sincero que es con el que escucha y lo tranquilo que está.
// Solo lo intenta una vez cada varios días, con la persona que peor le cae, y con alguien que no la quiera bien. Lo sabe él solo: para los demás es un robo como cualquiera.
function slander(w, root, a, o, tick) {
  const H = (w.get(a, 'Brain').hum ??= { y: {} }); if (tick < (H.venom ?? 0) || lifeStage(w, a) === 'young') return null;
  const t = townOf(w, a), v = byId(root, t); if (!v || townOf(w, o) !== t) return null;
  const x = foesOf(w, a).filter(x => x !== o && alive(w, x) && townOf(w, x) === t && lifeStage(w, x) !== 'young' && !kin(w, a, x)).sort((p, q) => opinion(w, a, p) - opinion(w, a, q))[0]; if (x == null) return null;
  if (newsOf(w, a).some(q => q.k === 'theft' && q.d.who === x)) return null;   // de esa persona ya se dice algo: no le hace falta inventar
  if (opinion(w, o, x) < -0.2) return null;                                // el que escucha ya lo tiene entre ojos: no hace falta inventarle nada
  H.venom = tick + TPD / 3; const m = mindOf(w, a), hate = -opinion(w, a, x), X = H.wrong?.who === x ? 0.15 * H.wrong.k : 0;   // lo piensa cada tanto, no en cada charla
  if (0.7 * hate + 0.45 * spite(w, a) + 0.15 * m.social + 0.3 * (w.get(a, 'Mood')?.stress ?? 0) + X - 0.3 * Math.max(0, opinion(w, a, o)) - 0.3 * Math.max(0, opinion(w, o, x)) - 0.25 * hash(a, x, 57) < 0.63) return null;
  H.venom = tick + 4 * TPD;
  const F = { id: `i${a}-${tick}`, k: 'theft', t, at: tick }, d = { tp: factionOf(v).name, who: x, name: nameOf(w, x), F: fem(w, x), vict: a, victN: nameOf(w, a) };
  note(v, F, { ...d, made: a }); hear(w, root, a, F, d, { saw: 1 }, tick); const N = find(w, a, F.id); if (N) N.lied = { why: 'por bronca', n: 0, who: x, name: d.name, made: 1 }; tally(HERE?.grid, 'inventa');
  return N;
}
// Lo que más ganas tiene de contarle, para saber si le gana a un aviso de peligro (ai/human-mind.js).
export const itch = (w, a, o, tick) => newsOf(w, a).reduce((k, q) => (q.take === 'doubt' || q.quiet || q.d.who === o || find(w, o, q.id) ? k : Math.max(k, heat(w, a, q, tick))), 0);
// a le cuenta a o lo que más le interesa de lo que el otro no sabe. Devuelve lo que le dijo, o null si no tenía nada para decirle.
export function tellNews(w, root, a, o, tick) {
  if (!alive(w, o) || !talks(w, a) || !talks(w, o)) return null;
  slander(w, root, a, o, tick);
  let N = null, best = 0.06, says = null; for (const q of newsOf(w, a)) {
    if (q.take === 'doubt' || q.quiet || (ABOUT.has(q.k) && (q.d.who === o || q.d.wth === o) && !warns(w, a, o, q))) continue; let s = heat(w, a, q, tick); if (s <= best) continue;
    const M = mouth(w, root, a, o, q, tick); if (M?.hush) { q.mum = M.hush; continue; } if (M?.lie) s *= 0.7; const K = find(w, o, q.id);
    if (K && (K.take !== 'doubt' || K.from === a)) { if (K.take === 'doubt' || (K.arg ?? []).includes(a) || (q.arg ?? []).includes(o) || !differs(M?.d ?? q.d, K.d).length) continue; s *= 0.6; }   // «no, no fue así»
    if (s > best) { best = s; N = q; says = M; }
  }
  if (!N) return null;
  const K = find(w, o, N.id), c = N.c * faithIn(w, o, a, tick) * clamp(0.62 + 0.6 * opinion(w, o, a) - 0.12 * mindOf(w, o).nervous + (tieWord(w, o, a) ? 0.15 : 0), 0.1, 0.95);
  if (K && K.take !== 'doubt') N.arg = [...(N.arg ?? []), o].slice(-6);
  const sour = GRUDGE.has(N.k) && w.has(N.d.who, 'Person') && N.d.who !== a ? Math.max(0, -opinion(w, a, N.d.who)) * (0.4 + 0.5 * mindOf(w, o).curious) : 0;   // «ese no lo puede ni ver»: a quien habla de alguien que no soporta se le cree menos
  const loved = N.k === 'flesh' ? 1 - 0.5 * clamp(opinion(w, o, (says?.d ?? N.d).who ?? a), 0, 1) : 1;   // de alguien querido cuesta creer algo así
  if (says?.lie) { tally(HERE?.grid, `miente:${N.k}`); N.lied = { why: says.lie, n: (N.lied?.n ?? 0) + 1, ...(N.lied?.made && { made: 1 }), ...(says.who != null && { who: says.who, name: nameOf(w, says.who) }) }; }
  const d = says?.d ?? (K && K.take !== 'doubt' ? plain(w, a, N) : retell(w, root, a, o, N, tick));
  return hear(w, root, o, N, d, { from: a, c: c * (1 - sour) * loved, ...(says?.secret && { hush: a }) }, tick) ? { k: N.k, t: N.t, at: N.at, d } : null;
}
// Discutiendo, cada uno dice lo que sabe tal cual.
const plain = (w, a, N) => { const { me, ran, ...d } = N.d; if (me && d.hero == null) Object.assign(d, { hero: a, heroN: nameOf(w, a), heroF: fem(w, a) }); return d; };

// ---- lo que pasa ----
const near = (w, spots, r, also = []) => { const S = new Set(also.filter(e => alive(w, e))); for (const o of w.query('Person', 'Brain', 'Position')) { const b = w.get(o, 'Brain'); if (up(b) && !b.inside && spots.some(q => Math.hypot(q.x - at(w, o).x, q.y - at(w, o).y) < r)) S.add(o); } return S; };
const note = (v, F, d) => { (v.talk ??= []).push({ ...F, d }); const big = v.talk.filter(q => !DAILY.has(q.k)), day = v.talk.filter(q => DAILY.has(q.k)); for (const [L, n] of [[big, 6], [day, 18]]) if (L.length > n) v.talk.splice(v.talk.indexOf(L[0]), 1); };   // lo de todos los días no borra una guerra
// Un trato entre dos reinos (trade.js): lo saben el que fue, el que atendió y los que estaban al lado.
export function newsDeal(w, root, v, u, e, host, tick) {
  for (const [a, b] of [[v, u], [u, v]]) {
    const F = { id: `t${id(a)}-${id(b)}-${tick}`, k: 'deal', t: id(a), at: tick }, d = { tp: factionOf(a).name, foe: id(b), place: factionOf(b).name, race: b.race ?? null, who: nameOf(w, e) };
    note(a, F, d); for (const o of near(w, [at(w, e)].filter(Boolean), 7, [e, host])) if (townOf(w, o) === id(a)) hear(w, root, o, F, d, { saw: 1 }, tick);
  }
}
// Alguien les trajo comida cuando pasaban hambre (envoy.js).
export function newsAid(w, root, v, u, e, host, tick) {
  const F = { id: `c${id(u)}-${tick}`, k: 'aid', t: id(u), at: tick }, d = { tp: factionOf(u).name, foe: id(v), place: factionOf(v).name, race: v.race ?? null, who: nameOf(w, e) };
  note(u, F, d); for (const o of near(w, [at(w, e)].filter(Boolean), 9, [e, host])) hear(w, root, o, F, d, { saw: 1 }, tick);
}
// Quien manda castigó a alguien, o quiso (orders.js). Si lo votaron, todos los que votaron ya lo saben.
export function newsExile(w, root, v, S, how, extra, tick) {
  const L = S.by, F = { id: `x${id(v)}-${S.at}-${S.who}`, k: 'exile', t: id(v), at: tick };
  const d = { tp: factionOf(v).name, who: S.who, name: S.name, F: S.fem ?? (w.has(S.who, 'Sex') && fem(w, S.who)), by: L, byN: w.has(L, 'Person') ? nameOf(w, L) : 'quien mandaba', byF: w.has(L, 'Sex') && fem(w, L), race: w.get(L, 'Person')?.race ?? null, how, kind: S.kind, ...(S.voted && { voted: 1 }) };
  note(v, F, d); const see = near(w, [S.who, S.doer].map(e => at(w, e)).filter(Boolean), EYES, [S.who, L, S.doer, ...extra]);
  if (S.voted) for (const o of w.query('Person', 'Home')) if (townOf(w, o) === id(v) && alive(w, o) && lifeStage(w, o) !== 'young') see.add(o);
  for (const o of see) hear(w, root, o, F, d, { saw: 1 }, tick);
}
// Alguien le sacó comida a un vecino (jobs/brawl-jobs.js). Lo sabe él; el otro, solo si se dio cuenta; y los que justo miraban.
export function newsTheft(w, root, e, o, noticed, tick) {
  const v = byId(root, townOf(w, o)); if (!v) return;
  const F = { id: `h${e}-${tick}`, k: 'theft', t: id(v), at: tick }, d = { tp: factionOf(v).name, who: e, name: nameOf(w, e), F: fem(w, e), vict: o, victN: nameOf(w, o), ...((w.get(e, 'Needs')?.hunger ?? 1) < 0.25 && { poor: 1 }) };
  note(v, F, d); for (const x of near(w, [at(w, e)].filter(Boolean), 7, [e, o])) if (x === e || (x === o ? noticed : hash(x, tick, 61) < 0.25 + 0.5 * mindOf(w, x).curious)) hear(w, root, x, F, d, { saw: 1 }, tick);
}
// Alguien comió de un muerto, o mató o quiso matar para eso (world/cannibal.js). W: quién era el muerto (Carcass.who). Lo saben él y los que lo vieron (see); nadie más.
export function newsFlesh(w, root, e, W, x, see, tick) {
  const v = byId(root, townOf(w, e)); if (!v) return;
  const F = { id: `a${e}-${tick}`, k: 'flesh', t: id(v), at: tick }, near = Object.fromEntries(Object.entries(W.ties ?? {}).filter(([, q]) => q[0] !== 'rival').map(([o, q]) => [o, q[0]])), d = { tp: factionOf(v).name, who: e, name: nameOf(w, e), F: fem(w, e), vict: x.vict, victN: W.name, victF: W.fem, kill: x.kill ? 1 : 0, ...(x.tried && { tried: 1 }), ...(x.poor && { poor: 1 }), near };
  note(v, F, d); for (const o of new Set([e, ...see])) if (alive(w, o)) { if (x.sold?.includes(o)) hear(w, root, o, F, { ...d, kill: 0, poor: 1 }, { from: e, c: 0.7 }, tick); else hear(w, root, o, F, d, { saw: 1 }, tick); }   // sold: los que le creyeron que ya estaba muerto
}
// Dos se agarraron a golpes (jobs/brawl-jobs.js). a: el que fue a buscarlo; loser: quien aflojó, o null si los separaron. Lo saben ellos, el que los separó y los que miraban.
export function newsBrawl(w, root, a, b, why, loser, by, tick) {
  const v = byId(root, townOf(w, a)); if (!v) return; const won = loser == null ? null : loser === a ? b : a;
  const F = { id: `g${a}-${tick}`, k: 'brawl', t: id(v), at: tick }, d = { tp: factionOf(v).name, who: a, name: nameOf(w, a), F: fem(w, a), vict: b, victN: nameOf(w, b), victF: fem(w, b), why, ...(won != null && { won, wonN: nameOf(w, won) }) };
  note(v, F, d); for (const x of near(w, [at(w, a), at(w, b)].filter(Boolean), 9, [a, b, by])) hear(w, root, x, F, d, { saw: 1 }, tick);
}
// Volvió de cazar algo grande (jobs/villager-jobs.js). pals: los que iban con él.
export function newsHunt(w, root, e, beast, pals, tick) {
  const v = byId(root, townOf(w, e)); if (!v) return;
  const F = { id: `k${e}-${tick}`, k: 'beast', t: id(v), at: tick }, d = { tp: factionOf(v).name, who: e, name: nameOf(w, e), F: fem(w, e), beast, end: 'hunt', ...(pals.length && { pals: pals.map(o => nameOf(w, o)) }) };
  note(v, F, d); for (const x of near(w, [at(w, e)].filter(Boolean), 9, [e, ...pals])) hear(w, root, x, F, d, { saw: 1 }, tick);
}
// Se cruzó con una fiera. Mientras dura se anota si le hizo frente o corrió, y quién lo vio; cuando se le pasa el susto, ya es algo para contar.
function meetsBeast(w, root, folk, tick) {
  for (const e of folk) {
    const b = w.get(e, 'Brain'), j = b.job, k = j?.type === 'Stand' ? j.foe : j?.type === 'Flee' && b.scare && tick - b.scare.at < 300 ? b.scare.k : null, X = k == null ? null : byKey(w, k), p = at(w, e); let M = b.met;
    if (X != null && (typeof X !== 'number' || (w.has(X, 'Species') && !w.has(X, 'Person'))) && lifeStage(w, e) !== 'young') {
      const beast = idOf(w, X); if (!M && (FEARED.has(beast) || SPECIES[beast]?.mutant) && tick - (b.metAt ?? -1e9) > TPD / 3) M = b.met = { k, beast, saw: [], hp: w.get(e, 'Health').hp };
      if (M && M.k === k) { M.at = tick; if (j.type === 'Stand') M.stood = 1; else M.ran = 1; for (const o of folk) if (o !== e && !M.saw.includes(o) && M.saw.length < 8 && up(w.get(o, 'Brain')) && !w.get(o, 'Brain').inside && gap(w, o, e) < 8) M.saw.push(o); }
    }
    if (!M || tick - M.at < 100) continue;
    b.met = undefined; b.metAt = tick; const v = byId(root, townOf(w, e)); if (!v || v.talk?.some(q => q.k === 'beast' && q.fk === M.k && tick - q.at < TPD / 4)) continue;   // de la misma fiera ya se habla
    const same = v.talk?.some(q => q.k === 'beast' && q.d.beast === M.beast && tick - q.at < 1.2 * TPD), hurt = w.get(e, 'Health').hp < M.hp - 4; if (same && !hurt && !M.stood) continue;   // otro que vio un jabalí y se fue: de eso ya se habló hoy
    const Y = byKey(w, M.k), dead = typeof Y === 'number' ? w.has(Y, 'Carcass') || !w.has(Y, 'Health') : !!Y?.gone, end = M.stood ? (dead ? 'killed' : 'stood') : 'ran';
    const F = { id: `f${e}-${tick}`, k: 'beast', t: id(v), at: tick }, d = { tp: factionOf(v).name, who: e, name: nameOf(w, e), F: fem(w, e), beast: M.beast, n: 1, end, ...(hurt && { hurt: 1 }) };
    note(v, { ...F, fk: M.k }, d); hear(w, root, e, F, d, { saw: 1 }, tick); for (const o of M.saw) if (alive(w, o)) hear(w, root, o, F, d, { saw: 1 }, tick);
  }
}
// Parejas: la noticia de verdad, y lo que se imagina el que los ve siempre juntos.
function couples(w, root, folk, tick) {
  for (const e of folk) {
    const H = (w.get(e, 'Brain').hum ??= { y: {} }), p = w.get(e, 'Family')?.partner ?? null, was = H.wed; H.wed = p ?? -1;
    if (was !== undefined && p != null && was !== p && e < p && w.has(p, 'Person')) { const F = talkOf(root, e, p), v = byId(root, townOf(w, e)); if (F) delete F.d.no; if (v) spread(w, root, v, e, p, { sure: 1 }, near(w, [at(w, e), at(w, p)].filter(Boolean), 6, [e, p]), tick); }
  }
  // Dos que no son pareja y se llevan bien, otra vez uno al lado del otro. El que es de fijarse en los demás lo va notando, y a la tercera saca su conclusión, acierte o no.
  const big = folk.filter(e => up(w.get(e, 'Brain')) && !w.get(e, 'Brain').inside && lifeStage(w, e) !== 'young');
  for (const e of big) { const p = at(w, e); for (const o of big) {
    if (o <= e) continue; const q = at(w, o); if (Math.abs(q.x - p.x) > 2.2 || Math.abs(q.y - p.y) > 2.2 || fem(w, e) === fem(w, o) || w.get(e, 'Family')?.partner === o || opinion(w, e, o) < CLOSE || opinion(w, o, e) < CLOSE || kin(w, e, o) || talkOf(root, e, o)) continue;
    const v = byId(root, townOf(w, e)); if (!v) continue;
    for (const x of big) {
      if (x === e || x === o || gap(w, x, e) > 7 || mates(w, x, { who: e, wth: o })) continue; const m = mindOf(w, x); if (0.5 * m.curious + 0.45 * m.social + 0.25 * hash(x, e + o, 58) < 0.6) continue;
      const T = (w.get(x, 'Brain').hum.twos ??= {}), k = `${e}-${o}`, Q = (T[k] ??= [0, -1e9]); if (tick - Q[1] < TPD / 12) continue; Q[0]++; Q[1] = tick;
      if (Q[0] >= 3) { delete T[k]; spread(w, root, v, e, o, { no: 1 }, [x], tick); break; }
      const L = Object.keys(T); if (L.length > 6) delete T[L.sort((a, b) => T[a][1] - T[b][1])[0]];
    }
  } }
}
const talkOf = (root, a, b) => { for (const v of allVillages(root)) for (const q of v.talk ?? []) if (q.k === 'pair' && (q.d.who === a && q.d.wth === b || q.d.who === b && q.d.wth === a)) return q; return null; };
function spread(w, root, v, a, b, x, see, tick) {
  const F = { id: `p${a}-${b}-${tick}`, k: 'pair', t: id(v), at: tick }, { no, ...y } = x, d = { tp: factionOf(v).name, who: a, name: nameOf(w, a), F: fem(w, a), wth: b, wthN: nameOf(w, b), ...y };
  note(v, F, { ...d, ...(no && { no }) }); for (const o of see) hear(w, root, o, F, d, { saw: 1, c: no ? 0.7 : 1 }, tick);
}
// Empezó una guerra, o hicieron las paces. Lo sabe quien manda, que lo decidió, y los que tiene cerca. Si lo arregló un enviado lejos de casa, acá no lo sabe nadie hasta que vuelve.
function newsWar(w, root, a, b, r, tick) {
  const F = { id: warId(a, b, r), k: 'war', t: id(a), at: r.since }, prev = r.past?.at(-1)?.prev, d = { tp: factionOf(a).name, foe: id(b), place: factionOf(b).name, race: b.race ?? null, st: r.state === 'war' ? 'war' : r.state === 'ally' ? 'ally' : prev === 'war' ? 'peace' : 'broke' };
  for (const v of townsOf(root, id(a))) note(v, F, d);
  const E = a.envoy, T = E && w.get(E.who, 'Brain')?.envoy, p = T && at(w, E.who), away = p && E.to === id(b) && a.center && ['talk', 'back', 'return', 'sailback'].includes(T.phase) && Math.hypot(p.x - a.center[0], p.y - a.center[1]) > 25, L = rulerOf(w, a);
  const who = away ? E.who : L ?? null, spot = who != null ? at(w, who) : a.center && { x: a.center[0], y: a.center[1] };
  for (const o of near(w, spot ? [spot] : [], EYES, who != null ? [who] : [])) if (ours(root, id(a), townOf(w, o))) hear(w, root, o, F, d, { saw: 1 }, tick);
}
const warId = (a, b, r) => `g${id(a)}-${id(b)}-${r.since}`;
// Cómo cree e que se llevan el reino de v y el de u. Si algo cambió hace poco y no se enteró, sigue creyendo lo de antes. Usalo para lo que decide una persona;
// lo de verdad (relation) queda para lo que deciden los reinos.
export function believes(w, e, root, v, u, tick) {
  if (!root || !v || !u || sameRealm(v, u)) return 'neutral';
  const a = capitalOf(root, v), b = capitalOf(root, u), r = a.relations?.[id(b)]; if (!r) return 'neutral';
  if (r.told !== r.since || tick - r.since > FRESH) return r.state;
  const B = w.get(e, 'Brain'), F = find(w, e, warId(a, b, r)); if (F && F.take !== 'doubt') return r.state;
  if (r.state === 'war' && (B?.march?.what === 'raid' || newsOf(w, e).some(q => q.k === 'raid' && q.at >= r.since && q.take !== 'doubt' && ours(root, q.d.foe, id(b))))) return 'war';   // ya los atacaron: no hace falta que se lo cuenten
  return r.past?.at(-1)?.prev ?? r.state;
}
// ¿Sabe que los suyos están en guerra con alguien? Para el que no tiene a mano el reino (military.js, race-army.js).
let HERE = null;
export function knowsWar(w, e, tick) {
  if (HERE?.w !== w) return true; const v = byId(HERE.root, townOf(w, e)); if (!v) return false;
  return Object.entries(capitalOf(HERE.root, v).relations ?? {}).some(([k, r]) => r.state === 'war' && believes(w, e, HERE.root, v, byId(HERE.root, +k), tick) === 'war');
}
// Llegó a otro pueblo creyendo una cosa, y ahí se la dicen (los que comercian y los enviados).
export function learnThere(w, root, e, v, u, tick) {
  const a = capitalOf(root, v), b = capitalOf(root, u), r = a.relations?.[id(b)], F = r && byId(root, id(v))?.talk?.find(q => q.id === warId(a, b, r));
  if (F && believes(w, e, root, v, u, tick) !== r.state) hear(w, root, e, F, F.d, { saw: 1 }, tick);
}
// Un ataque dura un rato: mientras pasa, se anota qué ve cada uno; cuando termina, cada uno se queda con eso. El que dormía no vio nada.
const FIGHTS = new Set(['Defend', 'Repel', 'Stand', 'Succor', 'Brawl']), RUNS = new Set(['Flee', 'Hide', 'TakeCover', 'FleeFire']);
function watch(w, grid, root, v, folk, tick) {
  let B = v.brew; const hot = tick - (v.raidedAt ?? -1e9) < 300;
  if (!B) { if (!hot || tick - (v.brewed ?? -1e9) < TPD / 2) return; B = v.brew = { id: `r${id(v)}-${tick}`, at: tick, foe: null, seen: {}, me: {} }; }
  const L = invaders(w, grid, v, tick);
  if (L.length) {
    B.n = Math.max(B.n ?? 0, L.length);
    if (B.foe == null) { const t = townOf(w, L[0]), u = byId(root, t); if (u) Object.assign(B, { foe: t, place: factionOf(u).name, race: u.race ?? null }); }
    const R = rulerOf(w, v), J = e => w.get(e, 'Brain').job?.type, runners = folk.filter(e => RUNS.has(J(e)) && lifeStage(w, e) !== 'young'), fighters = folk.filter(e => FIGHTS.has(J(e)) && L.some(x => gap(w, x, e) < 8));
    for (const e of fighters) B.me[e] = 1;
    for (const e of folk) {
      const b = w.get(e, 'Brain'), S = B.seen[e], hit = b.struck && L.includes(b.struck.by) && tick - b.struck.at < 60, n = b.inside ? 0 : L.filter(x => gap(w, x, e) < EYES).length;
      if (!up(b) && !hit) continue;
      if (!n && !hit) { if (!S && (b.alertUntil ?? 0) > tick) B.seen[e] = { s: 2 }; continue; }
      const q = S?.s === 1 ? S : (B.seen[e] = { s: 1, n: 0, h: {} }); q.n = Math.max(q.n, n, 1);
      for (const f of fighters) if (f !== e && gap(w, f, e) < 10) q.h[f] = (q.h[f] ?? 0) + 1;
      for (const f of runners) if (f === e) q.ran = 1; else if (gap(w, f, e) < 10 && !(q.r ??= []).includes(f)) q.r.push(f);
      if (R != null && R !== e && gap(w, R, e) < EYES) { if (fighters.includes(R)) q.b = 'fought'; else if (RUNS.has(J(R)) && q.b !== 'fought') q.b = 'hid'; }
    }
  }
  if (hot) return;
  v.brew = null; v.brewed = tick; const F = { id: B.id, k: 'raid', t: id(v), at: B.at }, base = { tp: factionOf(v).name, foe: B.foe, place: B.place ?? 'otro pueblo', race: B.race ?? null }; note(v, F, { ...base, n: B.n, did: Object.keys(B.me).map(Number) });
  for (const [k, q] of Object.entries(B.seen)) {
    const e = +k; if (!alive(w, e)) continue; if (q.s === 2) { hear(w, root, e, F, base, { saw: 2, c: 0.8 }, tick); continue; }
    const top = Object.entries(q.h).filter(([o]) => w.has(+o, 'Person')).sort((a, b) => b[1] - a[1])[0], h = top && +top[0];
    hear(w, root, e, F, { ...base, n: q.n, ...(B.me[k] ? { me: 1 } : q.ran && { ran: 1 }), ...(q.r && { runs: q.r.filter(o => !B.me[o]).slice(0, 8) }), ...(h != null && { hero: h, heroN: nameOf(w, h), heroF: fem(w, h) }), ...(q.b && { boss: q.b }) }, { saw: 1 }, tick);
  }
}

// Hasta la v911, cuando un pueblo se fundaba o se hacía reino, a todos les llegaba que «se rompió la alianza» con él, aunque nunca hubo una. Se olvida una sola vez, al abrir la partida.
function forgetFalse(w, root) {
  if (root.brokeOk) return; root.brokeOk = true;
  const lie = F => F.k === 'war' && F.d?.st === 'broke' && !byId(root, F.t)?.relations?.[F.d.foe]?.past?.some(p => p.at === F.at);
  for (const v of allVillages(root)) if (v.talk?.some(lie)) v.talk = v.talk.filter(F => !lie(F));
  for (const e of w.query('Person', 'Brain')) { const H = w.get(e, 'Brain').hum; if (H?.news?.some(lie)) H.news = H.news.filter(F => !lie(F)); }
}

// ---- cada paso ---- (main.js)
export function tidingsSystem(w, grid, root, rng, tick) {
  if (!root || tick % 20) return; HERE = { w, root, grid }; forgetFalse(w, root);
  const towns = allVillages(root), folk = [...w.query('Person', 'Health', 'Brain', 'Position', 'Home')].filter(e => !w.has(e, 'Carcass'));
  for (const v of towns) if (v.center && (v.brew || tick - (v.raidedAt ?? -1e9) < 300)) watch(w, grid, root, v, folk.filter(e => townOf(w, e) === id(v)), tick);
  for (const a of capitalsOf(root)) for (const [k, r] of Object.entries(a.relations ?? {})) if (r.since && r.told !== r.since && tick - r.since <= 60 && r.past?.at(-1)?.at === r.since) {   // un pueblo recién fundado también estrena fecha, pero ahí no cambió nada: no es noticia
    const b = byId(root, +k); if (b) { r.told = r.since; newsWar(w, root, a, b, r, tick); } }
  meetsBeast(w, root, folk, tick); if (tick % EVERY) return; couples(w, root, folk, tick);
  const realm = {}; for (const v of towns) realm[id(v)] = v;
  const enemy = (a, b) => { const p = realm[townOf(w, a)], q = realm[townOf(w, b)]; return !!p && !!q && p !== q && believes(w, a, root, p, q, tick) === 'war'; };
  // De boca en boca: el que sabe algo se lo cuenta al que tiene al lado. El sociable cuenta y escucha más; al que casi no se da con nadie le llega tarde, o no le llega.
  const awake = folk.filter(e => up(w.get(e, 'Brain')));
  for (const a of awake) {
    const L = newsOf(w, a); if (!L.length) continue; for (const N of L) meets(w, root, a, N, tick);
    for (let i = L.length - 1; i >= 0; i--) if (tick - L[i].at > KEEP) L.splice(i, 1);   // de lo viejo ya no se acuerda
    const hot = L.reduce((m, q) => (q.take === 'doubt' ? m : Math.max(m, heat(w, a, q, tick))), 0), ma = mindOf(w, a); if (hot < 0.06 || rng() > (0.12 + 0.5 * ma.social) * hot) continue;
    const p = at(w, a);
    for (const o of awake) {
      if (o === a) continue; const q = at(w, o); if (Math.abs(q.x - p.x) > 3 || Math.abs(q.y - p.y) > 3 || enemy(a, o) || opinion(w, a, o) < -0.35 || rng() > 0.35 + 0.6 * mindOf(w, o).social) continue;
      if (tellNews(w, root, a, o, tick)) { tally(grid, 'cuentaNoticia'); floatText(p.x, p.y - 1.2, '¿Te enteraste?', '#f4e6c8', 'people'); break; }
    }
  }
  // El que tenía cerca a alguien que echaron y pasó un día sin verlo se da cuenta solo.
  if (tick % 300 === 0) for (const v of towns) for (const F of v.talk ?? []) if (F.k === 'exile' && ['gone', 'fled', 'dead'].includes(F.d.how) && tick - F.at > TPD && tick - F.at < 1.5 * TPD) for (const e of folk) if (townOf(w, e) === F.t && !find(w, e, F.id) && w.has(F.d.who, 'Person') && tieWord(w, e, F.d.who)) hear(w, root, e, F, F.d, { c: 0.7 }, tick);
}

// ---- en palabras ----
const TAKE = {
  proud: () => 'Está orgulloso de haber salido a pelear', blame: (N, w) => (N.k === 'war' ? `Cree que ${w.has(N.b, 'Person') ? nameOf(w, N.b) : 'quien manda'} los metió en esto` : w.has(N.b, 'Person') ? `Cree que ${nameOf(w, N.b)} no los cuidó` : 'Cree que quien mandaba no los cuidó'), foe: N => `Les tomó bronca a los de ${N.d.place}`, hero: N => `Admira a ${N.d.heroN}, que les hizo frente`,
  ready: () => 'Quiere salir a pelear', relief: () => 'Siente alivio',
  horror: () => 'No lo puede ni mirar', fear: N => (N.k === 'flesh' ? 'Tiene miedo de cruzárselo' : N.k === 'beast' ? 'Le da miedo salir' : N.k === 'war' ? 'Tiene miedo de lo que viene' : N.k === 'raid' ? 'Tiene miedo de que vuelvan' : 'Piensa que mañana le puede tocar'), calm: N => (N.k === 'deal' ? 'Le da lo mismo' : 'Dice que ya pasó'), gain: () => 'Le parece que conviene tratar con ellos', wary: N => (N.k === 'war' && N.d.st === 'peace' ? 'No les cree' : N.k === 'war' && N.d.st === 'broke' ? 'Ya no se fía de ellos' : 'Cree que algo quieren'), thanks: () => 'Está agradecido', shame: () => 'No le gusta deberle nada a nadie',
  mad: N => `Le tomó bronca a ${N.d.name}`, pity: N => (N.k === 'flesh' && N.d.poor ? 'Piensa que con esa hambre cualquiera' : N.k === 'theft' ? `Cree que ${N.d.name?.split(' ')[0]} no tenía otra` : `Cree que ${N.d.name?.split(' ')[0]} habrá tenido sus motivos`),
  awe: N => (N.d.end === 'hunt' ? `Le parece que ${N.d.name?.split(' ')[0]} caza como nadie` : `Admira el coraje de ${N.d.name?.split(' ')[0]}`), mock: N => `Se ríe de ${N.d.name?.split(' ')[0]}`, glad: () => 'Se alegra por los dos', scold: () => 'Le parece mal', jealous: () => 'Se muere de celos', trust: () => 'No le da importancia: confía en su pareja',
  unfair: () => 'Le parece injusto', fair: N => (N.d.how === 'spared' ? 'Le parece bien' : 'Cree que se lo buscó'), doubt: () => 'No termina de creerlo', far: () => 'Le suena lejos', own: () => '',
};
export function sayNews(N, mine = true) {
  const d = N.d, him = d.F ? 'la' : 'lo', town = mine ? 'el pueblo' : d.tp;
  if (N.k === 'raid') return `${d.n > 1 ? `${d.n} de` : 'Gente de'} ${d.place} ${d.n > 1 ? 'atacaron' : 'atacó'} ${town}`;
  if (N.k === 'war') return mine ? `${{ war: 'Empezó la guerra', peace: 'Hicieron las paces', ally: 'Se aliaron', broke: 'Se rompió la alianza' }[d.st]} con ${d.place}` : `${d.tp} ${{ war: 'entró en guerra', peace: 'hizo las paces', ally: 'se alió', broke: 'rompió su alianza' }[d.st]} con ${d.place}`;
  if (N.k === 'deal') return `${mine ? 'Hicieron' : `En ${town} hicieron`} un trato con ${d.place}`;
  if (N.k === 'aid') return `${d.who}, de ${d.place}, trajo comida ${mine ? 'cuando pasaban hambre' : `a ${town}`}`;
  if (N.k === 'beast') {
    const A = aName(d.beast), one = d.big && !(d.n > 1) ? `${A} enorme` : A, tail = d.n > 1 ? `, y eran ${d.n}${d.big ? ', enormes' : ''}` : '', solo = d.solo ? (d.F ? ' ella sola' : ' él solo') : d.pals ? ` con ${d.pals.length > 2 ? 'los suyos' : d.pals.map(s => s.split(' ')[0]).join(' y ')}` : '';
    return d.end === 'hunt' ? `${d.name} cazó ${one}${solo}` : d.end === 'killed' ? `${d.name} mató a ${one}${tail}` : `${d.name} se cruzó con ${one}${tail}, y ${d.end === 'ran' ? 'salió corriendo' : 'le hizo frente'.replace('le', d.n > 1 ? 'les' : 'le')}`;
  }
  if (N.k === 'brawl') return `${d.name} y ${d.victN} se fueron a las manos ${WHY[d.why] ?? ''}: empezó ${d.name.split(' ')[0]}${d.wonN ? ` y ganó ${d.wonN.split(' ')[0]}` : ''}`;
  if (N.k === 'pair') return `${d.name} y ${d.wthN} ${d.sure ? 'formaron pareja' : 'andan siempre juntos, y algo hay'}`;
  if (N.k === 'flesh') return d.tried ? `${d.name} quiso matar a ${d.victN}` : d.kill ? `${d.name} mató a ${d.victN}` : `${d.name}, muriéndose de hambre, comió del cuerpo de ${d.victN}`;
  if (N.k === 'theft') return `${d.name} le sacó comida a ${d.victN}`;
  if (N.k === 'liar') return `${d.name} mintió: ${{ ran: 'decía que había peleado, y salió corriendo', theft: 'le echó a otro la culpa de un robo suyo', brag: 'decía que le había hecho frente a la fiera, y salió corriendo', solo: 'decía que había cazado solo, y lo ayudaron', brawl: 'la pelea la empezó él y le echó la culpa al otro', won: 'decía que había ganado la pelea, y la perdió', made: 'inventó que le habían robado', flesh: 'le echó a otro la culpa de una muerte', body: 'decía que ya estaba muerto cuando llegó' }[d.what] ?? 'no contó lo que hizo de verdad'}`;
  return { dead: `${d.byN} mandó matar a ${d.name}`, gone: `${d.voted ? 'El pueblo votó echar' : `${d.byN} echó`} a ${d.name}`, fled: `${d.name} se escapó antes de que ${him} agarraran`, spared: `${d.byN} perdonó a ${d.name}`, stopped: `Los vecinos no dejaron que ${d.byN} tocara a ${d.name}`, beaten: `${d.name} no se dejó ${d.kind === 'kill' ? 'matar' : 'echar'} por ${d.byN}` }[d.how] ?? `${d.byN} castigó a ${d.name}`;
}
const ICON = { flesh: 'skull', beast: 'skull', brawl: 'tense', pair: 'pals', war: 'sword', raid: 'sword', deal: 'chest', aid: 'berry', exile: 'tense', theft: 'berry', liar: 'tense' };
const takeText = (w, e, N) => { const t = N.take === 'far' && N.saw === 1 ? '' : TAKE[N.take]?.(N, w) ?? ''; return fem(w, e) ? t.replace('orgulloso', 'orgullosa').replace('agradecido', 'agradecida') : t; };
// Lo que cree y no fue así, para quien juega (que sí sabe la verdad). Nadie más lo lee. T: lo que pasó de verdad (v.talk).
function errors(N, T) {
  const d = N.d, t = T?.d; if (!t) return []; const out = differs(d, { ...t, hero: null, boss: null });
  if (d.hero != null && t.did && !t.did.includes(d.hero)) out.push('hero'); if (t.made) out.push('made'); if (t.no) out.push('no'); return out;
}
const TRUTH = { kill: t => (t.kill ? 'lo mató' : 'ya había muerto'), n: t => (t.n === 1 ? 'era uno solo' : `eran ${t.n}`), foe: t => `fue gente de ${t.place}`, who: t => (t.why ? `empezó ${t.name.split(' ')[0]}` : `fue ${t.name}`), hero: (t, d) => `${d.heroN?.split(' ')[0]} no peleó`, end: (t, d) => (t.end === 'ran' ? 'salió corriendo' : 'no terminó así'), won: t => `ganó ${t.wonN?.split(' ')[0]}`, beast: t => `era ${aName(t.beast)}`, solo: t => `fue con ${t.pals?.map(s => s.split(' ')[0]).join(' y ')}`, made: t => `lo inventó ${t.victN.split(' ')[0]}`, no: () => 'son amigos, nada más', how: t => ({ gone: 'sigue con vida: lo echaron', fled: 'se escapó' }[t.how] ?? 'no terminó así') };
const truly = (N, T) => { const L = errors(N, T).filter(k => TRUTH[k]).map(k => TRUTH[k](T.d, N.d)); return L.length ? ` (En realidad ${L.join(' y ')}.)` : ''; };
const WAS = { kill: q => (q.kill ? 'que lo había matado' : 'que ya había muerto'), n: q => (q.n === 1 ? 'que era uno solo' : `que eran ${q.n}`), foe: q => `que fue gente de ${q.place}`, hero: q => `que había peleado ${q.heroN?.split(' ')[0]}`, who: q => `que había sido ${q.name}`, end: q => (q.end === 'ran' ? 'que había salido corriendo' : 'que le había hecho frente'), won: q => `que había ganado ${q.wonN?.split(' ')[0]}`, beast: q => `que era ${aName(q.beast)}`, boss: q => (q.boss === 'hid' ? 'que quien manda se había escondido' : 'que quien manda había peleado'), how: q => (q.how === 'dead' ? 'que había muerto' : 'que había terminado de otra manera') };
// Lo que calla o en qué miente, también solo para quien juega.
const CLAIM = N => (N.k === 'flesh' ? (N.lied.who != null ? `dice que fue ${N.lied.name}` : 'dice que ya estaba muerto') : N.lied.made ? `inventó lo de ${N.lied.name?.split(' ')[0]}` : N.k === 'beast' ? (N.d.end === 'ran' ? 'dice que le hizo frente' : N.d.pals ? 'dice que nadie lo ayudó' : 'cuenta más de lo que fue') : N.k === 'brawl' ? (N.lied.why === 'por orgullo' ? 'dice que ganó la pelea' : 'dice que empezó el otro') : N.k === 'raid' ? 'dice que salió a pelear' : N.k === 'theft' ? `dice que fue ${N.lied.name}` : N.lied.why === 'porque le conviene' ? 'no cuenta lo que hizo' : 'no dice que murió');
const hides = N => (N.lied ? ` Miente ${N.lied.why}: ${CLAIM(N)}.` : N.d.ran ? ` Salió corriendo${N.mum ? ', y se lo calla por vergüenza' : ''}.` : N.mum ? ` A algunos no se lo cuenta: ${N.mum === 'miedo a que lo descubran' ? 'tiene miedo de que lo descubran' : N.mum}.` : '');
const wasText = N => (N.was && WAS[N.was.k] ? ` Antes creía ${WAS[N.was.k](N.was.d)}.` : '');
// [[dibujo, qué sabe y cómo lo tomó, cómo se enteró]] de lo más nuevo a lo más viejo.
export const newsRows = (w, e, root) => newsOf(w, e).slice().sort((a, b) => b.at - a.at).slice(0, 5).map(N => {
  const t = takeText(w, e, N); return [ICON[N.k], `${cap(sayNews(N, N.t === townOf(w, e)))}, el día ${Math.floor(N.at / TPD) + 1}.${t ? ` ${t}.` : ''}${hides(N)}${wasText(N)}${truly(N, root && byId(root, N.t)?.talk?.find(q => q.id === N.id))}`, N.lied?.made ? 'Lo inventó:' : N.k === 'liar' && N.saw === 1 ? 'Se dio cuenta:' : N.saw === 1 ? (N.k === 'pair' && N.d.who !== e && N.d.wth !== e ? 'Los vio:' : 'Estuvo ahí:') : N.saw === 2 && N.from == null ? 'Oyó el grito:' : N.saw === 3 ? 'Lo vio con sus ojos:' : N.fromN ? `Se lo contó ${N.fromN.split(' ')[0]}${N.hush != null ? ' en secreto' : ''}:` : 'Se dio cuenta:'];
});
export function newsThought(w, e, tick) {
  const N = newsOf(w, e).filter(q => tick - q.got < TPD / 3).sort((a, b) => b.got - a.got)[0]; if (!N || (Math.floor(tick / 300) + e) % 2) return '';
  if (N.lied && N.k === 'flesh') return N.lied.who == null ? 'Dije que ya estaba muerto. Alguno me creyó.' : N.d.who === e ? `Dije que fue ${N.lied.name?.split(' ')[0]}. Nadie ${fem(w, N.lied.who) ? 'la' : 'lo'} quiere: me van a creer.` : `Dije que fue ${N.lied.name?.split(' ')[0]}. Lo hice por los míos.`;
  if (N.lied) return N.lied.made ? `Que todos sepan qué clase de persona es ${N.lied.name?.split(' ')[0]}... aunque lo haya inventado.` : N.k === 'beast' ? 'Bueno, un poco agrandé la historia. ¿Quién se va a enterar?' : N.k === 'brawl' ? 'Conté la pelea a mi manera.' : N.k === 'raid' ? 'Dije que salí a pelear... Ojalá nadie me haya visto correr.' : N.k === 'theft' ? `Dije que fue ${N.lied.name?.split(' ')[0]}. Ya está dicho.` : N.lied.why === 'porque le conviene' ? 'No hace falta que sepan todo lo que hice.' : 'No tuve corazón para contarle la verdad.';
  if (N.k === 'beast' && N.d.who === e) return N.d.end === 'ran' ? `¡Qué susto! Todavía me tiemblan las piernas.` : '';
  if (N.k === 'brawl' && (N.d.who === e || N.d.vict === e)) return '';
  if (N.d.ran && N.mum) return 'Salí corriendo. Que nadie se entere.'; if (N.k === 'theft' && N.d.who === e) return 'Tenía hambre. Que nadie sepa que fui yo.';
  const who = o => (w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : 'quien manda');
  const nm = N.d.name?.split(' ')[0]; if (N.k === 'flesh') return N.d.who === e ? '' : { horror: `No puedo dejar de pensar en lo que hizo ${nm}.`, mad: `${nm} no tiene perdón.`, fear: `Con ${nm} no me quedo a solas ni loc${fem(w, e) ? 'a' : 'o'}.`, pity: `Lo de ${nm}... ¿y yo qué hubiera hecho?`, doubt: `¿${nm} hizo eso? No lo creo.` }[N.take] ?? '';
  if (N.k === 'theft' && N.d.who === e) return '¿Que yo robé? ¡Mentira!';
  if (N.k === 'beast' && N.take === 'fear') return `Lo que le pasó a ${nm} me puede pasar a mí.`; if (N.k === 'brawl') return { mad: `${nm} siempre buscando pelea.`, pity: `${nm} no pelea porque sí.` }[N.take] ?? '';
  return { awe: `¡Qué coraje el de ${nm}!`, mock: `${nm} salió corriendo. ¡Me hubiera gustado verlo!`, glad: `${nm} y ${N.d.wthN?.split(' ')[0]}... Me alegro por los dos.`, scold: `${nm} y ${N.d.wthN?.split(' ')[0]}. Eso no está bien.`, jealous: '¿Con mi pareja? Ya van a ver.', trust: 'La gente habla por hablar.', proud: 'Salí a pelear por los míos. Lo haría de nuevo.', blame: N.k === 'war' ? `${who(N.b)} nos metió en una guerra. ¿Y quién la pelea?` : `¿Y ${who(N.b)} dónde estaba cuando nos atacaron?`, foe: `Los de ${N.d.place} me las van a pagar.`, hero: `Si no fuera por ${N.d.heroN?.split(' ')[0]}, no sé qué pasaba.`, ready: `Que vengan los de ${N.d.place}. Los espero.`, relief: fem(w, e) ? 'Se terminó. Hoy duermo tranquila.' : 'Se terminó. Hoy duermo tranquilo.', fear: N.k === 'war' ? 'Una guerra... ¿Qué va a ser de los míos?' : N.k === 'raid' ? '¿Y si vuelven esta noche?' : 'Mejor no llamar la atención.', gain: `Nos conviene llevarnos bien con ${N.d.place}.`, wary: N.k === 'war' ? `De los de ${N.d.place} no me fío.` : `Los de ${N.d.place} algo quieren. Nadie da nada porque sí.`, thanks: `Lo de ${N.d.place} no me lo olvido.`, shame: 'No necesitamos que nadie nos dé de comer.', mad: N.k === 'liar' ? `A ${N.d.name?.split(' ')[0]} no le creo más nada.` : `Así que ${N.d.name?.split(' ')[0]} anda sacando comida...`, pity: `Pobre ${N.d.name?.split(' ')[0]}. Algo le habrá pasado.`, unfair: `Lo que le hicieron a ${N.d.name?.split(' ')[0]} no está bien.`, fair: `${N.d.name?.split(' ')[0]} se lo buscó.`, doubt: `${N.fromN?.split(' ')[0]} cuenta cada cosa... No sé si creerle.` }[N.take] ?? '';
}
// Para la ficha del pueblo: de lo que pasó, cuántos se enteraron y qué piensan. folk: su gente.
const MANY = {
  horror: ['con espanto', 'con espanto'],
  proud: ['con orgullo de haber peleado', 'con orgullo de haber peleado'], blame: ['le echa la culpa a quien manda', 'le echan la culpa a quien manda'], foe: ['con bronca contra ellos', 'con bronca contra ellos'], hero: ['admira a quien los defendió', 'admiran a quien los defendió'],
  ready: ['quiere pelear', 'quieren pelear'], relief: ['con alivio', 'con alivio'], fear: ['con miedo', 'con miedo'], calm: ['no le da importancia', 'no le dan importancia'], gain: ['cree que conviene', 'creen que conviene'], wary: ['desconfía', 'desconfían'], thanks: ['agradece', 'agradecen'], shame: ['no quiere deberle nada a nadie', 'no quieren deberle nada a nadie'],
  awe: ['admira', 'admiran'], mock: ['se ríe', 'se ríen'], glad: ['se alegra', 'se alegran'], scold: ['cree que está mal', 'creen que está mal'], jealous: ['con celos', 'con celos'],
  mad: ['con bronca', 'con bronca'], pity: ['lo entiende', 'lo entienden'], unfair: ['cree que es injusto', 'creen que es injusto'], fair: ['cree que se lo buscó', 'creen que se lo buscó'], doubt: ['no lo cree', 'no lo creen'],
};
export function talkRows(w, v, folk, tick) {
  const out = (v.talk ?? []).filter(F => tick - F.at < 8 * TPD).reverse().slice(0, 10).map(F => {
    const N = {}; let n = 0; for (const e of folk) { const q = find(w, e, F.id); if (!q) continue; n++; if (MANY[q.take]) N[q.take] = (N[q.take] ?? 0) + 1; }
    const say = Object.entries(N).sort((a, b) => b[1] - a[1]).map(([k, c]) => `${c} ${MANY[k][c > 1 ? 1 : 0]}`).join(', ');
    const off = {}; let bad = 0; for (const e of folk) { const q = find(w, e, F.id), L = q ? errors(q, F) : []; if (L.length) bad++; for (const k of L) { const s = WAS[k]?.(q.d); if (s) off[s] = (off[s] ?? 0) + 1; } }
    const top = Object.entries(off).sort((a, b) => b[1] - a[1])[0], odd = bad ? `. ${bad} ${bad > 1 ? 'cuentan' : 'cuenta'} otra cosa${top ? `: ${top[0]}` : ''}` : '';
    return [ICON[F.k], `${!n ? 'No se enteró nadie' : n >= folk.length ? 'Lo saben todos' : `Lo ${n === 1 ? 'sabe 1' : `saben ${n}`} de ${folk.length}`}${say ? `: ${say}` : ''}${odd}`, `${cap(sayNews(F))}${F.d.made ? ' (es un invento)' : F.d.no ? ' (es lo que creen algunos)' : ''}, el día ${Math.floor(F.at / TPD) + 1}:`];
  });
  return out.length ? { sum: out[0][2].replace(/, el día.*/, ''), rows: out } : null;
}
// Una noticia por dentro, para explicarla (explain.js): quién la vio, quién la contó más, quién no sabe, quién se la calla o miente, y qué le pareció a cada uno.
export function newsView(w, F, folk) {
  const K = [], out = []; for (const e of folk) { const N = find(w, e, F.id); if (N) K.push([e, N]); else out.push(e); }
  const by = {}; for (const [, N] of K) if (N.from != null) by[N.from] = (by[N.from] ?? 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  return { icon: ICON[F.k], title: cap(sayNews(F)), made: F.d.made, knows: K.length, saw: K.filter(([, N]) => N.saw === 1).map(q => q[0]), top: top ? [+top[0], top[1]] : null, out, doubt: K.filter(([, N]) => N.take === 'doubt').map(q => q[0]),
    think: K.map(([e, N]) => [e, takeText(w, e, N), hides(N).trim()]), wrong: K.filter(([, N]) => errors(N, F).length).length };
}
// Lo que quien juega les pide sobre una noticia (proposals.js), al que le hizo caso. Aceptó no contarla más:
export const askHush = (w, id, e) => { const N = find(w, e, id); if (N) N.quiet = 1; };
// Le creyó a la voz, que dijo lo que pasó de verdad. Un invento lo deja de creer, y se enoja con quien lo inventó; lo que sabía mal lo corrige; y el que no sabía nada se entera.
export function tellTruth(w, root, v, id, e, tick) {
  const F = (v.talk ?? []).find(q => q.id === id), N = find(w, e, id); if (!F || F.d.no || F.d.made === e || N?.lied) return; const { made, ...d } = F.d;
  if (made != null) { if (!N || N.take === 'doubt') return; undo(w, e, N); N.c = 0.1; N.take = 'doubt'; if (w.has(made, 'Person')) expose(w, root, e, made, 'made', N, tick); return; }
  if (!N) hear(w, root, e, F, d, { c: 0.9 }, tick); else if (errors(N, F).length) change(w, root, e, N, d, null, 1, tick);
}

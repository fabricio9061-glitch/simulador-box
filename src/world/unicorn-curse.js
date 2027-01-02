// El unicornio muerto y la maldición. Lo pidió el dueño (1 ene); lo que se charló está en docs/REGLAS.md.
// · De verdad se contaba que el cuerno sacaba el veneno, y lo vendían raspado (en.wikipedia.org/wiki/Unicorn_horn), y que la carne era tan amarga que nadie la comía
//   (Ctesias y Eliano, theoi.com/Thaumasios/HippoiMonokerata.html). La maldición no está en esas leyendas: es del juego.
// · El que lo mata queda marcado de por vida: el título (world/renown.js, 'unicorn') y una mancha oscura en la mano. Los unicornios y las hadas le escapan siempre.
// · El que come su carne se salva de morirse, pero queda con media vida: pálido, sin fuerza, y casi nada lo alegra. A los días se le apaga y quiere más.
//   Busca otro, aguanta o se deja ir: lo elige cada uno. Solo lo cura un unicornio vivo que lo perdone, y nunca al que mató a uno. No es un zombie: es la misma persona.
// · La voz: la oye solo él, casi siempre de noche y a solas. Dice algo que ya tenía adentro. No obliga: hacerle caso la agranda, aguantarla la achica. La callan
//   los que lo quieren, rezar o un unicornio cerca; y si quien juega le susurra, esa voz le gana siempre.
// · No hay ninguna barra de cordura (el dueño no quiere): es el cariño, los nervios y el carácter de siempre.
// brain.curse: { at, last, n, why, dying, power (1 a 0: la fuerza que le queda), way ('hunt'|'hold'|'rest'), wayAt, voice (0 a 1), next, hush, say, heard, held, heeded, folk: { quién: 'miedo'|'cuida'|'nada' }, askAt }
//   (at: cuándo comió. El que solo mató no lo tiene, pero oye la voz igual)
// brain.umeat: { n, at }: la carne que guardó para sí. Nunca va al almacén, así nadie la come sin saber.   brain.uniBody: el cuerpo que vio.   brain.cleansed: cuándo lo perdonaron.
// st.uflesh, en la casa (Structure): { n, at, by, knows: [quiénes saben] }: la que alguien dejó en su casa. No está en el Inventory a propósito: así nadie la reparte, la lleva al almacén ni la convida.
//   El que la guardó decide si avisa. El que no sabe puede encontrarla buscando qué comer: unos la escupen y otros la comen (findFlesh, que llama EatStored en ai/jobs/villager-jobs.js).
// Las tareas: ai/jobs/unicorn-curse-jobs.js.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=916';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { spite } from '../ai/own-way.js?v=916';
import { sentence } from './orders.js?v=916';
import { allVillages } from './kingdoms.js';
import { canPile } from './stockpile.js';
import { childrenOf, nameOf } from './family.js';
import { bond, foesOf, opinion } from './social.js';
import { creed } from './faith.js?v=916';
import { feel } from './feelings.js';
import { award } from './renown.js?v=916';
import { wrong } from './brawl.js?v=916';
import { afterUni, isUni, mourns, greedOf } from './unicorn-folk.js?v=916';

export const LASTS = 4 * TPD, HORN_USES = 8;
const KEEPS = 4 * TPD, HOME_KEEPS = 10 * TPD, HARD = new Set(['mutageno', 'zombie']), EYES = 7.5;
const at = (w, e) => w.get(e, 'Position'), gap = (w, a, b) => { const p = at(w, a), q = at(w, b); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 1e9; };
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; }, news = (grid, t) => (grid.uniNews ??= []).push(t);
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', first = (w, e) => (w.has(e, 'Person') ? nameOf(w, e).split(' ')[0] : 'alguien');
const well = (w, e) => e != null && w.has(e, 'Health') && !w.has(e, 'Carcass'), townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const day = tick => Math.floor(tick / TPD) + 1;

// ---- quién es quién ----
export const slayer = (w, e) => !!w.get(e, 'Person')?.renown?.t?.unicorn;
export const halfLife = b => b?.curse?.at != null;
export const faded = b => halfLife(b) && !(b.curse.power > 0);
// Cómo se le ve en el cuerpo (render/realm-cloth.js): wan, la piel gris y los ojos hundidos; stain, la mano manchada.
export const marksOf = (b, P) => { const wan = halfLife(b) ? 1 : 0, stain = P?.renown?.t?.unicorn ? 1 : 0; return wan || stain ? { wan, stain } : null; };
// Con media vida: camina más lento, no se cura solo cuando se le apaga, y la alegría casi no le llega.
export const frail = b => (!halfLife(b) ? 1 : b.curse.power > 0 ? 0.92 : 0.74);
export const dulled = (b, k) => halfLife(b) && (k === 'alegria' || k === 'orgullo');
// La media vida lo sostiene: mientras le dura la fuerza, ni los años ni una enfermedad se lo llevan (systems/aging.js). Un golpe, sí.
export const sustained = b => halfLife(b) && b.curse.power > 0;

// ¿Se está muriendo? De qué, o null. Hambre: no es lo mismo que morirse de algo, pero empuja igual.
export function ailing(w, e) {
  const h = w.get(e, 'Health'), s = w.get(e, 'Sick'), v = w.get(e, 'Vital'), a = w.get(e, 'Age'), n = w.get(e, 'Needs'); if (!h || w.has(e, 'Carcass') || w.get(e, 'Brain')?.mad?.z) return null;
  if (s && HARD.has(s.kind)) return null;
  if (s?.severity > 0.6 || v?.ill?.sev > 0.6 && !HARD.has(v.ill.k)) return 'enfermo'; if (h.venom > 0 && h.venom > h.hp * 0.5) return 'veneno'; if (h.hp < h.max * 0.3) return (n?.hunger ?? 1) <= 0.02 ? 'hambre' : 'herido';
  if (a?.max && a.ticks > a.max * 0.97 && lifeStage(w, e) === 'old') return 'viejo'; return (n?.hunger ?? 1) < 0.04 ? 'hambre' : null;
}
const AIL = { enfermo: ['estaba muy enfermo', 'estaba muy enferma'], veneno: ['tenía el veneno en la sangre', 'tenía el veneno en la sangre'], herido: ['estaba malherido', 'estaba malherida'], viejo: ['ya no le quedaba vida', 'ya no le quedaba vida'], hambre: ['se moría de hambre', 'se moría de hambre'] };
const kinOf = (w, e) => { const f = w.get(e, 'Family') ?? {}; return [f.partner, f.mother, f.father, ...childrenOf(w, e)].filter(o => o != null && o !== e && well(w, o) && w.has(o, 'Person')); };
const lovedBy = (w, e, o) => opinion(w, e, o) > 0.4 || kinOf(w, e).includes(o) && opinion(w, e, o) > -0.2;

// ---- el que lo mata ---- (lo llama uniSlain, en unicorn-folk.js)
export function slew(w, grid, e, tick, why) {
  const b = w.get(e, 'Brain'); award(w, e, 'unicorn', { of: 'el unicornio', why: why === 'save' ? 'save' : undefined }); b.curse = { voice: 0.2, next: tick + TPD * 0.2, ...b.curse }; b.curse.slew = tick;
}
// Cuánta carne se guarda, al carnearlo: el que lo mató para no morirse o por alguien, para eso; otro, un pedazo «por si un día». La mayoría no la toca: es amarga, y dicen que trae desgracia.
export function keepFlesh(w, e, c, tick) {
  const b = w.get(e, 'Brain'), K = b.uni, m = mindOf(w, e), n = K?.why === 'save' || K?.why === 'live' || K?.why === 'again' || halfLife(b) ? 3 : ailing(w, e) ? 2 : m.bold * 0.5 + (1 - m.social) * 0.5 + 0.3 * spite(w, e) > 0.5 + 0.2 * hash(e, 31, 6400) ? 1 : 0;
  const take = Math.min(n, Math.floor((c.meat ?? 0) / 3)); if (take > 0) { c.meat -= take * 3; b.umeat = { n: (b.umeat?.n ?? 0) + take, at: tick }; } return take;
}

// ---- el que la come ----
export function eatFlesh(w, grid, e, tick, { by = null, bag = false, blind = null } = {}) {
  const b = w.get(e, 'Brain'), K0 = b?.curse; if (!b || b.mad?.z || !w.has(e, 'Person')) return false;
  const ail = ailing(w, e), h = w.get(e, 'Health'), s = w.get(e, 'Sick'), v = w.get(e, 'Vital'), n = w.get(e, 'Needs'), again = K0?.at != null; if (bag && b.umeat) { if (--b.umeat.n <= 0) b.umeat = undefined; }
  b.curse = { ...K0, at: K0?.at ?? tick, last: tick, n: (K0?.n ?? 0) + 1, why: K0?.why ?? (blind ? 'sinsaber' : ail ?? 'probar'), dying: K0?.dying || ail != null && ail !== 'hambre', power: 1, way: undefined, wayAt: undefined, voice: Math.min(1, Math.max(0.25, K0?.voice ?? 0) + (again ? 0.15 : 0.05)), next: K0?.next ?? tick + TPD * 0.25, folk: K0?.folk ?? {} };
  h.hp = Math.max(h.hp, h.max * 0.85); h.venom = 0; if (s && !HARD.has(s.kind)) w.remove(e, 'Sick'); if (v) { v.injury = null; if (v.ill && !HARD.has(v.ill.k)) v.ill = null; } b.zbit = undefined; b.speared = undefined; if (n) n.hunger = Math.min(1, n.hunger + 0.35);
  const K = b.uni; if (K) { K.greed = 0; K.why = undefined; } const p = at(w, e), f = fem(w, e);
  burst(p.x, p.y - 0.5, 'dust'); feel(w, e, 'tristeza', again ? 'volvió a comer la carne del unicornio' : 'comió la carne del unicornio, y algo se le apagó adentro', tick, TPD / 4); tally(grid, again ? 'unicornioVuelveAComer' : 'unicornioCarne');
  news(grid, blind ? `${nameOf(w, e)} encontró en su casa una carne rara y la comió sin saber que era de unicornio: quedó con media vida` : again ? `${nameOf(w, e)} volvió a comer carne de unicornio` : `${nameOf(w, e)} ${ail ? `${AIL[ail][f ? 1 : 0]}${by != null ? `. ${nameOf(w, by)} le dio carne de unicornio` : ', y comió carne de unicornio'}: se salvó, pero quedó con media vida` : 'probó la carne del unicornio: quedó con media vida'}`);
  return true;
}
// ---- la que guardan en casa ----
const hutOf = (w, e) => { const h = w.get(e, 'Home')?.hut, st = h != null ? w.get(h, 'Structure') : null; return st?.owners && !st.loose ? h : null; };
// La casa donde la tiene guardada, si vive ahí y sabe que está. O null.
export const homeFlesh = (w, e) => { const h = hutOf(w, e), F = h != null ? w.get(h, 'Structure').uflesh : null; return F?.n > 0 && F.knows.includes(e) ? h : null; };
export function takeFlesh(w, e, h, tick) { const st = w.get(h, 'Structure'), b = w.get(e, 'Brain'); b.umeat = { n: (b.umeat?.n ?? 0) + 1, at: tick }; if (--st.uflesh.n <= 0) st.uflesh = undefined; }
// ¿La lleva a su casa? Lo piensa una vez. El previsor, sí; al que tiene chicos y los quiere le da miedo dejarla cerca.
function wouldStash(w, e, b) {
  if (b.umeat.home != null) return b.umeat.home; const h = hutOf(w, e); if (h == null) return false;
  const m = mindOf(w, e), kids = w.get(h, 'Structure').owners.some(o => w.has(o, 'Brain') && lifeStage(w, o) === 'young'); return (b.umeat.home = 0.45 + 0.3 * m.nervous + 0.2 * (1 - m.social) - (kids ? 0.35 * m.social : 0) + 0.3 * hash(e, h, 6420) > 0.55);
}
// La deja, y decide si se lo cuenta a los de la casa.
export function stash(w, grid, e, h, tick) {
  const b = w.get(e, 'Brain'), st = w.get(h, 'Structure'), m = mindOf(w, e), F = (st.uflesh ??= { n: 0, at: tick, by: e, knows: [] }), rest = st.owners.filter(o => o !== e && w.has(o, 'Person')); F.n += b.umeat.n; F.at = tick; F.by = e; b.umeat = undefined;
  const tells = 0.55 * m.social + 0.25 * m.nervous + 0.35 * hash(e, tick, 6421) > 0.5; F.knows = [...new Set([...F.knows, e, ...(tells ? rest.filter(o => opinion(w, e, o) > -0.2) : [])])]; const left = rest.filter(o => !F.knows.includes(o)).length; tally(grid, left ? 'unicornioEsconde' : 'unicornioGuarda');
  news(grid, !rest.length ? `${nameOf(w, e)} guardó en su casa carne de unicornio` : left ? `${nameOf(w, e)} escondió en su casa carne de unicornio, y no les dijo a todos` : `${nameOf(w, e)} guardó en su casa carne de unicornio, y les avisó que no la toquen`);
}
// El que no sabe y anda buscando qué comer la puede encontrar: poco si hay otra cosa, mucho si no queda nada. others: cuánta comida común hay en la casa. null, 'spit' o 'ate'.
export const luresHome = (w, e) => { const h = hutOf(w, e), F = h != null ? w.get(h, 'Structure').uflesh : null; return F?.n > 0 && !F.knows.includes(e) ? h : null; };
export function findFlesh(w, grid, e, h, others, tick, rng = Math.random) {
  if (h == null || luresHome(w, e) !== h) return null; const st = w.get(h, 'Structure'), F = st.uflesh, kid = lifeStage(w, e) === 'young', m = mindOf(w, e), n = w.get(e, 'Needs'); if (rng() > (others > 3 ? 0.01 : others > 0 ? 0.08 : 0.6) * (kid ? 1.8 : 1) * (0.6 + 0.8 * m.curious)) return null;
  const by = F.by; F.knows.push(e); if (0.3 + 0.4 * m.nervous - (kid ? 0.25 : 0) + 0.3 * n.hunger + 0.3 * hash(e, tick, 6422) > 0.76) { feel(w, e, 'miedo', 'encontró en su casa una carne amarga, y la escupió', tick, 400); tally(grid, 'unicornioEscupe'); return 'spit'; }
  if (--F.n <= 0) st.uflesh = undefined; eatFlesh(w, grid, e, tick, { blind: by }); tally(grid, 'unicornioSinSaber');
  if (well(w, by) && by !== e) {                                           // y ahí se sabe de quién era
    bond(w, e, by, -0.35, false); feel(w, by, 'tristeza', `${first(w, e)} comió sin saber la carne que ${fem(w, by) ? 'ella' : 'él'} había guardado`, tick, TPD / 4); const M = w.get(by, 'Mood'); if (M) M.stress = Math.min(0.95, M.stress + 0.2);
    if (st.uflesh && mindOf(w, by).social > 0.4) { st.uflesh = undefined; tally(grid, 'unicornioLaTira'); news(grid, `${nameOf(w, by)} tiró lo que quedaba de la carne del unicornio`); }
  }
  for (const o of st.owners) if (st.uflesh && w.has(o, 'Person') && !F.knows.includes(o)) F.knows.push(o); return 'ate';
}
// ¿La come? Lo piensa una vez cada tanto: cuánto miedo le tiene a morirse contra lo que le pesa. El que ya la comió y salió a buscar más, no lo duda.
export function accepts(w, e, tick) {
  const b = w.get(e, 'Brain'), c = b.curse, ail = ailing(w, e); if (b.cleansed && !ail) return false; if (c?.at != null && c.way === 'hunt') return true; if (c?.at != null && !faded(b)) return false; if (!ail) return false;
  if (b.fleshAt && tick < b.fleshAt.until) return b.fleshAt.yes;
  const m = mindOf(w, e), kids = childrenOf(w, e).some(o => well(w, o) && lifeStage(w, o) === 'young'), yes = 0.38 + 0.35 * m.nervous + 0.15 * m.bold + (kids ? 0.2 : 0) - 0.3 * creed(w, e).c - 0.5 * mourns(w, e) - (ail === 'viejo' ? 0.12 : 0) - (c?.way === 'rest' ? 0.5 : c?.way === 'hold' ? 0.3 : 0) + 0.3 * hash(e, Math.floor(tick / TPD), 6401) > 0.5;
  b.fleshAt = { yes, until: tick + TPD * 0.4 }; if (!yes) { feel(w, e, 'tristeza', 'no quiso salvarse con la carne del unicornio', tick, 400); } return yes;
}

// ---- cada tanto ---- (main.js)
export function curseSystem(w, grid, root, tick, rng = Math.random) {
  if (tick % 10 !== 7) return;
  const bodies = []; for (const c of w.query('Carcass', 'Position', 'Species')) if (isUni(w, c)) bodies.push(c);
  if (bodies.length) for (const e of w.query('Person', 'Brain', 'Position', 'Health')) { const b = w.get(e, 'Brain'); if (b.asleep || b.inside || b.mad?.z) continue; for (const c of bodies) if (b.uniBody?.e !== c && gap(w, e, c) < EYES && !afterUni(w, e) && b.job?.prey !== c) { sawBody(w, grid, e, c, tick); break; } }
  if (tick % 20 !== 7) return;
  for (const e of w.query('Person', 'Brain', 'Position', 'Health')) { const b = w.get(e, 'Brain'); if (b.umeat && tick - b.umeat.at > KEEPS) b.umeat = undefined; if (!b.curse || b.mad?.z || w.has(e, 'Carcass')) continue; live(w, grid, e, b, tick, rng); noticed(w, grid, e, b, tick, rng); }
  if (tick % 600 === 7) for (const h of w.query('Structure')) { const st = w.get(h, 'Structure'); if (st.uflesh && tick - st.uflesh.at > HOME_KEEPS) st.uflesh = undefined; }   // se echó a perder
  if (tick % 600 === 7) for (const i of w.query('Inventory')) { const I = w.get(i, 'Inventory').items; if (I?.unicornMeat) delete I.unicornMeat; }   // la de las partidas viejas, que iba al almacén y la comía cualquiera
  if (tick % 600 === 307 && root) for (const v of allVillages(root)) council(w, grid, root, v, tick);
}
function live(w, grid, e, b, tick, rng) {
  const K = b.curse, h = w.get(e, 'Health');
  if (halfLife(b)) {
    const had = K.power > 0; K.power = Math.max(0, K.power - 20 / LASTS);
    if (K.power > 0) { const s = w.get(e, 'Sick'), v = w.get(e, 'Vital'); if (s?.severity > 0.3 && !HARD.has(s.kind)) s.severity = 0.3; if (v?.ill?.sev > 0.3 && !HARD.has(v.ill.k)) v.ill.sev = 0.3; }
    else {
      if (had) { feel(w, e, 'miedo', 'la fuerza que le dio el unicornio se le está yendo', tick, TPD / 4); tally(grid, 'unicornioSeApaga'); }
      if (!K.way || tick >= K.wayAt) choose(w, grid, e, b, tick);
      // Apagado se va quedando sin vida. El que no se estaba muriendo cuando la comió, o el que aguanta, queda flojo pero vivo
      const low = K.dying && K.way !== 'hold' ? 0 : 0.3, rate = K.way === 'rest' ? 1.2 : 2.6; if (h.hp > h.max * low) { h.hp = Math.max(h.max * low, h.hp - h.max * 20 / (rate * TPD)); if (h.hp <= 0) h.cause = 'media vida'; }
    }
  }
  voice(w, grid, e, b, tick, rng);
}
// Qué hace cuando se le apaga. Nadie lo empuja: sale de cómo es, de a quién tiene y de cuánto le pesa.
function choose(w, grid, e, b, tick) {
  const K = b.curse, m = mindOf(w, e), old = K.way, r = k => 0.25 * hash(e, K.n * 7 + Math.floor(tick / TPD) * 3 + k, 6402), kin = kinOf(w, e).length, pious = creed(w, e).c; let any = false; for (const u of w.query('Species', 'Health')) if (isUni(w, u) && !w.has(u, 'Carcass')) { any = true; break; }
  const S = { hunt: any ? 0.3 + 0.3 * m.bold + 0.3 * (1 - m.social) + 0.15 * m.nervous + 0.35 * K.voice - 0.5 * mourns(w, e) - 0.2 * pious + r(1) : 0, hold: 0.3 + 0.3 * m.social + 0.25 * m.bold + (kin ? 0.15 : 0) + 0.15 * pious + r(2), rest: K.dying ? 0.22 + 0.25 * pious + (w.get(e, 'Age').ticks > w.get(e, 'Age').max * 0.95 ? 0.25 : 0) + 0.3 * mourns(w, e) - (kin ? 0.1 : 0) + r(3) : 0 }; if (S[old] > 0) S[old] += 0.1;
  K.way = Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a), 'hold'); K.wayAt = tick + TPD; if (K.way === 'hunt') want(w, e, tick, 'again'); else if (old === 'hunt' && b.uni?.why === 'again') { b.uni.greed = 0; b.uni.why = undefined; b.quarry = isUni(w, b.quarry?.e) ? null : b.quarry; }
  if (K.way === old) return; tally(grid, `unicornioElige_${K.way}`); const n = nameOf(w, e);
  news(grid, K.way === 'hunt' ? `A ${n} se le apagan las fuerzas, y piensa en buscar otro unicornio` : K.way === 'rest' ? `${n} no quiere que muera otro unicornio: prefiere que le llegue su hora` : `A ${n} se le apagan las fuerzas, pero no quiere más carne: aguanta`);
}
// Se le mete en la cabeza ir por un unicornio. El camino es el de siempre: unicorn-folk.js.
function want(w, e, tick, why, who = null) { const b = w.get(e, 'Brain'), K = (b.uni ??= { st: 'told', at: tick, n: 0, believe: true, x: at(w, e).x, y: at(w, e).y }); Object.assign(K, { greed: 1, believe: true, why, for: who, tries: 0, gaveUp: undefined, hornAt: 0 }); if (why === 'again') Object.assign(K, { sorry: undefined, shamed: undefined, faced: 1 }); if (!(K.n > 0) || why === 'again') { const u = nearestUni(w, e, 45); if (u != null) Object.assign(K, { u, x: at(w, u).x, y: at(w, u).y, at: tick }); } }
function nearestUni(w, e, r) { let best = null, bd = r; for (const u of w.query('Species', 'Health', 'Position')) if (isUni(w, u) && !w.has(u, 'Carcass')) { const d = gap(w, e, u); if (d < bd) { bd = d; best = u; } } return best; }

// ---- la voz ----
const PRAYS = new Set(['Pray', 'Offer', 'Rite']);
const QUIET = new Set(['Flee', 'FleeFire', 'Hide', 'Defend', 'Rescue', 'Labor', 'DarkVoice', 'Brawl', 'HuntGame', 'SitLap', 'BuryUni', 'EatUni']);
const louder = (K, d) => { K.voice = Math.max(0.05, Math.min(1, K.voice + d)); };
function voice(w, grid, e, b, tick, rng) {
  const K = b.curse; if (b.whisp && !b.whisp.done && !b.whisp.end) { K.say = undefined; return; }   // le está hablando quien juega: esa voz le gana siempre
  if (lifeStage(w, e) === 'young') return; const calm = tick < (K.hush ?? 0);
  if (!calm && PRAYS.has(b.job?.type)) { K.hush = tick + TPD * 0.3; louder(K, -0.04); tally(grid, 'vozRezando'); return; }
  if (!calm && halfLife(b) && nearestUni(w, e, 8) != null) { K.hush = tick + TPD * 0.5; louder(K, -0.05); tally(grid, 'vozUnicornio'); return; }
  if (calm || tick < (K.next ?? 0) || QUIET.has(b.job?.type)) return;
  const h = hourOf(tick), night = h >= 20.5 || h < 6; K.next = tick + TPD * (night ? 0.09 : 0.25) * (1.7 - K.voice) * (0.7 + 0.6 * rng()); let crowd = 0;
  for (const o of w.query('Person', 'Brain', 'Position')) { if (o === e || gap(w, e, o) > 4.5 || w.get(o, 'Brain').asleep && !b.asleep) continue; crowd++; if (lovedBy(w, e, o)) { K.hush = tick + TPD * 0.12; louder(K, -0.01); K.calmBy = o; tally(grid, 'vozCariño'); return; } }   // con los que quiere al lado se calla un rato
  if (!night && crowd) return; if (b.asleep && rng() > 0.25 + 0.45 * K.voice) return;
  const q = tempt(w, e, b, tick, rng); K.say = { ...q, at: tick, woke: b.asleep ? 1 : 0 }; K.heard = (K.heard ?? 0) + 1; tally(grid, `voz:${q.k}`);
  if (b.asleep) { const n = w.get(e, 'Needs'); if (n?.sleep != null) n.sleep = Math.max(0.12, n.sleep - 0.05); tally(grid, 'vozDespierta'); } b.nextThink = tick;
}
// Con qué lo tienta: con lo que ya tenía adentro.
function tempt(w, e, b, tick, rng) {
  const K = b.curse, m = mindOf(w, e), n = w.get(e, 'Needs'), L = [], any = nearestUni(w, e, 60) != null, W = b.hum?.wrong, foe = W && well(w, W.who) && tick - W.at < 4 * TPD ? W.who : foesOf(w, e).find(o => well(w, o) && townOf(w, o) === townOf(w, e)), scared = Object.values(K.folk ?? {}).filter(k => k === 'miedo').length;
  if (any && halfLife(b) && (K.power < 0.45 || n.hunger < 0.35)) L.push([1.2, { k: 'flesh', t: 'Queda otro. Vos sabés dónde toma agua.' }]); if (any && slayer(w, e)) L.push([0.6, { k: 'again', t: 'Ya lo hiciste una vez.' }]);
  if (foe != null) L.push([0.9, { k: 'hate', who: foe, t: 'Se ríe de vos. Hacelo callar.' }]); if (m.nervous > 0.45 || scared > 1) L.push([0.3 + 0.5 * m.nervous + 0.15 * scared, { k: 'leave', t: 'Te van a echar. Andate antes.' }]);
  L.push([0.35, slayer(w, e) ? { k: 'sorrow', t: 'Mirate la mano. Eso no sale.' } : { k: 'sorrow', t: 'Ya no sos como ellos. Lo saben.' }]);
  return L.map(([v, q]) => [v * (0.6 + 0.8 * rng()), q]).sort((a, b) => b[0] - a[0])[0][1];
}
// Aguantarla o hacerle caso. Lo ayudan la calma, los amigos, lo que cree y haberla aguantado antes.
export function answerVoice(w, grid, e, tick, rng) {
  const b = w.get(e, 'Brain'), K = b.curse, S = K?.say; if (!S) return null; const m = mindOf(w, e), kin = kinOf(w, e).some(o => opinion(w, e, o) > 0.3) ? 0.12 : 0;
  const hold = 0.34 + 0.3 * (1 - (w.get(e, 'Mood')?.stress ?? 0)) + 0.2 * m.social + 0.2 * creed(w, e).c + 0.15 * (1 - m.nervous) + kin + Math.min(0.12, (K.held ?? 0) * 0.02) - 0.5 * K.voice - (S.k === 'flesh' ? 0.12 : 0), yes = rng() > hold; K.last2 = { k: S.k, t: S.t, yes, at: tick, who: S.who }; K.say = undefined;
  if (!yes) { K.held = (K.held ?? 0) + 1; louder(K, -0.05); tally(grid, 'vozAguanta'); return false; }
  K.heeded = (K.heeded ?? 0) + 1; louder(K, 0.08); tally(grid, 'vozHaceCaso'); const M = w.get(e, 'Mood');
  if (S.k === 'flesh' || S.k === 'again') { want(w, e, tick, 'again'); if (halfLife(b)) { K.way = 'hunt'; K.wayAt = tick + TPD; } } else if (S.k === 'hate' && well(w, S.who)) { bond(w, e, S.who, -0.08, false); wrong(w, e, S.who, 'voz', tick, 0.75); }
  else if (S.k === 'leave') K.flee = tick; else { if (M) M.stress = Math.min(0.95, M.stress + 0.12); feel(w, e, 'tristeza', 'le cree a la voz que oye de noche', tick, 500); } return true;
}
// Las ganas de irse que le metió (world/settlers.js): se le pasan en tres días.
export const fleeUrge = (b, tick) => (b?.curse?.flee != null ? Math.max(0, 0.35 * (1 - (tick - b.curse.flee) / (3 * TPD))) : 0);

// ---- los demás ---- Lo ven pálido, o hablando solo: cada uno decide, una vez, si le tiene miedo o lo cuida.
function noticed(w, grid, e, b, tick, rng) {
  const K = b.curse, talks = b.job?.type === 'DarkVoice'; if (!halfLife(b) && !talks || b.inside || tick - (K.at ?? 0) < 200) return; K.folk ??= {};
  for (const o of w.query('Person', 'Brain', 'Position')) {
    if (o === e || K.folk[o] && !(talks && K.folk[o] === 'nada')) continue; const B = w.get(o, 'Brain'); if (B.asleep || B.inside || B.mad?.z || gap(w, e, o) > (talks ? 6 : 3.2) || rng() > (talks ? 0.3 : 0.08)) continue;
    const m = mindOf(w, o), op = opinion(w, o, e), kin = kinOf(w, o).includes(e), kid = lifeStage(w, o) === 'young', S = { cuida: 0.1 + 0.45 * m.social + 0.7 * Math.max(0, op) + (kin ? 0.5 : 0) + (B.curse ? 0.25 : 0) + 0.2 * hash(o, e, 6403), miedo: 0.15 + 0.55 * m.nervous + (kid ? 0.2 : 0) + (talks ? 0.2 : 0) + 0.15 * creed(w, o).c - 0.3 * Math.max(0, op) - (kin ? 0.3 : 0) + 0.2 * hash(o, e, 6404), nada: 0.46 };
    const k = Object.keys(S).reduce((a, q) => (S[q] > S[a] ? q : a), 'nada'); K.folk[o] = k; tally(grid, `maldito_${k}`);
    if (k === 'miedo') { bond(w, o, e, -0.15, false); feel(w, o, 'miedo', talks ? `vio a ${first(w, e)} hablando ${fem(w, e) ? 'sola' : 'solo'}` : `${first(w, e)} está gris y con los ojos hundidos`, tick, 400); }
    else if (k === 'cuida') { bond(w, o, e, 0.08, false); bond(w, e, o, 0.1, false); feel(w, o, 'tristeza', `le duele ver así a ${first(w, e)}`, tick, 400); }
  }
}
// Una vez cada tanto, quien manda mira cuántos le tienen miedo. Si son muchos y él también, lo echa: el pueblo puede hacerlo, no tiene que.
function council(w, grid, root, v, tick) {
  const R = v.leader ?? v.head; if (!well(w, R) || v.sentence || v.evac || v.trek) return; let people = null;
  for (const e of w.query('Person', 'Brain', 'Health', 'Home')) {
    const b = w.get(e, 'Brain'), K = b.curse; if (!K || e === R || townOf(w, e) !== (v.id ?? 0) || lifeStage(w, e) === 'young' || tick - (K.trialAt ?? -1e9) < 4 * TPD || b.leave?.trek) continue;
    people ??= [...w.query('Person', 'Brain', 'Health', 'Home')].filter(o => townOf(w, o) === (v.id ?? 0) && lifeStage(w, o) !== 'young'); const view = o => K.folk?.[o] ?? ({ miedo: 'miedo', asco: 'miedo', pena: 'cuida' }[w.get(o, 'Brain').hum?.fame?.[e]?.m]), bad = people.filter(o => view(o) === 'miedo').length, good = people.filter(o => view(o) === 'cuida').length;
    if (bad < 3 || bad < people.length * 0.3 || bad <= good) continue; K.trialAt = tick; const m = mindOf(w, R), own = view(R); if (own === 'cuida' || opinion(w, R, e) > 0.3 || 0.25 + (own === 'miedo' ? 0.3 : 0) + 0.2 * m.bold - 0.3 * m.social + 0.3 * hash(R, e, 6405) < 0.4) { (v.log ??= []).push({ day: day(tick), text: `Algunos le tienen miedo a ${nameOf(w, e)}, pero ${nameOf(w, R)} dijo que se queda` }); tally(grid, 'malditoSeQueda'); continue; }
    tally(grid, 'malditoEchado'); sentence({ w, grid, tick, village: v, root }, R, e, 'exile', false, 'porque le tienen miedo a su maldición'); return;
  }
}

// ---- el perdón ---- ¿Lo perdona ese unicornio? Al que mató a uno, nunca; al que anda buscando otro, tampoco.
export const pardonable = (w, e) => { const b = w.get(e, 'Brain'); return halfLife(b) && !slayer(w, e) && !(b.uni?.greed) && b.curse.way !== 'hunt' && !afterUni(w, e); };
export function pardoned(w, grid, e, u, tick, rng) {
  const b = w.get(e, 'Brain'), h = w.get(e, 'Health'), a = w.get(e, 'Age'), p = at(w, e), M = w.get(e, 'Mood'); b.cleansed = { at: tick, held: b.curse.held ?? 0 }; b.curse = undefined; b.umeat = undefined; h.hp = Math.max(h.hp, h.max * 0.8); if (a?.max) a.ticks = Math.min(a.ticks, Math.round(a.max * 0.9)); if (M) M.stress = Math.max(0, M.stress - 0.4);
  burst(p.x, p.y - 0.8, 'grace', rng); burst(p.x, p.y - 0.5, 'heal', rng); feel(w, e, 'alegria', `un unicornio ${fem(w, e) ? 'la' : 'lo'} perdonó`, tick, TPD); tally(grid, 'unicornioPerdona'); news(grid, `Un unicornio tocó con el cuerno a ${nameOf(w, e)} y ${fem(w, e) ? 'la' : 'lo'} perdonó: le volvió el color a la cara`);
}

// ---- el cuerpo ---- Lo que siente el que lo encuentra, y si se ocupa.
export const hornOn = c => c.parts ? (c.parts.uhorn ?? 0) > 0 : !c.small;
function sawBody(w, grid, e, c, tick) {
  const b = w.get(e, 'Brain'), m = mindOf(w, e), C = w.get(c, 'Carcass'), love = mourns(w, e), mine = b.uni?.slew && tick - b.uni.at < TPD, r = k => 0.15 * hash(e, c * 3 + k, 6406);
  const S = { pena: mine ? (b.uni.slew === 'sorry' ? 0.7 : 0) : 0.18 + 0.4 * m.social + love + r(1), codicia: hornOn(C) && !mine && lifeStage(w, e) === 'adult' ? greedOf(w, e, m) * 0.95 + r(2) : 0, miedo: mine ? 0 : 0.05 + 0.5 * m.nervous + 0.15 * creed(w, e).c - 0.2 * m.bold + r(3), nada: 0.42 }, k = Object.keys(S).reduce((a, q) => (S[q] > S[a] ? q : a), 'nada'), p = at(w, c);
  b.uniBody = { e: c, x: p.x, y: p.y, at: tick, k, love }; tally(grid, `unicornioMuerto_${k}`); b.nextThink = Math.min(b.nextThink ?? tick, tick + 5);
  if (k === 'pena') feel(w, e, 'tristeza', 'encontró muerto a un unicornio', tick, 500); else if (k === 'miedo') feel(w, e, 'miedo', 'un unicornio muerto trae desgracia', tick, 400); else if (k === 'codicia') feel(w, e, 'curioso', 'nadie se llevó el cuerno', tick, 300);
}
// Le contaron que lo mataron (world/tidings.js): al que lo quería le dan ganas de ir adonde quedó.
export function toldSlain(w, e, tick) { const b = w.get(e, 'Brain'); if (b.uniBody || mourns(w, e) < 0.3) return; for (const c of w.query('Carcass', 'Position', 'Species')) if (isUni(w, c)) { const p = at(w, c); if (gap(w, e, c) < 45) { b.uniBody = { e: c, x: p.x, y: p.y, at: tick, k: 'pena', love: mourns(w, e) }; return; } } }
const busyAt = (w, c, me, type) => { for (const o of w.query('Person', 'Brain')) { const j = o !== me && w.get(o, 'Brain').job; if (j && (j.type === type && j.dead === c || j.type === 'HuntGame' && j.prey === c)) return true; } return false; };
// Lo entierra con flores (job BuryUni) y queda su tumba.
export function uniTomb(w, grid, v, e, dead, site, flowers, tick) {
  const c = w.get(dead, 'Carcass'), horn = hornOn(c), m = w.create(); w.add(m, 'Position', { x: site[0] + 0.5, y: site[1] + 0.5, face: 1 });
  w.add(m, 'Structure', { kind: 'memorial', beast: 'unicorn', name: 'Tumba del unicornio', of: 'el unicornio', cause: c.cause, day: day(tick), rite: 'bury', rank: null, fem: fem(w, dead), went: 1, by: nameOf(w, e), flowers, horn: horn ? 1 : 0, village: townOf(w, e), owners: [], beds: 0 });
  grid.blocked[site[1] * grid.w + site[0]] = 1; grid.buildVersion++; w.destroy(dead); tally(grid, 'unicornioEntierro'); news(grid, `${nameOf(w, e)} enterró al unicornio${flowers ? ' con flores' : ''}${horn ? ', con el cuerno puesto' : ''}`); if (v) (v.log ??= []).push({ day: day(tick), text: `${nameOf(w, e)} enterró a un unicornio${flowers ? ' y le dejó flores' : ''}` }); return m;
}
export const uniTombText = st => `Acá está enterrado un unicornio${st.cause === 'cazado' ? ', al que mataron' : ''}. ${st.by} ${st.fem ? 'la' : 'lo'} enterró el día ${st.day}${st.flowers ? ' y le dejó flores' : ''}. ${st.horn ? 'Quedó con el cuerno: nadie se lo sacó.' : 'El cuerno se lo habían llevado.'}`;
export function tombSpot(grid, x, y) { const ok = (a, b) => canPile(grid, a, b) && grid.passable(a, b, false) && !grid.tree[b * grid.w + a] && !grid.bush?.[b * grid.w + a] && !grid.road?.[b * grid.w + a] && !grid.street?.[b * grid.w + a] && !grid.rocky?.[b * grid.w + a]; for (let r = 0; r < 6; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && ok(x + i, y + j) && ok(x + i, y + j + 1) && ok(x + i, y + j - 1)) return [x + i, y + j]; return null; }

// ---- el cuerno ---- Raspado y tomado saca el veneno, y nada más (el dueño sacó lo de limpiar el agua, 1 ene). Se gasta: a las ocho veces se termina.
const needsHorn = (w, e) => w.get(e, 'Health')?.venom > 0.5;
function hornFor(ctx, e) {
  const { w, village: v } = ctx; if (!v || !(countOf(w.get(v.storage, 'Inventory'), 'uhorn') > 0) || v.hornBy != null && v.hornBy !== e && w.get(v.hornBy, 'Brain')?.job?.type === 'UseHorn') return null;
  const me = needsHorn(w, e), walk = w.get(e, 'Health').hp > w.get(e, 'Health').max * 0.25; if (me) return walk && (w.get(e, 'Sick')?.severity ?? 0) < 0.75 ? { to: e, s: 1.35 } : null; const heals = w.has(e, 'Healer'); let best = null, bs = 0;
  for (const o of w.query('Person', 'Health', 'Home')) { if (o === e || townOf(w, o) !== (v.id ?? 0) || !well(w, o) || gap(w, e, o) > 40) continue; const k = needsHorn(w, o); if (!k) continue; const s = (kinOf(w, e).includes(o) ? 1 : heals ? 0.85 : opinion(w, e, o) > 0.45 ? 0.75 : 0) + 0.3; if (s > bs && s >= 1) { bs = s; best = o; } } return best == null ? null : { to: best, s: Math.min(1.25, bs) };
}

// ---- las ganas ---- (ai/utility.js)
export function curseScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), cur = b.job?.type, K = b.curse; if (b.mad?.z) return;
  if (o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || o.Defend > 0 || o.Rescue > 0 || o.TakeCover > 0 || b.brawl) return;
  if (cur === 'DarkVoice') { o.DarkVoice = 3.2; return; } if (K?.say) { if (tick - K.say.at < 120) { o.DarkVoice = 3.2; return; } K.say = undefined; }
  if (K?.call && tick < K.call.until) { o.AskPardon = 3; return; }
  if (b.asleep) return; const n = w.get(e, 'Needs'), grown = lifeStage(w, e) !== 'young', Q = b.uniBody;
  for (const k of ['EatUni', 'BringUni', 'StashUni']) if (cur === k) { o[k] = 2.2; return; }
  if (cur === 'BuryUni') { o.BuryUni = n.hunger < 0.1 || (n.thirst ?? 1) < 0.08 ? 0 : 2.2; return; }   // ya empezó: no lo deja por un cortejo ni por una orden de quien manda
  if (cur === 'TakeHorn' || cur === 'UseHorn' || cur === 'AskPardon') { o[cur] = n.hunger < 0.1 || (n.thirst ?? 1) < 0.08 ? 0 : 1.5; return; } if (!grown) return;
  // El que se está muriendo y tiene la carne, o sabe dónde quedó el cuerpo
  const meat = b.umeat?.n > 0, kept = homeFlesh(w, e) != null, near = Q && w.get(Q.e, 'Carcass')?.meat > 3 && gap(w, e, Q.e) < 30, ail = ailing(w, e), need = ail || faded(b) && K.way === 'hunt'; if (need && !sustained(b) && (meat || kept || near) && accepts(w, e, tick)) { o.EatUni = 2.1; return; }
  if ((meat || kept) && tick >= (b.giveAt ?? 0) && !clock.isNight) { b.giveAt = tick + 60; const to = kinOf(w, e).concat(Object.keys(w.get(e, 'Bonds')?.of ?? {}).map(Number).filter(x => well(w, x) && w.has(x, 'Person') && opinion(w, e, x) > 0.5)).find(x => ailing(w, x) && gap(w, e, x) < 45 && !(w.get(x, 'Brain').fleshAt?.yes === false && tick < w.get(x, 'Brain').fleshAt.until) && !halfLife(w.get(x, 'Brain'))); b.giveTo = to; if (to != null) { o.BringUni = 1.6; return; } }
  if (n.hunger < 0.35 || (n.thirst ?? 1) < 0.3 || n.energy < 0.25) return;
  if (meat && !need && !clock.isNight && tick >= (b.stashAt ?? 0) && !ctx.village?.evac && !ctx.village?.move) { if (wouldStash(w, e, b)) o.StashUni = 0.9; else b.stashAt = tick + 300; }
  if (tick >= (b.hornAt ?? 0)) { b.hornAt = tick + 90; const H = hornFor(ctx, e); b.hornTo = H?.to; if (H) o.UseHorn = H.s; } const day = clock.hour > 6 && clock.hour < 18;
  if (Q && !Q.done && day && (!w.has(Q.e, 'Carcass') || tick - Q.at > 3 * TPD)) Q.done = 1;
  if (Q && !Q.done && day && !w.has(e, 'Pregnancy') && !w.has(e, 'Sick') && tick >= (Q.next ?? 0)) { Q.next = tick + 40; const pena = Q.k === 'pena' && lifeStage(w, e) !== 'young', horn = Q.k === 'codicia' && hornOn(w.get(Q.e, 'Carcass')); if ((pena || horn) && !busyAt(w, Q.e, e, 'BuryUni') && !busyAt(w, Q.e, e, 'TakeHorn')) { if (horn) o.TakeHorn = 1; else o.BuryUni = Math.min(1.3, 0.75 + 0.6 * Q.love + 0.25 * mindOf(w, e).social); } }
  if (day && halfLife(b) && pardonable(w, e) && tick >= (K.askAt ?? 0)) { K.askAt = tick + 150; const u = nearestUni(w, e, 26); if (u != null && (K.askU = u) != null) o.AskPardon = 1.05; }
  // ¿Y si la carne lo salva? A él, o al que quiere. Hay que creer en el unicornio, y no cualquiera se anima a pensarlo.
  const U = b.uni; if (U?.greed && (U.why === 'save' || U.why === 'live') && !(U.why === 'live' ? ail : ailing(w, U.for) && well(w, U.for))) { U.greed = 0; U.why = undefined; if (isUni(w, b.quarry?.e)) b.quarry = null; }
  if (!U?.believe || U.greed || U.sorry || U.shamed || meat || kept || halfLife(b) || tick < (b.lifeAt ?? 0) || w.has(e, 'Pregnancy')) return; b.lifeAt = tick + 300;
  const who = ail && ail !== 'hambre' ? e : kinOf(w, e).find(x => { const a = ailing(w, x); return a && a !== 'hambre' && a !== 'viejo' && opinion(w, e, x) > 0.1 && !halfLife(w.get(x, 'Brain')); }); if (who == null) return; const m = mindOf(w, e), sad = Math.max(mourns(w, e), 0), h = 0.25 * hash(e, who + Math.floor(tick / TPD), 6407);
  if ((who === e ? 0.22 + 0.35 * m.nervous + 0.25 * m.bold - 0.4 * sad + h : 0.3 + 0.3 * m.bold + 0.25 * m.social + (lifeStage(w, who) === 'young' ? 0.2 : 0) - 0.4 * sad + h) > 0.52) { want(w, e, tick, who === e ? 'live' : 'save', who); tally(grid, `unicornioPor_${who === e ? 'vivir' : 'salvar'}`); news(grid, who === e ? `${nameOf(w, e)} se está muriendo, y dicen que la carne del unicornio salva` : `${nameOf(w, e)} quiere salvar a ${nameOf(w, who)}, y dicen que la carne del unicornio salva`); }
}

// ---- en palabras ----
export function curseThought(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b?.curse, j = b?.job, a = fem(w, e) ? 'a' : 'o'; if (!w.has(e, 'Person') || b.asleep) return '';
  switch (j?.type) {
    case 'DarkVoice': return `«${j.say?.t ?? '...'}» ${j.yes == null ? 'Callate. Callate.' : j.yes ? 'Capaz que tiene razón.' : 'No. Eso no soy yo.'}`; case 'EatUni': return K?.at ? 'Otra vez. Una más, y basta.' : 'Es amarga. Pero no me quiero morir.'; case 'BringUni': return `Que la coma. Después vemos. Después vemos.`; case 'StashUni': return 'En casa va a estar más segura. Espero.';
    case 'BuryUni': return j.ph === 'flowers' ? 'Algo lindo para taparlo.' : 'No se merecía quedar tirado.'; case 'TakeHorn': return `Él ya no lo necesita. Yo sí.`; case 'UseHorn': return j.to === e ? 'Dicen que el cuerno saca el veneno.' : `Aguantá, ${first(w, j.to)}. Ya te llevo el cuerno.`; case 'AskPardon': return 'Perdón. Perdón. No te voy a hacer nada.';
  }
  if (!K) return b.cleansed && tick - b.cleansed.at < 2 * TPD && hash(e, Math.floor(tick / 400), 6410) < 0.5 ? 'Me miró y me perdonó. Me había olvidado de lo que era el silencio.' : b.uniBody && tick - b.uniBody.at < 600 ? { pena: 'Quién puede hacerle eso a un animal así.', miedo: 'Un unicornio muerto. Esto no va a terminar bien.', codicia: 'Tiene el cuerno todavía.' }[b.uniBody.k] ?? '' : '';
  const L = K.last2; if (L && tick - L.at < 300) return L.yes ? `«${L.t}» Capaz que tiene razón.` : `La voz se calló. Por ahora.`; if (hash(e, Math.floor(tick / 500), 6411) > 0.45) return '';
  if (!halfLife(b)) return 'Me lavé la mano mil veces. No sale.'; if (K.power > 0) return hash(e, Math.floor(tick / 500), 6412) < 0.5 ? 'La comida no tiene gusto a nada.' : `Estoy viv${a}. Creo que estoy viv${a}.`;
  return { hunt: 'Se me va la fuerza. Necesito más. Una sola vez más.', hold: 'No voy a matar a otro. Aguanto un día más.', rest: `Ya está. No quiero que muera otro por mí.` }[K.way] ?? '';
}
// Para su ficha: { sum, rows: [[dibujo, texto, título]] }.
export function curseRows(w, e, tick) {
  const b = w.get(e, 'Brain'), K = b?.curse, f = fem(w, e), R = []; if (!w.has(e, 'Person')) return null;
  if (!K) return b?.cleansed ? { sum: `Un unicornio ${f ? 'la' : 'lo'} perdonó`, icon: 'heart', rows: [['heart', `el día ${day(b.cleansed.at)}. Le volvió el color, la fuerza y la alegría`, `${f ? 'La' : 'Lo'} perdonaron:`]] } : null;
  if (halfLife(b)) {
    const d = Math.round(K.power * LASTS / TPD); R.push(['food', `el día ${day(K.at)}${K.why === 'sinsaber' ? ', sin saber qué era' : K.why && AIL[K.why] ? `, cuando ${AIL[K.why][f ? 1 : 0]}` : ''}${K.n > 1 ? ` (ya van ${K.n} veces)` : ''}`, 'Comió carne de unicornio:']); R.push(['life', K.power > 0 ? `le alcanza para ${d < 1 ? 'menos de un día' : d === 1 ? 'un día' : `${d} días`}` : 'se le terminó', 'La fuerza que le dio:']);
    if (!(K.power > 0)) R.push(['think', { hunt: 'salir a buscar otro unicornio', hold: 'aguantar sin comer más', rest: 'no matar a otro, y que le llegue su hora' }[K.way] ?? 'todavía no sabe qué hacer', 'Eligió:']); R.push(['heart', slayer(w, e) ? 'nadie: un unicornio no perdona al que mató a otro' : `solo un unicornio vivo que ${f ? 'la' : 'lo'} perdone`, `${f ? 'La' : 'Lo'} puede curar:`]);
  }
  if (slayer(w, e)) R.push(['skull', 'la tiene manchada, y no se le va nunca', 'La mano con que mató:']);
  if (K.last2 || K.say) { R.push(['hear', `«${K.last2?.t ?? K.say?.t ?? '...'}»${K.last2 ? K.last2.yes ? ', y le hizo caso' : ', y no le hizo caso' : ''}`, 'Lo último que le dijo la voz:']); R.push(['self', `${K.held === 1 ? '1 vez' : `${K.held ?? 0} veces`}, y le hizo caso ${K.heeded ?? 0}`, 'La aguantó:']); if (well(w, K.calmBy)) R.push(['pals', nameOf(w, K.calmBy), 'Se calla cuando está cerca:']); }
  const V = Object.entries(K.folk ?? {}).filter(([o]) => w.has(+o, 'Person')), q = k => V.filter(x => x[1] === k).map(([o]) => first(w, +o)), names = L => (L.length > 4 ? `${L.slice(0, 3).join(', ')} y ${L.length - 3} más` : L.join(', ')); if (q('cuida').length) R.push(['heart', names(q('cuida')), `${f ? 'La' : 'Lo'} cuidan:`]); if (q('miedo').length) R.push(['danger', names(q('miedo')), 'Le tienen miedo:']);
  return { sum: halfLife(b) ? (K.power > 0 ? 'Quedó con media vida' : 'La media vida se le apaga') : 'Mató a un unicornio, y oye una voz', icon: 'skull', rows: R };
}

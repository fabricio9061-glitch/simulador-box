// Cómo se gobierna cada pueblo: quién manda y cómo se elige. Lo pidió el dueño (31 dic): «desarrollar diferentes sistemas políticos estilo monarquía, electoral...» y
// «hay que ver cómo lo deciden las razas al ponerlas en el mundo».
// · Ningún pueblo trae un sistema puesto. Cada adulto tiene su idea (ideaOf): sale de cómo es, de lo que vivió y de cómo le va con el que hay. La raza empuja un poco, y a
//   cada uno distinto (ai/own-way.js). Se contagia charlando (tellIdea), y nadie se convence de golpe.
// · Al llegar, uno los guía por ahora. La primera noche en que son tres o más lo hablan y queda lo que quiere la mayoría (daily).
// · Después puede cambiar: donde se vota, por votación; con un rey, si acepta o si lo sacan; y uno con bastantes de su lado puede quedarse con todo por la fuerza (grab).
// De la vida real: hoy hay 43 monarquías y en 5 el rey decide todo; en casi todas hereda la familia (en.wikipedia.org/wiki/List_of_current_monarchies). En Suiza gobiernan
//   siete juntos y el presidente cambia cada año (admin.ch/en/the-federal-council). En los grupos chicos quien guía no puede obligar a nadie: habla por los demás y tiene que
//   convencerlos (pressbooks.pub/perspectives2e, capítulo de antropología política). Los plazos y cuánto pesa cada cosa los decidimos nosotros.
// · Gobierno religioso: guía quien habla en nombre de un dios. Solo lo quiere el que cree, y sale si más de la mitad cree en el mismo. No hereda la familia: al Papa lo votan de
//   por vida (thecollector.com/theocracies-exist-world-today). Si quien guía deja de creer, buscan a otro; si ya nadie cree, se vuelve a hablar.
// · Gobierno de los ricos: casi nadie lo pide. Sale cuando unos pocos juntaron casi todo y a los demás los tienen debiendo o comiendo de su mano, y no se animan a decir que no
//   (buyIn). En Venecia unas familias de comerciantes cerraron el consejo en 1297 y quedó para los suyos (en.wikipedia.org/wiki/Great_Council_of_Venice).
// v.polity (en la capital; los demás pueblos del reino la siguen) = { k, at, by, n, of, seats: los del consejo, turn, votedAt, god: en nombre de quién } · v.polities = las que tuvo
// Brain.hum.pol = { d: { sistema: cuánto le subió o le bajó por lo vivido y lo charlado }, at, told }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { YEAR, YEAR_DAYS, hourOf } from '../core/calendar.js';
import { hash } from '../core/rng.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, tickNow } from '../ai/mind.js';
import { share } from '../ai/own-way.js?v=903';
import { allVillages } from './kingdoms.js';
import { capitalOf, isCapital, kinWord, townsOf } from './realm.js?v=903';
import { childrenOf, nameOf } from './family.js';
import { opinion, bond } from './social.js';
import { feel } from './feelings.js';
import { lifeOf } from './life.js?v=903';
import { rulesWill, wantsRule } from './own-call.js?v=903';
import { useOf } from './customs.js?v=903';
import { creed, godById, godTitle } from './faith.js?v=903';
import { leansOn, wealthOf } from './economy.js?v=903';

export const TERM = 2 * YEAR, TURN = YEAR;                                // cada cuánto se vota (dos años: 16 días, lo pidió el dueño el 31 dic; hasta la v851 eran 4 días) y cuánto le toca a cada uno del consejo. El consejo se renueva cada 2 * TERM
const every = y => `cada ${y > 1 ? `${y} años` : 'año'} (${y * YEAR_DAYS} días)`;
export const WAYS = {
  crown: { name: 'Monarquía', icon: 'crown', how: 'Manda uno solo toda la vida, y después sigue alguien de su familia', want: 'que mande uno solo y después su familia', title: ['rey', 'reina'], realm: 'Reino', tell: 'Mejor uno solo que mande...' },
  vote: { name: 'Elecciones', icon: 'scroll', how: `Votan todos los adultos ${every(2)}, y quien guía puede perder`, want: 'votar a quien los guíe', title: ['presidente', 'presidenta'], realm: 'Estado', tell: 'Tendríamos que votar...' },
  council: { name: 'Consejo', icon: 'pals', how: `Deciden unos pocos entre todos, y ${every(1)} le toca a otro hablar por ellos`, want: 'un consejo que decida', title: ['cabeza del consejo', 'cabeza del consejo'], realm: 'Consejo', tell: 'Varios piensan mejor que uno...' },
  folk: { name: 'Asamblea', icon: 'heart', how: 'Nadie da órdenes: lo hablan entre todos, y uno lleva la palabra', want: 'que decidan entre todos', title: ['vocero', 'vocera'], realm: 'Pueblo', tell: 'Acá decidimos entre todos...' },
  elders: { name: 'Consejo de ancianos', icon: 'book', how: 'Deciden los mayores, que vivieron más, y se turnan para hablar por todos', want: 'que decidan los más viejos', title: ['anciano mayor', 'anciana mayor'], realm: 'Consejo', tell: 'Los viejos saben más...' },
  wise: { name: 'Gobierno de los que más saben', icon: 'think', how: `Deciden los que mejor hacen las cosas, y ${every(4)} se fijan quiénes son`, want: 'que decidan los que más saben', title: ['maestro mayor', 'maestra mayor'], realm: 'Consejo', tell: 'Que decida el que sabe...' },
  lot: { name: 'Por sorteo', icon: 'star', how: `C${every(1).slice(1)} sortean a quién le toca guiar, entre los que quieren`, want: 'sortear a quién le toca', title: ['guía por sorteo', 'guía por sorteo'], realm: 'Pueblo', tell: '¿Y si lo sorteamos?' },
  parl: { name: 'Monarquía con elecciones', icon: 'crown', how: `Hay un rey o una reina que no gobierna, y ${every(2)} votan a quien decide`, want: 'un rey que no gobierne y votar a quien decide', title: ['primer ministro', 'primera ministra'], realm: 'Reino', tell: 'Un rey está bien, pero que decida otro...' },
  god: { name: 'Gobierno religioso', icon: 'star', how: 'Guía quien habla en nombre de su dios, hasta que muera o deje de creer', want: 'que guíe quien habla en nombre de su dios', title: ['sumo sacerdote', 'suma sacerdotisa'], realm: 'Templo', tell: 'Que nos guíe quien lo escucha...' },
  rich: { name: 'Gobierno de los ricos', icon: 'chest', how: 'Deciden los pocos que más tienen, y se turnan para hablar por todos', want: 'que decidan los que más tienen', title: ['gran señor', 'gran señora'], realm: 'República', tell: 'El que más tiene sabe manejar las cosas...' },
  force: { name: 'Mando por la fuerza', icon: 'sword', how: 'Manda quien se impuso, hasta que otro pueda más', want: 'que mande el más fuerte', title: ['caudillo', 'caudilla'], realm: 'Dominio', tell: 'Que mande el más fuerte...' },
};
const FAIR = new Set(['talk', 'vote', 'yield', 'revolt', 'back']);                 // los sistemas que quiso la mayoría
const BLAMES = new Set(['vote', 'parl', 'council', 'lot', 'folk', 'wise', 'elders']);   // si les va mal, cambian a quien guía
const KS = Object.keys(WAYS), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000;
// Lo que tira cada raza. Es un empujón: el carácter de cada uno pesa más. (Lo decidimos nosotros, mirando cómo elegía guía cada una hasta la v814.)
// Los sistemas en que deciden varios y se turnan, y cada cuánto se renueva cada uno.
const SEATED = new Set(['council', 'elders', 'wise', 'rich']);
export const seated = k => SEATED.has(k);
export const due = (P, tick) => !!P && (P.k === 'god' ? P.votedAt == null : seated(P.k) ? !P.seats || P.seats.length < 2 && tick - P.votedAt > TPD || tick - P.votedAt >= 2 * TERM : P.k === 'lot' ? tick - P.votedAt >= TURN : (P.k === 'vote' || P.k === 'parl' || P.k === 'folk') && tick - P.votedAt >= TERM);
const LEAN = { orc: { force: 0.26, council: -0.06, parl: -0.1, elders: -0.05 }, dwarf: { council: 0.06, crown: 0.12, wise: 0.1 }, elf: { council: 0.14, elders: 0.12, folk: 0.06, force: -0.2 }, alien: { folk: 0.08, vote: 0.08, wise: 0.16, force: -0.22 }, neander: { folk: 0.22, elders: 0.12, parl: -0.2, lot: -0.05, crown: -0.08, vote: -0.06 } };
const grown = (w, e) => lifeStage(w, e) !== 'young', F = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const log = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); if (v.log.length > 30) v.log.shift(); };
export const headIn = v => (v.race ? v.head : v.leader) ?? null;
export const wayOf = (root, v) => (root ? capitalOf(root, v) : v)?.polity?.k ?? null;
export const freeWay = k => !!k && k !== 'crown' && k !== 'force' && k !== 'god' && k !== 'rich';   // el que guía no es dueño de nadie: lo pusieron los demás y lo pueden sacar
const folkIn = (w, towns) => { const ids = new Set(towns.map(t => t.id ?? 0)); return [...w.query('Person', 'Health', 'Home', 'Brain', 'Needs')].filter(e => ids.has(w.get(e, 'Home').village ?? 0) && !w.has(e, 'Carcass') && !w.get(e, 'Brain').mad?.z && grown(w, e)); };

// ---- lo que piensa cada uno ----
// Cuánto le gusta cada sistema. n: cuántos son. Devuelve { k: el que prefiere, s: { sistema: cuánto }, gap: cuánto le saca al segundo }.
export function ideaOf(w, e, cap, n = 8) {
  const m = mindOf(w, e), b = w.get(e, 'Brain'), race = w.get(e, 'Person')?.race, t = w.get(e, 'Person')?.temper, D = b.hum?.pol?.d ?? {}, now = cap?.polity?.k ?? null, R = cap ? headIn(cap) : null;
  const cast = Math.max(0, ...lifeOf(w, e).filter(q => q.k === 'exiled').map(q => q.w)), old = lifeStage(w, e) === 'old' ? 1 : 0, op = R != null && R !== e && w.has(R, 'Health') ? opinion(w, e, R) : 0, kin = R != null && w.has(R, 'Family') && R !== e && !!kinWord(w, R, e);
  const s = {
    crown: 0.2 + 0.32 * m.nervous + 0.2 * (1 - m.curious) + 0.05 * old - 0.15 * cast + (now === 'crown' ? 0.3 * op + (kin ? 0.35 : 0) + (R === e ? 0.4 : 0) : 0),
    vote: 0.2 + 0.32 * m.curious + 0.22 * m.social + 0.1 * cast,
    council: 0.2 + 0.28 * (1 - m.bold) + 0.24 * m.social + 0.12 * old + 0.15 * cast,
    folk: 0.14 + 0.3 * m.social + 0.2 * (1 - m.nervous) + 0.12 * clamp(1 - n / 14, 0, 1) + 0.2 * cast,
    elders: 0.13 + 0.3 * old + 0.2 * m.nervous + 0.2 * (1 - m.curious) + 0.12 * m.social,
    wise: 0.13 + 0.26 * m.curious + 0.26 * m.active + 0.05 * (1 - m.social),
    lot: 0.1 + 0.24 * m.curious + 0.14 * m.bold + 0.25 * cast,
    parl: 0.16 + 0.2 * m.nervous + 0.2 * m.social + 0.08 * m.curious + (now === 'crown' ? 0.12 * op + (kin ? 0.15 : 0) : 0) + (cap?.polity?.king === e ? 0.4 : 0),
    force: 0.04 + 0.42 * m.bold + 0.3 * (1 - m.social) + (t === 'tirano' ? 0.15 : t === 'generoso' ? -0.12 : 0) + 0.2 * Math.max(0, useOf(w, e, 'arms')) - 0.35 * cast + (now === 'force' ? 0.2 * op + (R === e ? 0.4 : 0) : 0),
  };
  if (now) { const age = Math.max(0, tickNow() - cap.polity.at); s[now] += (FAIR.has(cap.polity.by) ? 0.22 * Math.exp(-age / TERM) : 0) + 0.22 * Math.min(1, age / (3 * TERM)); }   // a lo recién elegido le dan tiempo, y lo que lleva años es lo suyo
  const C = creed(w, e), mine = wealthOf(w, e), fed = leansOn(w, e), ours = cap?.polity?.god;   // el que no cree en nada no quiere que lo guíe un dios, y el que cree en otro, menos
  s.god = 0.02 + 0.5 * C.c + 0.2 * m.nervous + 0.1 * m.social - 0.12 * m.bold + (now === 'god' ? (C.k === ours ? 0.12 + 0.2 * op : -0.6) + (R === e ? 0.3 : 0) : 0);
  s.rich = -0.1 + (mine > 12 ? 0.45 : 0) + (t === 'tirano' ? 0.12 : t === 'generoso' ? -0.2 : 0) + 0.12 * m.nervous + (fed ? -0.15 : 0) + (now === 'rich' ? 0.25 * op + (cap.polity.seats?.includes(e) ? 0.5 : 0) : 0);
  for (const k of KS) s[k] += (LEAN[race]?.[k] ?? 0) * share(e) + (hash(e, k.charCodeAt(0) * 7 + k.length, 815) - 0.5) * 0.34 + (D[k] ?? 0) + (k === now ? 0.1 : 0);   // y lo conocido tira
  if (!C.k) s.god = -1; if (now !== 'rich' && mine <= 0 && !fed) s.rich = Math.min(s.rich, 0.1);
  const L = [...KS].sort((a, c) => s[c] - s[a]); return { k: L[0], s, gap: s[L[0]] - s[L[1]] };
}
const nudge = (w, e, k, d) => { const P = ((w.get(e, 'Brain').hum ??= { y: {} }).pol ??= { d: {} }); P.d[k] = r3(clamp((P.d[k] ?? 0) + d, -0.6, 0.6)); };
// Le gustó lo que le propusieron (proposals.js): le quedan un poco más de ganas, y se le van yendo. No cambia el sistema: para eso está `daily`.
export const leanTo = (w, e, k) => { if ((w.get(e, 'Brain').hum?.pol?.d?.[k] ?? 0) < 0.2) nudge(w, e, k, 0.08); };
// Lo que le hizo pensar el día: con hambre, con nervios o viendo que echan a uno, el sistema que hay le gusta menos.
function dayFelt(w, e, cap, v, tick) {
  const H = (w.get(e, 'Brain').hum ??= { y: {} }), D = (H.pol ??= { d: {} }).d, now = cap.polity?.k, m = mindOf(w, e), n = w.get(e, 'Needs'), st = w.get(e, 'Mood')?.stress ?? 0;
  for (const k in D) { D[k] = r3(D[k] * 0.96); if (Math.abs(D[k]) < 0.01) delete D[k]; }
  if (!now || headIn(cap) === e) return;
  let d = (n.hunger < 0.3 ? -0.08 : 0) + (w.get(e, 'Home').hut == null && tick - cap.polity.at > 3 * TPD ? -0.02 : 0) + (st > 0.6 ? -0.05 : 0); if (!d && n.hunger > 0.55 && st < 0.35) d = 0.02;
  if (H.tyranny && tick - H.tyranny.at < TPD) { d -= 0.14; nudge(w, e, 'vote', 0.05); nudge(w, e, 'folk', 0.05); }
  const H0 = headIn(cap);
  if (now === 'god' && H0 != null && creed(w, e).k !== cap.polity.god && w.has(H0, 'Person')) { d -= 0.05 + 0.05 * m.bold; bond(w, e, H0, -0.05, false); }   // no es su dios, y le toca obedecer igual
  if (now === 'rich' && H0 != null && leansOn(w, e) && !cap.polity.seats?.includes(e)) { d -= 0.04 + 0.05 * m.bold; for (const o of cap.polity.seats ?? []) if (w.has(o, 'Person')) bond(w, e, o, -0.03, false); }
  if (d < 0 && BLAMES.has(now) && !(H.tyranny && tick - H.tyranny.at < TPD)) { if (H0 != null && w.has(H0, 'Person')) bond(w, e, H0, d * 0.4, false); d *= 0.2; }   // donde eligen a quien guía, los días malos se los cobran a esa persona, no a la manera de elegirla
  if (d) nudge(w, e, now, d);
  if (v.raidedAt != null && tick - v.raidedAt < TPD) { nudge(w, e, 'force', 0.07 * m.bold); nudge(w, e, 'crown', 0.05 * m.nervous); }   // con miedo se busca a uno fuerte
}
// De charla en charla (ai/human-mind.js). El que lo tiene claro se lo cuenta a otro, y pesa si el otro lo quiere.
export function tellIdea(w, e, o, trust, tick) {
  const H = w.get(e, 'Brain').hum; if (!H || tick < (H.pol?.told ?? 0) || !grown(w, e) || !grown(w, o)) return null;
  const v = capOf(w, e), a = ideaOf(w, e, v), b = ideaOf(w, o, v); if (a.gap < 0.06 || a.k === b.k) return null;
  (H.pol ??= { d: {} }).told = tick + TPD / 3; const m = mindOf(w, o); nudge(w, o, a.k, 0.09 * trust * (0.5 + 0.5 * mindOf(w, e).social) * (1.35 - 0.7 * m.bold)); return { t: 'way', k: a.k };
}
let ROOT = null;                                                          // el mundo de ahora, para la charla y las fichas (lo pone politySystem)
const capOf = (w, e) => { const v = ROOT && allVillages(ROOT).find(t => (t.id ?? 0) === (w.get(e, 'Home')?.village ?? 0)); return v ? capitalOf(ROOT, v) : null; };

// ---- quiénes deciden ---- (ir a la guerra, hacer la paz: own-call.js)
export function deciders(w, v) {   // con un consejo, los del consejo
  const k = wayOf(ROOT, v), L = headIn(v), ok = e => e != null && w.has(e, 'Person') && w.has(e, 'Brain') && w.has(e, 'Health') && !w.has(e, 'Carcass');
  if (seated(k) && v.polity?.seats) { const S = v.polity.seats.filter(ok); if (S.length) return S; }
  if (k === 'folk') { const A = folkIn(w, [v]); if (A.length) return A; }
  return ok(L) ? [L] : [];
}

// Quién firma lo que resuelve el pueblo.
export const voiceOf = v => ({ council: 'El consejo', elders: 'El consejo', wise: 'El consejo', rich: 'El consejo de los ricos', folk: 'La asamblea' }[wayOf(ROOT, v)] ?? 'El líder');

// ---- cambiar ----
const strong = (w, e) => { const h = w.get(e, 'Health'); return (0.35 + mindOf(w, e).bold) * h.hp / h.max * (w.has(e, 'Soldier') ? 1.6 : 1) * (lifeStage(w, e) === 'old' ? 0.7 : 1) * (w.has(e, 'Pregnancy') || w.has(e, 'Sick') ? 0.4 : 1); };
const sum = (w, L) => L.reduce((n, e) => n + strong(w, e), 0);
export const strongest = (w, L) => { const Q = L.filter(e => wantsRule(w, e)), P = Q.length ? Q : L; return P.length ? P.reduce((a, b) => (strong(w, b) > strong(w, a) ? b : a)) : null; };
// Queda el sistema nuevo. Quién guía lo resuelve cada pueblo apenas puede (v.recall: society.js y race-lore.js).
let NEXT = null;                                                          // en nombre de quién, si queda un gobierno religioso
function settle(w, root, v, k, by, n, of, tick, lead = null, out = null, why = null) {
  const old = v.polity, was = headIn(v), head = k === 'crown' && old?.king != null && w.has(old.king, 'Health') ? old.king : was; if (head !== was && lead == null) lead = head;   // el rey que no gobernaba vuelve a mandar
  if (old?.king != null && w.has(old.king, 'Brain')) w.get(old.king, 'Brain').crest = undefined;
  if (k === 'parl' && old?.k === 'crown' && by !== 'revolt') out = was;
  v.polity = { k, at: tick, by, n, of, votedAt: tick, ...(why && { why }), ...(k === 'god' && { god: NEXT, votedAt: null }), ...(k === 'parl' && old?.k === 'crown' && by !== 'revolt' && { king: was }) }; (v.polities ??= []).push({ k, by, day: Math.floor(tick / TPD) + 1 }); if (v.polities.length > 10) v.polities.shift();
  const keep = k === 'crown' && by !== 'force' && head != null && head !== out && w.has(head, 'Health');   // si ya los guiaba alguien, es quien se corona
  if (keep && !v.race) { v.crowned = false; const Q = w.get(head, 'Leader'); if (Q) Q.rank = 'leader'; }   // se corona: lo anuncia realm.js
  if (lead != null || !keep) for (const t of townsOf(root, v.id ?? 0)) if (t === v || freeWay(k)) t.recall = { lead: t === v ? lead : null, out };
}
// La corona de oro es del que reina; el que guía de otra manera lleva la vincha. (1 y 2: render/rig-human.js)
export const crownArt = (w, e) => { if (w.get(e, 'Brain')?.crest) return 1; const L = w.get(e, 'Leader'); return L ? (L.rank === 'gov' || (L.pol && L.pol !== 'crown') ? 2 : 1) : w.get(e, 'Brain')?.head ? 2 : 0; };
// Lo que falta para que un dios guíe: que más de la mitad crea en el mismo. Los que piden que guíe otro dios se quedan con su segunda idea.
function oneGod(ideas, w, P) {
  const n = {}; let top = P?.k === 'god' ? P.god : null; if (!top) for (const [e, I] of ideas) if (I.k === 'god') { const k = creed(w, e).k; n[k] = (n[k] ?? 0) + 1; if (!top || n[k] > n[top]) top = k; }
  for (const [e, I] of ideas) if (creed(w, e).k !== top && I.s.god > -1) { I.s.god = -1; if (I.k === 'god') I.k = [...KS].sort((a, b) => I.s[b] - I.s[a])[0]; }
  return top;
}
const godWord = k => (k === 'you' ? 'quien los mira desde arriba' : godById(k)?.name ?? 'su dios');
// Unos pocos juntaron casi todo. Los que les deben o comen de lo suyo lo piensan: uno acepta porque los necesita, y otro no se calla.
function buyIn(w, root, v, L, tick) {
  if (tick - (v.boughtAt ?? -1e9) < 3 * TPD || v.polity.k === 'rich' || L.length < 5) return false;
  const all = L.reduce((n, e) => n + wealthOf(w, e), 0), R = [...L].sort((a, b) => wealthOf(w, b) - wealthOf(w, a)).slice(0, L.length < 9 ? 2 : 3), W = R.filter(e => rulesWill(w, e) > 0.45 && w.get(e, 'Person').temper !== 'generoso');
  if (all < 30 || !W.length || R.reduce((n, e) => n + wealthOf(w, e), 0) < all * 0.6) { v.polity.purse = 0; return false; }
  const held = v.polity.purse = (v.polity.purse ?? 0) + 1, free = freeWay(v.polity.k); if (held < LONG || (free && !causeOf(v))) return false;   // no alcanza con una buena semana: un año juntando casi todo, y donde eligen a quien guía, además que el pueblo la esté pasando mal
  const yes = L.filter(e => W.includes(e) || !R.includes(e) && e !== headIn(v) && leansOn(w, e) && 0.35 + Math.max(...W.map(o => opinion(w, e, o))) * 0.5 + 0.3 * mindOf(w, e).nervous - 0.45 * mindOf(w, e).bold > 0.25); if (free ? yes.length * 3 < L.length * 2 : yes.length * 2 <= L.length) return false;
  v.boughtAt = tick; const names = list(w, W), one = W.length < 2; log(v, tick, `${names} ${one ? 'tiene' : 'tienen'} casi todo, y ahora también ${one ? 'decide' : 'deciden'}: ${yes.length - W.length} de ${L.length} les deben o comen de lo suyo y no dijeron que no`.replace('les deben', one ? 'le deben' : 'les deben'), true);
  for (const e of L) if (!yes.includes(e)) { for (const o of W) bond(w, e, o, -0.1, false); feel(w, e, 'enojo', 'ahora mandan los que más tienen', tick, TPD / 4); }
  settle(w, root, v, 'rich', 'rich', yes.length, L.length, tick, null, W.includes(headIn(v)) ? null : headIn(v)); return true;
}
const rulerWord = (w, v) => { const e = headIn(v); return e != null && w.has(e, 'Person') ? nameOf(w, e) : 'quien los guiaba'; };

// Uno se quiere quedar con el mando por la fuerza. Primero mira con quién cuenta; el muy valiente se cree más de lo que es.
function grab(w, root, v, L, ideas, tick) {
  if (tick - (v.grabbedAt ?? -1e9) < 4 * TPD) return false;
  const now = v.polity.k, H = headIn(v), who = L.filter(e => (e !== H || now !== 'force') && ideas.get(e).k === 'force' && rulesWill(w, e) > 0.58 && mindOf(w, e).bold > 0.58 && !w.has(e, 'Pregnancy')).sort((a, b) => strong(w, b) - strong(w, a))[0];
  if (who == null) return false;
  const with_ = L.filter(e => e === who || (e !== H && (ideas.get(e).k === 'force' ? 0.15 : 0) + opinion(w, e, who) * 0.7 + (kinWord(w, who, e) ? 0.3 : 0) - (H != null && H !== who ? opinion(w, e, H) * 0.5 : 0) > 0.22));
  const against = L.filter(e => !with_.includes(e) && mindOf(w, e).bold > 0.4 && (e === H || ideas.get(e).k === now || (H != null && opinion(w, e, H) > 0.3) || opinion(w, e, who) < -0.1));
  const mine = sum(w, with_), theirs = sum(w, against); if (with_.length < 2 || (freeWay(now) && with_.length * (causeOf(v) ? 3 : 2) < L.length) || mine * (0.85 + 0.5 * mindOf(w, who).bold) < theirs * 1.15) return false;
  v.grabbedAt = tick; const why = causeOf(v);   // donde eligen a quien guía, sin una crisis nadie acompaña a unos pocos
  if (mine > theirs) {
    log(v, tick, `${nameOf(w, who)} se quedó con el mando por la fuerza${H === who ? '' : ` en lugar de ${rulerWord(w, v)}`}: ${with_.length} de ${L.length} estaban de su lado`, true);
    v.fear = clamp((v.fear ?? 0) + 0.25, 0, 1); for (const e of against) bond(w, e, who, -0.2, false);
    settle(w, root, v, 'force', 'force', with_.length, L.length, tick, who, null, why); return true;
  }
  log(v, tick, `${nameOf(w, who)} quiso quedarse con el mando por la fuerza y no lo dejaron`, true); feel(w, who, 'enojo', 'no lo dejaron mandar', tick, TPD / 3);
  for (const e of against) bond(w, e, who, -0.15, false); return true;
}
// Con plazos largos no hace falta aguantar a quien guía mal: si a más de la mitad ya no le cae bien, eligen de nuevo antes de tiempo. Puede volver a ganar, y recién a los dos días se puede pedir otra vez.
const EARLY = { vote: 'la votación', parl: 'la votación', council: 'la elección del consejo', lot: 'el sorteo' };
function sour(w, v, L, tick) {
  const P = v.polity, H = headIn(v); if (!EARLY[P.k] || P.votedAt == null || H == null || !w.has(H, 'Person') || tick - P.votedAt < 2 * TPD) return false;
  const n = L.filter(e => e !== H && opinion(w, e, H) < -0.15).length; if (n * 2 <= L.length) return false;
  log(v, tick, `${n} de ${L.length} ya no quieren que ${nameOf(w, H)} los guíe: adelantan ${EARLY[P.k]}`, true); P.votedAt = tick - 2 * TERM; return true;
}
// ---- cuándo un pueblo cambia su manera de gobernarse ----
// Nunca de la nada. En los países de verdad el sistema casi no cambia sin una crisis: desde 1980 hubo seis reformas electorales grandes en democracias asentadas (Renwick, 2010,
// assets.cambridge.org/97805217/65305/excerpt/9780521765305_excerpt.pdf); las que todavía no echaron raíces caen sobre todo en las crisis económicas (Svolik, 2008,
// econpapers.repec.org/RePEc:cup:apsrev:v:102:y:2008:i:02:p:153-168_08), y las constituciones se reemplazan por guerras, crisis y cambios de poder (law.uchicago.edu/node/1213).
// Hace falta: un motivo que dure (`strain`), que lo quieran dos de cada tres, y que lo sigan queriendo varias noches seguidas (`P.mull`). Sin motivo, casi todos y durante un año.
// (Las cantidades las decidimos nosotros.)
const WHY = { hunger: 'días de hambre', war: 'los ataques', cruel: 'los castigos de quien manda' }, LONG = YEAR_DAYS, SOON = 3;
function strain(w, v, towns, L, tick) {
  const S = v.woes ??= { hunger: 0, war: 0, cruel: 0 }, add = (k, on) => { S[k] = on ? Math.min(5, S[k] + 1) : r3(S[k] * 0.6); };
  add('hunger', L.filter(e => w.get(e, 'Needs').hunger < 0.3).length * 3 > L.length); add('war', towns.some(t => t.raidedAt != null && tick - t.raidedAt < TPD));
  add('cruel', L.filter(e => { const T = w.get(e, 'Brain').hum?.tyranny; return T && tick - T.at < 2 * TPD; }).length * 3 > L.length);
}
const causeOf = v => { const k = Object.entries(v.woes ?? {}).sort((a, b) => b[1] - a[1])[0]; return k && k[1] >= 2 ? k[0] : null; };   // dos días malos casi seguidos
// Una vez por día, al anochecer: lo que piensa cada uno y, si hace falta, el cambio.
function daily(w, root, v, tick) {
  const towns = townsOf(root, v.id ?? 0), L = folkIn(w, towns); for (const e of L) dayFelt(w, e, v, towns.find(t => (t.id ?? 0) === (w.get(e, 'Home').village ?? 0)) ?? v, tick);
  if (L.length < 3) return; strain(w, v, towns, L, tick);
  const ideas = new Map(L.map(e => [e, ideaOf(w, e, v, L.length)])), P = v.polity, votes = new Map(), top1 = oneGod(ideas, w, v.polity); for (const I of ideas.values()) votes.set(I.k, (votes.get(I.k) ?? 0) + 1);
  NEXT = top1; const top = [...votes].sort((a, b) => b[1] - a[1] || KS.indexOf(a[0]) - KS.indexOf(b[0])), for_ = (a, b) => L.filter(e => ideas.get(e).s[a] >= ideas.get(e).s[b]).length;
  if (!P) {                                                               // recién llegados: lo hablan esta noche. Si ninguno junta a la mitad, eligen entre los dos que más gustan
    let [k, n] = top[0]; if (top[1] && n * 2 <= L.length) { const a = for_(k, top[1][0]); [k, n] = a * 2 >= L.length ? [k, a] : [top[1][0], L.length - a]; }
    log(v, tick, `Se juntaron a hablar de cómo gobernarse: ${n} de ${L.length} prefieren ${WAYS[k].want}`, true);
    return settle(w, root, v, k, 'talk', n, L.length, tick, k === 'force' && v.race !== 'orc' ? strongest(w, L.filter(e => ideas.get(e).k === 'force')) : null);
  }
  if (tick - P.at < 2 * TPD || grab(w, root, v, L, ideas, tick) || buyIn(w, root, v, L, tick)) return;
  if (sour(w, v, L, tick)) return;
  const best = top.find(q => q[0] !== P.k)?.[0], H = headIn(v), want = best ? L.filter(e => ideas.get(e).s[best] > ideas.get(e).s[P.k] + 0.04) : [], why = causeOf(v), W = P.mull ??= { n: 0 };
  if (want.length * 3 < L.length * 2) { W.n = Math.max(0, W.n - 2); return; }               // no son tantos: se va enfriando
  if (++W.n < (why ? SOON : LONG) || (!why && want.length * 5 < L.length * 4) || tick - (v.askedAt ?? -1e9) < 2 * TPD) { if (W.n === 1 && L.length > 5) log(v, tick, `${want.length} de ${L.length} quisieran ${WAYS[best].want}${why ? `, después de ${WHY[why]}` : ''}: lo están hablando`); return; }
  v.askedAt = tick; const past = why ? `Después de ${WHY[why]}, ` : 'Después de hablarlo un año, '; const lead = best === 'force' && v.race !== 'orc' ? strongest(w, want) : null, what = best === 'god' ? `que guíe quien habla en nombre de ${godWord(top1)}` : WAYS[best].want;
  if (freeWay(P.k)) { log(v, tick, `${past}votaron cambiar la forma de gobernarse: ${want.length} de ${L.length} prefieren ${what}`, true); return settle(w, root, v, best, 'vote', want.length, L.length, tick, lead, null, why); }
  const t = H != null && w.has(H, 'Person') ? w.get(H, 'Person').temper : null, m = H != null && w.has(H, 'Brain') ? mindOf(w, H) : null;   // el que manda lo piensa: cómo es, cuánto le gusta mandar y cuántos se lo piden
  if (m == null || want.includes(H) || 0.35 * m.social + 0.5 * (want.length / L.length) + (t === 'generoso' ? 0.25 : t === 'tirano' ? -0.35 : 0.05) - 0.4 * (rulesWill(w, H) - 0.5) - (P.k === 'force' ? 0.15 : 0) > 0.52) {
    log(v, tick, `${rulerWord(w, v)} escuchó a los suyos y dejó el mando: ${want.length} de ${L.length} prefieren ${what}`, true); return settle(w, root, v, best, 'yield', want.length, L.length, tick, lead, null, why);
  }
  const brave = want.filter(e => mindOf(w, e).bold + (0.3 - opinion(w, e, H)) * 0.4 - (v.fear ?? 0) * 0.3 > 0.45), loyal = L.filter(e => !want.includes(e) && (e === H || opinion(w, e, H) > 0.1 || ideas.get(e).k === P.k));
  if (brave.length > 1 && sum(w, brave) > sum(w, loyal)) {
    log(v, tick, `¡Revuelta! ${rulerWord(w, v)} no quiso escuchar y lo sacaron del mando: ${want.length} de ${L.length} prefieren ${what}`.replace('lo sacaron', F(w, H) ? 'la sacaron' : 'lo sacaron'), true); for (const e of brave) feel(w, e, 'orgullo', 'cambiaron las cosas en su pueblo', tick, TPD / 3);
    return settle(w, root, v, best, 'revolt', want.length, L.length, tick, lead, H, why);
  }
  log(v, tick, `${want.length} de ${L.length} prefieren ${what}, pero ${rulerWord(w, v)} no quiso dejar el mando`); for (const e of want) bond(w, e, H, -0.06, false);
}
export function politySystem(w, root, tick) {
  if (!root) return; ROOT = root; if (tick % 100) return;
  const day = Math.floor(tick / TPD);
  if (!root.polities0) {                                                  // partidas de antes de la v815: el que ya era rey, sigue siendo rey
    root.polities0 = 1; for (const v of allVillages(root)) if (!v.race && isCapital(v) && !v.polity && v.leader != null && w.get(v.leader, 'Leader')?.rank === 'king' && (v.log?.[0]?.day ?? day + 1) < day + 1) v.polity = { k: 'crown', at: tick, by: 'old', votedAt: tick };
  }
  for (const v of allVillages(root)) {
    if (!v.race && v.leader != null) { const L = w.get(v.leader, 'Leader'); if (L) L.pol = wayOf(root, v) ?? 'new'; }
    if (v.polity?.k === 'god' && isCapital(v)) oracle(w, root, v, tick);
    if (v.polity?.k === 'rich' && isCapital(v) && !(v.econ && v.econ.k !== 'share')) {   // sin ricos, vuelven a lo que tenían
      const was = [...(v.polities ?? [])].reverse().find(q => q.k !== 'rich' && q.k !== 'god' && q.k !== 'force')?.k, n = folkIn(w, townsOf(root, v.id ?? 0)).length;
      log(v, tick, `Todo volvió a ser de todos: ya no hay ricos que decidan, y ${was ? 'vuelven a gobernarse como antes' : 'lo hablan de nuevo'}`, true); if (was && n > 2) settle(w, root, v, was, 'back', 0, n, tick); else v.polity = null; continue;
    }
    if (v.polity?.k === 'parl') figure(w, root, v, tick);
    if (!isCapital(v) || !v.center || hourOf(tick) < 19 || hourOf(tick) >= 21 || v.polDay === day) continue;
    v.polDay = day; daily(w, root, v, tick);
  }
}

// El que habla por un dios tiene que creer en él. Si dejó de creer, buscan a otro; si ya no queda nadie que crea, lo hablan de nuevo entre todos.
function oracle(w, root, v, tick) {
  const P = v.polity, H = headIn(v); if (P.votedAt == null || H == null || !w.has(H, 'Brain') || creed(w, H).k === P.god) return;
  if (folkIn(w, [v]).some(e => creed(w, e).k === P.god && wantsRule(w, e))) { log(v, tick, `${nameOf(w, H)} ya no cree en ${godWord(P.god)}: buscan a otro que hable por él`.replace('por él', godById(P.god)?.sex === 'F' ? 'por ella' : 'por él'), true); P.votedAt = null; return; }
  log(v, tick, `Ya no queda quien hable en nombre de ${godWord(P.god)}: vuelven a hablar de cómo gobernarse`, true); v.polity = null;
}
// El rey que no gobierna: el que ya reinaba o, si no había, al que mejor quieren entre todos. Después, su familia.
function figure(w, root, v, tick) {
  const P = v.polity, L = folkIn(w, townsOf(root, v.id ?? 0)); if (L.includes(P.king)) { P.kids = childrenOf(w, P.king); w.get(P.king, 'Brain').crest = 1; return; }
  const kids = (P.kids ?? []).filter(e => L.includes(e)), M = L.filter(e => e !== headIn(v)); if (!M.length) return;
  const love = e => L.reduce((n, o) => n + (o === e ? 0 : opinion(w, o, e)), 0) + w.get(e, 'Age').ticks / TPD * 0.01, e = kids[0] ?? M.reduce((a, b) => (love(b) > love(a) ? b : a));
  P.king = e; w.get(e, 'Brain').crest = 1; log(v, tick, `${nameOf(w, e)} es ${F(w, e) ? 'la reina' : 'el rey'}${kids.length ? ', como antes su familia' : ''}, pero gobierna quien votan`);
}

// ---- los que no salen de una votación ---- L: los que se ofrecen. Devuelve { seats o lead, text }, o null si se vota como siempre.
const knowsMuch = (w, e) => Object.values(w.get(e, 'Skills') ?? {}).reduce((n, x) => n + (typeof x === 'number' ? x : 0), 0) + Object.keys(w.get(e, 'Brain').lore ?? {}).length * 0.4;
const list = (w, S) => S.map(e => nameOf(w, e)).join(', ').replace(/, ([^,]*)$/, ' y $1');
export function picks(w, P, L, rank, tick) {
  if (!P || !L.length) return null;
  if (P.k === 'council') { const S = seatsFor(rank); return { seats: S, text: `Eligieron el consejo: ${list(w, S)}` }; }
  if (P.k === 'elders') { const S = seatsFor([...L].sort((a, b) => w.get(b, 'Age').ticks - w.get(a, 'Age').ticks)); return { seats: S, text: `Los mayores quedan al frente: ${list(w, S)}` }; }
  if (P.k === 'wise') { const S = seatsFor([...L].sort((a, b) => knowsMuch(w, b) - knowsMuch(w, a))); return { seats: S, text: `Quedan al frente los que más saben: ${list(w, S)}` }; }
  if (P.k === 'god') { const pull = e => creed(w, e).c + 0.35 * mindOf(w, e).social - 0.12 * rank.indexOf(e) / rank.length, B = L.filter(e => creed(w, e).k === P.god).sort((a, b) => pull(b) - pull(a)); P.votedAt = tick; return B.length ? { lead: B[0], text: `${nameOf(w, B[0])} habla en nombre de ${godWord(P.god)}: los que creen quieren que los guíe` } : null; }
  if (P.k === 'rich') { const S = seatsFor([...L].sort((a, b) => wealthOf(w, b) - wealthOf(w, a))); return { seats: S, text: `Quedan al frente los que más tienen: ${list(w, S)}` }; }
  if (P.k === 'lot') { const e = [...L].sort((a, b) => hash(a, tick, 816) - hash(b, tick, 816))[0]; return { lead: e, text: `Sortearon a quién le toca guiar: salió ${nameOf(w, e)}` }; }
  return null;
}

// ---- el consejo y los turnos ---- rank: la gente, de quien más quieren a quien menos.
export const seatsFor = rank => rank.slice(0, rank.length < 5 ? 2 : 3);
// A quién le toca hablar ahora por el consejo.
export function turnOf(w, P, tick, ok) {
  const S = (P.seats ?? []).filter(ok); if (!S.length) return null; if (S.length !== P.seats.length) P.seats = S;
  return S[Math.floor((tick - P.votedAt) / TURN) % S.length];
}

// ---- en palabras ----
const BY = { talk: 'Lo hablaron y lo eligieron', vote: 'Votaron cambiar', yield: 'Quien mandaba aceptó el cambio', revolt: 'Después de una revuelta', force: 'Alguien se quedó con el mando', rich: 'Los que más tenían se quedaron con el mando', back: 'Volvieron a lo de antes', old: 'Desde siempre' };
export function polityRows(w, root, v, tick) {
  const cap = capitalOf(root, v), P = cap.polity, L = folkIn(w, townsOf(root, cap.id ?? 0)); if (!L.length) return null;
  const votes = {}; for (const e of L) { const k = ideaOf(w, e, cap, L.length).k; votes[k] = (votes[k] ?? 0) + 1; }
  const rows = P ? [[WAYS[P.k].icon, WAYS[P.k].how, ''], ['book', `${BY[P.by]}${P.n ? ` (${P.n} de ${P.of})` : ''}${P.why ? `, después de ${WHY[P.why]}` : ''}`, P.by === 'old' ? '' : `Día ${Math.floor(P.at / TPD) + 1}:`]] : [['think', L.length < 3 ? 'Son muy pocos: cuando sean tres grandes lo van a hablar' : 'Todavía no lo hablaron: se juntan al anochecer', '']];
  if (P?.k === 'vote' || P?.k === 'parl') { const d = Math.max(0, Math.ceil((P.votedAt + TERM - tick) / TPD)); rows.push(['plan', d > 1 ? `en ${d} días` : 'muy pronto', 'Vuelven a votar:']); }
  if (P?.k === 'god') rows.push(['star', P.god === 'you' ? 'vos' : `${godWord(P.god)}, ${godById(P.god) ? godTitle(godById(P.god)) : 'su dios'}`, 'En nombre de:']);
  if (P?.king != null && w.has(P.king, 'Person')) rows.push(['crown', nameOf(w, P.king), 'Reina, pero no gobierna:']);
  if (seated(P?.k) && P.seats) { const S = P.seats.filter(e => w.has(e, 'Person')); if (S.length) rows.push(['pals', S.map(e => nameOf(w, e)).join(', '), 'Están en el consejo:']); }
  const want = Object.entries(votes).sort((a, b) => b[1] - a[1]).map(([k, n]) => [WAYS[k].icon, `${n} de ${L.length}`, `${WAYS[k].want[0].toUpperCase()}${WAYS[k].want.slice(1)}:`]);
  return { sum: P ? WAYS[P.k].name : 'Todavía no lo decidieron', rows, want, past: (cap.polities ?? []).slice(0, -1).slice(-4).reverse().map(q => ['book', WAYS[q.k].name, `Día ${q.day}:`]) };
}
// Para explicar por qué se gobiernan así (explain.js): qué prefiere cada uno, qué los tiene mal y cuánto hace que hablan de cambiar.
export function polityView(w, root, v) {
  const cap = capitalOf(root, v), P = cap.polity ?? null, L = folkIn(w, townsOf(root, cap.id ?? 0)), ideas = new Map(L.map(e => [e, ideaOf(w, e, cap, L.length)])); oneGod(ideas, w, P);
  const by = {}; for (const [e, I] of ideas) (by[I.k] ??= []).push(e); const k = causeOf(cap), best = Object.keys(by).filter(q => q !== P?.k).sort((a, b) => by[b].length - by[a].length)[0] ?? null;
  return { cap, P, L, by, best, want: P && best ? L.filter(e => ideas.get(e).s[best] > ideas.get(e).s[P.k] + 0.04).length : 0, cause: k && WHY[k], mull: P?.mull?.n ?? 0, nights: k ? SOON : LONG, free: freeWay(P?.k), vote: P && (P.k === 'vote' || P.k === 'parl') ? Math.max(0, Math.ceil((P.votedAt + TERM - tickNow()) / TPD)) : null };
}
// Lo que piensa uno, para su ficha.
export function ideaText(w, e) {
  const v = grown(w, e) ? capOf(w, e) : null; if (!v) return null; const I = ideaOf(w, e, v), now = v.polity?.k, d = w.get(e, 'Brain').hum?.pol?.d?.[now] ?? 0;
  return { icon: WAYS[I.k].icon, sum: `Prefiere ${WAYS[I.k].want}`, text: `${I.gap < 0.06 ? 'No lo tiene muy claro, pero prefiere' : 'Prefiere'} ${WAYS[I.k].want}${now ? I.k === now ? ', y en su pueblo es así' : d < -0.08 ? ', porque con lo que hay le fue mal' : ', y en su pueblo no es así' : ''}` };
}

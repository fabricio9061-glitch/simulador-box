// Qué pasa en un pueblo y por qué, para los botones de Civilizaciones: Gobierno, Economía, Creencias, Noticias y Jefe (ui/topic-card.js).
// Lo pidió el dueño (1 ene): «quiero que hayan botones que expliquen lo que pasa». Acá no se decide ni se cambia nada: se lee lo mismo que miran ellos para decidir, y se
// cuenta con nombres. Cada tema: { sum: en una frase, now: qué pasa, why: por qué, next: qué puede pasar, face: de quién es la cara, items: las noticias }, en renglones [dibujo, texto, título].
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { opinion } from './social.js';
import { isCapital } from './realm.js?v=919';
import { rulerOf } from './peoples.js?v=919';
import { temperOf } from './society.js?v=919';
import { polityRows, polityView, WAYS } from './polity.js?v=919';
import { capOf, econRows, FORMS, formOf, ideaOf as econIdea } from './economy.js?v=919';
import { usesCoins } from './coinage.js?v=919';
import { prayerTopic } from './prayers.js?v=919';
import { creed, DOMS, faithRows, feOf, lastFaith } from './faith.js?v=919';
import { altars, LEVELS, worshipRows } from './worship.js?v=919';
import { newsView } from './tidings.js?v=919';
import { captainOf, couldLead, likedBy, soldiersOf } from './discipline.js?v=919';
import { chiefTitle, HOW } from './war-chief.js?v=919';
import { adultsOf } from './orders.js?v=919';

export const TOPICS = { gov: 'Gobierno', econ: 'Economía', faith: 'Creencias', pray: 'Rezos', news: 'Noticias', chief: 'Jefe' };
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s), dayOf = t => Math.floor(t / TPD) + 1, fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', days = n => (n <= 1 ? 'muy pronto' : `en ${n} días`);
const join = L => L.join(', ').replace(/, ([^,]*)$/, (q, z) => ` ${/^h?[ií]/i.test(z) ? 'e' : 'y'} ${z}`);
// «Ana, Bruno y 3 más»: siempre con nombres, hasta tres.
const who = (w, L) => (L.length > 4 ? `${L.slice(0, 3).map(e => nameOf(w, e)).join(', ')} y ${L.length - 3} más` : join(L.map(e => nameOf(w, e))));
const TEMPER = { justo: 'es de escuchar, pero pone límites', generoso: 'escucha a los suyos y perdona', tirano: 'no soporta que le lleven la contra' };
// Quién prefiere qué: lo que hay, primero; después, lo que más piden.
const wants = (w, by, now, N, n) => Object.entries(by).sort((a, b) => (b[0] === now) - (a[0] === now) || b[1].length - a[1].length).map(([k, L]) => [N[k].icon, L.length === n ? 'todos' : `${L.length} de ${n}. ${who(w, L)}`, `${k === now ? 'Quieren seguir así' : `Prefieren ${N[k].want}`}:`]);

function gov(w, grid, root, v, tick) {
  const R = polityRows(w, root, v, tick); if (!R) return null; const V = polityView(w, root, v), { P, L } = V, H = rulerOf(w, V.cap), now = [], why = [], next = [];
  if (P) now.push([WAYS[P.k].icon, WAYS[P.k].how, '']); if (H != null) now.push(['star', `${nameOf(w, H)}, que ${TEMPER[temperOf(w, H)] ?? TEMPER.justo}`, 'Los guía:']);
  if (!isCapital(v)) now.push(['flag', 'Este pueblo sigue a la capital de su reino: lo resuelven entre todos', '']);
  if (P) { now.push(...R.rows.slice(2).filter(r => !/^Vuelven/.test(r[2]))); why.push(R.rows[1]); why.push(...wants(w, V.by, P.k, WAYS, L.length)); } else why.push(R.rows[0], ...wants(w, V.by, null, WAYS, L.length));
  if (V.cause) why.push(['alarm', V.cause, 'Lo que los tiene mal:']);
  if (!P) next.push(['think', L.length < 3 ? 'Lo van a hablar cuando sean tres grandes' : 'Al anochecer se juntan y queda lo que quiera la mayoría', '']);
  else {
    if (V.vote != null) next.push(['plan', `${days(V.vote)}, y puede ganar otro`, 'Vuelven a votar:']);
    const need = Math.ceil(L.length * (V.cause ? 2 / 3 : 0.8)), on = V.mull > 0 && V.want * 3 >= L.length * 2;
    next.push(on ? ['think', `${V.want} de ${L.length} quisieran ${WAYS[V.best].want}. Llevan ${V.mull} de ${V.nights} noches hablándolo`, 'Puede cambiar:'] : ['shield', `tendrían que quererlo ${need} de ${L.length}, durante ${V.nights} noches${V.cause ? '' : '. Si la pasan mal, alcanza con menos'}`, 'Para cambiarlo:']);
    if (!V.free && H != null) next.push(['crown', `${nameOf(w, H)} tendría que aceptarlo. Si no quiere, los demás pueden aguantarse o rebelarse`, '']);
  }
  return { sum: R.sum, now, why, next, face: H, past: R.past };
}

function econ(w, grid, root, v, tick) {
  const R = econRows(w, v, tick); if (!R) return null; const c = capOf(v), P = c?.econ, k = formOf(v), G = adultsOf(w, v), by = {}, next = [], why = [];
  for (const e of G) (by[econIdea(w, e, v).k] ??= []).push(e);
  const now = P ? [R.rows[0], ...R.rows.slice(2)] : []; why.push(P ? R.rows[1] : R.rows[0], ...wants(w, by, P?.k ?? null, FORMS, G.length));
  if (P && k === 'market') {
    if (!usesCoins(c)) why.push(['coin', c.race === 'neander' ? 'los neandertales no le ven sentido' : G.length < 4 ? 'son muy pocos: se acuerdan de quién le debe a quién' : 'a nadie se le ocurrió todavía, o no encontraron metal. Mientras tanto anotan quién le debe a quién', 'Por qué no tienen monedas:']);
    if (!now.some(r => /tienda/i.test(r[2]))) why.push(['chest', !(v.huts?.length) ? 'todavía no hay ni una casa levantada' : 'nadie tiene de sobra y ganas de atender', 'Por qué no hay tiendas:']);
  } else if (P) why.push(['coin', { share: 'no hace falta pagar: todo es de todos', gift: 'no se cobra: el favor se recuerda', barter: 'cambian una cosa por otra, sin dinero', tribute: 'le dan una parte de las cosas a quien manda' }[k], 'Por qué no usan monedas:']);
  const H = rulerOf(w, c), one = H != null && ['crown', 'force', 'god', 'vote', 'parl', 'lot'].includes(c.polity?.k);
  next.push(!c?.polity ? ['think', 'Primero deciden quién los guía, y a la otra noche hablan de esto', ''] : !P ? ['think', 'Lo hablan una de estas noches', ''] : ['plan', one ? `lo resuelve ${nameOf(w, H)}, que mira lo que prefieren los demás. ${{ tirano: 'A los otros los escucha poco', generoso: 'Los escucha mucho' }[temperOf(w, H)] ?? 'Algo los escucha'}` : 'lo resuelven los que deciden en el pueblo, si a la mayoría le conviene', 'Para cambiarlo:']);
  if (P && tick - P.at < 3 * TPD) next.push(['calm', 'Cambiaron hace poco: por unos días no lo vuelven a tocar', '']);
  return { sum: R.sum, now, why, next, past: R.past };
}

function faith(w, grid, root, v, tick) {
  const R = faithRows(w, v); if (!R) return null; const G = adultsOf(w, v), by = {}, mull = {}, now = [], why = [], next = [], A = altars(w).filter(a => (w.get(a, 'Structure').village ?? 0) === (v.id ?? 0));
  for (const e of G) { (by[creed(w, e).k ?? ''] ??= []).push(e); const W = feOf(w, e)?.w ?? {}, t = Object.keys(W).sort((a, b) => W[b] - W[a])[0]; if (t && W[t] > 0.15) (mull[t] ??= []).push(e); }
  for (const [i, t, d] of R.who) { const q = /^(Creen|No creen) /.test(d) && Object.values(by)[0] ? Object.entries(by).sort((a, b) => b[1].length - a[1].length)[now.length] : null; now.push([i, q && q[1].length < G.length ? `${t}. ${who(w, q[1])}` : q ? 'todos' : t, d]); }
  now.push(...worshipRows(w, v));
  for (const g of R.gods) { const q = g.rows.at(-1); why.push([g.rows[0][0], `lo contó primero ${q[1]}`.replace('lo contó', g.g.sex === 'F' ? 'la contó' : 'lo contó'), `${g.head}:`]); }
  const last = G.map(e => [e, lastFaith(w, e, tick)]).filter(q => q[1]).sort((a, b) => b[1].at - a[1].at).slice(0, 4); for (const [e, q] of last) why.push(['book', q.text, `${nameOf(w, e)}:`]);
  const M = Object.entries(mull).sort((a, b) => b[1].length - a[1].length).slice(0, 2); for (const [d, L] of M) why.push([DOMS[d].icon, who(w, L), `${L.length > 1 ? 'Piensan' : 'Piensa'} mucho en ${DOMS[d].of}:`]);
  if (!why.length) why.push(['think', 'Todavía no les pasó nada que no supieran explicar', '']);
  const some = G.filter(e => creed(w, e).k).length, lv = Math.max(0, ...A.map(a => w.get(a, 'Structure').lv));
  next.push(['star', 'Lo que no entienden cada uno lo explica a su modo: fuiste vos, fue un dios suyo o fue la naturaleza', '']);
  next.push(!A.length ? ['rock', some < 3 ? 'Para hacer un altar tienen que creer en lo mismo tres o más' : 'Si tres o más creen en lo mismo, alguno puede empezar un altar', ''] : lv < 3 ? ['rock', `Si son ${LEVELS[Math.max(2, lv + 1)].followers} creyentes y tienen piedra y madera, lo pueden agrandar`, ''] : ['rock', 'Ya tienen un templo: no hay nada más grande', '']);
  return { sum: R.sum, now, why, next, gods: R.gods };
}

function news(w, grid, root, v, tick, folk) {
  const T = (v.talk ?? []).filter(F => tick - F.at < 8 * TPD).reverse().slice(0, 8);
  const items = T.map(F => {
    const q = newsView(w, F, folk), rows = [], by = {};
    rows.push(['pals', !q.knows ? 'nadie' : !q.out.length ? 'todos' : `${q.knows} de ${folk.length}`, 'Lo saben:']);
    if (q.saw.length) rows.push(['see', who(w, q.saw), q.saw.length > 1 ? 'Estuvieron ahí:' : 'Estuvo ahí:']);
    if (q.top && w.has(q.top[0], 'Person')) rows.push(['think', `${nameOf(w, q.top[0])}, a ${q.top[1] === 1 ? 'una persona' : `${q.top[1]} personas`}`, 'Quien más lo contó:']);
    if (q.out.length && q.knows) rows.push(['calm', who(w, q.out), q.out.length > 1 ? 'Todavía no se enteraron:' : 'Todavía no se enteró:']);
    if (q.made != null) rows.push(['alarm', `no pasó: lo inventó ${nameOf(w, q.made)}`, 'Es mentira:']); else if (q.wrong) rows.push(['alarm', `${q.wrong} ${q.wrong > 1 ? 'creen' : 'cree'} algo que no fue así`, 'Se fue deformando:']);
    for (const [e, t, h] of q.think) { if (t) (by[t] ??= []).push(e); if (h) rows.push(['alarm', h[0].toLowerCase() + h.slice(1).replace(/\.$/, ''), `${nameOf(w, e)}:`]); }
    const think = Object.entries(by).sort((a, b) => b[1].length - a[1].length).slice(0, 6).map(([t, L]) => ['self', who(w, L), `${t}:`]);
    return { id: F.id, icon: q.icon, title: q.title, made: q.made != null, sub: `Día ${dayOf(F.at)} · ${!q.knows ? 'no lo sabe nadie' : !q.out.length ? 'lo saben todos' : `lo ${q.knows === 1 ? 'sabe 1' : `saben ${q.knows}`} de ${folk.length}`}`, rows, think };
  });
  return { sum: items.length ? items[0].title : 'No hay novedades', items, now: items.length ? [] : [['calm', 'Estos días no pasó nada que dé que hablar', '']], why: [], next: [['think', 'Se entera el que estuvo ahí, y los demás cuando alguien se lo cuenta. Al contarla, la historia puede cambiar; y hay quien calla o miente', '']] };
}

function chief(w, grid, root, v, tick) {
  const C = captainOf(w, v), hunt = v.race === 'neander', S = hunt ? adultsOf(w, v).filter(e => (w.get(e, 'Brain').hunts ?? 0) > 0 || w.has(e, 'Spear')) : soldiersOf(w, v), R = rulerOf(w, v), now = [], why = [], next = [], they = hunt ? 'los que cazan' : 'los soldados', min = v.race ? 2 : 3;
  const sum = C != null ? `Manda ${nameOf(w, C)}` : hunt ? 'Nadie los guía a cazar' : S.length ? 'Los soldados no tienen jefe' : 'No hay soldados';
  if (C != null) now.push(['sword', `${nameOf(w, C)}, desde el día ${dayOf(v.capAt ?? 0)}`, `${v.race ? chiefTitle(w, v, C) : fem(w, C) ? 'Jefa de los soldados' : 'Jefe de los soldados'}:`], ['self', TEMPER[temperOf(w, C)] ?? TEMPER.justo, 'Cómo es:']);
  const rest = S.filter(e => e !== C); now.push(['shield', rest.length ? who(w, rest) : C != null ? 'nadie más' : hunt ? 'nadie caza todavía' : 'nadie', hunt ? 'Salen a cazar:' : C != null ? 'Le responden:' : 'Soldados:']);
  if (R != null) now.push(['crown', hunt ? `${nameOf(w, R)}. Para cazar siguen a otro` : `${nameOf(w, R)}. ${C != null ? 'Puede pedir un ataque, y el jefe le puede decir que no' : 'Sin jefe, los soldados le responden a quien guía'}`, 'Guía el pueblo:']);
  if (!hunt && tick < (v.raidRest ?? 0)) now.push(['calm', 'los soldados están descansando: no salen a atacar', 'Estos días:']);
  why.push(['scroll', v.race ? (h => h ? h[0].toLowerCase() + h.slice(1) : '')(HOW[v.race]) : 'lo eligen los propios soldados: a quien más quieren y respetan, si tiene ganas de mandar', 'Cómo se elige:']);
  if (C != null) {
    const good = likedBy(w, S, C), bad = rest.filter(e => opinion(w, e, C) < -0.1), m = mindOf(w, C), xp = w.get(C, 'Soldier');
    why.push(['heart', good.length ? who(w, good) : 'por ahora nadie en especial', good.length === 1 ? 'Lo aprecia:' : 'Lo aprecian:']); if (bad.length) why.push(['tense', who(w, bad), bad.length === 1 ? 'No lo quiere:' : 'No lo quieren:']);
    const at = [m.bold > 0.6 && 'es valiente', m.nervous < 0.35 && 'no pierde la calma', (xp?.kills ?? 0) > 0 && `venció a ${xp.kills}`, hunt && (w.get(C, 'Brain').hunts ?? 0) > 0 && `cazó ${w.get(C, 'Brain').hunts} veces`].filter(Boolean); if (at.length) why.push(['star', join(at), 'A favor:']);
    next.push(['think', v.race === 'alien' ? 'En un par de días le toca a otro' : `Si ${they} dejan de quererlo, buscan a otro`, '']);
  } else why.push(['info', S.length < min ? `hacen falta ${min} ${hunt ? 'que cacen' : 'soldados'}, y hay ${S.length}` : 'ninguno quiere mandar, o no se ponen de acuerdo', 'Por qué no hay:']);
  const O = couldLead(w, v, S, tick).filter(e => e !== R); if (O.length) next.push(['plan', who(w, O), `${C != null ? 'También t' : 'T'}${O.length > 1 ? 'ienen' : 'iene'} ganas de mandar:`]); else if (C == null && S.length < min) next.push(['plan', hunt ? 'Cuando varios salgan a cazar van a seguir a alguno' : 'Cada uno decide si quiere ser soldado: pasa más si hay peligro o guerra', '']);
  const f = C != null && fem(w, C), fix = L => (f ? L.map(([i, t, d]) => [i, t.replace('dejan de quererlo, buscan a otro', 'dejan de quererla, buscan a otra persona').replace('y el jefe', 'y la jefa'), d.replace(/\blo (apreci|quier)/gi, (m, q) => `${m[0] === 'L' ? 'La' : 'la'} ${q}`)]) : L);
  return { sum, now: fix(now), why: fix(why), next: fix(next), face: C };
}
const ALL = { gov, econ, faith, news, chief, pray: prayerTopic };
// folk: toda la gente del pueblo (los chicos también se enteran de las noticias).
export const explain = (w, grid, root, v, topic, tick, folk) => ALL[topic](w, grid, root, v, tick, folk);

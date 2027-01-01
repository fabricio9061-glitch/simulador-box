// Los enviados: cómo se hablan los pueblos cuando hay otras razas (entre los de la gente siguen las reglas de diplomacy.js).
// · Dos veces por día quien guía mira a los demás y piensa (council): a quién no conoce, con quién le conviene aliarse, a quién pedirle algo, quién pasa hambre.
// · Lo que decide no pasa solo: alguien del pueblo va caminando hasta allá con un regalo y se lo dice a quien guía al otro pueblo (Envoy, ai/jobs/envoy-jobs.js).
//   Con los orcos, a pedir una alianza va el jefe en persona. · El otro lo escucha y contesta según lo que piensa de ellos (answer), y puede decir que no.
// · El recado va en la cabeza del enviado (Brain.envoy) y se guarda con la partida. village.envoy es solo el aviso de que hay uno afuera.
// Cómo se ven unos a otros está en peoples.js. Si a pie no se llega, van en barco: el del pueblo, o uno que se arman en la orilla (envoy-boat.js).
import { custom } from './customs.js?v=902';
import { newsAid } from './tidings.js?v=902';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { bundle, count, foodOf, pack, spare, townView, FOOD, refuses } from './market.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalsOf, isCapital, tieRealms } from './realm.js?v=902';
import { relation, setState } from './diplomacy.js';
import { nameOf } from './family.js';
import { skill } from './skills.js';
import { feel } from './feelings.js';
import { folk, learn, passage, settled, viewOf, volunteer, waysTo } from './trade.js?v=902';
import { mixed, regard, rulerOf, rulerText, worstOf } from './peoples.js?v=902';
import { makePeace, weary } from './race-war.js?v=902';

const id = v => v.id ?? 0, name = v => factionOf(v).name, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const DAWN = TPD * 0.375, NOON = TPD * 0.21, FAR = 170, HUNGRY = 1.6;                         // a qué hora lo piensa (las 9, y a las 14 si a la mañana no salió nadie); hasta cuántas casillas mandan a alguien; con cuánta comida por persona se considera que pasan hambre
export const TRUST = 0.42;                                                 // cuánto tiene que pesar a favor para decir que sí a una alianza
export const log = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); if (v.log.length > 40) v.log.shift(); };
export const ERRANDS = {
  greet: { go: u => `Yendo a conocer a la gente de ${u}`, ask: 'Venimos a conocerlos', what: 'conocerlos' },
  ally: { go: u => `Yendo a pedirle una alianza a ${u}`, ask: '¿Y si nos cuidamos entre todos?', what: 'pedirles una alianza' },
  aid: { go: u => `Llevando comida a ${u}, que pasa hambre`, ask: 'Les trajimos comida', what: 'llevarles comida' },
  plead: { go: u => `Yendo a pedirle a ${u} que no tale tanto`, ask: 'Los árboles tardan mucho en volver', what: 'pedirles que cuiden el bosque' },
  truce: { go: u => `Yendo a pedirle la paz a ${u}`, ask: 'Basta de pelear', what: 'pedir la paz' },
  mend: { go: u => `Yendo a arreglar las cosas con ${u}`, ask: 'No queremos seguir peleados', what: 'arreglar las cosas' },
};
// Lo que piensa quien guía. grid.terr y los caminos salen de trade.js.
export function council(w, grid, root, v, tick, rng) {
  const R = rulerOf(w, v); if (R == null || v.envoy || !settled(w, v) || !isCapital(v)) return null;
  const people = folk(w, v), adults = people.filter(e => lifeStage(w, e) !== 'young'); if (adults.length < (v.caravan ? 6 : 3)) return null;   // si son dos, no se puede ir ninguno. Con uno afuera comerciando y pocos en casa, que espere: la obra se frena
  const m = mindOf(w, R), mine = viewOf(w, v), budget = { n: 2 }, L = []; v.views = {};
  for (const u of capitalsOf(root)) {
    if (u === v || !mixed(v, u) || !settled(w, u)) continue;
    const G = regard(w, grid, v, u, tick), r = relation(v, id(u)); v.views[id(u)] = +G.k.toFixed(2); if (r.state === 'war' && weary(w, v, u, tick) < 0.5) continue;
    const W = waysTo(w, grid, v, u, tick, budget), X = passage(w, v, W, FAR); if (!X) continue;
    const op = r.opinion, near = -X.len / FAR * 0.25 - (X.sea ? 0.05 : 0), add = (what, s) => { if (tick >= (r.askAt?.[what] ?? 0)) L.push({ u, what, X, s: s + near + rng() * 0.12, G }); };
    if (r.state === 'war') { add('truce', 0.6 + weary(w, v, u, tick) * 0.4); continue; }
    if (!r.met) { add('greet', 0.55 + 0.3 * m.curious + 0.2 * m.social + G.k * 0.5); continue; }
    const foes = Object.values(v.relations ?? {}).filter(q => q.state === 'war').length, M = v.market?.[id(u)], poor = M && tick - M.at < 4 * TPD && foodOf(townView(w, u, M.p, M.items)) < M.p * HUNGRY;
    if (r.state === 'neutral') { const k = op * 0.6 + G.k * 0.6 + (foes ? 0.2 : 0); if (k > 0.3) add('ally', 0.45 + k); }
    if (poor && (r.state === 'ally' || op > 0.2) && foodOf(mine) > people.length * 4 + 6) add('aid', 0.4 + 0.3 * custom(v, 'host') + 0.5 * m.social + (r.state === 'ally' ? 0.3 : 0));
    if (v.race === 'elf' && (r.stumps ?? 0) >= 8 && !(u.sparing?.until > tick)) add('plead', 0.5 + Math.min(0.4, r.stumps * 0.015));
    if (r.state === 'neutral' && op < -0.12 && op > -0.6 && G.k > -0.45) add('mend', 0.4 + 0.5 * m.social - 0.3 * m.bold + Math.max(0, G.k) * 0.5);
  }
  const best = L.sort((a, b) => b.s - a.s)[0]; if (!best || best.s < 0.5) return null;
  const { u, what, X } = best, h = w.get(R, 'Health'), n = w.get(R, 'Needs'), self = v.race === 'orc' && what === 'ally' && h.hp > h.max * 0.7 && n.hunger > 0.3 && n.energy > 0.4 && !w.has(R, 'Pregnancy') && !w.has(R, 'Sick') && !w.get(R, 'Brain').trade && !w.get(R, 'Brain').march && !w.get(R, 'Brain').captive && !w.get(R, 'Brain').walk;   // a los orcos se les habla de jefe a jefe
  const e = self ? R : volunteer(w, v, people, !!X.sea, rng, tick); if (e == null) return null;
  Object.assign(w.get(e, 'Brain'), { plan: null, envoy: { from: id(v), to: id(u), what, phase: 'load', gift: {}, food: {}, at: tick, sea: X.sea } }); if (X.sea?.ship != null) w.get(X.sea.ship, 'Boat').out = e;
  v.envoy = { who: e, to: id(u), what, at: tick }; relation(v, id(u)).askAt = { ...relation(v, id(u)).askAt, [what]: tick + (what === 'greet' ? 1 : 2.5) * TPD };
  return v.envoy;
}
// Qué lleva de regalo: lo que acá sobra y allá más vale. Con hambre del otro lado, comida.
export function giftFor(w, v, u, T, cap) {
  const A = viewOf(w, v), M = v.market?.[id(u)], B = townView(w, u, M?.p ?? 4, M?.items ?? {}); if (T.what !== 'aid') return pack(A, B, Math.min(cap, T.what === 'ally' ? 5 : 4));
  const bag = {}; let left = cap; for (const k of FOOD) { const q = refuses(B, k) ? 0 : Math.min(left, spare(A, k)); if (q > 0) { bag[k] = q; A.items[k] -= q; left -= q; } } return bag;
}

// La respuesta de quien guía a u. e es el enviado; host, quien lo recibió. Mueve lo que cambia entre los dos pueblos.
export function answer(w, grid, root, v, u, T, e, host, tick, rng) {
  const ra = relation(v, id(u)), rb = relation(u, id(v)), G = regard(w, grid, u, v, tick), chief = host === rulerOf(w, u), warm = d => { ra.opinion = rb.opinion = clamp(ra.opinion + d, -1, 1); };
  const n = count(T.given ?? {}), charm = skill(w, e, 'trade') * 0.15 + (mindOf(w, e).social - 0.5) * 0.15, who = nameOf(w, e), from = cap(rulerText(w, u, host)), here = name(u), there = name(v), gift = n ? `, que les dejó ${bundle(T.given)}` : ''; let yes = true, say = '';
  ra.met ??= tick; rb.met ??= tick; if (n) { ra.gifts = (ra.gifts ?? 0) + 1; warm(0.02 + Math.min(0.08, n * 0.015)); }
  learn(w, v, u, tick); learn(w, u, v, tick);                              // charlando se enteran de cómo anda el otro
  if (!chief) { log(v, tick, `${who} llegó a ${here}, pero no había quien decidiera: dejó dicho el recado`); return { yes: null, say: 'Se lo voy a decir' }; }
  const no = (what, days) => { ra.askAt = { ...ra.askAt, [what]: tick + days * TPD }; yes = false; };
  if (T.what === 'greet') {
    yes = G.k > -0.4; warm(yes ? 0.08 + 0.12 * Math.max(0, G.k) : -0.04); say = yes ? (G.k > 0.2 ? '¡Qué bueno que vinieron!' : 'Bienvenidos') : '¿Qué buscan acá?';
    for (const t of [v, u]) log(t, tick, yes ? `${there} y ${here} se conocieron: ${rulerText(w, u, host)} recibió a ${who}${gift}` : `${from} recibió de mala gana a ${who}, de ${there}`, true);
  } else if (T.what === 'ally') {
    const foe = Object.entries(v.relations ?? {}).some(([k, q]) => q.state === 'war' && u.relations?.[k]?.state === 'ally'), ours = Object.values(u.relations ?? {}).some(q => q.state === 'war');
    const k = ra.opinion * 0.6 + G.k * 0.6 + charm + Math.min(0.08, n * 0.015) + (ours ? 0.15 : 0) - (foe ? 0.5 : 0) + (rng() - 0.5) * 0.08; ra.lastAsk = +k.toFixed(2);
    if (ra.state === 'ally') { warm(0.03); say = '¡Ya somos aliados!'; }     // los dos tuvieron la misma idea el mismo día y se cruzaron por el camino
    else if (k > TRUST) { warm(0.15); setState(root, v, u, 'ally', tick); say = '¡Trato hecho!'; if (host != null) feel(w, host, 'orgullo', `hizo una alianza con ${there}`, tick, 300); feel(w, e, 'orgullo', `consiguió una alianza con ${here}`, tick, 400);
      headline(root, `${there} y ${here}, aliados`, `${from} le dijo que sí a ${who}: se van a ayudar, y cada uno puede juntar cosas en la tierra del otro.`); }
    else { no('ally', 3); warm(-0.02); const w0 = foe ? `son amigos de un enemigo de ${there}` : worstOf(G) ?? 'todavía no se conocen lo suficiente'; say = 'Todavía no'; for (const t of [v, u]) log(t, tick, `${from} no quiso aliarse con ${there}: ${w0}`); }
  } else if (T.what === 'aid') {
    warm(0.15); rb.aidAt = tick; newsAid(w, root, v, u, e, host, tick); say = '¡Gracias! No nos vamos a olvidar'; for (const t of [v, u]) log(t, tick, `${who} llevó ${bundle(T.given)} de ${there} a ${here}, que pasaba hambre`, true);
  } else if (T.what === 'plead') {
    const k = ra.opinion * 0.5 + G.k * 0.4 + charm + mindOf(w, host).social * 0.3 - (countOf(w.get(u.storage, 'Inventory'), 'wood') < 6 ? 0.25 : 0) + rng() * 0.2 - 0.1;
    if (k > 0.1) { u.sparing = { for: id(v), until: tick + 5 * TPD }; warm(0.06); say = 'Vamos a cortar menos'; for (const t of [v, u]) log(t, tick, `${from} le prometió a ${who} que en ${here} van a cortar menos árboles y plantar más`, true); }
    else { no('plead', 3); ra.deafAt = tick; warm(-0.05); say = 'La madera hace falta'; for (const t of [v, u]) log(t, tick, `${from} escuchó a ${who}, pero en ${here} van a seguir talando igual`); }
  } else if (T.what === 'truce') {
    const k = weary(w, u, v, tick) + G.k * 0.3 + charm + Math.min(0.15, n * 0.03) + (mindOf(w, host).social - 0.5) * 0.3 + (rng() - 0.5) * 0.1;
    if (ra.state !== 'war') say = 'Ya está todo dicho';
    else if (k > 0.4) { makePeace(w, root, v, u, tick); say = 'Está bien. Se terminó'; headline(root, `Paz entre ${there} y ${here}`, `${from} aceptó la paz que fue a pedir ${who}.`); }
    else { no('truce', 0.8); say = 'Todavía no'; for (const t of [v, u]) log(t, tick, `${from} no quiso firmar la paz con ${there}`, true); }
  } else if (T.what === 'mend') {
    yes = G.k > -0.5; if (yes) { warm(0.1); say = 'Está bien, empecemos de nuevo'; } else { no('mend', 3); warm(-0.03); say = 'No quiero nada de ustedes'; }
    for (const t of [v, u]) log(t, tick, yes ? `${from} aceptó las disculpas que trajo ${who}, de ${there}` : `${from} echó a ${who}, que venía de ${there} a arreglar las cosas`);
  }
  return { yes, say };
}
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s), low = s => (s ? s[0].toLowerCase() + s.slice(1) : s);
export const headline = (root, title, text) => { root.headline = { title, text }; };   // main.js lo muestra en grande

// El barco que tenía apartado queda libre para otro.
export function freeShip(w, T, e) { const s = T?.sea?.ship, bt = s != null && w.has(s, 'Boat') ? w.get(s, 'Boat') : null; if (bt?.out === e) bt.out = null; if (bt?.crew === e) bt.crew = null; }

// Cada paso (desde main.js).
export function envoySystem(w, grid, root, rng, tick) {
  if (!root) return; const towns = allVillages(root); if (!towns.some(v => v.race)) return;
  if (tick % 50 === 0) for (const v of towns) {                            // avisos viejos: el que salió murió o se fue a vivir a otro lado
    const E = v.envoy, T = E && w.get(E.who, 'Brain')?.envoy; if (T?.phase === 'load' && (w.get(E.who, 'Brain').captive || (T.what !== 'truce' && relation(v, E.to).state === 'war'))) { freeShip(w, T, E.who); w.get(E.who, 'Brain').envoy = null; v.envoy = null; continue; }   // empezó una guerra antes de que saliera, o lo tomaron prisionero
    if (!E || (w.has(E.who, 'Person') && !w.has(E.who, 'Carcass') && w.get(E.who, 'Brain')?.envoy)) continue;
    if (!w.has(E.who, 'Person') || w.has(E.who, 'Carcass')) { const u = towns.find(t => id(t) === E.to); if (u) log(v, tick, `Quien había ido a ${name(u)} a ${ERRANDS[E.what].what} no volvió`); } v.envoy = null;
  }
  const t0 = tick % TPD - DAWN, t = t0 >= NOON ? t0 - NOON : t0, v = t >= 0 && t % 20 === 0 ? towns[t / 20] : null; if (v && council(w, grid, root, v, tick, rng)) tieRealms(root);
}
// Prometieron cuidar el bosque: a cada uno le dan menos ganas de talar y más de plantar (desde ai/utility.js).
export function sparingScores(ctx, S) { const P = ctx.village?.sparing; if (!P || P.until <= ctx.tick) return; if (S.Chop > 0) S.Chop *= 0.5; if (S.PlantOrchard > 0) S.PlantOrchard += 0.15; }

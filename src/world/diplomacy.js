import { custom } from './customs.js?v=914';
import { PARTNERS } from './market.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { allVillages, factionOf } from './kingdoms.js';
import { temperOf } from './society.js?v=914';
import { deciders } from './polity.js?v=914';
import { capitalsOf, rankLabel, tieRealms, realmId } from './realm.js?v=914';
import { mixed, regard } from './peoples.js?v=914';
import { callsRaid, peaceLine, warLine } from './own-call.js?v=914';
import { captainOf, muster } from './discipline.js?v=914';
import { nameOf } from './family.js';

// Diplomacia entre reinos. Cada aldea guarda su relación con las demás: opinión de -1 a 1 y estado
// (aliado, neutral o guerra). La opinión baja cuando los territorios se tocan y con líderes tiranos,
// y cuando sacan recursos en tierra ajena (claims.js); sube con líderes generosos y con el cansancio de una guerra larga. Con la opinión muy baja declaran la guerra, y cuánto aguanta cada uno depende de quien lo guía (own-call.js);
// cuando se calma, firman la paz; muy alta, se alían. Si alguno de los dos es de otra raza, aliarse no pasa solo: se piden las cosas con un enviado (envoy.js), y acá
// solo se mueve la opinión, que va hacia lo que cada uno piensa del otro (peoples.js). El jugador también puede declarar la guerra o pedir la paz.
export const STATES = { ally: 'aliados', neutral: 'neutrales', war: 'en guerra' };
const STEP = TICKS_PER_DAY / 2, HOST = 8;   // HOST: con menos gente que esta ningún rey empieza una guerra: no puede mandar a nadie sin dejar el pueblo solo

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }
export const relation = (a, bId) => ((a.relations ??= {})[bId] ??= { opinion: 0, state: 'neutral', since: 0 });
export const atWar = (a, bId) => a && bId !== (a.id ?? 0) && a.relations?.[bId]?.state === 'war';
export const enemiesOf = v => Object.entries(v?.relations ?? {}).filter(([, r]) => r.state === 'war').map(([k]) => +k);

// Cambia el estado de los dos lados a la vez y lo anuncia en las dos aldeas.
export function setState(root, a, b, state, tick, why = '') {
  const ra = relation(a, b.id ?? 0), rb = relation(b, a.id ?? 0);
  if (ra.state === state) return false;
  const prev = ra.state;
  ra.state = rb.state = state; ra.since = rb.since = tick;
  for (const r of [ra, rb]) r.past = [...(r.past ?? []), { state, prev, at: tick }].slice(-8);   // lo que ya pasó entre los dos, para la ficha de los reinos (ties.js)
  const A = factionOf(a).name, B = factionOf(b).name;
  const text = state === 'war' ? `${A} y ${B} están en guerra${why}` : state === 'ally' ? `${A} y ${B} firmaron una alianza`
    : prev === 'war' ? `${A} y ${B} firmaron la paz${why}` : `${A} y ${B} rompieron su alianza`;
  log(a, tick, text); log(b, tick, text);
  if (state !== 'war') { a.raid = a.raid?.target === (b.id ?? 0) ? null : a.raid; b.raid = b.raid?.target === (a.id ?? 0) ? null : b.raid; }
  return true;
}

// Si vienen de sacarse cosas en la tierra del otro, la guerra es por eso.
const THING = { wood: 'madera', stone: 'piedra', iron: 'hierro', gold: 'oro', obsidian: 'obsidiana', coal: 'carbón', berries: 'bayas', wheat: 'trigo', game: 'animales', fish: 'peces', tame: 'animales' };
function overWhat(a, b, ra, rb) {
  const n = r => Object.values(r.taken ?? {}).reduce((x, y) => x + y, 0), [v, o, r] = n(ra) >= n(rb) ? [a, b, ra] : [b, a, rb];
  if (n(r) < 2) return '';
  const item = Object.entries(r.taken).sort((x, y) => y[1] - x[1])[0][0];
  if (item === 'land' || item === 'field') return `: ${factionOf(v).name} no perdona que ${factionOf(o).name} se quede con ${item === 'land' ? 'su tierra' : 'sus campos'}`;
  return `: ${factionOf(v).name} no perdona que gente de ${factionOf(o).name} le saque ${THING[item] ?? 'cosas'} en su tierra`;
}

// Cuántas casillas de borde comparten dos territorios (roces de frontera).
function contact(grid, aId, bId) {
  const R = grid.terrRealm ?? [], W = grid.w;
  if (!grid.terr) return 0;
  const t = Int8Array.from(grid.terr, v => (v < 0 ? -1 : R[v] ?? v));     // cuenta todo el reino, no solo la capital
  let n = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== aId) continue;
    const x = i % W;
    if ((x + 1 < W && t[i + 1] === bId) || (i + W < t.length && t[i + W] === bId) || (x > 0 && t[i - 1] === bId) || (i >= W && t[i - W] === bId)) n++;
  }
  return n;
}

// Entre pueblos de razas distintas: mientras no se conocen no pasa nada; después la opinión se acerca de a poco a cómo se ven.
function mixedStep(w, grid, root, a, b, ra, rb, rng, tick) {
  if (!ra.met && !rb.met && !(ra.trades > 0) && ra.state === 'neutral') return;
  ra.met ??= rb.met ??= tick; rb.met ??= ra.met; if (ra.state === 'war') return;
  const goal = (regard(w, grid, a, b, tick).k + regard(w, grid, b, a, tick).k) / 2, touch = contact(grid, a.id ?? 0, b.id ?? 0), truce = ra.peaceAt != null && tick - ra.peaceAt < 6 * TICKS_PER_DAY;
  let d = (goal - ra.opinion) * 0.1 + (rng() - 0.5) * 0.03; if (touch) d -= (truce ? 0.0005 : 0.0012) * Math.min(30, touch); if (ra.state === 'ally') d += 0.015;
  if ((ra.trades ?? 0) >= PARTNERS && tick - (ra.tradeAt ?? -1e9) < 6 * TICKS_PER_DAY) d += 0.015;
  ra.opinion = rb.opinion = Math.max(-1, Math.min(1, ra.opinion + d));
  if (ra.state === 'ally' && ra.opinion < 0.05) setState(root, a, b, 'neutral', tick);
}

export function diplomacySystem(w, grid, root, rng, tick) {
  if (!root || tick % STEP) return;
  const all = allVillages(root), towns = capitalsOf(root), pop = {}, of = Object.fromEntries(all.map(v => [v.id ?? 0, realmId(v)]));   // los tratos son entre reyes
  const beaten = {};                                                       // cuántos volvieron rendidos y lastimados de una guerra
  for (const e of w.query('Person', 'Home')) {
    const id = of[w.get(e, 'Home').village ?? 0] ?? 0; pop[id] = (pop[id] ?? 0) + 1;
    if (tick - (w.get(e, 'Brain')?.yielded?.at ?? -1e9) < 2 * TICKS_PER_DAY) beaten[id] = (beaten[id] ?? 0) + 1;
  }
  for (let i = 0; i < towns.length; i++) for (let j = i + 1; j < towns.length; j++) {
    const a = towns[i], b = towns[j], ra = relation(a, b.id ?? 0), rb = relation(b, a.id ?? 0);
    if (mixed(a, b)) { mixedStep(w, grid, root, a, b, ra, rb, rng, tick); continue; }
    if (ra.opinion === 0 && !ra.seeded) { ra.opinion = rb.opinion = (rng() - 0.5) * 0.4; ra.seeded = rb.seeded = true; }
    let d = -ra.opinion * 0.05 + (rng() - 0.5) * 0.06;
    const touch = contact(grid, a.id ?? 0, b.id ?? 0);
    const young = [a, b].some(v => v.founded != null && tick - v.founded < 8 * TICKS_PER_DAY), truce = ra.peaceAt != null && tick - ra.peaceAt < 6 * TICKS_PER_DAY;   // a un pueblo recién fundado, o tras firmar la paz, los dejan tranquilos
    if (touch && ra.state !== 'war') d -= (young || truce ? 0.002 : 0.004) * Math.min(30, touch);   // los roces de verdad (sacar en lo ajeno) están en claims.js. En guerra no cuenta: si no, dos vecinos no firmaban nunca la paz
    for (const v of [a, b]) {
      if (v.leader == null || !w.has(v.leader, 'Person')) continue;
      const t = temperOf(w, v.leader);
      d += t === 'tirano' ? -0.03 : t === 'generoso' ? 0.02 : 0;
    }
    const kin = a.brokeFrom !== (b.id ?? 0) && b.brokeFrom !== (a.id ?? 0) && (a.mother === (b.id ?? 0) || b.mother === (a.id ?? 0));   // una colonia y su madre: lazos de sangre, nunca se pelean
    if (kin) d += 0.04;
    d += 0.012 * (Math.max(0, custom(a, 'trade')) + Math.max(0, custom(b, 'trade'))) - (ra.state === 'war' ? 0 : 0.008 * (Math.max(0, custom(a, 'arms')) + Math.max(0, custom(b, 'arms'))));   // la costumbre de cada uno (customs.js)
    let lost = 0;
    if (ra.state === 'war') {
      d += 0.025 + 0.01 * Math.min(4, (tick - ra.since) / TICKS_PER_DAY);   // cansancio de guerra
      const weak = Math.min(pop[a.id ?? 0] ?? 0, pop[b.id ?? 0] ?? 0);
      if (weak < 6) d += 0.04 * (6 - weak) / 3;                              // un pueblo diezmado pide la paz
      ra.host ??= rb.host = { [a.id ?? 0]: pop[a.id ?? 0] ?? 0, [b.id ?? 0]: pop[b.id ?? 0] ?? 0 };   // con cuánta gente entró cada uno
      const part = v => Math.max(0, 1 - (pop[v.id ?? 0] ?? 0) / Math.max(1, ra.host[v.id ?? 0] ?? 0));
      ra.lost = part(a); rb.lost = part(b); lost = Math.max(ra.lost, rb.lost);   // qué parte de su gente perdió cada uno: con muchos muertos no se alista nadie más (military.js)
      d += 0.12 * Math.max(...[a, b].map(v => (beaten[v.id ?? 0] ?? 0) / Math.max(1, pop[v.id ?? 0] ?? 0)));   // y los heridos también cansan
      if (lost > 0.1) d += 0.35 * lost;                                      // cuantos más muertos, menos ganas de seguir
    }
    if (ra.state === 'ally') d += 0.01;
    if ((ra.trades ?? 0) >= PARTNERS && tick - (ra.tradeAt ?? -1e9) < 6 * TICKS_PER_DAY) d += 0.015;   // socios: mientras sigan comerciando, a ninguno le conviene pelearse
    ra.opinion = rb.opinion = Math.max(kin ? 0.3 : -1, Math.min(1, ra.opinion + d));
    const age = tick - ra.since;
    if (ra.state === 'neutral' && ra.opinion < Math.max(warLine(w, a), warLine(w, b)) && !enemiesOf(a).length && !enemiesOf(b).length && Math.min(pop[a.id ?? 0] ?? 0, pop[b.id ?? 0] ?? 0) >= HOST) setState(root, a, b, 'war', tick, overWhat(a, b, ra, rb));
    else if (ra.state === 'war' && ra.opinion > Math.max(peaceLine(w, a), peaceLine(w, b)) && age > (lost > 0.2 ? 1 : 3) * TICKS_PER_DAY) { setState(root, a, b, 'neutral', tick, lost > 0.2 ? ': ya enterraron a demasiada gente' : ''); ra.host = rb.host = null; ra.lost = rb.lost = 0; ra.peaceAt = rb.peaceAt = tick; }
    else if (ra.state === 'neutral' && ra.opinion > 0.55) setState(root, a, b, 'ally', tick);
    else if (ra.state === 'ally' && ra.opinion < 0.2) setState(root, a, b, 'neutral', tick);
  }
  tieRealms(root);
  // En guerra, una vez por día el líder piensa si llama a los soldados a atacar, y cada soldado decide si va.
  if (tick % TICKS_PER_DAY) return;
  for (const v of all) {
    if (v.race) continue;                                                  // las razas no mandan soldados así: juntan a los que quieren ir (race-war.js)
    const foes = enemiesOf(v);
    if (!foes.length || (v.raid && v.raid.until > tick) || (v.raidRest ?? 0) > tick) continue;   // (raidRest: están descansando, discipline.js)
    const L = [];
    for (const e of w.query('Soldier', 'Health', 'Home')) if ((w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.get(e, 'Brain').captive && w.get(e, 'Health').hp >= w.get(e, 'Health').max * 0.5) L.push(e);   // a los heridos y a los presos no los manda
    if (L.length < 2) continue;
    const target = foes[Math.floor(rng() * foes.length)], tv = all.find(x => (x.id ?? 0) === target);
    if (!tv || (mixed(v, tv) && v.ways?.[target]?.land === null)) continue;   // si hay mar de por medio van en botes (race-war.js)
    if (!callsRaid(w, v, relation(v, target), tick)) continue;
    const raid = { target, until: tick + TICKS_PER_DAY }, go = muster(w, grid, v, raid, L, tick, factionOf(tv).name), who = v.leader != null && w.has(v.leader, 'Leader') ? deciders(w, v).length > 1 ? (v.polity?.k === 'folk' ? 'La asamblea' : 'El consejo') : `${w.get(v.leader, 'Sex')?.sex === 'F' ? 'La' : 'El'} ${rankLabel(w, v.leader)}` : 'El pueblo';
    if ((v.raidRest ?? 0) > tick) continue;                                // el jefe dijo que no, o los escuchó y frenó todo
    if (go.length < 2) { log(v, tick, `${who} quiso atacar ${factionOf(tv).name}, pero ${go.length ? 'solo un soldado quiso ir' : 'ningún soldado quiso ir'}`); continue; }   // solo no va nadie
    v.raid = { ...raid, n: go.length }; v.raidWent = { go, until: raid.until }; for (const e of go) w.get(e, 'Brain').raidSay.was.push(tick);
    const C = captainOf(w, v); log(v, tick, `${who} ${C != null && C !== v.leader ? `le pidió a ${nameOf(w, C)} atacar` : 'llamó a atacar'} ${factionOf(tv).name}: ${go.length === L.length ? `van los ${go.length} soldados` : `van ${go.length} soldados de ${L.length}`}`);
  }
}

// El regalo que manda quien juega desde la ficha de los reinos. Declarar la guerra y hacer la paz: godWar y godPeace, en race-war.js.
export function playerOrder(root, otherId, order, tick) {
  const b = allVillages(root).find(v => (v.id ?? 0) === otherId);
  if (!b || b === root) return null;
  const r = relation(root, otherId);
  if (order === 'gift') {                                         // regalo: 10 de comida del almacén mejora la relación
    r.opinion = relation(b, root.id ?? 0).opinion = Math.min(1, r.opinion + 0.2);
    return `Enviaste un regalo a ${factionOf(b).name}`;
  }
  return null;
}

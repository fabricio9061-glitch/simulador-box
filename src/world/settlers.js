// Los que se van. Cada aldeano adulto tiene sus propias ganas de irse a vivir a otro lado (0 a 1), que se mueven de a poco según quién es y
// cómo le va: si es curioso o valiente, si no tiene cama, si pasa hambre, si se lleva mal con quien manda, si ya son demasiados. Lo atan sus
// amigos, sus padres, un cargo o que el pueblo quede con muy pocos. El que lo tiene decidido habla con su pareja y con los que quiere, y cada
// uno contesta según lo suyo. Si se juntan, eligen un lugar, cargan provisiones de verdad, viajan caminando (job Settle, ai/jobs/settle-jobs.js)
// y arrancan de cero, como la gente que pone quien juega: un lugar de reunión y lo que llevan encima.
import { flees } from './devotion.js?v=933';
import { outcast } from './worship.js?v=933';
import { hourOf } from '../core/calendar.js?v=933';
import { ghostTowns, nextTownId, reviveGhost } from './ruins.js?v=933';
import { TICKS_PER_DAY } from '../core/time.js';
import { B } from './biomes.js';
import { lifeStage } from '../entities/spawn.js';
import { foundVillage } from './village.js';
import { allVillages, factionOf, territoryRadius } from './kingdoms.js';
import { childrenOf, nameOf } from './family.js';
import { opinion, foesOf, friendsOf, bond, FRIEND } from './social.js';
import { mindOf } from '../ai/mind.js';
import { findPath } from '../ai/pathfinding.js';
import { AFOOT } from './ford.js';
import { nearDen, rockIn } from './ground.js';
import { waterIn, CASTLE_AIR } from './dry-land.js';
import { nearestWater } from './lakes.js';
import { eruptingNear, lavaNear, nearestVolcano } from './volcano.js';
import { temperOf, seatLeader } from './society.js?v=933';
import { townName } from './town-names.js?v=933';
import { capitalOf, foundRealm, joinRealm, kinWord, moveTo, rankLabel, realmName } from './realm.js?v=933';
import { relation } from './diplomacy.js';
import { urgeOf } from './whisper.js?v=933';
import { SOME } from './claims.js?v=933';
import { aimV, founded } from './aims.js?v=933';
import { fleeUrge } from './unicorn-curse.js?v=933';
import { seekRefuge } from './refuge.js?v=933';

const TPD = TICKS_PER_DAY, STEP = 300;
export const DECIDED = 0.4;                                    // con estas ganas ya lo tiene decidido
const FOLLOW = 0.2;                                           // y con estas se suma si alguien se lo propone
const REST = 5 * TPD, YOUNG = 4 * TPD, MAX_TOWNS = 10, STAY = 8, GAP = 16, BAND = 4;   // BAND: adultos que hacen falta para irse (dos solos no llegan a techarse ni a comer); STAY: adultos que quedan como mínimo; GAP: casillas entre un territorio y el pueblo nuevo

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); }
function tell(root, vs, tick, text) { for (const v of new Set([...vs, root])) log(v, tick, text); }
const list = names => names.length < 2 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
const own = e => (e * 0.6180339) % 1;                        // lo suyo, que no cambia nunca: a unos les tira la casa y a otros el camino
const lives = (w, e, v) => w.has(e, 'Person') && w.has(e, 'Health') && (w.get(e, 'Home')?.village ?? -1) === (v.id ?? 0);
const grown = (w, e) => lifeStage(w, e) !== 'young';

// Qué lo empuja a irse y qué lo ata. why: los motivos, de más a menos peso; bad: cuánto es por estar mal acá (y no por ganas de aventura).
export function leaveGoal(w, root, v, e, tick, people, adults, ghosts = []) {
  const m = mindOf(w, e), n = w.get(e, 'Needs') ?? {}, F = w.get(e, 'Sex')?.sex === 'F', why = [], stay = [], first = o => nameOf(w, o).split(' ')[0];
  let t = 0.1, bad = 0;
  const push = (d, text, sour = false) => { if (d <= 0) return; t += d; if (sour) bad += d; if (d >= 0.04) why.push([d, text]); };
  const tie = (d, text) => { if (d <= 0) return; t -= d; if (text) stay.push([d, text]); };
  t += (own(e) - 0.5) * 0.4;
  push((m.curious - 0.5) * 0.5, 'quiere ver qué hay más allá'); push((m.bold - 0.5) * 0.4, 'se anima a empezar de cero');
  if (m.curious < 0.5) t -= (0.5 - m.curious) * 0.4;
  if (m.bold < 0.5) t -= (0.5 - m.bold) * 0.3;
  push(0.24 * aimV(w, e, 'town'), 'sueña con fundar su propio pueblo');   // su meta (aims.js)
  push(urgeOf(w.get(e, 'Brain'), tick), 'siente el llamado de otras tierras');   // un susurro (whisper.js)
  push(Math.min(0.25, (people - 8) / 50), 'ya son muchos en el pueblo');
  { const g = v.center && ghosts.find(g => Math.hypot(g.x - v.center[0], g.y - v.center[1]) < 70), back = g && w.get(e, 'Brain').moved?.from === g.name;   // el que vivió ahí quiere volver
    if (g) push(back ? 0.25 : 0.06 + Math.max(0, m.active - 0.4) * 0.2, back ? `quiere volver a levantar ${g.name}` : `le gustaría levantar de nuevo ${g.name}`); }
  if (w.get(e, 'Home').hut == null && tick - (v.founded ?? 0) > 3 * TPD) push(0.12, 'no tiene dónde dormir', true);
  push(((v.approval ?? 0.6) - 0.5) * -0.9, 'acá se vive mal', true);
  if (w.get(e, 'Sick')?.kind === 'radiacion') push(0.3, 'la tierra está envenenada', true);
  { const Q = w.get(e, 'Brain').pest; if (Q && tick - Q.at < TPD && Q.k > 0.4) push(Q.k * 0.3, 'hay peste en el pueblo', true); }   // (plague.js)
  push(flees(w, e, tick), 'le tiene miedo a su dios', true);   // (devotion.js)
  push(fleeUrge(w.get(e, 'Brain'), tick), F ? 'una voz le dice que la van a echar' : 'una voz le dice que lo van a echar', true);   // (unicorn-curse.js)
  push(outcast(w, e, tick), F ? 'la tratan de hereje' : 'lo tratan de hereje', true);   // (worship.js)
  if ((n.hunger ?? 1) < 0.3) push(0.12, 'pasa hambre', true);
  { const P = w.get(e, 'Brain').place; if (P?.fear > 0.5) push(Math.min(0.25, (P.fear - 0.3) * 0.3), `hay ${P.why} cerca`, true); }   // (safe-place.js)
  const L = v.leader != null && w.has(v.leader, 'Health') ? v.leader : null;
  if (L != null && L !== e) {
    const LF = w.get(L, 'Sex')?.sex === 'F', kin = kinWord(w, L, e);
    if (temperOf(w, L) === 'tirano') push(0.18, `${LF ? 'la' : 'el'} que manda es ${LF ? 'una tirana' : 'un tirano'}`, true);
    if (opinion(w, e, L) < -0.2) push(0.15, `no soporta a ${first(L)}`, true);
    if (kin) tie(0.15, `${LF ? 'la' : 'el'} que manda es de su familia`);
  }
  const foes = foesOf(w, e).filter(o => o !== L && lives(w, o, v)); if (foes.length) push(Math.min(0.16, foes.length * 0.08), `se lleva mal con ${first(foes[0])}`, true);
  const f = w.get(e, 'Family') ?? {}, pals = friendsOf(w, e).filter(o => o !== f.partner && lives(w, o, v));
  tie(Math.min(0.18, pals.length * 0.05), pals.length ? `acá tiene a ${first(pals[0])}` : '');
  if (f.mother != null && lives(w, f.mother, v)) tie(0.1, 'acá vive su madre');
  if (lifeStage(w, e) === 'old') tie(0.3, `ya está ${F ? 'vieja' : 'viejo'} para empezar de nuevo`);
  if (L === e) tie(0.4, 'tiene un pueblo a su cargo');
  if (w.has(e, 'Grief')) tie(0.1, 'está de duelo');
  if (adults < 8) tie((8 - adults) * 0.08, 'son pocos y acá lo necesitan'.replace('lo', F ? 'la' : 'lo'));
  if (tick - (v.founded ?? v.since ?? -1e9) < YOUNG) tie(0.25, 'el pueblo recién empieza');
  if (v.trekAt != null && tick - v.trekAt < REST) tie(0.15, 'hace poco ya se fueron otros');
  const big = (a, b) => b[0] - a[0];
  return { t: Math.max(0, Math.min(1, t)), bad, why: why.sort(big).slice(0, 2).map(q => q[1]), stay: stay.sort(big).slice(0, 1).map(q => q[1]) };
}
// Lo que hoy no lo deja irse, tenga las ganas que tenga.
function bound(w, v, e) {
  return w.has(e, 'Leader') || w.has(e, 'Pregnancy') || (w.has(e, 'Sick') && w.get(e, 'Sick').severity > 0.2) || w.get(e, 'Mood')?.break || w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.7
    || w.get(e, 'Mover')?.swim || (w.get(e, 'Needs')?.hunger ?? 1) < 0.3 || (w.has(e, 'Soldier') && v.raid) || v.caravan?.trader === e || w.get(e, 'Brain')?.job?.type === 'FishBoat' || w.get(e, 'Brain')?.job?.type === 'WhaleHunt' || w.get(e, 'Brain')?.canoe != null || w.get(e, 'Brain')?.trip != null;
}

// Habla con los suyos y arma el grupo. null: por ahora no se da, y b.leave.no dice por qué.
function party(w, v, e, adults) {
  const L = w.get(e, 'Brain').leave, wish = o => w.get(o, 'Brain')?.leave?.w ?? 0, mate = w.get(e, 'Family')?.partner, out = [e], first = o => nameOf(w, o).split(' ')[0];
  const room = Math.min(6, adults.length - STAY);
  const add = o => { const p = w.get(o, 'Family')?.partner, duo = p != null && lives(w, p, v) ? [o, p] : [o]; if (duo.some(q => out.includes(q) || bound(w, v, q)) || out.length + duo.length > room) return false; if (duo[1] != null && wish(duo[1]) < 0.05 && opinion(w, duo[1], o) < FRIEND) return false; out.push(...duo); return true; };
  if (mate != null && lives(w, mate, v)) {
    if (w.has(mate, 'Pregnancy')) { L.no = `espera a que nazca su bebé`; return null; }
    if (bound(w, v, mate)) { L.no = `${first(mate)} ahora no puede irse`; return null; }
    if (wish(mate) < 0.05 && opinion(w, mate, e) < 0.6) { L.no = `${first(mate)} no se quiere ir`; L.w *= 0.6; return null; }   // se queda por su pareja
    out.push(mate);
  }
  const like = o => opinion(w, o, e) + wish(o) * 1.5;
  for (const o of adults.filter(o => !out.includes(o)).sort((a, b) => like(b) - like(a))) {
    const love = opinion(w, o, e);
    if (wish(o) >= FOLLOW + (love < 0 ? 0.2 : 0) || (love >= FRIEND + 0.15 && wish(o) >= 0.05)) add(o);
  }
  if (out.length < BAND) { L.no = room < BAND ? 'si se va, el pueblo se queda sin gente' : 'no encuentra quién lo acompañe'.replace('lo', w.get(e, 'Sex')?.sex === 'F' ? 'la' : 'lo'); return null; }
  if (!out.some(o => w.get(o, 'Sex')?.sex === 'M') || !out.some(o => w.get(o, 'Sex')?.sex === 'F')) { L.no = 'quiere formar una familia allá y todavía no encuentra con quién'; return null; }
  for (const a of [...out]) for (const c of childrenOf(w, a)) {        // los chicos van con su madre, o con su padre si quedó solo
    const mom = w.get(c, 'Family')?.mother;
    if (!out.includes(c) && lives(w, c, v) && !grown(w, c) && (mom === a || mom == null || !w.has(mom, 'Health'))) out.push(c);
  }
  return out;
}

// Dónde: un claro donde entre un pueblo, al que se llegue caminando, lejos de los demás, con agua dulce y monte cerca y sin peligros. Al curioso
// le gusta más lejos; nadie va adonde recuerda haber visto un lobo.
export function chooseSite(w, grid, root, v, e, rng, near = null, safe = null) {   // near: que quede al lado de esto (la veta que quiere el rey). safe: { dread, max }, cuando escapan de un lugar peligroso (safe-place.js)
  const towns = allVillages(root).filter(t => t.center), headed = towns.filter(t => t !== v).flatMap(t => [t.trek && !t.trek.home && t.trek.to, (t.evac?.safe || t.evac?.rad) && t.evac.to].filter(Boolean));   // adonde ya va otro grupo: a fundar, o escapando
  const taken = (x, y) => towns.some(t => Math.hypot(t.center[0] - x, t.center[1] - y) < territoryRadius(t) + GAP) || headed.some(q => Math.hypot(q[0] - x, q[1] - y) < 12 + GAP);
  const m = mindOf(w, e), mem = w.get(e, 'Brain').mem?.danger ?? [], W = grid.w, found = [];
  // Una aldea vacía ya tiene paredes, pozo y campo: si no le da miedo el lugar, prefiere levantarla de nuevo.
  if (!near && !safe) for (const g of ghostTowns(w, grid, root).map(g => [Math.hypot(g.x - v.center[0], g.y - v.center[1]), g]).sort((a, b) => a[0] - b[0])) {
    const [d, { x, y }] = g; if (d > 95 || headed.some(q => Math.hypot(q[0] - x, q[1] - y) < 12 + GAP) || mem.some(q => Math.hypot(q.x - x, q.y - y) < 12) || lavaNear(grid, x, y, 14) >= 0 || eruptingNear(grid, x, y, 30) >= 0 || grid.map.rad?.[y * W + x]) continue;
    for (const [dx, dy] of [[0, 2], [2, 0], [-2, 0], [0, -2], [3, 3], [-3, 3], [0, 4]]) if (grid.passable(x + dx, y + dy) && findPath(grid, v.center[0], v.center[1], x + dx, y + dy, { adjacent: true, maxNodes: 20000 })) return [x + dx, y + dy];
  }
  for (let k = 0; k < (near ? 12000 : safe ? 3000 : 500) && found.length < 40; k++) {
    const c = grid.randomTile(rng, [B.meadow, B.savanna, B.forest, B.cherry]);
    if (!c) break;
    const [x, y] = c, d = Math.hypot(x - v.center[0], y - v.center[1]);
    if (near && Math.hypot(x - near[0], y - near[1]) > 15) continue;
    if (d > 95 || !grid.passable(x, y) || taken(x, y)) continue;
    if (nearDen(grid, x, y, 9) || rockIn(grid, x, y, [-6, 6, -7, 5]) || waterIn(grid, x, y, CASTLE_AIR) || lavaNear(grid, x, y, 14) >= 0 || eruptingNear(grid, x, y, 30) >= 0) continue;
    const dread = safe ? safe.dread(x, y) : 0;
    if (safe && (dread > safe.max || nearestVolcano(grid, x, y, 22))) continue;
    let free = 0, trees = 0, food = 0;
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      if (!grid.inside(x + dx, y + dy)) continue;
      const i = (y + dy) * W + x + dx;
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7 && grid.passable(x + dx, y + dy)) free++;
      if (grid.map.rad?.[i]) free -= 9;                                 // tierra envenenada al lado: ahí no
      if (grid.tree[i]) trees++; if (grid.bush[i]) food++;
    }
    if (free < 105) continue;
    const water = nearestWater(grid, x, y, 26);
    if (!water) continue;                                             // sin agua dulce a mano no hay pueblo
    const danger = mem.filter(q => Math.hypot(q.x - x, q.y - y) < 10).length, vol = nearestVolcano(grid, x, y, 20);
    found.push([Math.min(1, trees / 25) + Math.min(1, food / 5) * 0.8 + free / 169 - Math.hypot(water[0] - x, water[1] - y) / 26 - danger * 0.5 - (vol ? 0.8 : 0) - dread * 2 - (safe ? d / 24 : Math.abs(d - 35 - m.curious * 35) / 60), x, y]);
  }
  found.sort((a, b) => b[0] - a[0]);
  // (el que escapa, con su gente a cuestas, prefiere el claro más cercano donde ya no hay peligro: antes buscaban a 32 pasos y el viaje les llevaba un día, v894)
  for (const [, x, y] of found.slice(0, 12)) if (findPath(grid, v.center[0], v.center[1], x, y, { adjacent: true, wade: AFOOT, maxNodes: 20000 })) return [x, y];
  return null;
}

function depart(w, grid, root, v, e, group, to, tick, errand = null) {   // errand: el recurso que los mandó a buscar el rey
  const L = w.get(e, 'Brain').leave, adults = group.filter(o => grown(w, o)), cap = capitalOf(root, v), k = cap.leader;
  // con el rey se llevan bien: el pueblo nuevo sigue siendo del reino. Si se van enojados, o si quien los guía no quiere jefes, fundan el suyo.
  const free = !errand && (L.bad > 0.2 || (v.loyalty ?? 0.7) < 0.4 || (mindOf(w, e).bold > 0.7 && !(k != null && w.has(k, 'Health') && kinWord(w, k, e))));
  v.trek = { lead: e, members: group, ready: [], to, at: tick, go: false, free, why: errand ? `el reino necesita ${SOME[errand]}` : L.why[0] ?? 'quieren un lugar propio', from: v.id ?? 0 };
  v.trekAt = tick;
  for (const a of adults) for (const o of adults) if (a < o) bond(w, a, o, 0.1);
  tell(root, [v], tick, `${list(adults.map(o => nameOf(w, o)))} ${adults.length > 1 ? 'juntan' : 'junta'} sus cosas: se van de ${factionOf(v).name} a fundar otro pueblo${errand ? ` donde hay ${SOME[errand]}` : ''}`);
}

// Lo echaron, o se escapó (world/orders.js). Con él se van los que no lo quieren dejar: su pareja, sus hijos chicos y algún amigo de verdad, si quieren.
// Va a empezar de nuevo en otro lado o, si otro pueblo que no se lleva mal con este lo recibe y puede llegar, a vivir con ellos (refuge.js).
export function banish(w, grid, root, v, e, rng, tick, fled) {
  const adults = [...w.query('Person', 'Health', 'Home')].filter(o => lives(w, o, v) && grown(w, o)), mate = w.get(e, 'Family')?.partner, group = [e];
  const gave = o => w.get(o, 'Brain')?.hum?.news?.some(N => N.k === 'flesh' && N.d.who === e && N.way === 'turn');   // lo entregó: no se va con él
  const follows = o => !gave(o) && !w.has(o, 'Leader') && !w.has(o, 'Pregnancy') && opinion(w, o, e) + (o === mate ? 0.35 : 0) - (v.fear ?? 0) * 0.2 > 0.55;
  const with_ = adults.filter(o => w.get(o, 'Brain')?.blame?.go === e);   // de la familia, y ya decidió irse con él (world/blame.js)
  for (const o of with_) if (o !== e && !w.has(o, 'Leader') && !w.has(o, 'Pregnancy') && group.length < 3) group.push(o);
  for (const o of [mate, ...friendsOf(w, e)]) if (o != null && !group.includes(o) && lives(w, o, v) && grown(w, o) && group.length < 3 && follows(o)) group.push(o);
  for (const a of [...group]) for (const c of childrenOf(w, a)) { const mom = w.get(c, 'Family')?.mother; if (!group.includes(c) && lives(w, c, v) && !grown(w, c) && (group.includes(mom) || mom == null || !w.has(mom, 'Health'))) group.push(c); }
  if (w.has(e, 'Soldier')) w.remove(e, 'Soldier');
  const why = fled ? 'se escapó para salvarse' : w.get(e, 'Sex')?.sex === 'F' ? 'la echaron' : 'lo echaron';
  const leave = () => { for (const o of group) { const b = w.get(o, 'Brain'); b.task = null; b.leave = null; b.moved = { from: factionOf(v).name, at: tick, why }; b.nextThink = tick; } };
  const full = allVillages(root).length >= MAX_TOWNS, found = seekRefuge(w, grid, root, v, group, why, tick, t => full || w.get(t.leader, 'Person')?.temper !== 'tirano');
  if (found) return found;
  const to = allVillages(root).length < MAX_TOWNS && chooseSite(w, grid, root, v, e, rng); if (!to) return false;
  v.trek = { lead: e, members: group, ready: [...group], to, at: tick, go: true, free: true, why, from: v.id ?? 0, banished: true };
  const loyal = group.slice(1).filter(o => grown(w, o)).map(o => nameOf(w, o));
  if (loyal.length) log(v, tick, `${list(loyal)} no ${loyal.length > 1 ? 'quisieron' : 'quiso'} dejar ${w.get(e, 'Sex')?.sex === 'F' ? 'sola' : 'solo'} a ${nameOf(w, e)}`);
  leave(); return true;
}

// El rey pide gente para vivir al lado de una veta. Nadie va obligado: a cada uno la idea lo tienta más o menos, y contesta como siempre (party).
export function callSettlers(w, grid, root, v, cap, item, spots, rng, tick) {
  if (v.trek || v.evac || v.raid || allVillages(root).length >= MAX_TOWNS || w.get(v.storage, 'Structure')?.kind === 'stash') return false;
  const king = cap.leader, adults = [...w.query('Person', 'Health', 'Home')].filter(e => lives(w, e, v) && grown(w, e));
  if (adults.length < STAY + 2) return false;
  const tempt = new Map();
  for (const e of adults) {
    const m = mindOf(w, e), L = (w.get(e, 'Brain').leave ??= { w: 0, why: [], bad: 0 }); tempt.set(e, L.w);
    L.w = Math.max(0, Math.min(1, L.w + (m.curious + m.bold) * 0.32 + (king != null && king !== e ? opinion(w, e, king) * 0.3 : 0)));
  }
  const keen = adults.filter(e => !bound(w, v, e) && w.get(e, 'Brain').leave.w >= FOLLOW + 0.05).sort((a, b) => w.get(b, 'Brain').leave.w - w.get(a, 'Brain').leave.w);
  let group = null, lead = null;
  for (const e of keen.slice(0, 4)) if ((group = party(w, v, e, adults))) { lead = e; break; }
  let to = null; if (group) for (const near of spots) if ((to = chooseSite(w, grid, root, v, lead, rng, near))) break;
  if (!to) { for (const [e, q] of tempt) w.get(e, 'Brain').leave.w = q; return false; }   // nadie quiso, o ahí no se puede vivir
  log(cap, tick, `${king != null ? `${w.get(king, 'Sex')?.sex === 'F' ? 'La' : 'El'} ${rankLabel(w, king)}` : 'La capital'} pidió gente para fundar un pueblo donde hay ${SOME[item]}, y se ofrecieron`);
  depart(w, grid, root, v, lead, group, to, tick, item);
  return true;
}

// Llegó el primero: ahí empieza el pueblo. Los que todavía vienen por el camino ya son de ahí.
function settle(w, grid, root, v, rng, tick) {
  const T = v.trek, towns = allVillages(root), id = nextTownId(grid, root), all = T.members.filter(e => lives(w, e, v)), adults = all.filter(e => grown(w, e));
  const first = towns.find(t => t !== v && t.center && Math.hypot(t.center[0] - T.to[0], t.center[1] - T.to[1]) < 24);
  if (first && adults.length) {                                                       // mientras viajaban, otros se instalaron justo ahí: siguen de largo, o vuelven
    const lead = adults.includes(T.lead) ? T.lead : adults[0], p = w.get(lead, 'Position'), names = list(adults.map(e => nameOf(w, e))), many = adults.length > 1;
    const to = (T.moved ?? 0) < 2 && chooseSite(w, grid, root, { ...v, center: [Math.floor(p.x), Math.floor(p.y)] }, lead, rng);
const there = factionOf(first).name;
    tell(root, [v], tick, to ? (many ? `${names} llegaron y ya estaba ${there}: siguen viaje a otro lado` : `${names} llegó y ya estaba ${there}: sigue viaje a otro lado`)
      : many ? `${names} llegaron y ya estaba ${there}: se vuelven a su pueblo` : `${names} llegó y ya estaba ${there}: se vuelve a su pueblo`);
    if (to) Object.assign(T, { to, arrived: null, at: tick, moved: (T.moved ?? 0) + 1 }); else { v.trek = null; v.trekAt = tick; }
    return null;
  }
  v.trek = null; v.trekAt = tick;
  if (!adults.length) return null;
  const c = foundVillage(w, grid, rng, true, { at: T.to, settlers: [], bare: true, id });
  if (!c) return null;
  const cap = capitalOf(root, v);
  const old = reviveGhost(w, grid, root, T.to) ?? reviveGhost(w, grid, root, c.center), did = old ? ['volvieron a levantar', 'volvió a levantar'] : ['fundaron', 'fundó'];
  c.faction = { name: old ?? townName(grid, root, null, c.center), color: factionOf(cap).color };
  c.auto = true; c.founded = tick; c.cameFrom = v.id ?? 0;
  root.rivals.push(c);
  if (T.free) foundRealm(root, c, tick); else { c.mother = v.id ?? 0; joinRealm(root, c, cap); }
  for (const e of all) {
    for (const k of ['Soldier', 'Healer']) if (w.has(e, k)) w.remove(e, k);
    moveTo(w, c, e);
    const b = w.get(e, 'Brain'); b.task = null; b.leave = null; b.cooldown = {}; b.moved = { from: factionOf(v).name, at: tick, why: T.banished ? T.why : null };
  }
  c.trek = { ...T, to: c.center, members: all, at: tick, go: true, home: true };       // los que faltan llegar
  const lead = adults.includes(T.lead) ? T.lead : adults[0];
  if (!T.banished) for (const e of adults) founded(w, e, c.faction.name, tick);
  seatLeader(w, c, lead, T.free ? 'king' : 'gov');
  const names = list(adults.map(e => nameOf(w, e))), king = cap.leader != null && w.has(cap.leader, 'Health') ? cap.leader : null;
  if (T.free) {
    const sour = king != null && temperOf(w, king) === 'tirano' ? -0.35 : king != null && temperOf(w, king) === 'generoso' ? 0.15 : -0.1;
    for (const [a, b] of [[c, cap], [cap, c]]) Object.assign(relation(a, b.id ?? 0), { opinion: sour, state: 'neutral', seeded: true, since: tick });
    tell(root, [v, c], tick, `${names} ${did[adults.length > 1 ? 0 : 1]} ${c.faction.name}, un reino aparte, con ${nameOf(w, lead)} como ${rankLabel(w, lead, 'king')}`);
    if (king != null && sour < 0) log(cap, tick, `A ${nameOf(w, king)} no le gustó que se fueran de ${factionOf(v).name}`);
  } else tell(root, [v, c], tick, `${names} ${did[adults.length > 1 ? 0 : 1]} ${c.faction.name}, un pueblo${old ? '' : ' nuevo'} del ${realmName(cap)}`);
  return { v: c, from: v, cap, free: T.free, names };
}

export function settlerSystem(w, grid, root, rng, tick) {
  if (!root || tick % 10) return null;
  root.rivals ??= [];
  let news = null;
  for (const v of allVillages(root)) {
    const T = v.trek;
    if (!T) continue;
    T.members = T.members.filter(e => lives(w, e, v));
    const adults = T.members.filter(e => grown(w, e));
    if (T.home) { if (!T.members.length || tick - T.at > 1.5 * TPD) v.trek = null; continue; }
    if (!T.go && (adults.every(e => T.ready.includes(e)) || (T.ready.length && tick - T.at > 1000))) T.go = true;
    if (T.arrived) { news = settle(w, grid, root, v, rng, tick) ?? news; continue; }
    if (!adults.length || (!T.banished && (v.evac || v.raid)) || tick - T.at > (T.go ? 2 : 0.6) * TPD) {      // no pudo ser: vuelven a su vida de siempre
      v.trek = null; for (const e of adults) { const L = w.get(e, 'Brain').leave; if (L) { L.w *= 0.5; L.no = 'el viaje no salió'; } }
      if (adults.length) tell(root, [v], tick, `${list(adults.map(e => nameOf(w, e)))} ${adults.length > 1 ? 'dejaron' : 'dejó'} el viaje para otro momento`.replace(/^(.*)$/, q => (T.banished ? `${list(adults.map(e => nameOf(w, e)))} volvió: no tenía adónde ir` : q)));
    }
  }
  if (tick % STEP) return news;
  const hour = hourOf(tick), towns = allVillages(root), ghosts = ghostTowns(w, grid, root);
  for (const v of towns) {
    if (v.trek || !v.center || !w.has(v.storage, 'Structure')) continue;
    v.since ??= v.founded ?? root.godStart ?? tick;
    const folk = [...w.query('Person', 'Health', 'Home')].filter(e => lives(w, e, v)), adults = folk.filter(e => grown(w, e));
    for (const e of adults) {
      const g = leaveGoal(w, root, v, e, tick, folk.length, adults.length, ghosts), b = w.get(e, 'Brain'), L = (b.leave ??= { w: Math.min(0.2, g.t) });
      L.w = Math.round((L.w + (g.t - L.w) * 0.08) * 1000) / 1000; L.why = g.why; L.stay = g.stay; L.bad = g.bad;
      if (L.w < DECIDED) { L.at = null; if (L.w < 0.3) L.no = null; } else L.at ??= tick;
    }
    // a la mañana temprano, el que hace un día que lo tiene decidido se lo propone a los suyos
    if (hour < 5.5 || hour > 9 || v.evac || v.raid || towns.length >= MAX_TOWNS || w.get(v.storage, 'Structure').kind === 'stash' || tick - (v.founded ?? v.since) < YOUNG || (v.trekAt != null && tick - v.trekAt < 2 * TPD)) continue;
    const keen = adults.filter(e => { const L = w.get(e, 'Brain').leave; return L.at != null && tick - L.at >= TPD * 0.75 && tick >= (L.next ?? 0) && !bound(w, v, e); }).sort((a, b) => w.get(b, 'Brain').leave.w - w.get(a, 'Brain').leave.w);
    for (const e of keen.slice(0, 3)) {
      const L = w.get(e, 'Brain').leave, group = party(w, v, e, adults);
      L.next = tick + TPD * 0.8;
      if (!group) continue;
      const to = chooseSite(w, grid, root, v, e, rng);
      if (!to) { L.no = 'no encuentra un buen lugar adonde ir'; L.next = tick + 3 * TPD; continue; }
      depart(w, grid, root, v, e, group, to, tick);
      break;
    }
  }
  return news;
}

// Para la ficha.
export function leaveText(w, e, tick) {
  const b = w.get(e, 'Brain'), L = b?.leave, out = [];
  if (b?.moved && tick - b.moved.at < 6 * TPD) out.push(b.moved.why ? `Viene de ${b.moved.from}: ${b.moved.why}.` : `Se fue de ${b.moved.from} para empezar acá.`);
  if (L && lifeStage(w, e) !== 'young' && L.w >= 0.25) {
    const why = L.why?.length ? `: ${L.why.join(' y ')}` : '';
    out.push(L.w >= DECIDED ? `Está ${w.get(e, 'Sex')?.sex === 'F' ? 'decidida' : 'decidido'} a irse y fundar otro pueblo${why}${L.no ? `. Por ahora no: ${L.no}` : ''}.` : `A veces piensa en irse a vivir a otro lado${why}${L.stay?.length ? `; pero ${L.stay[0]}` : ''}.`);
  }
  return out.join(' ');
}

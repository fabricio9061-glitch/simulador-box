// ¿Es un buen lugar para vivir? Cada aldeano grande mira los alrededores y se acuerda de lo que le da miedo: los lobos, osos, jaguares y cocodrilos
// que vio, una osera, un volcán, la lava, dónde lastimaron a uno de los suyos. Con eso y con su carácter siente cuánto peligro hay donde vive
// (brain.place.fear, 0 a 2), y se lo cuenta a los que tiene cerca. Si la mayoría se quiere ir, dejan el lugar y arman el pueblo en otro más
// tranquilo; por el camino siguen mirando, y si adonde van también hay peligro, eligen otro. Cuanto más construyeron, más les cuesta irse: con
// varias casas ya no se muda el pueblo entero (lo defienden), pero el que tiene miedo lo suma a sus ganas de irse (settlers.js).
// Si no hay adónde ir, o si salieron y no pudieron llegar, cambian de idea: se quedan y se defienden unos a otros (v.stay; lo pesa standScore, en ai/stand.js).
// El viaje y la mudanza son los de la radiación (Evacuate en villager-jobs.js y settleAt en radiation.js).
import { hourOf } from '../core/calendar.js?v=951';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { chooseSite } from './settlers.js?v=951';
import { goers } from './own-call.js?v=951';
import { settleAt } from './radiation.js?v=951';
import { allVillages, territoryRadius } from './kingdoms.js';
import { campNear } from './camp-spot.js';
import { lavaNear } from './volcano.js';

const TPD = TICKS_PER_DAY, LOOK = 20, SEE = 14, REACH = 22, FADE = 1.5 * TPD, KEEP = 14;
// Cuánto asusta cada cosa cerca de casa, y cómo se la nombra: [cuánto, uno, varios].
const DREAD = { camazotz: [0.5, 'Camazotz', 'el murciélago gigante'], dragon: [0.5, 'un dragón', 'dragones'],
  wolf: [0.38, 'un lobo', 'lobos'], lion: [0.5, 'un león', 'leones'], gorilla: [0.1, 'un gorila', 'gorilas'], coloso: [0.6, 'un coloso', 'colosos'], socavon: [0.75, 'un socavón', 'socavones'], encono: [0.75, 'un encono', 'enconos'], raigon: [0.75, 'un raigón', 'raigones'], amasijo: [0.75, 'un amasijo', 'amasijos'], engendro: [0.75, 'un engendro', 'engendros'], lobizon: [0.75, 'un lobizón', 'lobizones'], aracne: [0.75, 'Aracne, la araña mutada', 'arañas mutadas'], sobek: [0.8, 'Sobek, el cocodrilo mutado', 'cocodrilos mutados'], atomo: [0.8, 'un atomosaurio', 'atomosaurios'], bigfoot: [0.12, 'Pie Grande', 'pie grandes'], bear: [0.45, 'un oso', 'osos'], polar: [0.45, 'un oso polar', 'osos polares'], jaguar: [0.45, 'un jaguar', 'jaguares'], caiman: [0.35, 'un cocodrilo', 'cocodrilos'], boar: [0.12, 'un jabalí', 'jabalíes'],
  den: [0.35, 'una osera', 'oseras'], volcano: [1.2, 'un volcán', 'volcanes'], lava: [1.2, 'lava', 'lava'], hurt: [0.45, 'un ataque', 'ataques'],
};
const FIXED = new Set(['den', 'volcano', 'lava']);                       // no caminan: no se le olvidan tan rápido
const BEAST = k => !['volcano', 'lava'].includes(k);                     // de esto se pueden defender si son muchos
const MAX_HUTS = 3, MAX_MOVES = 1;                                       // con más casas que estas se quedan y se defienden

const STAY = 2.5 * TPD, ROUTE = 40000, FAR = 80;                                    // cuánto dura haber decidido quedarse, y hasta dónde se busca un camino para el viaje
export const staying = (v, tick) => v?.stay != null && tick - v.stay < STAY;
// El que no encuentra camino desde donde está sigue con su vida (ai/utility.js): si no, quedaba dando vueltas sin comer ni juntar nada.
export const cutOff = (w, e, ev) => w.get(e, 'Brain').noWay === `${ev.since},${ev.to}`;

const grown = (w, e) => lifeStage(w, e) !== 'young';
const list = a => a.length < 2 ? a[0] ?? '' : `${a.slice(0, -1).join(', ')} y ${a.at(-1)}`;

// Lo que hay para tenerle miedo, ahora mismo: { key, k, x, y }.
function dangers(w, grid, [cx, cy]) {
  const out = [];
  for (const e of w.query('Species', 'Position', 'Health')) {
    const k = w.get(e, 'Species').id;
    if (!(k in DREAD) || w.has(e, 'Critter') || w.has(e, 'Livestock') || w.get(e, 'Brain')?.inDen || !grown(w, e)) continue;
    const p = w.get(e, 'Position'); out.push({ key: `e${e}`, k, x: p.x, y: p.y });
  }
  for (const c of grid.critters ?? []) if ((c.k === 'dragon' || c.k === 'camazotz' || c.k === 'jaguar' || c.k === 'polar' || c.k === 'caiman') && !c.gone && !c.away && !c.young) out.push({ key: `c${c.e}`, k: c.k, x: c.x, y: c.y });
  for (const o of grid.bearDens ?? []) if (o.prog >= 0.5) out.push({ key: `d${o.id}`, k: 'den', x: o.x, y: o.y });
  for (const v of grid.volcanoes ?? []) out.push({ key: `v${v.x},${v.y}`, k: 'volcano', x: v.x, y: v.y, far: 30 });       // se ve de lejos
  const l = grid.lavaList?.length ? lavaNear(grid, cx + 0.5, cy + 0.5, 12) : -1; if (l >= 0) out.push({ key: 'lava', k: 'lava', x: l % grid.w, y: (l / grid.w) | 0 });
  for (const d of grid.dangers ?? []) if (d.hurt) out.push({ key: `h${d.since}`, k: 'hurt', x: d.x, y: d.y, far: REACH });   // todo el pueblo lo sabe
  return out;
}
// Del mismo animal se queda con la vez que más lo asustó cerca de casa: que el lobo se aleje un rato no quita que haya estado ahí.
function note(P, d, home, tick) {
  const old = P.seen.find(s => s.key === d.key);
  if (old) { if (tick >= old.at && at({ k: d.k, x: d.x, y: d.y, at: tick }, ...home, tick) >= at(old, ...home, tick)) Object.assign(old, { x: Math.round(d.x), y: Math.round(d.y), at: tick }); return; }
  P.seen.push({ key: d.key, k: d.k, x: Math.round(d.x), y: Math.round(d.y), at: tick });
  if (P.seen.length > KEEP) { let old = 0; P.seen.forEach((s, i) => { if (!FIXED.has(s.k) && s.at < P.seen[old].at) old = i; }); P.seen.splice(old, 1); }
}
const fresh = (s, tick) => Math.exp(-(tick - s.at) / (FIXED.has(s.k) ? FADE * 8 : FADE));
const near = (k, d) => k === 'caiman' ? Math.max(0, 1 - d / 13) : k === 'volcano' ? Math.max(0, Math.min(1, (22 - d) / 8)) : Math.max(0, 1 - d / REACH);   // al volcán se le teme hasta donde puede llegar la erupción; el cocodrilo no se aleja del agua
const at = (s, x, y, tick) => DREAD[s.k][0] * fresh(s, tick) * near(s.k, Math.hypot(s.x - x, s.y - y));
// Cuánto miedo da vivir en (x, y) según lo que alguien vio. many: cuántos grandes son para defenderse de los animales.
export function dreadAt(seen, x, y, tick, many = 1) {
  let beast = 0, land = 0;
  for (const s of seen) { const d = at(s, x, y, tick); if (BEAST(s.k)) beast += d; else land = Math.max(land, d); }
  return beast / (1 + 0.08 * (many - 1)) + land;
}
// Lo que más pesa, en palabras: «dos lobos y un volcán».
function reasons(seen, x, y, tick) {
  const by = {};
  for (const s of seen) { const d = at(s, x, y, tick); if (d > 0.06) { const q = (by[s.k] ??= [0, 0]); q[0] += d; q[1]++; } }
  const top = Object.entries(by).sort((a, b) => b[1][0] - a[1][0]).slice(0, 2).filter(([, q], i, L) => !i || q[0] > L[0][1][0] * 0.35).map(([k, [, n]]) => (n > 1 ? DREAD[k][2] : DREAD[k][1]));
  return list(top);
}

// Mira alrededor (de noche ve la mitad), se acuerda y se lo cuenta a los que tiene al lado.
function lookAround(w, grid, folk, home, tick) {
  const all = dangers(w, grid, home), h = hourOf(tick), see = h < 5.5 || h > 20 ? SEE / 2 : SEE;
  const up = folk.filter(e => !w.get(e, 'Brain').asleep && !w.get(e, 'Brain').inside);
  for (const e of up) {
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), P = (b.place ??= { seen: [], fear: 0 });
    for (const d of all) if (Math.hypot(d.x - p.x, d.y - p.y) <= (d.far ?? see)) note(P, d, home, tick);
    P.seen = P.seen.filter(s => fresh(s, tick) > 0.1 && (s.k !== 'lava' || grid.lava?.[s.y * grid.w + s.x] > 0.02) && (s.k !== 'den' || all.some(d => d.key === s.key)));
    P.looks = (P.looks ?? 0) + 1;
  }
  for (const e of up) for (const o of up) if (e !== o) {
    const p = w.get(e, 'Position'), q = w.get(o, 'Position');
    if (Math.hypot(p.x - q.x, p.y - q.y) > 5) continue;
    const O = w.get(o, 'Brain').place;
    for (const s of w.get(e, 'Brain').place.seen) { const old = O.seen.find(t => t.key === s.key); if (!old || old.at < s.at) note(O, s, home, s.at); }
  }
}

// Cuánto tienen que temer para irse: lo que ya hicieron ahí los ata, y también haberse mudado hace poco.
const rooted = (w, v) => 0.65 + (w.get(v.storage, 'Structure').kind === 'stash' ? 0 : 0.2) + (v.huts?.length ?? 0) * 0.25 + (v.rooted ? 0.4 : 0) + (v.fled ?? 0) * 0.3;

// Un lugar mejor que este: lejos de todo lo que alguno del grupo recuerda.
function saferSite(all, grid, root, v, lead, seen, rng, tick, many, limit) {
  for (let k = 0; k < 6; k++) {
    const to = chooseSite(all, grid, root, v, lead, rng, null, { dread: (x, y) => dreadAt(seen, x, y, tick, many), max: limit });
    if (!to) return null;
    const c = campNear(grid, to[0], to[1], 8, () => true);   // un claro sin madrigueras ni piedras; si no hay, prueba en otro lado
    const way = c && findPath(grid, v.center[0], v.center[1], c[0], c[1], { adjacent: true, maxNodes: ROUTE });
    if (way && way.length <= FAR) return c;                    // del otro lado del lago está cerca en el mapa y lejísimos a pie
  }
  return null;
}
const pool = (w, folk) => { const by = new Map(); for (const e of folk) for (const s of w.get(e, 'Brain').place?.seen ?? []) if (!((by.get(s.key)?.at ?? -1) >= s.at)) by.set(s.key, s); return [...by.values()]; };

// ¿Hay otro pueblo instalado donde pensaban ir? Dos pueblos encima no tienen tierra para los dos.
const townAt = (root, v, to) => allVillages(root).some(t => t !== v && t.center && Math.hypot(t.center[0] - to[0], t.center[1] - to[1]) < territoryRadius(t) + 8);

// w: la gente de este pueblo; all: el mundo entero. Devuelve { text, moved } o null.
export function safePlaceSystem(w, all, grid, root, v, rng, tick) {
  if (tick % LOOK || !v?.center || !w.has(v.storage, 'Structure')) return null;
  const folk = [...w.query('Person', 'Health', 'Position', 'Brain')], adults = folk.filter(e => grown(w, e));
  if (!adults.length) return null;
  const [cx, cy] = v.center;
  lookAround(w, grid, adults, v.evac?.safe ? v.evac.to : v.center, tick);   // de viaje, lo que importa es lo que haya cerca de adonde van
  for (const e of adults) {
    const P = w.get(e, 'Brain').place; if (!P) continue;
    const m = mindOf(w, e), f = Math.min(2, dreadAt(P.seen, cx, cy, tick, adults.length) * (1 + (m.nervous - 0.5) * 0.4 - (m.bold - 0.5) * 0.6));
    P.fear = Math.round(f * 100) / 100; P.why = f > 0.2 ? reasons(P.seen, cx, cy, tick) : '';
  }
  if (v.evac?.safe) return onTheWay(w, all, grid, root, v, folk, adults, rng, tick);
  if (staying(v, tick) || tick % 100 || v.evac || v.raid || v.trek || tick < (v.fleeAt ?? 0)) return null;
  const huts = v.huts?.length ?? 0, h = hourOf(tick), bare = w.get(v.storage, 'Structure').kind === 'stash';
  if (huts > MAX_HUTS || h < 5 || h > (bare ? 17 : 14)) return null;
  if (tick - Math.max(v.founded ?? 0, root.godStart ?? 0) < 300) return null;              // recién llegan: primero miran dónde están
  const need = rooted(w, v), judge = adults.filter(e => (w.get(e, 'Brain').place?.looks ?? 0) >= 5);
  const say = e => (e === v.leader ? 2 : 1), go = judge.filter(e => w.get(e, 'Brain').place.fear >= need);
  if (!go.length || go.reduce((s, e) => s + say(e), 0) * 2 <= judge.reduce((s, e) => s + say(e), 0)) return null;
  const lead = go.includes(v.leader) ? v.leader : go.reduce((a, b) => (w.get(b, 'Brain').place.fear > w.get(a, 'Brain').place.fear ? b : a));
  if ((v.fled ?? 0) >= MAX_MOVES) return holdOn(w, v, lead, adults, 'ya se mudaron una vez', tick);   // de mudanza en mudanza no levantaban nunca una casa
  const seen = pool(w, adults), here = dreadAt(seen, cx, cy, tick, adults.length), to = saferSite(all, grid, root, v, lead, seen, rng, tick, adults.length, Math.min(0.35, here * 0.5));
  v.fleeAt = tick + (to ? TPD : 900);
  if (!to) { for (const e of go) w.get(e, 'Brain').place.stuck = tick; return holdOn(w, v, lead, adults, 'no hay un lugar mejor cerca', tick); }   // no hay adónde: se quedan, y lo saben
  const why = reasons(seen, cx, cy, tick);
  v.evac = { to, safe: true, since: tick, name: 'el peligro', why, turns: 0 };
  return { text: `${nameOf(w, lead)} ${adults.length > 1 ? 'y los suyos no quieren' : 'no quiere'} vivir ahí: hay ${why} cerca. ${adults.length > 1 ? 'Buscan' : 'Busca'} un lugar más seguro` };
}

function onTheWay(w, all, grid, root, v, folk, adults, rng, tick) {
  const ev = v.evac, seen = pool(w, adults);
  const full = townAt(root, v, ev.to);                                                         // mientras viajaban, otros se instalaron ahí
  if (ev.turns < 3 && !((tick - ev.since) % 100) && (full || dreadAt(seen, ev.to[0], ev.to[1], tick, adults.length) > 0.5)) {   // de cerca, tampoco era seguro
    // Busca desde donde está quien los guía, y otro lugar: antes volvía a salir el mismo, gastaban los tres cambios en un rato y terminaban entre los leones (v894)
    const lead = adults.includes(v.leader) ? v.leader : adults[0], p = w.get(lead, 'Position');
    const to = saferSite(all, grid, root, { ...v, center: [Math.floor(p.x), Math.floor(p.y)] }, lead, seen, rng, tick, adults.length, 0.35);
    if (to) { ev.turns++; ev.to = to; for (const e of folk) if (w.get(e, 'Brain').job?.type === 'Evacuate') w.get(e, 'Brain').job.turn = true; }
    return null;
  }
  const there = folk.filter(e => { const p = w.get(e, 'Position'); return Math.hypot(p.x - ev.to[0], p.y - ev.to[1]) < 10; }).length;
  const going = goers(w, folk, ev).length;
  if (tick - ev.since > 300 && goers(w, adults, ev).length * 2 < adults.length) { v.evac = null; return holdOn(w, v, adults.includes(v.leader) ? v.leader : adults[0], adults, 'casi nadie quiso irse', tick); }   // cada uno decide, y ganó quedarse
  const lost = adults.filter(e => cutOff(w, e, ev)).length * 2 > adults.length;                // la mayoría no encuentra por dónde ir
  if (there < going * 0.5 && tick - ev.since < TPD * 1.5 && !(lost && !there)) return null;
  v.evac = null;
  if (!there) return holdOn(w, v, adults.includes(v.leader) ? v.leader : adults[0], adults, 'no encontraron cómo irse', tick);   // no llegó nadie: siguen donde estaban
  settleAt(w, grid, v, campNear(grid, ev.to[0], ev.to[1], 8, () => true) ?? ev.to, tick, w.get(v.storage, 'Structure').kind === 'stash' ? 1 : 0.6);
  v.fled = (v.fled ?? 0) + 1; v.fleeAt = tick + TPD;
  for (const e of adults) w.get(e, 'Brain').place.left = { why: ev.why, at: tick };
  return { text: `${adults.length > 1 ? 'Encontraron un lugar más tranquilo y arman' : 'Encontró un lugar más tranquilo y arma'} ahí su pueblo`, moved: true };
}

// No se van: levantan el campamento acá y, si viene un animal, se plantan juntos.
function holdOn(w, v, lead, adults, why, tick) {
  v.stay = tick;
  return { text: `${nameOf(w, lead)} ${adults.length > 1 ? 'y los suyos se quedan y van' : 'se queda y va'} a defenderse: ${adults.length > 1 ? why : why.replace('encontraron', 'encontró').replace('mudaron', 'mudó')}` };
}

// ---- en palabras, para la ficha ----
export const placeFear = (w, e) => w.get(e, 'Brain')?.place?.fear ?? 0;
export function placeThought(w, e, tick) {
  const b = w.get(e, 'Brain'), P = b?.place;
  if (!P) return '';
  if (b.job?.type === 'Evacuate' && P.why) return `Ahí no se puede vivir: hay ${P.why} cerca. Busquemos un lugar mejor.`;
  if (P.left && tick - P.left.at < TPD / 2) return `Acá se está más tranquilo. Donde estábamos había ${P.left.why} cerca.`;
  if (P.fear > 0.6 && P.why && !b.asleep) return P.stuck != null && tick - P.stuck < TPD ? `Este lugar es peligroso, con ${P.why} cerca, pero no sé adónde ir.` : `No me gusta este lugar: hay ${P.why} cerca.`;
  return '';
}

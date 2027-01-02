// De quién es cada recurso y qué pasa cuando otro lo saca.
// · Tierra propia: lo que está adentro del territorio de un pueblo, y la roca pegada a él, es de ese pueblo (grid.claim: el pueblo de cada casilla, o -1).
// · Vetas de nadie: las que quedan afuera son del primero que las trabaja. Al sacar hierro, oro u obsidiana amontona un mojón de piedras con una
//   tira del color de su reino (village.mines). Si dejan de ir o la veta se termina, el mojón se cae y la veta vuelve a ser de nadie.
// · Sacar en tierra ajena: cada uno lo decide por lo suyo (daring): la necesidad, el coraje, si se llevan bien, si ya lo echaron.
// · Si alguien del lugar lo ve, se ofende su reino y el que se anima va a echarlo. Si nadie lo ve, quedan las marcas y las encuentran después.
// · Los campos: cada pueblo trabaja solo su lado. Con hambre y sin nada guardado, alguno se anima a llevarse trigo maduro del otro (findCropAcross, villager-jobs.js).
//   Si la frontera se corre y se lleva un campo sembrado, el que lo pierde se ofende (loseFields). Construir del otro lado está en encroach.js.
// · La fauna también es del lugar donde está: cazar, pescar o llevarse un animal para el corral en tierra ajena es sacarle algo al otro. El animal se
//   mueve, así que se mira a cada paso dónde está (trackAbroad); si la presa cruza la frontera, el cazador decide si la sigue.
// Lo que un reino hace cuando le falta algo (comerciar, fundar, pelear) está en royal-needs.js.
import { mainMeat, meatIn } from '../entities/meat.js';
import { believes } from './tidings.js?v=925';
import { forceOf } from './mettle.js?v=925';
import { TICKS_PER_DAY } from '../core/time.js';
import { allVillages, factionOf } from './kingdoms.js';
import { realmId, capitalOf } from './realm.js?v=925';
import { temperOf } from './society.js?v=925';
import { relation } from './diplomacy.js';
import { bond } from './social.js';
import { nameOf } from './family.js';
import { lifeStage } from '../entities/spawn.js';
import { fairyGlade } from './fairy-folk.js?v=925';
import { countOf, take, put } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { floatText, burst } from '../core/fx.js';
import { onRock, onCave } from './ground.js';

const TPD = TICKS_PER_DAY, EDGE = 4, REACH = 3, IDLE = 8 * TPD;       // EDGE: hasta dónde llega el dueño sobre la roca; REACH: casillas alrededor de un mojón; IDLE: sin trabajarla, la veta se suelta
export const VEIN = { 2: 'iron', 3: 'gold', 4: 'obsidian' };
export const THE = { wood: 'la madera', stone: 'la piedra', iron: 'el hierro', gold: 'el oro', obsidian: 'la obsidiana', food: 'la comida', berries: 'las bayas', wheat: 'el trigo', land: 'la tierra', field: 'los campos', game: 'la caza', fish: 'la pesca', tame: 'el ganado suelto' };
export const SOME = { wood: 'madera', stone: 'piedra', iron: 'hierro', gold: 'oro', obsidian: 'obsidiana', food: 'comida', berries: 'bayas', wheat: 'trigo', land: 'tierra', field: 'campos sembrados', game: 'animales', fish: 'peces', tame: 'animales' };
const HURT = { wood: 0.04, stone: 0.05, berries: 0.04, iron: 0.12, gold: 0.15, obsidian: 0.12, wheat: 0.08, land: 0.12, field: 0.12, game: 0.09, fish: 0.05, tame: 0.09 };   // cuánto ofende
const LIVING = new Set(['berries', 'wheat', 'game', 'fish', 'tame']), EAT = new Set(['berries', 'wheat', 'game', 'fish']);
const DOING = { land: 'construyendo', game: 'cazando', fish: 'pescando', tame: 'llevándose animales' }, doing = item => DOING[item] ?? `sacando ${SOME[item]}`;
const BEAST = new Set(['game', 'tame']);
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); }
export function tell(root, vs, tick, text) { for (const v of new Set([...vs, root])) log(v, tick, text); }

// ---- de quién es ----
export function refreshClaims(grid, root) {
  if (!root || !grid.terr) return;
  const towns = allVillages(root), key = `${grid.terrVersion ?? 0}|${towns.map(v => (v.mines ?? []).map(m => m.i).join()).join('|')}`;
  if (grid.claim && grid.claimKey === key) return;
  grid.claimKey = key;
  const W = grid.w, n = W * grid.h, own = Int8Array.from(grid.terr), q = [];
  for (let i = 0; i < n; i++) if (own[i] >= 0) q.push(i);
  const far = new Uint8Array(n);
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % W; if (far[i] >= EDGE) continue;
    for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && own[j] < 0) { own[j] = own[i]; far[j] = far[i] + 1; q.push(j); }
  }
  grid.mojones = new Map();
  for (const v of towns) for (const m of v.mines ?? []) {
    const x = m.i % W, y = (m.i / W) | 0;
    for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) if (grid.inside(x + dx, y + dy)) { const j = (y + dy) * W + x + dx; if (own[j] < 0) own[j] = v.id ?? 0; }
    grid.mojones.set(m.y * W + m.x, { v: v.id ?? 0, m });
  }
  grid.claim = own;
}
export const claimAt = (grid, i) => grid.claim?.[i] ?? -1;
const realmOf = (grid, id) => grid.terrRealm?.[id] ?? id;
// El pueblo dueño si es de otro reino; si no, -1.
export function foreignAt(grid, v, i) { const o = claimAt(grid, i); return o >= 0 && realmOf(grid, o) !== realmId(v) ? o : -1; }
const allowed = (v, tv, item, tick) => { const r = tv.relations?.[v.id ?? 0]; return r?.state === 'ally' || (r?.rights && r.rights.until > tick && (r.rights.item === item || (r.rights.item === 'food' && EAT.has(item)))); };

// ---- animarse o no ----
// Cuánto más lejos le parece lo ajeno (Infinity: no lo toca). null si no hay otro reino: así no cuesta nada.
export function respect(ctx, e, item) {
  const { grid, w, tick, village: v } = ctx;
  const glade = item === 'wood' ? fairyGlade(w, grid, e) : null;         // el que vio hadas ahí no hacha esos árboles si hay otros (fairy-folk.js)
  if (!grid.claim || !v || !w.has(e, 'Person') || new Set(grid.terrRealm ?? []).size < 2) { if (glade) glade.kept = -1; return glade; }
  const memo = new Map(), bar = i => {
    const o = foreignAt(grid, v, i);
    if (o < 0) return glade?.(i) ?? 0;
    if (!memo.has(o)) memo.set(o, price(ctx, e, item, ctx.byId?.[o]));
    const d = memo.get(o); if (d === Infinity) bar.kept = o;
    return d;
  };
  bar.kept = -1;                                                       // de quién era lo que dejó sin tocar
  return bar;
}
export function daring(ctx, e, item, tv) {
  const { w, tick, village: v } = ctx, m = mindOf(w, e), b = w.get(e, 'Brain'), st = v.storage != null ? w.get(v.storage, 'Inventory') : null, king = capitalOf(ctx.root ?? v, v), r = v.relations?.[tv.id ?? 0];
  const have = LIVING.has(item) ? (v.lowFood ? 0 : item === 'game' ? meatIn(st) : item === 'fish' ? countOf(st, 'fish') : 9) : countOf(st, item);
  let d = 0.15 + m.bold * 0.5 + (have < 3 ? 0.25 : 0) + (king.need?.item === item ? 0.15 : 0) - Math.max(0, r?.opinion ?? 0) * 0.3;
  const t = v.leader != null && w.has(v.leader, 'Person') ? temperOf(w, v.leader) : null;
  if (t === 'tirano') d += 0.1; else if (t === 'generoso') d -= 0.12;
  if (b.chased && tick - b.chased.at < 3 * TPD) d -= 0.45;               // ya lo echaron una vez
  if (believes(w, e, ctx.root ?? v, v, tv, tick) === 'war') d -= 0.25;                                     // en guerra ir solo es jugarse la vida
  if ((w.get(e, 'Needs')?.hunger ?? 1) < 0.25 && EAT.has(item)) d += 0.4;
  return d;
}
function price(ctx, e, item, tv) {
  if (!tv) return 0;
  if (allowed(ctx.village, tv, item, ctx.tick)) return 8;                // entre aliados se convida, pero primero lo propio
  return daring(ctx, e, item, tv) > 0.55 ? (BEAST.has(item) ? 10 : 22) : Infinity;                        // un animal suelto no parece tan de otro como una veta
}
// Cerca solo quedaba lo ajeno y no se animó. Se cuenta una vez cada tanto, y el rey se entera (royal-needs.js).
export function coveted(ctx, item, o) {
  const { village: v, tick } = ctx, tv = ctx.byId?.[o], C = (v.coveted ??= {});
  if (!tv) return;
  if (!C[item] || tick - C[item].told > 6 * TPD) { C[item] = { told: tick }; log(v, tick, `${THE[item][0].toUpperCase() + THE[item].slice(1)} que queda cerca es de ${factionOf(tv).name}`); }
  C[item].o = o; C[item].at = tick;
  (v.barren ??= {})[item] = tick + 300;                                  // por un rato no van todos a mirar lo mismo
}

// ---- marcar una veta ----
const hiddenBy = (grid, x, y) => { let n = 0; for (let dy = 1; dy <= 3; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy) && grid.tree[(y + dy) * grid.w + x + dx]) n += dx ? 1 : 2; return n; };
export function markSpot(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0; let best = null, bs = Infinity;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const tx = x + dx, ty = y + dy, j = ty * grid.w + tx;
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty) || grid.ore[j] || grid.tree[j] || grid.bush[j] || grid.farm[j] || grid.built[j] || grid.plan[j] || grid.blocked[j] || onCave(grid, tx, ty)) continue;
    const s = Math.hypot(dx, dy) + (onRock(grid, tx, ty) ? 2.5 : 0) + (dy < 0 ? 0.6 : 0) + hiddenBy(grid, tx, ty);    // mejor al pie, del lado que se ve y sin un árbol adelante
    if (s < bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}
// ¿Esta veta no es de nadie? Entonces, el lugar para el mojón. Si ya es suya, queda anotado que la siguen trabajando.
export function toMark(grid, v, i, k, tick) {
  if (!v || !VEIN[k] || !grid.claim) return null;
  const x = i % grid.w, y = (i / grid.w) | 0, mine = (v.mines ?? []).find(m => m.k === k && Math.hypot(m.i % grid.w - x, ((m.i / grid.w) | 0) - y) <= 6);
  if (mine) { mine.at = tick; return null; }
  return claimAt(grid, i) < 0 ? markSpot(grid, i) : null;
}
export function mark(ctx, e, i, k, [x, y]) {
  const { grid, village: v, tick, w } = ctx;
  if (claimAt(grid, i) >= 0) return;                                     // otro la marcó mientras tanto
  (v.mines ??= []).push({ i, k, x, y, at: tick }); refreshClaims(grid, ctx.root ?? v);
  burst(x + 0.5, y + 0.5, 'stone'); tally(grid, 'marcaVeta');
  log(v, tick, `${nameOf(w, e)} encontró ${SOME[VEIN[k]]} en tierra de nadie y levantó un mojón: ahora es de ${factionOf(v).name}`);
}
function tidyMines(grid, root, tick) {
  for (const v of allVillages(root)) if (v.mines?.length) v.mines = v.mines.filter(m => {
    if (tick - m.at > IDLE || (grid.terr[m.i] >= 0 && grid.terr[m.i] !== (v.id ?? 0)) || !grid.passable(m.x, m.y) || grid.built[m.y * grid.w + m.x] || grid.farm[m.y * grid.w + m.x]) return false;
    const x = m.i % grid.w, y = (m.i / grid.w) | 0;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (grid.inside(x + dx, y + dy) && grid.ore[(y + dy) * grid.w + x + dx] === m.k) return true;
    return false;
  });
}

// ---- sacar en lo ajeno ----
// Al empezar un trabajo: deja anotado de quién es lo que va a sacar.
export function goAbroad(ctx, job, i, item) {
  const o = ctx.village && ctx.grid.claim ? foreignAt(ctx.grid, ctx.village, i) : -1, tv = o >= 0 ? ctx.byId?.[o] : null;
  if (!tv) return;
  job.abroad = { o, item, i, free: !!allowed(ctx.village, tv, item, ctx.tick) };
  job.label = DOING[item] ? `${doing(item)[0].toUpperCase()}${doing(item).slice(1)} en tierra de ${factionOf(tv).name}${job.abroad.free ? ', con permiso' : ''}` : job.abroad.free ? `Sacando ${SOME[item]} en tierra de ${factionOf(tv).name}, con permiso` : `Sacando ${SOME[item]} en tierra de ${factionOf(tv).name}`;
}
// Lo mismo para lo que camina: i es dónde está el animal ahora. Devuelve false si acaba de meterse en tierra ajena y no se anima a seguirlo.
export function trackAbroad(ctx, e, job, i, item) {
  const o = ctx.village && ctx.grid.claim ? foreignAt(ctx.grid, ctx.village, i) : -1;
  if (o < 0) { job.abroad = null; return true; }
  if (job.abroad?.o === o) { job.abroad.i = i; return true; }
  if (respect(ctx, e, item)?.(i) === Infinity) { coveted(ctx, item, o); return false; }
  goAbroad(ctx, job, i, item);
  return true;
}
export const abroadText = (ctx, job) => (job.abroad ? ` en tierra de ${factionOf(ctx.byId?.[job.abroad.o]).name}${job.abroad.free ? ', con permiso' : ''}` : '');
// El reino dueño se ofende: baja la relación y queda anotado qué les sacaron.
export function offend(w, root, tv, v, item, k = 1) {
  const A = capitalOf(root, tv), B = capitalOf(root, v), ra = relation(A, B.id ?? 0), rb = relation(B, A.id ?? 0), t = A.leader != null && w.has(A.leader, 'Person') ? temperOf(w, A.leader) : null;
  if (A === B || ra.state === 'war') return;                              // en guerra ya están enojados del todo
  ra.opinion = rb.opinion = Math.max(-1, ra.opinion - (HURT[item] ?? 0.05) * k * (t === 'tirano' ? 1.4 : t === 'generoso' ? 0.6 : 1));
  const T = (ra.taken ??= {}); T[item] = (T[item] ?? 0) + 1;
}
// Terminó de sacarlo. Si nadie lo vio, quedan las marcas.
export function tookAbroad(ctx, e, job) {
  const A = job.abroad, tv = A && ctx.byId?.[A.o];
  if (!tv || A.free || A.seen) return;
  tally(ctx.grid, 'sacaAjeno');
  const T = (tv.traces ??= {}), by = realmId(ctx.village); (T[by] ??= {})[A.item] = (T[by][A.item] ?? 0) + 1;
}
const once = (v, key, tick, gap = TPD) => { const S = (v.saidAt ??= {}); if (tick - (S[key] ?? -1e9) < gap) return false; S[key] = tick; return true; };
const awake = (w, o) => { const b = w.get(o, 'Brain'); return b && !b.asleep && !b.inside && !b.inTavern; };
const intruding = (w, o) => { const A = w.get(o, 'Brain')?.job?.abroad; return A && !A.free ? A : null; };

// La frontera se corrió y un campo sembrado quedó del otro lado (lo anota territorySystem, kingdoms.js).
function loseFields(w, grid, root, tick) {
  const L = grid.fieldsLost; if (!L) return;
  grid.fieldsLost = null;
  for (const [key, n] of Object.entries(L)) {
    const [a, b] = key.split('>').map(Number), tv = allVillages(root).find(t => (t.id ?? 0) === a), v = allVillages(root).find(t => (t.id ?? 0) === b);
    if (!tv || !v || realmId(tv) === realmId(v) || tv.relations?.[b]?.state === 'ally') continue;
    offend(w, root, tv, v, 'field', Math.min(2, 0.4 + n * 0.1)); tally(grid, 'pierdeCampo');
    for (const t of [tv, v]) log(t, tick, `La frontera se corrió: ${factionOf(tv).name} perdió ${n === 1 ? 'una casilla sembrada, que ahora es' : `${n} casillas sembradas, que ahora son`} de ${factionOf(v).name}`);
  }
}

// Un pueblo hizo algo (una cerca, un camino, un taller) en suelo del otro y se quedó con esa tierra. Las casas y los campos que se animan
// a hacer del otro lado los cuenta encroach.js.
function loseLand(w, grid, root, tick) {
  const L = grid.landLost; if (!L) return;
  grid.landLost = null;
  for (const [key, n] of Object.entries(L)) {
    const [a, b] = key.split('>').map(Number), tv = allVillages(root).find(t => (t.id ?? 0) === a), v = allVillages(root).find(t => (t.id ?? 0) === b);
    if (!tv || !v || realmId(tv) === realmId(v)) continue;
    offend(w, root, tv, v, 'land', Math.min(1.5, 0.3 + n * 0.1)); tally(grid, 'tomaTierra');
    if (once(tv, `suelo${b}`, tick)) for (const t of [tv, v]) log(t, tick, `${factionOf(v).name} se instaló en suelo de ${factionOf(tv).name}: ese pedazo ahora es de ${factionOf(v).name}`);
  }
}

export function claimSystem(w, grid, root, rng, tick) {
  if (!root) return;
  if (tick % 100 === 0) { refreshClaims(grid, root); loseFields(w, grid, root, tick); loseLand(w, grid, root, tick); }
  if (tick % 20) return;
  const towns = allVillages(root), byId = id => towns.find(v => (v.id ?? 0) === id);
  if (tick % TPD === 0) { tidyMines(grid, root, tick); findTraces(w, root, rng, tick); }
  if (towns.length < 2) return;
  let folk = null;
  for (const e of w.query('Person', 'Brain', 'Home')) {
    const A = intruding(w, e); if (!A || A.seen) continue;
    const p = w.get(e, 'Position'), tv = byId(A.o), v = byId(w.get(e, 'Home').village ?? 0);
    if (!tv || !v || Math.hypot(A.i % grid.w + 0.5 - p.x, ((A.i / grid.w) | 0) + 0.5 - p.y) > 3 && !(BEAST.has(A.item) && realmOf(grid, claimAt(grid, Math.floor(p.y) * grid.w + Math.floor(p.x))) === realmId(tv))) continue;   // pasar no ofende a nadie: tiene que estar sacando, o andar detrás de un animal de ahí
    folk ??= [...w.query('Person', 'Brain', 'Home', 'Position')];
    let see = null, sd = 11;
    for (const o of folk) {
      if (realmOf(grid, w.get(o, 'Home').village ?? 0) !== realmId(tv) || !awake(w, o)) continue;
      const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < sd) { sd = d; see = o; }
    }
    if (see == null) continue;
    A.seen = see; tally(grid, 'loVieron');
    offend(w, root, tv, v, A.item, A.doing ? 0.15 : 1); bond(w, see, e, -0.2, false);
    floatText(w.get(see, 'Position').x, w.get(see, 'Position').y - 1, '¡Eh! ¡Eso es nuestro!', '#ffb08a', 'human');
    if (once(tv, `${realmId(v)}${A.item}`, tick)) for (const t of [tv, v]) log(t, tick, `${nameOf(w, see)} vio a ${nameOf(w, e)}, de ${factionOf(v).name}, ${A.doing ?? doing(A.item)} en tierra de ${factionOf(tv).name}`);
    // el que se anima (o el soldado que esté cerca) va a echarlo
    if (A.sea) continue;                                                   // está en un barco: desde la orilla no lo alcanzan
    const guard = folk.filter(o => (w.get(o, 'Home').village ?? 0) === (tv.id ?? 0) && awake(w, o) && lifeStage(w, o) !== 'young' && (w.has(o, 'Soldier') || (o === see && mindOf(w, o).bold > 0.4)))
      .map(o => [o, Math.hypot(w.get(o, 'Position').x - p.x, w.get(o, 'Position').y - p.y)]).filter(q => q[1] < 18).sort((a, b) => a[1] - b[1])[0]?.[0];
    if (guard != null) w.get(guard, 'Brain').expel = { who: e, until: tick + 500 };
  }
}
// A la mañana encuentran la veta picada o los tocones, y sospechan de los vecinos.
function findTraces(w, root, rng, tick) {
  for (const tv of allVillages(root)) for (const [by, items] of Object.entries(tv.traces ?? {})) {
    const v = allVillages(root).find(t => (t.id ?? 0) === +by);
    if (!v || realmId(v) === realmId(tv)) { delete tv.traces[by]; continue; }
    if (rng() < 0.5) continue;                                             // hoy nadie pasó por ahí
    const [item, n] = Object.entries(items).sort((a, b) => b[1] * (HURT[b[0]] ?? 0) - a[1] * (HURT[a[0]] ?? 0))[0];
    offend(w, root, tv, v, item, Math.min(2, 0.4 + n * 0.2)); delete tv.traces[by];
    for (const t of [tv, v]) log(t, tick, `En ${factionOf(tv).name} encontraron rastros: alguien de ${factionOf(v).name} ${DOING[item] ? `anduvo ${doing(item)} en su tierra` : `les estuvo sacando ${SOME[item]}`}`);
  }
}

// ---- echar al que vino a sacar ----
export function expelScore(ctx, e, now) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), X = b.expel;
  if (!X) return 0;
  if (now) return 0.95;
  if (tick > X.until || !w.has(X.who, 'Health') || !intruding(w, X.who)) { b.expel = null; return 0; }
  return w.get(e, 'Health').hp > w.get(e, 'Health').max * 0.5 ? 0.95 : 0;
}
export const force = (w, e) => { const h = w.get(e, 'Health'), s = w.get(e, 'Soldier'); return forceOf(w, e) * h.hp / h.max * (s ? 1.6 + s.xp / 100 : 1) * (w.has(e, 'Spear') ? 1.25 : 1) * (0.7 + mindOf(w, e).bold * 0.6); };
// Se va con las manos vacías: lo que alcanzó a sacar se lo devuelve a quien lo echó.
export function sentAway(ctx, e, o) {
  const { w, tick, grid } = ctx, b = w.get(o, 'Brain'), A = b.job?.abroad, inv = w.get(o, 'Inventory'), mine = w.get(e, 'Inventory');
  if (!A) return;
  const what = A.item === 'game' ? mainMeat(inv?.items) : A.item, J = b.job;
  if (BEAST.has(A.item) && J.prey != null && w.has(J.prey, 'Carcass')) {      // la presa queda para los del lugar
    const ov = ctx.byId?.[w.get(o, 'Home')?.village ?? 0]; if (ov?.kills) ov.kills = ov.kills.filter(k => k !== J.prey);
    if (ctx.village && !(ctx.village.kills ??= []).includes(J.prey)) ctx.village.kills.push(J.prey);
  }
  const n = Math.min(2, countOf(inv, what), mine ? Math.max(0, mine.cap - Object.values(mine.items).reduce((a, c) => a + c, 0)) : 0);
  if (n > 0) { take(inv, what, n); put(mine, what, n); }
  b.job.ok = false; b.chased = { at: tick, by: A.o }; tally(grid, 'loEchan');
}
export const grudgeText = r => { const t = Object.entries(r?.taken ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 2); return t.map(([k, n]) => `${SOME[k] ?? k} ${n} ${n === 1 ? 'vez' : 'veces'}`).join(' y '); };
export function claimText(grid, root, i) {
  const o = claimAt(grid, i); if (o < 0 || !root) return '';
  const v = allVillages(root).find(t => (t.id ?? 0) === o); return v ? factionOf(v).name : '';
}

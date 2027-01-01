// Los muertos del pueblo. Nadie se entera por arte de magia: hay que ver el cuerpo, oírlo de otro o notar que pasó un día y no volvió.
// · Al morir queda en el cuerpo quién era (Carcass.who: nombre, rango, y qué era para cada uno). A los suyos les queda en brain.loss
//   lo que todavía no saben; el duelo empieza cuando se enteran (learn).
// · El que ve el cuerpo siente algo según quién era para él, cómo murió, cuántos días lleva ahí y su carácter: pena, miedo, asco,
//   o que fue una señal del cielo (brain.saw; lo hace ai/jobs/farewell-jobs.js).
// · Enterrarlo o quemarlo es de quien se anima (careFor): por cariño, por no dejarlo a la vista o por el asco. Qué hacer lo piensa
//   cada uno (riteOf): la enfermedad, la tierra helada, la leña que hay y lo que vio hacer antes. Todo queda en Carcass.fare.
// · La despedida: van los que lo querían, y la del rey junta a todo el pueblo. Después duele un poco menos.
// Mientras alguien lo tiene envuelto, no es comida para nadie: su carne se guarda en fare.meat y vuelve si lo abandonan.
import { bereaved } from './life.js?v=898';
import { marksOf, uniTombText } from './unicorn-curse.js?v=898';
import { fameWord } from './renown.js?v=898';
import { solidAt } from './drawn-room.js';
import { coldFor } from './frost.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { dayParts } from '../core/calendar.js?v=898';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { mindOf, remember } from '../ai/mind.js';
import { hash } from '../core/rng.js';
import { childrenOf, nameOf } from './family.js';
import { FRIEND, FOE } from './social.js';
import { canPile } from './stockpile.js';
import { buildingsOf } from './townplan.js';
import { rankLabel } from './realm.js?v=898';
import { buriedSoul } from './soul.js';
import { GRAVE, giftText, theirWay } from './neander-rites.js?v=898';

const EYES = 6.5, GRIEF_DAYS = 3, FAR = 45, WOOD = 4;
// El rey o la reina, o quien manda en un pueblo sin corona: lo despide todo el pueblo. El gobernador, no.
export const heads = W => !!W.rank && W.rank !== 'gov';
export const titleOf = W => (W.rank === 'king' ? (!W.called ? (W.fem ? 'la reina ' : 'el rey ') : W.called === 'líder' ? '' : `${W.fem || /^cabeza/.test(W.called) ? 'la' : 'el'} ${W.called} `) : '');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
// Qué fue de cada uno. scare: cuánto asusta una muerte así; ill: se contagia.
const HOW = { 'nave nodriza': [0.9, 'se lo llevó la nave nodriza'], dragón: [0.95, 'se lo llevó un dragón'], lobo: [0.75, 'lo mató un lobo'], oso: [0.8, 'lo mató un oso'], zorro: [0.4, 'lo atacó un zorro'], jaguar: [0.8, 'lo mató un jaguar'], cocodrilo: [0.8, 'lo agarró un cocodrilo'], serpiente: [0.6, 'lo picó una serpiente'], cobra: [0.6, 'lo picó una cobra'], 'víbora cornuda': [0.6, 'lo picó una víbora'],
  león: [0.8, 'lo mató un león'], 'oso polar': [0.8, 'lo mató un oso polar'], jabalí: [0.7, 'lo mató un jabalí'], cerdolí: [0.7, 'lo mató un cerdolí'], alce: [0.7, 'lo mató un alce'], elefante: [0.75, 'lo mató un elefante'], boa: [0.7, 'lo mató una boa'], tiburón: [0.8, 'lo mató un tiburón'], orca: [0.8, 'lo mató una orca'], pirañas: [0.8, 'lo mataron las pirañas'],
  escorpión: [0.6, 'lo picó un escorpión'], picaduras: [0.5, 'lo mataron las picaduras'], caída: [0.6, 'se cayó de muy alto'], agotamiento: [0.35, 'murió de agotamiento'],
  ola: [0.7, 'murió en la gran ola'], guerra: [0.55, 'cayó en la guerra'], soldados: [0.55, 'cayó en la guerra'], rayo: [0.7, 'le cayó un rayo'], fuego: [0.6, 'murió en el fuego'], lava: [0.7, 'lo alcanzó la lava'], explosión: [0.7, 'murió en una explosión'], meteorito: [0.8, 'le cayó un meteorito'], terremoto: [0.6, 'murió en el terremoto'],
  enfermedad: [0.4, 'se lo llevó una enfermedad', 1], gripe: [0.4, 'se lo llevó la gripe', 1], infección: [0.4, 'se lo llevó una infección', 1], infeccion: [0.4, 'se lo llevó una infección', 1], radiación: [0.6, 'lo mató la radiación', 1],
  mutágeno: [0.75, 'no aguantó el Mutágeno'], peste: [0.7, 'se lo llevó la peste', 1], zombie: [0.85, 'se convirtió en zombie', 1],
  hambre: [0.35, 'murió de hambre'], sed: [0.35, 'murió de sed'], frío: [0.35, 'murió de frío'], calor: [0.35, 'murió de calor'], corazón: [0.2, 'le falló el corazón'], pulmones: [0.2, 'le fallaron los pulmones'], panza: [0.2, 'le falló la panza'], riñones: [0.2, 'le fallaron los riñones'], vejez: [0.05, 'murió de viejo'], edad: [0.05, 'murió de viejo'], ahogado: [0.45, 'se ahogó'], ahogada: [0.45, 'se ahogó'],
  'media vida': [0.3, 'se le apagó la media vida'], sacrificio: [0.8, 'dio su vida en el altar'],
  ejecución: [0.75, 'lo mataron por orden de quien manda'], pelea: [0.5, 'murió después de una pelea'] };
export const howText = (cause, fem) => { const t = HOW[cause]?.[1] ?? (/^una? .+ (que defendía a su cría|fuera de sí)$/.test(cause ?? '') ? `lo mató ${cause}` : 'murió'); return fem ? t.replace(/^lo /, 'la ').replace('se lo ', 'se la ').replace('viejo', 'vieja') : t; };
const KIN = new Set(['pareja', 'hijo', 'padre', 'hermano']);
const REL = { pareja: ['su pareja', 'su pareja'], hijo: ['su hijo', 'su hija'], padre: ['su padre', 'su madre'], hermano: ['su hermano', 'su hermana'], amigo: ['su amigo', 'su amiga'] };
export const relText = (rel, fem) => REL[rel]?.[fem ? 1 : 0] ?? '';

// ---- al morir (systems/death.js) ----
// Lo que queda escrito en el cuerpo, antes de que deje de ser una persona.
export function whoWas(w, e, tick) {
  const f = w.get(e, 'Family') ?? {}, ties = {};
  const kids = new Set(childrenOf(w, e));
  for (const o of w.query('Person', 'Family', 'Health')) {
    if (o === e) continue;
    const g = w.get(o, 'Family'), like = w.get(o, 'Bonds')?.of[e] ?? 0;
    const rel = o === f.partner ? 'pareja' : o === f.mother || o === f.father ? 'hijo' : kids.has(o) ? 'padre' : (f.mother != null && g.mother === f.mother) || (f.father != null && g.father === f.father) ? 'hermano' : like >= FRIEND ? 'amigo' : like <= FOE ? 'rival' : null;
    if (rel) ties[o] = [rel, Math.round(like * 100) / 100];
  }
  if (f.partner != null && w.has(f.partner, 'Family')) w.get(f.partner, 'Family').partner = null;
  const name = nameOf(w, e), rank = w.get(e, 'Leader')?.rank ?? null, called = rank === 'king' ? rankLabel(w, e) : undefined, fem = w.get(e, 'Sex')?.sex === 'F';
  const s = w.get(e, 'Brain')?.struck, by = s && tick - s.at < 400 && w.has(s.by, 'Person') && townOf(w, s.by) !== townOf(w, e) ? s.by : null, why = / (una? .+)$/.exec(/^lo (mató|atacó|agarró|picó) una? /.test(HOW[w.get(e, 'Health')?.cause]?.[1] ?? '') ? HOW[w.get(e, 'Health').cause][1] : '')?.[1];
  const hand = by != null ? { killer: { by, name: nameOf(w, by), town: townOf(w, by), race: w.get(by, 'Person').race ?? null } } : why ? { beast: why } : {};   // quién fue, para el que lo quería (world/life.js)
  for (const [o, [rel, v]] of Object.entries(ties)) { const b = rel !== 'rival' && w.get(+o, 'Brain'); if (b) (b.loss ??= []).push({ e, of: name, rel, v, at: tick, fem, ...hand }); }
  return { name, rank, called, fem, town: townOf(w, e), at: tick, ties, fame: fameWord(w, e) ?? undefined, marks: marksOf(w.get(e, 'Brain'), w.get(e, 'Person')) ?? undefined, young: lifeStage(w, e) === 'young', ...(w.get(e, 'Person').race && { race: w.get(e, 'Person').race, tone: w.get(e, 'Person').tone }) };
}
// Se entera: ahí empieza el duelo.
function learn(w, e, L, tick, how) {
  const b = w.get(e, 'Brain'), m = w.get(e, 'Mood');
  b.loss = b.loss.filter(x => x !== L); if (!b.loss.length) b.loss = undefined; bereaved(w, e, L, tick);
  if (KIN.has(L.rel)) { w.add(e, 'Grief', { of: L.of, rel: L.rel, until: tick + GRIEF_DAYS * TPD, how }); if (m) m.stress = Math.min(0.95, m.stress + 0.12); }
  else if (m) { m.stress = Math.min(0.95, m.stress + 0.25 * (L.v || 0.4)); m.lostFriend = L.e; m.lostName = L.of; m.lostSince = tick; }
}
const knows = (b, dead) => !!b.dead?.includes(dead);
export function tell(w, e, dead, tick, how) {
  const b = w.get(e, 'Brain');
  if (!b || knows(b, dead)) return false;
  (b.dead ??= []).push(dead); if (b.dead.length > 8) b.dead.shift();
  const L = b.loss?.find(x => x.e === dead); if (L) learn(w, e, L, tick, how);
  return true;
}

// ---- lo que siente al verlo ----
export const rotOf = (c, tick) => Math.max(0, Math.min(1, 1 - (c.rotAt - tick) / (3 * TPD)));
export function feelAt(w, e, c, tick) {
  const W = c.who, m = mindOf(w, e), [rel, like] = W.ties[e] ?? [null, 0], F = HOW[c.cause] ?? [0.3], mine = W.town === townOf(w, e), eaten = 1 - (c.fare?.meat ?? c.meat) / Math.max(1, c.m0 ?? 40);
  const kin = KIN.has(rel), S = {
    pena: rel === 'rival' ? 0 : (kin ? 1.2 : rel === 'amigo' ? 0.55 + 0.5 * like : heads(W) && mine ? 0.6 : mine ? 0.3 : 0.1) + 0.25 * m.social + (W.young ? 0.15 : 0),
    miedo: F[0] * (1.35 - 0.8 * m.bold) + 0.25 * m.nervous - (kin ? 0.5 : 0),
    asco: (c.wrap ? 0 : rotOf(c, tick) * 0.8 + Math.max(0, eaten) * 0.5) + 0.2 * m.nervous - (kin ? 0.7 : 0),
    señal: c.cause === 'rayo' && !kin ? 0.35 + 0.45 * m.curious + 0.35 * hash(e, 5, 91) - 0.2 * m.nervous : 0,
  };
  const k = Object.keys(S).reduce((a, x) => (S[x] > S[a] ? x : a));
  return { k: S[k] < 0.45 ? 'nada' : k, s: Math.min(1, S[k]), rel };
}
function sees(w, grid, e, dead, c, tick) {
  const b = w.get(e, 'Brain'), W = c.who, f = feelAt(w, e, c, tick), m = w.get(e, 'Mood'), p = w.get(dead, 'Position');
  tell(w, e, dead, tick, 'lo vio');
  b.saw = { e: dead, k: f.k, rel: f.rel, name: W.name, fem: W.fem, cause: c.cause, at: tick, s: Math.round(f.s * 100) / 100 };
  if (m && f.k !== 'nada') m.stress = Math.min(0.95, m.stress + 0.1 * f.s);
  if (f.k === 'miedo') remember(b, 'danger', p.x, p.y, tick, 0.6 * f.s, c.cause);
  b.nextThink = Math.min(b.nextThink ?? tick, tick + 3);
  const E = (grid.eth ??= {}); E['duelo_' + f.k] = (E['duelo_' + f.k] ?? 0) + 1;
}

// ---- cada 10 pasos ----
export const bodies = (w, grid) => (grid.dead ?? []).filter(e => w.has(e, 'Carcass'));
export function farewellSystem(w, grid, towns, tick) {
  if (tick % 10) return;
  grid.dead = [];
  for (const e of w.query('Carcass', 'Position')) if (w.get(e, 'Carcass').who) grid.dead.push(e);
  const ppl = tick % 20 && !grid.dead.length ? [] : [...w.query('Person', 'Brain', 'Position', 'Health')].filter(e => { const b = w.get(e, 'Brain'); return !b.asleep; });
  for (const dead of grid.dead) {
    const c = w.get(dead, 'Carcass'), p = w.get(dead, 'Position'), f = c.fare, near = c.hid > 0.6 ? 2 : EYES;
    for (const e of ppl) if (!knows(w.get(e, 'Brain'), dead) || !(c.who.seen?.[e])) {
      if (w.get(e, 'Brain').inside || dist(w.get(e, 'Position'), p) > near) continue;
      (c.who.seen ??= {})[e] = 1; if (!c.wrap) sees(w, grid, e, dead, c, tick); else tell(w, e, dead, tick, 'vio cómo lo llevaban');
    }
    if (!f) continue;
    if (f.by != null && w.get(f.by, 'Brain')?.job?.type !== 'Bury') f.by = null;
    if (f.by != null) { f.last = tick; c.rotAt = Math.max(c.rotAt, tick + TPD / 2); }
    else if (f.meat != null && tick - f.last > 1800) { c.meat = f.meat; f.meat = null; f.open = false; }   // lo dejaron: vuelve a estar a merced de los animales
    f.help = (f.help ?? []).filter(h => w.get(h, 'Brain')?.job?.type === 'Bury');
  }
  if (tick % 20) return;
  // Las noticias van de boca en boca: el que sabe se lo cuenta al que tiene al lado. Y al que espera, un día sin verlo le alcanza.
  for (const e of ppl) {
    const b = w.get(e, 'Brain'); if (!b.loss) continue;
    for (const L of [...b.loss]) {
      if (tick - L.at > TPD) { tell(w, e, L.e, tick, 'no volvió más'); continue; }
      const p = w.get(e, 'Position'), who = ppl.find(o => o !== e && knows(w.get(o, 'Brain'), L.e) && dist(w.get(o, 'Position'), p) < 3);
      if (who != null) { tell(w, e, L.e, tick, `se lo contó ${nameOf(w, who)}`); b.told = { by: who, of: L.of, at: tick }; }
    }
  }
}

// ---- ¿quién se ocupa? ----
export const fareOf = (w, dead) => w.get(dead, 'Carcass')?.fare ?? null;
const same = (w, grid, e, W) => { const R = grid.terrRealm ?? [], t = townOf(w, e); return t === W.town || (R[t] ?? t) === (R[W.town] ?? W.town); };
// Cuántas ganas tiene de ocuparse de ese cuerpo: el cariño y el pudor contra el miedo de que siga ahí lo que lo mató.
export function willOf(ctx, e, dead, tick) {
  const { w, grid } = ctx, c = w.get(dead, 'Carcass'), W = c.who, m = mindOf(w, e), [rel, like] = W.ties[e] ?? [null, 0], v = ctx.village, p = w.get(dead, 'Position'), mine = same(w, grid, e, W);
  const love = rel === 'rival' ? 0.05 : KIN.has(rel) ? 0.95 : rel === 'amigo' ? 0.6 + 0.4 * like : mine ? 0.3 + 0.3 * m.social + (heads(W) ? 0.35 : 0) : 0.12 + 0.25 * m.social;
  const home = v?.center && Math.hypot(p.x - v.center[0], p.y - v.center[1]) < 18 ? 0.12 + 0.3 * rotOf(c, tick) : 0;   // no se puede dejar eso ahí
  const fear = tick - W.at < 0.12 * TPD ? (HOW[c.cause]?.[0] ?? 0.3) * (0.8 - 0.7 * m.bold) : 0;
  return love + home - fear - (tick - W.at < 200 && KIN.has(rel) ? 0.6 : 0);   // primero lo llora
}
export function buryScore(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, L = grid.dead;
  if (!L?.length || lifeStage(w, e) === 'young' || w.has(e, 'Sick') || ctx.village?.evac) return 0;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), job = b.job;
  if (o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || o.Defend > 0 || o.Rescue > 0) return 0;
  if (job?.type === 'Bury') return n.hunger < 0.12 || (n.thirst ?? 1) < 0.1 || n.energy < 0.06 ? 0 : 1.35;
  if (n.hunger < 0.35 || (n.thirst ?? 1) < 0.3 || n.energy < 0.3 || hp.hp < hp.max * 0.5 || clock.hour < 6 || clock.hour > 15 || tick < (b.buryAt ?? 0)) return 0;
  const p = w.get(e, 'Position');
  let best = null, bs = 0.52;
  for (const dead of L) {
    const c = w.get(dead, 'Carcass'); if (!c || !knows(b, dead) || c.how === 'water' || dist(w.get(dead, 'Position'), p) > FAR) continue;
    const f = c.fare; if (f && (f.over || (f.by != null && ((f.help?.length ?? 0) >= 1 || f.phase !== 'carry' && f.phase !== 'go')))) continue;
    if (!grid.terrainPassable(Math.floor(w.get(dead, 'Position').x), Math.floor(w.get(dead, 'Position').y))) continue;
    const s = willOf(ctx, e, dead, tick); if (s > bs) { bs = s; best = dead; }
  }
  b.bury = best;
  return best == null ? 0 : Math.min(1.25, 0.5 + bs * 0.7);
}
// Enterrar o quemar: lo decide el que se ocupa.
export function riteOf(ctx, e, c) {
  if (theirWay(ctx.w, e)) return { kind: 'bury', why: 'así despiden ellos a los suyos', nea: 1 };
  const { w, grid, village: v } = ctx, wood = v?.storage != null ? countOf(w.get(v.storage, 'Inventory'), 'wood') : 0, seen = w.get(e, 'Brain').rites ?? { bury: 0, burn: 0 };
  const wet = grid.weather === 'rain' || grid.weather === 'snow';
  let s = 0.15 + 0.3 * hash(e, 11, 53) + Math.max(-0.25, Math.min(0.25, (seen.burn - seen.bury) * 0.1)), why = 'es lo que siempre vio hacer';
  if (HOW[c.cause]?.[2]) { s += 0.45; why = 'para que no se contagie nadie'; }
  else if (coldFor(w, grid, e)) { s += 0.3; why = 'la tierra está helada y no se puede cavar'; }
  if (heads(c.who)) s -= 0.15;
  return wood >= WOOD && !wet && s > 0.6 ? { kind: 'burn', why } : { kind: 'bury', why: HOW[c.cause]?.[2] || coldFor(w, grid, e) ? (wet ? 'con esta agua no prende el fuego' : wood < WOOD ? 'falta leña para una pira' : 'quiere tener dónde ir a visitarlo') : 'quiere tener dónde ir a visitarlo' };
}
// Dónde: todos juntos, en un lugar tranquilo a la salida del pueblo. El que murió lejos queda cerca de donde cayó.
export function graveSite(ctx, dead, here = false) {
  const { w, grid, village: v } = ctx, p = w.get(dead, 'Position'), W = w.get(dead, 'Carcass').who, king = heads(W), px = Math.floor(p.x), py = Math.floor(p.y);
  const free = (x, y) => canPile(grid, x, y) && !grid.tree[y * grid.w + x] && !grid.bush?.[y * grid.w + x] && !grid.road?.[y * grid.w + x] && !grid.street?.[y * grid.w + x];
  const good = (x, y, near) => {
    const R = king ? 2 : 1; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (!grid.inside(x + a, y + b) || solidAt(grid, (y + b) * grid.w + x + a)) return false;   // que la lápida no se encime con una piedra o un árbol
    for (let a = king ? -1 : 0; a <= (king ? 1 : 0); a++) { const i = (y - 1) * grid.w + x + a; if (grid.farm[i] || grid.plan[i] || grid.built[i]) return false; }   // la lápida sube hasta la casilla de atrás
    if (!free(x, y) || !free(x, y + 1) || (king && (!free(x - 1, y) || !free(x + 1, y)))) return false;
    for (const g of near) if (Math.abs(g[0] - x) < 2 + (king ? 1 : 0) && Math.abs(g[1] - y) < 2 + (king ? 1 : 0)) return false;
    for (const l of [grid.burrows, grid.bearDens, grid.caves]) for (const o of l ?? []) if (Math.hypot(o.x - x, o.y - y) < 4) return false;
    return true;
  };
  const tombs = []; for (const t of w.query('Structure', 'Position')) if (w.get(t, 'Structure').kind === 'memorial') { const q = w.get(t, 'Position'); tombs.push([Math.floor(q.x), Math.floor(q.y)]); }
  for (const o of bodies(w, grid)) if (o !== dead && fareOf(w, o)?.site) tombs.push(fareOf(w, o).site);
  const c = v?.center;
  if (!here && c && Math.hypot(px - c[0], py - c[1]) < FAR) {
    const built = buildingsOf(grid, v), Y = v.graves, base = Y ?? null, nea = W.race === 'neander' && v.race === 'neander', from = nea ? GRAVE.near : 9, apart = nea ? GRAVE.apart : 5;   // los neandertales, cerca de donde viven (neander-rites.js)
    const rock = nea ? (grid.caves ?? []).filter(q => Math.hypot(q.x - c[0], q.y - c[1]) < 22).sort((a, b) => Math.hypot(a.x - c[0], a.y - c[1]) - Math.hypot(b.x - c[0], b.y - c[1]))[0] : null;   // y al pie de la cueva, si hay una
    let best = null, bs = Infinity;
    for (let dy = -26; dy <= 26; dy++) for (let dx = -26; dx <= 26; dx++) {
      const x = c[0] + dx, y = c[1] + dy, d = Math.hypot(dx, dy);
      if (d < from || d > 26 || (base && Math.hypot(base[0] - x, base[1] - y) > 9) || !good(x, y, tombs)) continue;
      const town = built.reduce((m, b) => Math.min(m, Math.max(Math.abs(b[0] - x), Math.abs(b[1] - y))), 99); if (town < apart) continue;
      let s = base ? Math.hypot(base[0] - x, base[1] - y) + ((x - base[0]) % 2 ? 1.5 : 0) + ((y - base[1]) % 2 ? 2 : 0) : rock ? Math.hypot(rock.x - x, rock.y + 4 - y) : Math.abs(d - (nea ? 7 : 14)) + Math.abs(town - (nea ? 4 : 7)) * 0.6 + Math.hypot(px - x, py - y) * 0.1;
      if (!base) for (let b = -4; b <= 4; b += 2) for (let a = -4; a <= 4; a += 2) if (!grid.inside(x + a, y + b) || !free(x + a, y + b)) s += 0.5;   // con lugar para los que vengan
      if ((grid.terr?.[y * grid.w + x] ?? v.id ?? 0) !== (v.id ?? 0)) s += 12;
      if (s < bs) { bs = s; best = [x, y]; }
    }
    if (best) { v.graves ??= best; return best; }
  }
  for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && good(px + dx, py + dy, tombs)) return [px + dx, py + dy];
  return null;
}
export const PYRE_WOOD = WOOD;

// ---- la despedida ----
// ¿Va? La familia y los amigos siempre; al rey, todo su pueblo; los demás, según lo sociable que sea cada uno.
function goes(w, grid, e, c) {
  const W = c.who, rel = W.ties[e]?.[0]; if (rel === 'rival') return 0;
  if (KIN.has(rel)) return 1.3; if (rel === 'amigo') return 1.1;
  if (!same(w, grid, e, W)) return 0;
  return heads(W) ? 1.05 : mindOf(w, e).social > 0.55 ? 0.65 : 0;
}
export function farewellScore(ctx, e, o) {
  const { w, grid } = ctx, L = grid.dead;
  if (!L?.length || o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || o.Defend > 0 || ctx.village?.evac || (w.get(e, 'Sick')?.severity ?? 0) > 0.3) return 0;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), p = w.get(e, 'Position');
  if (b.job?.type === 'Farewell') return n.hunger < 0.1 || (n.thirst ?? 1) < 0.08 ? 0 : 1.4;
  if (n.hunger < 0.2 || (n.thirst ?? 1) < 0.15 || n.energy < 0.12) return 0;
  for (const dead of L) {
    const c = w.get(dead, 'Carcass'), f = c?.fare; if (!f?.open || f.by === e || !knows(b, dead) || dist(w.get(dead, 'Position'), p) > (heads(c.who) ? 60 : 32)) continue;
    const s = goes(w, grid, e, c); if (s) { b.farewell = dead; return s; }
  }
  return 0;
}
// Avisan: por el rey, a todo el pueblo; por los demás, a los que están cerca (los otros se enteran de boca en boca).
export function callAll(ctx, dead) {
  const { w, grid, tick } = ctx, c = w.get(dead, 'Carcass'), W = c.who, p = w.get(dead, 'Position'); let n = 0;
  for (const e of w.query('Person', 'Brain', 'Position', 'Health')) {
    if (e === c.fare.by || w.get(e, 'Brain').asleep || !same(w, grid, e, W) || dist(w.get(e, 'Position'), p) > (heads(W) ? 60 : 18)) continue;
    tell(w, e, dead, tick, 'los llamaron a despedirlo'); if (goes(w, grid, e, c) >= 1) n++;
  }
  return n;
}
// Después de la despedida duele menos. rite: lo que vio hacer, para cuando le toque a él.
export function comforted(w, e, c, tick) {
  const b = w.get(e, 'Brain'), g = w.get(e, 'Grief'), m = w.get(e, 'Mood'), W = c.who;
  const R = (b.rites ??= { bury: 0, burn: 0 }); R[c.fare.kind] = Math.min(9, R[c.fare.kind] + 1);
  if (g && g.of === W.name) { g.until = Math.max(tick + TPD / 4, g.until - TPD); g.bye = true; }
  if (m) m.stress = Math.max(0, m.stress - (W.ties[e] ? 0.2 : 0.06));
  if (m && m.lostName === W.name) m.lostSince = (m.lostSince ?? tick) - TPD;
}
export function makeTomb(ctx, dead) {
  const { w, grid, tick, village: v } = ctx, c = w.get(dead, 'Carcass'), W = c.who, f = c.fare, [x, y] = f.site, m = w.create(), day = Math.floor(tick / TPD) + 1;
  w.add(m, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(m, 'Structure', { kind: 'memorial', name: `Tumba de ${W.name}`, of: W.name, cause: c.cause, day, rite: f.kind, rank: W.rank, fem: W.fem, went: f.went ?? 1, by: f.lead, village: W.town, owners: [], beds: 0, who: W, soul: buriedSoul(w, dead), ...(f.nea && { nea: 1, ...(f.gifts?.length && { gifts: f.gifts }) }) });
  grid.blocked[y * grid.w + x] = 1; grid.buildVersion++;
  const other = (f.went ?? 1) - 1, name = `${titleOf(W)}${W.name}`, how = howText(c.cause, W.fem);
  const t = `${how.startsWith('l') || how.startsWith('se l') ? `A ${name}`.replace('A el ', 'Al ') : name.replace(/^./, k => k.toUpperCase())} ${how}. ${f.lead}${other ? ` y ${other === 1 ? 'otro' : `otros ${other}`}` : ''} lo ${f.kind === 'burn' ? (other ? 'despidieron en una pira' : 'despidió en una pira') : other ? 'enterraron' : 'enterró'}`;
  if (v) { (v.log ??= []).push({ day, text: W.fem ? t.replace(/ lo (despid|enterr)/, ' la $1') : t }); if (v.log.length > 30) v.log.shift(); }
  w.destroy(dead);
  const E = (grid.eth ??= {}); E['tumba_' + f.kind] = (E['tumba_' + f.kind] ?? 0) + 1;
  return m;
}
<<<<<<< HEAD
export const tombText = st => { if (st.beast) return uniTombText(st); const fem = st.fem, how = howText(st.cause, fem); return `Acá ${st.rite === 'burn' ? 'están las cenizas de' : 'descansa'} ${titleOf(st)}${st.of}${st.who?.fame ? `, ${st.who.fame}` : ''}: ${how} el día ${dayParts(st.day).day} del año ${dayParts(st.day).year}. ${st.went > 1 ? `Vinieron ${st.went} a despedirl${fem ? 'a' : 'o'}` : st.by ? `L${fem ? 'a' : 'o'} despidió ${st.by}` : `L${fem ? 'a' : 'o'} recuerda su pueblo`}, y los suyos vuelven a visitarl${fem ? 'a' : 'o'}.`; };
=======
export const tombText = st => { const fem = st.fem, how = howText(st.cause, fem), nea = st.nea ? ` Está acostad${fem ? 'a' : 'o'} de lado, con las piernas encogidas, como quien duerme.${st.gifts?.length ? ` ${giftText(st.gifts)}.` : ''}` : ''; return `Acá ${st.rite === 'burn' ? 'están las cenizas de' : 'descansa'} ${titleOf(st)}${st.of}${st.who?.fame ? `, ${st.who.fame}` : ''}: ${how} el día ${dayParts(st.day).day} del año ${dayParts(st.day).year}.${nea} ${st.went > 1 ? `Vinieron ${st.went} a despedirl${fem ? 'a' : 'o'}` : st.by ? `L${fem ? 'a' : 'o'} despidió ${st.by}` : `L${fem ? 'a' : 'o'} recuerda su pueblo`}, y los suyos vuelven a visitarl${fem ? 'a' : 'o'}.`; };
>>>>>>> origin/main

// ---- en palabras ----
export function farewellThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job?.type, s = b.saw, fem = w.get(e, 'Sex')?.sex === 'F', who = s?.name;
  if (j === 'SeeDead' && s) return { pena: KIN.has(s.rel) ? `¡${who}! No, no... ${who}...` : `Pobre ${who}. ${s.rel === 'amigo' ? 'Lo voy a extrañar.' : 'No merecía terminar así.'}`, miedo: s.cause === 'rayo' ? `El cielo ${s.fem ? 'la' : 'lo'} mató. ¿Y si ahora me toca a mí?` : 'Lo que le hizo eso puede seguir cerca. Yo me voy.', asco: 'Uf, qué olor... no puedo ni mirarlo.', señal: 'Un rayo no cae porque sí. Es una señal.', nada: s.rel === 'rival' ? `${who}... No voy a decir que lo lamento.` : 'Está muerto.' }[s.k];
  if (j === 'Bury') { const f = fareOf(w, b.job.dead); return !f ? 'No lo voy a dejar ahí tirado.' : f.by !== e ? 'Entre dos pesa menos.' : f.phase === 'go' ? 'No lo voy a dejar ahí tirado, para que se lo coman.' : f.phase === 'wrap' ? (f.nea ? 'De lado, con las piernas juntas. Así dormía.' : 'Lo envuelvo con cuidado.') : f.phase === 'carry' ? 'Vamos, te llevo a un lugar tranquilo.' : f.phase === 'dig' ? (f.kind === 'burn' ? 'Leña seca abajo y la más gruesa arriba.' : 'Bien hondo, para que no lo saquen los animales.') : f.phase === 'call' ? 'Esperemos a los demás.' : 'Adiós.'; }
  if (j === 'Farewell') return w.has(e, 'Grief') ? 'Adiós. Nunca te voy a olvidar.' : 'Vine a despedirme.';
  if (b.told && tick - b.told.at < 200) return `${w.has(b.told.by, 'Person') ? nameOf(w, b.told.by) : 'Alguien'} me dijo que murió ${b.told.of}. No lo puedo creer.`;
  if (s && tick - s.at < 900 && s.k !== 'nada') return { pena: `Vi a ${who}, muert${s.fem ? 'a' : 'o'}. No me lo saco de la cabeza.`, miedo: `Lo que le pasó a ${who} nos puede pasar a todos.`, asco: 'Todavía tengo ese olor en la nariz.', señal: 'Ese rayo quiso decirnos algo.' }[s.k];
  return '';
}

// La enfermedad zombie (pestaña Divinidad): quien juega infecta a uno, y de ahí en más pasa de mordida en mordida. Nunca aparece por su cuenta.
// Vale para todos los seres, grandes y chicos: la gente, los animales, las criaturas y los insectos. Los chicos de la gente, no: a ellos no los toca nadie.
// Copiada de tres de verdad: la rabia (va en la mordida, tarda en notarse y vuelve furioso), la enfermedad del «ciervo zombie» (CDC, Chronic Wasting
// Disease: camina a los tropezones, babea y pierde el miedo) y el hongo que le maneja el cuerpo a la hormiga (Ophiocordyceps).
//   1. Infectado (zv): sigue siendo él y todavía se puede salvar. Alguno le gana solo, y a la gente la ayuda mucho un sanador.
//   2. Se desploma y se levanta zombie (mad.z): es el mismo cuerpo, sin miedo, sin hambre ni sueño. Camina lento hacia el que tenga más cerca y lo muerde.
//      Al que deja sin fuerzas no lo mata: se levanta zombie. Después de contagiar a uno se queda un rato quieto.
//   3. No se pudre: anda hasta que lo matan, lo queman o lo cura el Antídoto. Un brote puede terminar con toda la isla, y está bien (29 dic: «esa es la gracia»).
// La persona que se convierte deja de ser del pueblo: su nombre, su casa y sus cosas quedan guardados en mad.was, y vuelven si la curan (el Antídoto) o
// la reviven después de muerta. El que se salva queda inmune (zimm).
// zv y mad viven en el Brain de los grandes y en la misma criatura si es chica. grid.zombies lleva la cuenta del brote y se guarda.
// La tarea de los grandes está en ai/jobs/zombie-jobs.js; los chicos e insectos se mueven acá (undeadStep, desde frenzyStep).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { strike, hurtMax, standsUp } from '../ai/temper.js';
import { hurtF } from '../ai/fight.js';
import { remember } from '../ai/mind.js';
import { FEET } from './solid.js';
import { die, hasMind } from './critter-mind.js';
import { alive, around, at, begin, GO, halfX, hooks, isBug, keyOf, move, stuck, within } from './frenzy.js';
import { madAbout } from './mad.js';
import { dragonYield } from './dragon.js?v=939';
import { NO_ERRANDS, restBrain } from './soul.js';
import { wetAt } from './anywhere.js';
import { tell, whoWas } from './farewell.js';
import { kinBack } from './revive.js';
import { nameOf } from './family.js';
import { luckOf, noCure } from './luck.js';
import { wound } from './bite-wound.js';
import { dropTox } from './mutagen-sick.js?v=939';

// Cómo anda cada uno. El dragón zombie no caza ni vuelve a su guarida: vuela bajo y a los tumbos hasta el vivo más cerca, se le planta al lado y lo muerde.
const DRAKE = { air: ['home', 0.11] }, wayOf = k => k === 'dragon' ? DRAKE : GO[k];
const STEP = 20, NEVER = 1e12, DOWN = 60;                                  // DOWN: cuánto queda tirado antes de levantarse
const isE = x => typeof x === 'number';
const holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x);
const idOf = (w, x) => (isE(x) ? w.get(x, 'Species')?.id : x.k);
const isP = (w, x) => isE(x) && w.has(x, 'Person');
export const zombieOf = b => (b?.mad?.z ? b.mad : null);
export const infectedOf = b => b?.zv ?? null;
export const zombieB = (w, x) => zombieOf(holder(w, x));
// A los chicos de la gente no los toca. El que está por nacer o el pez que salta (un dibujo) tampoco.
export const canTurn = (w, x) => (isE(x) ? !(isP(w, x) && lifeStage(w, x) === 'young') && w.has(x, 'Health') && !w.has(x, 'Carcass') : !!x && !x.gone && hasMind(x) && x.k !== 'stranded');
const books = (grid, tick) => (grid.zombies ??= { at: tick, got: 0, turned: 0, cured: 0, dead: 0, people: 0, top: 0, said: 0 });

// ---- infectar ----
// Devuelve 'ok', 'ya' (ya la tiene), 'zombie', 'inmune' o 'nada'. sure: lo mandó quien juega.
export function infectZ(w, grid, x, tick, sure = false) {
  const b = holder(w, x); if (!b || !canTurn(w, x)) return isP(w, x) ? 'chico' : 'nada';
  if (b.mad?.z) return 'zombie'; if (b.zv) return 'ya'; if (b.zimm) return 'inmune';
  const k = keyOf(x), luck = isE(x) ? luckOf(w, x) : x.luck ?? 0;
  if (!sure && hash(k, 5, 931) < 0.25 + 0.15 * luck) { b.zimm = 1; return 'inmune'; }
  const len = (sure ? 0.08 + 0.04 * hash(k, tick, 932) : 0.12 + 0.18 * hash(k, tick, 932)) * (!isE(x) && isBug(x) ? 0.6 : 1);
  b.zv = { at: tick, end: tick + Math.round(len * TPD), sev: sure ? 0.3 : 0.05, from: sure ? 0.3 : 0.05, cared: 0 };
  if (isP(w, x) && !w.has(x, 'Sick')) w.add(x, 'Sick', { kind: 'zombie', severity: b.zv.sev, since: tick, treatedUntil: 0, doctor: null });
  const Z = books(grid, tick); Z.got++; if (isP(w, x)) Z.people++;
  return 'ok';
}
// Lo de la pestaña Divinidad. o: { e }, { c } o { b }, como en la mano.
export function zombify(w, grid, o, tick) {
  const x = o?.e ?? o?.c ?? o?.b; if (x == null) return 'nada';
  const r = infectZ(w, grid, x, tick, true);
  if (r === 'ok') { const p = at(w, x); burst(p.x, p.y - 0.4 - (p.z ?? 0), 'rot'); burst(p.x, p.y - 0.2 - (p.z ?? 0), 'rot'); }
  return r;
}

// ---- convertirse ----
const STAYS = new Set(['Position', 'Species', 'Sex', 'Genes', 'Health', 'Needs', 'Brain', 'Age', 'Mover', 'Family', 'Critter', 'Vital', 'Toll']);
const busy = (w, e, b) => b.canoe != null || b.over || b.nb || b.job?.aboard || w.get(e, 'Mover')?.aloft || w.get(e, 'Mover')?.washed;
export function turn(w, grid, x, tick) {
  const b = holder(w, x), k = keyOf(x);
  if (b.tox && !(isE(x) && busy(w, x, b))) dropTox(w, x, b);                // el veneno del Mutágeno ya no le hace nada
  const M = { at: tick, until: NEVER, style: 'zombie', z: 1, rise: tick + DOWN, n: 0, hits: 0, foe: null, last: null, next: tick + DOWN + 20, chase: 0, over: null };
  if (isE(x)) {
    if (busy(w, x, b)) return false;
    const H = w.get(x, 'Health'), m = w.get(x, 'Mover'), p = w.get(x, 'Position'), human = w.has(x, 'Person'), has = {};
    const who = human ? whoWas(w, x, tick) : null, home = w.get(x, 'Home');
    if (home?.hut != null && w.has(home.hut, 'Structure')) { const s = w.get(home.hut, 'Structure'); s.owners = s.owners.filter(o => o !== x); }   // libera su cama
    if (w.get(x, 'Sick')?.kind === 'zombie') w.remove(x, 'Sick');
    for (const [c, m] of w.stores) if (m.has(x) && !STAYS.has(c)) has[c] = m.get(x);
    for (const c in has) w.remove(x, c);
    M.was = { has, who, human }; if (human && home) M.home = [p.x, p.y, home.village ?? 0];
    Object.assign(b, restBrain(b), NO_ERRANDS, { mad: M, asleep: true, label: 'Se desplomó', perched: null, buried: null, whisp: null, ease: undefined, zv: undefined });
    H.hp = Math.max(H.hp, H.max * 0.7); H.venom = 0; m.path.length = 0; m.run = m.sneak = m.crawl = false; m.gates = false;   // no sabe abrir una puerta
  } else {
    if (stuck(x) || x.aloft || x.washed || x.away) return false;
    x.mad = M; x.zv = undefined; x.ease = undefined; x.whisp = null; x.vh = Math.max(x.vh ?? 1, 0.7); if (x.layAt !== undefined || isBug(x)) x.layAt = NEVER;
    if (x.k === 'dragon') { dragonYield(w, grid, x); x.flameAt = x.meal = x.grudge = null; }   // abre las garras
    if (wayOf(x.k)) begin(x, M);
  }
  const q = at(w, x); burst(q.x, q.y - 0.2 - (q.z ?? 0), 'rot');
  books(grid, tick).turned++; madAbout(tick);
  return true;
}

// ---- inmunizar ---- (Inmunidad, en Divinidad) Un toque lo hace inmune y otro se lo saca. No lo salva de que lo lastimen.
export function immunize(w, grid, o, tick) {
  const x = o?.e ?? o?.c ?? o?.b, b = x != null && holder(w, x); if (!b || isE(x) && w.has(x, 'Carcass') || !isE(x) && !hasMind(x)) return 'nada';
  if (b.mad?.z) return 'zombie';
  if (b.zimm) { b.zimm = undefined; return 'libre'; }
  const had = !!b.zv; if (had) { b.zv = undefined; if (isE(x) && w.get(x, 'Sick')?.kind === 'zombie') w.remove(x, 'Sick'); if (grid.zombies) grid.zombies.cured++; }
  b.zimm = 1; return had ? 'curado' : 'ok';
}

// ---- curar ---- (el Antídoto; también la usa quien lo revive)
export function cureZ(w, grid, root, o, tick) {
  const x = o?.e ?? o?.c ?? o?.b, b = x != null && holder(w, x), M = zombieOf(b); if (!b || !(M || b.zv)) return false;
  const Z = books(grid, tick); Z.cured++; b.zimm = 1;
  if (b.zv) { b.zv = undefined; if (isE(x) && w.get(x, 'Sick')?.kind === 'zombie') w.remove(x, 'Sick'); if (!M) return true; }
  if (!isE(x)) { M.z = 0; M.zed = 1; M.over = M.until = tick; M.foe = null; if (x.k === 'dragon') { M.o = null; x.s = 'home'; x.t = 0; } if (x.layAt === NEVER) x.layAt = tick + TPD; for (const k of ['vf', 've', 'vw']) x[k] = Math.max(0.6, x[k] ?? 0.6); return true; }   // y vuelve adonde estaba (comeHome, en frenzy.js)
  const H = w.get(x, 'Health'), n = w.get(x, 'Needs'), m = w.get(x, 'Mover'); b.mad = undefined; b.job = null; b.asleep = false; b.nextThink = tick; m.gates = undefined; m.path.length = 0;
  for (const [k, v] of Object.entries(M.was?.has ?? {})) if (!w.has(x, k)) w.add(x, k, v);
  H.hp = Math.max(H.hp, H.max * 0.5); for (const k in n) if (typeof n[k] === 'number' && n[k] < 0.6) n[k] = 0.6;
  if (M.was?.human) { w.remove(x, 'Vital'); forgetLoss(w, x, nameOf(w, x)); kinBack(w, grid, root, x); }
  return true;
}
// Los que ya lo lloraban ven que está vivo.
export function forgetLoss(w, e, name) {
  for (const o of w.query('Person', 'Brain')) { const b = w.get(o, 'Brain'); if (b.dead?.includes(e)) b.dead = b.dead.filter(q => q !== e); if (w.get(o, 'Grief')?.of === name) w.remove(o, 'Grief'); }
}

// ---- a quién va ---- El vivo más cerca, y mejor si se mueve. Entre ellos no se tocan, y al que ya infectaron lo dejan.
// Al inmune no lo distinguen: también lo atacan.
const LAND = { dry: true };
const ROOTED = new Set(['coral', 'clam', 'urchin']);                      // los que viven fijos: ni los ven (29 dic)
const horde = { w: null, at: -1e9, list: [] };                             // dónde hay uno persiguiendo a alguien: los otros van para ahí
export function pickLiving(w, grid, x, tick, far, K = LAND) {
  const M = holder(w, x).mad, p = at(w, x), me = keyOf(x), big = halfX(w, x), bug = !isE(x) && isBug(x); let best = null, bs = Infinity;
  for (const o of around(w, grid, tick)) {
    const dx = o.p.x - p.x, dy = o.p.y - p.y; if (dx > far || dx < -far || dy > far || dy < -far || o.k === me) continue;
    if (o.bug && !bug && big > 0.3) continue;                              // a un bicho ni lo ve
    const d = Math.hypot(dx, dy); if (d > far || (M.shun?.[o.k] ?? 0) > tick || !alive(w, o.x)) continue;
    const H = holder(w, o.x); if (H.mad?.z || H.zv || ROOTED.has(o.id) || !within(grid, K, o)) continue;
    const s = d + (o.k === M.last ? 3 : 0) + (o.go ? -2 : 0) + (o.bug && !bug ? 4 : 0) - (o.person ? 1 : 0);
    if (s < bs) { bs = s; best = o.x; }
  }
  M.foe = best == null ? null : keyOf(best); M.hits = 0; M.chase = 0;
  if (best != null && !(!isE(x) && ROOTED.has(x.k))) { if (horde.w !== w || tick - horde.at > 40 || tick < horde.at) { horde.w = w; horde.at = tick; horde.list = []; } if (horde.list.length < 40) horde.list.push([p.x, p.y]); }
  return best;
}
export const hordeNear = (w, p, r, tick) => (horde.w === w && tick >= horde.at && tick - horde.at < 200 ? horde.list.find(q => Math.abs(q[0] - p.x) < r && Math.abs(q[1] - p.y) < r && Math.hypot(q[0] - p.x, q[1] - p.y) > 2) : null) ?? null;
const drop = (M, tick, no) => { if (M.foe != null) { M.last = M.foe; if (no) M.shun = { ...Object.fromEntries(Object.entries(M.shun ?? {}).filter(([, t]) => t > tick).slice(-6)), [M.foe]: tick + 300 }; } M.foe = null; };
export const dropFoe = drop;

// ---- la mordida ----
const CROSS = { v: 1, fear: 0, why: 'zombie', cause: 'zombie' };
export function bite(w, grid, rng, tick, x, F) {
  const M = holder(w, x).mad, q = at(w, F), bugX = !isE(x) && isBug(x), bugF = !isE(F) && isBug(F), k = clamp(halfX(w, x) / Math.max(0.03, halfX(w, F)), 0.05, 2);
  M.hits++; if (!isE(x)) x.hitAt = tick; if (!bugX && !bugF) burst(q.x - clamp(q.x - at(w, x).x, -0.3, 0.3), q.y - 0.35 - (q.z ?? 0), 'blood');
  let caught = false;
  if (bugF) { burst(q.x, q.y - (q.z ?? 0), 'dust'); caught = rng() < 0.4 && infectZ(w, grid, F, tick) === 'ok'; if (!caught && rng() < 0.2) die(F, 'zombie'); }
  else {
    const H = isE(F) ? w.get(F, 'Health') : null, max = hurtMax(w, F), hp = H ? H.hp : (F.vh ?? 1) * max, dmg = Math.max(0, Math.min(max * clamp(0.16 * k, bugX ? 0.01 : 0.025, 0.34) * (0.7 + 0.6 * rng()), hp - max * 0.06));
    if (bugX) hurtF(w, F, dmg, 'zombie'); else strike(w, grid, rng, tick, x, F, { ...CROSS, dmg });
    if (!alive(w, F)) { drop(M, tick); return; }
    const b = holder(w, F); wound(b, dmg / max, tick); const left = (H ? H.hp : (F.vh ?? 1) * max) / max;
    caught = rng() < (bugX ? 0.03 : 0.35 * clamp(k * 1.5, 0.15, 1)) && infectZ(w, grid, F, tick) === 'ok';
    if (left < 0.14 && !b.mad?.z && canTurn(w, F)) {                         // ya no tiene fuerzas: cae ahí mismo
      if (b.zimm) hurtF(w, F, max, 'zombie'); else { if (!b.zv) infectZ(w, grid, F, tick, true); if (b.zv) { b.zv.end = tick; b.zv.fell = 1; caught = true; } }
    }
    if (isP(w, F)) remember(b, 'danger', Math.floor(q.x), Math.floor(q.y), tick, 1, idOf(w, x));
    if (!isE(F) && alive(w, F) && !b.zv?.fell && !F.wrath && !standsUp(w, F, x, tick) && !bugX) hooks.flee?.(F, { x: at(w, x).x, y: at(w, x).y, k: idOf(w, x) }, tick);
  }
  if (caught) { M.n++; drop(M, tick); M.next = tick + Math.round((0.1 + 0.15 * rng()) * TPD); burst(q.x, q.y - 0.3 - (q.z ?? 0), 'rot'); }   // se queda ahí un rato, sin buscar a otro
  else if (M.hits >= 4) { drop(M, tick); M.next = tick + 30 + Math.floor(rng() * 40); }
}

// ---- el cuerpo de los chicos y los insectos ---- true: este tick fue de zombie.
const PACE = 0.5, REST = { dry: ['', 0] };                                 // REST: el que vive pegado o enterrado no va a ningún lado: muerde al que se le arrima
const isWet = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return !grid.inside(X, Y) || wetAt(grid, Y * grid.w + X); };
hooks.undead = undeadStep;
export function undeadStep(w, grid, rng, c, tick) {
  const M = c.mad, K = wayOf(c.k), drake = c.k === 'dragon';
  if (tick < M.rise) { if (!M.o || (c.z ?? 0) > 0.05 && K) c.z = Math.max(0, (c.z ?? 0) - 0.06); return true; }
  if (K && !M.o) begin(c, M);
  const far = !K ? 0.8 : drake ? 30 : isBug(c) ? 5 : (c.k === 'whale' || c.k === 'orca' || c.k === 'shark') ? 22 : K.air ? 14 : Math.min(12, Math.max(3, (K.dry ?? K.wet)[1] * 260));
  if (K && !K.air && !K.hop && (c.z ?? 0) > 0.05) { c.z = Math.max(0, c.z - 0.06); return true; }
  let F = M.foe == null ? null : w.has(M.foe, 'Critter') ? w.get(M.foe, 'Critter') : M.foe;
  if (F != null && (!alive(w, F) || zombieB(w, F) || holder(w, F)?.zv || !within(grid, K ?? { dry: 1, wet: 1 }, { id: isE(F) ? '' : F.k, p: at(w, F) }) || Math.hypot(at(w, F).x - c.x, at(w, F).y - c.y) > far * 1.5)) { drop(M, tick); F = null; }
  if (F == null && tick >= (M.next ?? 0)) { M.next = tick + (K ? 16 : 40); F = pickLiving(w, grid, c, tick, far, K ?? { dry: 1, wet: 1 }); }
  if (F == null) { if (K && tick >= (M.next ?? 0) - 40) drift(w, grid, rng, c, K, M, tick, far); return true; }
  const p = at(w, F), q = { x: p.x, y: p.y + (isE(F) && !K?.air ? FEET : 0), z: isE(F) ? 0.4 : p.z ?? 0 }, L = halfX(w, c) + halfX(w, F) + 0.08, side = c.x < q.x ? -1 : 1;
  const sided = drake || K && !K.air && !isBug(c) && L > 0.45, gx = drake ? q.x + side * (1.12 + halfX(w, F)) : sided ? q.x + side * L * 0.9 : q.x, close = sided ? Math.hypot(gx - c.x, q.y - c.y) < (drake ? (M.blow != null ? 1 : 0.5) : 0.25) : Math.hypot(q.x - c.x, q.y - c.y) < Math.max(0.16, L * 0.8);
  if (drake) { const land = Math.hypot(gx - c.x, q.y - c.y) < 2.5 && !isWet(grid, c.x, c.y); c.z = Math.max(0, (c.z ?? 0) + clamp((land ? 0 : 1.7 + Math.sin(tick * 0.11) * 0.3) - (c.z ?? 0), -0.07, 0.06)); }
  else if (K?.air) c.z = (c.z ?? 0) + clamp(Math.max(isBug(c) ? 0.15 : 0.35, q.z + 0.15) - (c.z ?? 0), -0.06, 0.06);
  if (!close) {
    if (!K) { drop(M, tick); return true; }
    if (!move(grid, c, K, gx, q.y, PACE * lurch(c, tick), M)) M.stuck = (M.stuck ?? 0) + 1; else M.stuck = 0;
    if (M.stuck > 12 || ++M.chase > 500) { drop(M, tick, true); M.stuck = 0; }
    M.blow = null; return true;
  }
  if (Math.abs(q.x - c.x) > 0.05) c.face = q.x > c.x ? 1 : -1;
  if (K?.hop) c.z = 0;
  M.blow ??= tick + 10;
  if (tick < M.blow) return true;
  M.blow = tick + 28 + Math.floor(rng() * 14); M.chase = 0;
  bite(w, grid, rng, tick, c, F);
  return true;
}
// Camina a los tropezones: da unos pasos, se frena, sigue.
export const lurch = (x, tick) => { const u = ((tick + (isE(x) ? x : x.e ?? 0) * 7) % 26) / 26; return u < 0.72 ? 1.15 : 0.25; };
function drift(w, grid, rng, c, K, M, tick, far) {
  if (M.gx == null || tick >= (M.turn ?? 0) || Math.hypot(M.gx - c.x, M.gy - c.y) < 0.3) {
    const h = !K.air && !isBug(c) ? hordeNear(w, c, 14, tick) : null, a = rng() * 6.283, r = Math.min(4, 1 + far * 0.3);
    M.gx = h ? h[0] : c.x + Math.cos(a) * r; M.gy = h ? h[1] : c.y + Math.sin(a) * r * 0.7; M.turn = tick + 60 + Math.floor(rng() * 160);
  }
  if (K.air) c.z = (c.z ?? 0) + clamp((c.k === 'dragon' ? 1.6 : 0.5) - (c.z ?? 0), -0.04, 0.04);
  if (!move(grid, c, K, M.gx, M.gy, PACE * 0.7 * lurch(c, tick), M)) M.gx = null;
}

// ---- cada 20 pasos ---- Devuelve { news } si hay algo que contar.
export function zombieSystem(w, grid, tick) {
  const Z = grid.zombies; if (!Z || tick % STEP) return null;
  const news = []; let now = 0, sick = 0, folk = null;
  const visit = x => {
    const b = holder(w, x), M = b.mad;
    if (M?.zed && M.over != null && !M.o && tick > M.over + TPD / 4) b.mad = undefined;
    if (b.zv) { sick++; if (course(w, grid, x, b, tick)) { const who = b.mad?.was?.who; now++; if (who) news.push(`${who.name} se convirtió en zombie`); } return; }
    if (!M?.z) return;
    now++; undead(w, x, b, M, tick);
    if (M.was?.who && tick > M.rise) {                                      // los suyos lo ven así: ahí se enteran de que lo perdieron
      const p = at(w, x); folk ??= [...w.query('Person', 'Brain', 'Position', 'Health')].filter(e => { const q = w.get(e, 'Brain'); return !q.asleep && !q.inside; });
      for (const e of folk) { const q = w.get(e, 'Position'); if (Math.abs(q.x - p.x) < 6 && Math.abs(q.y - p.y) < 6) { const B = w.get(e, 'Brain'); tell(w, e, x, tick, 'lo vio'); B.sawZ = { name: M.was.who.name, rel: M.was.who.ties[e]?.[0] ?? null, at: tick }; } }
    }
  };
  for (const e of w.query('Brain', 'Health', 'Position')) if (!w.has(e, 'Critter') && !w.has(e, 'Carcass')) visit(e);
  for (const c of grid.critters ?? []) if (!c.gone && c.e != null) visit(c);
  for (const b of grid.bugs ?? []) if (!b.gone && b.e != null) visit(b);
  if (now) madAbout(tick);
  Z.top = Math.max(Z.top, now);
  for (const n of [5, 20, 60, 150, 400]) if (now >= n && Z.said < n) { Z.said = n; news.push(`Los zombies se multiplican: ya hay ${n}`); }
  if (!now && !sick) {
    if (Z.turned) news.push(Z.turned === 1 ? 'La enfermedad zombie pasó: se convirtió uno solo' : `La enfermedad zombie pasó: se convirtieron ${Z.turned}`);
    grid.zombies = null;
  }
  return news.length ? { news } : null;
}
// Cómo sigue el infectado. true: se convirtió.
function course(w, grid, x, b, tick) {
  const V = b.zv, S = isE(x) ? w.get(x, 'Sick') : null, mine = S?.kind === 'zombie';
  if (S && S.treatedUntil > tick) V.cared = 1;
  V.sev = Math.min(1, V.from + (1 - V.from) * (tick - V.at) / Math.max(1, V.end - V.at)); if (mine) S.severity = Math.min(1, V.sev);
  if (tick < V.end) return false;
  // al que lo infectó quien juega (from 0.3) no se le pasa solo: únicamente si alguien lo cuida
  if (V.won == null) V.won = !V.fell && (V.cared || V.from < 0.2) && hash(keyOf(x), V.at, 934) < clamp(0.15 + (V.cared ? 0.55 : 0) + 0.3 * noCure(isE(x) ? luckOf(w, x) : x.luck ?? 0), 0, 0.95) ? 1 : 0;
  if (V.won) { b.zv = undefined; b.zimm = 1; if (mine) w.remove(x, 'Sick'); grid.zombies.cured++; return false; }
  return turn(w, grid, x, tick);                                            // (si está en un bote o en el aire, espera)
}
// Un zombie no come, no duerme, no envejece ni se pudre.
function undead(w, x, b, M, tick) {
  if (isE(x)) {
    const n = w.get(x, 'Needs'), a = w.get(x, 'Age'), V = w.get(x, 'Vital');
    n.hunger = 0.35; n.energy = 0.5; if (n.thirst != null) n.thirst = 0.5; if (a) a.ticks -= STEP; if (V) V.stress = 0;
    if (tick >= M.rise && b.asleep) b.asleep = false;
  } else {
    x.vf = 0.35; x.ve = 0.5; x.vw = 0.5; if (x.age != null) x.age = Math.max(0, x.age - STEP); if (x.dies != null) x.dies += STEP; x.wrath = null;
  }
}

// ---- para la ficha y el dibujo ----
export const wasName = b => b?.mad?.z ? b.mad.was?.has?.Person?.name ?? null : null;
export function zombieRows(w, x, tick, fem) {
  const b = holder(w, x), M = zombieOf(b), V = b?.zv, ga = (m, f) => (fem ? f : m); if (!M && !V) return null;
  if (V) return { sum: 'Se puede convertir en zombie', bar: ['Infección', V.sev], rows: [['danger', V.cared ? 'lo está tratando un sanador: tiene más chances de salvarse' : isP(w, x) ? 'si un sanador lo trata a tiempo, puede salvarse' : 'pocos se salvan solos', 'Ahora:'], ['star', 'lo cura al instante', 'El Antídoto:']] };
  return { sum: tick < M.rise ? 'Se está por levantar' : M.n ? `Contagió a ${M.n}` : 'Todavía no contagió a nadie', rows: [
    ['blood', M.n ? `ya contagió a ${M.n}` : 'todavía no contagió a nadie', 'Mordidas:'],
    ['info', 'no se pudre: anda hasta que alguien lo frena', 'Su cuerpo:'],
    ['calm', 'no tiene miedo, hambre ni sueño. No reconoce a los suyos', 'Su mente:'],
    ['star', M.was?.human ? 'lo vuelve a ser quien era, con sus recuerdos' : ga('lo vuelve a la normalidad', 'la vuelve a la normalidad'), 'El Antídoto:'],
  ].filter(Boolean) };
}
// Lo que piensa la gente (human-mind.js).
export function zombieThought(w, e, tick) {
  const b = w.get(e, 'Brain'), V = b.zv, s = b.sawZ;
  if (V) return V.sev > 0.6 ? 'Se me nubla la cabeza. Tengo un hambre rara… No dejen que me acerque a nadie.' : 'Me mordieron y la herida está negra. Siento frío por dentro.';
  if (s && tick - s.at < TPD / 3) return s.rel && s.rel !== 'rival' ? `${s.name.split(' ')[0]} me miró y no me reconoció. Ya no es la misma persona.` : `Vi a ${s.name.split(' ')[0]} caminar como un muerto. Hay que tener cuidado.`;
  return '';
}

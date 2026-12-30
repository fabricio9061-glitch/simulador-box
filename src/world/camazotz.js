// Camazotz: el murciélago que mutó (world/mutagen.js). Le cambia el cuerpo y también la cabeza: el murciélago caza bichos y duerme con los suyos, y este vive solo y ataca a todos,
// hasta a otros murciélagos. De los de verdad:
// · El murciélago espectral (Vampyrum spectrum), el más grande de América, sale al anochecer, vuela bajo y despacio, ronda a la presa, le cae encima y se la lleva volando aunque pese casi
//   lo mismo que él. Come aves, roedores y otros murciélagos, y duerme en el hueco de un árbol grande (animaldiversity.org).
// · El vampiro común se posa lejos del que duerme, se le acerca caminando sobre las muñecas y le toma la sangre sin despertarlo.
// · Encuentran todo con el eco de sus chillidos, también a oscuras. El de este es tan fuerte que aturde.
// Cómo piensa: sale furioso (kr.wild) y va contra lo que tenga más cerca, de día o de noche. Cuando se le pasa elige un árbol lejos de todos (kr.lair) y de día cuelga ahí, envuelto en las
// alas; al que se arrima lo echa. De noche sale. Al que duerme se le acerca caminando; al que puede levantar se lo lleva por el aire a su árbol; al muy pesado se le prende del lomo. La
// sangre lo cura. De vez en cuando rompe una casa para sacar a los de adentro. Muy lastimado, se va a colgar hasta curarse. Todo lo suyo está en c.kr y se guarda con la partida.
import { isKid, kidText, vigor } from './mutant-kid.js?v=717';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { SPECIES } from '../data/species.js';
import { burst, floatText } from '../core/fx.js';
import { structures } from './fire.js';
import { topple } from './bombs.js?v=717';
import { onesOf, newKind } from './kinds.js';
import { die, scared, attacked, mindOfC } from './critter-mind.js';
import { hurtF, BODY, DEFENSE } from '../ai/fight.js';
import { fed } from './vitals.js';
import { foeHitting } from '../ai/struck.js?v=717';
import { armedOf } from './armed.js';
import { hooks } from './mad.js';
import { remember } from '../ai/mind.js';
import { spook, provoke } from '../ai/temper.js';
import { thud } from '../ai/coloso.js?v=717';
import { crave, raids, spend, seekSpot, NEVER, URGE, EVERY, itchText } from '../ai/mutant-itch.js?v=717';
import { seize, unhand, massOf } from './powers.js?v=717';
import { GROW, SHRINK } from './mutagen.js?v=717';

const HIGH = 2.6, CRUISE = 0.078, DIVE = 0.17, LOADED = 0.055, CRAWL = 0.026;   // a qué altura anda y a qué velocidad
const LAIR = 8, WILD = 0.7 * TPD, BEAT = 24, WIND = 16, BIG = 1.45;        // lo que mide su lugar; lo que dura la furia; cada cuánto pega; desde qué peso ya no lo levanta
const KEEP = new Set(['storage', 'camp', 'plaza', 'ruin', 'bridge', 'stash', 'dock']);       // sin el depósito el pueblo se queda sin nada: ningún mutante lo rompe
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), isE = x => typeof x === 'number';
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const placeOf = (w, x) => (isE(x) ? w.get(x, 'Position') : x);
const byKey = (w, k) => (k == null ? null : w.get(k, 'Critter') ?? (w.has(k, 'Position') ? k : null));
const alive = (w, x) => x != null && (isE(x) ? w.has(x, 'Health') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone && !x.away);
const outside = (w, e) => { const b = w.get(e, 'Brain'); return !!b && !b.inside && !b.inDen && !b.burrow && !b.inTavern; };
const land = (grid, x, y) => grid.passable(Math.floor(x), Math.floor(y));
export const camazotzes = grid => onesOf(grid, 'camazotz').filter(c => c.k === 'camazotz' && !c.gone);
export const enragedC = (c, tick) => tick < (c.kr?.wild ?? 0);
export const hangsC = c => c.k === 'camazotz' && (c.s === 'hang' || c.s === 'sit');

// ---- moverse ----
// Vuela hacia (x, y) y a la vez sube o baja hacia z. true: llegó.
function wing(grid, c, x, y, z, v, lift = 0.045) {
  x = clamp(x, 1, grid.w - 1); y = clamp(y, 1, grid.h - 1); const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy); c.z = (c.z ?? 0) + clamp(z - (c.z ?? 0), -lift, lift);
  if (Math.abs(dx) > 0.06) c.face = dx > 0 ? 1 : -1; if (d <= v) { c.x = x; c.y = y; return Math.abs(z - c.z) < 0.05; }
  c.x += dx / d * v; c.y += dy / d * v; return false;
}
const cruise = (grid, c, x, y, tick, v = CRUISE) => { c.s = c.z < HIGH * 0.6 ? 'rise' : 'soar'; return wing(grid, c, x, y, HIGH + Math.sin(tick * 0.05 + (c.ph ?? 0)) * 0.25, v); };
function walk(grid, c, x, y, v) {                                         // sobre las muñecas y las patas
  const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy) || 1, nx = c.x + dx / d * Math.min(v, d), ny = c.y + dy / d * Math.min(v, d); c.z = 0; if (Math.abs(dx) > 0.06) c.face = dx > 0 ? 1 : -1;
  if (!land(grid, nx, ny)) return false; c.x = nx; c.y = ny; return true;
}

// ---- a quién ataca ----
const small = c => (BODY[c.k] ?? 0) * (c.sz ?? 1) < 4;
const fairC = c => c.k !== 'camazotz' && !c.gone && !c.away && !c.aloft && c.mi && !c.deep && !c.under && !(c.dp > 0.4) && !['roost', 'hib', 'hole', 'under', 'den'].includes(c.s) && !small(c);
const fairE = (w, e) => { const m = w.get(e, 'Mover'), b = w.get(e, 'Brain'), id = w.get(e, 'Species').id; return !w.has(e, 'Carcass') && outside(w, e) && !m?.aloft && b.canoe == null && !b.job?.aboard && !(m?.swim && !SPECIES[id].mutant); };
export const tooHeavy = (w, x) => (isE(x) ? !!SPECIES[w.get(x, 'Species').id]?.mutant || massOf(w, { e: x }) > BIG : !!x.kr || massOf(w, { c: x }) > 0.7);
function choose(w, grid, c, tick, night) {
  const M = c.kr, wild = enragedC(c, tick), raid = night && raids(M, tick), hungry = (c.vf ?? 1) < 0.72, L = M.lair, home = L && Math.hypot(c.x - L[0], c.y - L[1]) < LAIR;
  const by = foeHitting(w, c, tick), mine = by == null ? null : by.e ?? by, skip = k => k !== mine && (M.skip?.[k] ?? 0) > tick, far = wild ? 24 : !night ? (home ? 4.5 : 3) : hungry ? 40 : raid ? 5 : home ? LAIR : 5, list = [];
  for (const e of w.query('Position', 'Health', 'Brain', 'Species')) { const p = w.get(e, 'Position'), d = gap(p, c); if (d > (e === mine ? 40 : far) || skip(e) || !fairE(w, e)) continue; list.push([d - (w.has(e, 'Person') ? 3 : 0) - (w.get(e, 'Brain').asleep && !wild ? 4 : 0) + (tooHeavy(w, e) && !wild ? 9 : 0) - (e === mine ? 60 : 0), e]); }
  for (const o of grid.critters) { if (Math.abs(o.x - c.x) > 40 || Math.abs(o.y - c.y) > 40 || !fairC(o) || skip(o.e)) continue; const d = gap(o, c); if (d > (o.e === mine ? 40 : Math.min(far, 18))) continue; list.push([d + 2 - (o.e === mine ? 60 : 0), o.e]); }
  let best = null, bs = 1e9; for (const [v, k] of list) if (v < bs) { bs = v; best = k; }
  if (wild || raid) { const seen = new Set(); for (const s of structures(w, grid).values()) { if (seen.has(s.e)) continue; seen.add(s.e); if (skip(s.e) || s.st.hall || s.st.totem || KEEP.has(s.st.kind) || s.st.heart || s.st.capsule || s.st.hearth) continue; const d = Math.hypot(s.ax + 0.5 - c.x, s.ay - c.y) + (wild ? (M.n % 3 === 2 ? -25 : 3) : -6); if (d > (raid ? 70 : far - (wild ? 25 * (M.n % 3 === 2) : 0)) || d >= bs) continue; bs = d; best = s; } }
  if (best == null) return null; M.n = (M.n ?? 0) + 1; if (typeof best === 'object') return { k: 'house', id: best.e, x: best.ax + 0.5, y: best.ay, t: 0 };
  const x = byKey(w, best), p = placeOf(w, x); if (!alive(w, x)) return null; const base = { id: best, x: p.x, y: p.y, t: 0 };
  if (tooHeavy(w, x)) return { ...base, k: 'cling' };
  if (isE(x) && !wild && best !== mine && w.get(x, 'Brain').asleep && land(grid, p.x, p.y)) return { ...base, k: 'creep' };
  return { ...base, k: isE(x) ? 'seize' : 'snatch' };
}
function release(w, grid, c) { const e = c.hold; c.hold = null; if (e != null) unhand(w, grid, e); }
function drop(w, grid, c, tick, no = 0) {                                  // termina lo que hacía. no: por cuánto ni mira a ese
  const M = c.kr, A = M.act; if (A && no) M.skip = { ...Object.fromEntries(Object.entries(M.skip ?? {}).filter(([, t]) => t > tick).slice(-20)), [A.id]: tick + no };
  release(w, grid, c); M.act = null; M.next = tick + (enragedC(c, tick) ? 8 : 60);
}

// ---- el susto y el chillido ----
function dread(w, grid, c, tick, r) {
  for (const e of w.query('Species', 'Position', 'Brain', 'Health')) {
    const p = w.get(e, 'Position'); if (e === c.hold || gap(p, c) > r || w.has(e, 'Carcass') || !outside(w, e) || SPECIES[w.get(e, 'Species').id]?.mutant) continue; const b = w.get(e, 'Brain'); if (b.asleep && c.s === 'crawl') continue;
    remember(b, 'danger', c.x, c.y, tick, 0.6, 'camazotz'); b.asleep = false;
    if (w.has(e, 'Person')) { if (b.canoe == null && !b.job?.aboard && !w.has(e, 'Soldier') && !w.has(e, 'Bow') && b.job?.type !== 'Stand') spook(w, grid, e, c, tick, false); }
    else if (!w.get(e, 'Livestock')?.penned) { b.retreat = { x: c.x, y: c.y, until: tick + 100 }; b.nextThink = tick; }
  }
  for (const o of [...grid.critters]) if (o !== c && o.mi && !o.gone && gap(o, c) < r * 0.7) { if (hooks.flee) hooks.flee(o, { x: c.x, y: c.y, k: 'camazotz' }, tick); else scared(o, c.x, c.y, tick, 'camazotz', 0.5); }
}
// El eco: encuentra a los de alrededor, y a los que están muy cerca los deja mareados un momento.
function screech(w, grid, c, tick, text = '¡SKRIIIII!') {
  c.cryAt = tick; c.kr.cryAt = tick; floatText(c.x, c.y - 2.4 - (c.z ?? 0), text, '#f0b0dc'); count(grid, 'camazotzEco'); dread(w, grid, c, tick, 10);
  for (const e of w.query('Position', 'Brain', 'Mover', 'Species')) { if (e === c.hold || gap(w.get(e, 'Position'), c) > 5 || w.has(e, 'Carcass') || !outside(w, e) || SPECIES[w.get(e, 'Species').id]?.mutant) continue; const b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); m.path.length = 0; m.run = false; b.reel = tick; b.nextThink = Math.max(b.nextThink ?? 0, tick + 22); }
}

// ---- pegar ----
function hit(w, c, x, v, tick) {
  v *= vigor(c.kr, tick);
  const dead = hurtF(w, x, v, 'camazotz'); if (dead) return true;
  if (isE(x)) { const b = w.get(x, 'Brain'); b.asleep = false; b.reel = tick; provoke(w, x, c, 0.6, tick, 'dolor'); } else attacked(x, c.x, c.y, tick, 'camazotz');
  hooks.struck?.(w, tick, x, c, 0.3); return false;
}
// El que tiene agarrado se defiende con lo que tiene.
function fights(w, c, x, rng, k = 1) {
  const v = isE(x) ? (w.has(x, 'Person') ? 4 + armedOf(w, x) * 15 : (DEFENSE[w.get(x, 'Species')?.id]?.hit ?? 2) * 0.5) : (DEFENSE[x.k]?.hit ?? 1) * 0.6; c.vh = Math.max(0, c.vh - v * k * (0.5 + rng()) / BODY.camazotz);
}
const sip = (c, n) => { fed(c, n); c.vh = Math.min(1, c.vh + n * 0.22); };  // la sangre lo alimenta y lo cura
const houseOf = (w, grid, e) => { if (!w.has(e, 'Structure') || w.get(e, 'Structure').kind === 'ruin') return null; for (const s of structures(w, grid).values()) if (s.e === e) return s; return null; };
function fell({ w, grid, rng, tick, c }, s) {
  const R = grid.colosoNews ??= { news: [], destroyed: false }, inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (s.st.owners?.includes(o) || b.job?.tav === s.e); });
  topple(w, grid, s, { wreck: false }, false, R, 'camazotz'); for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.15 + rng() * 0.25); H.cause = 'camazotz'; b.asleep = false; b.nextThink = tick; }
  if (tick > (grid._cmSaid ?? -1e9) + TPD * 0.3 || tick < grid._cmSaid) { grid._cmSaid = tick; R.news.push('Camazotz rompe las casas para sacar a los que están adentro'); } count(grid, 'camazotzCasa');
}
// Lo tiene contra el suelo: no se puede ir.
function pin(w, x, tick) { if (!isE(x)) { x.t = Math.max(x.t ?? 0, 4); return; } const m = w.get(x, 'Mover'), b = w.get(x, 'Brain'); if (m) { m.path.length = 0; m.run = false; } b.nextThink = tick + 3; b.label = '¡Lo agarró Camazotz!'; b.job = null; }
// Dónde comer tranquilo: su árbol, si queda a mano; si no, tierra firme lejos del que mira.
function table(w, grid, c, rng) {
  const L = c.kr.lair; if (L && Math.hypot(L[0] - c.x, L[1] - c.y) < 45) for (const [a, b] of [[1.6, 0.5], [-1.6, 0.5], [0, 1.4], [2.4, 0], [-2.4, 0]]) if (land(grid, L[0] + a, L[1] + b)) return [L[0] + a, L[1] + b];
  const folk = [...w.query('Person', 'Position')].map(e => w.get(e, 'Position')); let best = [c.x, c.y], bs = -1e9;
  for (let k = 0; k < 40; k++) { const a = rng() * 6.283, r = 6 + rng() * 12, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (!grid.inside(Math.floor(x), Math.floor(y)) || !land(grid, x, y) || !grid.terrainPassable(Math.floor(x), Math.floor(y))) continue; let v = -r * 0.2; for (const p of folk) v += Math.min(10, Math.hypot(p.x - x, p.y - y)) * 0.1; if (v > bs) { bs = v; best = [x, y]; } }
  return best;
}
const DO = {
  // Al que puede levantar: picada, lo agarra con las patas, se lo lleva y le toma la sangre donde nadie lo moleste.
  seize(C, A) {
    const { w, grid, rng, c, tick } = C, x = byKey(w, A.id), p = x != null ? placeOf(w, x) : null;
    if (!alive(w, x) || !outside(w, x)) { release(w, grid, c); if (x != null && isE(x) && w.has(x, 'Carcass') && (c.vf ?? 1) < 0.95) { c.kr.act = { k: 'feed', id: A.id, x: p.x, y: p.y, t: 0 }; return; } return drop(w, grid, c, tick); }
    A.x = p.x; A.y = p.y;
    if (A.ph === 'drain') return drain(C, A, x, p);
    if (A.ph === 'haul') {
      if (c.hold == null) return drop(w, grid, c, tick, 200); c.s = 'haul'; if (enragedC(c, tick) && (c.vf ?? 1) > 0.9 && land(grid, c.x, c.y)) { if (!wing(grid, c, c.x + c.face * 2, c.y, 4.6, LOADED * 0.6, 0.05) && c.z < 4.5) return; count(grid, 'camazotzSuelta'); return drop(w, grid, c, tick, 90); }   // furioso y sin hambre: lo sube bien alto y lo deja caer
      A.to ??= table(w, grid, c, rng); const d = Math.hypot(A.to[0] - c.x, A.to[1] - c.y); if (tick % 40 === 0) { dread(w, grid, c, tick, 5); fights(w, c, x, rng, 0.5); }
      if (!wing(grid, c, A.to[0], A.to[1], d < 1.2 ? 0.45 : Math.min(HIGH, 0.6 + d * 0.5), LOADED * (c.z < 0.9 && d > 2 ? 0.5 : 1))) return;
      release(w, grid, c); const m = w.get(x, 'Mover'); if (m?.aloft) { m.aloft.z = 0.1; m.aloft.vz = 0; } A.ph = 'drain'; A.at = tick; A.next = tick + WIND; return;
    }
    if (++A.t > 600 || !fairE(w, x)) return drop(w, grid, c, tick, 500); const d = gap(p, c);
    if (d > 6) { cruise(grid, c, p.x, p.y, tick, CRUISE * 1.25); return; }
    c.s = 'dive'; if (A.t % 12 === 0) dread(w, grid, c, tick, 6); if (!wing(grid, c, p.x, p.y + 0.1, d > 2.5 ? HIGH * 0.8 : 0.7, DIVE, 0.09)) return;
    c.z = 0.75; c.hitAt = tick; burst(p.x, p.y, 'dust', rng); if (hit(w, c, x, 12, tick) || !seize(w, grid, x, 'camazotz')) return; c.hold = x; A.ph = 'haul'; count(grid, 'camazotzLleva');
    screech(w, grid, c, tick); if (w.has(x, 'Person')) C.env._cm = 'Camazotz se llevó a alguien por el aire';
  },
  // Al que duerme: se posa lejos y se le acerca caminando sobre las muñecas. Si se despierta, le salta.
  creep(C, A) {
    const { w, grid, c, tick } = C, x = byKey(w, A.id), p = x != null ? placeOf(w, x) : null; if (A.ph === 'drain') return DO.seize(C, A);
    if (!alive(w, x) || !outside(w, x) || ++A.t > 1500) return drop(w, grid, c, tick, 500); A.x = p.x; A.y = p.y; const d = gap(p, c);
    if (!w.get(x, 'Brain').asleep) { A.k = 'seize'; A.t = 0; return; }
    if (c.z > 0.05 || A.down == null && d > 4.5) {                          // todavía volando: baja a unas casillas
      if (d > 5) { cruise(grid, c, p.x, p.y, tick); return; }
      A.down ??= spot(grid, p, c); if (!A.down) { A.k = 'seize'; return; } c.s = 'soar'; if (wing(grid, c, A.down[0], A.down[1], 0, CRUISE * 0.7, 0.05)) c.z = 0; return;
    }
    A.down ??= [c.x, c.y]; c.s = 'crawl'; if (d > 1 && walk(grid, c, p.x, p.y, CRAWL)) return; if (d > 1.6) { A.k = 'seize'; return; }
    A.ph = 'drain'; A.at = tick; A.soft = true; A.next = tick + 20; count(grid, 'camazotzDormido');
  },
  // A los muy pesados no los levanta: se les prende del lomo, toma sangre y sale volando antes de que se lo saquen.
  cling(C, A) {
    const { w, grid, rng, c, tick } = C, x = byKey(w, A.id), p = x != null ? placeOf(w, x) : null; if (!alive(w, x) || isE(x) && !outside(w, x)) { if (x != null && isE(x) && w.has(x, 'Carcass') && (c.vf ?? 1) < 0.95) { c.kr.act = { k: 'feed', id: A.id, x: p.x, y: p.y, t: 0 }; return; } return drop(w, grid, c, tick); }
    A.x = p.x; A.y = p.y; const d = gap(p, c), top = isE(x) ? Math.min(2.2, 0.35 * (SPECIES[w.get(x, 'Species').id].scale ?? 1)) : 0.7;
    if (A.off > tick) { cruise(grid, c, A.to[0], A.to[1], tick, CRUISE * 1.3); return; }
    if (A.hold == null) { if (++A.t > 900) return drop(w, grid, c, tick, 600); if (d > 6) { cruise(grid, c, p.x, p.y, tick, CRUISE * 1.25); return; } c.s = 'dive'; if (!wing(grid, c, p.x, p.y + 0.12, d > 2.5 ? HIGH : top, DIVE, 0.09) && d > 0.5) return; A.hold = tick; A.next = tick + 8; A.bites = 0; c.hitAt = tick; if (tick - (c.kr.cryAt ?? -1e9) > 150) screech(w, grid, c, tick); return; }
    c.s = 'drink'; c.x += (p.x - c.x) * 0.4; c.y += (p.y + 0.12 - c.y) * 0.4; c.z = top < 0.6 ? 0 : 0.55; if (tick < A.next) return;
    A.next = tick + BEAT; c.hitAt = tick; burst(p.x, p.y - 0.5, 'dust', rng); fights(w, c, x, rng, 0.8); sip(c, 0.05); if (hit(w, c, x, 62, tick)) { count(grid, 'camazotzCaza'); if (!isE(x)) { sip(c, 0.5); drop(w, grid, c, tick); } return; }
    if (++A.bites < 4) return; const a = rng() * 6.283; A.hold = null; A.off = tick + 70; A.to = [p.x + Math.cos(a) * 6, p.y + Math.sin(a) * 6];
  },
  // Un pájaro, un mono, otro murciélago: lo agarra al vuelo o contra el suelo y se lo come ahí nomás.
  snatch(C, A) {
    const { w, grid, rng, c, tick } = C, x = byKey(w, A.id); if (!alive(w, x) || x.aloft || ++A.t > 420) return drop(w, grid, c, tick, 300); A.x = x.x; A.y = x.y; const d = gap(x, c), z = Math.max(0.3, x.z ?? 0);
    if (A.hold == null) { if (d > 5) { cruise(grid, c, x.x, x.y, tick, CRUISE * 1.25); return; } c.s = 'dive'; wing(grid, c, x.x, x.y + 0.1, z, DIVE, 0.09); if (d > 0.6 || Math.abs(c.z - z) > 0.6) return; A.hold = tick; A.next = tick + 4; }
    if (gap(x, c) > 1.6) { A.hold = null; return; } c.s = (x.z ?? 0) > 0.4 ? 'haul' : 'drink'; if (c.s === 'drink') c.z = 0; x.t = Math.max(x.t ?? 0, 4); if (tick < A.next) return;
    A.next = tick + 12; c.hitAt = tick; fights(w, c, x, rng); if (!hit(w, c, x, 45, tick)) return; sip(c, Math.min(0.5, 0.04 + (BODY[x.k] ?? 4) / 160)); count(grid, 'camazotzCaza'); drop(w, grid, c, tick);
  },
  feed(C, A) {                                                              // termina lo que mató
    const { w, grid, c, tick } = C, car = w.get(A.id, 'Carcass'), p = w.get(A.id, 'Position'); if (!car || !p || car.meat <= 0.6 || (c.vf ?? 1) >= 0.98 || ++A.t > 700) return drop(w, grid, c, tick); A.x = p.x; A.y = p.y;
    if (gap(p, c) > 0.9) { if (gap(p, c) > 6 || !land(grid, p.x, p.y)) return drop(w, grid, c, tick); c.s = 'crawl'; if (c.z > 0.05) { wing(grid, c, p.x, p.y + 0.5, 0, CRUISE); return; } if (!walk(grid, c, p.x, p.y + 0.4, CRAWL)) drop(w, grid, c, tick); return; }
    c.s = 'drink'; c.z = Math.max(0, c.z - 0.06); if (tick % 16 === 0) { const n = Math.min(car.meat, 4); car.meat -= n; sip(c, n / 55); }
  },
  // Una casa: se le para al lado y la rompe con las garras de las alas.
  house(C, A) {
    const { w, grid, rng, c, tick } = C, s = houseOf(w, grid, A.id); if (!s) return drop(w, grid, c, tick); const side = A.side ??= c.x < A.x ? -1 : 1, x = A.x + side * 1.9, y = A.y + 1.25;
    if (A.hold == null) { if (++A.t > 1500) return drop(w, grid, c, tick, 1200); const d = Math.hypot(x - c.x, y - c.y); if (d > 4) { cruise(grid, c, x, y, tick); return; } c.s = 'dive'; if (!wing(grid, c, x, y, 0, CRUISE, 0.09)) return; A.hold = tick; A.next = tick + WIND; A.hits = 0; dread(w, grid, c, tick, 11); return; }
    c.s = 'claw'; c.z = 0; c.face = A.x > c.x ? 1 : -1; if (tick === A.next - 8) c.hitAt = tick + 8; if (tick < A.next) return;
    c.hitAt = tick; A.next = tick + BEAT; A.hits++; thud(grid, A.x, A.y, 2.2); floatText(A.x, A.y - 2, '¡CRAC!', '#ffd98a'); for (let n = 0; n < 3; n++) { burst(A.x - 0.8 + rng() * 1.6, A.y - rng() * 1.4, 'wood', rng); burst(A.x - 0.8 + rng() * 1.6, A.y, 'dust', rng); }
    for (const e of w.query('Position', 'Health', 'Brain', 'Species')) { const p = w.get(e, 'Position'); if (gap(p, c) < 1.5 && !w.has(e, 'Carcass') && outside(w, e)) hit(w, c, e, 22, tick); } dread(w, grid, c, tick, 11);
    if (A.hits < (s.stone ? 6 : 3)) return; fell(C, s); const R = c.kr; drop(w, grid, c, tick); spend(R, 0.6); R.next = tick + 10;
  },
};
// Encima de la presa, tomándole la sangre. Al que duerme se la saca despacio y no se despierta hasta que ya es tarde.
function drain(C, A, x, p) {
  const { w, grid, rng, c, tick } = C, m = w.get(x, 'Mover'); if (gap(p, c) > 2.2) return drop(w, grid, c, tick, 60); c.s = 'drink'; c.z = Math.max(0, c.z - 0.06);
  const sx = p.x + (c.x < p.x ? -0.25 : 0.25), sy = p.y + 0.3; c.x += (sx - c.x) * 0.12; c.y += (sy - c.y) * 0.12; if (m?.aloft) return;
  if (A.soft && w.get(x, 'Brain').asleep) { if (tick < A.next) return; A.next = tick + 26; c.hitAt = tick; const H = w.get(x, 'Health'); H.hp -= H.max * 0.09; H.cause = 'camazotz'; sip(c, 0.05); if (H.hp < H.max * 0.35) { A.soft = false; w.get(x, 'Brain').asleep = false; } return; }
  pin(w, x, tick); if (tick < A.next) return; A.next = tick + 17; c.hitAt = tick; burst(p.x, p.y - 0.2, 'dust', rng); fights(w, c, x, rng); sip(c, 0.04);
  if (hit(w, c, x, 24, tick)) count(grid, w.has(x, 'Person') ? 'camazotzGente' : 'camazotzCaza'); if (w.has(x, 'Health') && w.get(x, 'Health').hp <= 0) w.get(x, 'Health').cause = 'camazotz';
}
function spot(grid, p, c) { let best = null, bd = 1e9; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, x = p.x + Math.cos(a) * 3.2, y = p.y + Math.sin(a) * 2.6; if (!grid.inside(Math.floor(x), Math.floor(y)) || !land(grid, x, y)) continue; const d = gap({ x, y }, c); if (d < bd) { bd = d; best = [x, y]; } } return best; }

// ---- su árbol ----
const treeOk = (grid, L) => !!L && (L[2] < 0 || !!grid.tree[L[2]]);
function pickLair(w, grid, rng, c) {
  const who = []; for (const e of w.query('Species', 'Position')) if (!w.has(e, 'Carcass')) who.push(w.get(e, 'Position'), ...(w.has(e, 'Person') ? [w.get(e, 'Position')] : [])); for (const o of camazotzes(grid)) if (o !== c && o.kr?.lair) for (let k = 0; k < 8; k++) who.push({ x: o.kr.lair[0], y: o.kr.lair[1] });
  let best = null, bd = 1e9; const score = (x, y) => { let v = Math.hypot(x - c.x, y - c.y) * 0.06; for (const o of who) { const d = Math.hypot(o.x - x, o.y - y); if (d < LAIR * 1.6) v += 1.6 - d / LAIR; } return v; };
  for (let k = 0, seen = 0; k < 6000 && seen < 140; k++) { const x = 3 + Math.floor(rng() * (grid.w - 6)), y = 3 + Math.floor(rng() * (grid.h - 7)), i = y * grid.w + x; if (!grid.tree[i] || grid.tree[i + grid.w] || !grid.passable(x, y + 1) || !grid.terrainPassable(x, y + 1)) continue; seen++; const v = score(x, y); if (v < bd) { bd = v; best = [x + 0.5, y + 1.06, i]; } }
  if (best) return best;                                                    // sin árboles: tierra firme sin nadie cerca
  for (let k = 0; k < 400; k++) { const x = 3 + rng() * (grid.w - 6), y = 3 + rng() * (grid.h - 6); if (!land(grid, x, y) || !grid.terrainPassable(Math.floor(x), Math.floor(y))) continue; const v = score(x, y); if (v < bd) { bd = v; best = [x, y, -1]; } }
  return best;
}
function goHang(C) {
  const { w, grid, rng, c, tick } = C, M = c.kr;
  if (!treeOk(grid, M.lair)) { M.lair = pickLair(w, grid, rng, c); if (M.lair) count(grid, 'camazotzLugar'); else { c.s = 'sit'; c.z = 0; return true; } }
  const [x, y, i] = M.lair, d = Math.hypot(x - c.x, y - c.y); if (hangsC(c) && d < 0.05) { c.z = 0; return true; }
  if (d > 2) { cruise(grid, c, x, y, tick); return false; }
  c.s = 'soar'; if (!wing(grid, c, x, y, i < 0 ? 0 : 0.9, CRUISE * 0.6)) return false; c.z = 0; c.s = i < 0 ? 'sit' : 'hang'; return true;
}
// Sin nada que atacar: de noche ronda su zona; de día, y cuando le basta, cuelga.
function calm(C) {
  const { w, grid, rng, c, tick, env } = C, M = c.kr, wild = enragedC(c, tick); if (wild && tick - (M.busyAt ?? tick) > 500) M.wild = 0;
  if (!wild && env.night && raids(M, tick) && (c.ve ?? 1) > 0.15 && !(tick < (M.hide ?? 0))) {   // le ganaron las ganas y no oye ninguna casa: recorre la isla, para el lado del humo si lo hay
    if (!M.seek || cruise(grid, c, M.seek[0], M.seek[1], tick) || --M.seek[2] < 0) { const q = seekSpot(w, grid, c, rng, (x, y) => land(grid, x, y)); M.seek = q && [...q, 900]; }
    if (M.seek) return;
  } else M.seek = null;
  if (!wild && (!env.night || (c.vf ?? 1) > 0.93 || (c.ve ?? 1) < 0.15)) { goHang(C); return; }
  if (M.roam && !cruise(grid, c, M.roam[0], M.roam[1], tick) && --M.roam[2] > 0) return;
  const L = M.lair, hungry = (c.vf ?? 1) < 0.72, o = wild || hungry || !L ? [c.x, c.y] : L, a = rng() * 6.283, r = 6 + rng() * (wild ? 12 : hungry ? 22 : 9); M.roam = [clamp(o[0] + Math.cos(a) * r, 3, grid.w - 3), clamp(o[1] + Math.sin(a) * r, 3, grid.h - 3), 500];
}

// ---- cada paso ---- (critters.js, antes que nada de lo de los demás)
export function camazotzStep(w, grid, rng, c, tick, env) {
  const M = c.kr ??= { from: 'bat', at: tick }, C = { w, grid, rng, c, tick, env }; c.vw = 1; c.z ??= 0;   // la sangre le alcanza para la sed
  if (c.hold != null && w.get(c.hold, 'Mover')?.aloft?.by !== 'camazotz') c.hold = null;   // se la sacaron, o cayó
  if (M.morph) return change(C);
  if (M.hp != null && c.vh < M.hp - 0.003) { M.hurtAt = tick; if (c.vh > 0.3) M.wild = Math.max(M.wild ?? 0, tick + 400); M.busyAt = tick; const F = foeHitting(w, c, tick), k = F?.e ?? F; if (k != null && M.by !== k && M.act?.hold == null && M.act?.ph == null && M.act?.id !== k) { M.by = k; M.act = null; M.next = tick; } } M.hp = c.vh;
  if (M.roar > tick) { c.s = 'roar'; c.z = Math.max(0, c.z - 0.05); if (M.roar - tick === 44) screech(w, grid, c, tick, '¡SKRIIIIIII!'); return; }
  if (c.vh < 0.28 && tick > (M.fledAt ?? -1e9) + TPD) { M.fledAt = tick; M.hide = tick + TPD * 0.5; M.wild = 0; drop(w, grid, c, tick); screech(w, grid, c, tick, '¡Skriii...!'); count(grid, 'camazotzHuye'); }
  if (tick < (M.hide ?? 0)) { c.vh = Math.min(1, c.vh + 0.00009); goHang(C); return; }
  if (c.vh < 1 && hangsC(c)) c.vh = Math.min(1, c.vh + 0.00003);
  if ((tick + c.e) % EVERY === 0) { const [x, y] = M.lair ?? [c.x, c.y], food = c.vf ?? 1; crave(M, mindOfC(c), tick, { calm: !enragedC(c, tick) && food > 0.3, hour: env.night, sees: M.act != null, why: URGE.camazotz({ w, grid, tick, M, x, y, food }) }); }
  if (hangsC(c) && !env.night && !enragedC(c, tick)) {                      // de día duerme; si alguien se arrima, abre los ojos y lo mira. Si no se va, le cae encima
    if ((tick + c.e) % 15) return; if (!treeOk(grid, M.lair)) { c.s = 'rise'; return; } let near = null; for (const e of w.query('Species', 'Position', 'Brain')) if (gap(w.get(e, 'Position'), c) < 3.4 && fairE(w, e)) { near = e; break; }
    if (near == null) { M.irk = 0; return; } M.stir = tick + 60; if (++M.irk < 5) return; M.irk = 0; M.act = null; M.next = tick; screech(w, grid, c, tick);
  }
  if ((tick + c.e) % 40 === 0 && c.z < 3 && !hangsC(c) && c.s !== 'crawl' && M.act?.k !== 'creep') dread(w, grid, c, tick, 5);
  if (!M.act && tick >= (M.next ?? 0)) { M.next = tick + (enragedC(c, tick) ? 10 : 35); M.act = choose(w, grid, c, tick, env.night); if (M.act) { M.busyAt = tick; if (enragedC(c, tick) && tick - (M.cryAt ?? -1e9) > 350) screech(w, grid, c, tick); } }
  if (M.act) { M.busyAt = tick; DO[M.act.k]?.(C, M.act); return; }
  calm(C);
}

// ---- mutar y volver ----
export function change({ grid, rng, c, tick, w }) {
  const M = c.kr, m = M.morph, t = tick - m.at, firm = land(grid, c.x, c.y); if (c.hold != null && w) release(w, grid, c); c.s = 'morph'; c.z = (c.z ?? 0) + clamp((firm ? 0 : 1.2) - (c.z ?? 0), -0.06, 0.06);
  if (t % 7 === 0) burst(c.x + (rng() - 0.5) * 2, c.y - rng() * 1.4 - c.z, m.dir > 0 ? 'mutagen' : 'antidote');
  if (m.dir > 0 && (t === 42 || t === 85 || t === 128)) { floatText(c.x, c.y - 0.8 - t / 60, t < 50 ? '¡Tsii!' : t < 90 ? '¡Skriii!' : '¡SKRIIIII!', '#f0b0dc'); thud(grid, c.x, c.y, t / 80); }
  if (t < (m.dir > 0 ? GROW : SHRINK)) return; M.morph = null;
  if (m.dir > 0) { M.wild = tick + WILD; M.busyAt = tick; M.roar = tick + 62; M.itch = 0; M.raidAt = NEVER; M.hp = c.vh; return; }
  const o = M.was ?? {}; c.k = 'bat'; newKind(); c.sz = o.sz ?? 1; if (o.young && isKid(M, tick)) c.young = true; else if (o.young) c.sz = 1; if (o.agemax) { c.age = Math.max(o.age ?? 0, Math.round(c.age / c.agemax * o.agemax)); c.agemax = o.agemax; }
  c.kr = undefined; c.s = 'home'; c.t = 0; c.z = 0.6; c.zt = 1.5; c.vx = c.vy = 0; c.vh = Math.max(0.3, c.vh); floatText(c.x, c.y - 0.5, 'Tsii...');   // vuelve a su cueva, con los suyos
}

// ---- la ficha ----
const HELD = { seize: 'alguien', creep: 'alguien' };
export function camazotzDoing(c, tick) {
  const M = c.kr ?? {}, A = M.act; if (M.morph) return M.morph.dir > 0 ? 'se retuerce: el cuerpo le crece' : 'se encoge: está volviendo a ser un murciélago';
  if (tick < (M.hide ?? 0)) return hangsC(c) ? 'muy lastimado: cuelga envuelto en las alas hasta curarse' : 'muy lastimado: se vuelve a su árbol'; if (c.s === 'roar') return '¡chilla con las alas abiertas!';
  if (A) { if (A.ph === 'haul') return `¡se lleva a ${HELD[A.k]} por el aire!`; if (A.ph === 'drain') return A.soft ? 'tomándole la sangre a uno que duerme' : '¡tomándole la sangre al que cazó!'; return { seize: '¡va a agarrar a uno!', creep: 'acercándose sin ruido a uno que duerme', cling: A.hold != null ? '¡prendido del lomo de uno enorme!' : '¡va contra uno enorme!', snatch: '¡persiguiendo a uno!', feed: 'comiendo lo que mató', house: A.hold != null ? '¡rompiendo una casa con las garras!' : 'volando hacia una casa' }[A.k]; }
  if (M.seek) return 'inquieto: vuela buscando casas'; if (c.s === 'hang') return tick < (M.stir ?? 0) ? 'colgado de su árbol, con los ojos abiertos: oyó a alguien' : 'colgado de su árbol, envuelto en las alas'; if (c.s === 'sit') return 'en su lugar, envuelto en las alas';
  return tick < (M.wild ?? 0) ? 'furioso: busca a quién atacar' : (c.vf ?? 1) < 0.72 ? 'volando bajo, buscando a quién cazar' : 'rondando su zona';
}
export function camazotzThought(c, tick) {
  const M = c.kr ?? {}, A = M.act; if (M.morph) return M.morph.dir > 0 ? 'Las alas me tiran. No entro en la cueva. ¿Qué me pasa?' : 'Los oigo. Están en la cueva. Son los míos.';
  if (tick < (M.hide ?? 0)) return 'Me duele el ala. A lo oscuro.'; if (A?.ph === 'haul') return 'Pesa poco. Nadie me sigue.'; if (A?.ph === 'drain') return A.soft ? 'Despacio. Que no se despierte.' : 'Tibio. Más.';
  if (A) return { seize: 'Oigo cómo le late. Ya lo tengo.', creep: 'Duerme. Sin ruido.', cling: 'Grande. Tiene mucha sangre.', snatch: 'Aletea. Lo escucho.', feed: 'Con mosquitos ya no me alcanza.', house: 'Hay corazones ahí adentro.' }[A.k];
  if (hangsC(c)) return tick < (M.stir ?? 0) ? 'Pasos. Que se vayan, o bajo.' : 'Mucha luz. Todavía no.'; if (M.seek) return 'Huele a humo. Debajo del humo hay corazones.'; return tick < (M.wild ?? 0) ? '¡Que nadie se quede quieto!' : (c.vf ?? 1) < 0.72 ? 'Grito, y el eco me dice dónde están.' : 'La noche es mía.';
}
export function camazotzInfo(grid, c) {
  const tick = grid.tickNow ?? 0, M = c.kr ?? {}, f = c.sex === 'F';
  return `<strong>Camazotz</strong>${camazotzDoing(c, tick)} · Era ${f ? 'una murciélago' : 'un murciélago'}: ${M.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno le cambió el cuerpo y la cabeza. De día cuelga de un árbol lejos de todos y de noche sale: oye a cualquiera a oscuras, se lo lleva por el aire y le toma la sangre, que además lo cura.'}${M.lair && !M.morph ? ' Eligió su árbol y no deja que nadie se arrime.' : ''}${kidText(M)}${M.morph ? '' : itchText(M, tick)}`;
}

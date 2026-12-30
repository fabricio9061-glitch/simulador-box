// El Kraken: el pulpo que mutó (world/mutagen.js). Le cambia el cuerpo y también la cabeza: el pulpo se esconde de todos y este ataca a todos, hasta a otros pulpos.
// De los de verdad y de la leyenda:
// · El pulpo gigante del Pacífico caza tiburones: los espera quieto y los envuelve (discoverwildlife.com). Este hace lo mismo con todo lo que nada.
// · Los pulpos les tiran arena, algas y caparazones a otros pulpos, y apuntan (PLOS One, doi.org/10.1371/journal.pone.0276482). Este tira piedras a las casas de la costa.
// · Un pulpo aguanta un rato fuera del agua y camina con los brazos. Este también: si queda en tierra se arrastra hasta el mar y aplasta lo que hay en el camino.
// · La leyenda del Kraken: sale debajo del barco, lo abraza, lo hunde, y al bajar deja un remolino (en.wikipedia.org/wiki/Kraken).
// Cómo piensa: sale furioso (kr.wild) y va contra lo que tenga más cerca: barcos, animales, gente de la orilla, casas y muelles. Cuando se le pasa busca el pedazo de mar más
// tranquilo (kr.lair), se hunde ahí y no deja entrar a nadie. De vez en cuando sale a buscar barcos y casas. Muy lastimado, larga tinta y se va al fondo a curarse.
// Todo lo suyo está en c.kr y se guarda con la partida (critter-life.js): qué era, si está cambiando (morph), qué hace ahora (act) y adónde estira los brazos.
import { isKid, kidText, vigor } from './mutant-kid.js?v=722';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst, floatText } from '../core/fx.js';
import { structures } from './fire.js';
import { topple } from './bombs.js?v=722';
import { seaAt } from './cold-shore.js';
import { farAt, seaOf } from './plankton.js';
import { seaWay } from './whales.js';
import { glideTo } from './steer.js';
import { krakenIce } from './ice-meet.js?v=722';
import { onesOf, newKind } from './kinds.js';
import { die, scared, attacked } from './critter-mind.js';
import { hurtF, BODY, DEFENSE } from '../ai/fight.js';
import { fed } from './vitals.js';
import { foeHitting } from '../ai/struck.js?v=722';
import { armedOf } from './armed.js';
import { hooks } from './mad.js';
import { crushHomes } from './trampled.js';
import { BIG as SHIPS, hadEnough } from './ship-defense.js?v=722';
import { mindOfC } from './critter-mind.js';
import { crave, raids, spend, seekSpot, NEVER, URGE, EVERY, itchText } from '../ai/mutant-itch.js?v=722';
import { remember } from '../ai/mind.js';
import { spook, provoke } from '../ai/temper.js';
import { thud, flatten, breakWall, WALLS } from '../ai/coloso.js?v=722';
import { GROW, SHRINK } from './mutagen.js?v=722';

export const ARM = 3.7;                                                   // hasta dónde llega con los brazos, en casillas
const HURL = 8.5, DEEP = 2, LAIR = 10, WILD = 0.7 * TPD, INK = 90;         // hasta dónde tira una piedra; a cuánto de la costa entra su cuerpo; lo que mide su lugar; lo que dura la furia
const GO = 0.034, RUSH = 0.066, WIND = 14, BEAT = 26, FLIGHT = 24;         // cómo nada; el envión del brazo y cada cuánto pega; lo que tarda la piedra en caer
const DEED = 0.5;                                                         // cuánto lo descarga hundir un barco o romper una casa
const HOLD = { raft: 46, umiak: 46, boat: 66, cargo: 120, whaler: 120 };   // lo que tarda en hundir cada barco
const FOOD = { seal: 0.35, shark: 0.5, orca: 0.8, whale: 1, penguin: 0.06, seaotter: 0.1, turtle: 0.2, octopus: 0.03, polar: 0.5, dragon: 1, camazotz: 0.8, caiman: 0.3 };
const KEEP = new Set(['storage', 'camp', 'plaza', 'ruin', 'bridge', 'stash']);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), isE = x => typeof x === 'number';
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const deepAt = (grid, x, y) => seaAt(grid, x, y) && farAt(grid, x, y) >= DEEP;
const placeOf = (w, x) => (isE(x) ? w.get(x, 'Position') : x);
const byKey = (w, k) => (k == null ? null : w.get(k, 'Critter') ?? (w.has(k, 'Position') ? k : null));
const alive = (w, x) => x != null && (isE(x) ? w.has(x, 'Health') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone && !x.away);
export const krakens = grid => onesOf(grid, 'kraken').filter(c => c.k === 'kraken' && !c.gone);
export const enragedK = (c, tick) => tick < (c.kr?.wild ?? 0);

// ---- nadar ----
function swim(grid, c, x, y, v, tick) {
  c.slim = true; const here = farAt(grid, c.x, c.y), [wx, wy] = seaWay(grid, c, x, y, tick);
  glideTo(c, wx, wy, v, 0.07, (a, b) => deepAt(grid, a, b) || seaAt(grid, a, b) && farAt(grid, a, b) >= Math.min(here, DEEP)); if (Math.abs(c.hx) > 0.2) c.face = c.hx > 0 ? 1 : -1;
  return Math.hypot(x - c.x, y - c.y) < 0.45;
}
const dive = (c, to, k = 0.04) => { c.dp = (c.dp ?? 0.5) + (to - (c.dp ?? 0.5)) * k; };   // 0: a flor de agua · 1: en el fondo
// Desde qué lugar del mar le llega a (x, y): entre lo y hi casillas, lo más a mano posible. null: queda muy tierra adentro.
function spotFor(grid, c, x, y, lo, hi) {
  let best = null, bd = 1e9; const R = Math.ceil(hi);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const a = Math.floor(x) + i + 0.5, b = Math.floor(y) + j + 0.5, d = Math.hypot(a - x, b - y); if (d < lo || d > hi || !deepAt(grid, a, b)) continue;
    const v = Math.hypot(a - c.x, b - c.y); if (v < bd) { bd = v; best = [a, b]; }
  }
  return best;
}

// ---- a quién ataca ----
// Los que van arriba de ese barco.
export function aboard(w, b) {
  const bt = w.get(b, 'Boat'), out = new Set([...(bt?.hands ?? []), ...(bt?.crew != null ? [bt.crew] : [])]);
  for (const e of w.query('Person', 'Brain')) { const B = w.get(e, 'Brain'); if (B.canoe === b || B.job?.aboard && B.job.boat === b) out.add(e); }
  return [...out].filter(e => w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass') && (w.get(e, 'Brain')?.canoe === b || w.get(e, 'Brain')?.job?.aboard));
}
const sails = w => { const on = new Set(); for (const b of w.query('Boat')) for (const e of aboard(w, b)) on.add(e); return on; };
const outside = (w, e) => { const b = w.get(e, 'Brain'); return !!b && !b.inside && !b.inDen && !b.burrow && !b.inTavern && !w.get(e, 'Mover')?.aloft; };
const small = c => (BODY[c.k] ?? 0) * (c.sz ?? 1) < 4;
const fairC = c => c.k !== 'kraken' && !c.gone && !c.away && !c.aloft && c.mi && (c.z ?? 0) < 0.6 && !c.deep && !c.under && (!small(c) || c.k === 'octopus' && c.s !== 'den' && c.s !== 'brood');
function choose(w, grid, c, tick) {
  const M = c.kr, wild = enragedK(c, tick), raid = raids(M, tick), hungry = (c.vf ?? 1) < 0.6, L = M.lair, L0 = L && Math.hypot(c.x - L[0], c.y - L[1]) < LAIR * 1.5;
  const far = wild ? 26 : raid ? 160 : L0 ? 14 : 8, list = [], by = foeHitting(w, c, tick), mine = by == null ? null : by.e ?? by, skip = k => k !== mine && (M.skip?.[k] ?? 0) > tick;   // by: el que le está pegando va primero, aunque vaya arriba de un barco
  for (const b of w.query('Boat', 'Position')) { const bt = w.get(b, 'Boat'), p = w.get(b, 'Position'), d = gap(p, c); if (bt.sink || skip(b) || d > far || !seaAt(grid, p.x, p.y)) continue; list.push([d * 0.7 - (bt.out != null || aboard(w, b).length ? 4 : 0) - (mine != null && aboard(w, b).includes(mine) ? 20 : 0), 'wrap', b, p, bt.ashore]); }
  const on = sails(w), near = wild ? 20 : L0 ? 12 : raid ? 12 : 6;
  for (const e of w.query('Position', 'Health', 'Brain', 'Species')) { const p = w.get(e, 'Position'), d = gap(p, c); if (d > near || skip(e) || on.has(e) || w.has(e, 'Carcass') || !outside(w, e)) continue; list.push([d - (w.has(e, 'Person') ? 3 : 0) - (e === mine ? 20 : 0), 'grab', e, p]); }
  const hunt = hungry ? 45 : raid && !wild ? 4 : near;   // el que va a romper un pueblo no se entretiene con cada foca
  for (const o of grid.critters) { if (Math.abs(o.x - c.x) > hunt || Math.abs(o.y - c.y) > hunt || !fairC(o) || skip(o.e)) continue; const d = gap(o, c); if (d > hunt || d > near && !FOOD[o.k]) continue; list.push([d + (small(o) ? 3 : 0) - (hungry && FOOD[o.k] ? 4 : 0) - (o.e === mine ? 20 : 0), 'grab', o.e, o]); }
  if (wild || raid) { const seen = new Set(); for (const s of structures(w, grid).values()) { if (seen.has(s.e)) continue; seen.add(s.e); const p = { x: s.ax + 0.5, y: s.ay }, d = gap(p, c); if (d > far || skip(s.e) || s.st.hall || s.st.totem || KEEP.has(s.st.kind) || s.st.heart || s.st.capsule || s.st.hearth) continue; list.push([d + 2, 'house', s.e, p]); } }
  list.sort((a, b) => a[0] - b[0]);
  for (const [, k, id, p] of list.slice(0, 24)) {
    if (k === 'house') { const s = spotFor(grid, c, p.x, p.y, 1.2, ARM), q = s ?? spotFor(grid, c, p.x, p.y, 3.5, HURL); if (q) return { k: s ? 'slam' : 'throw', id, to: q, x: p.x, y: p.y, t: 0 }; M.skip = { ...M.skip, [id]: tick + 900 }; continue; }
    if (deepAt(grid, p.x, p.y)) return { k, id, x: p.x, y: p.y, t: 0 };
    const q = spotFor(grid, c, p.x, p.y, 0.8, ARM - 0.2); if (q) return { k, id, to: q, x: p.x, y: p.y, t: 0 };
    if (k === 'grab' && isE(id) && wild && w.has(id, 'Person')) { const z = spotFor(grid, c, p.x, p.y, 3.5, HURL); if (z) return { k: 'throw', id, to: z, x: p.x, y: p.y, t: 0 }; }
    M.skip = { ...M.skip, [id]: tick + 200 };
  }
  return null;
}
function drop(c, tick, no = 0) {                                           // termina lo que hacía. no: por cuánto ni mira a ese
  const M = c.kr, A = M.act; if (A && no) M.skip = { ...Object.fromEntries(Object.entries(M.skip ?? {}).filter(([, t]) => t > tick).slice(-20)), [A.id]: tick + no };
  M.act = null; M.next = tick + (enragedK(c, tick) ? 6 : 50); c.s = 'swim';
}

// ---- el susto ----
// Lo ven salir: la gente grita y corre, los animales de la orilla se van y los del agua escapan.
function dread(w, grid, c, tick, r) {
  for (const e of w.query('Species', 'Position', 'Brain', 'Health')) {
    const p = w.get(e, 'Position'); if (gap(p, c) > r || w.has(e, 'Carcass') || !outside(w, e) || ['coloso', 'atomo', 'sobek', 'aracne', 'lobizon', 'engendro', 'raigon', 'encono', 'socavon'].includes(w.get(e, 'Species').id)) continue; const b = w.get(e, 'Brain');
    remember(b, 'danger', c.x, c.y, tick, 0.6, 'kraken'); b.asleep = false;
    if (w.has(e, 'Person')) { if (b.canoe == null && !b.job?.aboard && !w.has(e, 'Soldier') && !w.has(e, 'Bow') && b.job?.type !== 'Stand') spook(w, grid, e, c, tick, false); }
    else if (!w.get(e, 'Livestock')?.penned) { b.retreat = { x: c.x, y: c.y, until: tick + 100 }; b.nextThink = tick; }
  }
  for (const b of w.query('Boat', 'Position')) if (gap(w.get(b, 'Position'), c) < r) w.get(b, 'Boat').kraken = tick;   // los que andan en bote reman a la orilla (shark-boat.js)
  for (const o of [...grid.critters]) if (o !== c && o.mi && !o.gone && (o.z ?? 0) < 1.5 && gap(o, c) < r * 0.7) { if (hooks.flee) hooks.flee(o, { x: c.x, y: c.y, k: 'kraken' }, tick); else scared(o, c.x, c.y, tick, 'kraken', 0.5); }
}

// ---- lo que hace ----
const tell = (C, text) => { C.env._kr = text; };
const splash = (x, y, rng, n = 3) => { for (let k = 0; k < n; k++) burst(x + (rng() - 0.5) * 1.2, y + (rng() - 0.5) * 0.6, 'splash', rng); };
// Le duele: lo que saca un golpe suyo. Al que está vivo después, le queda la bronca.
function hit(w, c, x, v, tick) {
  v *= vigor(c.kr, tick);
  const dead = hurtF(w, x, v * (isE(x) ? 1 : 1.4), 'kraken'); if (dead) return true;
  if (isE(x)) { const b = w.get(x, 'Brain'); b.asleep = false; b.reel = tick; provoke(w, x, c, 0.6, tick, 'dolor'); } else attacked(x, c.x, c.y, tick, 'kraken');
  hooks.struck?.(w, tick, x, c, 0.3); return false;
}
// El que tiene agarrado se defiende con lo que tiene: el armado le corta, la orca y el tiburón lo muerden.
function fights(w, c, x, rng, k = 1) {
  const v = isE(x) ? (w.has(x, 'Person') ? 5 + armedOf(w, x) * 16 : (DEFENSE[w.get(x, 'Species')?.id]?.hit ?? 2) * 0.5) : (DEFENSE[x.k]?.hit ?? 1) * 0.6; c.vh = Math.max(0, c.vh - v * k * (0.5 + rng()) / BODY.kraken);
}
const DO = {
  // Un barco: lo abraza de los costados, lo sacude y lo hunde. Los que iban arriba caen al agua y nadan hasta la orilla.
  wrap(C, A) {
    const { w, grid, rng, c, tick } = C, bt = w.get(A.id, 'Boat'), p = w.get(A.id, 'Position'); if (!bt || !p || !seaAt(grid, p.x, p.y)) return drop(c, tick);
    A.x = p.x; A.y = p.y;
    if (A.hold == null) {
      c.s = 'swim'; dive(c, gap(p, c) < 6 ? 0.5 : 0.85); if (++A.t > 1500) return drop(c, tick, 900);
      if (gap(p, c) < 2.9 && Math.abs(p.x - c.x) > 1.6 || gap(p, c) < 2 || A.to && gap(p, c) < ARM && swim(grid, c, A.to[0], A.to[1], RUSH, tick)) { A.hold = tick; A.big = bt.kind === 'cargo' || bt.kind === 'whaler'; A.px = p.x; A.py = p.y; const on = aboard(w, A.id); floatText(p.x, p.y - 1.8, on.length ? '¡El Kraken!' : '¡Crac!', '#ffb0a0'); splash(p.x, p.y, rng, 5); dread(w, grid, c, tick, 12); tell(C, on.length ? 'Unos brazos enormes salieron del mar y agarraron un barco' : 'El Kraken agarró un barco vacío'); }
      else if (!A.to || gap(p, c) > ARM) { if (tick % 20 === 0 && !deepAt(grid, p.x, p.y)) { A.to = spotFor(grid, c, p.x, p.y, 0.8, ARM - 0.2); if (!A.to) return drop(c, tick, 600); } swim(grid, c, A.to?.[0] ?? p.x, A.to?.[1] ?? p.y, RUSH, tick); }
      return;
    }
    c.s = 'wrap'; dive(c, 0.08, 0.08); const u = tick - A.hold, need = HOLD[bt.kind] ?? 80; bt.path = []; bt.moving = false; bt.sway = 1; p.x = A.px; p.y = A.py;
    if (u % 13 === 0) { splash(p.x, p.y + 0.3, rng, 2); burst(p.x + (rng() - 0.5), p.y - 0.4, 'wood', rng); thud(grid, p.x, p.y, 0.9); }
    if (!bt.sink && SHIPS.has(bt.kind) && hadEnough(w, A.id, c, mindOfC(c).bold, enragedK(c, tick), 1.6)) { bt.def.gone = true; bt.def.at = tick - 60; bt.kraken = null; count(grid, 'krakenSueltaBarco'); floatText(p.x, p.y - 1.8, '¡Lo soltó!', '#cfe8ff'); tell(C, 'La tripulación de un barco le hizo soltar el casco al Kraken'); return drop(c, tick, TPD * 0.6); }   // le dolió lo que le hicieron desde la cubierta (ship-defense.js)
    if (u % 24 === 12 && !SHIPS.has(bt.kind)) for (const e of aboard(w, A.id)) fights(w, c, e, rng);
    if (u < need) return;
    if (!bt.sink) { const on = aboard(w, A.id); for (const e of on) overside(w, grid, rng, e, p, tick); bt.sink = 0.01; bt.crew = null; bt.hands = null; floatText(p.x, p.y - 1.5, '¡Se hunde!', '#cfe8ff'); splash(p.x, p.y, rng, 6); count(grid, 'krakenBarco'); A.on = on.length; }
    bt.sink = Math.min(1, bt.sink + 1 / 45); if (bt.sink < 1) return;
    w.destroy(A.id); spend(c.kr, DEED); whirl(grid, p.x, p.y, tick); tell(C, A.on ? `El Kraken hundió un barco con ${A.on === 1 ? 'una persona' : `${A.on} personas`} a bordo` : 'El Kraken hundió un barco'); drop(c, tick);
  },
  // A uno: lo envuelve con un brazo, lo arrastra hasta el agua y lo aprieta. A los muy pesados no los mueve, pero les pega igual.
  grab(C, A) {
    const { w, grid, rng, c, tick } = C, x = byKey(w, A.id), p = x != null ? placeOf(w, x) : null;
    if (!alive(w, x) || isE(x) && !outside(w, x) || !isE(x) && (x.aloft || (x.z ?? 0) > 0.8)) { if (A.hold != null && isE(x) && w.has(x, 'Carcass') && (c.vf ?? 1) < 0.9) { c.kr.act = { k: 'feed', id: A.id, x: p.x, y: p.y, t: 0 }; return; } return drop(c, tick); }
    A.x = p.x; A.y = p.y; const d = gap(p, c);
    if (A.hold == null) {
      c.s = 'swim'; dive(c, d < 5 ? 0.35 : 0.8); if (++A.t > 700) return drop(c, tick, 900);
      if (d < (seaAt(grid, p.x, p.y) ? 2.4 : ARM)) { A.hold = tick; A.next = tick + WIND; splash(c.x, c.y, rng, 3); return; }
      if (tick % 15 === 0) { A.to = deepAt(grid, p.x, p.y) ? null : spotFor(grid, c, p.x, p.y, 0.8, ARM - 0.2); if (!A.to && !deepAt(grid, p.x, p.y)) return drop(c, tick, 300); }
      swim(grid, c, A.to?.[0] ?? p.x, A.to?.[1] ?? p.y, RUSH, tick); return;
    }
    c.s = 'grab'; dive(c, 0.1, 0.08); if (d > ARM + 1.2) { A.hold = null; return; }
    const heavy = isE(x) ? ['coloso', 'atomo', 'sobek', 'elephant'].includes(w.get(x, 'Species').id) : x.k === 'whale' && !x.young || x.k === 'dragon', v = 0.055;
    if (tick >= A.hold + 8) {
      if (!heavy && d > 1.5) { p.x += (c.x - p.x) / d * v; p.y += (c.y - p.y) / d * v; }
      if (isE(x)) { const m = w.get(x, 'Mover'), b = w.get(x, 'Brain'); if (m && !heavy) { m.path.length = 0; m.run = false; if (seaAt(grid, p.x, p.y)) m.swim = Math.max(1, m.swim || 0); } if (!heavy) { b.nextThink = tick + 3; b.label = '¡Lo agarró el Kraken!'; b.job = null; } } else { x.t = Math.max(x.t ?? 0, 4); }
    }
    if (tick < A.next) return;
    A.next = tick + (heavy ? BEAT : 13); c.hitAt = tick; if (seaAt(grid, p.x, p.y)) splash(p.x, p.y, rng, 2); else burst(p.x, p.y, 'dust', rng); if (heavy) thud(grid, p.x, p.y, 2);
    fights(w, c, x, rng); if (!hit(w, c, x, heavy ? 95 : 34, tick)) return;
    count(grid, isE(x) && w.has(x, 'Person') ? 'krakenGente' : 'krakenCaza'); if (!isE(x)) { fed(c, FOOD[x.k] ?? 0.04); drop(c, tick); }
  },
  // Come lo que agarró, tironeando con el pico.
  feed(C, A) {
    const { w, grid, rng, c, tick } = C, car = w.get(A.id, 'Carcass'), p = w.get(A.id, 'Position'); if (!car || !p || car.meat <= 0.6 || (c.vf ?? 1) >= 0.98 || ++A.t > 400 || gap(p, c) > ARM + 1) return drop(c, tick);
    c.s = 'grab'; A.hold ??= tick; A.x = p.x; A.y = p.y; dive(c, 0.15); const d = gap(p, c); if (d > 1.2) { p.x += (c.x - p.x) / d * 0.05; p.y += (c.y - p.y) / d * 0.05; }
    if (tick % 16 === 0) { const n = Math.min(car.meat, 6); car.meat -= n; fed(c, n / 90); splash(p.x, p.y, rng, 1); }
  },
  // Una casa o un muelle a los que les llega: los rompe a brazazos.
  slam(C, A) {
    const { w, grid, rng, c, tick } = C, s = houseOf(w, grid, A.id); if (!s) return drop(c, tick);
    if (A.hold == null) { c.s = 'swim'; dive(c, 0.4); if (++A.t > 6000) return drop(c, tick, 1200); if (swim(grid, c, A.to[0], A.to[1], GO * (raids(c.kr, tick) ? 1.8 : 1.4), tick)) { A.hold = tick; A.next = tick + WIND + 8; A.hits = 0; } return; }
    c.s = 'slam'; dive(c, 0.05, 0.08); aimAt(c, A); if (tick < A.next) return;
    c.hitAt = tick; A.next = tick + BEAT; A.hits++; bash(C, A.x, A.y, 0.24); if (A.hits >= (s.stone ? 4 : 2)) { fell(C, s); drop(c, tick); }
  },
  // Lo que está más lejos: saca una piedra del fondo y se la tira.
  throw(C, A) {
    const { w, grid, rng, c, tick } = C, s = houseOf(w, grid, A.id), who = s ? null : byKey(w, A.id); if (!s && (!alive(w, who) || isE(who) && !outside(w, who))) return drop(c, tick);
    if (who != null) { const p = placeOf(w, who); A.x = p.x; A.y = p.y; if (gap(p, c) > HURL + 1.5 && A.hold != null) return drop(c, tick, 300); }
    if (A.hold == null) { c.s = 'swim'; dive(c, 0.4); if (++A.t > (s ? 6000 : 1500)) return drop(c, tick, 1200); if (swim(grid, c, A.to[0], A.to[1], GO * (raids(c.kr, tick) ? 1.8 : 1.4), tick)) { A.hold = tick; A.next = tick + 30; A.hits = 0; } return; }
    c.s = 'throw'; dive(c, 0.05, 0.08); aimAt(c, A); if (tick < A.next) return;
    c.hitAt = tick; A.next = tick + 48; A.hits++; const e = s ? 0.35 : 0.8; (grid.hurls ??= []).push({ x0: c.x + (A.x > c.x ? 0.8 : -0.8), y0: c.y - 1.8, x: A.x + (rng() - 0.5) * e, y: A.y + (rng() - 0.5) * e, at: tick, dur: FLIGHT, id: s ? s.e : null, q: rng() }); count(grid, 'krakenPiedra');
    if (A.hits >= (s ? s.stone ? 5 : 3 : 2)) drop(c, tick, 260);
  },
};
const aimAt = (c, A) => { const d = Math.hypot(A.x - c.x, A.y - c.y) || 1, a = Math.atan2(c.hy ?? 0, c.hx ?? 1); let e = Math.atan2((A.y - c.y) / d, (A.x - c.x) / d) - a; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; c.hx = Math.cos(a + e * 0.08); c.hy = Math.sin(a + e * 0.08); c.face = c.hx > 0 ? 1 : -1; };
const houseOf = (w, grid, e) => { if (!w.has(e, 'Structure') || w.get(e, 'Structure').kind === 'ruin') return null; for (const s of structures(w, grid).values()) if (s.e === e) return s; return null; };
// El que iba en el barco cae al agua. Nada solo hasta la orilla (shark-boat.js, overboard: su barco ya no está).
function overside(w, grid, rng, e, q, tick) {
  const B = w.get(e, 'Brain'), p = w.get(e, 'Position'), m = w.get(e, 'Mover'), H = w.get(e, 'Health'), n = w.get(e, 'Needs'), s = rng() * 6.283;
  B.canoe = null; B.inBoat = null; B.job = null; B.over = { boat: -1, at: tick }; B.nextThink = tick + 20; B.label = '¡Al agua!'; m.path.length = 0; m.stroke = true; m.swim = 1;
  for (let k = 0; k < 8; k++) { const a = s + k * Math.PI / 4, x = q.x + Math.cos(a) * 2, y = q.y + Math.sin(a) * 1.6; if (seaAt(grid, x, y)) { p.x = x; p.y = y; break; } }
  H.hp -= H.max * (0.08 + rng() * 0.12); H.cause = 'kraken'; if (n?.warm != null) n.warm = Math.max(0.05, n.warm - 0.25); remember(B, 'danger', q.x, q.y, tick, 1, 'kraken'); splash(p.x, p.y, rng, 2);
}
export const whirl = (grid, x, y, tick) => { (grid.whirls ??= []).push({ x, y, at: tick }); if (grid.whirls.length > 6) grid.whirls.shift(); };
// Un golpe en (x, y): tiembla el suelo y a los que estaban pegados también les toca.
function bash({ w, grid, rng, c, tick }, x, y, k) {
  thud(grid, x, y, 3); floatText(x, y - 2, '¡BUM!', '#ffd98a'); for (let n = 0; n < 3; n++) { burst(x - 0.8 + rng() * 1.6, y - rng() * 1.4, 'wood', rng); burst(x - 0.8 + rng() * 1.6, y, 'dust', rng); }
  for (const e of w.query('Position', 'Health', 'Brain', 'Species')) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - x, p.y - y) > 1.4 || w.has(e, 'Carcass') || !outside(w, e)) continue; const H = w.get(e, 'Health'); hit(w, c, e, H.max * k * (0.7 + rng() * 0.6), tick); }
  dread(w, grid, c, tick, 11);
}
function fell({ w, grid, rng, tick }, s) {
  const R = grid.colosoNews ??= { news: [], destroyed: false }, inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (s.st.owners?.includes(o) || b.job?.tav === s.e); });
  topple(w, grid, s, { wreck: false }, false, R, 'kraken'); for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.2 + rng() * 0.3); H.cause = 'kraken'; b.asleep = false; b.nextThink = tick; }
  if (tick > (grid._krSaid ?? -1e9) + TPD * 0.3 || tick < grid._krSaid) { grid._krSaid = tick; R.news.push(s.st.kind === 'dock' ? 'El Kraken rompió un muelle' : 'El Kraken rompe las casas de la costa'); } spend(krakens(grid)[0]?.kr ?? {}, DEED); count(grid, 'krakenCasa');
}
// Las piedras que van por el aire. Al caer rompen lo que haya.
function rocks(w, grid, rng, tick) {
  if (!grid.hurls?.length) return; const c = krakens(grid)[0], fly = [];
  for (const r of grid.hurls) {
    if (tick < r.at) continue; if (tick < r.at + r.dur) { fly.push(r); continue; }
    if (seaAt(grid, r.x, r.y)) { splash(r.x, r.y, rng, 3); continue; }
    if (!c) continue; const C = { w, grid, rng, c, tick }; bash(C, r.x, r.y, 0.4); flatten(grid, r.x, r.y, 0.9, tick, rng, 1);
    const i = Math.floor(r.y) * grid.w + Math.floor(r.x); if (WALLS.has(grid.built[i])) breakWall(grid, i, tick);
    const s = r.id != null ? houseOf(w, grid, r.id) : null; if (!s) continue; const N = c.kr.cracks ??= {}; N[r.id] = (N[r.id] ?? 0) + 1; if (N[r.id] >= (s.stone ? 4 : 2)) { delete N[r.id]; fell(C, s); if (c.kr.act?.id === r.id) drop(c, tick); }
  }
  grid.hurls = fly;
}

// ---- su lugar ----
function pickLair(w, grid, rng, c) {
  const s = seaOf(grid), T = s?.L.tiles; if (!T?.length) return null; let best = null, bd = 1e9; const who = [];
  for (const o of grid.critters) if (!o.gone && fairC(o) && !small(o)) who.push(o); for (const o of krakens(grid)) if (o !== c) who.push(o, o, o, o, o, o); for (const b of w.query('Boat', 'Position')) who.push(w.get(b, 'Position'));
  for (let k = 0; k < 90; k++) {
    const i = T[Math.floor(rng() * T.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, f = farAt(grid, x, y); if (f < 3 || x < 4 || y < 4 || x > grid.w - 4 || y > grid.h - 4) continue;
    let v = Math.hypot(x - c.x, y - c.y) * 0.05 - Math.min(9, f) * 0.6; for (const o of who) if (Math.hypot(o.x - x, o.y - y) < LAIR) v += 1; if (v < bd) { bd = v; best = [x, y]; }
  }
  return best;
}
function calm(C) {
  const { w, grid, rng, c, tick } = C, M = c.kr;
  if (raids(M, tick) && !(tick < (M.wild ?? 0)) && !(tick < (M.hide ?? 0))) {   // le ganaron las ganas y no ve nada: recorre el mar, para el lado del humo si lo hay
    if (!M.seek || swim(grid, c, M.seek[0], M.seek[1], GO, tick) || --M.seek[2] < 0) { const q = seekSpot(w, grid, c, rng, (x, y) => deepAt(grid, x, y)); M.seek = q && [...q, 1600]; }
    if (M.seek) { c.s = 'swim'; dive(c, 0.6); return; }
  } else M.seek = null;
  if (tick < (M.wild ?? 0)) { if (tick - (M.busyAt ?? tick) > 500) M.wild = 0; dive(c, 0.3); c.s = 'swim'; if (!M.roam || swim(grid, c, M.roam[0], M.roam[1], GO, tick) || --M.roam[2] < 0) { const a = rng() * 6.283, r = 6 + rng() * 10, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; M.roam = deepAt(grid, x, y) ? [x, y, 400] : null; } return; }
  if (!M.lair || !deepAt(grid, M.lair[0], M.lair[1])) { M.lair = pickLair(w, grid, rng, c); if (M.lair) count(grid, 'krakenLugar'); else { c.s = 'lurk'; dive(c, 1); return; } }
  if (Math.hypot(M.lair[0] - c.x, M.lair[1] - c.y) > 0.6) { if (c.s === 'lurk') whirl(grid, c.x, c.y, tick); c.s = 'swim'; dive(c, 0.75); swim(grid, c, M.lair[0], M.lair[1], GO, tick); return; }
  if (c.s !== 'lurk') { c.s = 'lurk'; whirl(grid, c.x, c.y, tick); } dive(c, 1); c.sv = 0;
}

// ---- en seco ---- Se arrastra hasta el mar más cercano. Lo que hay en el camino, lo aplasta.
function haul(C) {
  const { w, grid, rng, c, tick } = C, M = c.kr; c.s = 'haul'; c.dp = 0; M.act = null; c.dry = (c.dry ?? 0) + 1;
  if (!M.sea || tick % 200 === 0 || !seaAt(grid, M.sea[0], M.sea[1])) { let bd = 1e9; M.sea = null; for (const i of seaOf(grid)?.L.tiles ?? []) { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; M.sea = [x, y]; } } }
  if (c.dry > TPD * 0.6 && tick % 20 === 0 && grid.weather !== 'rain') { c.vh = Math.max(0, c.vh - 0.006); if (c.vh <= 0) return die(c, 'fuera del agua'); }
  if (!M.sea) return; const dx = M.sea[0] - c.x, dy = M.sea[1] - c.y, d = Math.hypot(dx, dy) || 1, pull = 0.5 + 0.5 * Math.sin(tick * 0.16); c.x += dx / d * 0.03 * pull; c.y += dy / d * 0.03 * pull; c.hx = dx / d; c.hy = dy / d; c.face = dx > 0 ? 1 : -1;
  if (tick % 13 === 0) crushHomes(w, grid, c, c.x, c.y, 2, 1.5, 'kraken', 'kraken', tick, rng);
  if (tick % 39 !== 0) return; thud(grid, c.x, c.y, 1.2); burst(c.x, c.y, 'dust', rng); flatten(grid, c.x, c.y, 2.2, tick, rng, 0.9); dread(w, grid, c, tick, 12);
  for (let y = Math.floor(c.y - 2); y <= c.y + 2; y++) for (let x = Math.floor(c.x - 2); x <= c.x + 2; x++) if (grid.inside(x, y) && WALLS.has(grid.built[y * grid.w + x])) breakWall(grid, y * grid.w + x, tick);
  for (const s of structures(w, grid).values()) if (Math.hypot(s.ax + 0.5 - c.x, s.ay - c.y) < 2.2 && !KEEP.has(s.st.kind) && !s.st.hall) { bash(C, s.ax + 0.5, s.ay, 0.25); fell(C, s); break; }
  for (const e of w.query('Position', 'Health', 'Brain', 'Species')) { const p = w.get(e, 'Position'); if (gap(p, c) < 2 && !w.has(e, 'Carcass') && outside(w, e)) hit(w, c, e, 60, tick); }
}

// ---- cada paso ---- (critters.js, antes que nada de lo de los demás)
export function krakenStep(w, grid, rng, c, tick, env) {
  const M = c.kr ??= { from: 'octopus', at: tick }, C = { w, grid, rng, c, tick, env }, sea = seaAt(grid, c.x, c.y); c.vw = 1; c.cam = false;
  if (M.morph) return change(C);
  if (M.hp != null && c.vh < M.hp - 0.003) { M.hurtAt = tick; if (c.vh > 0.3) M.wild = Math.max(M.wild ?? 0, tick + 500); M.busyAt = tick; const F = foeHitting(w, c, tick), k = F?.e ?? F; if (k != null && M.by !== k && M.act?.hold == null) { M.by = k; M.act = null; M.next = tick; } } M.hp = c.vh;   // iba a otra cosa y le pegan: se da vuelta
  if (!sea) return haul(C); if (c.dry) { c.dry = 0; splash(c.x, c.y, rng, 6); M.sea = null; }
  krakenIce(grid, c, rng, tick, enragedK(c, tick));
  if (M.roar > tick) { c.s = 'roar'; dive(c, 0, 0.1); c.sv = 0; if (M.roar - tick === 40) { floatText(c.x, c.y - 3.4, '¡BLUUUOOORG!', '#ffb0a0'); thud(grid, c.x, c.y, 2.4); dread(w, grid, c, tick, 22); splash(c.x, c.y, rng, 8); } return; }
  if (c.vh < 0.28 && tick > (M.inkAt ?? -1e9) + TPD) { M.inkAt = tick; M.hide = tick + TPD * 0.5; M.wild = 0; M.act = null; for (let k = 0; k < 6; k++) (grid.inks ??= []).push({ x: c.x + (rng() - 0.5) * 3, y: c.y + (rng() - 0.5) * 2.4, at: tick, sz: 2.2, q: rng() }); floatText(c.x, c.y - 1, '¡Tinta!', '#cfc4e8'); count(grid, 'krakenTinta'); }
  if (tick < (M.hide ?? 0)) { c.vh = Math.min(1, c.vh + 0.00008); return calm(C); }
  if ((tick + c.e) % 40 === 0 && c.dp < 0.45) dread(w, grid, c, tick, 7);
  if ((tick + c.e) % EVERY === 0) { const [x, y] = M.lair ?? [c.x, c.y], food = c.vf ?? 1; crave(M, mindOfC(c), tick, { calm: !enragedK(c, tick) && food > 0.3, sees: M.act != null, why: URGE.kraken({ w, grid, tick, M, x, y, food }) }); }
  if (!M.act && tick >= (M.next ?? 0)) { M.next = tick + (enragedK(c, tick) ? 10 : 30); M.act = choose(w, grid, c, tick); if (M.act) M.busyAt = tick; }
  if (M.act) { if (M.act.hold != null) M.busyAt = tick; DO[M.act.k]?.(C, M.act); return; }
  calm(C);
}
export function krakenTick(w, grid, rng, tick) {                            // lo que sigue solo: las piedras en el aire y los remolinos
  rocks(w, grid, rng, tick); if (grid.whirls?.length) grid.whirls = grid.whirls.filter(q => tick >= q.at && tick - q.at < 140);
}

// ---- mutar y volver ----
export function change({ grid, rng, c, tick, w }) {
  const M = c.kr, m = M.morph, t = tick - m.at; c.s = 'morph'; c.sv = 0; dive(c, 0.2);
  if (t % 7 === 0) burst(c.x + (rng() - 0.5) * 2, c.y + (rng() - 0.5) * 1.4, m.dir > 0 ? 'mutagen' : 'antidote');
  if (m.dir > 0 && (t === 42 || t === 85 || t === 128)) { floatText(c.x, c.y - 0.8 - t / 60, t < 50 ? '¡Blup!' : t < 90 ? '¡Bluoorg!' : '¡BLUUUOOORG!', '#f0b0dc'); splash(c.x, c.y, rng, 3); thud(grid, c.x, c.y, t / 60); }
  if (t < (m.dir > 0 ? GROW : SHRINK)) return; M.morph = null;
  if (m.dir > 0) { M.wild = tick + WILD; M.busyAt = tick; M.roar = tick + 62; M.itch = 0; M.raidAt = NEVER; M.hp = c.vh; return; }
  const o = M.was ?? {}; c.k = 'octopus'; newKind(); c.sz = o.sz ?? 1; if (o.young && isKid(M, tick)) c.young = true; else if (o.young) c.sz = 1; if (o.agemax) { c.age = Math.max(o.age ?? 0, Math.round(c.age / c.agemax * o.agemax)); c.agemax = o.agemax; }
  c.kr = undefined; c.slim = undefined; c.s = seaAt(grid, c.x, c.y) ? 'still' : 'land'; c.t = 60; c.dp = undefined; c.den = null; c.wayTo = null; c.way = null; c.vh = Math.max(0.3, c.vh); c.ink = 0; floatText(c.x, c.y - 0.5, 'Blup...');
}

// ---- la ficha ----
const DOING = { wrap: '¡hundiendo un barco!', grab: '¡tiene a alguien entre los brazos!', slam: '¡rompiendo lo que hay en la costa a brazazos!', throw: '¡tirando piedras del fondo contra la costa!', lurk: 'hundido en su lugar, sin moverse: no deja entrar a nadie', roar: '¡sale del agua con los brazos en alto!', haul: 'fuera del agua: se arrastra hasta el mar y aplasta lo que encuentra' };
export function krakenDoing(c, tick) {
  const M = c.kr ?? {}, A = M.act; if (M.morph) return M.morph.dir > 0 ? 'se retuerce: el cuerpo le crece' : 'se encoge: está volviendo a ser un pulpo';
  if (tick < (M.hide ?? 0) && c.s !== 'haul') return 'muy lastimado: largó tinta y se fue al fondo a curarse';
  if (A && A.hold == null) return A.k === 'wrap' ? '¡va por debajo del agua hacia un barco!' : A.k === 'grab' ? '¡persiguiendo a uno!' : 'yendo hacia la costa a romper todo'; if (A?.k === 'feed') return 'comiéndose lo que agarró';
  if (M.seek) return 'inquieto: recorre el mar buscando algo que romper'; return DOING[c.s] ?? (tick < (M.wild ?? 0) ? 'furioso: busca a quién atacar' : M.lair ? 'nadando hacia su lugar, lejos de todos' : 'nadando por el fondo');
}
export function krakenThought(c, tick) {
  const M = c.kr ?? {}, A = M.act; if (M.morph) return M.morph.dir > 0 ? 'Me duelen los ocho brazos. ¿Qué me está pasando?' : 'El mar me queda grande otra vez...';
  if (c.s === 'haul') return 'Agua. ¿Dónde está el agua?'; if (tick < (M.hide ?? 0)) return 'Al fondo. Donde nadie me vea.';
  if (A?.k === 'wrap') return A.hold != null ? 'Cruje. Un poco más.' : 'Algo flota ahí arriba.'; if (A?.k === 'grab') return A.hold != null ? 'De acá no se escapa.' : 'Se mueve. Es mío.'; if (A?.k === 'feed') return 'Con un cangrejo ya no me alcanza.';
  if (A?.k === 'slam' || A?.k === 'throw') return 'Eso no estaba en mi costa. Abajo.'; if (c.s === 'lurk') return 'Silencio. Este mar es mío.'; if (M.seek) return 'Los brazos me piden algo que cruja.';
  return tick < (M.wild ?? 0) ? '¡Todos afuera de mi mar!' : 'Demasiado ruido. Más hondo.';
}
export function krakenInfo(grid, c) {
  const tick = grid.tickNow ?? 0, M = c.kr ?? {};
  return `<strong>Kraken</strong>${krakenDoing(c, tick)} · Era ${c.sex === 'F' ? 'una pulpa' : 'un pulpo'}: ${M.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno le cambió el cuerpo y la cabeza. Ya no se esconde de nadie: hunde barcos, agarra a los que andan por la orilla y les tira piedras a las casas de la costa.'}${M.lair && !M.morph ? ' Eligió un pedazo de mar para él solo.' : ''}${kidText(M)}${M.morph ? '' : itchText(M, tick)}`;
}

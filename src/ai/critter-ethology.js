// Comportamientos propios de las criaturas (patos, golondrinas, águilas, monos, cocodrilos, abejas, hormigas), como los de sus
// parientes de verdad. Los de los animales grandes están en ai/ethology.js.
// · Pata: si un zorro o una víbora se acerca al nido o a los patitos, finge un ala rota y se lo lleva lejos; después vuela.
// · Golondrinas: en época de cría, entre todas le vuelan encima al águila o al búho que pasa cerca de los nidos.
// · Mono: espulga a su compañero preferido (y ese lo busca a él); parte frutos duros con una piedra, y eso se aprende mirando.
// · Cocodrilo: la madre lleva a los recién nacidos al agua en la boca y acude cuando una cría chilla.
// · Abeja: la que encontró flores baila en el panal y las que la siguen salen derecho para allá.
// · Hormigas: unas pocas exploran; la que encuentra comida deja rastro y cada una que vuelve cargada lo refuerza.
// Lo que aprende cada una queda en ella (c.nut, c.pals, c.told...), con la partida.
import { usedToWho } from './who-scares.js?v=862';
import { onesOf } from '../world/kinds.js';
import { inEgg } from '../world/hatching.js';
import { afraid, kidThought } from '../world/croc-kids.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { SNAKES } from '../data/snake-kinds.js?v=862';
import { freezing, heatSay, isCold } from '../world/cold-blood.js?v=862';
import { floatText, burst } from '../core/fx.js';
import { aName, remember } from './mind.js';
import { fed } from '../world/vitals.js';
import { mindOfC } from '../world/critter-mind.js';
import { swarmThought } from '../world/swarms.js';
import { dryLine, stepDry } from '../world/dry-steps.js';
import { wildThought, wildText } from './wild-ethology.js';

const TPD = TICKS_PER_DAY;
const uidOf = o => o.uid ??= 1 + Math.floor(Math.random() * 2 ** 30);
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------------------------------------------------------------- abejas
// La que volvió cargada baila: las que están adentro y la siguen se acuerdan de esa flor como si la hubieran visto.
export function dance(grid, rng, b, tick) {
  const best = (b.mem?.food ?? []).reduce((m, f) => (tick - f.at < 1500 && (!m || f.at > m.at) ? f : m), null);
  if (!best || (b.load ?? 0) < 0.8) return;
  let n = 0;
  for (const q of grid.bugs ?? []) {
    if (n >= 3) break;
    if (q.k !== 'bee' || q === b || q.gone || q.hv !== b.hv || q.s !== 'in' || rng() < 0.45) continue;
    remember(q, 'food', best.x, best.y, tick, 0.45);
    q.told = tick; q.t = Math.min(q.t, 15 + Math.floor(rng() * 30)); n++;
  }
  if (n) { b.danced = tick; tally(grid, 'baileAbeja'); }
}

// ---------------------------------------------------------------- hormigas
// La exploradora camina al azar alrededor del nido hasta que se topa con algo de comer. find(x, y): lo que hay ahí.
export function scoutStep(grid, rng, b, a, home, tick, find, better) {
  const S = b.sc;
  if (S.back) {                                                         // encontró algo: vuelve derecho, dejando olor en el suelo
    if (stepDry(grid, b, home[0], home[1], 0.03, tick)) {
      if (better(S.found, a.target)) { a.target = { ...S.found, by: 'scout' }; a.trail = 0.15; a.retarget = tick + 3000; tally(grid, 'rastroHormiga'); }
      b.sc = null; b.p = 0; b.dir = 1; b.carry = false; a.scoutAt = tick;
    }
    return;
  }
  if (S.tx == null || walkTo(b, S.tx, S.ty, 0.026)) {
    const f = find(b.x, b.y);
    if (f) { S.found = f; S.back = true; return; }
    if (--S.legs <= 0) { S.back = true; S.found = null; return; }
    S.h = (S.h ?? rng() * 6.283) + (rng() - 0.5) * 1.8;                  // sigue más o menos para el mismo lado
    let tx = b.x + Math.cos(S.h) * 0.9, ty = b.y + Math.sin(S.h) * 0.9;
    if (Math.hypot(tx - home[0], ty - home[1]) > 10 || !grid.terrainPassable(Math.floor(tx), Math.floor(ty)) || !dryLine(grid, b.x, b.y, tx, ty)) { S.h += Math.PI * 0.7; tx = b.x + Math.cos(S.h) * 0.6; ty = b.y + Math.sin(S.h) * 0.6; if (!grid.terrainPassable(Math.floor(tx), Math.floor(ty)) || !dryLine(grid, b.x, b.y, tx, ty)) { tx = b.x; ty = b.y; } }
    S.tx = tx; S.ty = ty;
  }
}
function walkTo(b, x, y, v) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
  b.z = 0;
  if (d <= v) { b.x = x; b.y = y; return true; }
  b.x += dx / d * v; b.y += dy / d * v; if (Math.abs(dx) > 0.004) b.face = dx > 0 ? 1 : -1;
  return false;
}

// ---------------------------------------------------------------- pata: el ala rota
const LURES = new Set(['lion', 'fox', ...SNAKES, 'wolf']);
// ¿Le conviene hacerse la herida? Con huevos o patitos cerca y el cazador en tierra. El que ya cayó tres veces no le cree.
export function canDecoy(w, grid, c, o, d, night, tick) {
  if (c.s === 'decoy' || c.sex === 'M' || c.young || c.flock || night || !LURES.has(o.id) || d < 0.8 || (c.decoyAt ?? -1e9) > tick - 500) return false;
  const nest = c.eggs && c.nx != null && Math.hypot(c.nx - o.x, c.ny - o.y) < 6;
  const kids = onesOf(grid, 'duck').some(k => k.k === 'duck' && k.young && k.mom === c && !k.gone && gap(k, o) < 6);
  return !!(nest || kids);
}
export function startDecoy(w, grid, c, o, tick) {
  c.s = 'decoy'; c.t = 170; c.decoyAt = tick; c.foe = o.e; c.decoys = (c.decoys ?? 0) + 1; c.then = null;
  tally(grid, 'alaRota'); floatText(c.x, c.y - 0.8, '¡Cuac... cuac!', '#ffd9a0');
}
// Se arrastra aleteando con un ala, alejándose del nido y siempre un paso adelante del cazador. Devuelve true si terminó (vuela).
export function decoyStep(w, grid, rng, c, tick) {
  const p = w?.get(c.foe, 'Position'), b = w?.get(c.foe, 'Brain');
  if (!p || !w.has(c.foe, 'Health') || --c.t <= 0) { if (b) lured(w, grid, c, b, tick); return true; }
  const d = Math.hypot(p.x - c.x, p.y - c.y), hx = c.nx ?? c.x, hy = c.ny ?? c.y;
  if (d < 0.75 || Math.hypot(c.x - hx, c.y - hy) > 11) { lured(w, grid, c, b, tick); return true; }   // ya lo llevó lejos (o lo tiene encima): ¡a volar!
  const seen = b && !b.asleep && (b.eth?.fooled ?? 0) < 3;
  if (seen) b.lure = { x: c.x, y: c.y, until: tick + 25, duck: c.e };
  let ax = c.x - p.x, ay = c.y - p.y; const al = Math.hypot(ax, ay) || 1;
  const nx = c.x - hx, ny = c.y - hy, nl = Math.hypot(nx, ny) || 1;
  ax = ax / al + nx / nl * 0.8; ay = ay / al + ny / nl * 0.8;
  const v = d < 1.8 ? 0.034 : d < 3 ? 0.016 : 0.004;                      // si el zorro se queda atrás, lo espera
  const l = Math.hypot(ax, ay) || 1;
  for (const turn of [0, 0.8, -0.8, 1.7, -1.7]) {
    const ca = Math.cos(turn), sa = Math.sin(turn), ux = (ax * ca - ay * sa) / l, uy = (ax * sa + ay * ca) / l;
    if (!grid.terrainPassable(Math.floor(c.x + ux * 0.6), Math.floor(c.y + uy * 0.6))) continue;
    c.x += ux * v; c.y += uy * v; if (Math.abs(ux) > 0.1) c.face = ux > 0 ? 1 : -1; c.hx = ux; c.hy = uy; break;
  }
  if (tick % 50 === 0) { burst(c.x, c.y, 'feather'); if (rng() < 0.4) floatText(c.x, c.y - 0.7, '¡Cuac...!', '#ffd9a0'); }
  return false;
}
function lured(w, grid, c, b, tick) {
  if (!b?.lure || b.lure.duck !== c.e) return;
  b.lure = null; (b.eth ??= {}).fooled = (b.eth.fooled ?? 0) + 1; b.nextThink = tick;
  tally(grid, 'zorroEnganado');
}

// ---------------------------------------------------------------- golondrinas: entre todas
const RAPTOR = new Set(['eagle', 'owl']);
const MOB = new WeakMap();
// En vuelo y con el nido cerca: si pasa un águila (o un búho despierto), la persigue; las otras se suman.
export function mobStep(grid, rng, o, n, tick, fly3) {
  let m = MOB.get(o);
  if (!m) {
    if (tick % 10 || tick < (o.mobAt ?? 0)) return false;
    for (const r of grid.critters) {
      if (!RAPTOR.has(r.k) || r.gone || r.young || r.away || r.s === 'nest' || r.s === 'roost' || Math.hypot(r.x - n.x, r.y - n.y) > 8) continue;
      const others = onesOf(grid, 'swallow').filter(q => q.k === 'swallow' && MOB.get(q)?.r === r).length;
      if (rng() > 0.25 + mindOfC(o).bold * 0.35 + others * 0.25) { o.mobAt = tick + 60; break; }   // la primera es la más valiente; con otras se anima más
      m = { r, until: tick + 150 }; MOB.set(o, m); o.prey = null; o.mobs = (o.mobs ?? 0) + 1;
      if (!others) { tally(grid, 'golondrinasContra'); floatText(o.x, o.y - o.z - 0.3, '¡Tsiii!', '#d8e8ff'); }
      break;
    }
    if (!m) return false;
  }
  const r = m.r;
  if (r.gone || r.s === 'nest' || r.s === 'roost' || tick > m.until || Math.hypot(r.x - n.x, r.y - n.y) > 15) { MOB.delete(o); o.mobAt = tick + 700; o.mobbing = false; return false; }   // ya la echaron
  o.mobbing = true;
  const a = tick * 0.16 + (o.ph ?? 0) * 2;
  fly3(o, r.x + Math.cos(a) * 0.9, r.y + Math.sin(a) * 0.6, (r.z ?? 1) + 0.5 + Math.sin(a * 1.7) * 0.4, 0.2);
  if (gap(o, r) < 1.4) { r.mob = tick; r.mobN = Math.min(20, (r.mobN ?? 0) + 0.02); r.mobX = n.x; r.mobY = n.y; }
  return true;
}
// El águila (o el búho) con golondrinas encima: no puede cazar tranquila y se corre para otro lado. true: deja lo que hacía.
export function mobbed(grid, o, tick) {
  if (tick - (o.mob ?? -1e9) > 5) { o.mobN = 0; return false; }
  const dx = o.x - o.mobX, dy = o.y - o.mobY, d = Math.hypot(dx, dy) || 1;
  if (o.cx != null) { o.cx = Math.max(3, Math.min(grid.w - 3, o.cx + dx / d * 0.05)); o.cy = Math.max(3, Math.min(grid.h - 3, o.cy + dy / d * 0.05)); }
  if (o.mobN < 1) return false;
  o.mobN = 0; remember(o, 'danger', Math.floor(o.mobX), Math.floor(o.mobY), tick, 0.4, 'swallow'); tally(grid, 'rapazEchada');
  return true;
}

// ---------------------------------------------------------------- monos
export function palOf(o, list) {                                       // su compañero preferido de la tropa
  let best = null, bs = -1;
  for (const p of list) {
    if (p === o || p.gone || p.troop !== o.troop || (p.young && p.mom)) continue;
    const s = (o.pals?.[p.uid] ?? 0) + (p.mom === o || o.mom === p ? 0.4 : 0) - gap(o, p) * 0.06;
    if (s > bs) { bs = s; best = p; }
  }
  return best;
}
export function groomStep(grid, o, tick) {                              // los dos quietos, uno espulga al otro
  const p = (grid._monkeys ?? []).find(q => q.uid === o.groom?.uid && !q.gone);
  if (!p || p.s !== 'tree' || gap(o, p) > 1.6 || tick > o.groom.until) { o.groom = null; return; }
  o.face = p.x >= o.x ? 1 : -1;
  if (p.t < 20) p.t = 20;                                                 // el otro no se va: está en la gloria
  if (tick % 25) return;
  for (const c of [o, p]) if (c.vt?.stress) c.vt.stress = Math.max(0, c.vt.stress - 0.015);
  o.groom.n = (o.groom.n ?? 0) + 1;
  if (o.groom.n === 3) {
    tally(grid, 'espulga');
    for (const [a, b, v] of [[o, p, 0.08], [p, o, 0.14]]) {
      const P = (a.pals ??= {}); P[uidOf(b)] = Math.min(1, Math.round(((P[uidOf(b)] ?? 0) + v) * 100) / 100);
      const ks = Object.keys(P); if (ks.length > 8) { let lo = ks[0]; for (const k of ks) if (P[k] < P[lo]) lo = k; delete P[lo]; }
    }
  }
}
export const startGroom = (o, p, tick) => { o.groom = { uid: uidOf(p), until: tick + 220 }; o.s = 'tree'; o.t = 220; if (p.s === 'tree' || p.s === 'eat') { p.s = 'tree'; p.t = Math.max(p.t, 200); } };
// Los frutos duros que quedan al pie de los árboles: solo los aprovecha el que sabe partirlos con una piedra.
const NUTS = 0.22;                                                       // por árbol y por día
const nutLeft = (grid, i, tick) => { const day = Math.floor(tick / TPD), B = grid.nuts?.day === day ? grid.nuts : (grid.nuts = { day, m: new Map() }); return NUTS - (B.m.get(i) ?? 0); };
const treeOf = (grid, o) => { for (let dy = 0; dy >= -1; dy--) for (let dx = -1; dx <= 1; dx++) { const x = Math.floor(o.x) + dx, y = Math.floor(o.y) + dy; if (grid.inside(x, y) && grid.tree[y * grid.w + x]) return y * grid.w + x; } return -1; };
export function crackStep(grid, rng, o, tick) {                 // en el suelo, golpeando. true: sigue
  if (o.crack == null) {
    if (tick % 20 || o.young && o.mom) return false;
    const i = treeOf(grid, o); if (i < 0 || nutLeft(grid, i, tick) < 0.06) return false;
    if (!o.nut) {                                                       // no sabe: una vez cada tanto, al curioso se le ocurre golpear
      if (rng() < 0.012 * (0.3 + mindOfC(o).curious * 1.4)) { o.nut = 0.25; o.nutBy = 'solo'; tally(grid, 'inventaNuez'); floatText(o.x, o.y - 0.8, '¡Toc! ¿...?', '#f0e0b0'); }
      if (!o.nut) return false;                                         // (el que la descubre sigue golpeando ahí mismo)
    } else if ((o.vf ?? 1) > 0.96 || rng() > 0.6) return false;
    o.crack = i; o.cn = 0; tally(grid, 'parteNuez');
  }
  if (((o.vf ?? 1) > 0.99 && o.cn > 60) || !grid.tree[o.crack] || nutLeft(grid, o.crack, tick) < 0.03 || ++o.cn > 260) { o.crack = null; return false; }
  o.t = Math.max(o.t, 20);
  if (tick % 26 === 0) {
    burst(o.x + (o.face ?? 1) * 0.25, o.y, 'dust');
    if (rng() < 0.2 + 0.7 * o.nut) { grid.nuts.m.set(o.crack, (grid.nuts.m.get(o.crack) ?? 0) + 0.03); fed(o, 0.05); }   // se abrió
    o.nut = Math.min(1, o.nut + 0.006);
    for (const q of grid._monkeys ?? []) {                              // los que miran de cerca van aprendiendo; las crías, más rápido
      if (q === o || q.gone || q.nut || gap(q, o) > 3 || q.s === 'sleep' || q.s === 'flee') continue;
      q.nutSeen = (q.nutSeen ?? 0) + (q.young ? 0.045 : 0.02) * (0.6 + mindOfC(q).curious);
      if (q.nutSeen >= 1) { q.nut = 0.2; q.nutBy = q.mom === o ? 'mamá' : 'otro'; q.nutSeen = undefined; tally(grid, 'aprendeNuez'); floatText(q.x, q.y - (q.z ?? 0) - 0.7, '¡Ajá!', '#f0e0b0'); }
    }
  }
  if (tick % 52 === 0) floatText(o.x, o.y - 0.7, '¡Toc!', '#e8d8b0');
  return true;
}

// ---------------------------------------------------------------- cocodrilo: la madre
// Recién nacidos en el nido: los lleva al agua de a uno, en la boca. true: está ocupada en eso.
export function ferryStep(grid, o, tick, wet, waterAt) {
  if (o.s === 'eat' || o.s === 'lunge' || o.s === 'stalk') return false;
  const kids = (grid._cayoung ??= { at: -1, l: [] });
  if (kids.at !== tick) { kids.at = tick; kids.l = onesOf(grid, 'caiman').filter(c => c.k === 'caiman' && c.young && c.mom && !c.gone && !inEgg(c, tick)); }
  const mine = kids.l.filter(c => c.mom === o);
  if (!mine.length) { o.ferry = null; return false; }
  let k = mine.find(c => c.inMouth);
  if (!k) {
    k = mine.filter(c => tick - (c.born ?? 0) < TPD * 0.6 && !c.wetOnce && !c.egg).sort((a, b) => gap(a, o) - gap(b, o))[0];
    if (!k) { const cry = mine.find(c => c.cry > tick); if (!cry) { o.ferry = null; return false; }   // una cría chilla: va derecho
      if (gap(cry, o) < 1) { cry.cry = 0; o.ferry = null; return false; }
      o.ferry = 'cry'; step(o, cry.x, cry.y, 0.05); return true; }
    o.ferry = 'fetch';
    if (!step(o, k.x, k.y, 0.03)) return true;
    k.inMouth = true; tally(grid, 'cocodriloLleva');
  }
  o.ferry = 'carry';
  const at = waterAt(o.x, o.y);
  if (!at || step(o, at[0], at[1], 0.028)) { k.inMouth = false; k.wetOnce = true; k.x = o.x + 0.3; k.y = o.y; burst(k.x, k.y, 'splash'); }
  else { k.x = o.x + (o.face ?? 1) * 0.95; k.y = o.y + 0.02; k.face = o.face; }
  return true;
}
function step(o, x, y, v) {
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d <= 0.6 || d <= v) return true;
  o.x += dx / d * v; o.y += dy / d * v; if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1;
  return false;
}
export function hatchlingCry(grid, o, m, tick) {                        // se quedó sola lejos, o vio algo que le da miedo: chilla
  if (o.inMouth) return true;
  if (!o.wetOnce && tick - (o.born ?? 0) < TPD * 0.6) { if (tick % 90 === (o.uid ?? 0) % 90) floatText(o.x, o.y - 0.4, '¡ñeu!', '#e0f0b0'); return true; }   // espera en el nido
  const scared = afraid(o, tick);
  if (scared && gap(o, m) > 1.8 && !(o.cry > tick)) { o.cry = tick + 200; tally(grid, 'cocodriloLlama'); floatText(o.x, o.y - 0.4, '¡ñeu ñeu!', '#ffe0a0'); }
  return false;
}

// ---------------------------------------------------------------- en palabras
export function critterEthThought(c, tick) {
  const wild = wildThought(c, tick); if (wild) return wild;              // la playa, la laguna, el mar, el monte (ai/wild-ethology.js)
  if (c.k === 'duck' && c.s === 'decoy') return 'Me hago la que tiene un ala rota: que me siga a mí y deje a los míos en paz. Cuando esté lejos, vuelo.';
  if (c.k === 'duck' && c.young && c.mom?.s === 'decoy') return 'Mamá se lo está llevando lejos: me quedo aplastado, sin hacer ruido.';
  if (c.k === 'swallow' && c.mobbing) return '¡Fuera de acá! Entre todas le volamos encima hasta que se vaya de los nidos.';
  if ((c.k === 'eagle' || c.k === 'owl') && tick - (c.mob ?? -1e9) < 30) return 'Estas golondrinas no me dejan en paz: así no puedo cazar. Me voy para otro lado.';
  if (c.k === 'vulture' && c.sun) return 'Abro las alas al sol de la mañana: se secan y entro en calor antes de volar.';
  if (c.k === 'monkey') {
    if (c.crack != null) return c.nut < 0.5 ? 'Golpeo el fruto con la piedra... todavía me cuesta abrirlo.' : 'Apoyo el fruto, le doy con la piedra y ¡toc!: adentro está lo rico.';
    if (c.groom) return 'Le saco los bichitos del pelo a mi compañero: después él me cuida a mí.';
  }
  if (c.k === 'caiman') {
    if (c.ferry === 'carry') return 'Llevo a mi cría en la boca, con cuidado de no apretar, hasta el agua.';
    if (c.ferry === 'fetch') return 'Están naciendo: los saco del nido y los llevo al agua de a uno.';
    if (c.ferry === 'cry') return '¡Chilla una de mis crías! Voy.';
    if (c.inMouth) return 'Mamá me lleva en la boca al agua.';
    if (c.cry > tick) return '¡Mamá! ¡Mamá!';
    if (freezing(c) || (isCold(c) && !['stalk', 'lunge', 'eat', 'drag', 'fetch'].includes(c.s))) return c.s === 'bask' ? 'Por fin un poco de sol. No me muevo hasta entrar en calor.' : heatSay(c);
    const kid = kidThought(c); if (kid) return kid;                      // el cocodrilito, en lo suyo (world/croc-kids.js)
  }
  if (c.sw) return swarmThought(c);
  if (c.k === 'bee') {
    if (c.s === 'in' && tick - (c.danced ?? -1e9) < 80) return 'Bailo para mostrarles a las otras dónde están las flores que encontré.';
    if (tick - (c.told ?? -1e9) < 400 && (c.s === 'go' || c.s === 'in')) return 'Seguí el baile de una compañera: ya sé para qué lado volar.';
  }
  if (c.k === 'ant' && c.s !== 'float' && c.shoreAt != null) return mindOfC(c).nervous > 0.5 ? 'Agua por todos lados. Me quedo en la orilla hasta que baje.' : 'El agua me cortó el camino a casa. Espero un poco más y, si no baja, me meto.';
  if (c.k === 'ant' && c.s === 'lost' && c.drying == null) return 'Se borró el olor de la hilera: vuelvo sola al hormiguero.';
  if (c.k === 'ant' && c.sc) return c.sc.back ? (c.sc.found ? '¡Encontré comida! Vuelvo dejando rastro para que me sigan.' : 'No encontré nada: vuelvo al nido.') : 'Ando explorando sola, a ver si encuentro algo de comer.';
  return '';
}
export function critterEthText(c, tick, list) {
  const out = [], wild = wildText(c); if (wild) out.push(wild);
  const near = usedToWho(c).map(k => aName(k)); if (near.length) out.push(`Se acostumbró a que pase cerca ${near.length > 1 ? `${near.slice(0, -1).join(', ')} o ${near.at(-1)}` : near[0]}: ya no se va tan pronto`);
  if (c.k === 'duck' && c.decoys) out.push(`Fingió un ala rota ${c.decoys === 1 ? 'una vez' : `${c.decoys} veces`} para alejar a un cazador`);
  if (c.k === 'swallow' && c.mobs) out.push(`Le hizo frente a ${c.mobs === 1 ? 'una rapaz' : `${c.mobs} rapaces`} con las demás`);
  if (c.k === 'monkey') {
    if (c.nut) out.push(`Sabe partir frutos con una piedra (${c.nut > 0.7 ? 'lo hace muy bien' : c.nut > 0.4 ? 'le sale bastante bien' : 'está practicando'}; ${c.nutBy === 'solo' ? 'se le ocurrió' : c.nutBy === 'mamá' ? 'lo aprendió mirando a su madre' : 'lo aprendió mirando a otro'})`);
    else if (c.nutSeen > 0.1) out.push('Mira cómo otros parten frutos con una piedra: todavía no le sale');
    const top = Object.entries(c.pals ?? {}).sort((a, b) => b[1] - a[1])[0], p = top && (list ?? []).find(q => q.uid === +top[0] && !q.gone);
    if (p) out.push(`Se espulga sobre todo con ${p.sex === 'F' ? 'una hembra' : 'un macho'} de su tropa`);
  }
  return out.join(' · ');
}

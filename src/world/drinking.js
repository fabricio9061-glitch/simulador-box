// Sed de las criaturas chicas: todas toman agua. Las que viven en el agua o en la orilla (patos, ranas, tortugas,
// cangrejos, tiburones) la tienen siempre a mano; los bichos se arreglan con el rocío de la mañana, el néctar y la
// lluvia; el resto, cuando tiene sed, va a buscarla: el mono baja del árbol por el tronco y camina hasta la orilla, el
// jaguar y el oso hormiguero caminan hasta el agua, el búho, el águila y el buitre bajan a la orilla y la golondrina
// y el murciélago toman al ras del agua, en vuelo. Si no encuentran agua, se mueren de sed (vitals.js).
import { nearestWater, drinkableNear, drink, lakeAt } from './lakes.js';
import { groundVia } from './ground-path.js';
import { bestMemory, dangerAt } from '../ai/mind.js';
import { cruise } from './bite.js';
import { dareFor } from '../ai/dare.js';
import { mindOfC } from './critter-mind.js';

const THIRSTY = 0.42;
// Cómo va a tomar agua cada una: velocidad, cuánto se aleja a buscarla, cuándo (y desde qué estado) y cómo se la ve
// mientras va (go) y mientras toma (sip). fly: vuela y después vuelve a donde estaba; skim: toma al ras, sin posarse.
const TRIP = {
  monkey: { v: 0.045, r: 45, from: ['forage'], when: env => !env.night, go: 'walk', sip: 'forage', dusk: true, name: 'El mono' },
  jaguar: { v: 0.03, r: 60, from: ['walk'], when: () => true, go: 'walk', sip: 'rest', name: 'El jaguar' },
  anteater: { v: 0.03, r: 45, from: ['walk'], when: () => true, go: 'walk', sip: 'dig', name: 'El oso hormiguero' },
  tortoise: { v: 0.014, r: 35, from: ['walk'], when: env => env.hour > 7.5 && env.hour < 17.5, go: 'walk', sip: 'sip', name: 'La tortuga de tierra' },
  parrot: { v: 0.08, r: 70, from: ['perch'], when: env => env.hour >= 6 && env.hour < 18.5, go: 'fly', sip: 'sip', fly: true, dusk: true, name: 'El loro' },
  toucan: { v: 0.06, r: 60, from: ['perch'], when: env => env.hour >= 6 && env.hour < 18.5, go: 'fly', sip: 'sip', fly: true, dusk: true, name: 'El tucán' },
  owl: { v: 0.08, r: 70, from: ['perch', 'fly'], when: env => env.owlNight, go: 'fly', sip: 'eat', fly: true, name: 'El búho' },
  eagle: { v: 0.09, r: 80, from: ['soar', 'nest'], when: env => env.hour >= 7 && env.hour < 18, go: 'home', sip: 'eat', fly: true, name: 'El águila' },
  vulture: { v: 0.07, r: 80, from: ['soar', 'nest'], when: env => env.hour >= 7 && env.hour < 18, go: 'home', sip: 'wait', fly: true, name: 'El buitre' },
  swallow: { v: 0.11, r: 50, from: ['fly'], when: env => env.hour >= 6 && env.hour < 19, go: 'fly', sip: 'fly', fly: true, skim: true, name: 'La golondrina' },
  bat: { v: 0.1, r: 50, from: ['out'], when: () => true, go: 'out', sip: 'out', fly: true, skim: true, name: 'El murciélago' },
};
export const drinksAway = k => !!TRIP[k];
// ¿Le toca ir a tomar? Cuando tiene sed; el mono, que de noche no baja del árbol, de tarde va aunque tenga poca, así no pasa
// la noche seco.
export const wantsDrink = (o, env) => (o.vw ?? 1) < (TRIP[o.k]?.dusk && env.hour >= 14 ? 0.62 : THIRSTY);

// Un casillero con agua dulce al lado de (x, y), para tomar al ras.
function wetBeside(grid, x, y) {
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const nx = x + dx, ny = y + dy; if (!grid.inside(nx, ny)) continue;
    const i = ny * grid.w + nx, L = lakeAt(grid, i);
    if (L && !L.sea && grid.lakeWet[i]) return [nx, ny];
  }
  return null;
}
const treeOver = (grid, x, y) => [-1, 0, 1].some(d => grid.inside(x, y + d) && !!grid.tree[(y + d) * grid.w + x]);   // un árbol ahí, arriba (su tronco) o abajo (su copa) lo taparía
// Otro lugar de la orilla, al lado del mismo agua, sin árbol encima.
function clearShore(grid, wet, p) {
  let best = p, bd = 99;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = p[0] + dx, y = p[1] + dy; if (!grid.inside(x, y)) continue;
    const i = y * grid.w + x;
    if (treeOver(grid, x, y) || lakeAt(grid, i) || !grid.terrainPassable(x, y) || !wetBeside(grid, x, y)) continue;
    const d = Math.hypot(x - p[0], y - p[1]); if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
}
// Las orillas a las que no hay por dónde llegar (del otro lado del mar o de un barranco): por unas horas prueba con otra. Antes elegía siempre
// la misma, la más cercana, y se moría de sed.
const cutOff = new WeakMap(), LATER = 2400;
const farShores = (o, tick) => { const l = (cutOff.get(o) ?? []).filter(a => a.until > tick); l.length ? cutOff.set(o, l) : cutOff.delete(o); return l; };
function move3(c, tx, ty, tz, v) {
  const dx = tx - c.x, dy = ty - c.y, dz = tz - (c.z ?? 0), d = Math.hypot(dx, dy, dz);
  if (d <= v) { c.x = tx; c.y = ty; c.z = tz; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.z = (c.z ?? 0) + dz / d * v;
  if (Math.abs(dx) > 0.01) c.face = dx > 0 ? 1 : -1;
  return false;
}
function end(o, back) {
  const d = o.dk; o.dk = null; o.climb = false;
  if (back) { o.s = d.ss; o.t = d.st ?? 0; } else { o.s = d.ss; o.t = 0; }
}

// Cada tick, antes de lo suyo: si está yendo a tomar agua (o le toca ir), se encarga esto y devuelve true.
export function drinkStep(grid, rng, o, tick, env) {
  const T = TRIP[o.k];
  if (!T || o.gone || o.mom || (o.k === 'jaguar' && o.z > 0.3) || (o.young && (o.inNest || o.s === 'nest' || o.s === 'roost'))) return false;
  const d = o.dk;
  if (!d) {
    if (!wantsDrink(o, env) || !T.from.includes(o.s) || !T.when(env) || (o.dkNo ?? 0) > tick || (tick + Math.floor(o.ph * 7)) % 10) return false;
    // Va a la orilla más cercana, menos donde la asustaron (salvo que tenga mucha sed: ahí el miedo pasa a segundo plano).
    // Si no encuentra ninguna cerca, va a la aguada que recuerda, aunque quede lejos.
    const desperate = (o.vw ?? 1) < 0.25, r = T.r * (desperate ? 2.5 : 1);
    // Cada una se anima en su momento: la valiente antes (ai/dare.js).
    const dare = dareFor(o.vw ?? 1, mindOfC(o)), fear = dare < 0.6 ? (o.mem?.danger ?? []).find(m => dangerAt(o, m.x, m.y, tick) * (1 - dare) > 0.6) : null;
    const bad = o.dkBad && tick < o.dkBad.until ? o.dkBad : fear ?? null, no = farShores(o, tick), shun = bad ? [bad, ...no] : no;
    let p = nearestWater(grid, Math.floor(o.x), Math.floor(o.y), r, shun);   // con mucha sed busca más lejos
    const known = !p && bestMemory(o, 'water', o.x, o.y, r * 2.5, tick);
    if (known) p = nearestWater(grid, known.x, known.y, 4, no);
    let wet = p && wetBeside(grid, p[0], p[1]);
    if (wet && treeOver(grid, p[0], p[1])) { p = clearShore(grid, wet, p); wet = wetBeside(grid, p[0], p[1]); }   // que no quede tapado por un árbol de la orilla
    if (!p || !wet) { o.dkNo = tick + 250; return false; }                 // no hay agua cerca: más tarde vuelve a probar
    const [px, py] = T.skim ? [wet[0] + 0.5, wet[1] + 0.5] : [p[0] + 0.5 + (wet[0] - p[0]) * 0.42, p[1] + (wet[1] < p[1] ? 0.08 : wet[1] > p[1] ? 0.96 : 0.6)];   // en la orilla, al borde del agua (no adentro)
    const via = T.fly ? [] : groundVia(grid, o.x, o.y, p[0] + 0.5, p[1] + 0.5, 8000, o);   // caminando: rodea los lagos (no cruza el agua)
    if (!via) { cutOff.set(o, [...no, { x: p[0], y: p[1], until: tick + LATER }]); o.dkNo = tick + (no.length < 8 ? 20 : 250); return false; }
    o.dk = { x: px, y: py, wx: wet[0], wy: wet[1], ph: 'go', ss: o.s, st: o.t, sx: o.x, sy: o.y, sz: o.z ?? 0, t: 0, via };
    o.s = T.go; o.via = null;
    return true;
  }
  if (o.s !== T.go && o.s !== T.sip) { o.dk = null; return false; }       // algo la apuró (un cazador, una alarma): deja el agua para después
  d.t++;
  if (d.ph === 'go') {
    const z = T.skim ? 0.15 : 0;
    if (!T.fly) {
      // Rendido (nadó, caminó mucho): primero descansa; el agua, después (salvo que se esté muriendo de sed).
      if ((o.ve ?? 1) < 0.06 && (o.vw ?? 1) > 0.2) { o.dkNo = tick + 400; end(o); return true; }
      // Ya está en tierra al lado del agua (llegó por otro lado, o el lago creció y lo corrió): toma acá mismo.
      const fx = Math.floor(o.x), fy = Math.floor(o.y), L = grid.terrainPassable(fx, fy) && !lakeAt(grid, fy * grid.w + fx) ? drinkableNear(grid, fx, fy) : null;
      if (L && (!d.via?.length || Math.hypot(d.x - o.x, d.y - o.y) < 6)) { d.ph = 'sip'; d.t = 0; o.s = T.sip; d.via = null; const wt = wetBeside(grid, fx, fy); if (wt) { d.wx = wt[0]; d.wy = wt[1]; o.face = wt[0] + 0.5 >= o.x ? 1 : -1; } return true; }
      // No avanza (el agua le tapó el camino, va y viene): deja esa orilla y prueba otra más tarde.
      const left = Math.hypot(d.x - o.x, d.y - o.y) + (d.via?.length ?? 0) * 3;
      if (d.best == null || left < d.best - 0.5) { d.best = left; d.bestAt = d.t; }
      else if (d.t - d.bestAt > 400) { o.dkBad = { x: d.wx, y: d.wy, until: tick + 2400 }; o.dkNo = tick + 200; end(o); return true; }
    }
    if (!T.fly && d.via?.length) {                                       // caminando: primero los puntos del camino por tierra
      if (move3(o, d.via[0][0], d.via[0][1], 0, T.v)) d.via.shift();
      if (d.t > 3000) { o.dkNo = tick + 600; end(o); }
      return true;
    }
    if (!T.fly) {                                                        // caminando: si se cruza agua o un barranco, desiste
      const dd = Math.hypot(d.x - o.x, d.y - o.y) || 1, nx = o.x + (d.x - o.x) / dd * 0.5, ny = o.y + (d.y - o.y) / dd * 0.5;
      if (dd > 1.3 && !grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { o.dkNo = tick + 600; end(o); return true; }
    }
    if ((T.fly && !T.skim ? cruise(o, d.x, d.y, z, T.v, move3) : move3(o, d.x, d.y, T.fly ? z : 0, T.v)) || d.t > 3000) {
      if (d.t > 3000) { o.dkNo = tick + 600; end(o); return true; }
      d.ph = 'sip'; d.t = 0; o.s = T.sip;
      o.face = d.wx + 0.5 >= o.x ? 1 : -1;
    }
    return true;
  }
  if (d.ph === 'sip') {
    const L = drinkableNear(grid, Math.floor(o.x), Math.floor(o.y)) ?? (T.skim ? lakeAt(grid, d.wy * grid.w + d.wx) : null);
    if (!L || L.sea) { o.dkNo = tick + 200; d.ph = T.fly ? 'back' : 'done'; if (!T.fly) end(o); return true; }   // el agua bajó
    if (T.skim) {                                                        // pasa rozando el agua de un lado al otro
      const a = d.t * 0.12; o.x = d.wx + 0.5 + Math.cos(a) * 0.6; o.y = d.wy + 0.5 + Math.sin(a) * 0.25; o.z = 0.1 + Math.abs(Math.sin(a)) * 0.15;
      o.face = Math.sin(a) < 0 ? 1 : -1;
    }
    const sip = T.skim ? 0.02 : 0.008;
    o.vw = Math.min(1, (o.vw ?? 1) + sip); drink(grid, L, sip * 0.2);
    if (o.vw >= 0.98) { if (T.fly) { d.ph = 'back'; o.s = T.go; } else end(o); }
    return true;
  }
  if (d.ph === 'back') {                                                 // vuelve a la rama, al nido o al cielo de donde vino
    if ((T.skim ? move3(o, d.sx, d.sy, d.sz, T.v) : cruise(o, d.sx, d.sy, d.sz, T.v, move3)) || d.t > 6000) end(o, true);
    return true;
  }
  end(o); return true;
}

// Lo que se guarda: a mitad del viaje, queda donde estaba antes de ir (las que vuelan) haciendo lo de siempre.
export function packDrink(c, o) {
  if (!c.dk) return;
  o.s = c.dk.ss; o.t = 0;
  if (TRIP[c.k]?.fly) { o.x = c.dk.sx; o.y = c.dk.sy; o.z = c.dk.sz; }
}
export function drinkText(c) {
  const T = TRIP[c.k];
  if (!T || !c.dk) return null;
  if (c.k === 'parrot' && c.dk.ph === 'sip') return 'tomando agua y mordisqueando el barro de la orilla';
  return c.dk.ph === 'go' ? 'yendo a tomar agua' : c.dk.ph === 'sip' ? (T.skim ? 'tomando agua al ras, en vuelo' : 'tomando agua en la orilla') : 'volviendo después de tomar agua';
}

// ---- oso hormiguero ----
// Va caminando de hormiguero en hormiguero, escarba con las garras y lame las hormigas con la lengua larga. Si se las come todas, el hormiguero se muere.
// Qué hace en cada momento lo decide él (ai/anteater-mind.js); acá está el cuerpo: cómo lo hace.
// El de verdad tiene un olfato buenísimo, recorre muchos nidos por día, un rato corto en cada uno, y anda por una zona grande que conoce. Por eso cada uno
// lleva su mapa (o.nests: x, y, cuándo estuvo, y si lo encontró casi vacío) y lo que aprendió arriba del lomo de su madre se lo lleva puesto.
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { bedC, FRESH } from '../ai/sleep.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { dislike, homeward, goingHome } from './habitat.js';
import { lineDry, groundVia } from './ground-path.js';
import { fordXY } from './ford.js';
import { dryBody, dryNear } from './waterline.js';
import { antEaten } from './insects.js';
import { fed } from './vitals.js';
import { feedYoung } from './critter-life.js';
import { die, mindOfC } from './critter-mind.js';
import { dangerAt } from '../ai/mind.js';
import { labor } from './critter-birth.js';
import { burst } from '../core/fx.js';
import { anteaterWant, feelSun, bedHour, sting, bears, inHeat, lets, nerve, leaves, PREG } from '../ai/anteater-mind.js';

function move(o, tx, ty, v) {
  v *= o.sk ?? 1; const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d <= v) { o.x = tx; o.y = ty; return true; }
  o.x += dx / d * v; o.y += dy / d * v; o.hx = dx / d; o.hy = dy / d; if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1; return false;
}
const NESTS = 14, POOR = 2 * TICKS_PER_DAY;
const nestAt = (o, a) => { const N = o.nests; if (N) for (let i = 0; i < N.length; i += 4) if (N[i] === a.x && N[i + 1] === a.y) return i; return -1; };
function noteNest(o, a, tick, poor) {
  const N = (o.nests ??= []), i = nestAt(o, a); if (i >= 0) N.splice(i, 4);
  N.push(a.x, a.y, tick, poor ? 1 : 0); if (N.length > NESTS * 4) N.splice(0, 4);   // el que hace más que no visita es el que olvida
}
// Las hormigas que andan alrededor de uno donde ya estuvo hoy: ese rastro no lleva a nada nuevo.
const been = (o, x, y, tick) => { const N = o.nests; if (N) for (let i = 0; i < N.length; i += 4) if (Math.abs(N[i] - x) < 7 && Math.abs(N[i + 1] - y) < 7 && tick - N[i + 2] < 0.6 * POOR) return true; return false; };
const nestSmell = a => 10 + Math.min(14, a.ants * 0.45);                    // cuantas más hormigas, de más lejos lo huele
// De qué lado se para a escarbar: el más cercano al que se pueda llegar caminando, y por dónde. null: no hay forma.
function wayToHill(grid, o, a) {
  const k = a.x + 0.5 > o.x ? -1 : 1;
  for (const [dx, dy] of [[0.7 * k, 0.7], [-0.7 * k, 0.7], [0, 1.2], [0.9 * k, 0.3]]) {
    const x = a.x + 0.5 + dx, y = a.y + dy; if (!grid.terrainPassable(Math.floor(x), Math.floor(y))) continue;
    const via = groundVia(grid, o.x, o.y, x, y, 4000, o); if (via) return { x, y, via };
  }
  return null;
}
// Con hambre y sin olor a hormigas: camina derecho hacia donde todavía no estuvo, no da vueltas en el mismo lugar.
function newGround(grid, rng, o) {
  const rivals = onesOf(grid, 'anteater').filter(q => q.k === 'anteater' && q !== o && !q.gone && !q.young && Math.hypot(q.x - o.x, q.y - o.y) < 14);   // vive solo: al que huele cerca, le deja la zona
  const N = o.nests ?? [], to = o.bent ??= rng() * 6.283, all = [];       // o.bent: el rumbo que lleva
  for (let k = 0; k < 14; k++) {
    const a = rng() * 6.283, r = 7 + rng() * 15, x = Math.floor(o.x + Math.cos(a) * r), y = Math.floor(o.y + Math.sin(a) * r);
    if (!grid.inside(x, y) || !grid.terrainPassable(x, y)) continue;
    let s = rng() * 3 - (dislike(grid, 'anteater', o.x, o.y, x, y, o.likes) ? 6 : 0) + Math.cos(a - to) * 5 + r * 0.15;
    for (let i = 0; i < N.length; i += 4) s -= Math.max(0, 10 - Math.hypot(N[i] - x, N[i + 1] - y)) * 0.5;
    for (const q of rivals) s += (Math.min(16, Math.hypot(q.x - x, q.y - y)) - Math.min(16, Math.hypot(q.x - o.x, q.y - o.y))) * 0.35;   // donde ya anda otro, los nidos están lamidos
    all.push([s, x + 0.5, y + 0.6]);
  }
  for (const [, x, y] of all.sort((p, q) => q[0] - p[0]).slice(0, 4)) {
    const via = groundVia(grid, o.x, o.y, x, y, 4000, o); if (!via) continue;
    o.bent = Math.atan2(y - o.y, x - o.x); o.via = via.length ? via : null; o.tx = x; o.ty = y; return true;
  }
  o.bent = rng() * 6.283; return false;
}
// Los que ya vivían acá cuando empieza la isla conocen los hormigueros de su zona.
export const knowsArea = (grid, o, r = 34) => { for (const a of liveHills(grid)) if (Math.hypot(a.x - o.x, a.y - o.y) < r) noteNest(o, a, -TICKS_PER_DAY, false); return o; };
export const liveHills = grid => (grid.anthills ?? []).filter(a => !a.dead);
export function newAnteater(grid, rng, x, y, extra = {}) {
  return being({ k: 'anteater', x, y, z: 0, s: 'walk', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, tx: x, ty: y, hill: null, last: null, ate: 0, sex: rng() < 0.5 ? 'M' : 'F', ...extra });
}
const free = (o, t = 0) => { o.s = 'walk'; o.hill = null; o.via = null; o.t = t; o.tx = o.x; o.ty = o.y; };
const far = (o, a) => Math.hypot(a.x - o.x, a.y - o.y);
// Con hambre y comida a mano no espera a dormir todo: se levanta en cuanto le da el cuerpo para llegar (caminar cansa unos 0,016 por casilla).
const canReach = (grid, o, tick) => { const vf = o.vf ?? 1, vs = o.vs ?? 1; if (vf > 0.4 || vs < 0.2) return false; const [a] = pickHill(grid, o, tick); return !!a && !o.skip?.has(a) && vs > 0.15 + far(o, a) * 0.016 + vf * 0.2; };
// Lo que tiene al alcance de la nariz o de la memoria: el hormiguero que más le conviene, o de dónde viene el olor.
function pickHill(grid, o, tick) {
  let best = null, bd = 90; const hungry = Math.max(0, 0.5 - (o.vf ?? 0.5)) * 2, N = o.nests;
  const sc = (o.scent?.k === 'ant' || o.scent?.k === 'termite') && tick - o.scent.seen < 200 ? o.scent : null, mem = o.mem?.food ?? [];
  for (const a of liveHills(grid)) {
    const raw = Math.hypot(a.x - o.x, a.y - o.y), i = nestAt(o, a);
    const known = i >= 0 || raw < nestSmell(a) || (sc && Math.hypot(sc.x - a.x, sc.y - a.y) < 3) || mem.some(m => Math.abs(m.x - a.x) <= 2 && Math.abs(m.y - a.y) <= 2);
    if (!known || raw < nestSmell(a) && a.ants < 5) continue;             // de cerca huele que ahí no queda casi nadie
    const ago = i >= 0 ? tick - N[i + 2] : 1e9;                          // el que visitó hace un rato todavía está alborotado; al que encontró casi vacío le da días para reponerse
    const poor = i >= 0 && N[i + 3] && !(raw < nestSmell(a) && a.ants >= (a.sp === 'termite' ? 12 : 9));   // lo dejó casi vacío, pero si ahora huele que se repuso, vuelve
    if (poor && ago < (0.2 + 0.8 * Math.min(1, (o.vf ?? 1) * 1.3)) * POOR) continue;               // ahí no queda casi nada: mejor buscar uno nuevo que ir y venir por un lengüetazo
    // Al que huele cerca le nota también cuántas hay. Y el que se va de una zona porque ahí no le alcanzaba no vuelve a los mismos de siempre, salvo que no haya otra.
    const d = raw + (poor ? 70 * Math.max(0, 1 - ago / POOR) : 28 * Math.max(0, 1 - ago / (0.7 * TICKS_PER_DAY)) * (1 - 0.6 * hungry)) + (o.skip?.has(a) ? 200 : 0) + (raw < nestSmell(a) ? Math.max(0, 10 - a.ants) * 1.5 : 0)
      + (o.mv && i >= 0 && raw >= nestSmell(a) && ago < 2.5 * TICKS_PER_DAY ? 40 : 0) + Math.min(1.5, dangerAt(o, a.x, a.y, tick)) * 20 * (1 - hungry);
    if (d < bd) { bd = d; best = a; }
  }
  return [best, sc];
}
// Dónde echarse: seco, y mejor abajo de algo que lo tape (los de verdad buscan matas y monte). El nervioso camina más por un buen lugar.
function pickBed(grid, o, tick) {
  const m = mindOfC(o), cx = Math.floor(o.x), cy = Math.floor(o.y); let best = null, bs = -1e9;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const x = cx + dx, y = cy + dy; if (!grid.inside(x, y) || y < 1 || !grid.passable(x, y) || grid.tree[y * grid.w + x]) continue;
    let cover = 0; for (const [a, b] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) if (grid.inside(x + a, y + b)) { const i = (y + b) * grid.w + x + a; if (grid.tree[i]) cover += 0.5; if (grid.bush[i]) cover += 0.6; }
    const s = Math.min(1.5, cover) * (0.4 + m.nervous * 0.6) - Math.hypot(dx, dy) * 0.08 * (1.4 - (o.vs ?? 1)) * 1.4 - dangerAt(o, x, y, tick) * 0.8;
    if (s > bs && dryBody(grid, x + 0.5, y + 0.6, 0.4)) { bs = s; best = [x + 0.5, y + 0.6]; }
  }
  if (!best) { const p = dryNear(grid, o.x, o.y, 0.45, (x, y) => grid.terrainPassable(x, y), 6, 0); return p ? [p[0] + 0.5, p[1] + 0.5] : [o.x, o.y]; }
  return best;
}
function goTo(grid, o, x, y, nodes = 4000) { const via = groundVia(grid, o.x, o.y, x, y, nodes, o); if (!via) return false; o.via = via.length ? via : null; o.tx = x; o.ty = y; return true; }
function stroll(grid, rng, o, far) {
  for (let k = 0; k < 8; k++) {
    const x = Math.floor(o.x + (rng() - 0.5) * far), y = Math.floor(o.y + (rng() - 0.5) * far);
    if (grid.inside(x, y) && grid.terrainPassable(x, y) && (k > 6 || !dislike(grid, 'anteater', o.x, o.y, x, y, o.likes))) { o.tx = x + 0.5; o.ty = y + 0.6; o.via = null; return; }
  }
}
// Dos que se plantan: parados en dos patas, uno enfrente del otro. Termina cuando uno afloja.
function standoff(grid, rng, o, q, tick) {
  const mine = nerve(o) + rng() * 0.3, his = nerve(q) + rng() * 0.3, close = Math.abs(mine - his) < 0.12, ends = tick + 70 + Math.floor(rng() * 60) + (close ? 80 : 0);
  o.face = q.x >= o.x ? 1 : -1; q.face = -o.face; o.chaseAt = q.chaseAt = tick + 1500; (grid.eth ??= {}).hormigueroSePlanta = (grid.eth.hormigueroSePlanta ?? 0) + 1;
  for (const [a, win] of [[o, mine >= his], [q, his > mine]]) { a.s = 'rear'; a.want = 'Spar'; a.hill = null; a.via = null; a.t = ends - tick; a.yields = win ? 0 : close ? 2 : 1; a.rivE = a === o ? q.e : o.e; }
}
function away(grid, rng, o, q) {
  o.bent = Math.atan2(o.y - q.y, o.x - q.x); if (!newGround(grid, rng, o)) stroll(grid, rng, o, 14);
}
// Hace lo que quiere hacer.
function act(grid, rng, o, tick, env) {
  const [hill, sc] = pickHill(grid, o, tick), was = o.want, [want, to] = anteaterWant(grid, rng, o, tick, env, { hill });
  o.t = 60 + Math.floor(rng() * 60);
  if (want !== 'Eat') o.hill = null;
  switch (want) {
    case 'Eat': {
      if (o.hill && !o.hill.dead && was === 'Eat' && !(hill && hill !== o.hill && far(o, hill) < nestSmell(hill) && far(o, hill) < far(o, o.hill) * 0.6)) return;   // ya iba para uno, y en el camino no huele otro bastante más cerca
      const way = hill && wayToHill(grid, o, hill);
      if (way) { o.hill = hill; o.tx = way.x; o.ty = way.y; o.via = way.via.length ? way.via : null; return; }
      if (hill) (o.skip ??= new Set()).add(hill);                          // no hay por dónde llegar
      o.hill = null;
      if (sc && !been(o, sc.x, sc.y, tick) && lineDry(grid, o.x, o.y, sc.x, sc.y)) { o.tx = sc.x; o.ty = sc.y; o.via = null; return; }   // el olor viene de allá
      if (was === 'Eat' && (o.via || Math.hypot(o.tx - o.x, o.ty - o.y) > 1)) return;                                    // sigue el rumbo que traía
      const on = o.mv && !goingHome(o) ? leg(grid, rng, o, o.mv, 7) : null;   // se va de la zona: siempre para el mismo lado (ai/moving.js)
      if (on) { [o.tx, o.ty] = on; o.via = null; } else if (!newGround(grid, rng, o)) stroll(grid, rng, o, 26);
      if (rng() < 0.1) o.skip = null;                                      // con el tiempo vuelve a probar
      return;
    }
    case 'Sleep': case 'Rest': {
      if (was === want && dryBody(grid, o.x, o.y, 0.4)) { o.via = null; o.tx = o.x; o.ty = o.y; o.s = 'sleep'; return; }   // ya caminó bastante buscando: se echa acá
      const p = (o.vs ?? 1) < 0.08 && dryBody(grid, o.x, o.y, 0.4) ? [o.x, o.y] : pickBed(grid, o, tick); if (!goTo(grid, o, p[0], p[1], 600)) { o.via = null; o.tx = o.x; o.ty = o.y; }
      o.t = 500; return;
    }
    case 'Court': {
      const d = Math.hypot(to.x - o.x, to.y - o.y);
      if (d > 1.7) { const s = to.x >= o.x ? -1 : 1; if (!goTo(grid, o, to.x + s, to.y + 0.05) && !goTo(grid, o, to.x, to.y)) { o.shunE = to.e; o.shunAt = tick; } o.t = d > 12 ? 120 : 40; return; }
      o.via = null; o.tx = o.x; o.ty = o.y; o.face = to.x >= o.x ? 1 : -1; o.t = 40;
      if (tick < (o.stayTo ?? 0) || !inHeat(grid, to, env) || to.s === 'sleep') return;   // ya andan juntos, o ella está durmiendo: espera
      to.look = { x: o.x, y: o.y, until: tick + 60 };
      if (lets(to, o, rng)) {
        o.stayE = to.e; to.stayE = o.e; o.stayTo = to.stayTo = tick + Math.round(TICKS_PER_DAY * (0.3 + rng() * 0.4)); o.calls = 0; to.exE = o.e;
        to.preg = tick; to.bredYear = env.year; to.mate = o; tallyMove(grid, 'hormigueroPareja');
      } else { o.calls = (o.calls ?? 0) + 1; o.shunE = to.e; o.shunAt = tick; tallyMove(grid, 'hormigueroNo'); to.s = 'rear'; to.hill = null; to.via = null; to.yields = 0; to.rivE = o.e; to.t = 50; to.face = o.x >= to.x ? 1 : -1; away(grid, rng, o, to); }
      return;
    }
    case 'Spar':
      if (Math.hypot(to.x - o.x, to.y - o.y) > 1.8) { if (!goTo(grid, o, to.x + (to.x >= o.x ? -1.3 : 1.3), to.y)) o.chaseAt = tick + 600; o.t = 30; return; }
      if (to.s === 'walk' || to.s === 'dig') standoff(grid, rng, o, to, tick); else o.chaseAt = tick + 300;
      return;
    case 'Hide': if (to) { away(grid, rng, o, to); o.chaseAt = tick + 400; } else if (!newGround(grid, rng, o)) stroll(grid, rng, o, 20); o.t = 160; return;
    case 'Explore': if (was !== 'Explore' || Math.hypot(o.tx - o.x, o.ty - o.y) < 0.5) stroll(grid, rng, o, 12); return;
    default: o.via = null; o.tx = o.x; o.ty = o.y;                        // se rasca, quieto
  }
}
export function anteaterStep(grid, rng, o, tick, env) {
  if (o.young && o.mom) {                                               // la cría viaja montada en el lomo de la madre
    const m = o.mom;
    if (m.nests && (tick + o.e) % 200 === 0) o.nests = [...m.nests];        // desde el lomo aprende dónde queda cada hormiguero
    if (m.gone) { o.mom = null; o.young = false; o.z = 0; free(o); return null; }   // se quedó huérfana: se las arregla sola (si puede)
    if ((tick + o.e) % 200 === 0 && m.s === 'walk' && leaves(o, tick)) {
      o.young = false; o.mom = null; o.z = 0; free(o); o.x = m.x + 0.5 * -m.face; if (!grid.terrainPassable(Math.floor(o.x), Math.floor(o.y))) o.x = m.x; o.owl = m.owl; o.chaseAt = m.chaseAt = tick + TICKS_PER_DAY; if (m.mate && m.preg == null) m.mate = null;
      return 'La cría del oso hormiguero se animó: se bajó del lomo de su madre y se fue por su cuenta';
    }
    o.face = m.face; o.x = m.x; o.y = m.y + 0.01; o.z = 0.24; o.s = m.s === 'sleep' ? 'sleep' : 'ride';
    return null;
  }
  if (o.preg != null && tick - o.preg > PREG && !o.lab && (o.s === 'walk' || o.s === 'sleep')) { o.preg = undefined; labor(o, tick); return null; }
  if (tick % 100 === 53) {
    feelSun(o, env, 100);
    if (goingHome(o)) { /* va para su bioma: lo sigue homeward */ }      // días sin dar con un hormiguero: se va a otra zona
    else if (o.mv) { if ((o.vf ?? 1) > 0.7) settle(o, tick); else if (tick - o.mv.at > 5 * TICKS_PER_DAY) o.mv = null; }
    else if (restless(o, 100)) { setOff(o, tick, rng); o.skip = null; tallyMove(grid, 'hormigueroSeVa'); }
  }
  if (o.s === 'sleep') {                                                 // duerme hasta que se le pasa el sueño; echado sin dormir, hasta que se le pasa el cansancio
    if (o.want === 'Rest' ? (o.ve ?? 1) >= FRESH || (o.vf ?? 1) < 0.2 : !bedC(o, bedHour(o, env)) || (o.vf ?? 1) < 0.5 && (o.vs ?? 1) > 0.45 + (o.vf ?? 1) * 0.5 || (tick + o.e) % 60 === 0 && canReach(grid, o, tick)) { free(o); o.skip = null; }   // con hambre se levanta antes, aunque no sea su hora
    return null;
  }
  if (o.s === 'rear') {
    if (--o.t > 0) { if (tick % 45 === 0) burst(o.x, o.y, 'dust'); return null; }
    const q = onesOf(grid, 'anteater').find(c => c.e === o.rivE && !c.gone); free(o);
    if (!q) return null;
    if (o.yields) { o.lostAt = tick; if (o.yields === 2) o.vh = Math.max(0.2, (o.vh ?? 1) - 0.06); o.want = 'Hide'; away(grid, rng, o, q); o.t = 260; }   // afloja y se va (si estuvo parejo, se lleva un rasguño)
    else if (q.yields) o.chased = (o.chased ?? 0) + 1;
    return null;
  }
  if (o.s === 'dig') {
    const a = o.hill; if (!a || a.dead) { free(o); return null; }
    a.alarm = tick + 120;                                               // salen todas a defender el nido
    if (tick % 20 === 0) {
      fed(o, 0.05); feedYoung(grid, o, 0.05); o.ate++; o.sting = (o.sting ?? 0) + sting(o, a);
      for (const b of grid.bugs ?? []) if ((b.k === 'ant' || b.k === 'termite') && b.a === a && !b.gone && Math.hypot(b.x - o.x, b.y - o.y) < 1.6 && rng() < 0.5) die(b, 'oso hormiguero');
      const T = a.sp === 'termite';
      if (a.ants < (T ? 9 : 6) * Math.min(1, 0.3 + (o.vf ?? 1))) { noteNest(o, a, tick, true); o.last = a; free(o); return null; }   // casi no salen: por tan poco no vale la pena (con hambre, insiste más)
      if (antEaten(a, rng() < (T ? 0.35 : 0.7) ? 1 : 0)) {   // una lamida son miles de verdad: acá, menos de una; en el termitero saca menos: los soldados tapan las bocas y muerden
        o.last = a; free(o); return `El oso hormiguero se comió todas las hormigas del ${a.name}: el hormiguero quedó vacío`;
      }
      if (tick % 60 === 0) burst(a.x + 0.5, a.y + 0.6, 'dust');
      if (o.sting > bears(o) || (o.vf ?? 0) >= 0.97) { noteNest(o, a, tick, false); tallyMove(grid, 'hormigueroCorto'); o.last = a; free(o); }   // las picaduras ya molestan más que el hambre: a otro. Así nunca los acaba
    }
    return null;
  }
  o.s = 'walk';
  if (o.hill?.dead) free(o);
  if (--o.t <= 0 && !goingHome(o)) act(grid, rng, o, tick, env);
  if (o.s !== 'walk') return null;
  if (!o.hill && (goingHome(o) || tick % 50 === 7)) {                     // en un bioma que no es el suyo: se va (habitat.js)
    const p = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y)); if (p) { [o.tx, o.ty] = p; o.via = null; }
  }
  const eager = o.want === 'Eat' ? 0.015 * Math.min(1, Math.max(0, 0.7 - (o.vf ?? 1)) * 4) : o.want === 'Sleep' ? 0.006 : 0;
  const v = o.hill || goingHome(o) || o.want === 'Court' || o.want === 'Hide' || o.want === 'Spar' ? 0.027 : 0.012 + eager;   // el que pasea va despacio; el que busca con hambre, a paso de viaje, con la nariz al piso
  const gx = o.via?.length ? o.via[0][0] : o.tx, gy = o.via?.length ? o.via[0][1] : o.ty;   // el camino que rodea el agua, de punto en punto
  const dd = Math.hypot(gx - o.x, gy - o.y) || 1, len = Math.min(0.5, dd), nx = o.x + (gx - o.x) / dd * len, ny = o.y + (gy - o.y) / dd * len;   // mira medio paso adelante
  if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny)) && !(o.ford && fordXY(grid, nx, ny))) {           // agua en el camino: rodea o prueba otro hormiguero
    if (o.hill && !(tick - (o.redo ?? -1e9) < 200)) {                      // se corrió del camino (fue a tomar agua, lo empujaron): lo busca de nuevo desde acá antes de darse por vencido
      o.redo = tick; const w = wayToHill(grid, o, o.hill); if (w) { o.tx = w.x; o.ty = w.y; o.via = w.via.length ? w.via : null; return null; }
    }
    if (o.hill) (o.skip ??= new Set()).add(o.hill);
    const tired = o.want === 'Sleep' || o.want === 'Rest'; free(o); if (tired) o.s = 'sleep';   // no llega a donde quería: se echa acá
    return null;
  }
  if (!move(o, gx, gy, v)) return null;
  if (o.via?.length) { o.via.shift(); if (!o.via.length) o.via = null; return null; }
  if (o.hill) { o.s = 'dig'; o.sting = 0; o.face = o.hill.x + 0.5 >= o.x ? 1 : -1; }
  else if (o.want === 'Sleep' || o.want === 'Rest') { o.s = 'sleep'; o.t = 60; }
  else if ((o.want === 'Eat' || o.want === 'Explore' || o.want === 'Hide') && o.t > 25) o.t = o.want === 'Eat' ? 1 : 25;   // llegó: mira qué hay
  return null;
}
// Qué está haciendo, para la ficha.
export function anteaterText(o) {
  const cub = o.young && o.mom;
  const doing = cub ? 'montado en el lomo de su madre' : o.s === 'dig' ? `escarbando el ${o.hill?.name ?? 'hormiguero'} y lamiendo hormigas` : o.s === 'sleep' ? o.want === 'Rest' ? 'echado, tapado con la cola' : 'durmiendo hecho un ovillo, tapado con la cola'
    : o.s === 'rear' ? 'parado en dos patas, mostrando las garras' : o.hill ? `yendo al ${o.hill.name}`
    : { Court: 'siguiendo a una hembra', Hide: 'alejándose de otro de los suyos', Spar: 'yendo a plantarse frente a otro macho', Sleep: 'buscando un lugar tapado para dormir', Rest: 'buscando dónde echarse', Groom: 'rascándose con la garra', Eat: 'buscando hormigas con la nariz pegada al suelo' }[o.want] ?? 'paseando con la nariz pegada al suelo';
  return `<strong>${cub ? 'Cría de oso hormiguero' : 'Oso hormiguero'}</strong>${doing} · Come hormigas con su lengua larga y pegajosa; si se come todas, el hormiguero se muere. Con fresco anda de día; si de día pasa mucho calor, sale de noche`;
}

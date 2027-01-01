// Volver nadando de la isla de hielo. Ahí no hay pasto, ni agua dulce, ni tierra para cavar: el animal de tierra que queda en ella (lo soltaron, o cruzó
// solo) se tiene que ir. La nutria tiene lo suyo (LeaveIce, ai/otters.js) y focas, pingüinos y osos polares viven ahí.
// Casi todos los animales de tierra saben nadar aunque no lo hagan nunca: un alce cruza más de ocho kilómetros de mar abierto de un tirón y descansa en
// los islotes que encuentra (Science Norway); el elefante nada por horas; el perezoso avanza tres veces más rápido en el agua que en tierra; el erizo
// flota bien pero se cansa (a-z-animals.com). Todos con la cabeza afuera, y el que está agotado flota y avanza menos.
// Nadie los manda: cada uno junta ganas (hambre, frío, el rato que lleva ahí, ver irse a otro) contra el miedo que le da el agua (su carácter, y cuánto
// falta contra lo bien que nada su especie). Se para en el borde, duda, y se tira. Cansado, se sube a un hielo flotante a recuperar fuerzas.
import { onesOf } from './kinds.js';
import { B, FIRST_LAND } from './biomes.js';
import { MinHeap } from '../core/heap.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { burst } from '../core/fx.js';
import { isleTile } from './ice-isle.js';
import { bergAt } from './icebergs.js?v=879';
import { mindOf } from '../ai/mind.js';
import { mindOfC, die } from './critter-mind.js';
import { goTo, walking } from '../ai/meerkats.js';
import { lifeStage } from '../entities/spawn.js';

// Casillas por paso: cuánto nada cada especie. El que no está, V.
export const V = 0.032, SWIM = {
  moose: 0.05, unicorn: 0.045, deer: 0.045, bear: 0.045, wolf: 0.042, dog: 0.04, boar: 0.042, pig: 0.038, cerdoli: 0.04, elephant: 0.036, lion: 0.036, gorilla: 0.016, sobek: 0.045, socavon: 0.04, encono: 0.04, raigon: 0.04, amasijo: 0.04, engendro: 0.04, lobizon: 0.05, aracne: 0.04, atomo: 0.04, coloso: 0.04, bigfoot: 0.042, cow: 0.036, fox: 0.035, goat: 0.03, sheep: 0.027, cat: 0.028,
  rabbit: 0.028, mouse: 0.02, chicken: 0.018, meerkat: 0.022, ratel: 0.034, aardvark: 0.034, snake: 0.036, viper: 0.024, cobra: 0.032, boa: 0.036,
  jaguar: 0.045, anteater: 0.036, monkey: 0.028, sloth: 0.024, mole: 0.03, squirrel: 0.03, hedgehog: 0.02, tortoise: 0.018, chameleon: 0.018, lizard: 0.03, scorpion: 0.016, crab: 0.022,
};
const SMALL = new Set(['anteater', 'tortoise', 'crab', 'scorpion', 'mole', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'monkey', 'sloth', 'jaguar']);
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const ISLET = 60;                                                         // un pedacito de tierra más chico que esto no es adonde volver
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const seaTile = (grid, i) => i >= 0 && !!grid.lakeWet?.[i] && !!grid.lakes?.[grid.lakeId?.[i] ?? -1]?.sea;

// Cuánto falta hasta la tierra firme desde cada casilla de la isla y del mar. Se rehace si cambia el terreno. null: no hay isla de hielo.
export function wayBack(grid) {
  const { map, w, h } = grid, N = w * h, now = grid.tickNow ?? 0, c = grid._back;
  if (c && c.v === (map.version ?? 0) && c.lakes === grid.lakes && now >= c.at && now - c.at < 3000) return c.D;
  let D = null;
  if (map.painted?.includes(B.iceisle)) {
    const land = i => map.bio[i] >= FIRST_LAND && !isleTile(map, i) && !seaTile(grid, i) && grid.passable(i % w, (i / w) | 0, false), big = new Int8Array(N), q = new MinHeap(), done = new Uint8Array(N);
    for (let s = 0; s < N; s++) if (!big[s] && land(s)) {                  // los pedazos de tierra, y si son grandes
      const L = [s]; big[s] = -1;
      for (const i of L) for (let k = 0; k < 4; k++) { const x = i % w + N8[k][0], y = ((i / w) | 0) + N8[k][1], j = y * w + x; if (grid.inside(x, y) && !big[j] && land(j)) { big[j] = -1; L.push(j); } }
      if (L.length >= ISLET) for (const i of L) big[i] = 1;
    }
    D = new Float32Array(N).fill(Infinity);
    for (let i = 0; i < N; i++) if (big[i] === 1) { D[i] = 0; const x = i % w, y = (i / w) | 0; if (N8.some(([a, b]) => grid.inside(x + a, y + b) && seaTile(grid, i + b * w + a))) q.push(i, 0); }
    while (q.size) {
      const i = q.pop(); if (done[i]) continue; done[i] = 1;
      const x = i % w, y = (i / w) | 0;
      for (const [a, b] of N8) {
        const X = x + a, Y = y + b, j = Y * w + X; if (!grid.inside(X, Y) || done[j] || D[j] === 0) continue;
        const isle = isleTile(map, j); if (isle ? !grid.passable(X, Y, false) : !seaTile(grid, j)) continue;
        if (a && b && (D[y * w + X] === Infinity || D[Y * w + x] === Infinity)) continue;   // sin cortar esquinas
        const d = D[i] + (isle ? 0.6 : 1) * (a && b ? 1.414 : 1); if (d < D[j]) { D[j] = d; q.push(j, d); }
      }
    }
  }
  grid._back = Object.defineProperty(grid, '_back', { value: null, writable: true, configurable: true, enumerable: false })._back = { v: map.version ?? 0, lakes: grid.lakes, at: now, D };
  return D;
}
// Bajando por esa cuenta desde la casilla i, la n-ésima (o antes, si stop dice que hasta ahí).
function down(grid, D, i, n, stop = null) {
  const w = grid.w;
  for (let k = 0; k < n; k++) {
    let b = i; const x = i % w, y = (i / w) | 0;
    for (const [a, c] of N8) { const j = (y + c) * w + x + a; if (grid.inside(x + a, y + c) && D[j] < D[b] && (!a || !c || (D[y * w + x + a] < Infinity && D[(y + c) * w + x] < Infinity))) b = j; }
    if (b === i || stop?.(b)) break;
    i = b;
  }
  return i;
}

// ---- las ganas y el miedo ----
// o: donde guarda lo suyo (Brain o la criatura). m: su carácter. Devuelve true cuando se decide.
function dares(o, id, m, food, far, tick, mates) {
  o.iced ??= tick;
  const cold = Math.max(0, -(o.cal ?? 0)) + (o.warm != null ? Math.max(0, 1.6 * (1 - o.warm / 0.7)) : 0);
  const want = 0.9 * (1 - food) + 0.7 * cold + 0.2 * (m?.curious ?? 0.5) + 1.1 * (tick - o.iced) / TICKS_PER_DAY + 0.3 * mates;
  const fear = 0.3 + 0.35 * (m?.nervous ?? 0.5) - 0.2 * (m?.bold ?? 0.5) + far / ((SWIM[id] ?? V) * 9000);
  return want > fear;
}
// Con cuánta energía se anima: el que nada despacio tarda más y necesita salir bien descansado.
const breath = (id, far) => Math.min(0.8, 0.3 + far / (SWIM[id] ?? V) * 0.0003);
const hesitates = m => 40 + Math.round(220 * (m?.nervous ?? 0.5) * (1.2 - (m?.bold ?? 0.5)));

// ---- en el agua ----
// Un paso. p: posición; s: lo del viaje ({ to, rest }); tired: 0 a 1. Devuelve 'swim', 'ice' (arriba de un hielo flotante), 'rest', 'land' o 'lost'.
function stroke(grid, D, p, s, v, tired, tick) {
  const i = tileOf(grid, p.x, p.y); if (i < 0 || !(D[i] < Infinity)) return 'lost';
  if (D[i] === 0) return 'land';
  const ice = bergAt(grid, p.x, p.y, 0.95);
  if (ice && (tired > 0.62 || s.rest)) {                                  // cansado y arriba de un hielo: se queda, y el hielo lo lleva
    s.rest = tired > 0.3; if (s.ice?.id === ice.id) { p.x += ice.x - s.ice.x; p.y += ice.y - s.ice.y; }
    s.ice = { id: ice.id, x: ice.x, y: ice.y }; if (s.rest) return 'rest';
  } else { s.ice = null; s.rest = false; }
  if (!s.to || tick >= s.at || Math.hypot(s.to[0] - p.x, s.to[1] - p.y) < 0.5) {
    const j = down(grid, D, i, 3); s.to = [j % grid.w + 0.5, ((j / grid.w) | 0) + 0.5]; s.at = tick + 90;
    if (!straight(grid, D, p, s.to)) { const n = down(grid, D, i, 1); s.to = [n % grid.w + 0.5, ((n / grid.w) | 0) + 0.5]; }
  }
  const dx = s.to[0] - p.x, dy = s.to[1] - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, v * (tired > 0.97 ? 0.45 : tired > 0.8 ? 0.75 : 1));
  s.hx = (s.hx ?? dx / d) * 0.92 + dx / d * 0.08; s.hy = (s.hy ?? dy / d) * 0.92 + dy / d * 0.08;   // dobla de a poco
  const q = Math.hypot(s.hx, s.hy) || 1, X = p.x + s.hx / q * k, Y = p.y + s.hy / q * k, ok = D[tileOf(grid, X, Y)] < Infinity;
  if (ok && d > 1) { p.x = X; p.y = Y; } else { p.x += dx / d * k; p.y += dy / d * k; }
  if (Math.abs(dx) > 0.15) p.face = dx > 0 ? 1 : -1;
  return ice ? 'ice' : isleTile(grid.map, tileOf(grid, p.x, p.y)) ? 'isle' : 'swim';
}
function straight(grid, D, p, to) { const n = Math.ceil(Math.hypot(to[0] - p.x, to[1] - p.y) * 3); for (let k = 1; k <= n; k++) if (!(D[tileOf(grid, p.x + (to[0] - p.x) * k / n, p.y + (to[1] - p.y) * k / n)] < Infinity)) return false; return true; }
const SAYS = { swim: 'Nada hacia la costa', ice: 'Cruza por arriba de un hielo flotante', rest: 'Descansa sobre un hielo flotante', isle: 'Baja del hielo al agua' };

// ---- los animales grandes ----
const herdSwims = (w, e, id, p) => { let n = 0; for (const o of w.query('Brain', 'Species')) if (o !== e && w.get(o, 'Brain').job?.type === 'SwimHome' && w.get(o, 'Species').id === id) { const q = w.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 14) n++; } return Math.min(2, n); };
const kidsHere = (w, grid, e) => { const L = []; for (const k of w.query('Family', 'Health', 'Brain')) if (w.get(k, 'Family').mother === e && !w.has(k, 'Carcass') && lifeStage(w, k) === 'young') { const q = w.get(k, 'Position'), i = tileOf(grid, q.x, q.y); if (i >= 0 && isleTile(grid.map, i)) L.push(k); } return L; };
// Su madre, si está viva y en la isla o en el mar cruzando con ella. Si ya llegó a la costa, null: la cría sale sola a seguirla.
function momHere(w, grid, e) {
  const M = w.get(e, 'Family')?.mother; if (M == null || !w.has(M, 'Health') || w.has(M, 'Carcass')) return null;
  const q = w.get(M, 'Position'), at = tileOf(grid, q.x, q.y); return at >= 0 && (isleTile(grid.map, at) || w.get(M, 'Brain').crossing) ? M : null;
}
export function iceExitScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), m = w.get(e, 'Mover'), id = w.get(e, 'Species').id, i = tileOf(grid, p.x, p.y);
  if (id === 'otter' || i < 0) return;
  const isle = isleTile(grid.map, i), sea = !isle && seaTile(grid, i);
  if (b.crossing && sea) { for (const k in o) o[k] = 0; o.SwimHome = 5; return; }   // en el medio del mar no se pone a hacer otra cosa (tampoco al abrir una partida guardada)
  if (b.crossing) { b.crossing = null; if (!isle) { m.stroke = false; m.swim = 0; } }
  if (!isle) { b.iced = undefined; return; }
  if (w.has(e, 'Livestock') && w.get(e, 'Livestock').penned || b.inDen || b.kit) return;
  const D = wayBack(grid); if (!D || !(D[i] < Infinity)) return;
  if (b.job?.type === 'SwimHome') { o.SwimHome = 1.25; o.Alert = 0; return; }
  const n = w.get(e, 'Needs'), mom = lifeStage(w, e) === 'young' ? w.get(e, 'Family')?.mother : null;
  if (mom != null && w.has(mom, 'Health') && !w.has(mom, 'Carcass')) {      // la cría no se larga sola: va cuando va la madre
    const j = w.get(mom, 'Brain').job, q = w.get(mom, 'Position'), at = tileOf(grid, q.x, q.y);
    if (j?.type === 'SwimHome') { o.SwimHome = 2.6; return; }
    if (at >= 0 && isleTile(grid.map, at)) return;
  }
  if (n.energy < breath(id, D[i]) || tick < (b.iceNo ?? 0)) return;           // cansado, primero duerme
  if (kidsHere(w, grid, e).some(k => w.get(k, 'Brain').inDen || w.get(k, 'Brain').kit)) return;   // tiene crías que todavía no caminan
  if (dares(b, id, mindOf(w, e), n.hunger, D[i], tick, herdSwims(w, e, id, p))) o.SwimHome = 0.95 + 0.5 * Math.min(1, b.warm != null ? 1 - b.warm : Math.max(0, -(b.cal ?? 0)));   // helado, no espera al sol
}
export const ICE_EXIT_JOBS = {
  SwimHome: {
    label: 'Se va de la isla de hielo',
    start(ctx, e, job) {
      const { w, grid } = ctx, p = w.get(e, 'Position'), D = wayBack(grid), i = tileOf(grid, p.x, p.y); job.t = 0; job.s = {}; job.ok = !!D && D[i] < Infinity; if (!job.ok) return;
      if (!isleTile(grid.map, i)) { job.phase = 'swim'; return; }
      const s = down(grid, D, i, 400, j => !isleTile(grid.map, j)); job.edge = [s % grid.w, (s / grid.w) | 0]; job.phase = 'go';
      if (s !== i) job.ok = goTo(ctx, e, job.edge[0], job.edge[1], { maxNodes: 4000 }) !== false;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), p = w.get(e, 'Position'), n = w.get(e, 'Needs'), id = w.get(e, 'Species').id;
      if (!job.ok) { b.iceNo = tick + 200; return 'FAIL'; }
      if (job.phase === 'go') { job.label = 'Busca el borde del hielo: se quiere ir'; if (walking(ctx, e)) return 'RUNNING'; job.phase = 'look'; job.t = 0; job.wait = lifeStage(w, e) === 'young' ? 20 : hesitates(mindOf(w, e)); return 'RUNNING'; }
      if (job.phase === 'look') {
        const late = kidsHere(w, grid, e).some(k => { const q = w.get(k, 'Position'); return Math.hypot(q.x - p.x, q.y - p.y) > 4; });
        job.label = late && job.t > 20 ? 'Espera a su cría para tirarse al agua' : 'Mira el agua y no se anima';
        const mom = lifeStage(w, e) === 'young' ? momHere(w, grid, e) : null;
        if (mom != null) { const j = w.get(mom, 'Brain').job; if (j?.type !== 'SwimHome') return 'FAIL'; if (j.phase !== 'swim') { job.label = 'Espera en el borde a que se tire su madre'; return 'RUNNING'; } }   // nunca antes que ella
        if (++job.t < job.wait || (late && job.t < job.wait + 500)) return 'RUNNING';
        if (late && (b.iceKid = (b.iceKid ?? 0) + 1) < 5) { b.iceNo = tick + 150; return 'FAIL'; }   // no vino: vuelve a buscarla (recién a la quinta se va sin ella)
        job.phase = 'swim'; b.crossing = 1; m.path.length = 0; burst(p.x, p.y, 'splash', rng);
      }
      const D = wayBack(grid), v = (SWIM[id] ?? V) * (lifeStage(w, e) === 'young' ? 0.8 : 1); b.crossing = 1; m.path.length = 0; m.vx = m.vy = 0; b.asleep = false; m.run = false; m.stroke = true;
      const r = D ? stroke(grid, D, p, job.s, v, 1 - n.energy, tick) : 'lost';
      if (r === 'land') { m.swim = 0; b.crossing = null; b.iced = undefined; count(grid, 'dejaElHielo'); burst(p.x, p.y, 'splash', rng); return 'DONE'; }
      if (r === 'lost') { b.crossing = null; m.stroke = false; m.swim = 2; b.iceNo = tick + 400; return 'FAIL'; }
      const wet = r === 'swim' ? 1 : 0; if (wet && !m.swim) burst(p.x, p.y, 'splash', rng); m.swim = wet;
      if (r === 'rest') n.energy = Math.min(1, n.energy + 0.0012); else if (wet) n.energy = Math.max(0, n.energy - 0.00016);
      job.label = r === 'swim' && n.energy < 0.05 ? 'Está agotado: flota y avanza de a poco' : SAYS[r];
      if (wet && n.energy <= 0 && (job.weak = (job.weak ?? 0) + 1) > 2500) { const H = w.get(e, 'Health'); H.hp = 0; H.cause = 'ahogado'; }
      return 'RUNNING';
    },
    end(ctx, e) { const m = ctx.w.get(e, 'Mover'), p = ctx.w.get(e, 'Position'); m.stroke = false; if (!m.aloft) m.swim = seaTile(ctx.grid, tileOf(ctx.grid, p.x, p.y)) ? 2 : 0; },   // si lo cortan en el medio, sigue a la orilla más cercana (flood.js)
  },
};
export function iceExitThought(w, e) {
  const b = w.get(e, 'Brain'), j = b?.job; if (j?.type !== 'SwimHome') return b?.iced != null && !j ? 'Acá no hay nada para comer. Del otro lado del agua hay tierra.' : '';
  return j.phase === 'go' ? 'Acá no hay nada para comer: todo es hielo. Me voy.' : j.phase === 'look' ? 'Está helada, y no veo el fondo... pero acá no me puedo quedar.' : j.s?.rest ? 'No doy más. Junto fuerzas y sigo.' : w.get(e, 'Needs').energy < 0.1 ? 'No siento las patas. Falta poco. Falta poco.' : 'No mirar para abajo. La costa está ahí.';
}

// ---- las criaturas chicas ----
// Un paso. true: lo usó en irse. o.cross: { ph: 'go' | 'look' | 'swim', ... }.
export function iceExitStep(grid, rng, o, tick) {
  if (!SMALL.has(o.k) || o.aloft || o.gone) return false;
  const i = tileOf(grid, o.x, o.y), X = o.cross; if (i < 0) return false;
  const isle = isleTile(grid.map, i);
  if (!X) {
    if (!isle) {
      if (o.iced == null) return false;
      if (seaTile(grid, i)) o.cross = { ph: 'swim', s: {} }; else o.iced = undefined;   // al abrir una partida guardada sigue nadando desde donde estaba
      return !!o.cross;
    }
    if (o.mom && !o.mom.gone) { if (!o.mom.cross || o.k !== 'jaguar') return false; }   // a cuestas va con su madre; el cachorro de jaguar la sigue a nado
    else if ((tick + Math.floor((o.ph ?? 0) * 10)) % 20 || o.eggs) return false;
    const D = wayBack(grid); if (!D || !(D[i] < Infinity)) return false;
    if (!o.mom && (o.ve ?? 1) < breath(o.k, D[i]) - 0.15) return false;
    if (!o.mom && !dares(o, o.k, mindOfC(o), o.vf ?? 0.7, D[i], tick, onesOf(grid, o.k).some(c => c !== o && c.k === o.k && c.cross && Math.hypot(c.x - o.x, c.y - o.y) < 14) ? 1 : 0)) return false;
    if (o.k === 'mole') { o.deep = false; o.s = 'up'; o.home = o.site = null; o.next = null; }
    if (o.k === 'monkey' || o.k === 'sloth') { o.climb = false; }
    o.z = 0; o.mv = null; o.cross = { ph: 'go', s: {} }; return true;
  }
  const D = wayBack(grid); if (!D || !(D[i] < Infinity)) { o.cross = null; o.stroke = false; return false; }
  if (X.ph !== 'swim' && D[i] === 0) { o.cross = null; o.iced = undefined; return false; }   // lo levantaron y lo dejaron en tierra
  const v = SWIM[o.k] ?? V; o.z = 0;
  if (X.ph === 'go') {
    const j = down(grid, D, i, 2, q => !isleTile(grid.map, q)), tx = j % grid.w + 0.5, ty = ((j / grid.w) | 0) + 0.5, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (!isle || (j === i && d < 0.2)) { X.ph = 'look'; X.t = hesitates(mindOfC(o)); return true; }
    const k = Math.min(d, v * 0.7); o.x += dx / d * k; o.y += dy / d * k; if (Math.abs(dx) > 0.1) o.face = dx > 0 ? 1 : -1; if (['mole', 'squirrel', 'hedgehog', 'scorpion', 'chameleon', 'lizard', 'crab'].includes(o.k)) { o.hx = dx / d; o.hy = dy / d; } return true;
  }
  if (X.ph === 'look') { if (--X.t > 0) return true; X.ph = 'swim'; burst(o.x, o.y, 'splash', rng); }
  const r = stroke(grid, D, o, X.s, v, 1 - (o.ve ?? 1), tick), wet = r === 'swim'; X.on = r;
  if (r === 'land' || r === 'lost') {
    o.swim = 0; o.cross = null; o.iced = undefined; o.stroke = false; o.tx = o.x; o.ty = o.y; if (r === 'land') count(grid, 'dejaElHielo'); burst(o.x, o.y, 'splash', rng);
    if (['jaguar', 'tortoise', 'monkey'].includes(o.k)) { o.hx = o.x; o.hy = o.y; }   // su territorio empieza acá
    return true;
  }
  if (['mole', 'squirrel', 'hedgehog', 'scorpion', 'chameleon', 'lizard', 'crab'].includes(o.k)) { o.hx = X.s.hx ?? 1; o.hy = X.s.hy ?? 0; }
  o.swim = wet ? 2 : 0; if (o.k === 'mole') o.stroke = wet;
  if (r === 'rest') o.ve = Math.min(1, (o.ve ?? 0.8) + 0.0012); else if (wet) o.ve = Math.max(0, (o.ve ?? 0.8) - 0.00016);
  if (wet && o.ve <= 0 && (X.weak = (X.weak ?? 0) + 1) > 2500) die(o, 'ahogado');
  return true;
}
export const iceExitDoing = o => !o.cross ? null : o.cross.ph === 'go' ? 'buscando el borde del hielo: se quiere ir' : o.cross.ph === 'look' ? 'mirando el agua, sin animarse a tirarse' : o.cross.on === 'rest' ? 'descansando sobre un hielo flotante' : o.cross.on === 'ice' ? 'cruzando por arriba de un hielo flotante' : 'nadando de la isla de hielo a la costa';

import { pace } from '../ai/sleep.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { stepOn, ROAD } from '../world/roads.js';
import { burst } from '../core/fx.js';
import { speedMul } from '../ai/vitality.js';
import { lurch } from '../world/zombie.js';
import { warmth } from '../ai/ethology.js';
import { asWalker, asAnyone, grade, onWall, openWay, who } from '../world/height.js';
import { FEET, covers, crushes, nestOk, slide, solidCost, spotBeside } from '../world/solid.js';
import { fordAt } from '../world/ford.js';
import { Cells } from '../core/cells.js';
import { findPath } from '../ai/pathfinding.js';
import { BUILD } from '../world/build.js';
import { gateStep, gateWalk, restBy } from '../world/gate-swing.js?v=952';

// Locomoción. Cada ser tiene rumbo y velocidad propios (Mover.vx, vy): no salta de centro en centro de casilla, sino que
// dobla de a poco, acelera y frena, corta las esquinas del camino cuando puede, se abre de los que tiene al lado y camina
// con un vaivén propio (nadie camina igual). Al llegar se detiene en su lugar dentro de la casilla, no todos en el centro.
// Nunca pisa una casilla por donde no se pasa: si el atajo lo mete en una, vuelve a la línea del camino.
// Junto a un paredón va justo por la línea del camino, que ya se sabe libre (world/height.js); en las cuestas cambia el paso.
// Ante una puerta cerrada espera a que se abra (world/gate-swing.js).
// Tampoco atraviesa los objetos: se desliza alrededor de la huella de cada uno (world/solid.js).
const hashE = (e, k) => { const s = Math.sin(e * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
// Dónde se para cada uno dentro de la casilla (siempre el mismo lugar para el mismo ser); si ahí hay un tronco, una piedra o una mata, adelante.
// (El que va a comer trae el punto justo en path.spot, pegado a la comida: ai/reach.js.)
export const restSpot = (e, grid = null, x = 0, y = 0) => {
  const ox = 0.5 + (hashE(e, 1) - 0.5) * 0.42, oy = 0.5 + (hashE(e, 2) - 0.5) * 0.36;
  return (grid && spotBeside(grid, x, y, ox, oy)) || [ox, oy];
};
// El ancho del que pasa (media pisada, en casillas).
const girth = (w, e, sp, id) => id === 'human' ? 0.15 : (0.08 + 0.2 * Math.min(2, sp.scale ?? 1)) * (lifeStage(w, e) === 'young' ? 0.65 : 1);
// Corrige el paso de (x0, y0) a donde está p para que no atraviese nada. Devuelve la huella que tocó, o null.
// fx, fy: la casilla firme a la que tiene que llegar junto a un paredón, si hay.
function collide(w, grid, e, m, p, x0, y0, sp, gates, tick, fx = null, fy = 0) {
  const br = w.get(e, 'Brain'), id = w.get(e, 'Species').id;
  if (br?.inDen || br?.inside || br?.job?.leap || br?.job?.pz) return null;                 // adentro de algo, o en el aire
  const still = x0 === p.x && y0 === p.y;
  const wild = !sp.opensGates && id !== 'dog' && id !== 'cat';             // a una casa no entra (los de la gente, sí)
  if (still && br?.asleep && !wild) return null;
  const end = m.path.spot ?? (m.path.length ? [m.path.at(-1)[0] + 0.5, m.path.at(-1)[1] + 0.5] : null);
  const gi = girth(w, e, sp, id);
  // Junto a un paredón el camino pasa por un solo punto: si una piedra, un árbol o una mata lo tapan, pasa por encima del borde. Si no, le daba vueltas sin llegar nunca (v910).
  const skip = s => crushes(s, sp.mutant) || (fx != null && !s.box && s.rx < 0.7 && covers(s, fx, fy, gi)) || (still && br?.asleep && s.k !== 'house') || nestOk(s, id, still, end?.[0], end && end[1] + FEET) || (s.box && !(wild && s.k === 'house') && ((id === 'bear' && still) || m.path.some(([tx, ty]) => tx + 0.5 > s.x0 && tx + 0.5 < s.x1 && ty + 0.5 + FEET > s.y0 && ty + 0.5 + FEET < s.y1)));   // va adentro a propósito
  const q = slide(grid, w, m, x0, y0 + FEET, p.x, p.y + FEET, gi, tick, skip);
  if (!q.hit) return null;
  if (wild && q.hit.k === 'house' && end && end[0] > q.hit.x0 && end[0] < q.hit.x1 && end[1] + FEET > q.hit.y0 && end[1] + FEET < q.hit.y1) m.path.length = 0;   // iba a un lugar que quedó debajo de una casa: hasta la pared
  const qy = q.y - FEET;
  if (grid.cost(Math.floor(q.x), Math.floor(qy), gates) === Infinity || (id !== 'goat' && !openWay(grid, x0, y0 + FEET, q.x, q.y))) {
    // Entre la huella y un paredón (o el agua): para ese lado no lo puede correr. Si ya estaba metido en la huella, sigue su camino por encima del borde;
    // si recién la toca, espera apenas y pasa. Antes se quedaba corriendo en el lugar, a veces horas (v910).
    const S = m.sol, touched = S?.at === tick;
    if (touched) S.n += 4;
    if (touched || still || grid.cost(Math.floor(p.x), Math.floor(p.y), gates) === Infinity) { p.x = x0; p.y = y0; return q.hit; }
    return null;                                                          // (que el paso no cruce un paredón ya lo miró quien lo dio)
  }
  p.x = q.x; p.y = qy;
  return q.hit;
}

const CELLS = new Cells();
export function movementSystem(w, grid, tick = 0) {
  // quiénes andan en cada casilla (para abrirse de los vecinos)
  let riders = null; const onGate = [];
  const cells = CELLS, solid = solidCost(grid); cells.clear(grid.w * grid.h);
  for (const e of w.query('Mover', 'Position')) {
    const p = w.get(e, 'Position'), k = Math.floor(p.y) * grid.w + Math.floor(p.x);
    cells.add(k, e); if (grid.built[k] === BUILD.GATE) onGate.push(e);
  }
  gateStep(w, grid, tick, cells, onGate);
  for (const e of w.query('Mover', 'Position')) {
    const m = w.get(e, 'Mover'), p = w.get(e, 'Position');
    if (m.on) (riders ??= []).push([m, p]);                           // va prendido de su presa
    if (m.aloft) continue;                                            // en el aire: lo mueve world/powers.js
    m.lx = p.x; m.ly = p.y;                                           // dónde estaba antes de este tick (para dibujarlo en el medio)
    if (m.path.length && w.get(e, 'Brain')?.asleep) m.path.length = 0;  // dormido no camina (ni lo siguen sus crías)
    const br = w.get(e, 'Brain');
    if (br?.hes && tick >= br.hes.until) br.hes = null;
    if (!m.path.length || br?.hes) {                                  // (el que duda se frena un momento: ai/utility.js)                                             // sin camino: frena (no queda deslizándose)
      if (!br?.hes?.cower) m.run = false;                               // (el que perdió una pelea se agacha un momento y después corre)
      m.from = null;
      if (!m.path.length && !m.out && !m.swim && tick % 20 === e % 20 && !br?.inDen && !br?.inside && w.has(e, 'Health') && !w.has(e, 'Carcass') && w.get(e, 'Species').id !== 'goat' && grid.height?.cliff[Math.floor(p.y) * grid.w + Math.floor(p.x)] && grid.terrainPassable(Math.floor(p.x), Math.floor(p.y))) m.out = 1;   // quedó en medio de un paredón: baja como puede (anywhere.js)
      if (!m.path.length && !m.out && !m.swim && w.has(e, 'Health')) collide(w, grid, e, m, p, p.x, p.y, SPECIES[w.get(e, 'Species').id], true, tick);   // quedó metido en algo (lo soltaron ahí, creció un árbol): sale de a poco
      if (!m.path.length && !m.out && !m.swim && !br?.inDen && !br?.inside && !br?.job?.leap && w.get(e, 'Species').id !== 'goat' && onWall(grid, p.x, p.y + FEET)) {   // quedó pisando el filo: se acomoda en lo firme de su casilla
        const i = Math.floor(p.y + FEET) * grid.w + Math.floor(p.x), H = grid.height, dx = H.sx[i] - p.x, dy = H.sy[i] - FEET - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, 0.03);
        if (!H.cliff[i]) { p.x += dx / d * k; p.y += dy / d * k; }
      }
      if (m.vx || m.vy) { m.vx *= 0.5; m.vy *= 0.5; if (Math.abs(m.vx) + Math.abs(m.vy) < 0.002) m.vx = m.vy = 0; }
      continue;
    }
    asWalker(w, e);
    const sp = SPECIES[w.get(e, 'Species').id], g = w.get(e, 'Genes'), gates = m.gates ?? !!sp.opensGates;
    let [nx, ny] = m.path[0];
    if (who.canWade) { const N = m.path[1]; who.wade = fordAt(grid, Math.floor(p.y) * grid.w + Math.floor(p.x)) || fordAt(grid, ny * grid.w + nx) || (N && fordAt(grid, N[1] * grid.w + N[0])) ? Math.min(5, who.canWade) : 0; }   // su camino pasa por el agua bajita
    const cost = grid.cost(nx, ny, gates);
    if (cost === Infinity) { m.path.length = 0; m.blocked = true; m.vx = m.vy = 0; continue; }   // alguien pintó agua en el camino
    const stage = lifeStage(w, e), ageMul = stage === 'young' ? 0.85 : stage === 'old' && !w.has(e, 'Vital') ? 0.85 : 1;   // las crías son más lentas (los viejos, según cuánto se gastaron: ai/vitality.js)
    const here = Math.floor(p.y + FEET) * grid.w + Math.floor(p.x), H = grid.height, tight = !!H && !!(H.near[here] || H.near[ny * grid.w + nx]);
    const climb = tight ? slopeStep(w, e, grid, here, nx + 0.5 - p.x, ny + 0.5 - p.y) : 1;
    const speed = climb * (m.run ? pace(w.get(e, 'Needs'), sp) : sp.walk) * (g?.speed ?? 1) * ageMul * (w.has(e, 'Sick') ? 0.5 : 1) * (br?.mad?.z ? 0.8 * lurch(e, tick) : 1) * (w.has(e, 'Vital') ? speedMul(w, e, m.run) : 1) * warmth(br, tick) * (m.sneak && !m.run ? 0.55 : 1) * (m.crawl ? 0.6 : 1) * (m.haul || 1) * (br?.job?.brisk && !m.run ? 1.35 : 1) * (tick - (m.clung ?? -9) < 3 ? m.drag : 1) / Math.sqrt(cost);   // rengo, enfermo o viejo: más lento (ai/vitality.js)   // acechando: pasos cortos   // enfermo: a media marcha
    // la casilla que sigue: si ya está cerca y hay otra después, la da por pasada (así redondea las esquinas)
    let last = m.path.length === 1;
    let tx = nx + 0.5, ty = ny + 0.5;
    const mid = () => { if (tight) { tx = H.sx[ny * grid.w + nx]; ty = H.sy[ny * grid.w + nx] - FEET; } };
    const rest = () => { const by = m.path.spot ? null : restBy(grid, nx, ny, p); if (m.path.spot) [tx, ty] = m.path.spot; else if (by) [tx, ty] = by; else { const [ox, oy] = restSpot(e, grid, nx, ny); tx = nx + ox; ty = ny + oy; } if (tight && !who.climb && (onWall(grid, tx, ty + FEET) || !openWay(grid, H.sx[ny * grid.w + nx], H.sy[ny * grid.w + nx], tx, ty + FEET))) mid(); };   // del otro lado del filo no se para
    mid();
    if (last) rest();
    if (!last && Math.hypot(tx - p.x, ty - p.y) < (tight ? 0.1 : solid?.(ny * grid.w + nx) ? 1.05 : 0.5)) {
      m.path.shift();
      [nx, ny] = m.path[0]; last = m.path.length === 1;
      tx = nx + 0.5; ty = ny + 0.5; mid();
      if (last) rest();
      if (grid.cost(nx, ny, gates) === Infinity) { m.path.length = 0; m.blocked = true; m.vx = m.vy = 0; continue; }
    }
    // nadie se mete caminando en las llamas: frena y piensa por dónde ir (el que ya se está quemando sale como sea)
    if (grid.fireList?.length && grid.fire[ny * grid.w + nx] && !grid.fire[Math.floor(p.y) * grid.w + Math.floor(p.x)] && w.get(e, 'Brain')?.job?.type !== 'FleeFire') {
      m.path.length = 0; m.blocked = true; m.vx = m.vy = 0; m.fire = true;                   // (systems/ai.js: larga lo que iba a hacer)
      continue;
    }
    let dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (last && d <= Math.max(speed, 0.02)) {                         // llegó: se para en su lugar
      p.x = tx; p.y = ty; m.path.shift(); m.vx *= 0.3; m.vy *= 0.3;
      stepped(w, grid, e, m, p);
      continue;
    }
    // apunta un poco hacia la casilla siguiente (curva suave en vez de quiebre)
    if (!tight && !last && m.path.length > 1) {
      const [ax, ay] = m.path[1], ux = ax + 0.5 - tx, uy = ay + 0.5 - ty, k = dx * ux + dy * uy < 0 ? 0 : Math.max(0, Math.min(0.45, 0.9 - d));   // si la que sigue queda para atrás, no: los dos tirones se anulan y se queda clavado a media casilla
      dx += ux * k; dy += uy * k;
    }
    let dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    // vaivén propio al caminar (no al correr ni en el último tramo)
    if (!tight && !m.run && !last) {
      const a = Math.sin(tick * (0.05 + hashE(e, 3) * 0.04) + e * 1.7) * (0.12 + hashE(e, 4) * 0.16), c = Math.cos(a), s = Math.sin(a);
      [dx, dy] = [dx * c - dy * s, dx * s + dy * c];
    }
    // se abre de los que tiene al lado
    let sx = 0, sy = 0;
    const cx = Math.floor(p.x), cy = Math.floor(p.y);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const cell = cells.get((cy + oy) * grid.w + cx + ox);
      if (cell) for (const o of cell) {
        if (o === e) continue;
        const q = w.get(o, 'Position'), rx = p.x - q.x, ry = p.y - q.y, rd = Math.hypot(rx, ry);
        if (rd > 0.0001 && rd < 0.42) { const f = (0.42 - rd) / 0.42; sx += rx / rd * f; sy += ry / rd * f; }
        else if (rd <= 0.0001) { sx += hashE(e, 5) - 0.5; sy += hashE(e, 6) - 0.5; }
      }
    }
    if ((sx || sy) && !tight) { dx += sx * 0.6; dy += sy * 0.6; dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl; }
    // acelera hacia donde quiere ir (gira de a poco)
    const want = last ? Math.min(speed, d * 0.5 + speed * 0.25) : speed;   // frena al llegar
    const acc = m.run ? 0.45 : 0.3;
    m.vx = (m.vx ?? 0) + (dx * want - (m.vx ?? 0)) * acc;
    m.vy = (m.vy ?? 0) + (dy * want - (m.vy ?? 0)) * acc;
    const v = Math.hypot(m.vx, m.vy);
    if (v > speed * 1.05) { m.vx *= speed * 1.05 / v; m.vy *= speed * 1.05 / v; }
    let px = p.x + m.vx, py = p.y + m.vy, fx = tight ? tx : null, fy = ty + FEET;
    // el envión lo llevaba contra el paredón: sigue por la línea del camino. Si ni así pasa (lo soltaron ahí), lo baja como puede
    // (al que vuelve al lugar firme lo deja llegar: si a cada paso probaba otra vez el atajo, iba y venía en el mismo lugar)
    const back = tight && m.back && m.back[0] === here && tick < m.back[1]; if (!back) m.back = null;
    if (tight && !who.climb && (back || !openWay(grid, p.x, p.y + FEET, px, py + FEET))) {
      let bx = tx - p.x, by = ty - p.y, bd = Math.hypot(bx, by) || 1, st = Math.min(speed, bd), ok = openWay(grid, p.x, p.y + FEET, p.x + bx / bd * st, p.y + by / bd * st + FEET);
      if ((back || !ok) && !H.cliff[here]) {                                       // desde este rincón no se ve la línea: primero vuelve al lugar firme de su casilla
        const cx = H.sx[here] - p.x, cy = H.sy[here] - FEET - p.y, cd = Math.hypot(cx, cy);
        if (cd > 0.02 && openWay(grid, p.x, p.y + FEET, H.sx[here], H.sy[here])) { bx = cx; by = cy; bd = cd; st = Math.min(speed, bd); ok = true; fx = H.sx[here]; fy = H.sy[here]; m.back ??= [here, tick + 60]; }
        else if (back) {                                                 // ya está en lo firme
          m.back = null;
          const free = tick + 20 + Math.min(130, Math.ceil(1.5 / Math.max(speed, 0.01)));   // hasta la casilla que sigue, que una piedra al costado no lo vuelva a correr de la línea
          if (!openWay(grid, H.sx[here], H.sy[here], tx, ty + FEET)) {     // el camino se buscó desde la casilla de al lado (los pies van 0,35 más abajo que el cuerpo) y desde acá no se llega derecho: lo empalma. Si no hay cómo, lo deja
            const via = findPath(grid, here % grid.w, (here / grid.w) | 0, nx, ny, { gates, maxNodes: 600 });
            if (via?.length > 1) m.path.unshift(...via.slice(0, -1)); else { m.path.length = 0; m.blocked = true; }
            m.vx = m.vy = 0; m.freeTill = free; continue;
          }
          m.freeTill = free;
        }
      }
      m.vx = bx / bd * st * (ok ? 1 : 0.35); m.vy = by / bd * st * (ok ? 1 : 0.35); px = p.x + m.vx; py = p.y + m.vy;
      if (!ok && !onWall(grid, p.x, p.y + FEET)) count(grid, 'paredonCruzado');
    }
    if (grid.cost(Math.floor(px), Math.floor(py), gates) === Infinity) {   // el atajo pisa algo que no se pasa
      if (grid.cost(Math.floor(px), Math.floor(p.y), gates) !== Infinity) py = p.y;
      else if (grid.cost(Math.floor(p.x), Math.floor(py), gates) !== Infinity) px = p.x;
      else {                                                         // vuelve derecho a la casilla del camino
        const bx = nx + 0.5 - p.x, by = ny + 0.5 - p.y, bd = Math.hypot(bx, by) || 1, st = Math.min(speed, bd);
        px = p.x + bx / bd * st; py = p.y + by / bd * st; m.vx = bx / bd * st; m.vy = by / bd * st;
      }
    }
    if (gates) { const q = gateWalk(w, grid, e, m, p, px, py, speed, tick); if (q === 'stop') { m.vx = m.vy = 0; continue; } if (q) [px, py] = q; }
    if (!m.from || Math.hypot(p.x - m.from[0], p.y - m.from[1]) > 0.4) m.from = [p.x, p.y, tick];
    else if (tick - m.from[2] > 80) { m.freeTill = tick + 50; m.from = null; }   // camina y no avanza (metido entre dos cosas): por un rato nada lo frena
    const x0 = p.x, y0 = p.y;
    p.x = px; p.y = py;
    if (collide(w, grid, e, m, p, x0, y0, sp, gates, tick, fx, fy)) {
      m.vx = p.x - x0; m.vy = p.y - y0;
      if (last && Math.hypot(tx - p.x, ty - p.y) < 0.6 && Math.hypot(m.vx, m.vy) < speed * 0.3) { m.path.shift(); m.vx = m.vy = 0; }   // el lugar justo quedó tapado: llegó igual
    }
    if (Math.abs(m.vx) > 0.004) p.face = Math.sign(m.vx);
    if (v > 0.006) m.hd = Math.atan2(m.vy, m.vx);                      // hacia dónde mira (para la vista)
    stepped(w, grid, e, m, p);
  }
  // El que va prendido de otro (el león de su presa: ai/lion-moves.js) se mueve con él, ya con el lugar nuevo de este tick.
  for (const [m, p] of riders ?? []) {
    const o = m.on, q = tick < o.until && w.get(o.e, 'Position'); if (!q) { m.on = null; continue; }
    const x = q.x + o.dx, y = q.y + o.dy;
    if (grid.cost(Math.floor(x), Math.floor(y), false) !== Infinity && openWay(grid, q.x, q.y + FEET, x, y + FEET)) { p.x = x; p.y = y; }
  }
  asAnyone();
}
const count = (grid, k) => { grid.eth ??= {}; grid.eth[k] = (grid.eth[k] ?? 0) + 1; };
// Cuesta arriba se va a poco más de la mitad y se gasta el triple de energía; cuesta abajo, con cuidado. Quien trepa un paredón, despacio.
function slopeStep(w, e, grid, i, dx, dy) {
  if (who.climb && onWall(grid, w.get(e, 'Position').x, w.get(e, 'Position').y + FEET)) return 0.35;
  const d = Math.hypot(dx, dy) || 1, g = grade(grid, i, dx / d, dy / d);
  if (g > 0.3) {
    const n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
    if (n && sp.energyDays) n.energy = Math.max(0.02, n.energy - 2 * g / (sp.energyDays * TICKS_PER_DAY));
    return who.climb ? 0.9 : 1 - 0.45 * g;
  }
  return g < -0.3 ? 0.85 : 1;
}

// Al pisar una casilla nueva: los aldeanos gastan el pasto y forman caminos (y levantan polvo).
function stepped(w, grid, e, m, p) {
  const i = Math.floor(p.y) * grid.w + Math.floor(p.x);
  if (m.tile === i) return;
  m.tile = i;
  if (fordAt(grid, i)) { if (!m.ford) burst(p.x, p.y + 0.3, 'splash'); m.ford = 1; return; }
  m.ford = 0;
  if (grid.road && w.has(e, 'Person')) {
    const r = stepOn(grid, i);
    if (r === ROAD.DIRT && Math.random() < (m.run ? 0.5 : 0.15)) burst(p.x, p.y + 0.3, 'dust');
  }
}

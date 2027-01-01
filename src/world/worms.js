// La lombriz de tierra: la comida de los topos, los erizos, las gallinas y las ranas.
// Lo que se tomó de la de verdad (Lumbricus terrestris; Wikipedia, National Geographic; el topo de nariz estrellada, animaldiversity.org):
// · Vive en una galería derecha para abajo y casi no sale de día. De noche asoma medio cuerpo con la cola agarrada adentro, busca hojas y
//   pasto secos alrededor de la boca y los arrastra para abajo. En la boca quedan los montoncitos de tierra que tragó.
// · Si siente pasos se mete de golpe. No ve: siente temblar la tierra.
// · Con la tierra seca o helada baja al fondo y espera. Cuando llueve de noche sale entera y se va a otro lado.
// · Cada una es macho y hembra a la vez. Dos vecinas se juntan arriba sin soltar cada una su galería; después las dos dejan sus capullos,
//   con forma de limón, en una camarita al lado de la suya.
// · Del encuentro guarda esperma por meses: sigue dejando capullos sin volver a juntarse (hasta ocho meses; en.wikipedia.org/wiki/Lumbricus_terrestris).
// · La mitad de lo que come el topo de nariz estrellada son gusanos de este tipo.
// Decisiones del juego: la vida entera va en unos doce días, y donde hay muchas juntas no se reproducen: la comida no alcanza.
import { being } from './being.js';
import { hourOf } from '../core/calendar.js?v=898';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die, mindOfC, scared } from './critter-mind.js';
import { coldTile } from './bug-cold.js';
import { tileAt } from './anywhere.js';
import { dangerAt } from '../ai/mind.js';
import { tallyMove } from '../ai/moving.js';
import { B } from './biomes.js';
import { startFew } from './start-count.js';
import { spoil } from './egg-fate.js';

const DAY = TICKS_PER_DAY, GROW = 1.6;                                    // días para hacerse grande comiendo bien
const START = 170, MANY = 5, NEAR = 5;                                    // cuántas al empezar una isla mediana (start-count.js); con cuántas vecinas (a NEAR casillas) ya no ponen
const KEEP = 4 * DAY;                                                     // cuánto le dura el esperma que guardó (la vida entera va en unos doce días)
const GO = { peek: 0.005, crawl: 0.0042, duck: 0.05, dig: 0.0015 };
const night = h => h >= 19.5 || h < 7;
const r2 = v => (v == null ? undefined : Math.round(v * 100) / 100);

// ---- la tierra ----
const DRY = new Set([B.desert, B.savanna]);
const leafy = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (grid.inside(x + a, y + b) && grid.tree[i + b * grid.w + a]) return true; return false; };
// ¿Puede vivir acá abajo? Tierra blanda y húmeda con pasto: ni desierto, ni sabana, ni nieve, ni agua.
export function moist(grid, x, y) {
  const X = Math.floor(x), Y = Math.floor(y); if (!grid.inside(X, Y)) return false;
  const i = Y * grid.w + X; return grid.passable(X, Y) && !grid.lakeWet?.[i] && !grid.built?.[i] && !grid.road?.[i] && !grid.map.rad?.[i] && !DRY.has(grid.map.bio[i]) && !coldTile(grid, x, y) && ((grid.grass?.[i] ?? 0) > 0.05 || !!grid.farm?.[i]);
}
export const wormIn = b => b.s === 'under' || b.s === 'deep' || b.s === 'egg' || b.s === 'dig';   // no se la ve: está bajo tierra
export const casts = b => (b.g ?? 0) > 0.5 && b.s !== 'egg' && b.s !== 'roam';

export const newWorm = (x, y, tick, rng, extra = {}) => (being({ k: 'worm', x, y, hx: x, hy: y, z: 0, s: 'under', g: 0, young: true, sz: 0.85 + rng() * 0.3, born: tick, dies: tick + (9 + rng() * 6) * DAY,
  t: Math.floor(rng() * 200), ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, ...extra }));
export const wormMeal = b => 0.12 + 0.2 * (b.g ?? 0);

// ---- quién está cerca (se arma una vez cada 20 ticks, para todas) ----
let near = { at: -1, cells: new Map() };
const cell = (x, y) => Math.floor(x / 4) * 4096 + Math.floor(y / 4);
function around(grid, x, y, r, tick) {
  if (near.grid !== grid || Math.abs(tick - near.at) >= 20) {
    const cells = new Map();
    for (const b of grid.bugs ?? []) if (!b.gone && b.k === 'worm') { const c = cell(b.x, b.y), l = cells.get(c); if (l) l.push(b); else cells.set(c, [b]); }
    near = { at: tick, grid, cells };
  }
  const out = [];
  for (let cx = Math.floor((x - r) / 4); cx <= Math.floor((x + r) / 4); cx++) for (let cy = Math.floor((y - r) / 4); cy <= Math.floor((y + r) / 4); cy++)
    for (const b of near.cells.get(cx * 4096 + cy) ?? []) if (!b.gone && Math.hypot(b.x - x, b.y - y) <= r) out.push(b);
  return out;
}
// La más cercana que puede sentir un cazador. under: la siente a través de la tierra (el topo); si no, tiene que estar afuera.
export function smellWorm(grid, x, y, r, tick, under = false) {
  let best = null, bd = r;
  for (const b of around(grid, x, y, r, tick)) {
    if (b.s === 'egg' || b.aloft || (b.s === 'deep' && !under) || (!under && wormIn(b)) || (b.g ?? 0) < 0.15) continue;
    const d = Math.hypot(b.x - x, b.y - y) + (1 - b.g) * 0.5 + (b.s === 'deep' ? 0.8 : 0); if (d < bd) { bd = d; best = b; }
  }
  return best;
}

function walkTo(b, x, y, v) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.01) b.face = dx > 0 ? 1 : -1;
  if (d <= v) { b.x = x; b.y = y; return true; } b.x += dx / d * v; b.y += dy / d * v; return false;
}
const home = (b, t = 80) => { b.s = 'under'; b.t = t; b.to = null; b.pal = null; b.leaf = false; b.x = b.hx; b.y = b.hy; };
const free = b => (b.s === 'under' || b.s === 'out') && b.g >= 1 && !b.pal;

// ---- cada tick ----
export function wormStep(grid, rng, b, tick) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  b.hx ??= b.x; b.hy ??= b.y;
  if (b.s === 'egg') { if (tick >= b.at) { if (spoil(rng, 'worm')) { b.gone = true; return; } b.s = 'under'; b.t = 40; b.vf = 0.75; } return; }
  if (b.s === 'duck') { if (walkTo(b, b.hx, b.hy, GO.duck)) home(b, 260 + Math.floor(rng() * 200)); return; }   // de un tirón, para adentro
  if (b.s === 'mate') return mating(grid, rng, b, tick);
  if (b.s === 'out' || b.s === 'drag' || b.s === 'back') return above(grid, rng, b, tick);
  if (b.s === 'roam') return roam(grid, rng, b, tick);
  if (b.s === 'dig') { if (walkTo(b, b.to[0], b.to[1], GO.dig)) { b.hx = b.x; b.hy = b.y; home(b); } return; }
  if (--b.t > 0) return;
  b.t = 90 + Math.floor(rng() * 40);
  const i = tileAt(grid, b.x, b.y); if (i < 0) { die(b, 'ahogada'); return; }
  if (!moist(grid, b.x, b.y)) {                                           // tierra seca, helada o tapada: al fondo, a esperar; si no pasa, se corre
    b.s = 'deep'; if (rng() < 0.3) shift(grid, rng, b, tick); return;
  }
  b.s = 'under';
  const h = hourOf(tick), m = mindOfC(b), pals = around(grid, b.x, b.y, NEAR, tick).filter(o => o !== b && o.s !== 'egg').length, wet = grid.weather === 'rain', bad = dangerAt(b, b.hx, b.hy, tick);
  const grass = grid.grass?.[i] ?? 0, food = Math.min(1, grass * 1.6 + (leafy(grid, i) ? 0.5 : 0)) / (1 + pals * 0.12);   // restos en la tierra: pasto y raíces muertas, y hojas si hay un árbol al lado
  fed(b, 0.035 * food); if (grid.grass?.[i] > 0) grid.grass[i] = Math.max(0, grass - 0.0015);
  if ((b.vf ?? 1) > 0.35 && b.g < 1) { b.g = Math.min(1, b.g + 110 / (GROW * DAY) * (0.4 + food) * (0.7 + m.active * 0.6)); if (b.g >= 1) b.young = false; }
  if (b.clutch && tick >= b.clutch.at) return cocoon(grid, rng, b, tick);
  if (!(night(h) || wet) || bad > 0.6) { if ((food < 0.22 || bad > 0.8) && rng() < 0.4) shift(grid, rng, b, tick); return; }
  if (wet && rng() < 0.05 + m.curious * 0.12) {                           // llueve: la tierra mojada la deja irse lejos sin secarse
    const p = place(grid, rng, b, tick, 3, 7); if (p) { b.s = 'roam'; b.to = p; b.t = 2600; tallyMove(grid, 'lombrizLluvia'); return; }
  }
  if (b.g >= 1 && !b.clutch && b.seed && tick > (b.nextLay ?? 0) && pals < MANY && (b.vf ?? 1) > 0.6) {   // todavía guarda esperma del último encuentro: pone otra vez
    if (tick < b.seed.until) { b.clutch = { at: tick + Math.floor((0.12 + rng() * 0.2) * DAY), par: b.seed.par }; b.nextLay = tick + Math.floor((0.9 + rng() * 0.6) * DAY); tallyMove(grid, 'lombrizGuarda'); return; }
    b.seed = null;
  }
  if (b.g >= 1 && !b.clutch && tick > (b.nextLay ?? 0) && pals < MANY && (b.vf ?? 1) > 0.5) {   // una vecina que también quiera: se encuentran arriba, a mitad de camino
    const o = around(grid, b.x, b.y, 1.9, tick).find(o => o !== b && free(o) && !o.clutch && tick > (o.nextLay ?? 0) && (o.vf ?? 1) > 0.4);
    if (o) { const mx = (b.hx + o.hx) / 2, my = (b.hy + o.hy) / 2; for (const [q, p] of [[b, o], [o, b]]) { q.s = 'mate'; q.pal = p; q.to = [mx + (q === b ? -0.05 : 0.05) * (b.hx <= o.hx ? 1 : -1), my]; q.t = 0; q.leaf = false; } return; }
    if (rng() < 0.12) { const l = around(grid, b.x, b.y, 12, tick).filter(o => o !== b && free(o)).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];   // no hay nadie cerca: se corre hacia la más próxima
      if (l) { const a = Math.atan2(l.hy - b.hy, l.hx - b.hx), d = Math.min(3, Math.hypot(l.hx - b.hx, l.hy - b.hy) - 0.9), x = b.hx + Math.cos(a) * d, y = b.hy + Math.sin(a) * d; if (d > 0.3 && moist(grid, x, y)) { b.s = 'roam'; b.to = [x, y]; b.t = 2600; return; } } }
  }
  if (rng() < (0.25 + (1 - (b.vf ?? 1)) * 0.6) * (0.5 + m.bold)) {         // asoma medio cuerpo y tantea alrededor de la boca
    const a = rng() * 6.283, r = (0.12 + rng() * 0.22) * (0.5 + 0.5 * b.g); b.s = 'out'; b.to = [b.hx + Math.cos(a) * r, b.hy + Math.sin(a) * r * 0.7]; b.nib = 0; b.t = 0;
  }
}
function place(grid, rng, b, tick, r0, r1) {
  let best = null, bs = -1;
  for (let k = 0; k < 8; k++) {
    const a = rng() * 6.283, r = r0 + rng() * (r1 - r0), x = b.hx + Math.cos(a) * r, y = b.hy + Math.sin(a) * r; if (!moist(grid, x, y)) continue;
    let ok = true; for (let q = 1; q < r && ok; q++) { const X = b.hx + Math.cos(a) * q, Y = b.hy + Math.sin(a) * q; ok = grid.passable(Math.floor(X), Math.floor(Y)); } if (!ok) continue;
    const i = tileAt(grid, x, y), n = around(grid, x, y, NEAR, tick).length, s = Math.min(1, (grid.grass?.[i] ?? 0) * 1.6 + (leafy(grid, i) ? 0.5 : 0)) + Math.min(n, 2) * 0.1 - Math.max(0, n - 3) * 0.2 - dangerAt(b, x, y, tick); if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
const shift = (grid, rng, b, tick) => { const p = place(grid, rng, b, tick, 0.6, 2.4); if (p) { b.s = 'dig'; b.to = p; } };
// Afuera, con la cola agarrada: come, y arrastra una hoja para abajo.
function above(grid, rng, b, tick) {
  if (b.s !== 'back' && (tick + (b.e ?? 0)) % 20 === 0 && !night(hourOf(tick)) && grid.weather !== 'rain') b.s = 'back';
  if (b.s === 'drag' || b.s === 'back') { if (walkTo(b, b.hx, b.hy, GO.peek * 0.8)) { if (b.leaf) fed(b, 0.1); home(b, 60 + Math.floor(rng() * 120)); } return; }
  if (!walkTo(b, b.to[0], b.to[1], GO.peek)) return;
  if (++b.t % 50) return;
  const i = tileAt(grid, b.x, b.y), g = grid.grass?.[i] ?? 0;
  if (g > 0.04) { grid.grass[i] = Math.max(0, g - 0.004); fed(b, 0.05); }
  if (++b.nib < 3) return;
  if (g > 0.04 || leafy(grid, i)) { b.s = 'drag'; b.leaf = true; tallyMove(grid, 'lombrizHoja'); } else b.s = 'back';
}
function roam(grid, rng, b, tick) {
  if (--b.t <= 0 || ((tick + (b.e ?? 0)) % 40 === 0 && !night(hourOf(tick)) && grid.weather !== 'rain')) { b.hx = b.x; b.hy = b.y; home(b); return; }   // se hizo de día: cava donde está
  const x = b.x, y = b.y;
  if (walkTo(b, b.to[0], b.to[1], GO.crawl * (0.6 + 0.4 * b.g))) { b.hx = b.x; b.hy = b.y; home(b); return; }
  if (!grid.passable(Math.floor(b.x), Math.floor(b.y)) || grid.lakeWet?.[tileAt(grid, b.x, b.y)]) { b.x = x; b.y = y; b.hx = x; b.hy = y; home(b); }
}
// Las dos a mitad de camino, cada una con la cola en su galería. Después las dos ponen.
function mating(grid, rng, b, tick) {
  const o = b.pal; if (!o || o.gone || o.aloft || o.pal !== b || o.s !== 'mate') { b.pal = null; b.s = 'back'; return; }
  if (!walkTo(b, b.to[0], b.to[1], GO.peek)) return;
  b.face = o.x >= b.x ? 1 : -1; if (++b.t < 420) return;
  if (o.t < 420) return;
  const gene = q => (q.mi ? { e: q.e, mi: q.mi, gen: q.gen ?? 0 } : null);
  for (const [q, p] of [[b, o], [o, b]]) { q.clutch = { at: tick + Math.floor((0.12 + rng() * 0.2) * DAY), par: [gene(q), gene(p)].filter(Boolean) }; q.seed = { par: q.clutch.par, until: tick + KEEP }; q.s = 'back'; q.nextLay = tick + Math.floor((0.7 + rng() * 0.5) * DAY); }
  b.pal = o.pal = null; tallyMove(grid, 'lombrizPareja');
}
function cocoon(grid, rng, b, tick) {
  const par = b.clutch.par; b.clutch = null;
  const crowd = around(grid, b.hx, b.hy, NEAR, tick).length; if (crowd > MANY * 2) return;
  const n = 1 + Math.floor(rng() * 2 + (crowd < 4 ? 1 : 0));
  for (let k = 0; k < n; k++) grid.bugs.push(newWorm(b.hx + (rng() - 0.5) * 0.7, b.hy + (rng() - 0.5) * 0.5, tick, rng, { s: 'egg', at: tick + Math.floor((0.5 + rng() * 0.4) * DAY), ...(par.length ? { par: [par[0], par[1] ?? par[0]] } : {}) }));
  tallyMove(grid, 'lombrizCapullo');
}
// Sintió pasos: para adentro de un tirón, y se acuerda.
export function wormDuck(b, from, tick) {
  if (wormIn(b) || b.s === 'duck') return;
  if (b.s === 'roam') { b.hx = b.x; b.hy = b.y; }                          // lejos de su galería: se entierra ahí
  if (b.pal) { b.pal.pal = null; if (b.pal.s === 'mate') b.pal.s = 'back'; b.pal = null; }
  b.s = 'duck'; b.leaf = false; scared(b, from.x, from.y, tick, from.k, 0.4);
}

// Cada 50 ticks: las primeras de la isla; y si no queda casi ninguna, los capullos que trae la tierra pegada en las patas de los pájaros.
export function wormLife(grid, rng, tick) {
  const bl = grid.bugLife; if (!bl) return;
  const lay = (tries, max, kids, mk) => { let n = 0; for (let k = 0; k < tries && n < max; k++) { const x = 1 + rng() * (grid.w - 2), y = 1 + rng() * (grid.h - 2); if (!moist(grid, x, y) || rng() > 0.35) continue; const c = kids(); for (let q = 0; q < c && n < max; q++) { const X = x + (rng() - 0.5) * 3, Y = y + (rng() - 0.5) * 2.5; if (moist(grid, X, Y)) { n++; grid.bugs.push(mk(X, Y)); } } } };
  if (!bl.wormInit) { bl.wormInit = true; lay(9000, startFew(grid, START, 70), () => 2 + Math.floor(rng() * 3), (x, y) => { const g = rng() < 0.6 ? 1 : 0.3 + rng() * 0.6; return newWorm(x, y, tick, rng, { g, young: g < 1, first: true, born: tick - Math.floor((0.5 + rng() * 6) * DAY) }); }); return; }
  if (tick % 500 === 0 && tick - (bl.wormCame ?? -1e9) > DAY && grid.bugs.reduce((n, b) => n + (!b.gone && b.k === 'worm' ? 1 : 0), 0) < 6) { bl.wormCame = tick; lay(400, 4, () => 2, (x, y) => newWorm(x, y, tick, rng, { s: 'egg', at: tick + Math.floor((0.3 + rng() * 0.3) * DAY) })); }
}

// ---- soltarlas, guardarlas y contarlas ----
export function releaseWorms(grid, x, y, tick, rng = Math.random) {
  let n = 0; for (let k = 0; k < 20 && n < 4; k++) { const X = x + 0.5 + (rng() - 0.5) * 1.6, Y = y + 0.5 + (rng() - 0.5) * 1.2; if (grid.inside(Math.floor(X), Math.floor(Y)) && grid.passable(Math.floor(X), Math.floor(Y))) { n++; (grid.bugs ??= []).push(newWorm(X, Y, tick, rng, { g: 1, young: false, s: 'roam', to: [X + (rng() - 0.5) * 0.6, Y + (rng() - 0.5) * 0.4], t: 400, born: tick - 2 * DAY })); } }
  return !n ? 'Ahí no se pueden meter en la tierra' : moist(grid, x + 0.5, y + 0.5) ? 'Soltaste lombrices: se meten en la tierra y de noche asoman a buscar hojas' : 'Soltaste lombrices, pero ahí la tierra es muy seca o muy fría: van al fondo a esperar';
}
export const packWorm = b => ({ g: r2(b.g), sz: r2(b.sz), s: b.s === 'egg' || b.s === 'deep' ? b.s : 'under', hx: r2(b.s === 'roam' ? b.x : b.hx), hy: r2(b.s === 'roam' ? b.y : b.hy), x: r2(b.s === 'roam' ? b.x : b.hx), y: r2(b.s === 'roam' ? b.y : b.hy), at: b.at, par: b.s === 'egg' ? b.par : undefined, clutch: b.clutch ?? undefined, seed: b.seed ?? undefined, nextLay: b.nextLay });
export function wormText(b) {
  const doing = { egg: 'todavía adentro de su capullo, enterrado', under: 'en su galería, comiendo hojas y raíces muertas', deep: 'bien en el fondo de su galería: arriba la tierra está muy seca o muy fría', dig: 'cavando hacia otro lugar', out: 'asomada, con la cola agarrada a su galería: tantea buscando hojas', drag: 'arrastrando una hoja para su galería', back: 'volviendo a su galería', duck: '¡sintió pasos! Se mete de un tirón', roam: 'yéndose a otro lugar, ahora que la tierra está mojada', mate: 'con una vecina: cada una sigue agarrada a su galería' }[b.s] ?? '';
  return `<strong>Lombriz${b.young ? ' joven' : ''}</strong>${doing}${b.s !== 'egg' && b.g < 1 ? ` · Creció ${Math.round(b.g * 100)}%` : ''}${b.clutch ? ' · Está por dejar un capullo' : ''} · Cada una es macho y hembra a la vez. De día no sale; de noche asoma a buscar hojas. La comen los topos, los erizos, las gallinas y las ranas`;
}
export const wormThought = b => ({ egg: null, under: 'Tierra blanda. Trago y avanzo.', deep: 'Arriba está feo. Espero acá abajo.', dig: 'Por acá queda poco. Me corro.', out: 'Aire fresco. ¿Habrá una hoja por acá?', drag: 'Esta hoja es mía. Para abajo.', back: 'Ya está. Vuelvo adentro.', duck: '¡Tiembla la tierra!', roam: 'Todo mojado: puedo ir lejos.', mate: 'Una vecina. No suelto mi galería.' }[b.s] ?? 'Oscuro y húmedo. Así me gusta.');

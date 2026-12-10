// El mar abierto: plancton → krill → ballenas.
// · Krill: crustáceos chiquitos (del largo de un dedo, un gramo cada uno) que andan en nubes de decenas de miles. Cada
//   nube es una criatura con su vida, su carácter y su memoria (critter-mind), su hambre, su edad y su familia, y pesa lo
//   que pesan sus krill (en kilos): come plancton de verdad (plankton.js: lo que come se gasta) y con eso engorda; si no
//   encuentra, se achica. En primavera y verano suelta nubes de larvas (los kilos de las larvas salen de la madre) y una
//   nube muy grande se parte en dos. De día baja a lo hondo (escapa de los que cazan mirando) y de noche sube a comer
//   cerca de la superficie. Las nubes nadan juntas en enjambres que se corren hacia donde hay más plancton. Las comen las
//   ballenas (de a bocados de varios kilos), las sardinas y los jureles; la nube que se comen entera se termina. Si el mar
//   se queda casi sin krill, las corrientes traen un enjambre de mar afuera (el mar es más grande que el mapa).
// · Ballena franca austral: negra, sin aleta en el lomo, con callosidades blancas en la cabeza y un soplido en V. Cada una
//   es un individuo con su mente y su vida. Respira aire: aguanta un rato abajo y sube a soplar varias veces seguidas. Come
//   krill filtrándolo: nada despacio con la boca abierta a través del enjambre y las barbas lo cuelan; se llena con cerca de
//   una tonelada (un millón de krill) y lo que traga de más lo guarda como grasa. Descansa flotando en la superficie, salta fuera del agua y golpea con la cola, y llama a las otras
//   con un «uuup». Primavera y verano: comen y se cortejan. A fin del otoño las que no esperan cría se van a pasar el
//   invierno a aguas lejanas; las preñadas se acercan a la costa abrigada y en invierno tienen su ballenita, que mama de la
//   grasa de la madre (ella casi no come en todo el invierno) y la sigue pegada a un costado. Los tiburones, con mucha
//   hambre, pueden atacar a una ballenita: la madre la defiende a coletazos. Fuera del mar (en tierra o en agua dulce)
//   una ballena queda varada: es la misma ballena, se muere aplastada por su peso si no vuelve al agua.
import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS } from './seasons.js';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { die, attacked } from './critter-mind.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { ate } from '../ai/diet.js';
import { remember } from '../ai/mind.js';
import { seaOf, farAt, planktonAt, eatPlankton, richerNear, planktonTick, CELL } from './plankton.js';
import { parSnap } from './pond-life.js';

const DAY = TICKS_PER_DAY, YEAR = SEASON_DAYS * 4 * DAY;
const W_V = 0.02, W_FEED = 0.011, K_V = 0.012;                          // velocidades (casillas por tick)
// Cada punto rosado es una NUBE de krill: decenas de miles de krill (un gramo cada uno) que nadan apretados y viven juntos.
// No se puede seguir uno por uno a los millones de krill que come una ballena; la nube sí: se dibuja con su tamaño (más
// kilos, más grande y más tupida), come plancton y engorda, suelta nubes de larvas y se achica cuando la comen.
const KRILL_BITE = 0.0012, KRILL_MAX = 500;                              // plancton que cuela por bocado una nube de 100 kg; (tope de nubes)
// El estómago del krill: cada bocado lo llena un poco y lo va digiriendo. Come de a ratos: se llena, se hunde a hacer la
// digestión y vuelve a subir; mientras come cuela más rápido (con lugar en la panza), así que en el día come lo mismo.
const GUT_BITE = 0.1, DIGEST = 0.04 / 30, FEED_BURST = 1.7;
const DEEP = 6;                                                          // el krill vive mar adentro: a esta distancia de la costa (o más)
const KG_PLANK = 110;                                                    // kilos de krill que hace cada «uno» de plancton que comen
const KG_NEW = [120, 320], KG_LAY = 40, KG_SPLIT = 600, KG_TOP = 2500;   // kilos de una nube nueva; para soltar larvas; tan grande que se parte; (tope)
const PER_KG = 1 / 1000, FAT_KG = 1 / 6000, GULP = 6;
const roomKg = o => Math.max(0, 0.97 - (o.vf ?? 1)) / PER_KG + Math.max(0, 1 - (o.fat ?? 0)) / FAT_KG;   // lo que le entra: lo que le falta a la panza y a la grasa                   // la panza llena de una ballena: una tonelada; lo de más, grasa; kilos por bocanada
const tileI = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
export function seaWetAt(grid, x, y) { const s = seaOf(grid), i = tileI(grid, x, y); return !!s && i >= 0 && grid.lakeId[i] === s.L.id && !!grid.lakeWet[i]; }
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;

// ---------------------------------------------------------------- krill
export const newKrill = (sw, x, y, rng, extra = {}) => ({ k: 'krill', sw, x, y, z: 0, d: 0.5, s: 'swim', t: 0, kg: r1(KG_NEW[0] + rng() * (KG_NEW[1] - KG_NEW[0])), sz: 0.85 + rng() * 0.15, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, ph: rng() * 6, ox: 0, oy: 0, ...extra });
// Lo que pesa una nube (las de partidas viejas, que eran un krill solo, pasan a ser nubes chicas).
export const kgOf = c => c.kg ?? (c.young ? 8 : 60);
// Cuántos krill tiene (un krill grande pesa un gramo; una larva, un décimo).
export const krillCount = c => kgOf(c) * (c.young ? 10000 : 1000);
// Para leer: «120 mil», «un millón de», «2,5 millones de»; y «80 kg», «1,2 toneladas».
export function howMany(n) { if (n < 1e6) return `${Math.max(1, Math.round(n / 1000))} mil`; const m = Math.round(n / 1e5) / 10; return m < 1.05 ? 'un millón de' : `${String(m).replace('.', ',')} millones de`; }
export const kgText = kg => kg >= 1000 ? `${String(Math.round(kg / 100) / 10).replace('.', ',')} toneladas` : `${Math.max(1, Math.round(kg))} kg`;
// Toda la carne de krill del mar (en kilos).
export const krillKg = grid => { let t = 0; for (const c of grid.critters ?? []) if (c.k === 'krill' && !c.gone) t += kgOf(c); return t; };
function swarms(cs) { cs.krill ??= { next: 1, sw: [] }; return cs.krill; }
function newSwarm(cs, x, y) { const K = swarms(cs), s = { id: K.next++, x, y, tx: x, ty: y, t: 0 }; K.sw.push(s); return s; }
// Un enjambre nuevo de n nubes de krill (de edades distintas) en (x, y).
function seedSwarm(grid, rng, list, cs, x, y, n, tick, extra = {}) {
  const s = newSwarm(cs, x, y);
  for (let k = 0; k < n; k++) {
    const a = rng() * 6.28, r = Math.sqrt(rng()) * 1.4;
    list.push(newKrill(s.id, x + Math.cos(a) * r, y + Math.sin(a) * r, rng, { born: tick - Math.floor(rng() * YEAR * 0.6), ox: Math.cos(a) * r, oy: Math.sin(a) * r * 0.6, ...extra }));
  }
  return s;
}
// Un lugar de mar abierto al azar (lejos de la costa).
function openSpot(grid, rng, minFar = 7, near = null, r = 12) {
  const s = seaOf(grid); if (!s) return null;
  for (let k = 0; k < 80; k++) {
    let x, y;
    if (near) { x = near[0] + (rng() - 0.5) * 2 * r; y = near[1] + (rng() - 0.5) * 2 * r; }
    else { const i = s.L.tiles[Math.floor(rng() * s.L.tiles.length)]; x = i % grid.w + rng(); y = ((i / grid.w) | 0) + rng(); }
    if (seaWetAt(grid, x, y) && farAt(grid, x, y) >= (k < 60 ? minFar : 2)) return [x, y];
  }
  return null;
}
// El borde del mapa por donde llega (o se va) algo de mar afuera: la casilla de mar del borde más cercana.
function edgeOf(grid, x, y) {
  let best = null, bd = 1e9;
  const W = grid.w, H = grid.h, test = (tx, ty) => { if (seaWetAt(grid, tx + 0.5, ty + 0.5)) { const d = Math.hypot(tx - x, ty - y) + (farAt(grid, tx + 0.5, ty + 0.5) < DEEP ? 400 : 0); if (d < bd) { bd = d; best = [tx + 0.5, ty + 0.5]; } } };   // (mejor por agua honda)
  for (let t = 0; t < W; t += 2) { test(t, 0); test(t, H - 1); }
  for (let t = 0; t < H; t += 2) { test(0, t); test(W - 1, t); }
  return best;
}

// Cada krill, cada tick: sigue a su enjambre (cada uno en su lugarcito), sube de noche y baja de día, come plancton y
// se escapa de un salto hacia atrás si algo grande se le viene encima.
function krillStep(grid, rng, c, tick, env, bySw) {
  if (!seaWetAt(grid, c.x, c.y)) {                                       // fuera del mar (en la orilla o en agua dulce): no aguanta
    c.out = (c.out ?? 0) + 1; c.s = 'flop'; c.z = c.out % 10 < 3 ? 0.05 : 0;
    if (c.out > 90) die(c, grid.lakeWet?.[tileI(grid, c.x, c.y)] ? 'agua dulce' : 'fuera del agua');
    return;
  }
  c.out = 0;
  if (c.kg == null) c.kg = kgOf(c);
  const S = bySw.get(c.sw);
  if (!S) {                                                              // se perdió: se suma al enjambre más cercano (o arma uno propio)
    let best = null, bd = 6;
    for (const o of bySw.values()) if (o.n > 0) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; best = o; } }
    if (!best) { best = newSwarm(env.cs, c.x, c.y); best.n = 0; bySw.set(best.id, best); }
    c.sw = best.id; best.n++;
    return;
  }
  const night = env.hour >= 19 || env.hour < 6;
  const wantD = c.young ? 0.6 : night ? 0.08 : 0.8;                       // de noche arriba, de día abajo (y las larvas, a media agua)
  // Descanso: el krill es más pesado que el agua y para no hundirse tiene que nadar todo el tiempo. Cuando se llena (o
  // no le dan más las patas) deja de nadar, abre las patas como un paracaídas y se hunde despacio con el enjambre;
  // después vuelve a subir a comer. Lleno pasa varias veces por noche (Tarling y Johnson 2006; Tarling y Thorpe 2017).
  c.gut = Math.max(0, (c.gut ?? 0) - DIGEST);                            // hace la digestión
  const sink = c.s === 'sink';
  if (sink) {
    c.d = Math.min(0.97, c.d + 0.0012);
    if (c.rest === 'tired' ? --c.t <= 0 && (c.ve ?? 1) >= 0.45 : c.gut <= 0.7) { c.s = 'swim'; c.rest = 0; }   // ya hizo lugar (o descansó): vuelve a nadar
  } else c.d += (wantD - c.d) * 0.004;
  if (c.s === 'flee') { if (--c.t <= 0) c.s = 'swim'; else { c.x += c.fx * 0.05; c.y += c.fy * 0.05; if (!seaWetAt(grid, c.x, c.y)) { c.x -= c.fx * 0.05; c.y -= c.fy * 0.05; } return; } }
  if ((tick + (c.e ?? 0)) % 90 === 0) { const a = rng() * 6.28, r = Math.sqrt(rng()) * (1 + Math.min(2.4, Math.sqrt((S.kg ?? 1000) / 900))); c.ox = Math.cos(a) * r; c.oy = Math.sin(a) * r * 0.6; }   // se acomoda en otro lugar del enjambre
  let tx = S.x + c.ox, ty = S.y + c.oy;
  if (farAt(grid, tx, ty) < 3) { tx = S.x + c.ox * 0.3; ty = S.y + c.oy * 0.3; }   // su lugar quedaba muy cerca de la costa: se arrima al centro
  const dx = tx - c.x, dy = ty - c.y, d = Math.sqrt(dx * dx + dy * dy);
  const v = K_V * (c.young ? 0.6 : 1) * (d > 3 ? 1.8 : 1) * (sink ? 0.5 : 1);   // (hundiéndose va a la deriva con los demás)
  if (d > v) {
    const nx = c.x + dx / d * v + Math.sin(tick * 0.05 + c.ph * 7) * 0.004, ny = c.y + dy / d * v;
    if (seaWetAt(grid, nx, ny) && (farAt(grid, nx, ny) >= 3 || farAt(grid, nx, ny) >= farAt(grid, c.x, c.y))) { c.x = nx; c.y = ny; }
    c.hx = dx / d; c.hy = dy / d; if (Math.abs(dx) > d * 0.3) c.face = dx > 0 ? 1 : -1;
  }
  if (!sink && (tick + (c.e ?? 0)) % 30 === 0) {                         // cuela plancton (si hay): lo que come se gasta del mar y la hace crecer
    if ((c.ve ?? 1) < 0.12) { c.s = 'sink'; c.rest = 'tired'; c.t = 200; return; }   // rendida: para de nadar y se deja hundir a descansar
    c.s = 'swim';
    const amt = KRILL_BITE * FEED_BURST * c.kg / 100 * (c.young ? 2 : 1) * (env.season === 3 ? 0.3 : 1);   // (las larvas comen más para su peso; en invierno casi nada)
    if (eatPlankton(grid, c.x, c.y, amt)) {
      c.s = 'graze'; c.gotAt = tick; c.gut = Math.min(1, c.gut + GUT_BITE * (env.season === 3 ? 0.3 : 1));   // (lo que de verdad comió: en invierno, poquito)
      if ((c.vf ?? 1) > 0.4 && c.kg < KG_TOP) c.kg += amt * KG_PLANK;     // bien comida, engorda (y se le suman krill)
      if (tick - (c.ateAt ?? -1e9) > 600) { c.ateAt = tick; ate(c, 'plancton', true, 0.2); }
      if (c.gut >= 1) { c.s = 'sink'; c.rest = 'full'; }                 // con la panza llena: deja de nadar y se hunde mientras digiere
    } else if ((c.vf ?? 1) < 0.3) c.kg *= 0.9995;                         // pasando hambre: los krill se achican (y alguno se muere)
  }
}
// Una vez por tick: cada enjambre se mueve hacia donde hay más plancton (lo que sienten sus krill), con los que tiene.
function swarmTick(grid, rng, list, tick, env) {                        // (list: solo los krill)
  const K = swarms(env.cs), by = new Map();
  for (const s of K.sw) { s.n = 0; s.kg = 0; s.sx = 0; s.sy = 0; s.hungry = 0; by.set(s.id, s); }
  for (const c of list) { const s = by.get(c.sw); if (s) { s.n++; s.kg += kgOf(c); s.sx += c.x; s.sy += c.y; if ((c.vf ?? 1) < 0.7) s.hungry++; } }
  K.sw = K.sw.filter(s => s.n > 0 || tick - (s.made ?? 0) < 5);
  for (const s of K.sw) {
    if (!s.n) continue;
    const cx = s.sx / s.n, cy = s.sy / s.n;
    if (Math.hypot(cx - s.x, cy - s.y) > 4) { s.x = cx; s.y = cy; }   // el centro es donde están (no un punto mágico)
    if (--s.t <= 0) {                                                    // ¿quedarse o correrse? según el plancton de acá y el de al lado
      const here = planktonAt(grid, s.x, s.y), r = richerNear(grid, s.x, s.y, 2), shallow = farAt(grid, s.x, s.y) < DEEP;
      if (!shallow && r && r[2] > here + 0.05 && farAt(grid, r[0], r[1]) >= DEEP) { s.tx = r[0] + (rng() - 0.5) * 2; s.ty = r[1] + (rng() - 0.5) * 2; }
      else { const p = openSpot(grid, rng, DEEP + 2, [s.x, s.y], shallow ? 10 : 3); if (p) { s.tx = p[0]; s.ty = p[1]; } }   // (cerca de la costa: se va mar adentro)
      s.t = 150 + Math.floor(rng() * 200);
    }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), v = 0.008;
    if (d > v) { const nx = s.x + dx / d * v, ny = s.y + dy / d * v, f = farAt(grid, nx, ny); if (seaWetAt(grid, nx, ny) && (f >= DEEP || f > farAt(grid, s.x, s.y))) { s.x = nx; s.y = ny; } else s.t = 0; }
  }
  if (tick % 200 === 0) {                                                // muy grande: se parte; dos que se cruzan: se juntan
    for (const s of [...K.sw]) if (s.n > 40) {
      const t = newSwarm(env.cs, s.x + 1, s.y); t.made = tick; t.n = 0; t.kg = 0; by.set(t.id, t); let k = 0;   // (en el mapa de este tick: sus krill lo encuentran)
      for (const c of list) if (!c.gone && c.sw === s.id && (k++ & 1)) { c.sw = t.id; t.n++; s.n--; t.kg += kgOf(c); s.kg -= kgOf(c); }
      const p = openSpot(grid, rng, 3, [s.x, s.y], 8); if (p) { t.tx = p[0]; t.ty = p[1]; }
    }
    for (const a of K.sw) for (const b of K.sw) if (a !== b && a.n && b.n && a.n + b.n < 30 && Math.hypot(a.x - b.x, a.y - b.y) < 2.5) {
      for (const c of list) if (c.sw === b.id) c.sw = a.id;
      a.n += b.n; a.kg += b.kg; b.n = 0; b.kg = 0;
    }
  }
  return by;
}
// Krill que están a tiro de (x, y), con su profundidad (0 arriba .. 1 abajo).
export function krillNear(grid, x, y, r, maxD = 1) {
  const out = [];
  for (const c of grid.critters ?? []) if (c.k === 'krill' && !c.gone && (c.d ?? 0.5) <= maxD && Math.abs(c.x - x) < r && Math.abs(c.y - y) < r && Math.hypot(c.x - x, c.y - y) < r) out.push(c);
  return out;
}
// Una sardina o un jurel que pasa por una nube se come un bocado de krill (lo usa pond-life).
export function fishEatsKrill(grid, f, rng, name) {
  const k = krillNear(grid, f.x, f.y, 1.1, 0.45)[0];
  if (!k || rng() < 0.5) { if (k) scatter(k, f, rng); return false; }
  biteOf(k, 0.3, name); fed(f, 0.12); ate(f, 'krill', true, 0.12);
  return true;
}
// Le sacan un bocado (en kilos) a la nube; si no le queda casi nada, la nube se terminó. Devuelve lo que se comió.
function biteOf(k, kg, by) {
  const has = kgOf(k), got = Math.min(has, kg);
  k.kg = has - got;
  if (k.kg < 0.5) { die(k, by); return has; }
  return got;
}
function scatter(k, from, rng) {                                         // el salto hacia atrás del krill (se dobla y sale disparado)
  const a = Math.atan2(k.y - from.y, k.x - from.x) + (rng() - 0.5) * 0.8;
  k.s = 'flee'; k.t = 10; k.fx = Math.cos(a); k.fy = Math.sin(a);
}

// ---------------------------------------------------------------- ballenas
export const newWhale = (sex, x, y, rng, extra = {}) => ({ k: 'whale', x, y, z: 0, dp: 0, air: 1, fat: 0.6, s: 'swim', t: 0, sex, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, tx: x, ty: y, ph: rng() * 6, sz: 1, ...extra });
const head = o => [o.x + (o.hx ?? o.face ?? 1) * 1.7 * (o.sz ?? 1), o.y + (o.hy ?? 0) * 1.7 * (o.sz ?? 1)];
// Puede estar ahí: mar, y con el cuerpo entero adentro (no se mete en lo bajito de la costa).
const fits = (grid, x, y, young) => seaWetAt(grid, x, y) && farAt(grid, x, y) >= (young ? 2 : 3);
function swimTo(grid, o, tx, ty, v) {
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  o.blocked = false;
  if (d <= v) return true;
  const ux = dx / d, uy = dy / d;
  o.hx += (ux - o.hx) * 0.05; o.hy += (uy - o.hy) * 0.05;                // gira de a poco: es enorme
  const m = Math.hypot(o.hx, o.hy) || 1; o.hx /= m; o.hy /= m;
  const here = farAt(grid, o.x, o.y);
  for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {                   // la costa adelante: se desliza a lo largo (prueba de costado)
    const cs = Math.cos(da), sn = Math.sin(da), hx = o.hx * cs - o.hy * sn, hy = o.hx * sn + o.hy * cs, nx = o.x + hx * v, ny = o.y + hy * v;
    if (!fits(grid, nx, ny, o.young) && !(seaWetAt(grid, nx, ny) && farAt(grid, nx, ny) > here)) continue;   // (en lo bajito, hacia lo hondo siempre puede)
    if (da) { o.hx += (hx - o.hx) * 0.3; o.hy += (hy - o.hy) * 0.3; const m2 = Math.hypot(o.hx, o.hy) || 1; o.hx /= m2; o.hy /= m2; }
    o.x = nx; o.y = ny; if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1;
    return false;
  }
  o.hx = -o.hx * 0.3 + ux * 0.7; o.hy = -o.hy * 0.3 + uy * 0.7; o.blocked = true;   // no hay por dónde: se da vuelta
  return true;
}
// El camino por el agua: si en línea recta hay tierra en el medio (una punta, una isla, la boca de una bahía), nada
// hacia la celda vecina que queda más cerca del destino por mar (un mapa de distancias por celdas de 4x4 casillas).
const fields = new Map();
function distField(grid, tx, ty, tick) {
  const s = seaOf(grid); if (!s) return null;
  const cw = s.cw, ch = s.ch, cx = Math.floor(tx / CELL), cy = Math.floor(ty / CELL);
  if (cx < 0 || cy < 0 || cx >= cw || cy >= ch) return null;
  const key = cy * cw + cx, old = fields.get(key);
  if (old && old.s === s && tick - old.at < 1200 && tick >= old.at) return old;
  const ok = new Uint8Array(cw * ch);
  for (let k = 0; k < ok.length; k++) if (s.cells[k]) { const x = (k % cw) * CELL + 2, y = ((k / cw) | 0) * CELL + 2; ok[k] = seaWetAt(grid, x, y) && farAt(grid, x, y) >= 3 ? 1 : 0; }
  const dist = new Int16Array(cw * ch).fill(-1), q = [key]; dist[key] = 0;
  for (let h = 0; h < q.length; h++) {
    const k = q[h], x = k % cw, y = (k / cw) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
      const j = ny * cw + nx; if (dist[j] >= 0 || !ok[j]) continue;
      dist[j] = dist[k] + 1; q.push(j);
    }
  }
  const f = { s, at: tick, dist, cw, ch }; fields.set(key, f);
  if (fields.size > 64) fields.delete(fields.keys().next().value);
  return f;
}
function clearLine(grid, x0, y0, x1, y1, young) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 1.5);
  for (let k = 1; k < n; k++) if (!fits(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, young)) return false;
  return true;
}
function steer(grid, o, tx, ty, tick) {
  if (tick - (o.wpAt ?? -1e9) < 30 && o.wpT === Math.round(tx) * 10007 + Math.round(ty)) return [o.wpx, o.wpy];
  o.wpAt = tick; o.wpT = Math.round(tx) * 10007 + Math.round(ty);
  let p = [tx, ty];
  if (!clearLine(grid, o.x, o.y, tx, ty, o.young)) {
    const f = distField(grid, tx, ty, tick);
    if (f) {
      const cx = Math.floor(o.x / CELL), cy = Math.floor(o.y / CELL);
      let bd = 1e9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= f.cw || ny >= f.ch) continue;
        const v = f.dist[ny * f.cw + nx]; if (v >= 0 && v < bd) { bd = v; p = [(nx + 0.5) * CELL, (ny + 0.5) * CELL]; }
      }
    }
  }
  o.wpx = p[0]; o.wpy = p[1];
  return p;
}
// Nada hacia (tx, ty) por el agua; true cuando llegó (o la costa no la deja seguir).
function swimVia(grid, o, tx, ty, v, tick) {
  const [wx, wy] = steer(grid, o, tx, ty, tick);
  const r = swimTo(grid, o, wx, wy, v);
  if (r && !o.blocked && (wx !== tx || wy !== ty) && Math.hypot(tx - o.x, ty - o.y) > 2) { o.wpAt = -1e9; return false; }   // llegó a una parte del camino: sigue
  return r;
}
// El enjambre que siente (las ballenas oyen y huelen las manchas de krill desde lejos), el que más rinde: muchos kilos y cerca.
function swarmFor(grid, env, o, tick, r = 90) {
  let best = null, bs = 0;
  for (const s of env.cs.krill?.sw ?? []) {
    if (!s.n || (s.kg ?? 0) < 30 || (s.id === o.badSw && tick < (o.badUntil ?? 0))) continue;   // (el que no pudo alcanzar hace poco)
    const d = Math.hypot(s.x - o.x, s.y - o.y); if (d > r) continue;
    const v = s.kg / (1 + d / 12) * (farAt(grid, s.x, s.y) >= 5 ? 1 : 0.4);
    if (v > bs) { bs = v; best = s; }
  }
  return best;
}
const WANT_EXTRA = ['Breathe', 'Court', 'Nurse', 'Migrate', 'Calve', 'Call'];

export function whaleStep(grid, rng, o, tick, env) {
  if (o.s === 'beached') return beached(grid, rng, o, tick);
  if (!seaWetAt(grid, o.x, o.y)) { strand(o, grid); return; }           // le levantaron la tierra debajo (o la soltaron en tierra)
  const mom = o.young && o.mom && !o.mom.gone && !o.mom.away ? o.mom : null;
  if (o.young && o.mom && (o.mom.gone || o.mom.away)) { o.mom = null; }  // se quedó sin madre: se las arregla sola
  // el aire: abajo se gasta, arriba se recupera (respirando)
  if (o.dp > 0.25) o.air = Math.max(0, o.air - (o.young ? 1 / 420 : 1 / 760));
  if (o.air <= 0) { o.vh = Math.max(0, (o.vh ?? 1) - 0.004); o.dp = Math.max(0, o.dp - 0.02); }   // se ahoga: sube como sea
  // la grasa: si come de más la guarda; con hambre vive de ella (la madre que amamanta, todo el invierno)
  if (tick % 20 === 0 && (o.vf ?? 1) < 0.35 && (o.fat ?? 0) > 0.02) { o.fat -= 0.0024; fed(o, 0.012); }
  if (o.s === 'breach') return breach(grid, o, tick);
  if (o.s === 'slap') { if (--o.t <= 0) o.s = 'swim'; else if (o.t % 22 === 0) splash(env, o, true); return; }
  if (o.s === 'blow') return blow(grid, rng, o, tick, env);
  if (o.s === 'south') return;
  if (mom) return calfStep(grid, rng, o, mom, tick, env);
  if (o.s === 'leave') {                                                 // se va a pasar el invierno lejos: al borde del mapa y afuera
    if (swimVia(grid, o, o.tx, o.ty, W_V * 1.4, tick) || Math.hypot(o.tx - o.x, o.ty - o.y) < 1.5) { o.away = true; o.s = 'south'; o.x = -60; o.y = -60; o.prey = null; env.news?.('Una ballena se fue a pasar el invierno a aguas lejanas'); }
    o.dp += (0.15 - o.dp) * 0.02;
    return;
  }
  if (o.s === 'feed') return feed(grid, rng, o, tick, env);
  if (o.s === 'rest') {                                                  // flotando quieta en la superficie, como un tronco
    o.dp += (0 - o.dp) * 0.05; o.air = Math.min(1, o.air + 0.004);
    if (--o.t <= 0 || o.air > 0.98 && (o.vf ?? 1) < 0.4 && (o.ve ?? 1) > 0.35) o.s = 'swim';   // con hambre sale a comer (si ya descansó algo)
    return;
  }
  if (o.s === 'nurse') {                                                 // quieta cerca de la superficie: la cría mama
    o.dp += (0.1 - o.dp) * 0.05; o.air = Math.min(1, o.air + 0.002);
    if (--o.t <= 0) o.s = 'swim';
    return;
  }
  // nadando hacia algún lado (a la profundidad que eligió)
  o.dp += ((o.wantDp ?? 0.35) - o.dp) * 0.01;
  const arrived = swimVia(grid, o, o.tx, o.ty, W_V * (o.want === 'Migrate' || o.want === 'Calve' ? 1.3 : 1), tick);
  if (o.court && !o.court.gone && o.want === 'Court') { o.tx = o.court.x - (o.court.hx ?? 1) * 1.5; o.ty = o.court.y - (o.court.hy ?? 0) * 1.5; courtship(grid, rng, o, o.court, tick, env); }
  if (!arrived && --o.t > 0 && o.air > 0.22) return;
  think(grid, rng, o, tick, env);
}

function think(grid, rng, o, tick, env) {
  const season = env.season, adult = !o.young, sw = swarmFor(grid, env, o, tick);
  const winterSoon = season === 3 || (season === 2 && env.sd >= 4);
  const mother = grid.critters.some(c => c.k === 'whale' && c.young && c.mom === o && !c.gone);
  const calfHungry = mother && grid.critters.some(c => c.k === 'whale' && c.young && c.mom === o && !c.gone && (c.vf ?? 1) < 0.75);
  const kin = grid.critters.filter(c => c.k === 'whale' && c !== o && !c.gone && !c.away);
  const near = kin.reduce((m, c) => Math.min(m, Math.hypot(c.x - o.x, c.y - o.y)), 99);
  const mate = adult && (season === 0 || season === 1) && !o.preg && !mother && (o.vf ?? 1) > 0.5 && (o.restUntil ?? 0) < tick
    ? kin.find(c => !c.young && c.sex !== o.sex && !c.preg && (c.restUntil ?? 0) < tick && !grid.critters.some(k => k.mom === c && !k.gone) && Math.hypot(c.x - o.x, c.y - o.y) < 30) : null;
  const extra = {
    Breathe: o.air < 0.6 ? (1 - o.air) ** 2 * 4 + (o.air < 0.25 ? 3 : 0) : 0,
    Court: mate ? 0.55 + (o.sex === 'M' ? 0.2 : 0) : 0,
    Nurse: calfHungry ? 1.2 : 0,
    Migrate: adult && winterSoon && !o.preg && !mother ? 1.4 + (season === 3 ? 1 : 0) : 0,
    Calve: o.preg && winterSoon ? 1.1 : 0,
    Call: near > 18 ? 0.22 + (1 - (o.mi?.[3] ?? 0.5)) * -0.1 + (o.mi?.[3] ?? 0.5) * 0.3 : 0,
    Play: (o.young ? 0.25 : 0.06) + (o.mi?.[4] ?? 0.5) * 0.1,
  };
  const can = ['Eat', 'Rest', 'Explore', 'Social', 'Play', ...WANT_EXTRA];
  const want = decide(o, tick, rng, {
    can, food: sw ? Math.min(1, sw.kg / 1500) : 0, night: false, alone: near > 12 ? Math.min(1, near / 40) : 0, extra,
    scale: { Eat: (roomKg(o) < 40 ? 0 : 1) * (season === 2 ? 1.25 : 1) * ((o.fat ?? 0.5) < 0.4 ? 1.3 : 1) * (season !== 3 && (o.fat ?? 0.5) < 0.75 ? 1.25 : 1) * (sw ? 1 : 0.6), Rest: o.preg || mother ? 1.2 : 1 },
  });
  o.court = null; o.wantDp = 0.35; o.t = 160 + Math.floor(rng() * 160);
  if (want === 'Breathe') { o.wantDp = 0; o.s = 'blow'; o.n = 3 + Math.floor(rng() * 4); o.t = 30; return; }
  if (want === 'Eat' && sw) {                                            // al enjambre: lo cuela pasando a su altura
    const kd = avgDepth(grid, sw); o.s = 'feed'; o.sw = sw.id; o.t = 500 + Math.round(Math.hypot(sw.x - o.x, sw.y - o.y) / (W_V * 1.6)); o.wantDp = kd; o.tx = sw.x; o.ty = sw.y; o.gulp = 0; o.ptx = null; o.stuck = 0;
    remember(o, 'food', sw.x, sw.y, tick, 0.5);
    return;
  }
  if (want === 'Eat') {                                                  // no siente ningún enjambre: adonde comió antes, o hacia el agua más verde
    const m = foodMemory(o, tick, 120), r = m ? null : richerNear(grid, o.x, o.y, 6), p = m ? [m.x, m.y] : r ? [r[0], r[1]] : openSpot(grid, rng, 6, [o.x, o.y], 15);
    if (p) { const q = fits(grid, p[0], p[1]) ? p : openSpot(grid, rng, 4, p, 4); if (q) { o.tx = q[0]; o.ty = q[1]; } }
    return;
  }
  if (want === 'Rest') { o.s = 'rest'; o.t = 200 + Math.floor(rng() * 300); return; }
  if (want === 'Nurse') { o.s = 'nurse'; o.t = 220; return; }
  if (want === 'Play') { if (rng() < 0.5) { o.s = 'breach'; o.jp = 0; o.wantDp = 0; } else { o.s = 'slap'; o.t = 90; } return; }
  if (want === 'Call') {                                                 // un «uuup» que se oye lejísimos bajo el agua
    if (rng() < 0.5) floatText(o.x, o.y - 1.2, '¡Uuuup!', '#cfe8ff');
    for (const c of kin) if (Math.hypot(c.x - o.x, c.y - o.y) < 60 && !c.young) { c.heard = { x: o.x, y: o.y, at: tick }; }
    o.calledAt = tick;
  }
  if (want === 'Social' || want === 'Call') {                            // hacia las otras (las que vio o las que oyó llamar)
    const h = o.heard && tick - o.heard.at < 1500 ? o.heard : null, c = kin.filter(k => !k.young).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    const p = h ?? c; if (p) { const q = openSpot(grid, rng, 4, [p.x, p.y], 3); if (q) { o.tx = q[0]; o.ty = q[1]; } }
    return;
  }
  if (want === 'Court' && mate) { o.court = mate; o.tx = mate.x; o.ty = mate.y; o.wantDp = 0.05; o.t = 200; return; }
  if (want === 'Migrate') { const e = edgeOf(grid, o.x, o.y); if (e) { o.s = 'leave'; o.tx = e[0]; o.ty = e[1]; } return; }
  if (want === 'Calve') {                                                // la costa abrigada: agua tranquila no muy lejos de la orilla
    const p = calmBay(grid, rng, o); if (p) { o.tx = p[0]; o.ty = p[1]; o.wantDp = 0.1; }
    return;
  }
  const p = openSpot(grid, rng, 6, [o.x, o.y], 16);                      // explorar el mar abierto
  if (p) { o.tx = p[0]; o.ty = p[1]; o.wantDp = 0.3 + rng() * 0.3; }
}
// Por dónde pasar a través del enjambre: del lado de donde viene y hacia el agua abierta (rodea si la costa no deja).
function passThrough(grid, o, S, rng, other) {
  const a0 = other ? rng() * 6.283 : Math.atan2(S.y - o.y, S.x - o.x);
  for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 3.14]) {
    const a = a0 + da, x = S.x + Math.cos(a) * 2.5, y = S.y + Math.sin(a) * 2.5;
    if (fits(grid, x, y, o.young) && fits(grid, (x + o.x) / 2, (y + o.y) / 2, o.young)) { o.ptx = x; o.pty = y; return; }
  }
  o.ptx = S.x; o.pty = S.y;
}
function avgDepth(grid, sw) {
  let t = 0, n = 0;
  for (const c of grid.critters) if (c.k === 'krill' && !c.gone && c.sw === sw.id) { t += c.d ?? 0.5; n++; if (n > 20) break; }
  return n ? Math.max(0, Math.min(0.85, t / n)) : 0.3;
}
function calmBay(grid, rng, o) {
  for (let k = 0; k < 60; k++) {
    const p = openSpot(grid, rng, 3, [o.x, o.y], 20 + k);
    if (p && farAt(grid, p[0], p[1]) <= 6) return p;
  }
  return null;
}
// Colando el enjambre: nada despacio a través de él con la boca abierta; de la nube que le queda delante de la boca se
// traga un buen pedazo por bocanada (a veces la nube se abre de un salto y se le escapa). Con la panza llena (cerca de una
// tonelada) sigue tragando y lo guarda como grasa.
function feed(grid, rng, o, tick, env) {
  const S = (env.cs.krill?.sw ?? []).find(s => s.id === o.sw);
  o.dp += ((o.wantDp ?? 0.3) - o.dp) * 0.02;
  if (!S || !S.n || --o.t <= 0 || o.air < 0.22 || roomKg(o) < 8) { o.s = 'swim'; o.t = 0; o.mouth = 0; return; }
  if (o.ptx == null || Math.hypot(S.x - o.ptx, S.y - o.pty) > 6) passThrough(grid, o, S, rng, false);   // atraviesa el enjambre de punta a punta
  const far = Math.hypot(S.x - o.x, S.y - o.y) > 5;
  if (far ? swimVia(grid, o, o.ptx, o.pty, W_V * 1.6, tick) : swimTo(grid, o, o.ptx, o.pty, W_FEED)) {
    if (o.blocked) {                                                      // la costa en el medio: prueba por otro lado y, si no hay forma, busca otro
      if (++o.stuck > 40) { o.badSw = S.id; o.badUntil = tick + 2400; o.stuck = 0; o.s = 'swim'; o.t = 0; o.mouth = 0; return; }
      passThrough(grid, o, S, rng, true);
    } else { o.stuck = 0; o.ptx = null; }                                // del otro lado: da la vuelta y vuelve a pasar
  }
  o.tx = S.x; o.ty = S.y;
  if (tick % 4) return;
  o.wantDp = avgDepth(grid, S);
  if (far) { o.mouth = 0; return; }
  const [hx, hy] = head(o);
  let got = 0;
  const can = Math.min(GULP, roomKg(o));                                  // llena: ya no traga más de lo que le entra
  for (const k of krillNear(grid, hx, hy, 2.3)) {
    if (Math.hypot(k.x - hx, k.y - hy) > 1.2 + Math.min(1.1, 0.16 + 0.09 * Math.sqrt(kgOf(k) / 100))) continue;   // la boca abierta alcanza la nube (y la nube grande es ancha)
    if (Math.abs((k.d ?? 0.5) - o.dp) > 0.45) continue;                   // a otra altura: le pasa por arriba o por abajo
    if (rng() < 0.12 + (k.young ? 0.1 : 0)) { scatter(k, { x: hx, y: hy }, rng); continue; }   // ¡la nube se abrió de un salto!
    got += biteOf(k, Math.min(can - got, kgOf(k) * (0.3 + rng() * 0.4) + 0.5), 'ballena');
    if (got >= can - 0.01) break;
  }
  o.mouth = got ? 1 : Math.max(0, (o.mouth ?? 0) - 0.25);
  if (got) {
    const toBelly = Math.min(got, Math.max(0, 0.97 - (o.vf ?? 1)) / PER_KG);   // primero llena la panza; lo de más, grasa
    fed(o, toBelly * PER_KG); o.fat = Math.min(1, (o.fat ?? 0) + (got - toBelly) * FAT_KG);
    o.kgDay = (o.kgDay ?? 0) + got; o.gulp = (o.gulp ?? 0) + 1; o.fedAt = tick;
    if (tick - (o.ateAt ?? -1e9) > 300) { o.ateAt = tick; ate(o, 'krill', true, 0.3); }
  }
  if (o.gulp >= 6 && tick - (o.saidFeed ?? 0) > 1800) { o.saidFeed = tick; env.say?.('whale', o.x, o.y - 1.4, 'Una ballena cuela krill con la boca abierta', '#cfe8ff'); }
}
// En la superficie: sopla (el chorro en V), respira, vuelve a soplar unas veces y se hunde otra vez.
function blow(grid, rng, o, tick, env) {
  o.dp += (0 - o.dp) * 0.06;
  if (o.dp > 0.08) { swimTo(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, W_V * 0.6); return; }
  swimTo(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, W_V * 0.35);
  if (--o.t > 0) return;
  o.spout = tick; o.air = Math.min(1, o.air + 0.22); o.n--;
  o.t = 40 + Math.floor(rng() * 20);
  if (o.n <= 0 && o.air > 0.85) { o.s = 'swim'; o.t = 0; o.wantDp = 0.35; }
}
function breach(grid, o, tick) {
  o.jp = (o.jp ?? 0) + 1 / 70;
  if (o.jp < 0.3) { o.dp = Math.max(0, o.dp - 0.04); return; }        // toma impulso desde abajo
  const p = (o.jp - 0.3) / 0.7;
  o.z = Math.sin(Math.min(1, p) * Math.PI) * 1.3 * (o.sz ?? 1);
  swimTo(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, W_V * 0.8);
  if (p >= 1) { o.z = 0; o.s = 'swim'; o.t = 0; o.jp = 0; addSplash(grid, o.x, o.y, true); burst(o.x, o.y, 'splash'); burst(o.x + 0.6, o.y, 'splash'); }
}
function splash(env, o, big) { env.splash?.(o.x - (o.hx ?? 1) * 1.8, o.y, big); burst(o.x - (o.hx ?? 1) * 1.8, o.y, 'splash'); }
function addSplash(grid, x, y) { grid.critters.push({ k: 'ring', x, y, z: 0, t: 0, life: 40, big: true }); }
// La cría: pegada al costado de la madre (en su estela), sube a respirar más seguido, mama cuando tiene hambre y juega.
function calfStep(grid, rng, o, mom, tick, env) {
  const side = (o.e ?? 1) % 2 ? 1 : -1, tx = mom.x - (mom.hx ?? 1) * 0.6 - (mom.hy ?? 0) * side * 0.9, ty = mom.y - (mom.hy ?? 0) * 0.6 + (mom.hx ?? 1) * side * 0.6;
  const d = Math.hypot(tx - o.x, ty - o.y);
  if (d > 6) { o.x = tx; o.y = ty; }
  else swimTo(grid, o, tx, ty, Math.min(W_V * 1.5, d * 0.05 + 0.003));
  o.hx += ((mom.hx ?? 1) - o.hx) * 0.05; o.hy += ((mom.hy ?? 0) - o.hy) * 0.05; o.face = mom.face;
  o.dp += (Math.min(0.3, mom.dp) - o.dp) * 0.05;
  if (o.air < 0.4) o.dp += (0 - o.dp) * 0.1;
  if (o.dp < 0.08) { o.air = Math.min(1, o.air + 0.01); if (tick - (o.spout ?? 0) > 70 && o.air < 0.9) o.spout = tick; }
  if ((mom.s === 'nurse' || mom.s === 'rest') && (o.vf ?? 1) < 0.95 && d < 2 && tick % 20 === 0 && (mom.fat ?? 0) > 0.03) {   // mama: la leche sale de la grasa de la madre
    fed(o, 0.035); mom.fat = Math.max(0, mom.fat - 0.006); o.s = 'suckle';
  } else if (o.s === 'suckle' && mom.s !== 'nurse') o.s = 'swim';
  if (o.s !== 'suckle' && mom.s !== 'feed' && rng() < 0.0008) { o.s = 'breach'; o.jp = 0; }   // de vez en cuando, ¡un saltito!
  if (tick % 60 === 0) decide(o, tick, rng, { can: ['Eat', 'Social', 'Play', 'Rest'], food: mom.s === 'nurse' ? 1 : 0, alone: Math.min(1, d / 6) });
}
function courtship(grid, rng, o, f, tick, env) {
  if (o.sex !== 'M' || Math.hypot(f.x - o.x, f.y - o.y) > 3) return;
  if (tick % 120 === 0) splash(env, o, false);
  if (f.preg || rng() > 0.004) return;
  f.preg = tick; f.pregBy = o.e;
  Object.defineProperty(f, '_par', { value: [parSnap(f), parSnap(o)], writable: true, configurable: true, enumerable: false });
  o.court = null; o.want = null; f.restUntil = tick + YEAR * 2;
  env.say?.('whalemate', f.x, f.y - 1.4, 'Dos ballenas se cortejan dando vueltas juntas en la superficie', '#cfe8ff');
}
// Fuera del mar: la misma ballena, varada. Coletea; si el mar está al lado, a lo mejor vuelve; si no, se muere.
function strand(o, grid) { o.s = 'beached'; o.out = 0; o.z = 0; o.dp = 0; o.mom = null; floatText(o.x, o.y - 1, '¡Una ballena varada!', '#d8e0ea'); }
function beached(grid, rng, o, tick) {
  if (seaWetAt(grid, o.x, o.y) && farAt(grid, o.x, o.y) >= 2) { o.s = 'swim'; o.t = 0; o.out = 0; floatText(o.x, o.y - 1, '¡Volvió al mar!', '#cfe8ff'); burst(o.x, o.y, 'splash'); return; }
  o.out = (o.out ?? 0) + 1;
  const i = tileI(grid, o.x, o.y), fresh = i >= 0 && !!grid.lakeWet?.[i] && !seaWetAt(grid, o.x, o.y);
  o.fresh = fresh;
  const lim = fresh ? 2400 : 1400, life = Math.max(0, 1 - o.out / lim);
  o.vh = Math.min(o.vh ?? 1, life);
  if (o.out % 30 === 0) {                                                // un coletazo: hacia el mar si está al lado
    let best = null, bd = 2.6;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = o.x + dx, y = o.y + dy; if (seaWetAt(grid, x, y)) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = [x, y]; } } }
    if (best) { const a = Math.atan2(best[1] - o.y, best[0] - o.x); o.x += Math.cos(a) * 0.12; o.y += Math.sin(a) * 0.12; o.face = Math.cos(a) >= 0 ? 1 : -1; }
  }
  if (life > 0) return;
  die(o, fresh ? 'agua dulce' : 'varada');
  leaveBody(grid, o, false);
  floatText(o.x, o.y - 1.2, 'La ballena varada se murió', '#d8e0ea');
}

// ---------------------------------------------------------------- la ballena muerta
// Su cuerpo queda: una montaña de carne de verdad que se gasta. Flotando en el mar, la corriente la va acercando a la costa
// y los tiburones la muerden desde el agua; en la playa la comen los buitres, las águilas, los cangrejos y las moscas (para
// ellos es carroña como cualquier otra). Se pudre despacio y al final quedan los huesos, que también se deshacen.
const WHALE_MEAT = 800;                                                  // (un ciervo tiene 60)
function leaveBody(grid, o, afloat) {
  if (o.bodied) return;
  o.bodied = true;
  const meat = Math.round(WHALE_MEAT * (o.sz ?? 1) ** 2);
  grid.critters.push({ k: 'stranded', what: 'whale', x: o.x, y: o.y, z: 0, t: 12 * DAY, dead: true, fresh: !!o.fresh, afloat, face: o.face, hx: o.hx, ph: o.ph, sex: o.sex, of: o.uid, young: !!o.young, sz: o.sz ?? 1, meat, meat0: meat, bid: Math.floor(Math.random() * 1e9) });
}
// Cada tick (desde strandedStep): flota hacia la costa, y su carne está a mano de los carroñeros de tierra (en el mundo).
export function whaleBody(grid, o, tick) {
  o.meat ??= WHALE_MEAT; o.meat0 ??= o.meat; o.bid ??= Math.floor(Math.random() * 1e9);
  if (o.afloat && tick % 4 === 0) {
    const f = farAt(grid, o.x, o.y);
    if (!seaWetAt(grid, o.x, o.y) || f <= 1) o.afloat = false;          // llegó a la orilla: queda en la playa
    else {
      let bx = 0, by = 0, bf = f;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = farAt(grid, o.x + dx, o.y + dy); if (g > 0 && g < bf) { bf = g; bx = dx; by = dy; } }
      o.x += bx * 0.008; o.y += by * 0.008;
    }
  }
  if (tick % 20) return;
  const w = grid._w;
  if (w && !o.bones) {
    let car = o.ce != null && w.has(o.ce, 'Carcass') ? w.get(o.ce, 'Carcass') : null;
    if (car && car.whale !== o.bid) car = null;
    if (!car) {                                                          // (la primera vez, o después de cargar la partida)
      o.ce = null;
      for (const q of w.query('Carcass')) if (w.get(q, 'Carcass').whale === o.bid) { o.ce = q; car = w.get(q, 'Carcass'); break; }
      if (!car && o.meat > 1) { o.ce = w.create(); w.add(o.ce, 'Position', { x: o.x, y: o.y, face: o.face ?? 1 }); car = { meat: o.meat, rotAt: tick + o.t, cause: 'varada', whale: o.bid }; w.add(o.ce, 'Carcass', car); }
    }
    if (car) { o.meat = Math.min(o.meat, car.meat); car.meat = o.meat; car.rotAt = tick + o.t; const p = w.get(o.ce, 'Position'); if (p) { p.x = o.x; p.y = o.y; } }
  }
  if (!o.bones && (o.meat <= 1 || o.t <= 4 * DAY)) {                    // se la comieron toda (o lo que quedó se pudrió): los huesos
    o.bones = true; o.t = Math.min(o.t, 4 * DAY);
    if (o.ce != null && w?.has(o.ce, 'Carcass') && w.get(o.ce, 'Carcass').whale === o.bid) w.destroy(o.ce);
    o.ce = null;
    floatText(o.x, o.y - 1, o.meat <= 1 ? 'De la ballena quedaron los huesos' : 'La ballena se pudrió: quedaron los huesos', '#e8e0cc');
  }
}
// Dónde puede morder un tiburón: el agua de mar más cerca del cuerpo (al costado, no adentro).
export function biteSpot(grid, b) {
  let best = null, bd = 3;
  for (let dy = -2.5; dy <= 2.5; dy += 0.5) for (let dx = -2.5; dx <= 2.5; dx += 0.5) {
    const d = Math.hypot(dx, dy); if (d < 0.7 || d >= bd) continue;
    const x = b.x + dx, y = b.y + dy;
    if (seaWetAt(grid, x, y)) { bd = d; best = [x, y]; }
  }
  return best;
}

// ---------------------------------------------------------------- el sistema (desde critterSystem)
export function seaTick(grid, rng, list, tick, env) {
  if (!seaOf(grid)) return;
  planktonTick(grid, tick);
  const krill = [], whales = [];
  for (const c of list) {                                                // (una sola pasada por todas las criaturas)
    const k = c.k;
    if (k === 'krill') { if (!c.gone && !c.away) krill.push(c); }
    else if (k === 'whale') {
      if (c.gone) { if (!c.bodied && !c.away && c._H?.cause !== 'tiburón') leaveBody(grid, c, seaWetAt(grid, c.x, c.y)); }   // murió en el mar: el cuerpo flota
      else if (!c.away) whales.push(c);
    }
  }
  const by = swarmTick(grid, rng, krill, tick, env);
  for (const c of krill) if (!c.gone) krillStep(grid, rng, c, tick, env, by);
  for (const c of whales) if (!c.gone) whaleStep(grid, rng, c, tick, env);
}
// Una vez por día: el krill pone larvas y crece, nacen las ballenitas, los que se fueron vuelven, y llega lo que falta.
export function seaLifeDay(grid, rng, list, tick, env) {
  if (!seaOf(grid)) return null;
  const cs = env.cs, season = env.season, sd = env.sd;
  let news = null;
  const krill = list.filter(c => c.k === 'krill' && !c.gone);
  // krill: las larvas crecen si comen; en primavera y verano las nubes grandes y bien comidas sueltan una nube de larvas
  // donde hay plancton (sus kilos salen de la madre), y la nube que ya es enorme se parte en dos
  let made = 0, larvae = 0, kgAll = 0;
  for (const c of krill) {
    c.kg = r1(kgOf(c)); kgAll += c.kg;
    if ((c.sz ?? 1) < 1) { c.sz = r2(Math.min(1, (c.sz ?? 1) + 0.09 * Math.max(0.2, c.vf ?? 0.5))); if (c.sz >= 0.75) c.young = false; }
  }
  const room = () => krill.length + made < KRILL_MAX;
  if (season <= 1 || (season === 2 && sd < 2)) for (const f of krill) {
    if (f.young || (f.vf ?? 0) < 0.5 || f.kg < KG_LAY || tick - (f.laid ?? -1e9) < 3 * DAY || !room()) continue;
    if (planktonAt(grid, f.x, f.y) < 0.15) continue;                      // sin comida para las larvas, no las suelta
    const kg = r1(f.kg * 0.12); f.kg = r1(f.kg - kg); f.laid = tick;
    const mate = krill.find(o => o !== f && o.sw === f.sw && !o.young && !o.gone) ?? f;   // (los krill de las nubes vecinas se cruzan)
    list.push(newKrill(f.sw, f.x + (rng() - 0.5) * 0.8, f.y + (rng() - 0.5) * 0.6, rng, { young: true, sz: 0.3, d: 0.7, born: tick, vf: 0.7, kg, par: [parSnap(f), parSnap(mate)] }));
    made++; larvae++;
  }
  for (const f of krill) if (f.kg > KG_SPLIT && room()) {
    const kg = r1(f.kg / 2); f.kg = r1(f.kg - kg);
    list.push(newKrill(f.sw, f.x + (rng() - 0.5), f.y + (rng() - 0.5) * 0.6, rng, { born: f.born ?? tick, kg, sz: f.sz ?? 1, young: !!f.young, vf: f.vf, d: f.d, par: [parSnap(f), parSnap(f)] }));
    made++;
  }
  if (larvae && !cs.toldKrill?.[season]) { (cs.toldKrill ??= {})[season] = true; news ??= season === 0 ? 'Floreció el plancton en el mar abierto: el krill está soltando nubes de larvas' : `El krill soltó ${larvae} nubes de larvas en el mar abierto`; }
  // si casi no queda krill, la corriente trae un enjambre de mar afuera
  if (kgAll < 4000 && season !== 3) {
    const e = edgeOf(grid, grid.w * Math.floor(rng() * 2), grid.h * rng());
    if (e) { seedSwarm(grid, rng, list, cs, e[0], e[1], 10, tick); news ??= 'La corriente trajo un enjambre de krill desde mar afuera'; }
  }
  // ballenas
  const whales = list.filter(c => c.k === 'whale' && !c.gone);
  for (const c of whales) {
    c.kgYest = Math.round(c.kgDay ?? 0); c.kgDay = 0;                    // lo que comió en el día (para la ficha)
    if (c.young && (c.sz ?? 1) < 1) c.sz = r2(Math.min(1, (c.sz ?? 1) + 0.03 * Math.max(0.3, c.vf ?? 0.5)));
    if (c.young && c.born != null && tick - c.born > YEAR) { c.young = false; c.mom = null; c.s = 'swim'; c.t = 0; news ??= 'Una ballenita ya es grande: deja a su madre y se va sola por el mar'; }
  }
  for (const f of whales) if (f.preg && !f.away && (season === 3 || tick - f.preg > YEAR * 0.85)) {   // invierno: nace la ballenita
    const calf = newWhale(rng() < 0.5 ? 'M' : 'F', f.x - (f.hx ?? 1) * 1.2, f.y + 0.6, rng, { young: true, mom: f, sz: 0.38, born: tick, fat: 0.3, vf: 0.8, ...(f._par ? { par: f._par } : {}) });
    list.push(calf); f.preg = null; f.restUntil = tick + YEAR * 2;
    news ??= 'Nació una ballenita en el agua tranquila de la costa: mama de la madre y la sigue pegada a su costado';
  }
  if (season === 0 && sd <= 2) for (const c of whales) if (c.away && rng() < 0.6) {   // primavera: vuelven las que se fueron
    const e = edgeOf(grid, rng() * grid.w, rng() * grid.h); if (!e) continue;
    c.away = false; c.s = 'swim'; c.x = e[0]; c.y = e[1]; c.t = 0; c.dp = 0.2;
    const p = openSpot(grid, rng, 8); if (p) { c.tx = p[0]; c.ty = p[1]; }
    news ??= 'Volvieron las ballenas al mar abierto: vienen a comer krill';
  }
  const here = whales.filter(c => !c.young && !c.away), all = whales.filter(c => !c.young);
  if (season !== 3 && tick - (cs.whaleIn ?? -1e9) > 8 * DAY && (all.filter(c => c.sex === 'M').length < 2 || all.filter(c => c.sex === 'F').length < 2)) {   // al menos dos parejas: llega una de mar afuera
    const sex = all.filter(c => c.sex === 'F').length < 2 ? 'F' : 'M', e = edgeOf(grid, rng() * grid.w, rng() * grid.h);
    if (e) { cs.whaleIn = tick; const w = newWhale(sex, e[0], e[1], rng, { born: tick - Math.floor((6 + rng() * 20) * YEAR), dp: 0.2 }); const p = openSpot(grid, rng, 8); if (p) { w.tx = p[0]; w.ty = p[1]; } list.push(w); news ??= 'Llegó una ballena desde mar afuera'; }
  }
  void here;
  return news;
}
// El mundo arranca con dos parejas de ballenas y unos enjambres de krill en el mar abierto (también en partidas viejas).
export function initSeaLife(grid, rng, list, tick, cs) {
  if (!seaOf(grid)) return;
  for (let k = 0; k < 10; k++) { const p = openSpot(grid, rng, DEEP + 3); if (p) seedSwarm(grid, rng, list, cs, p[0], p[1], 10 + Math.floor(rng() * 5), tick); }
  for (let k = 0; k < 4; k++) {
    const p = openSpot(grid, rng, 10); if (!p) continue;
    const w = newWhale(k % 2 ? 'F' : 'M', p[0], p[1], rng, { born: tick - Math.floor((5 + rng() * 25) * YEAR), fat: 0.5 + rng() * 0.3, dp: rng() * 0.4 });
    list.push(w);
  }
}
// Soltar (herramienta Vida → Agua). Se suelta donde se toca: en el mar sigue su vida; en tierra o en agua dulce queda varada
// (la ballena) o se muere enseguida (el krill), como pasaría de verdad.
export function releaseSea(grid, kind, x, y, rng, tick) {
  const list = grid.critters, cs = grid.critterState, sea = seaOf(grid);
  if (!sea) return kind === 'whale' ? 'Las ballenas viven en el mar: en este mapa no hay mar' : 'El krill vive en el mar: en este mapa no hay mar';
  const px = x + 0.5, py = y + 0.5, wet = seaWetAt(grid, px, py);
  if (kind === 'krill') {
    if (!wet) {
      for (let k = 0; k < 4; k++) list.push(newKrill(-1, px + (rng() - 0.5), py + (rng() - 0.5) * 0.6, rng, { born: tick }));
      return grid.lakeWet?.[tileI(grid, px, py)] ? 'El krill es de mar: en el agua dulce no aguanta y se muere' : 'El krill fuera del agua no puede respirar: salta un rato y se muere';
    }
    seedSwarm(grid, rng, list, cs, px, py, 8, tick).made = tick;
    return farAt(grid, px, py) >= 4 ? 'Soltaste un enjambre de krill (8 nubes, casi dos toneladas): busca el plancton y crece si hay comida' : 'Soltaste un enjambre de krill cerca de la costa: las sardinas se van a dar un festín; busca el plancton mar adentro';
  }
  const w = newWhale(rng() < 0.5 ? 'M' : 'F', px, py, rng, { born: tick - Math.floor((6 + rng() * 15) * YEAR), dp: 0 });
  list.push(w);
  if (!wet) { strand(w, grid); return grid.lakeWet?.[tileI(grid, px, py)] ? 'Una ballena en agua dulce: no cabe ni puede vivir ahí, queda varada' : '¡Una ballena en tierra! Queda varada: si el mar está al lado, coletea hacia el agua; si no, se muere aplastada por su propio peso'; }
  if (farAt(grid, px, py) < 3) { const p = openSpot(grid, rng, 6, [px, py], 12); if (p) { w.tx = p[0]; w.ty = p[1]; w.t = 300; } }
  return 'Soltaste una ballena franca: nada al mar abierto a buscar krill';
}

// ---------------------------------------------------------------- la ficha
export const WHALE_DOING = {
  swim: 'nadando despacio', feed: 'colando krill con la boca abierta: las barbas lo dejan adentro y el agua sale', blow: 'en la superficie, soplando: el chorro en V es el aire que sale caliente',
  rest: 'flotando quieta en la superficie, descansando como un tronco', nurse: 'quieta cerca de la superficie: la ballenita mama', breach: '¡saltó fuera del agua!',
  slap: 'golpeando el agua con la cola', leave: 'yéndose a pasar el invierno a aguas lejanas', suckle: 'mamando de la madre', beached: '¡varada fuera del agua!', south: 'lejos, en aguas lejanas',
};
export function seaInfo(grid, c) {
  if (c.k === 'krill') {
    const name = c.young ? 'Nube de larvas de krill' : 'Nube de krill';
    const doing = c.s === 'flop' ? '¡fuera del mar, saltando!' : c.s === 'flee' ? '¡se abrió de un salto para escaparse!' : c.s === 'graze' ? 'comiendo plancton'
      : c.s === 'sink' ? (c.rest === 'tired' ? 'cansada: deja de nadar y se deja hundir despacio para descansar' : 'llena: deja de nadar y se hunde despacio con las patas abiertas, como un paracaídas (así descansa)') : (c.d ?? 0.5) < 0.3 ? 'nadando con el enjambre cerca de la superficie' : 'nadando con el enjambre, abajo en lo hondo';
    return `<strong>${name}</strong>${doing} · Cerca de ${howMany(krillCount(c))} krill nadando apretados: pesan ${kgText(kgOf(c))}. Cada krill es un crustáceo del largo de un dedo, casi transparente y rosado. La nube come plancton: si encuentra, engorda; si no, se achica. De día baja a lo hondo y de noche sube. En primavera y verano suelta nubes de larvas. La comen las ballenas (de a bocados de varios kilos), las sardinas y los jureles`;
  }
  if (c.k === 'whale') {
    const name = c.young ? 'Ballenita' : 'Ballena franca austral';
    let doing = WHALE_DOING[c.s] ?? 'nadando';
    if (c.s === 'swim' && c.want === 'Migrate') doing = 'preparándose para irse a pasar el invierno lejos';
    if (c.s === 'swim' && c.want === 'Calve') doing = 'yendo al agua tranquila de la costa a tener su cría';
    if (c.s === 'swim' && c.want === 'Court') doing = 'cortejando: nadan juntos, se rozan y dan vueltas';
    if (c.s === 'swim' && c.dp > 0.5) doing = 'buceando en lo hondo';
    if (c.s === 'beached') doing = c.fresh ? '¡en agua dulce, varada!' : '¡varada fuera del agua!';
    const mom = c.young ? (c.mom && !c.mom.gone ? 'Sigue pegada al costado de su madre y mama de su leche (que sale de la grasa de la madre)' : 'Se quedó sin madre: se las arregla sola') : c.preg ? 'Espera una cría: en invierno se acerca a la costa abrigada a tenerla' : '';
    const ateTxt = c.young && c.mom ? '' : (c.kgDay ?? 0) >= 1 ? `Hoy lleva comidos ${kgText(c.kgDay)} de krill · ` : c.kgYest ? `Ayer comió ${kgText(c.kgYest)} de krill · ` : '';
    return `<strong>${name}</strong>${doing} · ${mom ? mom + ' · ' : ''}${ateTxt}Respira aire: aguanta un rato abajo y sube a soplar. Come krill (y nada más): lo cuela con las barbas, y se llena con cerca de una tonelada (un millón de krill). Lo que le sobra lo guarda como grasa para el invierno. En invierno la mayoría se va a aguas lejanas; las madres tienen la cría cerca de la costa`;
  }
  return null;
}
// Barras extra de la ficha de la ballena: el aire y la grasa.
export const whaleBars = c => c.k === 'whale' ? [['Aire', c.air ?? 1, '#9fd8f0'], ['Grasa', c.fat ?? 0.5, '#e8d6a8']] : [];

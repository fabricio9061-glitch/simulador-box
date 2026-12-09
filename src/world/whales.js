// El mar abierto: plancton → krill → ballenas.
// · Krill: crustáceos chiquitos (del largo de un dedo) que andan en enjambres. Cada uno es un individuo con su vida, su
//   carácter y su memoria (critter-mind), su hambre, su edad y su familia: nace de una madre, come plancton de verdad
//   (plankton.js: lo que come se gasta), crece, pone sus propias larvas y se muere de viejo, de hambre o comido. De día el
//   enjambre baja a lo hondo (escapa de los que cazan mirando) y de noche sube a comer cerca de la superficie. El enjambre
//   no es una cuenta: es la suma de los que nadan juntos; se corre hacia donde hay más plancton, se parte cuando es muy
//   grande y se junta con otro cuando se cruzan. Lo comen las ballenas, las sardinas y los jureles. Si el mar se queda
//   sin krill, las corrientes traen un enjambre de mar afuera (el mar es más grande que el mapa).
// · Ballena franca austral: negra, sin aleta en el lomo, con callosidades blancas en la cabeza y un soplido en V. Cada una
//   es un individuo con su mente y su vida. Respira aire: aguanta un rato abajo y sube a soplar varias veces seguidas. Come
//   krill filtrándolo: nada despacio con la boca abierta a través del enjambre y las barbas lo cuelan (lo que no necesita lo
//   guarda como grasa). Descansa flotando en la superficie, salta fuera del agua y golpea con la cola, y llama a las otras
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
import { decide } from '../ai/critter-brain.js';
import { ate } from '../ai/diet.js';
import { remember } from '../ai/mind.js';
import { seaOf, farAt, planktonAt, eatPlankton, richerNear, planktonTick } from './plankton.js';
import { parSnap } from './pond-life.js';

const DAY = TICKS_PER_DAY, YEAR = SEASON_DAYS * 4 * DAY;
const W_V = 0.02, W_FEED = 0.011, K_V = 0.012;                          // velocidades (casillas por tick)
const KRILL_BITE = 0.0012, KRILL_MAX = 900;                              // lo que come un krill de un bocado; (tope de seguridad)
const PER_KRILL = 0.03;                                                  // lo que le llena el hambre a una ballena cada krill que se traga
const tileI = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
export function seaWetAt(grid, x, y) { const s = seaOf(grid), i = tileI(grid, x, y); return !!s && i >= 0 && grid.lakeId[i] === s.L.id && !!grid.lakeWet[i]; }
const sexOf = rng => (rng() < 0.5 ? 'M' : 'F');
const r2 = v => Math.round(v * 100) / 100;

// ---------------------------------------------------------------- krill
export const newKrill = (sw, x, y, rng, extra = {}) => ({ k: 'krill', sw, x, y, z: 0, d: 0.5, s: 'swim', t: 0, sex: sexOf(rng), sz: 0.85 + rng() * 0.15, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, ph: rng() * 6, ox: 0, oy: 0, ...extra });
function swarms(cs) { cs.krill ??= { next: 1, sw: [] }; return cs.krill; }
function newSwarm(cs, x, y) { const K = swarms(cs), s = { id: K.next++, x, y, tx: x, ty: y, t: 0 }; K.sw.push(s); return s; }
// Un enjambre nuevo de n krill (de edades distintas) en (x, y).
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
  const W = grid.w, H = grid.h, test = (tx, ty) => { if (seaWetAt(grid, tx + 0.5, ty + 0.5)) { const d = Math.hypot(tx - x, ty - y); if (d < bd) { bd = d; best = [tx + 0.5, ty + 0.5]; } } };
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
  const S = bySw.get(c.sw);
  if (!S) { const s = newSwarm(env.cs, c.x, c.y); c.sw = s.id; bySw.set(s.id, s); return; }   // se perdió: arma su propio enjambre
  const night = env.hour >= 19 || env.hour < 6;
  const wantD = c.young ? 0.6 : night ? 0.08 : 0.8;                       // de noche arriba, de día abajo (y las larvas, a media agua)
  c.d += (wantD - c.d) * 0.004;
  if (c.s === 'flee') { if (--c.t <= 0) c.s = 'swim'; else { c.x += c.fx * 0.05; c.y += c.fy * 0.05; if (!seaWetAt(grid, c.x, c.y)) { c.x -= c.fx * 0.05; c.y -= c.fy * 0.05; } return; } }
  if ((tick + (c.e ?? 0)) % 90 === 0) { const a = rng() * 6.28, r = Math.sqrt(rng()) * (1 + Math.min(1.6, (S.n ?? 20) / 30)); c.ox = Math.cos(a) * r; c.oy = Math.sin(a) * r * 0.6; }   // se acomoda en otro lugar del enjambre
  const tx = S.x + c.ox, ty = S.y + c.oy, dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  const v = K_V * (c.young ? 0.6 : 1) * (d > 3 ? 1.8 : 1);
  if (d > v) {
    const nx = c.x + dx / d * v + Math.sin(tick * 0.05 + c.ph * 7) * 0.004, ny = c.y + dy / d * v;
    if (seaWetAt(grid, nx, ny)) { c.x = nx; c.y = ny; }
    c.hx = dx / d; c.hy = dy / d; if (Math.abs(dx) > d * 0.3) c.face = dx > 0 ? 1 : -1;
  }
  if ((tick + (c.e ?? 0)) % 30 === 0) {                                  // un bocado de plancton (si tiene hambre y hay)
    c.s = 'swim';
    if ((c.vf ?? 1) < 0.95 && eatPlankton(grid, c.x, c.y, KRILL_BITE * (c.young ? 0.5 : 1))) { c.s = 'graze'; c.gotAt = tick; ate(c, 'plancton', true, 0.2); }
  }
}
// Una vez por tick: cada enjambre se mueve hacia donde hay más plancton (lo que sienten sus krill), con los que tiene.
function swarmTick(grid, rng, list, tick, env) {
  const K = swarms(env.cs), by = new Map();
  for (const s of K.sw) { s.n = 0; s.sx = 0; s.sy = 0; s.hungry = 0; by.set(s.id, s); }
  for (const c of list) if (c.k === 'krill' && !c.gone) { const s = by.get(c.sw); if (s) { s.n++; s.sx += c.x; s.sy += c.y; if ((c.vf ?? 1) < 0.7) s.hungry++; } }
  K.sw = K.sw.filter(s => s.n > 0 || tick - (s.made ?? 0) < 5);
  for (const s of K.sw) {
    if (!s.n) continue;
    const cx = s.sx / s.n, cy = s.sy / s.n;
    if (Math.hypot(cx - s.x, cy - s.y) > 4) { s.x = cx; s.y = cy; }   // el centro es donde están (no un punto mágico)
    if (--s.t <= 0) {                                                    // ¿quedarse o correrse? según el plancton de acá y el de al lado
      const here = planktonAt(grid, s.x, s.y), r = richerNear(grid, s.x, s.y, 2);
      if (r && r[2] > here + 0.05) { s.tx = r[0] + (rng() - 0.5) * 2; s.ty = r[1] + (rng() - 0.5) * 2; }
      else { const p = openSpot(grid, rng, 3, [s.x, s.y], 3); if (p) { s.tx = p[0]; s.ty = p[1]; } }
      s.t = 150 + Math.floor(rng() * 200);
    }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), v = 0.008;
    if (d > v) { const nx = s.x + dx / d * v, ny = s.y + dy / d * v; if (seaWetAt(grid, nx, ny) && farAt(grid, nx, ny) >= 2) { s.x = nx; s.y = ny; } else s.t = 0; }
  }
  if (tick % 200 === 0) {                                                // muy grande: se parte; dos que se cruzan: se juntan
    for (const s of [...K.sw]) if (s.n > 70) {
      const t = newSwarm(env.cs, s.x + 1, s.y); t.made = tick; let k = 0;
      for (const c of list) if (c.k === 'krill' && !c.gone && c.sw === s.id && (k++ & 1)) c.sw = t.id;
      const p = openSpot(grid, rng, 3, [s.x, s.y], 8); if (p) { t.tx = p[0]; t.ty = p[1]; }
    }
    for (const a of K.sw) for (const b of K.sw) if (a !== b && a.n && b.n && a.n + b.n < 60 && Math.hypot(a.x - b.x, a.y - b.y) < 2.5) {
      for (const c of list) if (c.k === 'krill' && c.sw === b.id) c.sw = a.id;
      b.n = 0;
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
// Una sardina o un jurel que pasa por el enjambre se come un krill (lo usa pond-life).
export function fishEatsKrill(grid, f, rng, name) {
  const k = krillNear(grid, f.x, f.y, 1.1, 0.45)[0];
  if (!k || rng() < 0.5) { if (k) scatter(k, f, rng); return false; }
  die(k, name); fed(f, 0.12); ate(f, 'krill', true, 0.12);
  return true;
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
  if (d <= v) return true;
  const ux = dx / d, uy = dy / d;
  o.hx += (ux - o.hx) * 0.05; o.hy += (uy - o.hy) * 0.05;                // gira de a poco: es enorme
  const m = Math.hypot(o.hx, o.hy) || 1; o.hx /= m; o.hy /= m;
  const nx = o.x + o.hx * v, ny = o.y + o.hy * v;
  if (!fits(grid, nx, ny, o.young)) { o.hx = -o.hx * 0.3 + ux * 0.7; o.hy = -o.hy * 0.3 + uy * 0.7; return true; }   // la costa: se da vuelta
  o.x = nx; o.y = ny; if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1;
  return false;
}
// El enjambre que siente cerca (lo oye y lo ve: las ballenas encuentran las manchas de krill), con cuántos tiene.
function swarmFor(env, o, r = 32) {
  let best = null, bs = 0;
  for (const s of env.cs.krill?.sw ?? []) {
    if (!s.n) continue;
    const d = Math.hypot(s.x - o.x, s.y - o.y); if (d > r) continue;
    const v = s.n / (8 + d);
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
  if (tick % 20 === 0 && (o.vf ?? 1) < 0.5 && (o.fat ?? 0) > 0.02) { o.fat -= 0.008; fed(o, 0.01); }
  if (o.s === 'breach') return breach(grid, o, tick);
  if (o.s === 'slap') { if (--o.t <= 0) o.s = 'swim'; else if (o.t % 22 === 0) splash(env, o, true); return; }
  if (o.s === 'blow') return blow(grid, rng, o, tick, env);
  if (o.s === 'south') return;
  if (mom) return calfStep(grid, rng, o, mom, tick, env);
  if (o.s === 'leave') {                                                 // se va a pasar el invierno lejos: al borde del mapa y afuera
    if (swimTo(grid, o, o.tx, o.ty, W_V * 1.4) || Math.hypot(o.tx - o.x, o.ty - o.y) < 1.5) { o.away = true; o.s = 'south'; o.x = -60; o.y = -60; o.prey = null; env.news?.('Una ballena se fue a pasar el invierno a aguas lejanas'); }
    o.dp += (0.15 - o.dp) * 0.02;
    return;
  }
  if (o.s === 'feed') return feed(grid, rng, o, tick, env);
  if (o.s === 'rest') {                                                  // flotando quieta en la superficie, como un tronco
    o.dp += (0 - o.dp) * 0.05; o.air = Math.min(1, o.air + 0.004);
    if (--o.t <= 0 || o.air > 0.98 && (o.vf ?? 1) < 0.4) o.s = 'swim';
    return;
  }
  if (o.s === 'nurse') {                                                 // quieta cerca de la superficie: la cría mama
    o.dp += (0.1 - o.dp) * 0.05; o.air = Math.min(1, o.air + 0.002);
    if (--o.t <= 0) o.s = 'swim';
    return;
  }
  // nadando hacia algún lado (a la profundidad que eligió)
  o.dp += ((o.wantDp ?? 0.35) - o.dp) * 0.01;
  const arrived = swimTo(grid, o, o.tx, o.ty, W_V * (o.want === 'Migrate' || o.want === 'Calve' ? 1.3 : 1));
  if (o.court && !o.court.gone && o.want === 'Court') { o.tx = o.court.x - (o.court.hx ?? 1) * 1.5; o.ty = o.court.y - (o.court.hy ?? 0) * 1.5; courtship(grid, rng, o, o.court, tick, env); }
  if (!arrived && --o.t > 0 && o.air > 0.22) return;
  think(grid, rng, o, tick, env);
}

function think(grid, rng, o, tick, env) {
  const season = env.season, adult = !o.young, sw = swarmFor(env, o);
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
    can, food: sw ? Math.min(1, sw.n / 25) : 0, night: false, alone: near > 12 ? Math.min(1, near / 40) : 0, extra,
    scale: { Eat: (season === 2 ? 1.25 : 1) * ((o.fat ?? 0.5) < 0.4 ? 1.3 : 1) * (sw ? 1 : 0.6), Rest: o.preg || mother ? 1.2 : 1 },
  });
  o.court = null; o.wantDp = 0.35; o.t = 160 + Math.floor(rng() * 160);
  if (want === 'Breathe') { o.wantDp = 0; o.s = 'blow'; o.n = 3 + Math.floor(rng() * 4); o.t = 30; return; }
  if (want === 'Eat' && sw) {                                            // al enjambre: lo cuela pasando a su altura
    const kd = avgDepth(grid, sw); o.s = 'feed'; o.sw = sw.id; o.t = 500; o.wantDp = kd; o.tx = sw.x; o.ty = sw.y; o.gulp = 0;
    remember(o, 'food', sw.x, sw.y, tick, 0.5);
    return;
  }
  if (want === 'Eat') {                                                  // no siente ningún enjambre: va hacia el agua más verde (o adonde comió antes)
    const r = richerNear(grid, o.x, o.y, 4), p = r ? [r[0], r[1]] : openSpot(grid, rng, 6, [o.x, o.y], 15);
    if (p) { o.tx = p[0]; o.ty = p[1]; }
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
// Colando el enjambre: nada despacio a través de él con la boca abierta; cada krill que queda delante de la boca se lo traga
// (algunos se escapan de un salto). Lleno, sigue tragando un poco más y lo guarda como grasa.
function feed(grid, rng, o, tick, env) {
  const S = (env.cs.krill?.sw ?? []).find(s => s.id === o.sw);
  o.dp += ((o.wantDp ?? 0.3) - o.dp) * 0.02;
  const farS = S ? Math.hypot(S.x - o.x, S.y - o.y) > 5 : true;
  if (!S || !S.n || (!farS && --o.t <= 0) || o.air < 0.22 || ((o.vf ?? 1) > 0.97 && (o.fat ?? 0) > 0.95)) { o.s = 'swim'; o.t = 0; o.mouth = 0; return; }
  if (o.ptx == null || Math.hypot(S.x - o.ptx, S.y - o.pty) > 6) { const a = Math.atan2(S.y - o.y, S.x - o.x); o.ptx = S.x + Math.cos(a) * 2.5; o.pty = S.y + Math.sin(a) * 2.5; }   // atraviesa el enjambre de punta a punta
  const far = Math.hypot(S.x - o.x, S.y - o.y) > 5;
  if (swimTo(grid, o, o.ptx, o.pty, far ? W_V * 1.6 : W_FEED)) o.ptx = null;      // del otro lado: da la vuelta y vuelve a pasar
  o.tx = S.x; o.ty = S.y;
  if (tick % 4) return;
  o.wantDp = avgDepth(grid, S);
  if (far) { o.mouth = 0; return; }
  const [hx, hy] = head(o);
  let n = 0;
  for (const k of krillNear(grid, hx, hy, 1.3)) {
    if (Math.abs((k.d ?? 0.5) - o.dp) > 0.45) continue;                   // a otra altura: le pasa por arriba o por abajo
    if (rng() < 0.18 + (k.young ? 0.1 : 0)) { scatter(k, { x: hx, y: hy }, rng); continue; }   // ¡se escapó de un salto!
    die(k, 'ballena'); n++;
    if ((o.vf ?? 1) < 0.97) fed(o, PER_KRILL); else o.fat = Math.min(1, (o.fat ?? 0) + PER_KRILL * 0.4);
    if (n >= 3) break;
  }
  o.mouth = n ? 1 : Math.max(0, (o.mouth ?? 0) - 0.25);
  if (n) { o.gulp = (o.gulp ?? 0) + n; o.fedAt = tick; ate(o, 'krill', true, PER_KRILL * n); }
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
    fed(o, 0.035); mom.fat = Math.max(0, mom.fat - 0.012); o.s = 'suckle';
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
  grid.critters.push({ k: 'stranded', what: 'whale', x: o.x, y: o.y, z: 0, t: 3 * DAY, dead: true, fresh, face: o.face, ph: o.ph, sex: o.sex, of: o.uid });
  floatText(o.x, o.y - 1.2, 'La ballena varada se murió', '#d8e0ea');
}

// ---------------------------------------------------------------- el sistema (desde critterSystem)
export function seaTick(grid, rng, list, tick, env) {
  if (!seaOf(grid)) return;
  planktonTick(grid, tick);
  const by = swarmTick(grid, rng, list, tick, env);
  for (const c of list) {
    if (c.gone || c.away) continue;
    if (c.k === 'krill') krillStep(grid, rng, c, tick, env, by);
    else if (c.k === 'whale') whaleStep(grid, rng, c, tick, env);
  }
}
// Una vez por día: el krill pone larvas y crece, nacen las ballenitas, los que se fueron vuelven, y llega lo que falta.
export function seaLifeDay(grid, rng, list, tick, env) {
  if (!seaOf(grid)) return null;
  const cs = env.cs, season = env.season, sd = env.sd;
  let news = null;
  const krill = list.filter(c => c.k === 'krill' && !c.gone);
  // krill: crecen si comen; en primavera y verano las hembras grandes y bien comidas sueltan larvas donde hay plancton
  const bySw = new Map();
  for (const c of krill) { (bySw.get(c.sw) ?? bySw.set(c.sw, []).get(c.sw)).push(c); if ((c.sz ?? 1) < 1) { c.sz = r2(Math.min(1, (c.sz ?? 1) + 0.09 * Math.max(0.2, c.vf ?? 0.5))); if (c.sz >= 0.75) c.young = false; } }
  let born = 0;
  if (season <= 1 || (season === 2 && sd < 2)) for (const [, g] of bySw) {
    if (!g.some(c => c.sex === 'M' && !c.young)) continue;
    for (const f of g) {
      if (f.sex !== 'F' || f.young || (f.vf ?? 0) < 0.55 || tick - (f.laid ?? -1e9) < 3 * DAY || krill.length + born >= KRILL_MAX) continue;
      if (planktonAt(grid, f.x, f.y) < 0.2) continue;                     // sin comida para las larvas, no pone
      f.laid = tick;
      const n = 2 + Math.floor(rng() * 3), dad = g.find(c => c.sex === 'M' && !c.young);
      for (let k = 0; k < n; k++) list.push(newKrill(f.sw, f.x + (rng() - 0.5) * 0.6, f.y + (rng() - 0.5) * 0.6, rng, { young: true, sz: 0.3, d: 0.7, born: tick, vf: 0.7, par: [parSnap(f), parSnap(dad)] }));
      born += n;
    }
  }
  if (born && !cs.toldKrill?.[season]) { (cs.toldKrill ??= {})[season] = true; news ??= season === 0 ? 'Floreció el plancton en el mar abierto: el krill está poniendo larvas' : `Nacieron ${born} larvas de krill en los enjambres del mar abierto`; }
  // si casi no queda krill, la corriente trae un enjambre de mar afuera
  if (krill.length < 30 && season !== 3) {
    const e = edgeOf(grid, grid.w * Math.floor(rng() * 2), grid.h * rng());
    if (e) { seedSwarm(grid, rng, list, cs, e[0], e[1], 25, tick); news ??= 'La corriente trajo un enjambre de krill desde mar afuera'; }
  }
  // ballenas
  const whales = list.filter(c => c.k === 'whale' && !c.gone);
  for (const c of whales) {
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
  for (let k = 0; k < 7; k++) { const p = openSpot(grid, rng, 9); if (p) seedSwarm(grid, rng, list, cs, p[0], p[1], 26 + Math.floor(rng() * 12), tick); }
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
      for (let k = 0; k < 12; k++) list.push(newKrill(-1, px + (rng() - 0.5), py + (rng() - 0.5) * 0.6, rng, { born: tick }));
      return grid.lakeWet?.[tileI(grid, px, py)] ? 'El krill es de mar: en el agua dulce no aguanta y se muere' : 'El krill fuera del agua no puede respirar: salta un rato y se muere';
    }
    seedSwarm(grid, rng, list, cs, px, py, 20, tick).made = tick;
    return farAt(grid, px, py) >= 4 ? 'Soltaste un enjambre de krill: busca el plancton y crece si hay comida' : 'Soltaste un enjambre de krill cerca de la costa: las sardinas se van a dar un festín; busca el plancton mar adentro';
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
    const name = c.young ? 'Larva de krill' : 'Krill';
    const doing = c.s === 'flop' ? '¡fuera del mar, saltando!' : c.s === 'flee' ? '¡se escapó de un salto hacia atrás!' : c.s === 'graze' ? 'comiendo plancton' : (c.d ?? 0.5) < 0.3 ? 'nadando con el enjambre cerca de la superficie' : 'nadando con el enjambre, abajo en lo hondo';
    return `<strong>${name}</strong>${doing} · Un crustáceo del largo de un dedo, casi transparente y rosado. Anda en enjambres: de día baja a lo hondo y de noche sube a comer plancton. En primavera y verano las hembras sueltan larvas. Lo comen las ballenas, las sardinas y los jureles`;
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
    return `<strong>${name}</strong>${doing} · ${mom ? mom + ' · ' : ''}Respira aire: aguanta un rato abajo y sube a soplar. Come krill (y nada más): lo cuela con las barbas. Lo que le sobra lo guarda como grasa para el invierno. En invierno la mayoría se va a aguas lejanas; las madres tienen la cría cerca de la costa`;
  }
  return null;
}
// Barras extra de la ficha de la ballena: el aire y la grasa.
export const whaleBars = c => c.k === 'whale' ? [['Aire', c.air ?? 1, '#9fd8f0'], ['Grasa', c.fat ?? 0.5, '#e8d6a8']] : [];

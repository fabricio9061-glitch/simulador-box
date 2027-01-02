// El krill como SUPERINDIVIDUOS (el método de los modelos científicos del krill, como el de Groeneveld y otros).
// En el mar hay miles de millones de krill y no se puede seguir uno por uno a todos. Cada puntito rosado es un krill con
// su vida propia (su sexo, su edad, su largo, su hambre, su muda y su lugar y profundidad en el enjambre) que además
// representa a n krill iguales a él (c.n: nacieron en la misma puesta, son del mismo sexo y del mismo tamaño). Así se
// calculan unos cientos y el mar tiene millones de verdad: el número grande sale de sumar individuos, no de un pozo.
// · Comen plancton de verdad (plankton.js: lo que comen se gasta). Crecen solo al mudar el caparazón, cada dos o tres
//   semanas: si comieron bien, el caparazón nuevo es más grande; si pasaron hambre, ¡se achican! (el krill aguanta más de
//   200 días sin comer así). Llegan a 6 cm y 2 gramos, y viven unos 5 o 6 años.
// · Medio año (phase 0 y 1) las hembras maduras (desde 3,5 cm, con dos o tres años) que tienen un macho maduro en su
//   enjambre ponen de 6.000 a 10.000 huevos cada vez, varias veces por temporada. Los huevos se hunden a lo hondo, nacen
//   a la semana y las larvas suben hacia la luz unas tres semanas (sin comer, con la yema). De cada puesta sobrevive
//   poquísimo: es lo normal en el mar.
// · De día bajan a lo hondo (escapan de los que cazan mirando) y de noche suben a comer cerca de la superficie; llenos se
//   dejan hundir a hacer la digestión. Siguen a su enjambre y buscan la parte con más plancton. Un enjambre de más de 70
//   individuos se parte en dos; dos enjambres chicos que se cruzan se juntan.
// · Los que se los comen sacan krill de verdad: la ballena traga de a miles (y puede vaciar varios individuos por
//   bocanada), la sardina y la caballa los gramos de un bocado (pocos krill grandes o cientos de larvas). Cuando a un
//   individuo no le queda ninguno de sus n, se murió. También se mueren de a poco por otros bichos del mar, de hambre
//   y de viejos.
import { onesOf } from './kinds.js';
import { frenzyStep } from './frenzy.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { PD, YEAR } from '../core/calendar.js?v=908';
import { fed } from './vitals.js';
import { die, mindOfC } from './critter-mind.js';
import { ownHours } from '../ai/own-hours.js?v=908';
import { ate } from '../ai/diet.js';
import { farAt, planktonAt, eatPlankton, richerNear } from './plankton.js';
import { parSnap } from './pond-life.js';
import { DEEP, tileI, seaWetAt, openSpot, edgeOf } from './sea.js';
import { icyAt, icyTile } from './ice-sea.js';

const DAY = TICKS_PER_DAY;
const RDAY = YEAR / 365;                                                 // un día de verdad, en ticks (un año del juego son 365 de ellos)
const K_V = 0.012;                                                       // lo que nada (casillas por tick)
export const SPLIT = 70;                                                 // individuos: más que esto y el enjambre se parte
const MAX_SI = 650;                                                      // (tope de individuos, para que el juego no se trabe)
const PER_SI = 250;                                                      // kilos que pesa, en promedio, cada individuo al empezar
// Lo que come: cada bocado de plancton según lo que pesan sus krill. El estómago se llena y se vacía con la digestión.
const KRILL_BITE = 0.0012, FEED_BURST = 2, GUT_BITE = 0.1, DIGEST = 0.04 / 30;
// Supervivencia por día del juego (medio mes de verdad), según la etapa: casi todos los huevos y larvas se los comen.
const SURV = { egg: 0.12, nauplius: 0.25, larva: 0.8, juv: 0.97, adult: 0.975 };
const STAGE = { egg: 'huevo', nauplius: 'larva recién nacida', larva: 'larva', juv: 'joven', adult: 'adulto' };

// El peso de un krill (gramos) según su largo (mm): 6 cm, casi 2 gramos.
export const wOf = mm => 3.85e-6 * Math.pow(Math.max(0.6, mm), 3.2);
export const mmOf = c => c.mm ?? (c.young ? 12 : 45);
export const kgOf = c => (c.n ?? 0) * wOf(mmOf(c)) / 1000;               // lo que pesan todos los krill que representa
export function stageOf(c, tick) {
  if ((c.hatch ?? -1) > tick) return 'egg';
  if ((c.up ?? -1) > tick) return 'nauplius';
  const mm = mmOf(c);
  return mm < 15 ? 'larva' : mm < 35 ? 'juv' : 'adult';
}
const eats = (c, tick) => (c.up ?? -1) <= tick;                          // los huevos y las larvas recién nacidas viven de la yema
const moltGap = (c, rng) => Math.round((mmOf(c) < 15 ? 8 + rng() * 6 : 13 + rng() * 7) * RDAY);   // cada 2 o 3 semanas
// Lo que crece en una muda bien comido (mm): las larvas de a poco, los jóvenes rápido y los grandes cada vez menos.
const growMax = mm => mm < 15 ? 1 : Math.max(0.15, 2.4 * (1 - mm / 60));
// Para leer: «120 mil», «un millón de», «2,5 millones de», «3 mil millones de».
export function howMany(n) {
  if (n < 1000) return `${Math.max(1, Math.round(n))}`;
  if (n < 1e6) return `${Math.round(n / 1000)} mil`;
  if (n < 1e9) { const m = Math.round(n / 1e5) / 10; return m < 1.05 ? 'un millón de' : `${String(m >= 10 ? Math.round(m) : m).replace('.', ',')} millones de`; }
  const b = Math.round(n / 1e8) / 10; return `${String(b >= 10 ? Math.round(b) : b).replace('.', ',')} mil millones de`;
}
export const kgText = kg => kg >= 1000 ? `${String(Math.round(kg / 100) / 10).replace('.', ',')} toneladas` : kg >= 1 ? `${Math.round(kg)} kg` : `${Math.max(1, Math.round(kg * 1000))} gramos`;
// Toda la carne de krill del mar (en kilos).
export const krillKg = grid => { let t = 0; for (const c of onesOf(grid, 'krill')) if (c.k === 'krill' && !c.gone) t += kgOf(c); return t; };

// ---------------------------------------------------------------- nacer
export const newKrill = (sw, x, y, rng, extra = {}) => (being({ k: 'krill', sw, x, y, z: 0, d: 0.5, s: 'swim', t: 0, n: 1, mm: 40, sex: rng() < 0.5 ? 'F' : 'M', face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, ph: rng() * 6, ox: 0, oy: 0, ...extra }));
function swarms(cs) { cs.krill ??= { next: 1, sw: [] }; return cs.krill; }
function newSwarm(cs, x, y) { const K = swarms(cs), s = { id: K.next++, x, y, tx: x, ty: y, t: 0 }; K.sw.push(s); return s; }
// El largo a cada edad (años), si comió bien: 1,5 cm al año, 3,5 a los dos o tres, 5 y pico de viejo.
const mmAtAge = a => 60 * (1 - Math.exp(-0.45 * (a + 0.25)));
// Un enjambre nuevo de m individuos de edades distintas (de mar afuera, o los del principio).
export function seedSwarm(grid, rng, list, cs, x, y, m, tick, extra = {}) {
  const s = newSwarm(cs, x, y);
  for (let k = 0; k < m; k++) {
    const a = 0.4 + Math.pow(rng(), 1.5) * 4.4, mm = Math.round((mmAtAge(a) + (rng() - 0.5) * 4) * 10) / 10;
    const kg = PER_SI * (0.5 + rng()), ang = rng() * 6.28, r = Math.sqrt(rng()) * 1.4;
    list.push(newKrill(s.id, x + Math.cos(ang) * r, y + Math.sin(ang) * r, rng, {
      born: tick - Math.floor(a * YEAR), mm, young: mm < 15, n: Math.round(kg * 1000 / wOf(mm)), sex: k % 2 ? 'M' : 'F',
      mt: tick + Math.floor(rng() * 16 * RDAY), ox: Math.cos(ang) * r, oy: Math.sin(ang) * r * 0.6, ...extra,
    }));
  }
  return s;
}
// Las «nubes» de las partidas viejas (un peso en kilos) pasan a ser individuos: un krill de su tamaño que representa a
// todos los que pesaba la nube.
function fromCloud(c, rng, tick) {
  const kg = c.kg ?? (c.young ? 8 : 60);
  c.mm = c.young ? 12 : 38 + rng() * 14; c.n = Math.max(1, Math.round(kg * 1000 / wOf(c.mm)));
  c.sex ??= rng() < 0.5 ? 'F' : 'M'; c.mt = tick + Math.floor(rng() * 16 * RDAY); c.kg = undefined;
}

// ---------------------------------------------------------------- vivir (cada tick)
// Muda el caparazón: con el viejo deja atrás lo que comió en estas semanas. Bien comido crece; con hambre se achica.
function molt(c, tick, rng, env) {
  const score = c.fc ? c.fs / c.fc : (c.vf ?? 0.6), mm = mmOf(c);
  c.fs = 0; c.fc = 0;
  let dl = score >= 0.5 ? growMax(mm) * Math.min(1, (score - 0.5) / 0.3) * (c.gravid ? 0.3 : 1) : -0.8 * (0.5 - score) / 0.5;
  dl = Math.round(dl * 100) / 100;
  c.mm = Math.round(Math.max(1, Math.min(62, mm + dl)) * 100) / 100;
  c.dl = dl; c.molts = (c.molts ?? 0) + 1; c.moltAt = tick; c.gravid = false;
  c.mt = tick + moltGap(c, rng);
  c.young = c.mm < 15;
}
// Se mueren de a poco (los comen pingüinos, focas, calamares y otros bichos que no están en el mapa): con hambre, más.
function thin(c, rng, stage, frac) {
  const s = Math.pow(SURV[stage] * ((c.vf ?? 1) < 0.15 ? 0.85 : 1), frac);
  let n = c.n * s;
  if (n < 1e6) n = Math.floor(n + rng());                                 // (los pocos: uno a uno, a la suerte)
  c.n = n;
  if (c.n < 1) die(c, (c.vf ?? 1) < 0.15 ? 'hambre' : stage === 'egg' || stage === 'nauplius' ? 'se los comieron chiquitos' : 'otros del mar');
}
function krillStep(grid, rng, c, tick, env, bySw) {
  if (!seaWetAt(grid, c.x, c.y)) {                                       // fuera del mar (en la orilla o en agua dulce): no aguanta
    c.out = (c.out ?? 0) + 1; c.s = 'flop'; c.z = c.out % 10 < 3 ? 0.05 : 0;
    if (c.out > 90) die(c, grid.lakeWet?.[tileI(grid, c.x, c.y)] ? 'agua dulce' : 'fuera del agua');
    return;
  }
  c.out = 0;
  if (c.n == null || c.mm == null) fromCloud(c, rng, tick);
  const S = bySw.get(c.sw);
  if (!S) {                                                              // se perdió: se suma al enjambre más cercano (o arma uno propio)
    let best = null, bd = 6;
    for (const o of bySw.values()) if (o.n > 0) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; best = o; } }
    if (!best) { best = newSwarm(env.cs, c.x, c.y); best.n = 0; bySw.set(best.id, best); }
    c.sw = best.id; best.n++;
    return;
  }
  const stage = stageOf(c, tick), feeding = eats(c, tick);
  if ((tick + (c.e ?? 0)) % 600 === 0) { thin(c, rng, stage, 600 / DAY); if (c.gone) return; }
  if (!feeding) c.vf = Math.max(c.vf ?? 0.8, 0.8);                       // todavía vive de la yema del huevo
  else if (tick >= (c.mt ?? 0)) { if (c.mt == null) c.mt = tick + moltGap(c, rng); else molt(c, tick, rng, env); }
  const night = ownHours(c, env, 19, 6);                                 // cada uno sube y baja a su hora: el que tiene hambre, antes (ai/own-hours.js)
  // A qué profundidad va: el huevo se hunde; la larva que nace sube despacio hacia la luz; la larva que come, a media
  // agua; los jóvenes y los grandes suben de noche y bajan de día.
  let wantD = stage === 'egg' ? 0.97 : stage === 'nauplius' ? 0.97 - 0.37 * Math.min(1, (tick - (c.hatch ?? tick)) / Math.max(1, (c.up ?? tick) - (c.hatch ?? tick))) : stage === 'larva' ? 0.6 : night ? 0.08 : 0.8 - 0.35 * Math.max(0, 0.5 - (c.vf ?? 1)) * (0.5 + mindOfC(c).bold);
  if (stage !== 'egg' && stage !== 'nauplius' && night && (c.vf ?? 1) > 0.85) wantD = 0.35;   // lleno ya no sube tanto
  // Descanso: el krill es más pesado que el agua y para no hundirse tiene que nadar todo el tiempo. Cuando se llena (o
  // no le dan más las patas) deja de nadar, abre las patas como un paracaídas y se hunde despacio con el enjambre;
  // después vuelve a subir a comer. Lleno pasa varias veces por noche (Tarling y Johnson 2006; Tarling y Thorpe 2017).
  c.gut = Math.max(0, (c.gut ?? 0) - DIGEST);
  const sink = c.s === 'sink';
  if (sink) {
    c.d = Math.min(0.97, c.d + 0.0012);
    if (c.rest === 'tired' ? --c.t <= 0 && (c.ve ?? 1) >= 0.45 : c.gut <= 0.7) { c.s = 'swim'; c.rest = 0; }   // ya hizo lugar (o descansó): vuelve a nadar
  } else c.d += (wantD - c.d) * (stage === 'egg' ? 0.002 : 0.004);
  if (c.s === 'flee') { if (--c.t <= 0) c.s = 'swim'; else { c.x += c.fx * 0.05; c.y += c.fy * 0.05; if (!seaWetAt(grid, c.x, c.y)) { c.x -= c.fx * 0.05; c.y -= c.fy * 0.05; } return; } }
  if ((tick + (c.e ?? 0)) % 90 === 0) {                                  // se acomoda en otro lugar del enjambre (con hambre, hacia donde hay más plancton)
    const big = 1 + Math.min(2.4, Math.sqrt(S.n / 12)), r = Math.sqrt(rng()) * big * (stage === 'egg' || stage === 'nauplius' ? 1.2 : 1);
    let a = rng() * 6.28;
    if (feeding && (c.vf ?? 1) < 0.6) { const p = richerNear(grid, S.x, S.y, 1); if (p && p[2] > planktonAt(grid, c.x, c.y)) a = Math.atan2(p[1] - S.y, p[0] - S.x) + (rng() - 0.5) * 1.2; }
    c.ox = Math.cos(a) * r; c.oy = Math.sin(a) * r * 0.6;
  }
  let tx = S.x + c.ox, ty = S.y + c.oy;
  if (farAt(grid, tx, ty) < 3) { tx = S.x + c.ox * 0.3; ty = S.y + c.oy * 0.3; }   // su lugar quedaba muy cerca de la costa: se arrima al centro
  const dx = tx - c.x, dy = ty - c.y, d = Math.sqrt(dx * dx + dy * dy);
  const v = K_V * (stage === 'adult' || stage === 'juv' ? 1 : 0.6) * (d > 3 ? 1.8 : 1) * (sink ? 0.5 : 1);   // (las larvas nadan poco; hundiéndose va a la deriva con los demás)
  if (d > v) {
    const nx = c.x + dx / d * v + Math.sin(tick * 0.05 + c.ph * 7) * 0.004, ny = c.y + dy / d * v;
    if (seaWetAt(grid, nx, ny) && (farAt(grid, nx, ny) >= 3 || farAt(grid, nx, ny) >= farAt(grid, c.x, c.y))) { c.x = nx; c.y = ny; }
    c.hx = dx / d; c.hy = dy / d; if (Math.abs(dx) > d * 0.3) c.face = dx > 0 ? 1 : -1;
  }
  if (!feeding || sink || (tick + (c.e ?? 0)) % 30) return;
  // cuela plancton (si hay): lo que come se gasta del mar
  c.fs = (c.fs ?? 0) + (c.vf ?? 0.6); c.fc = (c.fc ?? 0) + 1;            // (cómo viene comiendo, para la muda)
  if ((c.ve ?? 1) < 0.12) { c.s = 'sink'; c.rest = 'tired'; c.t = 200; return; }   // rendido: para de nadar y se deja hundir a descansar
  c.s = 'swim';
  const amt = KRILL_BITE * FEED_BURST * kgOf(c) / 100 * (stage === 'larva' ? 2 : 1);   // (las larvas comen más para su peso)
  if (eatPlankton(grid, c.x, c.y, amt)) {                                // (si en su lugar no alcanza para todos los que representa, se queda con hambre)
    c.s = 'graze'; c.gotAt = tick; c.gut = Math.min(1, c.gut + GUT_BITE);   // (lo que de verdad comió)
    if (tick - (c.ateAt ?? -1e9) > 600) { c.ateAt = tick; ate(c, 'plancton', true, 0.2); }
    if (c.gut >= 1) { c.s = 'sink'; c.rest = 'full'; }                   // con la panza llena: deja de nadar y se hunde mientras digiere
  }
}
// Una vez por tick: cada enjambre se mueve hacia donde hay más plancton (lo que sienten sus krill), con los que tiene.
function swarmTick(grid, rng, list, tick, env) {                        // (list: solo los krill)
  const K = swarms(env.cs), by = new Map();
  for (const s of K.sw) { s.n = 0; s.kg = 0; s.real = 0; s.eggs = 0; s.sx = 0; s.sy = 0; s.dd = 0; s.dn = 0; by.set(s.id, s); }
  for (const c of list) {
    const s = by.get(c.sw); if (!s) continue;
    s.n++; s.sx += c.x; s.sy += c.y;
    if (eats(c, tick)) { s.real += c.n ?? 0; s.kg += kgOf(c); if (mmOf(c) >= 8) { s.dd += c.d ?? 0.5; s.dn++; } } else s.eggs += c.n ?? 0;
  }
  K.sw = K.sw.filter(s => s.n > 0 || tick - (s.made ?? 0) < 5);
  for (const s of K.sw) {
    if (!s.n) continue;
    s.d = s.dn ? s.dd / s.dn : 0.5;                                      // a qué altura nadan (para la ballena)
    const cx = s.sx / s.n, cy = s.sy / s.n;
    if (Math.hypot(cx - s.x, cy - s.y) > 4) { s.x = cx; s.y = cy; }   // el centro es donde están (no un punto mágico)
    if (--s.t <= 0) {                                                    // ¿quedarse o correrse? según el plancton de acá y el de al lado
      const here = planktonAt(grid, s.x, s.y), r = richerNear(grid, s.x, s.y, 2), shallow = farAt(grid, s.x, s.y) < deepAt(grid, s.x, s.y);
      if (!shallow && r && r[2] > here + 0.05 && farAt(grid, r[0], r[1]) >= deepAt(grid, r[0], r[1])) { s.tx = r[0] + (rng() - 0.5) * 2; s.ty = r[1] + (rng() - 0.5) * 2; }
      else { const p = openSpot(grid, rng, DEEP + 2, [s.x, s.y], shallow ? 10 : 3); if (p) { s.tx = p[0]; s.ty = p[1]; } }   // (cerca de la costa: se va mar adentro)
      s.t = 150 + Math.floor(rng() * 200);
    }
    const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), v = 0.008;
    if (d > v) { const nx = s.x + dx / d * v, ny = s.y + dy / d * v, f = farAt(grid, nx, ny); if (seaWetAt(grid, nx, ny) && (f >= deepAt(grid, nx, ny) || f > farAt(grid, s.x, s.y))) { s.x = nx; s.y = ny; } else s.t = 0; }
  }
  if (tick % 200 === 0) {                                                // muy grande: se parte; dos chicos que se cruzan: se juntan
    for (const s of [...K.sw]) if (s.n > SPLIT) {
      const t = newSwarm(env.cs, s.x + 1, s.y); t.made = tick; t.n = 0; t.kg = 0; t.real = 0; t.eggs = 0; t.d = s.d; by.set(t.id, t); let k = 0;   // (en el mapa de este tick: sus krill lo encuentran)
      for (const c of list) if (!c.gone && c.sw === s.id && (k++ & 1)) { c.sw = t.id; t.n++; s.n--; const g = kgOf(c); t.kg += g; s.kg -= g; }
      const p = openSpot(grid, rng, 3, [s.x, s.y], 8); if (p) { t.tx = p[0]; t.ty = p[1]; }
    }
    for (const a of K.sw) for (const b of K.sw) if (a !== b && a.n && b.n && a.n + b.n <= SPLIT && Math.hypot(a.x - b.x, a.y - b.y) < 2.5) {
      for (const c of list) if (c.sw === b.id) c.sw = a.id;
      a.n += b.n; a.kg += b.kg; a.real += b.real; a.eggs += b.eggs; b.n = 0; b.kg = 0; b.real = 0; b.eggs = 0;
    }
  }
  return by;
}
export function krillTick(grid, rng, list, tick, env) {
  const by = swarmTick(grid, rng, list, tick, env);
  for (const c of list) if (!c.gone && !(c.mad?.z && grid._w && frenzyStep(grid._w, grid, rng, c, tick))) krillStep(grid, rng, c, tick, env, by);
}

// ---------------------------------------------------------------- los que se los comen
// Krill que están a tiro de (x, y), con su profundidad (0 arriba .. 1 abajo). (Los huevos y las larvitas que viven de la
// yema no cuentan: andan sueltos en lo hondo.)
export function krillNear(grid, x, y, r, maxD = 1) {
  const out = [], tick = grid.tickNow ?? 0;
  for (const c of onesOf(grid, 'krill')) if (c.k === 'krill' && !c.gone && (c.d ?? 0.5) <= maxD && Math.abs(c.x - x) < r && Math.abs(c.y - y) < r && eats(c, tick) && Math.hypot(c.x - x, c.y - y) < r) out.push(c);
  return out;
}
// Se comen krill de un individuo: los kilos del bocado, contados en krill (los grandes pesan más: entran menos). Si no le
// queda ninguno, ese individuo se terminó. Devuelve los kilos que se comió.
export function biteOf(k, kg, by) {
  const w = wOf(mmOf(k)) / 1000, want = kg / w;
  let got = Math.min(k.n ?? 0, want);
  if (got < 1e6) got = Math.floor(got + Math.random());                  // (pocos: uno a uno)
  got = Math.min(k.n ?? 0, got);
  k.n = (k.n ?? 0) - got;
  k.eaten = (k.eaten ?? 0) + got; k.eatenBy = by;
  if (k.n < 1) die(k, by);
  return got * w;
}
// El salto hacia atrás del krill (se dobla y sale disparado, a más de medio metro por segundo).
export function scatter(k, from, rng) {
  const a = Math.atan2(k.y - from.y, k.x - from.x) + (rng() - 0.5) * 0.8;
  k.s = 'flee'; k.t = 10; k.fx = Math.cos(a); k.fy = Math.sin(a);
}
// Una sardina o una caballa que pasa por el enjambre se come un bocado: los gramos que le entran (la sardina adulta come
// por día el 2 a 4% de su peso, casi todo copépodos: un krill grande o dos, o cientos de larvas; la caballa, bastante
// más). Lo usa pond-life.
const FISH_G = { sardina: 1.2, caballa: 5 };
export function fishEatsKrill(grid, f, rng, name) {
  const near = krillNear(grid, f.x, f.y, 1.1, 0.45);
  if (!near.length) return false;
  const small = name === 'sardina' ? near.filter(k => mmOf(k) < 30) : near;   // (la sardina tiene la boca chica: los más chicos)
  const k = (small.length ? small : near)[Math.floor(rng() * (small.length || near.length))];
  if (rng() < 0.5) { scatter(k, f, rng); return false; }
  const g = (FISH_G[name] ?? 2) * (0.6 + rng() * 0.8) * Math.max(0.4, f.sz ?? 1);
  biteOf(k, g / 1000, name); fed(f, 0.12); ate(f, 'krill', true, 0.12);
  return true;
}

// ---------------------------------------------------------------- una vez por día
// Las puestas: en cada enjambre, cada dos días durante medio año, las hembras maduras bien comidas que tienen un
// macho maduro cerca ponen sus huevos. Los de esa puesta forman dos individuos nuevos (las hembritas y los machitos).
export function krillDay(grid, rng, list, tick, env) {
  const cs = env.cs;
  const krill = list.filter(c => c.k === 'krill' && !c.gone);
  let news = null, broods = 0, kgAll = 0, eggsAll = 0;
  for (const c of krill) if (eats(c, tick)) kgAll += kgOf(c);
  const spawning = (env.phase === 0 && env.sd >= PD[2]) || env.phase === 1;
  let room = MAX_SI - krill.length;
  if (spawning) {
    const bySw = new Map();
    for (const c of krill) { if (!bySw.has(c.sw)) bySw.set(c.sw, []); bySw.get(c.sw).push(c); }
    for (const S of swarms(cs).sw) {
      const own = bySw.get(S.id); if (!own || room < 2 || tick - (S.broodAt ?? -1e9) < 2 * DAY - 200) continue;
      const male = own.filter(o => o.sex === 'M' && stageOf(o, tick) === 'adult' && (o.vf ?? 0) >= 0.4).sort((a, b) => b.n - a.n)[0];
      if (!male) continue;                                               // sin un macho maduro no hay puesta
      const moms = own.filter(o => o.sex === 'F' && stageOf(o, tick) === 'adult' && (o.vf ?? 0) >= 0.5 && tick - (o.laid ?? -1e9) >= 3 * DAY - 200 && planktonAt(grid, o.x, o.y) >= 0.12);
      if (!moms.length) continue;
      let eggs = 0, x = 0, y = 0;
      for (const f of moms) {
        const per = 6000 + 4000 * Math.min(1, (mmOf(f) - 35) / 25);    // de 6.000 a 10.000 huevos cada hembra (más las grandes)
        eggs += f.n * per; x += f.x; y += f.y; f.laid = tick; f.gravid = true; f.broods = (f.broods ?? 0) + 1; f.mate = male.e;
      }
      x /= moms.length; y /= moms.length;
      const mom = moms.sort((a, b) => b.n - a.n)[0], hatch = tick + Math.round(7 * RDAY * (0.8 + rng() * 0.4)), up = hatch + Math.round(21 * RDAY * (0.85 + rng() * 0.3));
      for (const sex of ['F', 'M']) list.push(newKrill(S.id, x + (rng() - 0.5) * 0.8, y + (rng() - 0.5) * 0.6, rng, {
        sex, n: Math.round(eggs / 2), mm: 0.6, young: true, born: tick, hatch, up, mt: up + Math.round(8 * RDAY), d: 0.55, vf: 0.9, moms: moms.length, par: [parSnap(mom), parSnap(male)],
      }));
      S.broodAt = tick; room -= 2; broods++; eggsAll += eggs;
    }
  }
  if (broods && !cs.toldKrill?.[env.phase]) { (cs.toldKrill ??= {})[env.phase] = true; news = env.phase === 0 ? `Floreció el plancton y el krill empezó a poner huevos: ${howMany(eggsAll)} huevos que se hunden a lo hondo` : `Las hembras de krill pusieron ${howMany(eggsAll)} huevos en ${broods} enjambres`; }
  // si casi no queda krill, la corriente trae un enjambre de mar afuera (el mar es más grande que el mapa)
  if (kgAll < 10000 && room > 30 && !grid.lifeless) {
    const e = edgeOf(grid, grid.w * Math.floor(rng() * 2), grid.h * rng());
    if (e) { seedSwarm(grid, rng, list, cs, e[0], e[1], 24, tick); news ??= 'La corriente trajo un enjambre de krill desde mar afuera'; }
  }
  return news;
}
// Hasta dónde se arrima a la costa: abajo del hielo, que le da comida y reparo, mucho más.
const deepAt = (grid, x, y) => (icyAt(grid, x, y) ? 3 : DEEP);
export function initKrill(grid, rng, list, tick, cs) {
  const sea = grid.lakes?.find(L => L.sea), ice = (sea?.tiles ?? []).filter(i => icyTile(grid.map, i) && farAt(grid, i % grid.w, (i / grid.w) | 0) >= 4);
  // tres enjambres arrancan en el mar helado, si hay
  for (let k = 0; k < 10; k++) { const i = k < 3 && ice.length ? ice[Math.floor(rng() * ice.length)] : -1, p = i >= 0 ? [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5] : openSpot(grid, rng, DEEP + 3); if (p) seedSwarm(grid, rng, list, cs, p[0], p[1], 22 + Math.floor(rng() * 10), tick); }
}

// ---------------------------------------------------------------- la ficha
const ageText = t => { const y = t / YEAR; if (y < 1 / 12) return `${Math.max(1, Math.round(y * 365))} días`; if (y < 1) return `${Math.round(y * 12)} meses`; const r = Math.round(y * 2) / 2; return `${String(r).replace('.', ',')} años`; };
const cmText = mm => mm < 10 ? `${String(Math.round(mm * 10) / 10).replace('.', ',')} mm` : `${String(Math.round(mm) / 10).replace('.', ',')} cm`;
export function krillInfo(grid, c) {
  const tick = grid.tickNow ?? 0, st = stageOf(c, tick), F = c.sex === 'F', mm = mmOf(c);
  const name = st === 'egg' ? 'Huevos de krill' : st === 'nauplius' ? `Larvitas de krill recién nacidas (${F ? 'hembras' : 'machos'})` : st === 'larva' ? `Larva de krill (${F ? 'hembra' : 'macho'})` : st === 'juv' ? `Krill joven (${F ? 'hembra' : 'macho'})` : F ? 'Krill hembra' : 'Krill macho';
  const doing = c.s === 'flop' ? '¡fuera del mar, saltando!' : c.s === 'flee' ? '¡salió disparado para atrás de un coletazo!'
    : st === 'egg' ? 'hundiéndose despacio hacia lo hondo; en unos días nacen' : st === 'nauplius' ? 'subiendo hacia la luz desde lo hondo; todavía viven de la yema'
    : c.s === 'graze' ? 'colando plancton con la canastita de sus patas' : c.s === 'sink' ? (c.rest === 'tired' ? 'cansado: deja de nadar y se deja hundir para descansar' : 'lleno: deja de nadar y se hunde despacio con las patas abiertas, como un paracaídas')
    : (c.d ?? 0.5) < 0.3 ? 'nadando con el enjambre cerca de la superficie' : 'nadando con el enjambre, abajo en lo hondo';
  const many = howMany(c.n ?? 0), what = st === 'egg' ? 'huevos' : 'krill';
  const who = `Este puntito es uno pero vale por ${many} ${what} de verdad, iguales: nacieron en la misma puesta, son del mismo sexo y tienen el mismo tamaño, así que lo que le pasa a uno les pasa a todos. Pesan ${kgText(kgOf(c))} entre todos`;
  const eaten = c.eaten ? ` · Ya se comieron ${howMany(c.eaten)} de ellos (el último bocado: ${c.eatenBy})` : '';
  const S = (grid.critterState?.krill?.sw ?? []).find(s => s.id === c.sw);
  const sw = S && S.n ? ` · Su enjambre: ${S.n} individuos como este, que suman ${howMany(S.real ?? 0)} krill (${kgText(S.kg ?? 0)})${S.eggs ? ` y ${howMany(S.eggs)} huevos y larvitas` : ''}` : '';
  if (st === 'egg' || st === 'nauplius') {
    const p = c.moms ? `Los pusieron ${c.moms === 1 ? 'una hembra' : `${c.moms} hembras`} del enjambre (cada una, de 6.000 a 10.000 huevos). ` : '';
    return `<strong>${name}</strong>${doing} · ${who}${eaten}. ${p}Los huevos se hunden muy hondo, nacen a la semana y las larvitas suben hacia la luz unas tres semanas sin comer; casi todos se los comen en el camino${sw}`;
  }
  const molt = c.moltAt != null ? `Mudó el caparazón hace ${ageText(Math.max(1, tick - c.moltAt))}${c.dl ? (c.dl > 0 ? ` y creció ${cmText(c.dl)}` : ` y se achicó ${cmText(-c.dl)} porque venía pasando hambre`) : ''}. ` : '';
  const mature = st === 'adult' ? (F ? (c.gravid ? 'Hace poco puso huevos. ' : c.broods ? `Ya puso huevos ${c.broods === 1 ? 'una vez' : `${c.broods} veces`}. ` : 'Ya puede poner huevos. ') : 'Ya está maduro: en la época de cría le pasa su semen a las hembras. ') : 'Todavía no madura: el krill se reproduce desde los 3,5 cm, a los dos o tres años. ';
  return `<strong>${name}</strong>${doing} · ${cmText(mm)} de largo · ${ageText(c.age ?? 0)} · ${who}${eaten}. ${molt}${mature}Muda cada dos o tres semanas: si comió bien crece, y si pasó hambre se achica (aguanta así más de 200 días sin comer). De día baja a lo hondo y de noche sube a comer. Lo comen las ballenas, las sardinas y las caballas${sw}`;
}

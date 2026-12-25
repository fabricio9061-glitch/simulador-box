// Ciclo de vida de los insectos: nadie aparece de la nada. Las hembras ponen huevos y de los huevos salen las crías.
// · Saltamontes y grillos: las hembras adultas entierran sus huevos al final del verano y en otoño; los adultos mueren
//   con el frío y los huevos pasan el invierno bajo tierra. En primavera salen las ninfas (si hay pasto para todas).
// · Mariposas: la hembra pone huevos en las flores; al día sale la oruga, que come, hace el capullo y sale mariposa.
//   Los huevos puestos en otoño esperan a la primavera.
// · Moscas: crían en los cadáveres y en el estiércol del ganado; en invierno pasan el frío como pupas en el suelo.
// Si a una especie se la comen toda (o el pasto y las flores no alcanzan), desaparece de la isla.
import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS } from './seasons.js';
import { packFlyHome } from './flies.js';

const DAY = TICKS_PER_DAY, YEAR = SEASON_DAYS * 4 * DAY;
const sexOf = rng => rng() < 0.5 ? 'M' : 'F';
// La próxima primavera (a partir de su primer o segundo día), para los huevos que pasan el invierno.
const nextSpring = (tick, rng, from = 0.5) => (Math.floor(tick / YEAR) + 1) * YEAR + Math.floor((from + rng() * 2) * DAY);

// Los padres de una puesta: la madre y el macho más cercano de su especie (lo que hace falta para heredar el carácter).
function parents(b, bugs) {
  let dad = null, bd = 8;
  for (const o of bugs) if (o.k === b.k && o.sex === 'M' && !o.young && !o.gone && o.mi) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; dad = o; } }
  const snap = o => o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null;
  const m = snap(b), f = snap(dad) ?? m;
  return m ? [m, f] : null;
}
export const newBugLife = () => ({ eggs: [], flies: 30, pupae: 0, init: false });

// Cuántos caben en la isla según el pasto y las flores (lo que antes era la cantidad que «aparecía»).
export const bugRoom = grid => ({
  hopper: Math.min(240, Math.round((grid.grassyCount ?? 0) / 70)),
  cricket: Math.min(120, Math.round((grid.grassyCount ?? 0) / 140)),
  butterfly: Math.min(70, Math.round((grid.blooming ?? 0) / 16) + 6),
  caterpillar: 50,
});

// Primera vez (mundo nuevo o partida vieja): bajo tierra ya hay huevos del año pasado, y algunas mariposas pasaron el
// invierno escondidas. Desde ahí, todo nace de padres.
function seed(grid, rng, tick, h) {
  const bl = grid.bugLife, room = bugRoom(grid), spring = (grid.season ?? 0) === 0;
  for (const [k, per] of [['hopper', 7], ['cricket', 5]]) {
    const pods = Math.max(3, Math.round(Math.max(room[k], k === 'hopper' ? 30 : 16) * 0.6 / per));
    for (let n = 0; n < pods && grid.grassSample?.length; n++) {
      const i = grid.grassSample[Math.floor(rng() * grid.grassSample.length)];
      bl.eggs.push({ k, x: i % grid.w + rng(), y: ((i / grid.w) | 0) + rng(), n: per, at: spring ? tick + Math.floor(rng() * 1.5 * DAY) : nextSpring(tick, rng) });
    }
  }
  for (let n = 0; n < 14 && grid.bloomSample?.length; n++) {
    const f = grid.bloomSample[Math.floor(rng() * grid.bloomSample.length)];
    grid.bugs.push(h.butterfly(f % grid.w + rng(), ((f / grid.w) | 0) + rng(), Math.floor(rng() * h.kinds), tick, rng));
  }
  bl.init = true;
}

// Cada 50 ticks: ponen huevos, nacen crías, crecen. h trae las funciones de insects.js para armar cada bicho.
export function bugLifeStep(grid, rng, tick, h) {
  const bl = grid.bugLife ??= newBugLife(), bugs = grid.bugs;
  if (!bl.init) { if (grid.grassyCount == null || !grid.grassSample?.length) return; seed(grid, rng, tick, h); }   // espera a saber dónde hay pasto y flores
  const season = grid.season ?? 0, sd = Math.floor(tick / DAY) % SEASON_DAYS, hour = (tick % DAY) / DAY * 24;
  const have = { hopper: 0, cricket: 0, butterfly: 0, caterpillar: 0 };
  for (const b of bugs) if (have[b.k] != null && !b.gone) have[b.k]++;
  const room = bugRoom(grid);
  // poner huevos (una vez en la vida cada hembra adulta)
  for (const b of bugs) {
    if (b.gone || b.sex !== 'F' || b.young || (b.laid ?? 0) >= 2 || tick < (b.layAt ?? 0)) continue;   // cada hembra pone dos veces
    // saltamontes y grillos: en primavera y comienzo del verano ponen huevos que nacen en unos días (otra generación);
    // desde fines del verano, los huevos quedan bajo tierra hasta la primavera
    const early = season === 0 || (season === 1 && sd < 3);
    if (b.k === 'hopper' && !b.young && season <= 2 && rng() < 0.05) {
      b.laid = (b.laid ?? 0) + 1; b.layAt = tick + DAY; bl.eggs.push({ k: 'hopper', x: b.x, y: b.y, n: 10 + Math.floor(rng() * 8), at: early ? tick + Math.floor((1.5 + rng()) * DAY) : nextSpring(tick, rng), par: parents(b, bugs) });
    } else if (b.k === 'cricket' && !b.young && season <= 2 && rng() < 0.05) {
      b.laid = (b.laid ?? 0) + 1; b.layAt = tick + DAY; bl.eggs.push({ k: 'cricket', x: b.x, y: b.y, n: 9 + Math.floor(rng() * 6), at: early ? tick + Math.floor((2 + rng()) * DAY) : nextSpring(tick, rng, 1.5), par: parents(b, bugs) });
    } else if (b.k === 'butterfly' && b.s === 'sit' && b.f >= 0 && season <= 2 && hour > 9 && hour < 17 && rng() < 0.06) {
      b.laid = (b.laid ?? 0) + 1; b.layAt = tick + DAY; bl.eggs.push({ k: 'butterfly', x: b.x, y: b.y, n: 6 + Math.floor(rng() * 5), c: b.c, at: season === 2 ? nextSpring(tick, rng) : tick + DAY, par: parents(b, bugs) });
    }
  }
  // nacen las crías de los huevos que ya están (si no hay lugar, la mayoría no sobrevive)
  if (season !== 3) for (const e of bl.eggs) {
    if (e.done || e.at > tick) continue;
    e.done = true;
    const k = e.k === 'butterfly' ? 'caterpillar' : e.k, crowd = have[k] / Math.max(1, room[k]);
    const n = Math.round(e.n * (crowd >= 1 ? 0.1 : 1 - crowd * 0.7));      // cuanto más lleno, menos sobreviven
    for (let q = 0; q < n; q++) {
      const x = e.x + (rng() - 0.5) * 2, y = e.y + (rng() - 0.5) * 1.5;
      if (!grid.inside(Math.floor(x), Math.floor(y))) continue;
      const kid = h[k](x, y, e.c, tick, rng);
      if (e.par) kid.par = e.par;                                      // hereda el carácter de los padres (critter-mind.js)
      bugs.push(kid); have[k]++;
    }
  }
  if (bl.eggs.some(e => e.done)) bl.eggs = bl.eggs.filter(e => !e.done);
  // Si una especie se terminó en la isla (y no quedan huevos), en primavera o verano llegan unos pocos de los campos de
  // alrededor (el viento trae mariposas, los saltamontes y grillos llegan saltando desde el borde): nunca se extingue sola.
  if (season <= 1) for (const k of ['hopper', 'cricket', 'butterfly']) {
    if (have[k] > 0 || bl.eggs.some(e => e.k === k || (k === 'butterfly' && e.k === 'butterfly')) || (k === 'butterfly' && have.caterpillar > 0)) continue;
    const A = bl.came ??= {};
    if (tick - (A[k] ?? -1e9) < 3 * DAY) continue;
    const pool = k === 'butterfly' ? grid.bloomSample : grid.grassSample;
    if (!pool?.length) continue;
    A[k] = tick;
    const i = pool[Math.floor(rng() * pool.length)];
    for (let q = 0; q < 6; q++) { const b = h[k](i % grid.w + rng() * 2, ((i / grid.w) | 0) + rng() * 2, null, tick, rng); b.young = false; b.sex = q % 2 ? 'M' : 'F'; bugs.push(b); }
  }
  // las ninfas crecen en unos días
  for (const b of bugs) if (b.young && (b.k === 'hopper' || b.k === 'cricket') && tick - (b.born ?? tick) > 2 * DAY) b.young = false;
}

// Una vez por día: las moscas. Crían donde hay cadáveres y ganado (estiércol); las que no tienen dónde, se mueren.
// Con el primer frío quedan solo las pupas bajo tierra, que salen en primavera.
export function fliesDay(grid, rng, season, carcasses, grazers) {
  const bl = grid.bugLife ??= newBugLife();
  if (season === 3) { if (bl.flies > 0) { bl.pupae += Math.round(bl.flies * 0.35); bl.flies = 0; } return; }
  if (bl.pupae > 0) { bl.flies += bl.pupae; bl.pupae = 0; }                   // salen en primavera
  const K = carcasses * 30 + grazers * 2;
  const born = K > 0 ? bl.flies * 1.3 * Math.max(0, 1 - bl.flies / K) : 0;   // las moscas crían rapidísimo
  bl.flies = Math.max(0, Math.round(bl.flies * 0.85 + born));
}
// Se comieron una mosca de las que se ven (una golondrina, una rana, un murciélago). Cada mosca dibujada es parte de
// un enjambre mayor: no se lleva una mosca entera de la cuenta de la isla.
export const flyEaten = grid => { if (grid.bugLife) grid.bugLife.flies = Math.max(0, grid.bugLife.flies - 0.3); };

// Para guardar la partida: los insectos sueltos que viven varios días, los huevos y las moscas.
const KEEP = new Set(['hopper', 'cricket', 'butterfly', 'caterpillar', 'fly']);
export function packBugs(grid) {
  const r = v => Math.round(v * 100) / 100;
  return {
    life: grid.bugLife ? { ...grid.bugLife, eggs: grid.bugLife.eggs.map(e => ({ ...e, x: r(e.x), y: r(e.y) })), flyEggs: (grid.bugLife.flyEggs ?? []).map(e => ({ ...e, x: r(e.x), y: r(e.y), home: e.home.t === 'shore' ? e.home : { t: 'carcass', e: -1 } })) } : null,
    list: (grid.bugs ?? []).filter(b => KEEP.has(b.k) && !b.gone).map(b => ({ k: b.k, x: r(b.x), y: r(b.y), sex: b.sex, young: b.young || undefined, born: b.born, dies: b.dies, c: b.c, laid: b.laid || undefined, layAt: b.layAt,
      mi: b.mi, mem: b.mem && JSON.parse(JSON.stringify(b.mem)), age: b.age, agemax: b.agemax, vf: b.vf, vh: b.vh, home: b.k === 'fly' ? packFlyHome(b.home) : undefined, wt: b.s === 'float' ? b.wt : undefined, sp: b.k === 'fly' && b.sp ? { ...b.sp } : undefined })),   // sp: el esperma que guarda la hembra   // su carácter, lo que recuerda y su edad
  };
}
export function unpackBugs(grid, data) {
  if (!data) return;
  grid.bugLife = data.life ? { ...newBugLife(), ...data.life } : null;
  grid.bugs = (data.list ?? []).map(b => ({ ...b, z: b.k === 'butterfly' ? 0.12 : b.wt != null ? 0 : b.k === 'fly' ? 0.4 : 0, s: b.k === 'caterpillar' ? 'crawl' : b.wt != null ? 'float' : b.k === 'fly' ? 'buzz' : 'sit', t: 20, f: -1, face: 1, ph: Math.random() * 6 }));
}

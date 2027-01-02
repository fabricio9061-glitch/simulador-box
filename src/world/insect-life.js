// Ciclo de vida de los insectos: nadie aparece de la nada. Las hembras ponen huevos y de los huevos salen las crías.
// · Saltamontes y grillos: las hembras adultas entierran sus huevos y a los dos o tres días salen las ninfas (si hay
//   pasto para todas).
// · Mariposas: la hembra pone huevos en las flores; al día sale la oruga, que come, hace el capullo y sale mariposa.
// · Moscas: crían en los cadáveres, la bosta y la fruta podrida (flies.js, rot.js). Mosquitos: en el agua quieta (mosquitoes.js).
// Si a una especie se la comen toda (o el pasto y las flores no alcanzan), desaparece de la isla.
import { being, plain } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { hourOf } from '../core/calendar.js?v=934';
import { TICKS_PER_DAY } from '../core/time.js';
import { packFlyHome } from './flies.js';
import { packDragon } from './dragonflies.js';
import { packTorito } from './toritos.js';
import { packWorm } from './worms.js';
import { packMaggot } from './maggots.js';
import { packMosquito, fromOldFlies } from './mosquitoes.js';
import { packBeetle, packBeetleEggs } from './beetles.js';
import { packSpider, unpackSpider } from './spiders.js';
import { coldTile } from './bug-cold.js';
import { packCarried } from './carried.js';
import { farFor } from '../ai/own-hours.js?v=934';
import { hatchable } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
// Una casilla al azar de la muestra, que no esté en la nieve.
const warmPick = (grid, list, rng) => { let i = 0; for (let k = 0; k < 8; k++) { i = list[Math.floor(rng() * list.length)]; if (!coldTile(grid, i % grid.w, (i / grid.w) | 0)) break; } return i; };
const sexOf = rng => rng() < 0.5 ? 'M' : 'F';

// Los padres de una puesta: la madre y el macho que ella elige entre los que tiene cerca (lo que hace falta para heredar el carácter).
function parents(b, bugs) {
  let dad = null, bd = 1e9;
  for (const o of bugs) if (o.k === b.k && o.sex === 'M' && !o.young && !o.gone && o.mi) { const r = Math.hypot(o.x - b.x, o.y - b.y), d = farFor(b, o, r); if (r < 8 && d < bd) { bd = d; dad = o; } }
  const snap = o => o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null;
  const m = snap(b), f = snap(dad) ?? m;
  return m ? [m, f] : null;
}
export const newBugLife = () => ({ eggs: [], flies: 30, pupae: 0, init: false, spans: 1 });

// Cuántos caben en la isla según el pasto y las flores (lo que antes era la cantidad que «aparecía»).
export const bugRoom = grid => ({
  hopper: Math.min(240, Math.round((grid.grassyCount ?? 0) / 70)),
  cricket: Math.min(120, Math.round((grid.grassyCount ?? 0) / 140)),
  butterfly: Math.min(70, Math.round((grid.blooming ?? 0) / 16) + 6),
  caterpillar: 50,
});

// Primera vez (mundo nuevo o partida vieja): bajo tierra ya hay huevos, y andan algunas mariposas. Desde ahí, todo nace de padres.
function seed(grid, rng, tick, h) {
  const bl = grid.bugLife, room = bugRoom(grid);
  for (const [k, per] of [['hopper', 7], ['cricket', 5]]) {
    const pods = Math.max(3, Math.round(Math.max(room[k], k === 'hopper' ? 30 : 16) * 0.6 / per));
    for (let n = 0; n < pods && grid.grassSample?.length; n++) {
      const i = warmPick(grid, grid.grassSample, rng);
      bl.eggs.push({ k, x: i % grid.w + rng(), y: ((i / grid.w) | 0) + rng(), n: per, at: tick + Math.floor(rng() * 1.5 * DAY) });
    }
  }
  for (let n = 0; n < 14 && grid.bloomSample?.length; n++) {
    const f = grid.bloomSample[Math.floor(rng() * grid.bloomSample.length)];
    grid.bugs.push(h.butterfly(f % grid.w + rng(), ((f / grid.w) | 0) + rng(), Math.floor(rng() * h.kinds), tick, rng));
  }
  for (let n = 0; n < 4 && grid.bloomSample?.length; n++) {             // y huevos de mariposa ya puestos: cuando a estas se les acaba la vida, ya vuelan las que siguen
    const f = grid.bloomSample[Math.floor(rng() * grid.bloomSample.length)];
    bl.eggs.push({ k: 'butterfly', x: f % grid.w + rng(), y: ((f / grid.w) | 0) + rng(), n: 6, c: Math.floor(rng() * h.kinds), at: tick + Math.floor(rng() * 0.5 * DAY) });
  }
  bl.init = true;
}

// Cada 50 ticks: ponen huevos, nacen crías, crecen. h trae las funciones de insects.js para armar cada bicho.
export function bugLifeStep(grid, rng, tick, h) {
  const bl = grid.bugLife ??= newBugLife(), bugs = grid.bugs;
  if (!bl.init) { if (grid.grassyCount == null || !grid.grassSample?.length) return; seed(grid, rng, tick, h); }   // espera a saber dónde hay pasto y flores
  const hour = hourOf(tick);
  const have = { hopper: 0, cricket: 0, butterfly: 0, caterpillar: 0 };
  for (const b of bugs) if (have[b.k] != null && !b.gone) have[b.k]++;
  const room = bugRoom(grid);
  // poner huevos (una vez en la vida cada hembra adulta)
  for (const b of bugs) {
    if (b.gone || b.sex !== 'F' || b.young || (b.laid ?? 0) >= 2 || tick < (b.layAt ?? 0)) continue;   // cada hembra pone dos veces
    if (b.net != null || (b.vf ?? 0.6) < 0.3) continue;                  // pegada en una tela, o demasiado flaca para poner
    if (b.k === 'hopper' && !b.young && rng() < 0.05) {
      b.laid = (b.laid ?? 0) + 1; b.layAt = tick + DAY; bl.eggs.push({ k: 'hopper', x: b.x, y: b.y, n: 10 + Math.floor(rng() * 8), at: tick + Math.floor((1.5 + rng()) * DAY), par: parents(b, bugs) });
    } else if (b.k === 'cricket' && !b.young && rng() < 0.05) {
      b.laid = (b.laid ?? 0) + 1; b.layAt = tick + DAY; bl.eggs.push({ k: 'cricket', x: b.x, y: b.y, n: 9 + Math.floor(rng() * 6), at: tick + Math.floor((2 + rng()) * DAY), par: parents(b, bugs) });
    } else if (b.k === 'butterfly' && b.s === 'sit' && b.f >= 0 && hour > 9 && hour < 17 && rng() < 0.14) {
      b.laid = (b.laid ?? 0) + 1; b.layAt = tick + 0.6 * DAY; bl.eggs.push({ k: 'butterfly', x: b.x, y: b.y, n: 6 + Math.floor(rng() * 5), c: b.c, at: tick + DAY, par: parents(b, bugs) });
    }
  }
  // nacen las crías de los huevos que ya están (si no hay lugar, la mayoría no sobrevive)
  for (const e of bl.eggs) {
    if (e.done || e.at > tick) continue;
    e.done = true;
    if (coldTile(grid, e.x, e.y)) continue;                              // enterrados en la nieve, se helaron
    const k = e.k === 'butterfly' ? 'caterpillar' : e.k, crowd = have[k] / Math.max(1, room[k]);
    const n = Math.round(hatchable(rng, k, e.n) * (crowd >= 1 ? 0.1 : 1 - crowd * 0.7));      // cuanto más lleno, menos sobreviven
    for (let q = 0; q < n; q++) {
      const near = k === 'caterpillar' ? 0.35 : 0.5, x = e.x + (rng() - 0.5) * near, y = e.y + (rng() - 0.5) * near * 0.7;   // salen todos de la misma puesta, y después se reparten solos
      if (!grid.inside(Math.floor(x), Math.floor(y))) continue;
      const kid = h[k](x, y, e.c, tick, rng);
      if (e.par) kid.par = e.par;                                      // hereda el carácter de los padres (critter-mind.js)
      bugs.push(hatchTiny(kid, tick, q)); have[k]++;
    }
  }
  if (bl.eggs.some(e => e.done)) bl.eggs = bl.eggs.filter(e => !e.done);
  // Si una especie se terminó en la isla (y no quedan huevos), llegan unos pocos de los campos de
  // alrededor (el viento trae mariposas, los saltamontes y grillos llegan saltando desde el borde): nunca se extingue sola.
  for (const k of ['hopper', 'cricket', 'butterfly']) {
    if (have[k] > 0 || bl.eggs.some(e => e.k === k || (k === 'butterfly' && e.k === 'butterfly')) || (k === 'butterfly' && have.caterpillar > 0)) continue;
    const A = bl.came ??= {};
    if (tick - (A[k] ?? -1e9) < 3 * DAY) continue;
    const pool = k === 'butterfly' ? grid.bloomSample : grid.grassSample;
    if (!pool?.length) continue;
    A[k] = tick;
    const i = warmPick(grid, pool, rng);
    for (let q = 0; q < 6; q++) { const b = h[k](i % grid.w + rng() * 2, ((i / grid.w) | 0) + rng() * 2, null, tick, rng); b.young = false; b.sex = q % 2 ? 'M' : 'F'; bugs.push(b); }
  }
  // las ninfas crecen en unos días
  for (const b of bugs) if (b.young && (b.k === 'hopper' || b.k === 'cricket') && tick - (b.born ?? tick) > 2 * DAY) b.young = false;
}

// Se comieron una mosca de las que se ven (una golondrina, una rana, un murciélago). Cada mosca dibujada es parte de
// un enjambre mayor: no se lleva una mosca entera de la cuenta de la isla.
export const flyEaten = grid => { if (grid.bugLife) grid.bugLife.flies = Math.max(0, grid.bugLife.flies - 0.3); };

// Para guardar la partida: los insectos sueltos que viven varios días, los huevos y las moscas.
const KEEP = new Set(['hopper', 'cricket', 'butterfly', 'caterpillar', 'fly', 'mosquito', 'maggot', 'wriggler', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm']);
export function packBugs(grid) {
  const r = v => Math.round(v * 100) / 100;
  return {
    life: grid.bugLife ? { ...grid.bugLife, eggs: grid.bugLife.eggs.map(e => ({ ...e, x: r(e.x), y: r(e.y) })), flyEggs: (grid.bugLife.flyEggs ?? []).map(e => ({ ...e, x: r(e.x), y: r(e.y), home: e.home.t === 'carcass' ? { t: 'carcass', e: -1 } : e.home })), beetleEggs: packBeetleEggs(grid.bugLife.beetleEggs) } : null,
    list: (grid.bugs ?? []).filter(b => KEEP.has(b.k) && !b.gone).map(b => (b.mad?.o && !b.mad.z && !b.mad.zed ? { ...plain(b), x: b.mad.o.x, y: b.mad.o.y, z: b.mad.o.z, s: b.mad.o.s, tx: b.mad.o.tx, ty: b.mad.o.ty } : b)).map(b =>   // (el que anda fuera de sí, desde donde estaba)
      packCarried(b, { e: b.e, k: b.k, em: b.em ?? undefined, x: r(b.x), y: r(b.y), sex: b.sex, young: b.young || undefined, born: b.born, dies: b.dies, c: b.c, laid: b.laid || undefined, layAt: b.layAt,
      mi: b.mi, mem: b.mem && JSON.parse(JSON.stringify(b.mem)), age: b.age, agemax: b.agemax, toll: b.toll, vf: b.vf, vh: b.vh, home: b.k === 'fly' ? packFlyHome(b.home) : undefined, cross: b.cross ? { ...b.cross } : undefined, wt: b.s === 'float' ? b.wt : undefined, drying: b.drying, cold: b.cold ? Math.round(b.cold * 1000) / 1000 : undefined, sp: b.k === 'fly' && b.sp ? { ...b.sp } : undefined, ...(b.k === 'mosquito' || b.k === 'wriggler' ? packMosquito(b) : b.k === 'maggot' ? packMaggot(b) : b.k === 'beetle' ? packBeetle(b) : b.k === 'spider' ? packSpider(b) : b.k === 'dragonfly' || b.k === 'nymph' ? packDragon(b) : b.k === 'isoca' || b.k === 'torito' ? packTorito(b) : b.k === 'worm' ? packWorm(b) : null) })),   // sp: el esperma que guarda la hembra   // su carácter, lo que recuerda y su edad
  };
}
// Hasta la v912 casi todos los insectos vivían varias veces lo que viven los de verdad. En una partida de entonces (sin life.spans), al que le tocaba de más
// se le achica lo que le queda en la misma proporción: nadie se muere al abrir, y cada uno conserva la parte de su vida que ya vivió.
const LONGEST = { mosquito: 3.8, fly: 4, butterfly: 3, hopper: 7.5, cricket: 9, beetle: 24, dragonfly: 7, spider: 12 };   // días
function trueSpan(b) {
  const top = LONGEST[b.k] * DAY, age = b.age ?? 0, span = b.dies != null && b.born != null ? b.dies - b.born : b.agemax;
  if (!(span > top)) return b;
  const r = top / span, o = { ...b, age: Math.round(age * r), agemax: Math.round((b.agemax ?? span) * r) };
  if (b.dies != null) { const now = b.born + age; o.born = now - o.age; o.dies = now + Math.round((b.dies - now) * r); }
  else if (b.born != null) o.born = b.born + age - o.age;
  return o;
}
// Las partidas guardadas hasta la v816 traen moscas y mosquitos sin lugar (se les perdía al abrirlas): vuelven donde se acuerdan de haber comido, o a su casa.
function placed(b) {
  if (Number.isFinite(b.x) && Number.isFinite(b.y)) return b;
  const at = [...(b.mem?.food ?? []), b.home].find(o => Number.isFinite(o?.x) && Number.isFinite(o?.y));
  return at ? { ...b, x: at.x, y: at.y } : null;
}
export function unpackBugs(grid, data) {
  if (!data) return; data = fromOldFlies(data);
  grid.bugLife = data.life ? { ...newBugLife(), ...data.life, spans: 1 } : null;
  grid.bugs = (data.list ?? []).map(placed).filter(Boolean).map(b => (data.life?.spans ? b : trueSpan(b))).map(b => being(b.k === 'spider' ? unpackSpider({ ...b, t: 20, face: 1, ph: Math.random() * 6 }) : { ...b, z: b.wt != null ? 0 : b.k === 'nymph' ? b.z ?? 0 : b.k === 'dragonfly' ? 0.4 : b.k === 'butterfly' ? 0.12 : b.k === 'fly' || b.k === 'mosquito' ? 0.4 : 0, s: b.wt != null ? 'float' : b.k === 'wriggler' ? b.s ?? 'hang' : b.k === 'maggot' ? b.s === 'hang' || b.s === 'swim' || b.s === 'dive' ? 'crawl' : b.s ?? 'crawl' : b.k === 'beetle' ? b.s ?? 'under' : b.k === 'nymph' || b.k === 'dragonfly' || b.k === 'isoca' || b.k === 'torito' || b.k === 'worm' ? b.s : b.k === 'caterpillar' ? 'crawl' : b.k === 'fly' || b.k === 'mosquito' ? 'buzz' : 'sit', t: 20, f: -1, face: 1, ph: Math.random() * 6 }));
}

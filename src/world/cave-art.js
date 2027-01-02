// Las cuevas de los neandertales: viven en la que encuentran vacía y le dejan marcas en la entrada. El trabajo está en ai/jobs/cave-jobs.js y el dibujo en render/cave-art.js.
// Cómo era de verdad, y qué sale de ahí:
// · Usaban las bocas de las cuevas como casa, y a veces las compartían por turnos con los osos. Acá uno va, huele la entrada y se fija: si hay un oso, no es para ellos.
// · En La Roche-Cotard (Francia) dejaron surcos hechos con los dedos en la pared blanda (nhm.ac.uk/discover/news/2023/june/oldest-known-neanderthal-engravings-unearthed-french-cave.html).
// · En Maltravieso, Ardales y La Pasiega (España) hay manchas, rayas, puntos y una mano en negativo, en rojo, de hace más de 64 mil años (pmc.ncbi.nlm.nih.gov/articles/PMC8379954).
//   La mano en negativo se hace apoyándola y soplando el color alrededor. Algunos investigadores discuten esas fechas.
// · No se les conoce ningún dibujo de animales: acá tampoco los hacen.
// · Por qué las hacían no lo sabe nadie. Que cada marca salga de algo que vivió quien la hizo lo pensamos nosotros.
// Una cueva habitada es un refugio más de v.huts (un Structure de tipo 'hut', con `cave`: el número en grid.caves). No se dibuja ni choca: la cueva ya está.
// Las marcas quedan en la cueva (grid.caves[k].art), aunque el grupo se vaya: { k, c, n, by, why, at }.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { ORE } from './ores.js';
import { caveForm } from './caves.js';
import { caveDen } from './bear-cave.js';
import { insideDen } from './bear-den.js';
import { childrenOf, moveIn, nameOf } from './family.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { rehome } from './housing.js';

export const REACH = 26, ROOM = 6, BEDS = [5, 3, 6];                      // hasta dónde les queda cerca del fuego; cuántas marcas entran en la pared; camas según la forma de la boca
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const lowName = c => c.name.replace(/^./, x => x.toLowerCase());
const livesIn = (w, k) => { for (const e of w.query('Structure')) if (w.get(e, 'Structure').cave === k) return e; return null; };
export const peopleIn = livesIn;
export function bearIn(w, grid, k) { const o = caveDen(grid, k); return !!o && ((o.owner != null && w.has(o.owner, 'Health') && w.get(o.owner, 'Health').hp > 0) || insideDen(w, o.id).length > 0); }
export const caveOf = (w, v) => v.huts.find(h => w.get(h, 'Structure')?.cave != null) ?? null;
// La más cercana que nadie usa y que no descartaron hace poco. Si hay un oso todavía no lo saben: hay que ir a ver.
export function caveNear(w, grid, v, tick) {
  let best = -1, bd = REACH; (grid.caves ?? []).forEach((c, k) => { const d = Math.hypot(c.x - v.center[0], c.y - v.center[1]); if (d < bd && tick - (v.caveNo?.[k] ?? -1e9) > TPD * 3 && livesIn(w, k) == null) { bd = d; best = k; } }); return best;
}
export function settleCave(w, grid, v, k, who, tick) {
  const c = grid.caves[k], e = w.create(); w.add(e, 'Position', { x: c.x + 0.5, y: c.y + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'hut', folk: 'neander', cave: k, name: c.name, beds: BEDS[caveForm(grid, k).form], level: 1, by: [who], owners: [], village: v.id ?? 0 });
  v.huts.push(e); moveIn(w, who, e); const p = w.get(who, 'Family')?.partner; if (p != null && w.has(p, 'Home') && (w.get(p, 'Home').village ?? 0) === (v.id ?? 0)) moveIn(w, p, e); rehome(w, v); say(v, tick, `${nameOf(w, who)} encontró vacía la ${lowName(c)}, y desde hoy es casa del grupo`, true); return e;
}

// ---- las marcas ----
export const memo = (w, e) => ((w.get(e, 'Brain').hum ??= { y: {} }).paint ??= { at: -1e9, done: [] });
export const gameMark = (w, e, tick) => { if (w.get(e, 'Person')?.race !== 'neander') return; const M = memo(w, e); M.game = { n: tick - (M.game?.at ?? -1e9) < TPD * 3 ? M.game.n + 1 : 1, at: tick }; };
// Qué lo lleva a dejar una marca: algo que le pasó hace poco y por lo que todavía no dejó ninguna. { id, k, n, why, pull } o null.
export function reasonOf(w, e, tick) {
  const M = memo(w, e), b = w.get(e, 'Brain'), m = mindOf(w, e), F = w.get(e, 'Sex')?.sex === 'F', out = [], add = (id, k, pull, why, n) => { if (!M.done.includes(id)) out.push({ id, k, pull, why, n }); };
  for (const c of childrenOf(w, e)) if ((w.get(c, 'Age')?.ticks ?? 1e9) < TPD * 2) add(`hijo${c}`, 'hand', 0.2, `por ${nameOf(w, c)}, que acaba de nacer`);
  const g = w.get(e, 'Grief'); if (g) add(`pena${g.of}`, 'hand', 0.2, `por ${g.of}, que ya no está`);
  const t = b.hum?.tie; if (t?.n > 0 && tick - t.at < TPD * 2) add(`visita${t.n}`, 'hand', 0.1, 'después de conocer a la gente del otro pueblo');
  if (M.game && tick - M.game.at < TPD) add(`caza${Math.floor(M.game.at / TPD)}`, 'dots', 0.1, M.game.n > 1 ? `un punto por cada una de las ${M.game.n} presas que ayudó a cazar` : 'por la presa que ayudó a cazar', Math.min(6, M.game.n));
  if (b.tendedAt != null && tick - b.tendedAt < TPD) add(`cuidado${Math.floor(b.tendedAt / TPD)}`, 'lines', 0.1, `porque ${F ? 'la' : 'lo'} cuidaron cuando no podía ${F ? 'sola' : 'solo'}`);
  if (m.curious > 0.6) add('gusto', 'lines', (m.curious - 0.6) * 0.3, 'porque le gustó cómo quedaba la huella en la pared');
  return out.sort((a, c) => c.pull - a.pull)[0] ?? null;
}
// Dónde hay tierra roja: al lado de una veta de hierro, si hay una cerca de la cueva.
export function redNear(grid, c) { let best = null, bd = 18; for (const i of grid.oreList ?? []) if (grid.ore[i] === ORE.IRON) { const x = i % grid.w, y = (i / grid.w) | 0, d = Math.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; best = [x, y]; } } return best; }
export const freeWall = c => (c.art?.length ?? 0) < ROOM;
export function leaveMark(w, v, c, e, R, col, tick) {
  const M = memo(w, e); M.at = tick; M.done.push(R.id); if (M.done.length > 12) M.done.shift(); const first = !c.art?.length;
  (c.art ??= []).push({ k: R.k, c: col, n: R.n, by: nameOf(w, e), why: R.why, at: tick }); say(v, tick, `${nameOf(w, e)} dejó ${WHAT[R.k]} en la ${lowName(c)}, ${R.why}`, first);
}
const WHAT = { hand: 'su mano', dots: 'unos puntos', lines: 'unas rayas' };
const HOW = { red: 'con tierra roja', coal: 'con carbón del fuego', dug: 'hundiendo los dedos en la pared' };
export const markText = a => `${{ hand: 'La forma de su mano, soplando el color alrededor', dots: a.n > 1 ? `${a.n} puntos` : 'Un punto', lines: 'Rayas' }[a.k]}, ${HOW[a.c]}: ${a.why}.`;
export const artSum = L => { const n = { hand: 0, dots: 0, lines: 0 }; for (const a of L) n[a.k]++; return [n.hand && (n.hand === 1 ? 'una mano' : `${n.hand} manos`), n.dots && 'puntos', n.lines && 'rayas'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1'); };

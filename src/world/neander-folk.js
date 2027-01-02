// Los neandertales: no llegan de ningún lado, los hace el Reloj (world/rewind.js). Viven en un grupo chico alrededor de un fuego.
// Cómo eran de verdad, y qué sale de ahí:
// · Bajos, anchos y fuertes, con el pecho hondo, los brazos y las piernas cortos, la ceja marcada y la nariz grande (en.wikipedia.org/wiki/Neanderthal_anatomy).
//   Corren poco y gastan mucho: comen más carne que nadie.
// · Cazaban de cerca, al acecho y entre varios, clavando la lanza de punta de piedra en vez de tirarla; por eso casi todos tenían huesos rotos y curados
//   (nature.com/scitable/knowledge/library/neanderthal-behavior-59267999). Acá, cuando uno sale a cazar a los demás les dan ganas de ir con él.
// · Los huesos curados dicen también que alguien los cuidaba mientras tanto (eprints.whiterose.ac.uk/126290): acá, al lastimado, al viejo y a la que espera
//   una cría les llevan comida y les atienden la herida (NeaCare).
// · Vivían en grupos de pocas familias y se movían en un territorio chico: no fundan ciudades, no tienen guerreros ni le hacen la guerra a nadie.
// · El refugio de ramas y cueros sostenido con piedras y huesos lo pensamos a partir de los pozos de fuego y los círculos de huesos que dejaron.
import { dryIn, meatIn } from '../entities/meat.js';
import { MEATS } from '../data/meats.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { isNeander } from '../data/races.js?v=954';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { rehome } from './housing.js';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=954';
import { caveThought } from '../ai/jobs/cave-jobs.js?v=954';
import { headSystem, loreSystem, loreThought, stageOf, townKnows } from './race-lore.js?v=954';

export const COST = { shelter: { wood: 6, hide: 2 } };
export const HALF = { shelter: 'Refugio a medio armar' };
const DONE = { shelter: { kind: 'hut', name: 'Refugio de ramas y cueros', beds: 4, level: 1 } };
export const costOf = of => Object.values(COST[of]).reduce((a, b) => a + b, 0);
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const neanderTown = v => v?.race === 'neander';
const grown = (w, e) => lifeStage(w, e) !== 'young';
export const mineOf = (w, v) => [...w.query('Structure', 'Position')].filter(e => { const s = w.get(e, 'Structure'); return s.folk === 'neander' && (s.village ?? 0) === (v.id ?? 0); });
export const workOf = (w, v) => (v?.workAt != null && w.get(v.workAt, 'Structure')?.kind === 'work' ? v.workAt : null);
export const hearthOf = (w, v) => { const s = v?.storage != null ? w.get(v.storage, 'Structure') : null; return s?.hearth ? s : null; };
export const foodOf = s => meatIn(s) + dryIn(s);
// Cuánta falta le hace la carne a este, ahora: pesan su panza, lo que viene comiendo (los de verdad vivían de animales grandes, y a pura fruta se le antoja) y lo que
// queda para cada uno. Con el fuego lleno no le dan ganas de jugarse el cuerpo contra un alce; con hambre y el grupo sin nada, muchas.
export function meatWant(w, e, food, people) {
  const n = w.get(e, 'Needs'), last = w.get(e, 'Mood')?.meals ?? [], crave = last.length ? last.filter(k => !MEATY.has(k)).length / last.length : 0.5;
  return 0.04 + (1 - Math.min(1, food / (people * 5))) * (0.42 + 0.22 * crave + 0.75 * (1 - n.hunger));
}
const MEATY = new Set([...MEATS, 'fat', 'fish', 'dfish']);
export const lacks = st => Object.entries(COST[st.of] ?? {}).filter(([k, n]) => (st.got?.[k] ?? 0) < n);
export const waiting = st => Object.values(st.got ?? {}).reduce((a, b) => a + b, 0) - st.parts;   // lo que ya trajeron y todavía no está puesto
export function hearthUp(st, grid) { Object.assign(st, { hearth: true, folk: 'neander', name: 'Hogar', meat: 0, cuts: undefined, heat: 1, lit: true }); grid.buildVersion++; }

// ---- los refugios ---- Uno cuando falta techo, y otro si hay parejas y carne de sobra.
function plan(w, grid, v, tick, people) {
  if (workOf(w, v) != null || tick < (v.noWork ?? 0)) return; const adults = people.filter(e => grown(w, e)); if (!adults.length) return;
  const beds = v.huts.reduce((n, h) => n + (w.get(h, 'Structure')?.beds ?? 0), 0), pair = ['M', 'F'].every(x => adults.some(e => w.get(e, 'Sex').sex === x));
  if (beds >= adults.length && !(pair && beds < people.length + 2 && foodOf(storeOf(w, v)) >= people.length * 2)) return;
  const at = clearing(w, grid, v, 4); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of: 'shelter', name: HALF.shelter, folk: 'neander', parts: 0, got: {}, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e;
}
export function tiePart(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'); if (waiting(st) <= 0) return false; st.parts++; if (who != null && !st.by.includes(who)) st.by.push(who);
  if (st.parts < costOf(st.of)) return false;
  const first = !(v.firsts ??= {})[st.of]; v.firsts[st.of] = 1; if (v.workAt === e) v.workAt = null; Object.assign(st, DONE[st.of]); st.of = st.parts = st.got = undefined;
  v.huts.push(e); rehome(w, v); grid.buildVersion++; if (first && who != null) say(v, tick, `${nameOf(w, who)} apoyó el último cuero del primer refugio: esta noche nadie duerme al aire`, true); return true;
}

// ---- cada grupo ---- (main.js)
const care = (w, e) => w.get(e, 'Brain').cared ?? 0;                       // a cuántos cuidó, y cuánta caza trajo (ai/jobs/neander-jobs.js)
export function neanderTownSystem(w, world, grid, v, rng, tick) {
  const st = hearthOf(w, v); if (!st || tick % 20) return;
  st.heat = Math.max(0, (st.heat ?? 0) - 20 / (TPD * 0.2)); st.lit = st.heat > 0;
  if (tick % 100) return; const people = folkOf(w, v);
  plan(w, grid, v, tick, people); headSystem(w, v, tick, people, e => care(w, e) * 0.25 + mindOf(w, e).social * 0.5);
  loreSystem(w, v, tick, people, { homes: v.huts.length, pitch: townKnows(v, 'pitch') });
  if (v.stageNews) { say(v, tick, `${v.faction?.name ?? 'El grupo'} ${stageOf(v)?.said ?? ''}`, true); v.stageNews = 0; }
  if (tick % 300 === 0) rehome(w, v, tick, grid);
}

// A quién hay que cuidar: el que está lastimado, enfermo o esperando una cría, y el viejo con hambre.
// Si ya hay otro al lado suyo, busca a quién más le hace falta.
export const carers = (w, v) => Math.max(1, Math.ceil(folkOf(w, v).filter(o => w.has(o, 'Sick')).length / 3));   // cuántos dejan lo suyo para cuidar: uno cada tres enfermos
export function needy(w, v, e, tick) {
  let best = null, bs = 0; const p = w.get(e, 'Position');
  const L = folkOf(w, v), taken = new Set(L.map(o => (o !== e && w.get(o, 'Brain').job?.type === 'NeaCare' ? w.get(o, 'Brain').job.who : null)));
  for (const o of L) {
    if (o === e || taken.has(o) || w.get(o, 'Brain').inside || (w.get(o, 'Brain').tendedAt ?? -1e9) > tick - TPD / 6) continue; const h = w.get(o, 'Health'), n = w.get(o, 'Needs'), q = w.get(o, 'Position'), hurt = 1 - h.hp / h.max;
    const s = (hurt > 0.3 ? hurt : 0) + (w.has(o, 'Sick') ? 0.35 : 0) + (n.hunger < 0.45 && (lifeStage(w, o) !== 'adult' || w.has(o, 'Pregnancy')) ? 0.5 : 0) - Math.hypot(q.x - p.x, q.y - p.y) * 0.01; if (s > bs) { bs = s; best = o; }
  }
  return best;
}

// ---- lo que piensan ----
export function neanderThought(w, e, tick) {
  const b = w.get(e, 'Brain'), t = b.job?.type;
  if (!isNeander(w, e)) {
    const S = b.sawStar; if (S?.race !== 'neander' || tick - S.at > TPD * 2) return '';
    if (t === 'GazeAlien') return S.st === 'run' ? 'Me miró fijo con esas cejas. Yo me voy.' : S.st === 'greet' ? 'Me apretó la mano y casi me la rompe. Creo que le caí bien.' : 'Se parece a nosotros, pero de hace mucho.';
    return Math.floor(tick / 500 + e) % 4 ? '' : 'Vi humo del lado de los neandertales. Siempre están alrededor del fuego.';
  }
  const at = b.was?.at; if (at != null && tick - at < TPD / 3) return b.was.from === 'monkey' ? 'Manos. Las manos llegan al suelo sin que me caiga.' : 'Había otra vida antes. Se me va como el humo.';
  if (t === 'BuildShelter') return 'Piedra abajo, rama arriba. El viento no entra.';
  if (t === 'Knap') return 'Un golpe de más, y se parte. Despacio.';
  if (t === 'HearthCook') return 'Falta poco. Ya huele.';
  if (t === 'FireNight') return b.job.act === 'speak' ? 'Que lo escuchen los chicos, así no se pierde.' : 'Fuego adelante, los míos al lado.';
  if (t === 'NeaCare') return 'Hoy no puede solo. Mañana me cuida a mí.';
  if (t === 'HuntGame') return 'Contra el viento, bien cerca. Y todos juntos.';
  const cave = caveThought(w, e); if (cave) return cave;
  const lore = loreThought(w, e, tick); if (lore) return lore; if (Math.floor(tick / 400 + e) % 3) return '';
  return b.was?.from === 'human' && Math.floor(tick / 900 + e) % 2 ? 'A veces sueño con casas de madera y no sé de quién son.' : b.was?.from === 'monkey' && Math.floor(tick / 900 + e) % 2 ? 'Miro los árboles altos y me pican las manos.' : 'Leña seca, carne y los míos cerca. Está bien así.';
}
const FIRE = [0.95, 0.52, 0.2];
export function neanderLights(w) { const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if (s.hearth && s.lit) { const p = w.get(e, 'Position'); out.push([p.x, p.y + 0.2, 3.4, 0.5, FIRE]); } } return out; }

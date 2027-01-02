// Las construcciones de las razas puestas por quien juega (Construir). En Modo Dios aparecen terminadas; en los demás modos quedan pedidas y las
// levanta su gente, con sus manos y sus materiales, como las que deciden ellos.
// Terminar una obra lo hace siempre la función de su raza (layStone, tiePart, knot, meltPart): acá solo se le deja puesta la última parte.
import { RACE_WORKS } from '../data/race-works.js?v=951';
import { countOf } from '../entities/inventory.js';
import { burst } from '../core/fx.js';
import { canHut } from './housing.js';
import { clearRuinAt } from './ruins.js?v=951';
import { drawings, drawnBox, eachTile } from './drawn-room.js';
import { noOverlap } from './no-overlap.js';
import { stepAside, strip } from './raise-works.js?v=951';
import { HALF as POD_HALF, PARTS, growSpire, meltPart, siteOf, spireOf, storeOf } from './alien-folk.js?v=951';
import { COST as STONES, HALF as STONE_HALF, deepOf, forgeOf, growWork, layStone, workOf as stoneWork } from './dwarf-folk.js?v=951';
import { COST as NEEDS, HALF as NEA_HALF, costOf as neaCost, tiePart as neaPart, workOf as neaWork } from './neander-folk.js?v=951';
import { COST as TIES, HALF as TIE_HALF, costOf, growHorde, hordeOf, tiePart, workOf as tieWork } from './orc-folk.js?v=951';
import { YOUNG, groveOf, growGrove, knot, knotsOf, seedIn, sproutOf } from './elf-folk.js?v=951';

// at: dónde guarda el pueblo la obra en curso; open: la obra en curso; site: cómo empieza una; last: la deja a un paso de terminar; part: ese paso;
// ready: si ya tienen con qué empezarla (si no, primero siguen con lo suyo).
const FOLK = {
  neander: { at: 'workAt', open: neaWork, site: of => ({ kind: 'work', of, name: NEA_HALF[of], folk: 'neander', parts: 0, got: {} }), last: st => { st.parts = neaCost(st.of) - 1; st.got = { ...NEEDS[st.of] }; }, part: neaPart, ready: (w, v, of) => countOf(storeOf(w, v), 'hide') >= NEEDS[of].hide },
  dwarf: { at: 'workAt', open: stoneWork, site: of => ({ kind: 'work', of, name: STONE_HALF[of], folk: 'dwarf', parts: 0, have: 0 }), last: st => { st.parts = STONES[st.of] - 1; st.have = STONES[st.of]; }, part: layStone, ready: () => true },
  orc: { at: 'workAt', open: tieWork, site: of => ({ kind: 'work', of, name: TIE_HALF[of], folk: 'orc', parts: 0, got: {} }), last: st => { st.parts = costOf(st.of) - 1; st.got = { ...TIES[st.of] }; }, part: tiePart, ready: (w, v, of) => !v.move && countOf(storeOf(w, v), 'hide') >= Math.min(3, TIES[of].hide ?? 0) },
  elf: { at: 'workAt', open: sproutOf, site: of => ({ kind: 'work', of, name: YOUNG[of], folk: 'elf', g: 0, wet: 0, knots: 0 }), last: st => { st.seed ??= 'walnut'; st.knots = knotsOf(st.of) - 1; st.g = 1; }, part: knot, ready: (w, v) => !!seedIn(storeOf(w, v)) },
  alien: { at: 'meltAt', open: siteOf, site: of => ({ kind: 'melt', of, name: POD_HALF[of], alien: true, parts: 0 }), last: st => { st.parts = PARTS[st.of] - 1; }, part: meltPart, ready: () => true },
};
const siteStruct = (work, v) => ({ ...FOLK[work.race].site(work.of), by: [], owners: [], beds: 0, village: v?.id ?? 0 });

// Las casillas que tapa, alrededor de la que se toca.
export const workBox = work => drawnBox(siteStruct(work));
// ¿Entra en esa casilla? Cuenta el dibujo entero, como con las de la gente.
export const raceFits = (w, grid, work, x, y) => canHut(grid, x, y, workBox(work));
// De las que cada pueblo usa una sola, ¿ya la tiene, la está levantando o se la pidieron?
export function hasOne(w, v, work) {
  if (!work.one) return false; if (v.asks?.some(a => a.of === work.of)) return true;
  for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if ((s.village ?? 0) === (v.id ?? 0) && (work.race === 'alien' ? s.alien : s.folk === work.race) && (s.kind === work.of || s.of === work.of || (work.kind && (s.kind === work.kind || s.of === work.kind)) || (work.deep && s.deep) || (work.of === 'forge' && s.of === 'bigforge') || (work.deep && ['deep1', 'city'].includes(s.of)) || (work.spire && (s.spire || ['spire1', 'skycity'].includes(s.of))) || (work.horde && (s.horde || ['horde1', 'horde'].includes(s.of))) || (work.grove && (s.grove || ['grove1', 'sacred'].includes(s.of))))) return true; }
  return false;
}
// La obra en curso de ese pueblo, si es la misma y se la tocó.
export function sameSite(w, grid, v, work, x, y) {
  const e = FOLK[work.race].open(w, v); if (e == null || w.get(e, 'Structure').of !== work.of) return null;
  const d = drawings(grid, w).find(q => q.e === e); let hit = false; if (d) eachTile(grid, d, i => { if (i === y * grid.w + x) hit = true; });
  return hit ? e : null;
}
// La versión grande de algo que ya tienen se hace ahí mismo, sobre lo que hay.
export const growRace = (w, grid, v, work, now) => (work.race === 'dwarf' ? growWork(w, grid, v, work.of, now) : work.race === 'alien' ? growSpire(w, grid, v, work.of, now) : work.race === 'orc' ? growHorde(w, grid, v, work.of, now) : work.race === 'elf' && growGrove(w, grid, v, work.of, now));
// Sobre cuál se haría (la casa, la fragua, la torre que ya tienen), sin empezar nada: las mismas condiciones que growRace.
const GROWS = { city: [deepOf, s => s.deep < 4], bigforge: [forgeOf, s => (s.level ?? 1) <= 1], skycity: [spireOf, s => s.spire < 3], horde: [hordeOf, s => s.horde < 3 && !s.loose], sacred: [groveOf, s => s.grove < 3] };
export function growsOn(w, v, work) {
  const [find, can] = GROWS[work.of] ?? [], e = find?.(w, v);
  return e != null && can(w.get(e, 'Structure')) ? e : null;
}
function begin(w, grid, v, work, x, y) {
  const e = w.create(); w.add(e, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 }); w.add(e, 'Structure', siteStruct(work, v));
  grid.blocked[y * grid.w + x] = 1; grid.buildVersion++; return e;
}
// Al instante. on: la obra en curso que se tocó, o null para una nueva. w: el mundo visto por ese pueblo (scoped).
export function raiseRace(w, grid, v, work, x, y, tick, on = null) {
  const F = FOLK[work.race], real = w.real ?? w, box = drawnBox(siteStruct(work)), busy = F.open(w, v);
  if (on == null) {
    for (const d of drawings(grid, real)) if (d.st.kind === 'ruin' && x + box[0] <= d.x + d.box[1] && d.x + d.box[0] <= x + box[1] && y + box[2] <= d.y + d.box[3] && d.y + d.box[2] <= y + box[3]) clearRuinAt(real, grid, d.x, d.y);
    strip(grid, y * grid.w + x, tick);
  }
  const e = on ?? begin(w, grid, v, work, x, y), st = w.get(e, 'Structure'), by = [...st.by], was = v.firsts?.[work.of];
  (v.firsts ??= {})[work.of] = 1; F.last(st); F.part(w, grid, v, e, null, tick);   // nadie puso la primera: la crónica no la cuenta
  if (was) v.firsts[work.of] = was; else delete v.firsts[work.of];
  st.by = by; v[F.at] = on == null ? busy : null;                          // si estaban con otra, siguen con la suya
  const p = w.get(e, 'Position'), X = Math.floor(p.x), Y = Math.floor(p.y);
  stepAside(real, grid, Y * grid.w + X); noOverlap(grid, real, tick); burst(X + 0.5, Y + 0.6, 'dust'); burst(X + 0.5, Y + 0.2, 'dust');
  return e;
}
// Pedida: la empiezan apenas terminen lo que tienen entre manos y junten con qué.
export function askRace(w, grid, v, work, x, y) { (v.asks ??= []).push({ of: work.of, x, y }); return startAsked(w, grid, v); }
export function startAsked(w, grid, v) {
  const L = v.asks; if (!L?.length || !FOLK[v.race]) return false; const F = FOLK[v.race]; if (F.open(w, v) != null) return false;
  const k = L.findIndex(a => F.ready(w, v, a.of)); if (k < 0) return false;
  const [a] = L.splice(k, 1), work = RACE_WORKS.find(q => q.race === v.race && q.of === a.of); if (!L.length) v.asks = undefined;
  if (!work || !raceFits(w.real ?? w, grid, work, a.x, a.y)) return false;   // mientras tanto, ahí se puso otra cosa
  v[F.at] = begin(w, grid, v, work, a.x, a.y); return true;
}

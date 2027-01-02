// Derribar un edificio en Modo Dios: desaparece sin dejar ruinas ni obra nueva, y nadie se lastima. Los que estaban adentro (durmiendo, enfermos,
// en la taberna) quedan despiertos en la puerta. Los que vivían ahí pasan a otra casa con lugar o se quedan sin techo, y les duele: era su casa.
// Lo guardado y el material de una mejora a medias van al almacén del pueblo.
import { put } from '../entities/inventory.js';
import { burst } from '../core/fx.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { BUILD, demolish } from './build.js';
import { drawings } from './drawn-room.js';
import { feel } from './feelings.js';
import { rehome } from './housing.js';
import { guestsOf } from './indoors.js';
import { factionOf, scoped, villageById } from './kingdoms.js';

const KEEP = new Set(['ruin', 'pile', 'memorial', 'mina']);             // los restos y los acopios ya los borra la goma; una tumba se respeta
// Qué edificio se ve en la casilla (x, y), o null. Si dos se tocan, el que está más adelante.
export function buildingAt(w, grid, x, y) {
  if (!grid.inside(x, y)) return null;
  let best = null;
  for (const d of drawings(grid, w)) {
    if (d.fire || KEEP.has(d.st.kind) || (best && best.y >= d.y)) continue;
    const [left, right, up, down] = d.box;
    if (x >= d.x + left && x <= d.x + right && y >= d.y + up && y <= d.y + down) best = d;
  }
  for (const e of w.query('Structure', 'Position')) { const p = w.get(e, 'Position'), st = w.get(e, 'Structure'); if (st.kind === 'dock' && Math.floor(p.x) === x && Math.floor(p.y) === y) best = { e, st, x, y }; }   // el muelle no está en drawings: va sobre el agua
  return best;
}
// Devuelve null si salió, o por qué no.
export function takeDown(w, grid, root, d, tick) {
  const { e, st, x, y } = d, W = grid.w, v = villageById(root, st.village ?? 0);
  if (!v || e === v.storage || st.hall || st.kind === 'camp' || st.kind === 'stash' || st.capsule || st.hearth || st.gate || st.totem || st.heart) return 'Ese es el centro del pueblo: no se puede derribar';
  const boats = st.kind === 'dock' ? [...w.query('Boat')].filter(b => w.get(b, 'Boat').dock === e) : [];
  if (boats.some(b => w.get(b, 'Boat').crew != null || w.get(b, 'Boat').out != null || w.get(b, 'Boat').trip)) return 'Hay gente navegando que tiene que volver a ese muelle: esperá a que lleguen';
  const store = v.storage != null ? w.get(v.storage, 'Inventory') : null, inside = guestsOf(w, e), lived = [...(st.owners ?? [])].filter(o => w.has(o, 'Brain'));
  if (store) for (const [k, n] of [...Object.entries(w.get(e, 'Inventory')?.items ?? {}), ...Object.entries(st.upgrade?.have ?? {})]) if (n > 0) put(store, k, n);
  for (const o of inside) { const b = w.get(o, 'Brain'); b.inside = b.inTavern = b.asleep = false; b.job = null; b.nextThink = tick; b.label = 'Pensando'; }
  if (st.kind === 'plaza') for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(x + dx, y + dy) && grid.built[(y + dy) * W + x + dx] === BUILD.PLAZA) demolish(grid, x + dx, y + dy);
  for (const b of boats) w.destroy(b);
  w.destroy(e); grid.blocked[y * W + x] = 0; grid.buildVersion++;
  if (v.docks) v.docks = v.docks.filter(o => o !== e);
  if (v.dock === e) v.dock = v.docks?.at(-1) ?? null;
  if (v.port === e) v.port = null;
  if (st.kind === 'dock') return null;
  for (let k = 0; k < 3; k++) { burst(x + Math.random(), y - k * 0.5, 'dust'); burst(x + Math.random(), y - k * 0.4, 'wood'); }
  rehome(scoped(w, v.id ?? 0), v);
  for (const o of lived) feel(w, o, 'tristeza', 'su casa desapareció de golpe', tick, 600);
  for (const o of inside) if (!lived.includes(o)) feel(w, o, 'miedo', 'el techo desapareció de golpe', tick);
  if (lived.length) { const out = lived.filter(o => w.get(o, 'Home')?.hut == null).length; (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `En ${factionOf(v).name} una casa desapareció de golpe${out ? out === 1 ? ': quedó una persona sin techo' : `: quedaron ${out} sin techo` : ': sus dueños se mudaron a otra'}` }); }
  return null;
}

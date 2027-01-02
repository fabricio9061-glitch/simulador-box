// La tierra radiactiva que deja la bomba gigante. map.rad dice, por casilla, cuántos días le quedan (0: sana): en el medio unos dos
// años, y se va sanando desde afuera hacia adentro. classify (terrain.js) pone el bioma «waste» donde hay radiación, encima de lo que
// hubiera (map.under), así que al sanar vuelve lo de antes. El pincel Bosque la limpia.
// Como en el Bosque Rojo de Chernóbil: los pinos se secan de pie y quedan color óxido, casi no crece pasto y no se puede sembrar. Los
// seres juntan dosis mientras están ahí; con bastante se enferman (tos no: vómitos, debilidad), no crían, y el que se enfermó se
// acuerda del lugar y no vuelve. Afuera la dosis baja sola. Un pueblo que quedó adentro se muda a tierra sana (exodus).
import { leaveRuin } from './ruins.js?v=954';
import { factionOf } from './kingdoms.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { RAD_PAINTED } from './terrain.js';
import { tough } from './mutants.js?v=954';
import { valueNoise } from './noise.js';
import { demolish } from './build.js';
import { fieldOwner } from './farm.js';
import { tileAt } from './anywhere.js';
import { infect } from '../ai/vitality.js';
import { remember } from '../ai/mind.js';
import { scared } from './critter-mind.js';
import { chooseSite } from './settlers.js?v=954';
import { goers } from './own-call.js?v=954';

export const RAD_DAYS = 48;
const STEP = 20, HEAL = 2, ILL_AT = 0.45;                                 // HEAL: cada cuántos días se achica
// La que se pintó con el pincel (RAD_PAINTED) no sana sola y es pareja: la mitad de fuerte que el medio de la bomba.
export const radAt = (grid, x, y) => { const i = tileAt(grid, x, y); const r = i < 0 ? 0 : grid.map.rad?.[i] ?? 0; return r === RAD_PAINTED ? 0.45 : r / RAD_DAYS; };
export const giveDose = (o, k) => { o.dose = Math.min(1.5, (o.dose ?? 0) + Math.max(0, k)); };

// Una persona se enferma (disease.js la sigue desde ahí). true si recién empieza.
function fallIll(w, e, tick) { if (w.has(e, 'Sick')) return false; w.add(e, 'Sick', { kind: 'radiacion', severity: 0.2, since: tick, treatedUntil: 0, doctor: null }); return true; }

// Las matas, las flores y lo sembrado se secan.
function wither(grid, i) {
  if (grid.bush?.[i]) grid.berries[i] = 0;
  if (grid.herb?.[i]) { grid.herb[i] = 0; grid.fruit[i] = 0; }
  if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
  if (grid.farm?.[i]) { grid.farm[i] = 0; grid.growth[i] = 0; const k = grid.farmList.indexOf(i); if (k >= 0) grid.farmList.splice(k, 1); }
}
// Lo mismo donde se acaba de pintar.
export function witherPainted(grid) { const rad = grid.map.rad; if (rad) for (let i = 0; i < rad.length; i++) if (rad[i] === RAD_PAINTED) wither(grid, i); }
export function irradiate(grid, x, y, r, tick) {
  const map = grid.map, rad = map.rad ??= new Uint8Array(grid.w * grid.h), s = (map.seed ?? 1) + tick % 977;
  for (let ty = Math.max(0, Math.floor(y - r * 1.4)); ty <= Math.min(grid.h - 1, y + r * 1.4); ty++) for (let tx = Math.max(0, Math.floor(x - r * 1.4)); tx <= Math.min(grid.w - 1, x + r * 1.4); tx++) {
    const d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y) / r + (valueNoise(tx / 5, ty / 5, s) - 0.5) * 0.55 + (valueNoise(tx / 1.8, ty / 1.8, s + 1) - 0.5) * 0.16;   // el borde entra y sale, como lo llevó el viento
    if (d >= 1) continue;
    const i = ty * grid.w + tx;
    wither(grid, i); if (rad[i] === RAD_PAINTED) continue;
    if (map.radDays) map.radDays[i] = 0; if (map.wild) map.wild[i] = 0;
    rad[i] = Math.max(rad[i], Math.round(6 + (RAD_DAYS - 6) * Math.min(1, (1 - d) * 1.5)));
  }
}

// Devuelve { news, land }. land: hay casillas que sanaron (hay que rehacer el terreno).
export function radiationSystem(w, grid, tick) {
  const rad = grid.map.rad;
  if (!rad || tick % STEP) return null;
  let land = false;
  if (tick % (HEAL * TICKS_PER_DAY) === 0) {
    let left = 0;
    for (let i = 0; i < rad.length; i++) if (rad[i]) { if (rad[i] !== RAD_PAINTED) rad[i] = Math.max(0, rad[i] - HEAL); if (rad[i]) left++; else land = true; }
    if (!left) { grid.map.rad = null; if (land) (grid.eth ??= {}).tierraSana = (grid.eth.tierraSana ?? 0) + 1; return { news: ['La tierra radiactiva terminó de sanar'], land: true }; }
  }
  const DT = STEP / TICKS_PER_DAY;
  for (const e of w.query('Health', 'Position', 'Species')) {
    if (w.get(e, 'Species').id === 'atomo') continue;                      // a él lo carga (ai/atomo.js)
    const p = w.get(e, 'Position'), H = w.get(e, 'Health'), b = w.get(e, 'Brain'), k = radAt(grid, p.x, p.y) * (b?.inDen || b?.inside ? 0.4 : 1) * tough(w.get(e, 'Genes')?.mut);
    if (!k && !H.dose) continue;
    dose(H, k, DT);
    if (H.dose < ILL_AT) continue;
    if (w.has(e, 'Person')) { if (fallIll(w, e, tick) && b) remember(b, 'danger', p.x, p.y, tick, 1.5); const s = w.get(e, 'Sick'); if (s?.kind === 'radiacion' && k) s.severity = Math.min(1, s.severity + k * DT * 0.5); }
    else if (b) { if (infect(w, e, 'radiacion', tick, 0.2)) remember(b, 'danger', p.x, p.y, tick, 1.5); const v = w.get(e, 'Vital'); worsen(v, k, DT); scarred(H, v); }
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || c.e == null || !c._H) continue;
    const k = radAt(grid, c.x, c.y) * (c.s === 'hib' || c.s === 'hole' || (c.k === 'bat' && c.s === 'roost') ? 0.2 : 1) * tough(c.mut);
    if (!k && !c.dose) continue;
    dose(c, k, DT);
    if (c.dose < ILL_AT || !c.vt) continue;
    if (infect(w, c.e, 'radiacion', tick, 0.2) && c.mi) scared(c, c.x, c.y, tick, null, 0.9);
    worsen(c.vt, k, DT); scarred(c, c.vt);
  }
  return land ? { news: [], land } : null;
}
const scarred = (o, v) => { if (v?.ill?.k === 'radiacion' && v.ill.sev > 0.5) o.scar = Math.max(o.scar ?? 0, Math.min(1, v.ill.sev)); };   // si se salva, le queda la marca (mutants.js)
function dose(o, k, DT) { o.dose = k ? Math.min(1.5, (o.dose ?? 0) + k * DT * 0.8) : (o.dose ?? 0) * (1 - DT * 0.35); if (o.dose < 0.01) o.dose = 0; }
const worsen = (v, k, DT) => { if (v?.ill?.k === 'radiacion' && k) v.ill.sev = Math.min(1, v.ill.sev + k * DT * 0.4); };

// ---- el pueblo que quedó adentro ----
// Primero se van caminando a un lugar sano (la misma evacuación que con un volcán) y, cuando llegó la mayoría, levantan ahí el
// campamento con lo que pudieron cargar. Lo de antes queda perdido. Devuelve la noticia o null.
export function exodus(w, all, grid, root, v, rng, tick) {
  if (tick % 50 || !v?.center || !w.has(v.storage, 'Position')) return null;
  const hot = radAt(grid, v.center[0] + 0.5, v.center[1] + 0.5) > 0, folk = [...w.query('Person', 'Health', 'Position')];
  if (!v.evac) {
    if (!hot || v.raid || !folk.length || tick < (v.radTry ?? 0)) return null;
    v.radTry = tick + 600;
    const lead = v.leader != null && w.has(v.leader, 'Brain') && w.has(v.leader, 'Health') ? v.leader : folk[0], to = chooseSite(all, grid, root, v, lead, rng);
    if (!to) return null;
    v.evac = { to, rad: true, since: tick, name: 'la radiación' }; v.trek = null;
    return 'La tierra quedó envenenada: la gente abandona el pueblo y sale a buscar un lugar sano';
  }
  const ev = v.evac;
  if (!ev.rad) return null;
  const there = folk.filter(e => { const p = w.get(e, 'Position'); return Math.hypot(p.x - ev.to[0], p.y - ev.to[1]) < 7; }).length;
  if (folk.length && there < goers(w, folk, ev).length * 0.6 && tick - ev.since < TICKS_PER_DAY * 1.5) return null;
  v.evac = null;
  if (!there) return null;                                                // no llegó nadie: siguen como puedan
  settleAt(w, grid, v, ev.to, tick);
  return 'Levantaron el campamento en tierra sana y empiezan de nuevo';
}
export function settleAt(w, grid, v, [x, y], tick, keep = 0.4) {          // keep: cuánto de lo guardado llegan a cargar
  const W = grid.w, [ox, oy] = v.center, id = v.id ?? 0;
  for (const e of [...w.query('Structure', 'Position')]) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position');
    const near = Math.hypot(p.x - ox, p.y - oy) < 26;                     // (las zonas de acopio no dicen de quién son: cuentan las de cerca)
    if (e === v.storage || st.kind === 'memorial' || st.kind === 'shrine' || ['storage', 'camp', 'stash'].includes(st.kind) || (st.village ?? (near ? id : -1)) !== id) continue;
    grid.blocked[Math.floor(p.y) * W + Math.floor(p.x)] = 0; const r = leaveRuin(w, grid, e, 'old', tick, factionOf(v).name); if (r != null) w.get(r, 'Structure').left = id; w.destroy(e);
    for (const k of Object.keys(v)) if (v[k] === e) v[k] = null; else if (Array.isArray(v[k]) && v[k].includes(e)) v[k] = v[k].filter(q => q !== e);
  }
  for (const e of w.query('Home')) { const h = w.get(e, 'Home'); if (h.hut != null && !w.has(h.hut, 'Structure')) h.hut = null; }
  for (let ty = Math.max(0, oy - 26); ty <= Math.min(grid.h - 1, oy + 26); ty++) for (let tx = Math.max(0, ox - 26); tx <= Math.min(W - 1, ox + 26); tx++) {   // campos, cercas y planos de antes
    const i = ty * W + tx; if ((grid.terr?.[i] ?? id) === id && (grid.built[i] || grid.plan[i] || grid.farm[i])) demolish(grid, tx, ty);
  }
  for (const i of [...grid.farmList]) if (fieldOwner(grid, i) === id) demolish(grid, i % W, (i / W) | 0);   // y lo que tenían más lejos: si no, seguían con el campo de la aldea vieja
  for (const i of [...grid.planList]) if (grid.planOwner[i] === id) demolish(grid, i % W, (i / W) | 0);
  const p = w.get(v.storage, 'Position'), st = w.get(v.storage, 'Structure'), inv = w.get(v.storage, 'Inventory');
  grid.blocked[oy * W + ox] = 0; p.x = x + 0.5; p.y = y + 0.5; if (st.kind !== 'stash') grid.blocked[y * W + x] = 1;
  if (st.kind === 'storage' || st.hall || st.level) { st.kind = 'camp'; st.name = 'Campamento'; delete st.hall; delete st.level; delete st.brick; }   // donde llegan arman la carpa otra vez
  delete st.upgrade; v.castle = v.castleUp = v.lord = v.castleAt = null;
  for (const k of Object.keys(inv?.items ?? {})) inv.items[k] = Math.ceil(inv.items[k] * keep);
  Object.assign(v, { center: [x, y], streets: null, noStreet: null, walled: false, wallMask: null, wallTiles: [], gates: [], fields: [], works: {}, lastCrop: [], grabs: [], founded: tick, moved: tick }); grid.buildVersion++;
}

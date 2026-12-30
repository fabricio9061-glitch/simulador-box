// Lo que cada aldeano sabe de los lagos y cuánto los cuida. Nadie cuenta los peces por él: cada uno mira el agua cuando
// pasa cerca y se acuerda de cuántos vio y de cuántos llegó a ver ahí (b.hum.w, un recuerdo por lago).
// · Si ve muchos menos que antes, deja descansar ese lago y busca otro (o el mar, o bayas). Cuánto aguanta es de cada uno:
//   el prudente y el que piensa en los demás aflojan antes; el atrevido, más tarde; con hambre de verdad, casi todos pescan.
// · El recuerdo envejece: a los días supone que ya hay más, vuelve a mirar y ahí decide de nuevo.
// · Al chico lo devuelve al agua, para que crezca y ponga huevos. Y se lo cuenta a los demás (charla, human-mind.js).
import { onesOf } from '../world/kinds.js';
import { luckOf } from '../world/luck.js';
import { phaseOf } from '../core/calendar.js?v=726';
import { TICKS_PER_DAY } from '../core/time.js';
import { lakeAt } from '../world/lakes.js';
import { skill } from '../world/skills.js';
import { mindOf } from './mind.js';
import { clamp } from '../core/math.js';

const TPD = TICKS_PER_DAY;
const SEE = 7;                                                            // hasta dónde distingue un pez bajo el agua
const USUAL = 0.12;                                                       // peces por casilla que cualquiera espera de un lago sano, aunque nunca lo haya visto lleno
const HOPE = 0.05;                                                        // cuánto supone que se repone por día mientras no lo mira
export const REACH = { shore: 5, boat: 7 };                               // desde dónde viene un pez hasta el anzuelo
const lakes = b => ((b.hum ??= { y: {} }).w ??= {});
const keyOf = L => L.tiles[0];                                            // el número del lago cambia si se edita el terreno; su primera casilla, no
const ownLake = L => L && !L.sea;                                         // el mar no se vacía: trae cardúmenes de afuera
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };

// Mira el agua desde donde está y se queda con una idea de cuántos peces hay.
export function lookAtLake(grid, b, L, x, y, tick) {
  if (!ownLake(L)) return null;
  let water = 0, n = 0;
  for (let ty = Math.floor(y) - SEE; ty <= y + SEE; ty++) for (let tx = Math.floor(x) - SEE; tx <= x + SEE; tx++) {
    if (!grid.inside(tx, ty) || Math.hypot(tx + 0.5 - x, ty + 0.5 - y) > SEE) continue;
    const i = ty * grid.w + tx; if (grid.lakeId[i] === L.id && grid.lakeWet[i]) water++;
  }
  if (water < 3) return null;
  for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && c.L === L.id && !c.gone && (c.sz ?? 1) >= 0.4 && Math.hypot(c.x - x, c.y - y) <= SEE) n++;
  const M = lakes(b), d = n / water, m = (M[keyOf(L)] ??= { d, top: d, n: L.name });
  m.d = Math.round((m.d + (d - m.d) * (tick - (m.at ?? tick) > TPD ? 0.8 : 0.45)) * 1000) / 1000;   // el cardumen se mueve: una mirada sola no alcanza
  m.top = Math.max(m.top, m.d); m.at = tick; delete m.by;
  return m;
}
// Cada tanto, al pasar cerca del agua, le echa un vistazo.
export function glanceAtWater(ctx, e, b) {
  const { w, grid, tick } = ctx, H = (b.hum ??= { y: {} });
  if (tick < (H.glance ?? 0)) return;
  H.glance = tick + 350;
  const p = w.get(e, 'Position');
  for (const r of [2, 4]) for (let a = 0; a < 8; a++) {
    const x = Math.floor(p.x + Math.cos(a * 0.785) * r), y = Math.floor(p.y + Math.sin(a * 0.785) * r), L = grid.inside(x, y) ? lakeAt(grid, y * grid.w + x) : null;
    if (ownLake(L)) { lookAtLake(grid, b, L, p.x, p.y, tick); return; }
  }
}
// Cómo cree que está el lago comparado con lo que llegó a ver (0 vacío, 1 como siempre). null si no lo conoce.
export function lakeShare(b, L, tick) {
  const m = b.hum?.w?.[keyOf(L)]; if (!m) return null;
  return clamp(m.d / Math.max(USUAL, m.top) + (tick - m.at) / TPD * HOPE, 0, 1);
}
// Por debajo de qué parte prefiere no sacar más. Sale de su carácter, de lo que sabe de pesca y del hambre que hay.
export function restBelow(ctx, e) {
  const { w, village } = ctx, m = mindOf(w, e), hunger = w.get(e, 'Needs')?.hunger ?? 1;
  let k = 0.5 + (m.nervous - 0.5) * 0.25 + (m.social - 0.5) * 0.25 - (m.bold - 0.5) * 0.3 + skill(w, e, 'fish') * 0.15;
  if (phaseOf(ctx.tick) === 0) k += 0.06;                                 // en esos días desovan: los deja más tranquilos
  if (village?.lowFood === 2) k -= 0.08;
  if (hunger < 0.2) k -= 0.2;                                             // con la panza vacía se piensa menos en mañana
  return clamp(k, 0.22, 0.85);
}
export const letsRest = (ctx, e, L) => { const s = ownLake(L) ? lakeShare(ctx.w.get(e, 'Brain'), L, ctx.tick) : null; return s != null && s < restBelow(ctx, e); };
// Para elegir dónde pescar: suma esto a lo que ya frena (el agua de otro reino). Infinity: ahí no.
export function sparing(ctx, e, bar) {
  const memo = new Map(), W = ctx.grid.w, busy = [];
  for (const o of ctx.w.query('Person', 'Brain')) { const j = ctx.w.get(o, 'Brain').job; if (o !== e && j?.type === 'FishShore' && j.water) busy.push(j.water); }
  const near = i => busy.some(q => Math.abs(q[0] - i % W) < 2 && Math.abs(q[1] - ((i / W) | 0)) < 2) ? 6 : 0;   // si ya hay alguien pescando ahí, se corre un poco
  return i => {
    const L = lakeAt(ctx.grid, i), far = (bar ? bar(i) : 0) + near(i);
    if (!ownLake(L)) return far;
    if (!memo.has(L.id)) memo.set(L.id, letsRest(ctx, e, L) ? Infinity : 0);
    return far + memo.get(L.id);
  };
}
// Ya está en la orilla con la caña: mira antes de tirar. false: hay pocos, los deja.
export function willFish(ctx, e, L, x, y) {
  const b = ctx.w.get(e, 'Brain');
  if (!ownLake(L)) return true;
  lookAtLake(ctx.grid, b, L, x, y, ctx.tick);
  if (!letsRest(ctx, e, L)) return true;
  b.hum.spared = { n: L.name, at: ctx.tick, k: (b.hum.spared?.k ?? 0) + 1 }; tally(ctx.grid, 'dejaDescansarLago');
  return false;
}
// Cuántos se lleva como mucho, y qué hace con los chicos.
export function catchPlan(ctx, e, L, max, reach) {
  const luck = luckOf(ctx.w, e); if (luck > 0) max++; else if (luck < 0 && ctx.rng() < 0.45) max = 0;   // la suerte (world/luck.js)
  if (!ownLake(L)) return { n: max, opt: { reach } };
  const b = ctx.w.get(e, 'Brain'), s = lakeShare(b, L, ctx.tick) ?? 1, k = restBelow(ctx, e);
  const kind = (ctx.w.get(e, 'Needs')?.hunger ?? 1) > 0.2;
  return { n: s > k + 0.3 ? max : Math.min(1, max), opt: { reach, spare: c => { if (!kind || !c.young) return false; b.hum.freed = (b.hum.freed ?? 0) + 1; tally(ctx.grid, 'devuelvePez'); return true; } } };
}
// No picó nada: también eso le dice algo.
export function noBite(b, L) { const m = ownLake(L) ? b.hum?.w?.[keyOf(L)] : null; if (m) m.d = Math.round(m.d * 0.75 * 1000) / 1000; }

// ---- charlar ---- (gossip, human-mind.js): le cuenta de un lago que está quedando sin peces.
export function lakeNews(ctx, e, o, trust) {
  const { w, tick } = ctx, M = w.get(e, 'Brain').hum?.w, T = lakes(w.get(o, 'Brain'));
  for (const [k, m] of Object.entries(M ?? {})) {
    if (tick - m.at > 2 * TPD || m.d / Math.max(USUAL, m.top) >= restBelow(ctx, e)) continue;
    const t = T[k]; if (t && t.at > m.at - 0.5 * TPD) continue;            // el otro lo vio hace poco: ya sabe
    T[k] = t ? { ...t, d: t.d + (m.d - t.d) * trust, top: Math.max(t.top, m.top * trust), at: m.at, by: e } : { ...m, by: e };
    return m.n;
  }
  return null;
}

// ---- en palabras ----
export function fishThought(w, e, tick) {
  const b = w.get(e, 'Brain'), H = b.hum, j = b.job;
  if ((j?.type === 'FishShore' || j?.type === 'FishBoat') && j.phase === 'gear') return 'Sin caña no hay pesca: paso a buscar una.';
  if (j?.phase === 'branch' || j?.phase === 'twine') return j.phase === 'branch' ? 'Con una rama larga y derecha me hago una caña.' : 'Tiras de corteza bien trenzadas: ya tengo hilo para la caña.';
  if (j?.type === 'Craft' && j.recipe === 'rod') return 'Un palo largo, un buen hilo y ya tengo con qué pescar.';
  if (H?.spared && tick - H.spared.at < 400) return `Quedan pocos peces en el ${H.spared.n}: mejor lo dejo descansar, así crían.`;
  return '';
}
export function fishText(w, e, tick) {
  const H = w.get(e, 'Brain')?.hum, out = [];
  if (!H?.w) return '';
  const low = Object.values(H.w).filter(m => tick - m.at < 5 * TPD && m.d / Math.max(USUAL, m.top) < 0.45).sort((a, c) => c.at - a.at)[0];
  if (low) out.push(`${low.by != null ? 'Le contaron que en' : 'Vio que en'} el ${low.n} quedan pocos peces.`);
  if (H.spared) out.push(`Dejó descansar un lago ${H.spared.k === 1 ? 'una vez' : `${H.spared.k} veces`} para que los peces críen.`);
  if (H.freed) out.push(`Devolvió al agua ${H.freed === 1 ? 'un pez chico' : `${H.freed} peces chicos`}.`);
  return out.join(' ');
}

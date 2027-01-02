// Dejar un proyecto que nadie quiere hacer: un campo marcado, una casa, un taller o un corral que quedó en un mal lugar.
// Cada adulto piensa por su cuenta qué le parece cada obra que lleva días sin que nadie la toque (dislike): si hay que caminar mucho o no se
// llega, si por ahí hay más peligro que en el pueblo (lobos, osos, un volcán que vio), cuánto monte hay que sacar, y cuánto hace que está parada. El perezoso siente más la
// distancia y el miedoso el peligro; al que no tiene casa le cuesta más dejar una casa. Si a la mayoría no le gusta, la abandonan: el
// material vuelve al almacén, recuerdan ese lugar (village.shunned) y, si todavía hace falta, la planean en otro lado como siempre.
// Si está lejos pero no hay un lugar mejor, se quedan con ese. Las murallas se trazan solas (town.js) y las obras en tierra ajena van por
// encroach.js: esas no se tocan acá.
// village.works: { clave: { done, dirt, at, no, why } }, lo que se sabe de cada obra; at es la última vez que la adelantaron, y done y dirt, cómo
// estaba entonces. village.lastCrop: lo sembrado de un campo que ya dejaron; apenas lo cosechan, vuelve a ser pasto.
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { put } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { FARM, fieldOwner } from './farm.js';
import { BUILD, KINDS, bigKind, demolish } from './build.js';
import { dirty } from './clearing.js?v=924';
import { dangerAt } from './danger.js';
import { FIELD_R, chooseField, landField } from './townplan.js';
import { grabAt } from './encroach.js?v=924';
import { dreadAt } from './safe-place.js?v=924';

const TPD = TICKS_PER_DAY, EVERY = 300, IDLE = 1.5 * TPD, FORGET = 12 * TPD, REST = TPD / 2, NO = 0.6;
const PEN = new Set([BUILD.FENCE, BUILD.GATE]);
const mid = (W, tiles) => { let x = 0, y = 0; for (const i of tiles) { x += i % W; y += (i / W) | 0; } return [Math.round(x / tiles.length), Math.round(y / tiles.length)]; };

// Las obras del pueblo: { key, kind, name, tiles, x, y, done (cuánto hay hecho), part (de 0 a 1), dirt (cuánto falta despejar) }.
export function worksOf(grid, v) {
  const W = grid.w, id = v.id ?? 0, out = [], fields = new Map(), loose = new Set();
  for (const i of grid.farmList) {                                           // cada casilla va con su campo; las que quedaron de uno viejo, con sus vecinas
    if (fieldOwner(grid, i) !== id || grabAt(v, i)) continue;
    const x = i % W, y = (i / W) | 0; let f = null, bd = FIELD_R + 1;
    for (const q of v.fields ?? []) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; f = q; } }
    if (f) { const k = f[1] * W + f[0]; fields.has(k) ? fields.get(k).push(i) : fields.set(k, [i]); } else loose.add(i);
  }
  for (const s of loose) {
    const part = [s]; loose.delete(s);
    for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) if (loose.delete(part[k] + d)) part.push(part[k] + d);
    fields.set(Math.min(...part), part);
  }
  for (const [k, tiles] of fields) {
    const n = f => tiles.filter(i => f(grid.farm[i])).length, live = n(f => f >= FARM.SOWN), done = n(f => f >= FARM.TILLED);
    if (live >= tiles.length * 0.3 || !tiles.some(i => grid.farm[i] < FARM.SOWN)) continue;   // ese se está trabajando
    const [x, y] = mid(W, tiles); out.push({ key: `f${k}`, kind: 'field', name: 'el campo', tiles, x, y, done, part: done / tiles.length, dirt: tiles.filter(i => grid.farm[i] === FARM.ZONED && dirty(grid, i)).length });
  }
  const seen = new Set();
  for (const i of grid.planList) {
    const k = grid.plan[i], K = KINDS[k];
    if (grid.planOwner[i] !== id || seen.has(i) || grabAt(v, i)) continue;
    if (bigKind(k)) { const have = grid.planHave[i]; let dirt = 0; const r = k === BUILD.CASTLE ? 3 : 2; for (let dy = -r; dy <= 1; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(i % W + dx, ((i / W) | 0) + dy) && dirty(grid, i + dy * W + dx)) dirt++; out.push({ key: `b${i}`, kind: k, name: `${K.art === 'una' ? 'la' : 'el'} ${K.name.toLowerCase()}`, tiles: [i], x: i % W, y: (i / W) | 0, done: have, part: have / K.need * 0.6, dirt }); }
    else if (PEN.has(k)) {                                                    // un corral: la cerca entera, con lo que ya clavaron
      const ring = [i]; seen.add(i);
      for (let q = 0; q < ring.length; q++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = ring[q] + dy * W + dx; if (!seen.has(j) && (PEN.has(grid.built[j]) || (PEN.has(grid.plan[j]) && grid.planOwner[j] === id))) { seen.add(j); ring.push(j); } }
      if (ring.length < 8) continue;                                          // un arreglo, no un corral nuevo
      const [x, y] = mid(W, ring), done = ring.filter(j => PEN.has(grid.built[j])).length;
      out.push({ key: `p${Math.min(...ring)}`, kind: 'pen', name: 'el corral', tiles: ring, x, y, done, part: done / ring.length, dirt: ring.filter(j => dirty(grid, j)).length });
    }
  }
  return out;
}

// Cuánto hay que caminar hasta la obra; Infinity si no se llega. La casilla del medio puede caer en un árbol o en el agua del muelle.
function walk(grid, D, o) {
  let d = Infinity;
  for (const i of o.tiles) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(i % grid.w + dx, ((i / grid.w) | 0) + dy)) d = Math.min(d, D[i + dy * grid.w + dx]);
  return o.kind === 'field' && d < Infinity ? Math.max(d, Math.min(D[o.y * grid.w + o.x], d + FIELD_R)) : d;
}
// Qué le parece esa obra a esta persona, de 0 para arriba, y qué es lo que menos le gusta.
function dislike(w, grid, v, e, o, way, idle, many, tick) {
  const m = mindOf(w, e), P = w.get(e, 'Brain').place, size = o.kind === 'field' || o.kind === 'pen' ? o.tiles.length : 20;
  const far = way === Infinity ? 1.3 : o.kind === BUILD.DOCK ? 0 : Math.max(0, Math.min(1.1, o.kind === 'field' ? (way - 18) / 20 : (way - 26) / 18)) * (1.2 - m.active * 0.4);   // el muelle va donde está el agua; al campo se va todos los días
  const scary = (x, y) => dreadAt(P?.seen ?? [], x, y, tick, many) * 0.7 + dangerAt(grid, x, y, tick) / 16 * 0.35;
  const fear = Math.max(0, scary(o.x, o.y) - scary(...v.center)) * (1 + (m.nervous - 0.5) * 0.6 - (m.bold - 0.5) * 0.8);
  const wild = Math.min(1, o.dirt / size) * 0.4, stale = Math.min(0.35, idle / TPD * 0.05);
  const keep = o.part * 0.5 + (o.kind === BUILD.HUT && w.get(e, 'Home')?.hut == null ? 0.3 : 0);
  const why = Object.entries({ [way === Infinity ? 'no se puede llegar' : 'queda muy lejos']: far, 'es un lugar peligroso': fear, 'hay demasiado monte para sacar': wild }).sort((a, b) => b[1] - a[1])[0];
  return { t: far + fear + wild + stale - keep, why: why[0], far: far >= fear && way < Infinity };
}

function drop(w, grid, v, o, tick) {
  const W = grid.w, store = v.storage != null ? w.get(v.storage, 'Inventory') : null, back = (k, n) => { if (store && n > 0) put(store, KINDS[k].item, n); };
  for (const i of o.tiles) {
    if (o.kind === 'field') { if (grid.farm[i] >= FARM.SOWN) { (v.lastCrop ??= []).push(i); continue; } grid.growth[i] = 0; }   // lo sembrado se cosecha primero
    else { if (grid.plan[i]) back(grid.plan[i], grid.planHave[i]); if (o.kind === 'pen' && PEN.has(grid.built[i])) back(grid.built[i], KINDS[grid.built[i]].need); }
    demolish(grid, i % W, (i / W) | 0);
  }
  if (o.kind === 'field') v.fields = (v.fields ?? []).filter(f => `f${f[1] * W + f[0]}` !== o.key);
  else if (v.whys) delete v.whys[o.tiles[0]];
  v.shunned = [...(v.shunned ?? []).filter(s => s.until > tick), { x: o.x, y: o.y, until: tick + FORGET }].slice(-12);
  if (v.works) delete v.works[o.key];
  (grid.eth ??= {}).dejaObra = (grid.eth.dejaObra ?? 0) + 1;
}

// ¿Hay un lugar mejor para sembrar? Otro campo que ya tengan más cerca, o uno nuevo.
function betterField(grid, v, o, way, D) {
  const W = grid.w, rest = (v.fields ?? []).filter(f => `f${f[1] * W + f[0]}` !== o.key), near = f => D[f[1] * W + f[0]] < way * 0.75;
  if (rest.some(near)) return true;
  const f = chooseField(grid, { ...v, fields: [...rest, [o.x, o.y]] });
  return !!f && near(f);
}

// w: la gente de este pueblo. Devuelve la noticia, o null.
export function giveUpSystem(w, grid, v, tick) {
  if (tick % EVERY || !v?.center || v.auto === false || v.evac || !w.has(v.storage, 'Structure')) return null;
  if (v.lastCrop?.length) v.lastCrop = v.lastCrop.filter(i => { if (grid.farm[i] >= FARM.SOWN) return true; if (grid.farm[i] && fieldOwner(grid, i) === (v.id ?? 0)) { grid.growth[i] = 0; demolish(grid, i % grid.w, (i / grid.w) | 0); } return false; });
  const list = worksOf(grid, v), old = v.works ?? {}, works = v.works = {};
  for (const o of list) {
    const q = { done: o.done, dirt: o.dirt, at: tick, ...old[o.key], no: 0, why: null };
    q.dirt = Math.max(q.dirt, o.dirt); q.done = Math.min(q.done, o.done);      // volvió a crecer monte, o la bajaron: se cuenta desde ahí
    if (o.done - q.done + q.dirt - o.dirt >= (o.kind === 'field' ? Math.max(3, o.tiles.length * 0.1) : 1)) Object.assign(q, { done: o.done, dirt: o.dirt, at: tick });   // la adelantaron; un surco cada tantos días no cuenta
    if (v.lowFood === 2) q.at = Math.min(tick, q.at + EVERY);                   // con hambre todos juntan comida: está parada por eso, no porque nadie la quiera
    works[o.key] = q;
  }
  const idle = list.filter(o => tick - works[o.key].at >= IDLE);
  if (!idle.length) return null;
  const adults = [...w.query('Person', 'Health', 'Brain')].filter(e => lifeStage(w, e) !== 'young');
  if (!adults.length) return null;
  const { D } = landField(grid, v.center, 70);
  let worst = null;
  for (const o of idle) {
    const way = walk(grid, D, o), q = works[o.key], say = adults.map(e => [dislike(w, grid, v, e, o, way, tick - q.at, adults.length, tick), e]).filter(a => a[0].t > NO).sort((a, b) => b[0].t - a[0].t);
    if (!say.length) continue;
    q.no = say.length; q.why = say[0][0].why;
    if (say.length * 2 > adults.length && (!worst || say[0][0].t > worst.say[0][0].t)) worst = { o, way, say };
  }
  if (!worst || tick < (v.quitAt ?? 0)) return null;
  const { o, way, say } = worst, [first, who] = say[0];
  v.quitAt = tick + REST;
  if (first.far && o.kind === 'field' && !betterField(grid, v, o, way, D)) { works[o.key].stay = true; return null; }   // lejos, pero es lo que hay
  drop(w, grid, v, o, tick);
  for (const [a, e] of say) w.get(e, 'Brain').quit = { what: o.name, why: a.why, at: tick };
  return `Dejaron sin hacer ${o.name}: ${nameOf(w, who)} dijo que ${first.why}${say.length > 1 ? ' y la mayoría estuvo de acuerdo' : ''}`;
}

// ---- en palabras, para la ficha ----
export function quitThought(w, e, tick) {
  const q = w.get(e, 'Brain')?.quit;
  return q && tick - q.at < TPD / 3 ? `No valía la pena seguir con ${q.what}: ${q.why}. Hagámoslo en otro lado.` : '';
}
// Lo que opinan de una casilla de campo o de una obra que está parada.
export function worksText(grid, v, i) {
  const o = v?.works && worksOf(grid, v).find(q => q.tiles.includes(i)), q = o && v.works[o.key];
  if (!q?.no) return '';
  return `A ${q.no === 1 ? 'un aldeano' : `${q.no} aldeanos`} no ${q.no === 1 ? 'le' : 'les'} gusta esta zona: ${q.why}${q.stay ? ', pero no encuentran un lugar mejor' : ''}.`;
}

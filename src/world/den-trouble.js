// Las madrigueras que le traen problemas al pueblo. Nadie las toca porque sí: solo si alguien vio que de ahí salen los que se
// comen el trigo (conejos y ratones), el zorro que ronda a los animales del corral o el oso que se mete en el pueblo.
// · El daño queda anotado en la madriguera (harm: casillas de campo perdidas, o sustos) y se va olvidando con los días.
// · Para saberlo hay que haberla visto: un aldeano despierto que pasó cerca (seen).
// · Cada adulto piensa lo suyo (viewOf): la bronca, el hambre y el miedo a perder la cosecha, contra la pena que le dan los
//   animales, sobre todo si oyó crías adentro. Al zorro y al oso, además, hay que animarse. Queda en brain.hole.
// · Al zorro va uno con lanza o van dos; al oso, tres o más. El grupo es village.holeParty.
// Cómo lo hacen: ai/jobs/fill-jobs.js. La boca tapada queda en grid.filled hasta que crece el pasto (render/diggings.js).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { armedOf } from './armed.js';
import { hoesIn } from './hoe.js';
import { hash } from '../core/rng.js';
import { nag, nagOf, inTheWay, lastOnes, placeText } from './in-the-way.js?v=745';

const FADE = 5 * TPD, EYES = 7, NEAR_FIELD = 18;
// Desde cuándo molesta. Los que comen del campo: un quinto de casilla (dos o tres visitas de las largas en pocos días). El zorro
// y el oso: varios sustos.
const ENOUGH = { meerkat: 9, ratel: 0.8, otter: 3, aardvark: 1, rabbit: 0.2, mouse: 0.2, fox: 1, bear: 1 };
// Cuánto le tira ir, comparado con las tareas de todos los días: por el trigo deja lo que hace cuando termina; por el oso, en el momento.
const CALL = { meerkat: 0.8, ratel: 1, otter: 1, aardvark: 1.2, rabbit: 0.85, mouse: 0.8, fox: 1.1, bear: 1.3 };
const CROP_THIEF = new Set(['mouse', 'rabbit']);
export const FILLED_DAYS = 5;
export const WHO = { meerkat: 'suricatas', ratel: 'tejón de la miel', otter: 'nutrias', aardvark: 'cerdo hormiguero', rabbit: 'conejos', mouse: 'ratones', fox: 'zorros', bear: 'oso' };
export const harmOf = (o, tick) => (o.harm ?? 0) * Math.exp(-(tick - (o.harmAt ?? tick)) / FADE);
export function addHarm(o, amt, tick) { o.harm = harmOf(o, tick) + amt; o.harmAt = tick; }
// Cuánto molesta en total, en veces de lo que se aguanta: lo que se comen o asustan, más lo que estorba el lugar donde está (in-the-way.js).
const weightOf = (o, k, tick) => harmOf(o, tick) / ENOUGH[k] + nagOf(o);
export const wayWhy = (o, k, tick) => inTheWay(o, harmOf(o, tick) / ENOUGH[k]);
const kindOf = o => (o.prog != null && o.bed != null ? 'bear' : o.sp ?? 'rabbit');   // la osera tiene cama
export const holeById = (grid, h) => (h && (h.k === 'bear' ? grid.bearDens : grid.burrows)?.find(o => o.id === h.id)) || null;

// Uno que vive en una madriguera mordió el cultivo (desde las tareas de comer y de juntar para la despensa).
export function ateCrop(w, grid, e, amt) {
  const id = w.get(e, 'Brain')?.warren;
  const o = id == null || w.has(e, 'Livestock') ? null : grid.burrows?.find(b => b.id === id);
  if (o) { const p = w.get(e, 'Position'); addHarm(o, amt, grid.tickNow ?? 0); o.ate = { x: p.x, y: p.y, at: grid.tickNow ?? 0 }; }
}
// Un oso atacó a alguien.
export function attacked(w, grid, e) {
  const id = w.get(e, 'Brain')?.osera, o = id == null ? null : grid.bearDens?.find(b => b.id === id);
  if (o && o.cave == null) addHarm(o, 0.25, grid.tickNow ?? 0);
}

// ---- lo que sabe el pueblo (cada 100 pasos) ----
export function troubleSystem(w, grid, v, tick) {
  if (tick % 100 || !v.center) return;
  const real = w.real ?? w, vid = v.id ?? 0, W = grid.w;
  if (grid.filled?.length) grid.filled = grid.filled.filter(f => tick - f.at < FILLED_DAYS * TPD && !(grid.farm[f.y * W + f.x] > 1));   // si ya araron encima, no queda marca
  const P = v.holeParty;
  // El que iba solo lo dejó por otra cosa (comer, la lluvia): que pueda ir otro. Antes nadie más podía por medio día.
  const left = P && !P.done && P.k !== 'bear' && P.k !== 'fox' && tick - P.at > 60 && !P.members.some(e => real.get(e, 'Brain')?.job?.type === 'FillDen');
  if (P && (P.done || left || tick - P.at > 1800 || !holeById(grid, P) || !P.members.some(e => real.has(e, 'Health')))) { v.holeParty = null; v.holeAt = Math.max(v.holeAt ?? 0, tick + ((P.done && P.crop) || left ? 40 : 300)); }
  const eyes = [];
  for (const e of w.query('Person', 'Position', 'Health', 'Brain')) { const b = w.get(e, 'Brain'); if (!b.asleep && !b.inside) eyes.push(w.get(e, 'Position')); }
  v.holes = [];
  if (!eyes.length) return;
  const sees = (o, r = EYES) => eyes.some(p => Math.hypot(p.x - o.x - 0.5, p.y - o.y - 0.5) < r);
  let fields = null;
  const nearField = o => { fields ??= grid.farmList.filter(i => Math.max(0, grid.terr?.[i] ?? 0) === vid); return fields.some(i => Math.hypot(i % W - o.x, ((i / W) | 0) - o.y) < NEAR_FIELD); };
  const add = (k, o) => { if (sees(o)) (o.seen ??= {})[vid] = tick; if (o.seen?.[vid] != null && weightOf(o, k, tick) >= 1) v.holes.push({ k, id: o.id, harm: Math.round(harmOf(o, tick) * 100) / 100, much: Math.round(weightOf(o, k, tick) * 100) / 100 }); };
  for (const o of grid.burrows ?? []) {
    nag(real, grid, v, o, tick, sees(o));                               // está en medio del campo, contra una casa o en un sendero
    if (o.sp === 'fox') {                                                 // el zorro que da vueltas por el corral
      const f = o.owner != null && real.has(o.owner, 'Health') ? real.get(o.owner, 'Position') : null;
      if (f && !real.get(o.owner, 'Brain')?.inDen && sees({ x: f.x - 0.5, y: f.y - 0.5 }, 9) && nearHens(real, f)) addHarm(o, 0.12, tick);
      add('fox', o);
    } else if (nagOf(o, vid) >= 1 || ((o.harm ?? 0) > 0 && nearField(o))) {
      if (o.ate && tick - o.ate.at < 100 && sees({ x: o.ate.x - 0.5, y: o.ate.y - 0.5 })) (o.seen ??= {})[vid] = tick;   // lo vieron comer y a dónde se volvió
      add(kindOf(o), o);
    }
  }
  for (const o of grid.bearDens ?? []) {
    if (o.cave != null) continue;                                       // una cueva de piedra no se tapa
    const q = o.owner != null && real.has(o.owner, 'Health') ? real.get(o.owner, 'Position') : null;
    if (q && !real.get(o.owner, 'Brain')?.asleep && Math.hypot(q.x - v.center[0], q.y - v.center[1]) < 9 && sees({ x: q.x - 0.5, y: q.y - 0.5 }, 9)) addHarm(o, 0.12, tick);
    add('bear', o);
  }
  const crop = h => +(h.k !== 'bear' && h.k !== 'fox' && holeById(grid, h)?.nag?.way === 'field' && nagOf(holeById(grid, h)) >= 1);
  v.holes.sort((a, b) => crop(b) - crop(a) || b.much - a.much);           // primero las que están en el campo
}
function nearHens(w, p) {
  for (const e of w.query('Livestock', 'Position', 'Species')) { const q = w.get(e, 'Position'); if (w.get(e, 'Species').id === 'chicken' && Math.hypot(q.x - p.x, q.y - p.y) < 5) return true; }
  return false;
}

// ---- lo que piensa cada uno ----
// Qué tan blando es con los animales: el sociable y el miedoso se apiadan más que el valiente; y algo es solo suyo.
export const pityOf = (w, e) => { const m = mindOf(w, e); return 0.35 * m.social + 0.25 * (1 - m.bold) + 0.4 * hash(e, 3, 77); };
export function viewOf(ctx, e, h, o, tick) {
  const { w, grid } = ctx, b = w.get(e, 'Brain'), m = mindOf(w, e), v = ctx.village, was = b.hole;
  if (was && was.k === h.k && was.id === h.id && tick < was.until) return was;
  const kits = o.heardKits != null && tick - o.heardKits < 1.5 * TPD, low = v?.lowFood ?? 0, harm = weightOf(o, h.k, tick), way = wayWhy(o, h.k, tick), last = h.k !== 'bear' && lastOnes(grid, o.sp);
  const anger = 0.15 + Math.min(1, harm / 4) * 0.45 + low * 0.12 + (b.task === 'farmer' && (h.k === 'rabbit' || h.k === 'mouse' || way === 'field') ? 0.1 : 0) + (h.k === 'fox' ? 0.05 : h.k === 'bear' ? 0.3 : 0);
  const pity = pityOf(w, e) * (way === 'field' ? 0.4 : 0.75) + (kits ? (way === 'field' ? 0.04 + 0.12 * pityOf(w, e) : 0.12 + 0.3 * pityOf(w, e)) : 0) + (last ? 0.25 : 0);
  const store = v?.storage != null ? w.get(v.storage, 'Inventory') : null, arms = armedOf(w, e) >= 1 || countOf(store, 'spear') > 0;
  const nerve = m.bold + (arms ? 0.2 : 0) - (h.k === 'bear' ? 0.45 : h.k === 'fox' ? 0.25 : 0);
  const why = nerve < 0 ? 'miedo' : pity > anger ? (kits ? 'crías' : last ? 'últimas' : 'pena') : way ? 'estorbo' : low && h.k === 'rabbit' ? 'hambre' : 'bronca';
  return (b.hole = { k: h.k, id: h.id, go: why === 'hambre' || why === 'bronca' || why === 'estorbo', why, way: way ?? undefined, at: tick, until: tick + 0.25 * TPD });   // lo vuelve a pensar cada tanto
}
export const needed = (w, k, members) => (k === 'bear' ? 3 : k === 'fox' ? (members.some(e => armedOf(w, e) >= 1) ? 1 : 2) : 1);

// Las ganas de ir (desde ai/utility.js).
export function fillScore(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, v = ctx.village, b = w.get(e, 'Brain'), P = v?.holeParty, hp = w.get(e, 'Health'), n = w.get(e, 'Needs');
  if (!v || (!P && !v.holes?.length) || lifeStage(w, e) === 'young' || w.has(e, 'Sick') || !w.has(e, 'Inventory')) return 0;
  if (o.FleeFire > 0 || o.Hide > 0 || o.Rescue > 0 || v.evac) return 0;
  const scared = b.fight?.quit && tick - b.fight.at < 1500, fine = hp.hp > hp.max * 0.5 && !scared;
  if (P && !P.done && P.members.includes(e)) return !fine ? 0 : P.k !== 'bear' ? (o.Flee > 0 && P.k !== 'fox' ? 0 : P.k === 'fox' ? 2.3 : 0.8) : P.go ? 2.3 : n.hunger > 0.3 && (n.thirst ?? 1) > 0.3 ? 1.3 : 0.8;
  if (!fine || o.Flee > 0 || o.Defend > 0 || n.hunger < 0.4 || (n.thirst ?? 1) < 0.35 || n.energy < 0.3 || clock.hour < 6.5 || clock.hour > 18) return 0;
  const late = clock.hour > 15;                                           // a la tarde, solo las que están en el campo: se tapan rápido y al lado de casa
  if (P) {                                                                // ya hay quien junta gente para el oso o el zorro: ¿se suma?
    const d = holeById(grid, P);
    return d && !late && !P.go && !P.done && P.members.length < P.need + 1 && !w.has(e, 'Pregnancy') && viewOf(ctx, e, P, d, tick).go ? CALL[P.k] : 0;
  }
  if (tick < (v.holeAt ?? 0)) return 0;
  const inCrop = h => holeById(grid, h)?.nag?.way === 'field' && nagOf(holeById(grid, h)) >= 1 && h.k !== 'bear' && h.k !== 'fox';
  const spared = h => (late && !inCrop(h)) || v.lowFood === 2 && !inCrop(h) && !(CROP_THIEF.has(h.k) && h.harm >= 1);   // sin comida en el almacén, las madrigueras pueden esperar; menos la de los que se les comen el campo: por eso no hay comida
  for (const h of v.holes) { if (spared(h)) continue; const d = holeById(grid, h); if (d && !(w.has(e, 'Pregnancy') && h.k === 'bear') && viewOf(ctx, e, h, d, tick).go) return CALL[h.k] * (inCrop(h) ? (v.lowFood === 2 ? 0.9 : 1.1) : wayWhy(d, h.k, tick) ? Math.min(0.8, 0.55 + nagOf(d) * 0.1) : 1) + Math.min(0.1, h.harm / ENOUGH[h.k] * 0.02); }   // por estorbo no deja lo que estaba haciendo; cuanto más tiempo lleva ahí, más ganas
  return 0;
}
export function newParty(ctx, e) {
  const { w, grid, tick } = ctx, v = ctx.village;
  for (const h of v?.holes ?? []) {
    const o = holeById(grid, h);
    if (o && viewOf(ctx, e, h, o, tick).go) return (v.holeParty = { k: h.k, id: h.id, by: e, members: [e], need: needed(w, h.k, [e]), at: tick, go: false, done: false });
  }
  return null;
}
export const wantsHoe = (w, e, store) => !w.has(e, 'Hoe') && hoesIn(store) > 0;

// Para la ficha de la madriguera: por qué la miran mal.
export function troubleText(o, tick) {
  const h = harmOf(o, tick);
  if (h < 0.08 && nagOf(o) < 0.4 && o.heardKits == null) return '';
  const k = o.sp;
  const bits = [];
  if (nagOf(o) >= 0.4) bits.push(`estorba ${placeText(o.nag.way)}${nagOf(o) >= 1 ? ': hay aldeanos que la quieren tapar' : ''}`);
  if (h >= 0.08) bits.push(k === 'fox' ? 'el zorro anda rondando a las gallinas del corral' : k === 'rabbit' || k === 'mouse' ? `los de acá comen del campo del pueblo${h >= ENOUGH[k] ? ': los aldeanos ya la miran mal' : ''}` : `el oso anda cerca de la gente${h >= ENOUGH.bear ? ': los aldeanos quieren echarlo' : ''}`);
  if (o.heardKits != null && tick - o.heardKits < 1.5 * TPD) bits.push('alguien oyó crías adentro');
  return `<p class="why">${bits.join('; ').replace(/^./, c => c.toUpperCase())}.</p>`;
}

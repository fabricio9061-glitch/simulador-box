// Orcas: una familia que caza junta. Cómo son las de verdad, y qué se tomó de ahí:
// · Viven toda la vida con su madre. La familia la guía la más vieja, que es la que más sabe; los machos son más grandes y tienen la aleta del
//   lomo altísima. Machos y hembras de la misma familia no se cruzan: el padre siempre es de otra que pasaba. La panza dura casi un año y medio.
// · Respiran aire y suben todas a la vez. Duermen en fila, una al lado de la otra, nadando despacito.
// · Comen peces (de un coletazo dejan mareados a varios), pingüinos y focas, y a veces un tiburón. Lo grande lo reparten entre todas.
// · A la foca que está arriba de un iceberg la bajan entre todas: una saca la cabeza parada para mirar, llama a las otras, se ponen en fila y
//   nadan juntas y rápido hacia el hielo. La ola que levantan lo sacude y lo barre. Hacen falta unas cuatro olas para que salga bien, y muchas
//   veces la foca se vuelve a trepar y la dejan.
// La ola: cs.wash = { bg (iceberg), c (la foca), who (las que están), st, at, n (olas), dx, dy, wave }. No se guarda: al cargar, la piensan de nuevo.
import { canMilk, milk } from './reserves.js';
import { writheStep } from './mutagen-sick.js?v=914';
import { swimBlow, swimAim } from './swim-blows.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=914';
import { burst } from '../core/fx.js';
import { FISH_ID } from '../data/foodweb.js';
import { fed } from './vitals.js';
import { onBirth, labor, laborStep, bornStep } from './critter-birth.js';
import { die, attacked } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { letsGo } from '../ai/growing.js';
import { podKeen, orcaMate } from '../ai/sea-mind.js';
import { favourite, fond, FOND } from '../ai/kith.js';
import { breedBlockC } from '../ai/vitality.js';
import { ate, taste, KG } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { logTo } from './steer.js';
import { seaOf, farAt } from './plankton.js';
import { seaWetAt, openSpot, edgeOf, tileI } from './sea.js';
import { seaWay } from './whales.js';
import { coldShore, seaAt } from './cold-shore.js';
import { bergAt, bergById, radius, rim, hitBerg, depthIn, ICE_KINDS } from './icebergs.js?v=914';
import { sealScare, isPup } from './seals.js';
import { leopardScare } from './leopards.js';
import { seaOtterScare } from './sea-otters.js';
import { penguinScare } from './penguins.js';
import { frenzyStep } from './frenzy.js';
import { awayStep } from './sea-giant.js';
import { heedStep } from './heed-small.js?v=914';
import { arrivedAt } from './whisper.js?v=914';
import { calmOf, FED } from './mad.js';

const DAY = TICKS_PER_DAY, CARRY = 1.4 * YEAR, GROWN = 5 * YEAR;
const CRUISE = 0.03, CHASE = 0.07, RUSH = 0.085;
const ODDS = { seal: 0.34, leopard: 0.16, seaotter: 0.24, penguin: 0.3, shark: 0.3, fish: 0.75 }, FILL = 70;   // cuántos kilos llenan a una
const FISH = new Set(['sardina', 'caballa', 'lisa', 'mero', 'pezloro', 'lenguado']);
export const newOrca = (sex, x, y, rng, extra = {}) => (being({ k: 'orca', x, y, z: 0, dp: 0.3, air: 0.6 + rng() * 0.4, s: 'swim', t: 0, sex, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, tx: x, ty: y, ph: rng() * 6, sz: 1, slim: true, ...extra }));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const wetOk = grid => (x, y) => seaWetAt(grid, x, y);
const tallyE = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
export const orcasOf = (list, pod) => list.filter(c => c.k === 'orca' && !c.gone && (pod == null || c.pod === pod));
// La que guía: la hembra grande más vieja (si no queda ninguna, el más viejo).
export function guide(pod) {
  const old = l => l.reduce((b, c) => (!b || (c.born ?? 0) < (b.born ?? 0) ? c : b), null);
  return old(pod.filter(c => c.sex === 'F' && !c.young && c.s !== 'beached')) ?? old(pod.filter(c => !c.young && c.s !== 'beached')) ?? old(pod);
}
// Un paso nadando. Si por ahí hay tierra, dobla hacia donde el agua es más abierta en vez de treparse a la playa.
function glide(grid, o, tx, ty, v, R) {
  const x0 = o.x, y0 = o.y, r = logTo(o, tx, ty, v, R, wetOk(grid));
  if (seaWetAt(grid, o.x, o.y)) return r;
  let best = null, bs = -1e9;
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a); if (!seaWetAt(grid, x0 + dx * 0.3, y0 + dy * 0.3) || !seaWetAt(grid, x0 + dx, y0 + dy)) continue;
    const s = farAt(grid, x0 + dx * 1.5, y0 + dy * 1.5) + (dx * (o.hx ?? 1) + dy * (o.hy ?? 0)) * 0.8; if (s > bs) { bs = s; best = [dx, dy]; }
  }
  o.x = x0; o.y = y0; o.sv = v * 0.5; if (!best) return false;
  o.hx = best[0]; o.hy = best[1]; if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1; o.x += o.hx * v * 0.5; o.y += o.hy * v * 0.5; o.wpAt = -1e9;
  return false;
}
// Nada hacia (tx, ty) rodeando la tierra. true: llegó.
function go(grid, o, tx, ty, v, tick, R = v > 0.05 ? 0.7 : 1.4) {
  const [wx, wy] = seaWay(grid, o, tx, ty, tick), r = glide(grid, o, wx, wy, v, R * (o.young ? 0.5 : 1));
  if (r && Math.hypot(tx - o.x, ty - o.y) > 1.2) { o.wpAt = -1e9; return false; }
  return r;
}
const near = (grid, rng, x, y, r) => openSpot(grid, rng, 2, [x, y], r);

onBirth('orca', (grid, rng, f, tick) => {
  const k = newOrca(rng() < 0.5 ? 'M' : 'F', f.x - f.hx * 0.8, f.y - f.hy * 0.8, rng, { young: true, mom: f, pod: f.pod, L: f.L, born: tick, sz: 0.45, vf: 0.8, air: 0.28, dp: f.dp ?? 0.2, par: f._par ?? [mind(f), { mi: Array.from({ length: 5 }, () => Math.round(rng() * 100) / 100), gen: f.gen ?? 0 }] });
  grid.critters.push(k); return k;
}, (grid, rng, f, tick, env) => env.news?.('Nació una orca: toda la familia la cuida'));

// ---- cada paso, toda la familia ----
export function orcaTick(w, grid, rng, list, tick, env) {
  const all = []; for (const c of list) if (c.k === 'orca' && !c.gone && !c.aloft && !c.away) all.push(c);
  if (!all.length) { env.cs.wash = null; return; }
  const pods = new Map(); for (const c of all) { if (!pods.has(c.pod)) pods.set(c.pod, []); pods.get(c.pod).push(c); }
  if (env.cs.wash) washTick(grid, rng, tick, env);
  for (const pod of pods.values()) { const lead = guide(pod); for (const o of pod) if (!o.gone && !bornStep(o, tick)) { if (o.tox && writheStep(o, tick)) { breathe(o, lead, tick); continue; } if (o.mad && frenzyStep(w, grid, rng, o, tick)) { breathe(o, lead, tick); continue; } if (o.whisp && heedStep(grid, rng, o, tick, (q, t) => arrivedAt(w, { c: q }, t, true))) { breathe(o, lead, tick); continue; } if (o.aw && awayStep(grid, o, tick)) { breathe(o, lead, tick); continue; } laborStep(grid, rng, o, tick, env); step(w, grid, rng, o, lead, pod, tick, env); } }
  apart(grid, all, tick);
}
// Nadan cerca, pero nunca una encima de la otra: la que quedó pegada se corre de costado, de a poco. (La cría sí va pegada a su madre.)
function apart(grid, all, now) {
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]; if (a.gone || b.gone || a.s === 'beached' || b.s === 'beached' || a.z > 0.1 || b.z > 0.1) continue;
    const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 2.4 || Math.abs(dy) > 2.4) continue;
    const kin = a.mom === b || b.mom === a || fond(a, b.e, now) > FOND, k = (a.sz + b.sz) / 2 * (kin ? 0.8 : 1), hx = a.hx ?? 1, hy = a.hy ?? 0, along = (dx * hx + dy * hy) / (2 * k), side = -dx * hy + dy * hx, q = Math.hypot(along, side / (0.95 * k));
    if (q >= 1) continue;
    const sd = Math.abs(side) < 0.02 ? ((a.e ?? 0) < (b.e ?? 1) ? 1 : -1) : Math.sign(side), v = (1 - q) * 0.045 * sd;
    for (const [o, m] of [[a, -v], [b, v]]) { const x = o.x - hy * m, y = o.y + hx * m; if (seaWetAt(grid, x, y)) { o.x = x; o.y = y; } }
  }
}
// Quién nada al lado de quién: van en dos filas, y cada una se pone atrás de su amiga si la tiene (ai/kith.js). Se piensa de nuevo cada tanto.
const ROWS = new WeakMap();
function rows(pod, lead, tick) {
  const R = ROWS.get(lead), free = pod.filter(c => c !== lead && !(c.young && c.mom)); if (R && tick >= R.at && tick - R.at < 600 && R.L.length === free.length && free.every(c => R.L.includes(c))) return R.L;
  const L = []; while (free.length) { const F = L.length > 1 ? favourite(L[L.length - 2], free, tick)?.c : null, c = F ?? free[0]; L.push(c); free.splice(free.indexOf(c), 1); }
  ROWS.set(lead, { at: tick, L }); return L;
}
function breathe(o, lead, tick) {
  if (o.dp > 0.15) o.air = Math.max(0, o.air - 1 / (o.young ? 520 : 900)); else o.air = Math.min(1, o.air + 0.008);
  if (o.air < 0.3) o.up = 1; else if (o.air > 0.96) o.up = 0;
  if (o.air <= 0) o.vh = Math.max(0, (o.vh ?? 1) - 0.004);
  const up = o.up || (lead !== o && lead.up && gap(o, lead) < 8 && o.air < 0.9), want = up || o.s === 'rest' ? 0 : o.s === 'dive' ? 0.6 : o.s === 'hunt' ? 0.16 : 0.32;
  o.dp += (want - o.dp) * 0.03;
  if (o.dp < 0.07 && o.air < 0.92 && tick - (o.spout ?? 0) > 75) o.spout = tick;
}
function step(w, grid, rng, o, lead, pod, tick, env) {
  if (o.s === 'beached') { beached(grid, rng, o, tick); return; }
  if (!seaWetAt(grid, o.x, o.y)) { o.s = 'beached'; o.out = 0; o.z = 0; o.prey = null; return; }
  o.L = seaOf(grid).L.id;
  if (o.s === 'spy') { o.dp += (0 - o.dp) * 0.08; o.jp = Math.min(1, (o.jp ?? 0) + 1 / 170); if (o.jp >= 1) { o.jp = 0; o.s = o.wash ? 'wash' : 'swim'; o.t = 0; } return; }
  if (o.s === 'breach') { breach(grid, o); return; }
  breathe(o, lead, tick);
  if (o.s === 'slap') { if (--o.t <= 0) o.s = 'swim'; return; }
  if (o.s === 'wash') { if (!env.cs.wash?.who.includes(o)) { o.wash = false; o.s = 'swim'; o.t = 0; } return; }
  const mom = o.young && o.mom && !o.mom.gone ? o.mom : null;
  if (mom) { calf(grid, rng, o, mom, tick); return; }
  if (o.s === 'hunt') { hunt(w, grid, rng, o, lead, pod, tick, env); return; }
  if (o === lead) { guideStep(grid, rng, o, pod, tick, env); return; }
  // las demás: al lado de la que guía, cada una en su lugar
  if (lead.s === 'beached') { if (go(grid, o, o.tx, o.ty, CRUISE, tick) || --o.t <= 0) { const p = near(grid, rng, lead.x, lead.y, 5); if (p) [o.tx, o.ty] = p; o.t = 200; } return; }
  const mates = rows(pod, lead, tick), i = mates.indexOf(o), pal = i > 1 && fond(o, mates[i - 2].e, tick) > FOND, sd = i % 2 ? 1 : -1, n = (i >> 1) + 1, wide = n * 1.15 - (pal ? 0.3 : 0), resting = lead.s === 'rest';
  o.s = resting ? 'rest' : 'swim';
  const back = resting ? 0 : 0.7 * n, x = lead.x - lead.hx * back - lead.hy * sd * wide, y = lead.y - lead.hy * back + lead.hx * sd * wide, d = Math.hypot(x - o.x, y - o.y);
  const v = Math.min(0.062, (lead.sv ?? CRUISE) + Math.max(0, d - 0.35) * 0.02);
  if (seaWetAt(grid, x, y) && d < 9) glide(grid, o, d < 0.7 ? x + lead.hx : x, d < 0.7 ? y + lead.hy : y, d < 0.7 ? (lead.sv ?? CRUISE) * (0.8 + d * 0.4) : v, 0.9); else go(grid, o, lead.x - lead.hx, lead.y - lead.hy, v, tick);
  if ((tick + (o.e ?? 0) * 7) % 50) return;
  if (tick % 400 === 0) decide(o, tick, rng, { can: ['Hunt', 'Rest', 'Social', 'Play'], prey: 0.4, night: env.night, alone: Math.min(1, d / 10) });
  if (!resting && (o.vf ?? 1) < 0.72 && d < 12) { const p = target(grid, o, (o.vf ?? 1) < 0.4 ? 18 : 10, env, false); if (p) chase(o, p, 260); }
  else if (!resting && d < 2 && rng() < (o.sz < 0.8 ? 0.02 : 0.006)) { o.s = 'breach'; o.jp = 0; }
}
function guideStep(grid, rng, o, pod, tick, env) {
  if (o.s === 'rest') { go(grid, o, o.x + o.hx * 4, o.y + o.hy * 4, 0.008, tick); if (--o.t <= 0 || ((o.vf ?? 1) < 0.3 && (o.ve ?? 1) > 0.3)) { o.s = 'swim'; o.t = 0; } return; }
  o.s = 'swim';
  const slow = pod.some(c => c !== o && c.s === 'swim' && gap(c, o) > 6 && gap(c, o) < 25) ? 0.6 : 1;   // espera a las que se atrasaron
  if (!go(grid, o, o.tx, o.ty, CRUISE * slow, tick) && --o.t > 0) { if (tick % 60 || (o.vf ?? 1) > 0.75) return; }
  const thin = Math.min(...pod.map(c => c.vf ?? 1)), prey = thin < 0.8 ? target(grid, o, thin < 0.4 ? 26 : 16, env, true) : null;
  const keen = thin > 0.5 && tick > (o.metAt ?? 0) ? podKeen(pod, tick, env.year) : null;   // alguna de la familia anda con ganas de encontrar a uno de afuera
  const want = decide(o, tick, rng, { can: ['Hunt', 'Rest', 'Explore', 'Play', ...(keen ? ['Social'] : [])], prey: prey ? 1 : 0.5, huntBelow: 0.85, night: env.night, add: { Hunt: thin < 0.6 ? (0.7 - thin) * 0.9 : 0, Rest: -0.02 }, extra: { Play: 0.1 + (o.mi?.[4] ?? 0.5) * 0.12, ...(keen ? { Social: 0.34 + (o.mi?.[3] ?? 0.5) * 0.25 } : {}) } });
  if (want === 'Hunt' && prey) {
    if (prey.berg) { callWash(grid, o, prey.c, prey.berg, pod, tick, env.cs); return; }
    chase(o, prey, 300); return;
  }
  if (want === 'Rest') { o.s = 'rest'; o.t = 500 + Math.floor(rng() * 700); return; }
  if (want === 'Play' && rng() < 0.6) { o.jp = 0; const r = rng(); o.s = r < 0.4 ? 'spy' : r < 0.75 ? 'breach' : 'slap'; o.t = 90; return; }
  o.t = 420 + Math.floor(rng() * 300);
  let p = null;
  if (want === 'Social' && keen) p = seekOthers(grid, rng, o, keen, tick, env);
  if (want === 'Hunt') { const f = scout(grid, rng, o); if (f) p = near(grid, rng, f.x, f.y, 4); }        // las oye de lejos: va para donde hay
  p ??= near(grid, rng, o.x + o.hx * 9, o.y + o.hy * 9, 9) ?? openSpot(grid, rng, 4);
  if (p) [o.tx, o.ty] = p;
}
// Va hacia otra familia, si la oye; si no, mar afuera, donde pasan las que andan de viaje. Ahí ella puede encontrarse con uno de otra familia o no.
function seekOthers(grid, rng, o, f, tick, env) {
  let other = null, bd = 1e9;
  for (const c of grid.critters) if (c.k === 'orca' && !c.gone && c.pod !== o.pod && !c.young) { const d = gap(c, o); if (d < bd) { bd = d; other = c; } }
  if (other) {
    if (bd > 9) return near(grid, rng, other.x, other.y, 5);
    const m = orcaMate(grid, f, tick); o.metAt = tick + 0.4 * DAY;
    if (m) conceive(grid, f, tick, env, m);
    return null;
  }
  const e = edgeOf(grid, o.x, o.y); if (!e) return null;
  if (Math.hypot(e[0] - o.x, e[1] - o.y) > 7) return near(grid, rng, e[0], e[1], 4) ?? e;
  o.metAt = tick + (0.6 + rng() * 0.8) * DAY;                            // escucharon un buen rato; si no pasó nadie, otro día
  if (rng() < 0.4) conceive(grid, f, tick, env, null);
  return null;
}
function conceive(grid, f, tick, env, m) { f.preg = tick; f.bredYear = env.year; if (m) f._par = [mind(f), mind(m)]; tallyE(grid, 'orcaPareja'); }
// De lejos: a dónde vale la pena ir. Donde pescaron la última vez, o la costa fría, o un cardumen.
function scout(grid, rng, o) {
  let best = null, bs = -1e9;
  for (const c of grid.critters) {
    if (c.gone || (c.k !== 'pfish' && c.k !== 'seal' && c.k !== 'seaotter' && c.k !== 'penguin') || rng() > (c.k === 'pfish' ? 0.2 : 0.5) || !seaWetAt(grid, c.x, c.y)) continue;
    if (c.k === 'pfish' && !FISH.has(FISH_ID[c.sp])) continue;
    const s = (c.k === 'pfish' ? 0 : c.k === 'seaotter' ? 3 : 9) * taste(o, c.k === 'pfish' ? FISH_ID[c.sp] : c.k) - gap(c, o) * 0.5 + rng() * 14; if (s > bs) { bs = s; best = c; }
  }
  return best;
}
const plenty = (grid, k, n) => { let m = 0; for (const c of onesOf(grid, k)) if (c.k === k && !c.gone && ++m >= n) return true; return false; };
// La presa que más conviene. ice: también la foca de un iceberg (para la ola hace falta la familia).
function target(grid, o, r, env, ice) {
  if (calmOf(o, env.tick) && (o.vf ?? 1) >= FED) return null;            // en paz: solo por hambre
  const cs = env.cs, tick = env.tick, many = { seal: plenty(grid, 'seal', 4), leopard: plenty(grid, 'leopard', 3), seaotter: plenty(grid, 'seaotter', 5), penguin: plenty(grid, 'penguin', 5), shark: plenty(grid, 'shark', 3) };
  let best = null, bd = r;
  for (const c of grid.critters) {
    if (c.gone || c.aloft || c.s === 'belly' || Math.abs(c.x - o.x) > r || Math.abs(c.y - o.y) > r) continue;
    const id = c.k === 'pfish' ? FISH_ID[c.sp ?? 0] : c.k, fish = c.k === 'pfish'; let berg = null;
    if (fish ? !FISH.has(id) || (c.sz ?? 1) < 0.4 : !many[id]) continue;     // si quedan pocas, no las encuentra: se van a pescar
    if (!fish && !c.under && !seaAt(grid, c.x, c.y)) { berg = ice && c.k === 'seal' && !isPup(c, tick) && !cs.wash && tick > (cs.washNo ?? 0) ? bergAt(grid, c.x, c.y) : null; if (!berg) continue; }
    else if (!seaWetAt(grid, c.x, c.y)) continue;
    const meal = fish ? 0.7 : c.k === 'shark' ? 0.55 : c.k === 'seal' ? 2.6 : c.k === 'leopard' ? 1.1 : c.k === 'seaotter' ? 0.8 : 1.5, d = gap(c, o) / Math.max(0.1, taste(o, id) * meal * (0.6 + huntSkill(o, fish ? 'fish' : id, ODDS[fish ? 'fish' : id]))) * (berg ? 0.45 : 1);
    if (d < bd) { bd = d; best = { c, id, berg }; }
  }
  return best;
}
function chase(o, p, t) { o.prey = { c: p.c, id: p.id }; o.s = 'hunt'; o.t = t; o.cool = 0; }
function quit(o) { o.prey = null; o.s = o.wash ? 'wash' : 'swim'; o.t = 0; }
function hunt(w, grid, rng, o, lead, pod, tick, env) {
  const c = o.prey?.c, id = o.prey?.id;
  if (!c || c.gone || --o.t <= 0) { if (c && !c.gone) { learnHunt(o, c.k === 'pfish' ? 'fish' : id, false); ate(o, id, false); } quit(o); return; }
  const fish = c.k === 'pfish';
  if (!fish && !c.under && !seaAt(grid, c.x, c.y)) {                                  // se trepó: si es un iceberg y están todas, la ola
    const b = c.k === 'seal' && !o.wash ? bergAt(grid, c.x, c.y) : null, pw = env.cs.wash; quit(o);
    if (b && !pw && tick > (env.cs.washNo ?? 0) && (lead.vf ?? 1) < 0.9) callWash(grid, o, c, b, pod, tick, env.cs);
    return;
  }
  const d = gap(c, o);
  if (!fish && tick % 40 === 0) for (const m of pod) if (m !== o && !m.young && m.s === 'swim' && (m.vf ?? 1) < 0.92 && gap(m, o) < 12 && rng() < 0.6) chase(m, { c, id }, o.t);   // la ayudan
  go(grid, o, c.x + (c.hx ?? 0) * Math.min(1.5, d * 0.3), c.y + (c.hy ?? 0) * Math.min(1.5, d * 0.3), (d < 9 ? CHASE : 0.05) * (fish ? 0.85 : 1), tick);
  if (d < 2 * Math.max(0.6, o.sz) && !fish && tick >= (o.cool ?? 0) - 6) swimAim(o, c, c, tick);
  if (d > 1.05 * Math.max(0.6, o.sz) || tick < (o.cool ?? 0)) return;
  if (fish) { swimBlow(o, c, c, tick, 'tail'); shoal(grid, rng, o, c, tick); quit(o); return; }
  swimBlow(o, c, c, tick, null); const help = pod.filter(m => m !== o && m.prey?.c === c && gap(m, c) < 3).length, odds = ODDS[id] * (0.65 + huntSkill(o, id, 0.4) * 0.8) + help * 0.07;
  o.cool = tick + 32; env.splash?.(c.x, c.y, true); burst(c.x, c.y, 'splash');
  if (rng() < odds) { feast(grid, o, c, id, pod, tick); return; }
  attacked(c, o.x, o.y, tick, 'orca');
  if (c.k === 'seal') sealScare(grid, rng, c, { x: o.x, y: o.y, k: 'orca' }, tick); else if (c.k === 'leopard') leopardScare(grid, rng, c, { x: o.x, y: o.y, k: 'orca' }, tick); else if (c.k === 'seaotter') seaOtterScare(grid, rng, c, { x: o.x, y: o.y, k: 'orca' }, tick); else if (c.k === 'penguin') penguinScare(grid, rng, c, { x: o.x, y: o.y, k: 'orca' }, tick);
}
// Al cardumen: un coletazo, y se come a los que quedan mareados.
function shoal(grid, rng, o, f, tick) {
  if (rng() > ODDS.fish) { f.s = 'flee'; learnHunt(o, 'fish', false); return; }
  let n = 0;
  for (const g of [f, ...onesOf(grid, 'pfish').filter(g => g !== f && g.k === 'pfish' && !g.gone && FISH.has(FISH_ID[g.sp]) && gap(g, f) < 1)]) {
    if (n >= 3) break; n++;
    const id = FISH_ID[g.sp]; die(g, 'orca'); fed(o, 0.07 + (KG[id] ?? 0.3) / FILL); ate(o, id, true, 0.15);
  }
  learnHunt(o, 'fish', true); burst(f.x, f.y, 'splash'); o.fedAt = tick;
}
// Lo grande se reparte: come toda la familia que está cerca.
function feast(grid, o, c, id, pod, tick) {
  const at = { x: c.x, y: c.y }, kg = (KG[id] ?? 50) * (c.sz ?? 1); die(c, 'orca'); learnHunt(o, id, true); tallyE(grid, `orca_${id}`);
  const who = pod.filter(m => !m.gone && m.s !== 'beached' && Math.hypot(m.x - at.x, m.y - at.y) < 14).sort((a, b) => (a.vf ?? 1) - (b.vf ?? 1)), part = Math.min(0.5, Math.max(0.05, kg * 1.6 / FILL / who.length));
  for (const m of who) { fed(m, part); ate(m, id, true, part); m.fedAt = tick; if (m.prey?.c === c) { learnHunt(m, id, true); quit(m); } }
  quit(o);
}
function calf(grid, rng, o, mom, tick) {
  if (mom.s === 'rest' || mom.s === 'swim') o.s = 'swim';
  const sd = (o.e ?? 1) % 2 ? 1 : -1, x = mom.x - mom.hx * 0.5 - mom.hy * sd * 0.75, y = mom.y - mom.hy * 0.5 + mom.hx * sd * 0.75, d = Math.hypot(x - o.x, y - o.y);
  if (d < 5) glide(grid, o, d < 0.5 ? x + mom.hx * 0.6 : x, d < 0.5 ? y + mom.hy * 0.6 : y, d < 0.5 ? (mom.sv ?? CRUISE) * (0.7 + d) : Math.min(0.085, (mom.sv ?? CRUISE) + d * 0.02), 0.5); else go(grid, o, mom.x, mom.y, 0.075, tick);
  if (tick % 20 === 0 && d < 2 && (o.vf ?? 1) < 0.9 && canMilk(mom, 0.2)) { fed(o, 0.03); milk(mom, 0.004); }   // mama
  if (d < 1.5 && mom.s === 'swim' && rng() < 0.0005) { o.s = 'breach'; o.jp = 0; }
}
function breach(grid, o) {
  o.jp = (o.jp ?? 0) + 1 / 62; o.dp = Math.max(0, o.dp - 0.04);
  if (o.jp < 0.3) { glide(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, 0.045, 1); return; }
  const p = (o.jp - 0.3) / 0.7; o.z = Math.sin(Math.min(1, p) * Math.PI) * 1.25 * o.sz;
  glide(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, 0.03, 1.4);
  if (p >= 1) { o.z = 0; o.jp = 0; o.s = 'swim'; o.t = 0; grid.critters.push(being({ k: 'ring', x: o.x, y: o.y, z: 0, t: 0, life: 38, big: true })); burst(o.x, o.y, 'splash'); }
}
// Fuera del mar: queda varada, coletea hacia el agua si la tiene cerca y, si no llega, se muere.
function beached(grid, rng, o, tick) {
  if (seaWetAt(grid, o.x, o.y)) { o.s = 'swim'; o.t = 0; o.out = 0; burst(o.x, o.y, 'splash'); return; }
  o.dp = 0; o.z = 0; o.out = (o.out ?? 0) + 1; o.fresh = !!grid.lakeWet?.[tileI(grid, o.x, o.y)];
  o.vh = Math.min(o.vh ?? 1, Math.max(0, 1 - o.out / (o.fresh ? 2600 : 1500)));
  if (o.vh <= 0) { die(o, o.fresh ? 'agua dulce' : 'fuera del agua'); return; }
  if (o.out % 36) return;
  let best = null, bd = 4.5;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.hypot(dx, dy); if (d < bd && seaWetAt(grid, o.x + dx, o.y + dy)) { bd = d; best = [dx, dy]; } }
  const a = best ? Math.atan2(best[1], best[0]) : rng() * 6.28, d = best ? 0.22 : 0.05; o.x += Math.cos(a) * d; o.y += Math.sin(a) * d; if (Math.abs(Math.cos(a)) > 0.2) o.face = o.hx = Math.cos(a) > 0 ? 1 : -1; o.hy = 0;
}

// ---------------------------------------------------------------- la ola
function callWash(grid, o, c, b, pod, tick, cs) {
  const who = pod.filter(m => !(m.young && m.mom) && !m.gone && m.s !== 'beached' && gap(m, o) < 18).slice(0, 7);
  if (who.length < 2) { cs.washNo = tick + 900; return; }                // sola no puede
  for (const m of who) { m.wash = true; m.s = 'wash'; m.prey = null; m.jp = 0; }
  cs.wash = { bg: b.id, c, who, by: o, st: 'look', at: tick, n: 0, dx: 1, dy: 0, wave: null };
}
function endWash(cs, tick, wait) {
  for (const m of cs.wash?.who ?? []) { m.wash = false; if (m.s === 'wash') { m.s = 'swim'; m.t = 0; } }
  cs.wash = null; cs.washNo = tick + wait;
}
// Desde dónde vienen: un lado con agua abierta para tomar carrera, y agua del otro lado para seguir de largo.
function side(grid, rng, b, R) {
  let best = null, bs = -1;
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2 + rng() * 0.4, dx = Math.cos(a), dy = Math.sin(a); let s = rng() * 3;
    for (let d = -R - 6; d <= R + 3; d += 1) { if (Math.abs(d) < R) continue; const f = farAt(grid, b.x + dx * d, b.y + dy * d); if (!seaWetAt(grid, b.x + dx * d, b.y + dy * d) || f < 2) { s = -9; break; } s += Math.min(4, f) * 0.1; }
    if (s > bs) { bs = s; best = [dx, dy]; }
  }
  return best;
}
function washTick(grid, rng, tick, env) {
  const cs = env.cs, W = cs.wash, b = bergById(grid, W.bg), c = W.c;
  W.who = W.who.filter(m => !m.gone && !m.aloft && m.s !== 'beached' && m.wash);
  if (!b || !W.who.length || W.who.length < 2) { endWash(cs, tick, 900); return; }
  const R = radius(b), n = W.who.length, move = (m, x, y, v) => { if (m.s === 'wash') go(grid, m, x, y, v, tick); }, slot = i => (i - (n - 1) / 2) * 1.05, up = !c.gone && depthIn(b, c.x, c.y) <= 1.1;
  if (W.wave) { W.wave.x += W.dx * 0.085; W.wave.y += W.dy * 0.085; if ((W.wave.x - b.x) * W.dx + (W.wave.y - b.y) * W.dy > R + 1.6) W.wave = null; }
  if (c.gone) { env.news?.('Las orcas levantaron una ola entre todas y bajaron a una foca de su iceberg'); endWash(cs, tick, 1.2 * DAY); return; }
  if (W.st !== 'catch' && !up) {                                         // se tiró o se cayó sola: a buscarla
    if (seaAt(grid, c.x, c.y)) { W.st = 'catch'; W.at = tick; for (const m of W.who) chase(m, { c, id: 'seal' }, 260); } else { endWash(cs, tick, 1500); return; }
  }
  if (W.st === 'look') {                                                 // una se asoma parada al lado del hielo y mira quién hay
    const o = W.who.includes(W.by) ? W.by : (W.by = W.who[0]), a = Math.atan2(o.y - b.y, o.x - b.x), x = b.x + Math.cos(a) * (R + 1.5), y = b.y + Math.sin(a) * (R * b.q + 1.4);
    W.who.forEach((m, i) => { if (m !== o) move(m, b.x + Math.cos(a + (i - n / 2) * 0.5) * (R + 3.6), b.y + Math.sin(a + (i - n / 2) * 0.5) * (R + 3.2), 0.035); });
    if (o.s === 'wash' && !W.saw) { move(o, x, y, 0.04); if (Math.hypot(o.x - x, o.y - y) < 0.9 || tick - W.at > 500) { W.saw = tick; o.s = 'spy'; o.jp = 0; o.air = Math.max(o.air, 0.5); if (Math.abs(b.x - o.x) > 0.3) o.face = o.hx = b.x > o.x ? 1 : -1; o.hy = 0; o.called = tick; tallyE(grid, 'orcaAsoma'); } }
    else if (W.saw && tick - W.saw > 190) { const s = side(grid, rng, b, R); if (!s) { endWash(cs, tick, 2400); return; } [W.dx, W.dy] = s; W.st = 'line'; W.at = tick; }
    return;
  }
  if (W.st === 'line') {                                                 // en fila, una al lado de la otra
    let ok = 0;
    W.who.forEach((m, i) => { const x = b.x - W.dx * (R + 5.2) - W.dy * slot(i), y = b.y - W.dy * (R + 5.2) + W.dx * slot(i); move(m, x, y, 0.05); if (Math.hypot(m.x - x, m.y - y) < 1) ok++; m.up = m.air < 0.9 ? 1 : m.up; });
    if (ok === n || tick - W.at > 520) { W.st = 'rush'; W.at = tick; W.v = 0.03; W.hit = false; W.n++; }
    return;
  }
  if (W.st === 'rush') {                                                 // todas juntas hacia el hielo, cada vez más rápido
    W.v = Math.min(RUSH, W.v + 0.0011); let front = -99;
    W.who.forEach((m, i) => { const p = (m.x - b.x) * W.dx + (m.y - b.y) * W.dy; if (Math.abs((m.x - b.x) * -W.dy + (m.y - b.y) * W.dx - slot(i)) < 2.5) front = Math.max(front, p); m.up = 0; if (p > -R - 1.4) m.dp = Math.min(0.65, m.dp + 0.035); move(m, b.x + W.dx * (R + 5) - W.dy * slot(i), b.y + W.dy * (R + 5) + W.dx * slot(i), W.v); });
    if (!W.hit && front > -R - 4 && front > -90) W.wave = { x: b.x + W.dx * Math.max(front + 0.9, -R - 3), y: b.y + W.dy * Math.max(front + 0.9, -R - 3), dx: W.dx, dy: W.dy, w: (n * 1.05 + 1.2) / 2, at: tick };
    if (!W.hit && front > -R - 0.7) { W.hit = true; sweep(grid, rng, W, b, R, n, tick, env); }
    if (tick - W.at > 210) { if (W.n >= 5) { learnHunt(W.by, 'seal', false); endWash(cs, tick, 0.8 * DAY); } else { const s = side(grid, rng, b, R); if (!s) { endWash(cs, tick, 2400); return; } [W.dx, W.dy] = s; W.st = 'line'; W.at = tick; } }
    return;
  }
  if (up && W.n < 5) { for (const m of W.who) if (m.s === 'hunt') { m.prey = null; m.s = 'wash'; } W.st = 'line'; W.at = tick; const s = side(grid, rng, b, R); if (!s) endWash(cs, tick, 2400); else [W.dx, W.dy] = s; return; }   // se volvió a trepar: otra ola
  if (up || tick - W.at > 420 || (!seaAt(grid, c.x, c.y))) { learnHunt(W.by, 'seal', false); tallyE(grid, 'orcaOlaFalla'); endWash(cs, tick, 0.8 * DAY); }
}
// La ola pasa por arriba del hielo: lo sacude, y el que está encima puede resbalar al agua del otro lado. Uno grande la aguanta mejor.
function sweep(grid, rng, W, b, R, n, tick, env) {
  hitBerg(grid, b, rng, tick, 0.03); tallyE(grid, 'orcaOla'); burst(b.x - W.dx * R, b.y - W.dy * R * b.q, 'splash'); burst(b.x, b.y, 'splash'); env.splash?.(b.x - W.dx * (R + 0.5), b.y - W.dy * (R + 0.5), true);
  for (const c of grid.critters) {
    if (!ICE_KINDS.has(c.k) || c.gone || depthIn(b, c.x, c.y) > 1.05 || c.k === 'polar') continue;   // (el oso se agarra con las garras)
    const slip = Math.max(0.08, 0.3 + (n - 2) * 0.09 + W.n * 0.06 - (R - 1.2) * 0.16) * (c === W.c ? 1 : 0.5);
    c.peril = tick;
    if (rng() > slip) { attacked(c, W.by.x, W.by.y, tick, 'orca'); continue; }
    const a = Math.atan2(W.dy / b.q, W.dx) + (rng() - 0.5) * 0.7, q = rim(b, a) + 0.7, x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q * b.q;
    if (!seaWetAt(grid, x, y)) continue;
    c.x = x; c.y = y; c.fish = null; c.safe = false; c.s = 'flee'; c.out2 = true; c.t = 75; c.tx = x + W.dx * 4; c.ty = y + W.dy * 4; c.go = null;   // aturdida por el remolino: tarda en poder volver
    if (!seaWetAt(grid, c.tx, c.ty)) { c.tx = x; c.ty = y; }
    attacked(c, W.by.x, W.by.y, tick, 'orca');
    if (c === W.c) { W.st = 'catch'; W.at = tick; for (const m of W.who) { chase(m, { c, id: 'seal' }, 260); m.cool = tick + 26 + Math.floor(rng() * 20); } }
  }
}

// ---------------------------------------------------------------- una vez por día
const mind = c => ({ e: c.e, mi: c.mi, gen: c.gen ?? 0 });
export function orcaDay(grid, rng, list, tick, env, cs) {
  if (!seaOf(grid)) return null;
  const all = orcasOf(list); let news = null;
  for (const c of all) {
    if (c.born != null) c.sz = Math.round(Math.min(1, 0.45 + (tick - c.born) / GROWN * 0.55) * 100) / 100;
    if (c.young && letsGo(c, tick, 1.5)) { c.young = false; c.mom = null; }   // ya no mama, pero sigue con la familia toda la vida
  }
  for (const f of all) {
    if (f.sex !== 'F' || f.young || f.s === 'beached') continue;
    if (f.preg != null) {
      if (tick - f.preg < CARRY || !seaWetAt(grid, f.x, f.y)) continue;
      f.preg = null; f.calved = tick; labor(f, tick);
      continue;
    }
  }
  const grown = all.filter(c => !c.young), n = s => grown.filter(c => c.sex === s).length;
  if ((n('F') < 1 || n('M') < 1 || grown.length < 3) && tick - (cs.orcaIn ?? -1e9) > 7 * DAY && seaOf(grid).L.tiles.length > 900) {
    const e = edgeOf(grid, rng() * grid.w, rng() * grid.h);
    if (e) { cs.orcaIn = tick; family(grid, rng, list, tick, cs, e, grown.length ? 2 : 4); news ??= 'Llegó una familia de orcas desde mar afuera'; }
  }
  return news;
}
function family(grid, rng, list, tick, cs, at, n) {
  const pod = cs.orcaPod = (cs.orcaPod ?? 0) + 1, L = seaOf(grid).L.id, put = (sex, years, o = {}) => { const p = near(grid, rng, at[0], at[1], 2.5) ?? at, c = newOrca(sex, p[0], p[1], rng, { pod, L, born: Math.round(tick - years * YEAR), sz: Math.min(1, 0.45 + years / 5 * 0.55), vf: 0.75 + rng() * 0.2, ...o }); list.push(c); return c; };
  if (n === 2) { put('F', 18 + rng() * 8); put('M', 16 + rng() * 8); return; }     // la abuela, el hijo grande, la hija, el nieto y la cría
  put('F', 38 + rng() * 14); put('M', 18 + rng() * 6); const f = put('F', 19 + rng() * 4, { calved: tick }); put('M', 9 + rng() * 3); put('F', 0.3, { young: true, mom: f });
}
export function initOrcas(grid, rng, list, tick, cs) {
  if (!seaOf(grid) || seaOf(grid).L.tiles.length < 900) return;
  const p = openSpot(grid, rng, 7) ?? openSpot(grid, rng, 4); if (p) family(grid, rng, list, tick, cs, p, 4);
}
export function releaseOrca(grid, x, y, rng, tick) {
  const S = seaOf(grid), cs = grid.critterState; if (!S) return 'Las orcas viven en el mar: en este mapa no hay mar';
  const px = x + 0.5, py = y + 0.5, wet = seaWetAt(grid, px, py), mate = orcasOf(grid.critters).filter(c => c.s !== 'beached' && Math.hypot(c.x - px, c.y - py) < 25)[0], sex = orcasOf(grid.critters).filter(c => c.sex === 'F' && !c.young).length <= orcasOf(grid.critters).filter(c => c.sex === 'M' && !c.young).length ? 'F' : 'M';
  const o = newOrca(sex, px, py, rng, { pod: mate?.pod ?? (cs.orcaPod = (cs.orcaPod ?? 0) + 1), L: S.L.id, born: tick - Math.floor((15 + rng() * 10) * YEAR), vf: 0.7, dp: 0 });
  if (!wet) { o.s = 'beached'; o.out = 0; } grid.critters.push(o);
  return !wet ? grid.lakeWet?.[tileI(grid, px, py)] ? 'Una orca en agua dulce: no es lo suyo, queda varada' : '¡Una orca en tierra! Queda varada: si el mar está al lado, coletea hacia el agua' : mate ? 'Una orca: se junta con la familia que anda cerca' : 'Una orca sola: caza peces, pero para bajar a una foca del hielo hacen falta varias';
}

// ---------------------------------------------------------------- la ficha
export function orcaDoing(c, W = null) {
  if (c.s === 'wash' || (c.wash && c.s === 'spy')) return c.s === 'spy' ? 'parada en el agua, con la cabeza afuera: mira a la foca que está arriba del hielo' : { look: 'rodeando un iceberg donde hay una foca', line: 'poniéndose en fila con las otras para hacer la ola', rush: 'nadando rápido con las otras: ¡levantan una ola contra el hielo!' }[W?.st] ?? 'cazando con su familia';
  if (c.s === 'hunt') return { seal: '¡persiguiendo una foca!', seaotter: '¡persiguiendo una nutria marina!', penguin: '¡persiguiendo un pingüino!', shark: '¡persiguiendo un tiburón!' }[c.prey?.id] ?? 'persiguiendo peces';
  return { swim: c.young && c.mom ? 'nadando pegada a su madre' : c.dp < 0.1 ? 'en la superficie, soplando' : 'viajando con su familia', rest: 'durmiendo en fila con las otras: nadan despacito, todas juntas', spy: 'asomando la cabeza fuera del agua, parada, para mirar', breach: '¡saltando fuera del agua!', slap: 'golpeando el agua con la cola', beached: c.fresh ? '¡varada en agua dulce!' : '¡varada fuera del agua!' }[c.s] ?? 'nadando';
}
export const orcaInfo = (grid, c) => `<strong>${c.young ? 'Cría de orca' : 'Orca'}</strong>${orcaDoing(c, grid.critterState?.wash)}${c.preg != null ? ' · Espera una cría: la panza dura casi un año y medio' : ''} · Come peces, focas y pingüinos, y a veces un tiburón. A la foca que está arriba de un iceberg la bajan entre varias, con una ola. Respira aire y vive toda la vida con su madre. ${c.sex === 'M' ? 'El macho grande tiene la aleta del lomo muy alta' : 'La familia la guía la hembra más vieja'}`;
export function orcaText(grid, o) {
  if (o.k !== 'orca') return '';
  const pod = orcasOf(grid.critters ?? [], o.pod), L = guide(pod); if (pod.length < 2) return 'Anda sola: perdió a su familia';
  return `Viaja con su familia: son ${pod.length} · ${L === o ? 'Las guía ella: es la más vieja y la que más sabe' : `Las guía ${L.sex === 'F' ? 'la hembra más vieja' : 'el más viejo'}`} · Lo grande que cazan lo comen entre todas`;
}

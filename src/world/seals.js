// Focas: pescan en el mar y salen a descansar a la costa fría. Cómo son las de verdad (la foca de Groenlandia), y qué se tomó de ahí:
// · Comen peces y krill. En el agua son rápidas; en tierra se arrastran con la panza, así que nunca se alejan de la orilla y descansan juntas,
//   con una o con otra levantando la cabeza para mirar. Salen más de noche.
// · Una cría por año, blanca. La madre le da una leche que es casi mitad grasa y a los pocos días la deja: engordó tanto que aguanta sola hasta
//   que muda el pelo, se pone gris y aprende a pescar. Ese tiempo en la orilla es el más peligroso de su vida.
// · Las cazan los osos polares, cuando salen a respirar o a descansar, y, en el agua, las orcas y los tiburones: ahí se
//   salvan trepándose a un iceberg o a la orilla, y no se tiran mientras las orcas sigan dando vueltas.
import { canMilk, fatOf, milk } from './reserves.js';
import { whoK } from '../ai/who-scares.js?v=935';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=935';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { frostTile } from './frost.js';
import { scared, notices, fleeScale, mindOfC, dozing } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { ready, letsGo, adultAt, kin, taste, snap } from '../ai/growing.js';
import { dangerAt } from '../ai/mind.js';
import { bond } from '../ai/relations.js';
import { coldShore, seaAt, canStep, amble, goTo, swimSpot, landingNear, seaBy, catchNear, chaseFish, menaces, iceNear, iceOf, refuge, lurking, hopStep, surfacing, setOut, voyage, tripLabel, spotLeopard, hidden, doubts, ENOUGH } from './cold-shore.js';
import { startFew } from './start-count.js';

const DAY = TICKS_PER_DAY;
const NURSE = 1.6 * DAY, MOLT = 3 * DAY, GROWN = 0.7 * YEAR;            // hasta cuándo mama, cuándo se pone gris y cuándo es grande
const CRAWL = 0.011, RUSH = 0.028, CRUISE = 0.034, HUNT = 0.062;
const FISHING = { v: HUNT, reach: 0.5, odds: 0.5, cause: 'foca', kg: 2.5 };
export const newSeal = (sex, x, y, rng, extra = {}) => (being({ k: 'seal', x, y, z: 0, s: 'swim', t: 0, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, sz: 1, ...extra }));
export const isPup = (c, tick) => c.k === 'seal' && c.young && tick - (c.born ?? 0) < MOLT;
export const sealRoom = grid => Math.max(4, Math.min(16, Math.round(coldShore(grid).size / 7)));
export const sealAshore = c => c.s === 'rest' || c.s === 'crawl' || c.s === 'nurse' || c.s === 'pup';

function toSea(grid, o, s = 'back') {
  const p = seaBy(grid, o.x, o.y, 4) ?? null; o.s = s;
  if (p) { o.tx = p[0]; o.ty = p[1]; return; }
  const l = landingNear(grid, Math.random, o, 99); if (l) { o.tx = l.x; o.ty = l.y; }                      // tierra adentro: a la orilla
}
function pupStep(grid, o, tick) {                                        // la cría blanca: quieta en la orilla, llamando a su madre
  if (seaAt(grid, o.x, o.y)) {                                           // se le deshizo el hielo debajo: chapotea hasta el que tenga más cerca, o hasta la orilla
    if (o.up2 == null || tick > o.up2.t) { const p = iceNear(grid, Math.random, o, 20) ?? landingNear(grid, Math.random, o, 40); o.up2 = p ? { x: p.x, y: p.y, t: tick + 400 } : { x: o.x, y: o.y, t: tick + 200 }; }
    goTo(grid, o, o.up2.x, o.up2.y, CRAWL, CRUISE * 0.6);
  } else o.up2 = null;
  const m = o.mom, age = tick - (o.born ?? tick);
  if (m && (m.gone || age > NURSE * (0.75 + Math.min(1, m.vf ?? 1) * 0.35 + mindOfC(m).social * 0.25))) o.mom = null;   // la madre se va y ya no vuelve: la flaca, antes
  o.sz = Math.min(0.62, 0.36 + age / MOLT * 0.26);
  if (m?.s === 'nurse' && !m.gone && canMilk(m, 0.2) && ((o.vf ?? 0) < 0.99 || fatOf(o) < 0.99)) { fed(o, 0.004); milk(m, 0.0006); }   // engorda con la leche, y con esa grasa aguanta sola hasta mudar el pelo
  if (age < MOLT * (0.85 + mindOfC(o).nervous * 0.3) || o.mom) return;
  toSea(grid, o); o.t = 0;                                               // mudó el pelo: al agua
}
export function sealStep(w, grid, rng, o, tick, env) {
  hopStep(grid, o, 0.22); if (surfacing(grid, o, CRUISE)) return;
  const wet = !!o.under || seaAt(grid, o.x, o.y), pup = o.s === 'pup';
  if ((tick + (o.e ?? 0)) % 10 === 0 && o.s !== 'flee' && alarm(w, grid, rng, o, tick, env, wet)) return;
  if ((tick + (o.e ?? 0)) % LIFE === 0) lifeStep(grid, o, tick, env);
  if (pup) { pupStep(grid, o, tick); return; }
  if (o.s === 'flee') {                                                  // al agua, y después un rato lejos de la orilla
    if (goTo(grid, o, o.tx, o.ty, RUSH, HUNT) || --o.t <= 0) {
      if (o.safe && !seaAt(grid, o.x, o.y)) { o.safe = false; o.s = 'rest'; o.t = 200 + Math.floor(rng() * 200); (grid.eth ??= {}).focaSalvada = (grid.eth.focaSalvada ?? 0) + (iceOf(grid, o) ? 1 : 0); return; }   // arriba: se salvó
      if (!seaAt(grid, o.x, o.y)) { if (o.t <= 0) { o.s = 'rest'; o.t = 60; } else toSea(grid, o, 'flee'); return; }
      if (!wet) burst(o.x, o.y, 'splash');
      const p = !o.out2 && swimSpot(grid, rng, o, 7, 'out'); o.out2 = true;
      if (p) { [o.tx, o.ty] = p; o.t = 200; } else { o.s = 'swim'; o.t = 0; o.out2 = false; o.dryAt = tick + 500; }
    }
    return;
  }
  if (o.s === 'back') { if (goTo(grid, o, o.tx, o.ty, CRAWL, CRUISE)) { if (seaAt(grid, o.x, o.y)) { o.s = 'swim'; o.t = 0; o.dryAt = tick + 600; burst(o.x, o.y, 'splash'); } else toSea(grid, o); } return; }
  if (o.s === 'out' || o.s === 'crawl') {                                // sale a la orilla y se arrastra hasta su lugar
    if (!wet && o.s === 'out') { o.s = 'crawl'; burst(o.x, o.y, 'splash'); }
    const r = goTo(grid, o, o.tx, o.ty, CRAWL, CRUISE);
    if (r === 'lost' || --o.t <= 0) { o.s = wet ? 'swim' : 'rest'; o.t = 60; }
    else if (r) { const kid = nursling(grid, o); o.s = kid && Math.hypot(kid.x - o.x, kid.y - o.y) < 1.4 ? 'nurse' : 'rest'; if (o.s === 'nurse') o.face = kid.x >= o.x ? 1 : -1; o.t = 700 + Math.floor(rng() * 900); }
    return;
  }
  if (o.s === 'rest' || o.s === 'nurse') {
    if (wet) { o.s = 'swim'; o.t = 0; return; }
    if (--o.t > 0) return;
    if (iceOf(grid, o) && lurking(w, grid, o, tick)) { o.t = 160; o.peril = tick; return; }     // las orcas siguen ahí abajo: ni loca se tira
    if (doubts(o, tick) && (o.young || tick - o.leoAt < 250)) { o.t = 100 + Math.floor(rng() * 120); return; }   // vio a la foca leopardo: la joven espera; la grande, un ratito
    if (dozing(o) && (o.vf ?? 1) > 0.25) { o.t = 60; return; }              // dormida no se tira al agua hasta que se le pasa el sueño
    const kid = nursling(grid, o), want = decide(o, tick, rng, { can: ['Rest', 'Sleep', 'Eat', 'Explore'], night: env.night, food: 0.6, extra: kid && (o.vf ?? 1) > 0.25 ? { Rest: 1.4 } : {} });
    if (want === 'Rest' || want === 'Sleep') { o.t = 400 + Math.floor(rng() * 500); return; }
    toSea(grid, o); return;
  }
  // en el agua
  if (!wet) { toSea(grid, o); return; }
  if (o.trip && !o.fish) { if (voyage(grid, rng, o, tick, CRUISE, true)) return; o.t = 0; }
  if (o.fish) { const r = chaseFish(grid, rng, o, FISHING, tick); if (!r) return; o.t = 0; o.up = tick + 50; }
  if (o.nap && o.nap <= tick) o.nap = dozing(o) && (o.vf ?? 1) > 0.25 ? tick + 60 : 0;
  if (o.nap) return;                                       // flotando dormida, con la nariz afuera
  if (!amble(grid, o, o.tx, o.ty, CRAWL, CRUISE, 0.06) && --o.t > 0) {
    if (tick % 50 === 0 && (o.vf ?? 1) < 0.9) hunt(grid, o, 5);
    return;
  }
  const kid = nursling(grid, o), hungry = (o.vf ?? 1) < 0.75, tired = tick > (o.dryAt ?? 0);
  if (!kid && setOut(grid, rng, o, tick, 0.02 + mindOfC(o).curious * 0.08)) return;   // a la isla de hielo, o de vuelta a la costa
  const her = !kid && (o.vf ?? 1) > 0.4 ? lady(grid, o, tick, env.year) : null;
  const want = decide(o, tick, rng, { extra: her ? { Court: 0.45 + mindOfC(o).bold * 0.25 } : {}, can: ['Eat', 'Explore', ...(her ? ['Court'] : []), ...(tired ? ['Rest', 'Sleep', 'Social'] : [])], night: env.night, food: 0.5, alone: 0.6, add: o.preg && tick - o.preg > DAY ? { Rest: 0.6 } : kid && tick - (o.fedKid ?? 0) > DAY * 0.25 ? { Rest: 0.9 } : { Rest: 0.12 } });
  if (want === 'Court') { const a = rng() * 6.283; o.tx = her.x + Math.cos(a) * 1.2; o.ty = her.y + Math.sin(a) * 0.8; if (!seaAt(grid, o.tx, o.ty)) { o.tx = her.x; o.ty = her.y; } o.t = 120; o.up = tick + 40; return; }   // da vueltas alrededor, a las burbujas
  if (want === 'Eat' && hunt(grid, o, hungry ? 16 : 9)) return;
  if (want === 'Rest' || want === 'Sleep' || want === 'Social') {
    if (haulOut(grid, rng, o, kid, tick)) return;
    const p = swimSpot(grid, rng, o, 9, 'home'); if (p) { [o.tx, o.ty] = p; o.t = 300; return; }
    o.nap = tick + 200; return;
  }
  const p = swimSpot(grid, rng, o, hungry ? 9 : 6, hungry ? 'out' : null);
  if (p) { [o.tx, o.ty] = p; o.t = 260; if (rng() < 0.3) o.up = tick + 60; } else { const q = seaBy(grid, o.x, o.y, 3); if (q) [o.tx, o.ty] = q; o.t = 60; }
}
const nursling = (grid, o) => o.sex === 'F' ? onesOf(grid, 'seal').find(c => c.k === 'seal' && c.mom === o && !c.gone) ?? null : null;
function hunt(grid, o, r) { const f = catchNear(grid, o, r); if (!f) return false; o.fish = f.c; o.t = 260; return true; }
function haulOut(grid, rng, o, kid, tick) {
  if (kid && Math.hypot(kid.x - o.x, kid.y - o.y) < 14) { const p = seaBy(grid, kid.x, kid.y, 4); if (p) { Object.assign(o, { s: 'out', tx: kid.x + (rng() < 0.5 ? -0.75 : 0.75), ty: kid.y + 0.05, t: 1500, fedKid: tick }); return true; } }
  const mates = onesOf(grid, 'seal').filter(c => c !== o && c.k === 'seal' && !c.gone && sealAshore(c));
  const like = (i, x, y) => {
    let s = -dangerAt(o, x, y, tick) * 5;
    for (const m of mates) { const d = Math.hypot(m.x - x, m.y - y); s += d < 0.9 ? -7 : d < 3.5 ? 2.2 : 0; }   // cerca de las otras, pero no encima
    return s;
  }, shore = landingNear(grid, rng, o, 13, like), ice = kid ? null : iceNear(grid, rng, o, 13, like);
  const l = ice && (!shore || Math.hypot(ice.x - o.x, ice.y - o.y) - like(0, ice.x, ice.y) < Math.hypot(shore.x - o.x, shore.y - o.y) - like(0, shore.x, shore.y) + rng() * 3) ? ice : shore;   // la orilla o un iceberg
  if (!l) return false;
  o.s = 'out'; o.tx = l.x; o.ty = l.y; o.t = 1500; return true;
}
// Mira si viene alguien. En tierra, al agua; en el agua, si es un tiburón, a la orilla.
function alarm(w, grid, rng, o, tick, env, wet) {
  for (const m of menaces(w, grid, tick)) {
    const d = Math.hypot(m.x - o.x, m.y - o.y); if (d > 7 || !!m.wet !== wet || m.k === 'fox' || hidden(m, rng)) continue;
    if (d > (m.k === 'human' ? 3.2 * (m.low ?? 1) : m.k === 'leopard' && !o.young ? 1.6 : 4.6) * fleeScale(o, tick) * whoK(o, m, tick) || !notices(w, o, m, d, env.night)) continue;
    if (o.s === 'pup') { scared(o, m.x, m.y, tick, m.k, 0.3); return false; }   // la blanca no sabe nadar: se queda quieta
    if (m.k === 'leopard') o.leoAt = tick;
    sealScare(grid, rng, o, m, tick); return true;
  }
  if (!wet && o.s === 'rest' && !dozing(o)) spotLeopard(w, grid, rng, o, tick, env.night);
  return false;
}
export function sealScare(grid, rng, o, from, tick) {
  scared(o, from.x, from.y, tick, from.k ?? null, 0.5);
  if (o.s === 'pup') return;
  o.fish = null; o.nap = 0; o.out2 = false; o.safe = false;
  if (seaAt(grid, o.x, o.y)) {
    const up = from.k === 'shark' || from.k === 'orca' || from.k === 'leopard' || from.big ? refuge(grid, rng, o, from) : null;
    if (up) { o.s = 'flee'; o.tx = up.x; o.ty = up.y; o.t = 420; o.safe = true; return; }      // a treparse a un iceberg, o a la orilla
    const p = swimSpot(grid, rng, o, 8, from.k === 'shark' ? 'home' : 'out'); if (p) { o.s = 'flee'; [o.tx, o.ty] = p; o.t = 160; o.out2 = true; }
  } else { toSea(grid, o, 'flee'); o.t = 400; for (const c of onesOf(grid, 'seal')) if (c.k === 'seal' && c !== o && !c.gone && (c.s === 'rest' || c.s === 'nurse') && Math.hypot(c.x - o.x, c.y - o.y) < 3.5) c.t = Math.min(c.t, 5 + Math.floor(rng() * 30)); }   // las de al lado levantan la cabeza
}

// ---- lo suyo, cada una a su tiempo (ai/growing.js) ----
// Los machos bucean, largan burbujas y llaman bajo el agua; la hembra que está lista mira a los que tiene cerca y elige, o no elige a ninguno. Pare después,
// cuando sale a la orilla. La deja de golpe, a los pocos días: antes la que quedó flaca (en.wikipedia.org/wiki/Harp_seal).
const LIFE = 40, tell = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; }, herd = grid => onesOf(grid, 'seal').filter(c => c.k === 'seal' && !c.gone);
const willing = (grid, f, tick, year) => ready(f, tick, year, herd(grid).length / (sealRoom(grid) + 3), { years: 1.5, to: 0.8 }) && !nursling(grid, f);
function lifeStep(grid, o, tick, env) {
  if (o.young) { if (o.s === 'pup') return; const a = tick - (o.born ?? 0); o.sz = Math.min(1, 0.62 + a / GROWN * 0.38); if (o.sz > 0.95 && letsGo(o, tick, GROWN / YEAR)) { o.young = false; o.sz = 1; } return; }
  if (o.sex !== 'F') return;
  if (o.preg) { if (tick - o.preg > 1.2 * DAY && !o.lab && o.s === 'rest' && !seaAt(grid, o.x, o.y)) { o.preg = undefined; bond(o, o.mate ?? o, tick); labor(o, tick); tell(grid, 'focaPare'); } return; }
  if (!seaAt(grid, o.x, o.y) || !willing(grid, o, tick, env.year)) return;
  let best = null, bs = 0.62 - (tick % YEAR) / YEAR * 0.3;
  for (const m of herd(grid)) if (m.sex === 'M' && m.want === 'Court' && !kin(o, m) && Math.hypot(m.x - o.x, m.y - o.y) < 3.5) { const q = taste(o, m); if (q > bs) { bs = q; best = m; } }
  if (best) { o.mate = best; o.preg = tick; o.bredYear = env.year; best.want = null; tell(grid, 'focaElige'); }
}
// La hembra lista que tiene más cerca, para ir a mostrarse.
function lady(grid, o, tick, year) {
  if (o.sex !== 'M' || !adultAt(o, tick, 1.7)) return null; let best = null, bd = 14;
  for (const f of herd(grid)) if (f.sex === 'F' && !kin(o, f)) { const d = Math.hypot(f.x - o.x, f.y - o.y); if (d < bd && seaAt(grid, f.x, f.y) && willing(grid, f, tick, year)) { bd = d; best = f; } }
  return best;
}
// Una vez por día: si falta uno de los dos, llegan otras.
onBirth('seal', (grid, rng, f, tick) => {
  const side = [-0.7, 0.7, -0.45, 0.45, 0].find(q => canStep(grid, f.x + q * (f.face ?? 1), f.y + 0.06) && !seaAt(grid, f.x + q * (f.face ?? 1), f.y + 0.06)) ?? 0; if (side > 0) f.face = -(f.face ?? 1);   // en lo seco: la blanca todavía no sabe nadar
  const c = newSeal(rng() < 0.5 ? 'M' : 'F', f.x - Math.abs(side) * (f.face ?? 1), f.y + 0.06, rng, { s: 'pup', young: true, mom: f, born: tick, vf: 0.7, sz: 0.36, face: f.face, par: [snap(f), snap(f.mate?.mi ? f.mate : f)] });
  grid.critters.push(c); return c;
}, (grid, rng, f, tick, env) => { f.mate = null; f.s = 'nurse'; f.t = 900; f.face = -(f.face ?? 1); env.news?.('Nació una foquita blanca en la orilla helada'); });   // se da vuelta y se huelen: así se van a reconocer
export function sealDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'seal' && !c.gone); let news = null;
  const grown = all.filter(c => !c.young), males = grown.filter(c => c.sex === 'M');
  const { size } = coldShore(grid), F = grown.some(c => c.sex === 'F');
  if (size >= ENOUGH && (!F || !males.length) && tick - (cs.sealIn ?? -1e9) > 5 * DAY) {
    cs.sealIn = tick; putIn(grid, rng, list, tick, !F && !males.length ? 4 : 2, F ? 'M' : males.length ? 'F' : null);
    news ??= 'Llegaron focas nadando a la costa helada';
  }
  return news;
}
function putIn(grid, rng, list, tick, n, sex = null, ashore = false) {
  const C = coldShore(grid), land = C.isle.length > 8 ? C.isle : C.land.length >= ENOUGH ? C.land : C.ice, first = land[Math.floor(rng() * land.length)], near = land.filter(i => Math.hypot(i % grid.w - first % grid.w, ((i / grid.w) | 0) - ((first / grid.w) | 0)) < 9);
  for (let k = 0; k < n; k++) {
    const i = near[Math.floor(rng() * near.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.55, p = seaBy(grid, x, y, 3), dry = ashore && k % 3 === 0 && land !== C.ice;
    if (!p && !dry) continue;
    list.push(newSeal(sex ?? (k % 3 === 1 ? 'M' : 'F'), dry ? x : p[0], dry ? y : p[1], rng, { s: dry ? 'rest' : 'swim', t: dry ? Math.floor(rng() * 600) : 0, born: tick - Math.floor((2 + rng() * 6) * YEAR) }));
  }
}
export function initSeals(grid, rng, list, tick) {
  if (coldShore(grid).size >= ENOUGH) putIn(grid, rng, list, tick, startFew(grid, Math.round(sealRoom(grid) * 0.8), 8), null, true);
}
export function releaseSeal(grid, x, y, rng, tick) {
  const near = onesOf(grid, 'seal').filter(c => c.k === 'seal' && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length <= near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  if (!grid.lakes?.some(L => L.sea)) return 'Las focas viven en el mar: en este mapa no hay mar';
  const o = newSeal(sex, x + 0.5, y + 0.5, rng, { vf: 0.8, born: tick - Math.floor(3 * YEAR) }), wet = seaAt(grid, o.x, o.y);
  if (!wet) { o.s = 'rest'; o.t = 40; } grid.critters.push(o);
  return coldShore(grid).size < ENOUGH ? 'Una foca: le gusta el frío, y acá no hay costa nevada ni isla de hielo donde salir a descansar' : wet ? 'Una foca en el mar: pesca, y sale a descansar a la costa nevada o al hielo' : 'Una foca: en tierra se arrastra, va a buscar el mar';
}

// ---- la ficha ----
export function sealDoing(c, tick) {
  if (c.fish) return 'persiguiendo un pez bajo el agua';
  if (tripLabel(c) && c.s === 'swim') return tripLabel(c);
  if ((c.nap ?? 0) > tick) return dozing(c) ? 'durmiendo a flote, con la nariz afuera' : 'flotando quieta, con la nariz afuera';
  const zz = dozing(c) ? 'durmiendo' : 'descansando';
  return { swim: 'nadando cerca de la costa', out: 'volviendo a la orilla', crawl: 'arrastrándose por la orilla', rest: tick - (c.leoAt ?? -1e9) < 250 ? 'dudando: vio a una foca leopardo en el agua' : c.ice ? (tick - (c.peril ?? -1e9) < 240 ? 'arriba del hielo: abajo andan las orcas y no se tira' : `${zz} arriba del hielo`) : `${zz} en la orilla`, nurse: 'dándole la teta a su cría', back: 'arrastrándose hacia el agua', flee: c.safe ? '¡escapando! Busca un hielo o la orilla donde treparse' : '¡escapando!',
    pup: dozing(c) ? 'durmiendo en la orilla' : c.mom ? 'en la orilla, esperando a su madre' : 'sola en la orilla: vive de la grasa que juntó hasta que le crezca el pelo gris' }[c.s] ?? 'en la costa';
}
export const sealInfo = (grid, c) => `<strong>${isPup(c, grid.tickNow ?? 0) ? 'Foquita blanca' : c.young ? 'Foca joven' : 'Foca'}</strong>${sealDoing(c, grid.tickNow ?? 0)} · Come peces y krill. En el agua es veloz y en tierra se arrastra, así que descansa pegada al mar y se tira ante cualquier peligro. Tiene una cría por año, que nace blanca. La cazan el oso polar, la orca y el tiburón; a la joven, también la foca leopardo. Para salvarse de los del agua se trepa a un iceberg`;

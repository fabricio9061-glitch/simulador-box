// El mar abierto: plancton → krill → ballenas.
// · Krill (krill.js): individuos de verdad, cada uno con su vida, que además valen por muchos krill iguales
//   (superindividuos). Los comen las ballenas, las sardinas y las caballas.
// · Ballena franca austral: negra, sin aleta en el lomo, con callosidades blancas en la cabeza y un soplido en V. Cada una
//   es un individuo con su mente y su vida. Respira aire: aguanta un rato abajo y sube a soplar varias veces seguidas. Come
//   krill filtrándolo: nada despacio con la boca abierta a través del enjambre y las barbas lo cuelan; se llena con cerca de
//   una tonelada (un millón de krill) y lo que traga de más lo guarda como grasa. Descansa flotando en la superficie, salta fuera del agua y golpea con la cola, y llama a las otras
//   con un «uuup». Comen y se cortejan;
//   las preñadas se acercan a la costa abrigada y ahí tienen su ballenita, que mama de la
//   grasa de la madre (ella casi no come esos días) y la sigue pegada a un costado. Los tiburones, con mucha
//   hambre, pueden atacar a una ballenita: la madre la defiende a coletazos. Fuera del mar (en tierra o en agua dulce)
//   una ballena queda varada: es la misma ballena, se muere aplastada por su peso si no vuelve al agua.
import { writheStep } from './mutagen-sick.js?v=924';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { breedBlockC } from '../ai/vitality.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=924';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { onBirth, labor, laborStep, bornStep } from './critter-birth.js';
import { die, attacked } from './critter-mind.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { ate } from '../ai/diet.js';
import { letsGo, taste } from '../ai/growing.js';
import { whaleCarry, whaleKeen } from '../ai/sea-mind.js';
import { tally } from '../ai/wild-ethology.js';
import { fond, FOND } from '../ai/kith.js';
import { remember } from '../ai/mind.js';
import { seaOf, farAt, richerNear, planktonTick, CELL } from './plankton.js';
import { tileI, seaWetAt, openSpot, edgeOf } from './sea.js';
import { parSnap } from './pond-life.js';
import { critSoul } from './soul.js';
import { frenzyStep } from './frenzy.js';
import { awayStep } from './sea-giant.js';
import { heedStep } from './heed-small.js?v=924';
import { arrivedAt } from './whisper.js?v=924';
import { krillTick, krillDay, initKrill, krillInfo, krillNear, biteOf, scatter, kgOf, mmOf, seedSwarm, kgText, howMany } from './krill.js';

const DAY = TICKS_PER_DAY;
const W_V = 0.02, W_FEED = 0.011;                                        // velocidades (casillas por tick)
const PER_KG = 1 / 1000, FAT_KG = 1 / 6000, GULP = 6;                    // la panza llena de una ballena: una tonelada; lo de más, grasa; kilos por bocanada
const roomKg = o => Math.max(0, 0.97 - (o.vf ?? 1)) / PER_KG + Math.max(0, 1 - (o.fat ?? 0)) / FAT_KG;   // lo que le entra: lo que le falta a la panza y a la grasa
export { seaWetAt };
const r2 = v => Math.round(v * 100) / 100;

// ---------------------------------------------------------------- ballenas
export const newWhale = (sex, x, y, rng, extra = {}) => (being({ k: 'whale', x, y, z: 0, dp: 0, air: 1, fat: 0.6, s: 'swim', t: 0, sex, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, tx: x, ty: y, ph: rng() * 6, sz: 1, ...extra }));
const head = o => [o.x + (o.hx ?? o.face ?? 1) * 1.7 * (o.sz ?? 1), o.y + (o.hy ?? 0) * 1.7 * (o.sz ?? 1)];
// Puede estar ahí: mar, y con el cuerpo entero adentro (no se mete en lo bajito de la costa).
const fits = (grid, x, y, young) => seaWetAt(grid, x, y) && farAt(grid, x, y) >= (young ? 2 : 3);
// Es enorme: dobla solo mientras avanza, en curvas anchas (WIDE casillas de radio), y cambia de velocidad de a poco. Nunca gira en el lugar.
const WIDE = 2.4;
function turnHead(o, e, most) {
  const a = Math.atan2(o.hy, o.hx) + Math.max(-most, Math.min(most, e));
  o.hx = Math.cos(a); o.hy = Math.sin(a); if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1;
}
const angleTo = (o, ux, uy) => Math.atan2(o.hx * uy - o.hy * ux, o.hx * ux + o.hy * uy);
function swimTo(grid, o, tx, ty, v) {
  v = o.sv = (o.sv ?? 0) + (v * (o.sk ?? 1) - (o.sv ?? 0)) * (o.young ? 0.15 : 0.03);
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  o.blocked = false;
  if (d <= v) return true;
  const ux = dx / d, uy = dy / d;
  const e = angleTo(o, ux, uy), R = WIDE * (o.young ? 0.3 : 1), sd = e < 0 ? -1 : 1;
  const inside = Math.abs(e) > 0.15 && Math.hypot(dx + o.hy * sd * R, dy - o.hx * sd * R) < R * 0.98;   // le queda adentro de la curva: sigue de largo hasta poder doblar
  if (!inside) turnHead(o, e * 0.1, v / R);
  const here = farAt(grid, o.x, o.y);
  for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {                   // la costa adelante: se desliza a lo largo (prueba de costado)
    const cs = Math.cos(da), sn = Math.sin(da), hx = o.hx * cs - o.hy * sn, hy = o.hx * sn + o.hy * cs, nx = o.x + hx * v, ny = o.y + hy * v;
    if (!fits(grid, nx, ny, o.young) && !(seaWetAt(grid, nx, ny) && farAt(grid, nx, ny) > here)) continue;   // (en lo bajito, hacia lo hondo siempre puede)
    if (da) turnHead(o, da, v / R * 2);
    o.x = nx; o.y = ny;
    return false;
  }
  turnHead(o, e, 0.03); o.blocked = true;                                // no hay por dónde: se va dando vuelta
  return true;
}
// Dejó de nadar: sigue de largo hasta frenarse.
function coast(grid, o) {
  o.sv = (o.sv ?? 0) * 0.96; if (o.sv < 0.0006) { o.sv = 0; return; }
  const nx = o.x + o.hx * o.sv, ny = o.y + o.hy * o.sv;
  if (fits(grid, nx, ny, o.young)) { o.x = nx; o.y = ny; } else o.sv = 0;
}
// El camino por el agua: si en línea recta hay tierra en el medio (una punta, una isla, la boca de una bahía), nada
// hacia la celda vecina que queda más cerca del destino por mar (un mapa de distancias por celdas de 4x4 casillas).
const fields = new Map();
function distField(grid, tx, ty, tick) {
  const s = seaOf(grid); if (!s) return null;
  const cw = s.cw, ch = s.ch, cx = Math.floor(tx / CELL), cy = Math.floor(ty / CELL);
  if (cx < 0 || cy < 0 || cx >= cw || cy >= ch) return null;
  const key = cy * cw + cx, old = fields.get(key);
  if (old && old.s === s && tick - old.at < 1200 && tick >= old.at) return old;
  const ok = new Uint8Array(cw * ch);
  for (let k = 0; k < ok.length; k++) if (s.cells[k]) { const x = (k % cw) * CELL + 2, y = ((k / cw) | 0) * CELL + 2; ok[k] = seaWetAt(grid, x, y) && farAt(grid, x, y) >= 3 ? 1 : 0; }
  const dist = new Int16Array(cw * ch).fill(-1), q = [key]; dist[key] = 0;
  for (let h = 0; h < q.length; h++) {
    const k = q[h], x = k % cw, y = (k / cw) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
      const j = ny * cw + nx; if (dist[j] >= 0 || !ok[j]) continue;
      dist[j] = dist[k] + 1; q.push(j);
    }
  }
  const f = { s, at: tick, dist, cw, ch }; fields.set(key, f);
  if (fields.size > 64) fields.delete(fields.keys().next().value);
  return f;
}
function clearLine(grid, x0, y0, x1, y1, young) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 1.5);
  for (let k = 1; k < n; k++) if (!fits(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, young)) return false;
  return true;
}
function steer(grid, o, tx, ty, tick) {
  if (tick - (o.wpAt ?? -1e9) < 30 && o.wpT === Math.round(tx) * 10007 + Math.round(ty)) return [o.wpx, o.wpy];
  o.wpAt = tick; o.wpT = Math.round(tx) * 10007 + Math.round(ty);
  let p = [tx, ty];
  if (!clearLine(grid, o.x, o.y, tx, ty, o.young || o.slim)) {
    const f = distField(grid, tx, ty, tick);
    if (f) {
      const cx = Math.floor(o.x / CELL), cy = Math.floor(o.y / CELL);
      let bd = 1e9;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= f.cw || ny >= f.ch) continue;
        const v = f.dist[ny * f.cw + nx]; if (v >= 0 && v < bd) { bd = v; p = [(nx + 0.5) * CELL, (ny + 0.5) * CELL]; }
      }
    }
  }
  o.wpx = p[0]; o.wpy = p[1];
  return p;
}
// Nada hacia (tx, ty) por el agua; true cuando llegó (o la costa no la deja seguir).
export const seaWay = steer;
function swimVia(grid, o, tx, ty, v, tick) {
  const [wx, wy] = steer(grid, o, tx, ty, tick);
  const r = swimTo(grid, o, wx, wy, v);
  if (r && !o.blocked && (wx !== tx || wy !== ty) && Math.hypot(tx - o.x, ty - o.y) > 2) { o.wpAt = -1e9; return false; }   // llegó a una parte del camino: sigue
  return r;
}
// El enjambre que siente (las ballenas oyen y huelen las manchas de krill desde lejos), el que más rinde: muchos kilos y cerca.
function swarmFor(grid, env, o, tick, r = 90) {
  let best = null, bs = 0;
  for (const s of env.cs.krill?.sw ?? []) {
    if (!s.n || (s.kg ?? 0) < 100 || (s.id === o.badSw && tick < (o.badUntil ?? 0))) continue;   // (el que no pudo alcanzar hace poco)
    const d = Math.hypot(s.x - o.x, s.y - o.y); if (d > r) continue;
    const v = s.kg / (1 + d / 12) * (farAt(grid, s.x, s.y) >= 5 ? 1 : 0.4);
    if (v > bs) { bs = v; best = s; }
  }
  return best;
}
// ---- los barcos balleneros (world/whaling.js), del lado de la ballena ----
// Los oye venir. La que nunca vio uno es mansa y deja que se acerque; la que ya lo pasó mal (o lo vio pasar al lado) se escapa de lejos.
const TAME = 4.5, WARY = 13, GRUDGE = 24 * DAY;                          // a cuántas casillas se escapa; cuánto le dura el recuerdo
const shipNear = (grid, o, tick) => {
  let best = null, bd = o.shipFear != null && tick - o.shipFear < GRUDGE ? WARY : TAME;
  for (const s of grid.shipsOut ?? []) { const d = Math.hypot(s.x - o.x, s.y - o.y); if (d < bd) { bd = d; best = s; } }
  return best;
};
// Un punto de mar para el lado contrario del barco.
function awayFrom(grid, rng, o, s) {
  let best = null, bv = -Infinity;
  for (let k = 0; k < 8; k++) {
    const p = openSpot(grid, rng, 4, [o.x, o.y], 14); if (!p) continue;
    const v = Math.hypot(p[0] - s.x, p[1] - s.y) - Math.hypot(p[0] - o.x, p[1] - o.y) * 0.4; if (v > bv) { bv = v; best = p; }
  }
  if (best) { o.tx = best[0]; o.ty = best[1]; }
}
// Escapa hundiéndose; cuando se queda sin aire tiene que subir, y ahí la vuelven a ver.
function fleeShip(grid, rng, o, tick) {
  const s = (grid.shipsOut ?? []).reduce((b, q) => !b || Math.hypot(q.x - o.x, q.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? q : b, null);
  if (!s || Math.hypot(s.x - o.x, s.y - o.y) > 15) { o.s = 'swim'; o.t = 0; return; }
  if (o.up) { o.air = Math.min(1, o.air + 0.007); if (tick - (o.spout ?? 0) > 45) o.spout = tick; if (o.air > 0.75) o.up = 0; } else if (o.air < 0.3) o.up = 1;
  o.dp += ((o.up ? 0 : 0.65) - o.dp) * 0.03;
  if (--o.t <= 0) { o.t = 110; awayFrom(grid, rng, o, s); }
  if (swimVia(grid, o, o.tx, o.ty, W_V * (o.up ? 1.5 : 2.1), tick)) o.t = 0;
}
// Con el arpón clavado: tira y arrastra el barco hasta cansarse (o.tire). Sigue sola si la soga se cortó.
function hooked(grid, rng, o, tick) {
  const s = (grid.shipsOut ?? []).find(q => q.id === o.line);
  if (!s) { o.line = null; o.s = 'flee'; o.t = 0; return; }
  o.tire = Math.min(1, (o.tire ?? 0) + 0.0011 * (1.3 - (o.fat ?? 0.5) * 0.5));
  if (o.air < 0.35 || o.tire > 0.7) o.up = 1; else if (o.air > 0.8) o.up = 0;
  if (o.up) { o.air = Math.min(1, o.air + 0.006); if (tick - (o.spout ?? 0) > 40) o.spout = tick; }
  o.dp += ((o.up ? 0 : 0.45) - o.dp) * 0.04;
  if (--o.t <= 0) { o.t = 130; awayFrom(grid, rng, o, s); }
  if (swimVia(grid, o, o.tx, o.ty, W_V * (0.25 + 2.4 * (1 - o.tire)), tick)) o.t = 0;
}
// Las que están cerca de una arponeada se asustan y aprenden a tenerles miedo a los barcos.
export function shipScare(grid, o, tick, r = 16) {
  for (const c of onesOf(grid, 'whale')) if (c.k === 'whale' && !c.gone && !c.away && Math.hypot(c.x - o.x, c.y - o.y) < r) { c.shipFear = tick; if (c !== o) tally(grid, 'ballenaAprendeBarcos'); }
}
const WANT_EXTRA = ['Breathe', 'Court', 'Nurse', 'Migrate', 'Calve', 'Call', 'Hide'];

export function whaleStep(grid, rng, o, tick, env) {
  if (o.s === 'beached') return beached(grid, rng, o, tick);
  if (!seaWetAt(grid, o.x, o.y)) { strand(o, grid); return; }           // le levantaron la tierra debajo (o la soltaron en tierra)
  const mom = o.young && o.mom && !o.mom.gone && !o.mom.away ? o.mom : null;
  if (o.young && o.mom && (o.mom.gone || o.mom.away)) { o.mom = null; }  // se quedó sin madre: se las arregla sola
  // el aire: abajo se gasta, arriba se recupera (respirando)
  if (o.dp > 0.25) o.air = Math.max(0, o.air - (o.young ? 1 / 420 : 1 / 760));
  if (o.air <= 0) { o.vh = Math.max(0, (o.vh ?? 1) - 0.004); o.dp = Math.max(0, o.dp - 0.02); }   // se ahoga: sube como sea
  // la grasa: si come de más la guarda; con hambre vive de ella (la madre que amamanta, casi todo el tiempo)
  if (tick % 20 === 0 && (o.vf ?? 1) < 0.35 && (o.fat ?? 0) > 0.02) { o.fat -= 0.0024; fed(o, 0.012); }
  if (o.s === 'breach') return breach(grid, o, tick);
  if (o.s === 'hooked') return hooked(grid, rng, o, tick);
  if (o.s === 'flee') return fleeShip(grid, rng, o, tick);
  if (!mom && grid.shipsOut?.length && shipNear(grid, o, tick)) { o.s = 'flee'; o.t = 0; o.up = 0; o.mouth = 0; o.court = null; tally(grid, 'ballenaEscapa'); return; }
  if (o.s === 'slap') { coast(grid, o); if (--o.t <= 0) o.s = 'swim'; else if (o.t % 22 === 0) splash(env, o, true); return; }
  if (o.s === 'blow') return blow(grid, rng, o, tick, env);
  if (o.s === 'south') return;
  if (mom) return calfStep(grid, rng, o, mom, tick, env);
  if (o.s === 'leave') {                                                 // se va lejos: al borde del mapa y afuera
    if (swimVia(grid, o, o.tx, o.ty, W_V * 1.4, tick) || Math.hypot(o.tx - o.x, o.ty - o.y) < 1.5) { o.away = true; o.s = 'south'; o.x = -60; o.y = -60; o.prey = null; env.news?.('Una ballena se fue a aguas lejanas'); }
    o.dp += (0.15 - o.dp) * 0.02;
    return;
  }
  if (o.s === 'feed') return feed(grid, rng, o, tick, env);
  if (o.s === 'rest') {                                                  // flotando quieta en la superficie, como un tronco
    coast(grid, o); o.dp += (0 - o.dp) * 0.05; o.air = Math.min(1, o.air + 0.004);
    if (--o.t <= 0 || o.air > 0.98 && (o.vf ?? 1) < 0.4 && (o.ve ?? 1) > 0.35) o.s = 'swim';   // con hambre sale a comer (si ya descansó algo)
    return;
  }
  if (o.s === 'belly') {                                                 // panza arriba: el soplador queda bajo el agua, así que no puede quedarse mucho
    coast(grid, o); o.dp += (0 - o.dp) * 0.05; o.air = Math.max(0, o.air - 1 / 1100);
    if (--o.t <= 0 || o.air < 0.4) { o.s = 'blow'; o.n = 3; o.t = 20; o.wantDp = 0; }
    return;
  }
  if (o.s === 'spy') {                                                   // sube derecha, mira y se hunde
    o.dp += (0 - o.dp) * 0.08; o.jp = Math.min(1, (o.jp ?? 0) + 1 / 170);
    if (o.jp >= 1) { o.s = 'swim'; o.t = 0; o.jp = 0; splash(env, o, false); }
    return;
  }
  if (o.s === 'nurse') {                                                 // quieta cerca de la superficie: la cría mama
    coast(grid, o); o.dp += (0.1 - o.dp) * 0.05; o.air = Math.min(1, o.air + 0.002);
    if (--o.t <= 0) o.s = 'swim';
    return;
  }
  // nadando hacia algún lado (a la profundidad que eligió)
  o.dp += ((o.wantDp ?? 0.35) - o.dp) * 0.01;
  const arrived = swimVia(grid, o, o.tx, o.ty, W_V * (o.want === 'Migrate' || o.want === 'Calve' ? 1.3 : 1), tick);
  if (o.court && !o.court.gone && o.want === 'Court') { o.tx = o.court.x - (o.court.hx ?? 1) * 1.5; o.ty = o.court.y - (o.court.hy ?? 0) * 1.5; courtship(grid, rng, o, o.court, tick, env); }
  if (!arrived && --o.t > 0 && o.air > 0.22) return;
  think(grid, rng, o, tick, env);
}

function think(grid, rng, o, tick, env) {
  const adult = !o.young, sw = swarmFor(grid, env, o, tick);
  const due = o.preg && tick - o.preg > whaleCarry(o) * 0.85;     // le falta poco para parir
  const mother = onesOf(grid, 'whale').some(c => c.k === 'whale' && c.young && c.mom === o && !c.gone);
  const calfHungry = mother && onesOf(grid, 'whale').some(c => c.k === 'whale' && c.young && c.mom === o && !c.gone && (c.vf ?? 1) < 0.75);
  const kin = onesOf(grid, 'whale').filter(c => c.k === 'whale' && c !== o && !c.gone && !c.away);
  const near = kin.reduce((m, c) => Math.min(m, Math.hypot(c.x - o.x, c.y - o.y)), 99);
  // La madre con cría evita a los machos que andan cortejando (la cría se cansa y la pueden separar): agua baja y tranquila.
  const wary = mother && kin.some(c => !c.young && c.sex === 'M' && c.court && Math.hypot(c.x - o.x, c.y - o.y) < 12);
  o.wary = wary;
  const mate = adult && !o.preg && !mother && (o.vf ?? 1) > 0.5 && (o.sex === 'M' || whaleKeen(o, tick))
    ? kin.find(c => !c.young && c.sex !== o.sex && (c.sex === 'M' || whaleKeen(c, tick)) && !grid.critters.some(k => k.mom === c && !k.gone) && Math.hypot(c.x - o.x, c.y - o.y) < 30) : null;
  const extra = {
    Breathe: o.air < 0.6 ? (1 - o.air) ** 2 * 4 + (o.air < 0.25 ? 3 : 0) : 0,
    Court: mate ? 0.55 + (o.sex === 'M' ? 0.2 : 0) : 0,
    Hide: wary ? 1.0 : 0,                                                // madre con cría: se aparta de los grupos de machos
    Nurse: calfHungry ? 1.2 : 0,
    Calve: o.preg && due ? 1.1 : 0,
    Call: near > 18 ? 0.22 + (1 - (o.mi?.[3] ?? 0.5)) * -0.1 + (o.mi?.[3] ?? 0.5) * 0.3 : 0,
    Play: (o.young ? 0.25 : 0.06) + (o.mi?.[4] ?? 0.5) * 0.1,
  };
  const can = ['Eat', 'Rest', 'Explore', 'Social', 'Play', ...WANT_EXTRA];
  const want = decide(o, tick, rng, {
    can, food: sw ? Math.min(1, sw.kg / 1500) : 0, night: false, alone: near > 12 ? Math.min(1, near / 40) : 0, extra,
    scale: { Eat: (roomKg(o) < 40 ? 0 : 1) * ((o.fat ?? 0.5) < 0.4 ? 1.3 : 1) * ((o.fat ?? 0.5) < 0.75 ? 1.25 : 1) * (sw ? 1 : 0.6), Rest: o.preg || mother ? 1.2 : 1 },
  });
  o.court = null; o.wantDp = 0.35; o.t = 160 + Math.floor(rng() * 160);
  if (want === 'Breathe') { o.wantDp = 0; o.s = 'blow'; o.n = 3 + Math.floor(rng() * 4); o.t = 30; return; }
  if (want === 'Eat' && sw) {                                            // al enjambre: lo cuela pasando a su altura
    const kd = avgDepth(grid, sw); o.s = 'feed'; o.sw = sw.id; o.t = 500 + Math.round(Math.hypot(sw.x - o.x, sw.y - o.y) / (W_V * 1.6)); o.wantDp = kd; o.tx = sw.x; o.ty = sw.y; o.gulp = 0; o.ptx = null; o.stuck = 0;
    remember(o, 'food', sw.x, sw.y, tick, 0.5);
    return;
  }
  if (want === 'Eat') {                                                  // no siente ningún enjambre: adonde comió antes, o hacia el agua más verde
    const m = foodMemory(o, tick, 120), r = m ? null : richerNear(grid, o.x, o.y, 6), p = m ? [m.x, m.y] : r ? [r[0], r[1]] : openSpot(grid, rng, 6, [o.x, o.y], 15);
    if (p) { const q = fits(grid, p[0], p[1]) ? p : openSpot(grid, rng, 4, p, 4); if (q) { o.tx = q[0]; o.ty = q[1]; } }
    return;
  }
  if (want === 'Rest' && mother && !calfHungry && o.air > 0.7 && rng() < 0.7) { o.s = 'belly'; o.t = 260 + Math.floor(rng() * 200); tally(grid, 'ballenaBocaArriba'); env.say?.('whalebelly', o.x, o.y - 1.4, 'La ballena descansa panza arriba: la cría no puede mamar', '#cfe8ff'); return; }
  if (want === 'Rest') { o.s = 'rest'; o.t = 200 + Math.floor(rng() * 300); return; }
  if (want === 'Nurse') { o.s = 'nurse'; o.t = 220; return; }
  if ((want === 'Play' && rng() < 0.35) || (want === 'Explore' && !o.young && rng() < 0.05 + (o.mi?.[0] ?? 0.5) * 0.1)) { o.s = 'spy'; o.jp = 0; o.wantDp = 0; tally(grid, 'ballenaAsoma'); return; }   // asoma la cabeza a mirar
  if (want === 'Play') { if (rng() < 0.5) { o.s = 'breach'; o.jp = 0; o.wantDp = 0; } else { o.s = 'slap'; o.t = 90; } return; }
  if (want === 'Call') {                                                 // un «uuup» que se oye lejísimos bajo el agua
    if (rng() < 0.5) floatText(o.x, o.y - 1.2, '¡Uuuup!', '#cfe8ff');
    for (const c of kin) if (Math.hypot(c.x - o.x, c.y - o.y) < 60 && !c.young) { c.heard = { x: o.x, y: o.y, at: tick }; }
    o.calledAt = tick;
  }
  if (want === 'Social' || want === 'Call') {                            // hacia las otras (las que vio o las que oyó llamar)
    const h = o.heard && tick - o.heard.at < 1500 ? o.heard : null, like = k => Math.hypot(k.x - o.x, k.y - o.y) - 30 * fond(o, k.e, tick), c = kin.filter(k => !k.young).sort((a, b) => like(a) - like(b))[0], pal = c && fond(o, c.e, tick) > FOND;   // a su amiga la busca aunque haya otra más cerca (ai/kith.js)
    const p = pal ? c : h ?? c; if (p) { const q = openSpot(grid, rng, 4, [p.x, p.y], 3); if (q) { o.tx = q[0]; o.ty = q[1]; } }
    return;
  }
  if (want === 'Court' && mate) { o.court = mate; o.tx = mate.x; o.ty = mate.y; o.wantDp = 0.05; o.t = 200; return; }
  if (want === 'Migrate') { const e = edgeOf(grid, o.x, o.y); if (e) { o.s = 'leave'; o.tx = e[0]; o.ty = e[1]; } return; }
  if (want === 'Hide') { const p = calmBay(grid, rng, o); if (p) { o.tx = p[0]; o.ty = p[1]; o.wantDp = 0.1; } return; }
  if (want === 'Calve') {                                                // la costa abrigada: agua tranquila no muy lejos de la orilla
    const p = calmBay(grid, rng, o); if (p) { o.tx = p[0]; o.ty = p[1]; o.wantDp = 0.1; }
    return;
  }
  const p = openSpot(grid, rng, 6, [o.x, o.y], 16);                      // explorar el mar abierto
  if (p) { o.tx = p[0]; o.ty = p[1]; o.wantDp = 0.3 + rng() * 0.3; }
}
// Por dónde pasar a través del enjambre: del lado de donde viene y hacia el agua abierta (rodea si la costa no deja).
function passThrough(grid, o, S, rng, other) {
  const a0 = other ? rng() * 6.283 : Math.atan2(S.y - o.y, S.x - o.x);
  for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 3.14]) {
    const a = a0 + da, x = S.x + Math.cos(a) * 2.5, y = S.y + Math.sin(a) * 2.5;
    if (fits(grid, x, y, o.young) && fits(grid, (x + o.x) / 2, (y + o.y) / 2, o.young)) { o.ptx = x; o.pty = y; return; }
  }
  o.ptx = S.x; o.pty = S.y;
}
const avgDepth = (grid, sw) => Math.max(0, Math.min(0.85, sw.d ?? 0.3));   // a qué altura nadan sus krill (lo calcula el enjambre)
function calmBay(grid, rng, o) {
  for (let k = 0; k < 60; k++) {
    const p = openSpot(grid, rng, 3, [o.x, o.y], 20 + k);
    if (p && farAt(grid, p[0], p[1]) <= 6) return p;
  }
  return null;
}
// Colando el enjambre: nada despacio a través de él con la boca abierta; de la nube que le queda delante de la boca se
// traga un buen pedazo por bocanada (a veces la nube se abre de un salto y se le escapa). Con la panza llena (cerca de una
// tonelada) sigue tragando y lo guarda como grasa.
function feed(grid, rng, o, tick, env) {
  const S = (env.cs.krill?.sw ?? []).find(s => s.id === o.sw);
  o.dp += ((o.wantDp ?? 0.3) - o.dp) * 0.02;
  if (!S || !S.n || --o.t <= 0 || o.air < 0.22 || roomKg(o) < 8) { o.s = 'swim'; o.t = 0; o.mouth = 0; return; }
  if (o.ptx == null || Math.hypot(S.x - o.ptx, S.y - o.pty) > 6) passThrough(grid, o, S, rng, false);   // atraviesa el enjambre de punta a punta
  const far = Math.hypot(S.x - o.x, S.y - o.y) > 5;
  if (far ? swimVia(grid, o, o.ptx, o.pty, W_V * 1.6, tick) : swimTo(grid, o, o.ptx, o.pty, W_FEED)) {
    if (o.blocked) {                                                      // la costa en el medio: prueba por otro lado y, si no hay forma, busca otro
      if (++o.stuck > 40) { o.badSw = S.id; o.badUntil = tick + 2400; o.stuck = 0; o.s = 'swim'; o.t = 0; o.mouth = 0; return; }
      passThrough(grid, o, S, rng, true);
    } else { o.stuck = 0; o.ptx = null; }                                // del otro lado: da la vuelta y vuelve a pasar
  }
  o.tx = S.x; o.ty = S.y;
  if (tick % 4) return;
  o.wantDp = avgDepth(grid, S);
  if (far) { o.mouth = 0; return; }
  const [hx, hy] = head(o);
  let got = 0;
  const can = Math.min(GULP, roomKg(o));                                  // llena: ya no traga más de lo que le entra
  for (const k of krillNear(grid, hx, hy, 2.3)) {
    if (mmOf(k) < 8) continue;                                            // las larvas chiquitas se le escapan entre las barbas
    if (Math.hypot(k.x - hx, k.y - hy) > 1.7) continue;                   // la boca abierta alcanza a los que tiene delante
    if (Math.abs((k.d ?? 0.5) - o.dp) > 0.45) continue;                   // a otra altura: le pasa por arriba o por abajo
    if (rng() < 0.12) { scatter(k, { x: hx, y: hy }, rng); continue; }    // ¡saltaron para atrás y se le escaparon!
    got += biteOf(k, Math.min(can - got, kgOf(k) * (0.4 + rng() * 0.6) + 0.5), 'ballena');   // (un individuo chico se lo traga entero: vacía varios por bocanada)
    if (got >= can - 0.01) break;
  }
  o.mouth = got ? 1 : Math.max(0, (o.mouth ?? 0) - 0.25);
  if (got) {
    const toBelly = Math.min(got, Math.max(0, 0.97 - (o.vf ?? 1)) / PER_KG);   // primero llena la panza; lo de más, grasa
    fed(o, toBelly * PER_KG); o.fat = Math.min(1, (o.fat ?? 0) + (got - toBelly) * FAT_KG);
    o.kgDay = (o.kgDay ?? 0) + got; o.gulp = (o.gulp ?? 0) + 1; o.fedAt = tick;
    if (tick - (o.ateAt ?? -1e9) > 300) { o.ateAt = tick; ate(o, 'krill', true, 0.3); }
  }
  if (o.gulp >= 6 && tick - (o.saidFeed ?? 0) > 1800) { o.saidFeed = tick; env.say?.('whale', o.x, o.y - 1.4, 'Una ballena cuela krill con la boca abierta', '#cfe8ff'); }
}
// En la superficie: sopla (el chorro en V), respira, vuelve a soplar unas veces y se hunde otra vez.
function blow(grid, rng, o, tick, env) {
  o.dp += (0 - o.dp) * 0.06;
  if (o.dp > 0.08) { swimTo(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, W_V * 0.6); return; }
  swimTo(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, W_V * 0.35);
  if (--o.t > 0) return;
  o.spout = tick; o.air = Math.min(1, o.air + 0.22); o.n--;
  o.t = 40 + Math.floor(rng() * 20);
  if (o.n <= 0 && o.air > 0.85) { o.s = 'swim'; o.t = 0; o.wantDp = 0.35; }
}
function breach(grid, o, tick) {
  o.jp = (o.jp ?? 0) + 1 / 70;
  if (o.jp < 0.3) { o.dp = Math.max(0, o.dp - 0.04); return; }        // toma impulso desde abajo
  const p = (o.jp - 0.3) / 0.7;
  o.z = Math.sin(Math.min(1, p) * Math.PI) * 1.3 * (o.sz ?? 1);
  swimTo(grid, o, o.x + o.hx * 3, o.y + o.hy * 3, W_V * 0.8);
  if (p >= 1) { o.z = 0; o.s = 'swim'; o.t = 0; o.jp = 0; addSplash(grid, o.x, o.y, true); burst(o.x, o.y, 'splash'); burst(o.x + 0.6, o.y, 'splash'); }
}
function splash(env, o, big) { env.splash?.(o.x - (o.hx ?? 1) * 1.8, o.y, big); burst(o.x - (o.hx ?? 1) * 1.8, o.y, 'splash'); }
function addSplash(grid, x, y) { grid.critters.push(being({ k: 'ring', x, y, z: 0, t: 0, life: 40, big: true })); }
// La cría: pegada al costado de la madre (en su estela), sube a respirar más seguido, mama cuando tiene hambre y juega.
function calfStep(grid, rng, o, mom, tick, env) {
  const side = (o.e ?? 1) % 2 ? 1 : -1, tx = mom.x - (mom.hx ?? 1) * 0.6 - (mom.hy ?? 0) * side * 0.9, ty = mom.y - (mom.hy ?? 0) * 0.6 + (mom.hx ?? 1) * side * 0.6;
  const d = Math.hypot(tx - o.x, ty - o.y);
  if (d > 6) { o.x = tx; o.y = ty; }
  else swimTo(grid, o, tx, ty, Math.min(W_V * 1.5, d * 0.05 + 0.003));
  if (d < 1.5) turnHead(o, angleTo(o, mom.hx ?? 1, mom.hy ?? 0) * 0.1, 0.03);   // al lado de la madre, mira para donde va ella
  o.dp += (Math.min(0.3, mom.dp) - o.dp) * 0.05;
  if (o.air < 0.4) o.dp += (0 - o.dp) * 0.1;
  if (o.dp < 0.08) { o.air = Math.min(1, o.air + 0.01); if (tick - (o.spout ?? 0) > 70 && o.air < 0.9) o.spout = tick; }
  if ((mom.s === 'nurse' || mom.s === 'rest') && (o.vf ?? 1) < 0.95 && d < 2 && tick % 20 === 0 && (mom.fat ?? 0) > 0.03) {   // mama: la leche sale de la grasa de la madre
    fed(o, 0.035); mom.fat = Math.max(0, mom.fat - 0.006); o.s = 'suckle';
  } else if (o.s === 'suckle' && mom.s !== 'nurse') o.s = 'swim';
  if (o.s !== 'suckle' && mom.s !== 'feed' && rng() < 0.0008) { o.s = 'breach'; o.jp = 0; }   // de vez en cuando, ¡un saltito!
  if (tick % 60 === 0) decide(o, tick, rng, { can: ['Eat', 'Social', 'Play', 'Rest'], food: mom.s === 'nurse' ? 1 : 0, alone: Math.min(1, d / 6) });
}
function courtship(grid, rng, o, f, tick, env) {
  if (o.sex !== 'M' || Math.hypot(f.x - o.x, f.y - o.y) > 3) return;
  if (tick % 120 === 0) splash(env, o, false);
  if (!whaleKeen(f, tick) || breedBlockC(f)) return;
  // Ella elige (Kraus & Hatch; ballena franca austral): varios machos la rodean a la vez, sin pelear entre ellos.
  // Ella mira a los que tiene al lado y se queda con el que ve más gordo y sano; a los otros los esquiva rodando.
  const suit = onesOf(grid, 'whale').filter(c => c.k === 'whale' && !c.gone && !c.young && c.sex === 'M' && c.court === f && Math.hypot(c.x - f.x, c.y - f.y) < 3.5);
  f.suitors = suit.length; f.suitAt = tick;
  const worth = c => (c.fat ?? 0.5) * (c.vh ?? 1) * (1 - 0.4 * (c.vt?.injury?.sev ?? 0)) + (f.likes?.[c.uid] ?? 0) + taste(f, c) * 0.3;
  const best = suit.reduce((b, c) => !b || worth(c) > worth(b) ? c : b, null);
  if (best !== o) { if (tick % 400 === 0 && suit.length > 2) env.say?.('whalesag', f.x, f.y - 1.4, `${suit.length} machos rodean a una hembra; ella elige, ellos no se pelean`, '#cfe8ff'); return; }
  f.likes ??= {}; f.likes[o.uid] = Math.min(0.3, (f.likes[o.uid] ?? 0) + 0.002);   // lo va conociendo
  if (rng() > 0.004) return;
  f.preg = tick; f.pregBy = o.e;
  Object.defineProperty(f, '_par', { value: [parSnap(f), parSnap(o)], writable: true, configurable: true, enumerable: false });
  o.court = null; o.want = null; f.restUntil = tick + YEAR * 2;
  env.say?.('whalemate', f.x, f.y - 1.4, 'Dos ballenas se cortejan dando vueltas juntas en la superficie', '#cfe8ff');
}
// Fuera del mar: la misma ballena, varada. Coletea; si el mar está al lado, a lo mejor vuelve; si no, se muere.
function strand(o, grid) { o.s = 'beached'; o.out = 0; o.z = 0; o.dp = 0; o.mom = null; floatText(o.x, o.y - 1, '¡Una ballena varada!', '#d8e0ea'); }
function beached(grid, rng, o, tick) {
  if (seaWetAt(grid, o.x, o.y) && farAt(grid, o.x, o.y) >= 2) { o.s = 'swim'; o.t = 0; o.out = 0; floatText(o.x, o.y - 1, '¡Volvió al mar!', '#cfe8ff'); burst(o.x, o.y, 'splash'); return; }
  o.out = (o.out ?? 0) + 1;
  const i = tileI(grid, o.x, o.y), fresh = i >= 0 && !!grid.lakeWet?.[i] && !seaWetAt(grid, o.x, o.y);
  o.fresh = fresh;
  const lim = fresh ? 2400 : 1400, life = Math.max(0, 1 - o.out / lim);
  o.vh = Math.min(o.vh ?? 1, life);
  if (o.out % 30 === 0) {                                                // un coletazo: hacia el mar si está al lado
    let best = null, bd = 2.6;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = o.x + dx, y = o.y + dy; if (seaWetAt(grid, x, y)) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = [x, y]; } } }
    if (best) { const a = Math.atan2(best[1] - o.y, best[0] - o.x); o.x += Math.cos(a) * 0.12; o.y += Math.sin(a) * 0.12; o.face = Math.cos(a) >= 0 ? 1 : -1; }
  }
  if (life > 0) return;
  die(o, fresh ? 'agua dulce' : 'varada');
  leaveBody(grid, o, false);
  floatText(o.x, o.y - 1.2, 'La ballena varada se murió', '#d8e0ea');
}

// ---------------------------------------------------------------- la ballena muerta
// Su cuerpo queda: una montaña de carne de verdad que se gasta. Flotando en el mar, la corriente la va acercando a la costa
// y los tiburones la muerden desde el agua; en la playa la comen los buitres, las águilas, los cangrejos y las moscas (para
// ellos es carroña como cualquier otra). Se pudre despacio y al final quedan los huesos, que también se deshacen.
const WHALE_MEAT = 800;                                                  // (un ciervo tiene 60)
function leaveBody(grid, o, afloat) {
  if (o.bodied) return;
  o.bodied = true;
  const meat = Math.round(WHALE_MEAT * (o.sz ?? 1) ** 2);
  grid.critters.push(being({ k: 'stranded', what: 'whale', x: o.x, y: o.y, z: 0, t: 12 * DAY, dead: true, fresh: !!o.fresh, afloat, face: o.face, hx: o.hx, ph: o.ph, sex: o.sex, of: o.uid, young: !!o.young, sz: o.sz ?? 1, meat, meat0: meat, cause: o._H?.cause, bid: Math.floor(Math.random() * 1e9), soul: critSoul(o, grid.tickNow ?? 0) }));
}
function ashore(grid, o) {
  if (!seaWetAt(grid, o.x, o.y)) { o.tide = 0; return; }
  let best = null, bd = 2.6;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = Math.floor(o.x) + dx, y = Math.floor(o.y) + dy, d = Math.hypot(x + 0.5 - o.x, y + 0.5 - o.y); if (d < bd && grid.inside(x, y) && grid.terrainPassable(x, y)) { bd = d; best = [x + 0.5, y + 0.5]; } }
  if (best) { o.x += (best[0] - o.x) / bd * 0.012; o.y += (best[1] - o.y) / bd * 0.012; }
}
// De vez en cuando la corriente trae una que murió mar afuera (de vieja o enferma). Entra por el borde del mapa y va flotando hasta la playa.
const ADRIFT = 1 / 20;                                                   // más o menos una por año
function driftIn(grid, rng) {
  if (grid.lifeless || rng() > ADRIFT || onesOf(grid, 'stranded').some(c => c.k === 'stranded' && c.what === 'whale')) return false;
  const e = edgeOf(grid, rng() * grid.w, rng() * grid.h); if (!e) return false;
  leaveBody(grid, { x: e[0], y: e[1], sz: r2(0.8 + rng() * 0.2), sex: rng() < 0.5 ? 'M' : 'F', face: rng() < 0.5 ? -1 : 1, hx: rng() < 0.5 ? -1 : 1, ph: rng() * 6, _H: { cause: 'vejez' } }, true);
  tally(grid, 'ballenaALaDeriva');
  return true;
}
// Cada tick (desde strandedStep): flota hacia la costa, y su carne está a mano de los carroñeros de tierra (en el mundo).
export function whaleBody(grid, o, tick) {
  o.meat ??= WHALE_MEAT; o.meat0 ??= o.meat; o.bid ??= Math.floor(Math.random() * 1e9);
  if (o.tow != null && !(grid.shipsOut ?? []).some(s => s.id === o.tow)) o.tow = null;   // el barco la soltó
  if (o.tow != null) o.afloat = true;
  else if (o.afloat && tick % 4 === 0) {
    const f = farAt(grid, o.x, o.y);
    if (!seaWetAt(grid, o.x, o.y) || f <= 1) { o.afloat = false; o.tide = 160; }   // llegó a la orilla: queda en la playa
    else {
      let bx = 0, by = 0, bf = f;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = farAt(grid, o.x + dx, o.y + dy); if (g > 0 && g < bf) { bf = g; bx = dx; by = dy; } }
      o.x += bx * 0.016; o.y += by * 0.016;
    }
  }
  if (o.tide > 0 && !o.afloat && tick % 4 === 0) { o.tide--; ashore(grid, o); }   // y las olas la terminan de subir
  if (tick % 20) return;
  const w = grid._w;
  if (w && !o.bones) {
    let car = o.ce != null && w.has(o.ce, 'Carcass') ? w.get(o.ce, 'Carcass') : null;
    if (car && car.whale !== o.bid) car = null;
    if (!car) {                                                          // (la primera vez, o después de cargar la partida)
      o.ce = null;
      for (const q of w.query('Carcass')) if (w.get(q, 'Carcass').whale === o.bid) { o.ce = q; car = w.get(q, 'Carcass'); break; }
      if (!car && o.meat > 1) { o.ce = w.create(); w.add(o.ce, 'Position', { x: o.x, y: o.y, face: o.face ?? 1 }); car = { meat: o.meat, rotAt: tick + o.t, cause: 'varada', whale: o.bid }; w.add(o.ce, 'Carcass', car); }
    }
    if (car) { o.meat = Math.min(o.meat, car.meat); car.meat = o.meat; car.rotAt = tick + o.t; const p = w.get(o.ce, 'Position'); if (p) { p.x = o.x; p.y = o.y; } }
  }
  if (!o.bones && (o.meat <= 1 || o.t <= 4 * DAY)) {                    // se la comieron toda (o lo que quedó se pudrió): los huesos
    o.bones = true; o.t = Math.min(o.t, 4 * DAY);
    if (o.ce != null && w?.has(o.ce, 'Carcass') && w.get(o.ce, 'Carcass').whale === o.bid) w.destroy(o.ce);
    o.ce = null;
    floatText(o.x, o.y - 1, o.meat <= 1 ? 'De la ballena quedaron los huesos' : 'La ballena se pudrió: quedaron los huesos', '#e8e0cc');
  }
}
// Dónde puede morder un tiburón: el agua de mar más cerca del cuerpo (al costado, no adentro).
export function biteSpot(grid, b) {
  let best = null, bd = 3;
  for (let dy = -2.5; dy <= 2.5; dy += 0.5) for (let dx = -2.5; dx <= 2.5; dx += 0.5) {
    const d = Math.hypot(dx, dy); if (d < 0.7 || d >= bd) continue;
    const x = b.x + dx, y = b.y + dy;
    if (seaWetAt(grid, x, y)) { bd = d; best = [x, y]; }
  }
  return best;
}

// ---------------------------------------------------------------- el sistema (desde critterSystem)
export function seaTick(grid, rng, list, tick, env) {
  if (!seaOf(grid)) return;
  planktonTick(grid, tick);
  const krill = [], whales = [];
  for (const c of list) {                                                // (una sola pasada por todas las criaturas)
    const k = c.k;
    if (k === 'krill') { if (!c.gone && !c.away && !c.aloft) krill.push(c); }
    else if (k === 'whale') {
      if (c.gone) { if (!c.bodied && !c.away && c._H?.cause !== 'tiburón') leaveBody(grid, c, seaWetAt(grid, c.x, c.y)); }   // murió en el mar: el cuerpo flota
      else if (!c.away && !c.aloft) whales.push(c);
    }
  }
  krillTick(grid, rng, krill, tick, env);
  for (const c of whales) if (!c.gone && !bornStep(c, tick)) { if (c.tox && writheStep(c, tick)) continue; if (c.mad && grid._w && frenzyStep(grid._w, grid, rng, c, tick)) continue; if (c.whisp && grid._w && heedStep(grid, rng, c, tick, (o, t) => arrivedAt(grid._w, { c: o }, t, true))) { c.air = Math.min(1, (c.air ?? 1) + 0.004); continue; } if (c.aw && awayStep(grid, c, tick)) { c.air = Math.max(0, (c.air ?? 1) - 0.0006); continue; } laborStep(grid, rng, c, tick, env); whaleStep(grid, rng, c, tick, env); }
}
// Nace con la cola para adelante, bajo el agua, y con el aire justo: enseguida sube a respirar por primera vez, con la madre al lado.
onBirth('whale', (grid, rng, f, tick) => {
  const calf = newWhale(rng() < 0.5 ? 'M' : 'F', f.x - (f.hx ?? 1) * 1.2, f.y + 0.6, rng, { young: true, mom: f, sz: 0.38, born: tick, fat: 0.3, vf: 0.8, air: 0.3, dp: f.dp ?? 0.2, ...(f._par ? { par: f._par } : {}) });
  grid.critters.push(calf); return calf;
}, (grid, rng, f, tick, env) => { f.s = 'rest'; f.t = 500; env.news?.('Nació una ballenita en el agua tranquila de la costa: mama de la madre y la sigue pegada a su costado'); });
// Una vez por día: el krill pone larvas y crece, nacen las ballenitas, los que se fueron vuelven, y llega lo que falta.
export function seaLifeDay(grid, rng, list, tick, env) {
  if (!seaOf(grid)) return null;
  const cs = env.cs;
  let news = krillDay(grid, rng, list, tick, env);                      // las puestas del krill (krill.js)
  // ballenas
  const whales = list.filter(c => c.k === 'whale' && !c.gone);
  for (const c of whales) {
    c.kgYest = Math.round(c.kgDay ?? 0); c.kgDay = 0;                    // lo que comió en el día (para la ficha)
    if (c.young && (c.sz ?? 1) < 1) c.sz = r2(Math.min(1, (c.sz ?? 1) + 0.03 * Math.max(0.3, c.vf ?? 0.5)));
    if (c.young && c.born != null && letsGo(c, tick, 1)) { c.young = false; c.mom = null; c.s = 'swim'; c.t = 0; news ??= 'Una ballenita ya es grande: deja a su madre y se va sola por el mar'; }
  }
  for (const f of whales) if (f.preg && !f.away && tick - f.preg > whaleCarry(f)) {   // nace la ballenita
    f.preg = null; f.restUntil = tick + YEAR * 1.6; labor(f, tick);
  }
  for (const c of whales) if (c.away && rng() < 0.6) {                   // vuelven las que se habían ido (partidas viejas)
    const e = edgeOf(grid, rng() * grid.w, rng() * grid.h); if (!e) continue;
    c.away = false; c.s = 'swim'; c.x = e[0]; c.y = e[1]; c.t = 0; c.dp = 0.2;
    const p = openSpot(grid, rng, 8); if (p) { c.tx = p[0]; c.ty = p[1]; }
    news ??= 'Volvieron las ballenas al mar abierto: vienen a comer krill';
  }
  const here = whales.filter(c => !c.young && !c.away), all = whales.filter(c => !c.young);
  if (tick - (cs.whaleIn ?? -1e9) > 8 * DAY && (all.filter(c => c.sex === 'M').length < 2 || all.filter(c => c.sex === 'F').length < 2)) {   // al menos dos parejas: llega una de mar afuera
    const sex = all.filter(c => c.sex === 'F').length < 2 ? 'F' : 'M', e = edgeOf(grid, rng() * grid.w, rng() * grid.h);
    if (e) { cs.whaleIn = tick; const w = newWhale(sex, e[0], e[1], rng, { born: tick - Math.floor((6 + rng() * 20) * YEAR), dp: 0.2 }); const p = openSpot(grid, rng, 8); if (p) { w.tx = p[0]; w.ty = p[1]; } list.push(w); news ??= 'Llegó una ballena desde mar afuera'; }
  }
  void here;
  if (driftIn(grid, rng)) news ??= 'La corriente trae una ballena muerta desde mar afuera';
  return news;
}
// El mundo arranca con dos parejas de ballenas y unos enjambres de krill en el mar abierto (también en partidas viejas).
export function initSeaLife(grid, rng, list, tick, cs) {
  if (!seaOf(grid)) return;
  initKrill(grid, rng, list, tick, cs);
  for (let k = 0; k < 4; k++) {
    const p = openSpot(grid, rng, 10); if (!p) continue;
    const w = newWhale(k % 2 ? 'F' : 'M', p[0], p[1], rng, { born: tick - Math.floor((5 + rng() * 25) * YEAR), fat: 0.5 + rng() * 0.3, dp: rng() * 0.4 });
    list.push(w);
  }
}
// Soltar (herramienta Vida → Agua). Se suelta donde se toca: en el mar sigue su vida; en tierra o en agua dulce queda varada
// (la ballena) o se muere enseguida (el krill), como pasaría de verdad.
export function releaseSea(grid, kind, x, y, rng, tick) {
  const list = grid.critters, cs = grid.critterState, sea = seaOf(grid);
  if (!sea) return kind === 'whale' ? 'Las ballenas viven en el mar: en este mapa no hay mar' : 'El krill vive en el mar: en este mapa no hay mar';
  const px = x + 0.5, py = y + 0.5, wet = seaWetAt(grid, px, py);
  if (kind === 'krill') {
    if (!wet) {
      seedSwarm(grid, rng, list, cs, px, py, 4, tick);
      return grid.lakeWet?.[tileI(grid, px, py)] ? 'El krill es de mar: en el agua dulce no aguanta y se muere' : 'El krill fuera del agua no puede respirar: salta un rato y se muere';
    }
    const S = seedSwarm(grid, rng, list, cs, px, py, 20, tick); S.made = tick;
    let kg = 0, n = 0; for (const c of list) if (c.k === 'krill' && c.sw === S.id) { kg += kgOf(c); n += c.n; }
    return farAt(grid, px, py) >= 4 ? `Soltaste un enjambre de krill: 20 individuos que valen por ${howMany(n)} krill (${kgText(kg)}); buscan el plancton y crecen si hay comida` : 'Soltaste un enjambre de krill cerca de la costa: las sardinas se van a dar un festín; busca el plancton mar adentro';
  }
  const w = newWhale(rng() < 0.5 ? 'M' : 'F', px, py, rng, { born: tick - Math.floor((6 + rng() * 15) * YEAR), dp: 0 });
  list.push(w);
  if (!wet) { strand(w, grid); return grid.lakeWet?.[tileI(grid, px, py)] ? 'Una ballena en agua dulce: no cabe ni puede vivir ahí, queda varada' : '¡Una ballena en tierra! Queda varada: si el mar está al lado, coletea hacia el agua; si no, se muere aplastada por su propio peso'; }
  if (farAt(grid, px, py) < 3) { const p = openSpot(grid, rng, 6, [px, py], 12); if (p) { w.tx = p[0]; w.ty = p[1]; w.t = 300; } }
  return 'Soltaste una ballena franca: nada al mar abierto a buscar krill';
}

// ---------------------------------------------------------------- la ficha
export const WHALE_DOING = {
  swim: 'nadando despacio', flee: 'escapándose de un barco: se hunde y sube solo a respirar', hooked: 'arponeada: tira de la soga y arrastra el barco', feed: 'colando krill con la boca abierta: las barbas lo dejan adentro y el agua sale', blow: 'en la superficie, soplando: el chorro en V es el aire que sale caliente',
  belly: 'descansando panza arriba en la superficie: así su cría no mama por un rato', spy: 'asomando la cabeza fuera del agua, parada, para mirar alrededor',
  rest: 'flotando quieta en la superficie, descansando como un tronco', nurse: 'quieta cerca de la superficie: la ballenita mama', breach: '¡saltó fuera del agua!',
  slap: 'golpeando el agua con la cola', leave: 'yéndose a aguas lejanas', suckle: 'mamando de la madre', beached: '¡varada fuera del agua!', south: 'lejos, en aguas lejanas',
};
export function seaInfo(grid, c) {
  if (c.k === 'krill') return krillInfo(grid, c);
  if (c.k === 'whale') {
    const name = c.young ? 'Ballenita' : 'Ballena franca austral';
    let doing = WHALE_DOING[c.s] ?? 'nadando';
    if (c.s === 'swim' && c.want === 'Calve') doing = 'yendo al agua tranquila de la costa a tener su cría';
    if (c.s === 'swim' && c.want === 'Court') doing = 'cortejando: nadan juntos, se rozan y dan vueltas';
    if (c.s === 'swim' && c.dp > 0.5) doing = 'buceando en lo hondo';
    if (c.s === 'beached') doing = c.fresh ? '¡en agua dulce, varada!' : '¡varada fuera del agua!';
    const mom = c.young ? (c.mom && !c.mom.gone ? 'Sigue pegada al costado de su madre y mama de su leche (que sale de la grasa de la madre)' : 'Se quedó sin madre: se las arregla sola') : c.preg ? 'Espera una cría: cuando le toca, se acerca a la costa abrigada a tenerla' : '';
    const ateTxt = c.young && c.mom ? '' : (c.kgDay ?? 0) >= 1 ? `Hoy lleva comidos ${kgText(c.kgDay)} de krill · ` : c.kgYest ? `Ayer comió ${kgText(c.kgYest)} de krill · ` : '';
    return `<strong>${name}</strong>${doing} · ${mom ? mom + ' · ' : ''}${ateTxt}Respira aire: aguanta un rato abajo y sube a soplar. Come krill (y nada más): lo cuela con las barbas, y se llena con cerca de una tonelada (un millón de krill). Lo que le sobra lo guarda como grasa para cuando falta. Las madres tienen la cría cerca de la costa`;
  }
  return null;
}
// Barras extra de la ficha de la ballena: el aire y la grasa.
export const whaleBars = c => c.k === 'whale' ? [['Aire', c.air ?? 1, '#9fd8f0'], ['Grasa', c.fat ?? 0.5, '#e8d6a8']] : [];

// Para la ficha: con quién anda (la ballena franca no tiene grupo fijo: solo madre y cría, y los grupos de cortejo).
export function whaleText(grid, o, tick) {
  if (o.k !== 'whale') return '';
  if (o.young) return '';
  const calf = onesOf(grid, 'whale').some(c => c.k === 'whale' && c.young && c.mom === o && !c.gone);
  if (calf) return o.wary ? 'Anda sola con su ballenita y se aparta de los machos que cortejan, buscando agua tranquila' : 'Anda sola con su ballenita, pegada a ella';
  if (o.sex === 'F' && o.suitAt && tick - o.suitAt < 600 && o.suitors > 0) return o.suitors > 1 ? `${o.suitors} machos la rodean; ella elige al que ve más gordo y sano` : 'Un macho la corteja; ella decide';
  if (o.sex === 'M' && o.court && !o.court.gone) return 'Corteja a una hembra junto a otros machos, sin pelearse: ella elige';
  return 'No tiene grupo fijo: va y viene sola o se junta un rato con otras';
}

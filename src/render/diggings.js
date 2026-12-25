// Lo que los animales y la gente le hacen al suelo: hormigueros, madrigueras, oseras, pozos con huevos, nidos de pasto y caminos.
// No son dibujos apoyados encima. Cada uno dice, punto por punto, cuánto levanta el terreno y qué queda a la vista (tierra, hueco,
// paja...), y lo pinta ground.js con los mismos tonos, el mismo grano y la misma luz que el resto del suelo. Por eso el lomo de una
// osera es el pasto de ahí que se levanta, y en invierno lo tapa la misma nieve.
// Un hueco nuevo en el suelo se agrega en gather(): una clave, una firma (si cambia, se repinta) y su forma.
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { onRock } from '../world/ground.js';
import { burrowLook } from '../world/warren.js';
import { TILE } from './terrain-render.js';
import { vnoise, lerpArr } from './noise.js';
import { ORE, ORE_HITS } from '../world/ores.js';
import { B } from '../world/biomes.js';

const G = 8;                                               // puntos por casilla (GX de ground.js)
export const M = { NONE: 0, EARTH: 1, WET: 2, HOLE: 3, STRAW: 4, ROOT: 5, BONE: 6, DIRT: 7, TRAIL: 8, STONE: 9, PEBBLE: 10, TURF: 11,
  ROCK: 12, RUST: 13, QUARTZ: 14, GOLD: 15, GLASS: 16, MOSS: 17 };      // de ROCK en adelante: piedras y minerales
export const UP = 32;                                     // se suma al material de lo que está levantado: el pasto de alrededor no le cuelga encima
// Lo que contesta cada forma en un punto: m, el material; t, el tono (2,5 es el del medio); lift, cuánta luz gana o pierde el suelo de
// siempre porque ahí se levanta; body, si es parte de la cosa (para el borde amarillo).
const out = { m: 0, t: 0, lift: 0, body: false };
const say = (m, t, body = true) => { out.m = m; out.t = t; out.body = body; };

// ---- las formas ----
// Una boca cavada: el lomo que se levanta atrás, la tierra cortada alrededor del hueco y el abanico de lo que sacaron.
// cx, foot: el umbral. rx, ry: el lomo. hw, hh: la boca. fx, fy: el abanico. turf: cuánto del lomo tiene pasto (0 a 1).
function den(o) {
  const { cx, foot, rx, ry, hw, hh, fx, fy, turf = 0, side = 0, sd } = o, dirt = o.fresh ? M.WET : M.EARTH;
  return (X, Y, white) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 3, Y / 2.4, sd) - 0.5, n2 = vnoise(X / 1.7, Y / 1.5, sd + 1) - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    const b = rx ? (u / rx) ** 2 + (v / ry) ** 2 + n1 * 0.32 : 9;
    if (v > 0 && hh) {
      const m = Math.abs(u / hw) ** 2.4 + (v / hh) ** 2 + n1 * 0.25;
      if (white && o.shut) {                                         // en invierno la nieve tapa la entrada y deja un respiradero
        if (((u - 1) / 1.7) ** 2 + ((v - hh * 0.55) / 1.4) ** 2 < 1) return say(M.HOLE, 0);
      } else {
        const lip = hh + 0.6 - v;                                    // raíces que cuelgan del borde de arriba
        if (o.roots && m < 1.6 && lip > -1 && hash(X, 3, sd + 3) < 0.26 && lip < 1 + hash(X, 4, sd + 3) * hh * 0.55) return say(M.ROOT, lip < 1 ? 1 : 0);
        if (m < 1) return o.straw && v < 1.5 ? say(M.STRAW, 2.5 + h * 3) : say(M.HOLE, v < 1 ? 2 : m > 0.66 ? 1 : 0);
        if (m < 1.9 + n2 * 1.1 && (b < 1 || v < hh * 0.6)) return say(dirt | UP, 2.3 + u / hw * 0.6 + n2 * 1.8 - (v > hh ? 0.6 : 0));   // la tierra cortada: el costado derecho mira a la luz
      }
    }
    const fu = u - side, f = fx ? (fu / fx) ** 2 + ((v + fy * 0.45) / fy) ** 2 + n1 * 0.7 : 9;
    if (f < 1) {
      if (o.claws && (Math.floor(X + v * 0.4 + 60) % 3 === 0) && Math.abs(fu) < fx * 0.6) return say(M.HOLE, 2);
      if (o.fed && hash(X, Y, sd + 5) < 0.09) return say(M.BONE, 1);                                                    // lo que quedó de las comidas
      return say(dirt, 3 - fu / fx * 0.5 + n2 * 1.7 + h * 0.6 - (v < -fy * 1.05 ? 0.8 : 0));
    }
    if (b < 1 && v > 0) {
      const L = -u / rx * 1.15 + (v / ry - 0.5) * 0.9 + (b > 0.7 ? (u < rx * 0.25 ? 0.55 : -0.75) : 0);
      if (turf && vnoise(X / 3.4, Y / 2.6, sd + 4) < turf) return say(M.TURF, 4 + L * 2.2 + (vnoise(X / 2.2, Y / 3, sd + 7) - 0.5) * 1.8);
      return say(dirt | UP, 2.7 + L * 1.5 + n2 * 1.4 + h * 0.5);
    }
    if (f < 1.9 && h + 0.5 < (1.9 - f) * (o.broken ? 0.55 : 0.32)) return say(dirt, 2.3 + h * 3, false);                    // terrones sueltos en el pasto
    if (rx && u > 0 && v > -1 && ((u - 2) / rx) ** 2 + (v / ry) ** 2 < 1) { out.m = 0; out.lift = -2; out.body = false; }  // la sombra hacia el este
  };
}
// Hormiguero: un claro de tierra fina, el cono de granitos con su cráter, y las sendas gastadas por donde van y vienen.
function anthill({ cx, foot, sd }) {
  const paths = [0, 1, 2].map(k => { const a = (k + hash(k, 1, sd) * 0.8) * 2.09 + hash(9, 1, sd) * 6; return [Math.cos(a), Math.sin(a) * 0.62, 11 + hash(k, 2, sd) * 7, k]; });
  return (X, Y) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 2.6, Y / 2.2, sd) - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    const wide = 1.7 + (7.6 - v) * 0.6;                                     // el cono, que se abre hacia el pie
    if (v > 0 && v < 7.6 && Math.abs(u + n1 * (v < 5 ? 1.4 : 0)) < wide) {
      if (v > 5.9 && v < 6.9 && Math.abs(u) < 1.1) return say(M.HOLE, 0);                                                    // el cráter
      const lit = -u / wide;
      return say(M.EARTH | UP, 3 + lit * 1.7 + (v > 6.9 ? 1.3 : v > 5 && v < 6 ? 0.8 : 0) + h * 1.5 - (v < 1 ? 0.6 : 0));
    }
    const a = (u / 7.4) ** 2 + ((v - 0.8) / 3) ** 2 + n1 * 0.9;                   // el claro de tierra fina alrededor
    if (a < 1) return say(M.EARTH, (u > 2 && v > -0.6 && u < 8 - v ? 1.4 : 2.9) + n1 * 1.4 + h * 0.8);
    if (a < 1.9 && h + 0.5 < (1.9 - a) * 0.3) return say(M.EARTH, 2.4 + h * 3, false);
    for (const [px, py, len, k] of paths) {
      const w = v - 1.2, d = u * px + w * py, s = Math.abs(u * py - w * px + (vnoise(d / 4, k, sd + 6) - 0.5) * 3);
      if (d > 4 && d < len && s < 0.7 && h + 0.5 < 1.3 - d / len) return say(M.TRAIL, 2.6 + h * 2, false);
    }
  };
}
// Un montoncito donde enterraron huevos. own: es la misma arena, apenas movida; si no, tierra. tracks: las huellas de las aletas.
function cache({ cx, foot, rx, ry, own, tracks, hole, sd }) {
  return (X, Y) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 2.4, Y / 2, sd) - 0.5, h = hash(X, Y, sd + 2) - 0.5, r = (u / rx) ** 2 + (v / ry) ** 2 + n1 * 0.6;
    if (hole && Math.abs(u) < 1.2 && v > -0.6 && v < 1) return say(M.HOLE, 1);
    if (r < 1) {
      const L = -u / rx * 0.8 + v / ry * 1.1;
      if (!own) return say(M.WET | UP, 2.7 + L + h * 2);
      out.lift = L * 1.2 + h * 1.6 - 0.2; out.body = true; return;
    }
    if (r < 1.8 && h + 0.5 < 0.22) { if (own) out.lift = h < -0.35 ? -1.2 : 1; else say(M.WET, 2.4, false); return; }
    if (tracks && v < -ry && v > -14) { const a = Math.abs(u + Math.sin(v / 5) * 1.5), q = ((v % 3) + 3) % 3; if ((a > 1.7 && a < 3.4 && q < 1.6) || a < 0.6) out.lift = -1.1; }
  };
}
// Un nido de pasto arrancado: la ronda de briznas acostadas y el hueco aplastado. heap: un montículo sin hueco. thin: cuánto se deshizo.
function straw({ cx, foot, rx, ry, heap, thin = 0, sd }) {
  return (X, Y) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 2.6, Y / 2, sd) - 0.5, blade = hash((X + (Y & 1)) >> 1, Y, sd + 3) - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    const r = (u / rx) ** 2 + (v / ry) ** 2 + n1 * 0.35 + h * 0.3;
    if (thin && h + 0.5 < thin) return;
    if (r < 1) {
      if (heap && vnoise(X / 2.6, Y / 2, sd + 4) > 0.68) return say(M.WET, 2.4 - u / rx + v / ry + h * 2);                  // barro que asoma entre el pasto
      if (!heap && r < 0.34) return say(M.STRAW, 0.8 + blade * 1.6 + (v < 0 ? 0.5 : -0.3));
      return say(M.STRAW, 2.7 + (heap ? -u / rx * 1.1 + v / ry * 1.5 : -u / rx * 0.6 + (v > 0 ? 0.5 : -0.3)) + blade * 2.4);
    }
    if (r < 1.7 && blade + 0.5 < (1.7 - r) * 0.3) return say(M.STRAW, 2 + blade * 4, false);
    if (r < 1.35) { out.lift = -0.9; out.body = false; }                                                                  // el pasto de alrededor, pisado
  };
}

// Un afloramiento: la misma roca de la sierra que asoma. Cada bloque es una repisa chica: paredón adelante, con sus grietas, y tapa con
// luz arriba. El mineral es parte de esa piedra: vetas de óxido que bajan por la cara, o un filón de cuarzo con oro.
// La obsidiana son lascas de vidrio. wear: 0 entera, 1 picada, 2 casi agotada. moss: cuánto musgo le crece arriba.
function outcrop({ cx, foot, kind, wear, moss, sd }) {
  const r = k => hash(sd, k, 21), side = r(1) > 0.5 ? 1 : -1, glass = kind === ORE.OBSIDIAN, k = 1 - wear * 0.14, big = (0.82 + r(2) * 0.36) * k;
  const B0 = glass   // [centro, pie, medio ancho, alto del paredón, fondo de la tapa]
    ? [[-side * 3, 1, 1.5, 4.5 + r(3) * 2, side], [side * 2.9, 0.6, 1.4, 3.5 + r(4) * 2, -side], [0, 0, 2.1, 7.5 + r(5) * 2, side * 0.6]]
    : [[-side * 2.7, 1.2, 2.5 + r(3), 2.6 + r(4), 2.2], [side * 3.4, 0.6, 1.8 + r(5) * 0.8, 1.7 + r(6), 1.7], [side * 0.5, 0, 3.6 + r(7) * 0.7, 3.2 + r(8) * 1.2, 2.9]];
  const blocks = B0.slice(wear > 1 ? 1 : 0).map(([a, b, w, h, d]) => [a * big, b, w * big, h * big, glass ? d : d * big]);
  const slant = 0.5 + r(9) * 0.5, off = (r(10) - 0.5) * 2;
  return (X, Y) => {
    const u0 = X + 0.5 - cx, v0 = foot - Y - 0.5, h = hash(X, Y, sd + 2) - 0.5, n1 = vnoise(X / 2.2, 5, sd + 1) - 0.5;
    for (let q = blocks.length - 1; q >= 0; q--) {
      const [a, b, w, H, D] = blocks[q], u = u0 - a, v = v0 - b;
      if (glass) {
        const e = v / H, half = w * (1 - e) + 0.35, m = u - D * e; if (v < 0 || e >= 1 || Math.abs(m) > half) continue;
        return say(M.GLASS, m < -half * 0.4 ? 3.6 + h : m < half * 0.25 ? (hash(Y, q, sd) > 0.5 ? 2.2 : 4.4) : 0.6 + h);
      }
      const e = Math.abs(u) / w; if (v < 0 || e >= 1) continue;
      let top = H * (1 - e ** 4 * 0.45) + n1 * 1.1; const cut = wear && q === blocks.length - 1 && u * side > w * 0.15; if (cut) top *= 0.55;   // lo que ya le sacaron
      const back = top + D * Math.sqrt(1 - e * e);
      if (v >= back) continue;
      const face = v < top, col = vnoise((X + v * 0.2) / 1.7, Y / 9, sd + 4), colL = vnoise((X - 1 + v * 0.2) / 1.7, Y / 9, sd + 4);
      let t = face ? 2.5 + (col - colL) * 5 - u / w * 0.9 - (1 - v / top) * 0.9 + (top - v < 1 ? 1.2 : 0) : 4.5 + (vnoise(X / 2.4, Y / 1.7, sd + 5 + q) - 0.5) * 1.1 + (back - v < 1 || u < -w + 1.2 ? 0.8 : 0) - (u > w - 1.1 ? 0.9 : 0);
      if (cut) t += 0.9;
      if (kind === ORE.IRON) { const f = vnoise((X + v * 0.35) / 1.9, Y / 5.5, sd + 6) + (face ? 0.06 : -0.02); if (f > 0.57) return say(M.RUST, t - (f < 0.64 ? 0.9 : 0.2)); }
      if (kind === ORE.GOLD) {
        const f = Math.abs(u0 * slant * side + v0 - 3.3 * big - off + n1 * 1.6);
        if (f < 1.75) return hash(X, Y, sd + 7) < (f < 0.9 ? 0.62 : 0.3) ? say(M.GOLD, t - 0.2 + h * 1.4) : say(M.QUARTZ, t);
      }
      if (moss && !face && !cut && vnoise(X / 2.6, Y / 2, sd + 8) < moss) return say(M.MOSS, t - 1);
      return say(M.ROCK, t);
    }
    const g = (u0 / (6.6 * big)) ** 2 + ((v0 + 0.3) / 2.6) ** 2;                 // alrededor: la sombra y las lascas caídas
    if (g < 1.9 && v0 < 2 && h + 0.5 < (1.9 - g) * (0.12 + wear * 0.13)) return say(glass ? M.GLASS : kind === ORE.IRON && h > -0.42 && h < -0.36 ? M.RUST : kind === ORE.GOLD && h < -0.44 ? M.GOLD : M.ROCK, 3.4 + h * 4, false);
    if (g < 1 && v0 < 1.2) { out.lift = u0 > -2 ? -1.3 : -0.8; out.body = false; }
  };
}

// ---- qué hay en el suelo de este mundo ----
// Dónde pisa cada piedra, apenas corrida de su casilla (world/solid.js y ores.js usan el mismo corrimiento).
export const oreFoot = (x, y, s) => ({ cx: x * G + 4 + Math.round((hash(x, y, s + 78) - 0.5) * 6) / 2, foot: y * G + 7 + Math.round((hash(x, y, s + 80) - 0.5) * 7) / 2 });
const NESTY = c => (c.k === 'caiman' && c.nest && !c.nest.done) || (c.k === 'duck' && c.eggs > 0 && c.nx != null) || (c.k === 'crab' && c.home != null);
export function gather(grid, tick) {
  const list = [], W = grid.w;
  const add = (key, sig, make, p, [l, r, up, down]) => list.push({ key, sig: `${sig}|${p.cx}|${p.foot}`, make, p, x0: Math.floor(p.cx - l), x1: Math.ceil(p.cx + r), y0: Math.floor(p.foot - up), y1: Math.ceil(p.foot + down) });
  const seed = (x, y) => Math.floor(hash(Math.floor(x * 8), Math.floor(y * 8), 417) * 9999);
  const s = grid.map.seed ?? 1, bio = grid.map.bio;
  for (const i of grid.oreList ?? []) {
    const kind = grid.ore[i]; if (!kind) continue;
    const x = i % W, y = (i / W) | 0, left = grid.oreLeft[i] / ORE_HITS[kind], wear = left >= 1 ? 0 : left > 0.45 ? 1 : 2, b = bio[i], moss = kind !== ORE.ROCK || grid.basalt?.[i] || onRock(grid, x, y) ? 0 : b === B.forest ? 0.46 : b === B.meadow ? 0.38 : b === B.hills ? 0.3 : 0;
    add('ore' + i, `${kind}${wear}${moss}`, outcrop, { ...oreFoot(x, y, s), kind, wear, moss, sd: seed(x, y) }, [10, 10, 12, 6]);
  }
  for (const a of grid.anthills ?? []) if (!a.dead) add(`ant${a.x},${a.y}`, '', anthill, { cx: a.x * G + 4, foot: a.y * G + 7, sd: seed(a.x, a.y) }, [20, 20, 13, 13]);
  for (const b of grid.burrows ?? []) {
    const L = burrowLook(b, tick), k = L.mouse ? 0.58 : L.fox ? 1.45 : 1, st = L.stage, sd = seed(b.x, b.y), p = { cx: b.x * G + 4, foot: b.y * G + 5.5, sd, side: (sd % 2 ? 1 : -1) * k, fresh: L.fresh || st < 3, broken: L.broken, fed: L.fed };
    if (st === 0) Object.assign(p, { hw: 1.4 * k, hh: 1 * k, fx: 3.6 * k, fy: 1.7 * k });
    else if (st === 1) Object.assign(p, { rx: 4.6 * k, ry: 3 * k, hw: 1.9 * k, hh: 1.6 * k, fx: 4.8 * k, fy: 1.9 * k });
    else Object.assign(p, { rx: 6.8 * k, ry: 5.6 * k, hw: (L.broken ? 2.9 : 2.1) * k, hh: (L.broken ? 3.5 : 2.8) * k, fx: (L.broken ? 7.5 : 5.6) * k, fy: 2.4 * k, turf: st === 3 ? (L.fresh ? 0.6 : 0.8) : 0.25, roots: L.fox });
    add('bur' + b.id, `${st}${L.fresh}${L.broken}${L.fed}`, den, p, [9 * k + 4, 9 * k + 4, 7 * k + 2, 5 * k + 2]);
  }
  for (const o of grid.bearDens ?? []) {
    if (o.cave != null) continue;                                    // es una cueva de piedra: el paredón ya es de la sierra
    const st = o.dmg > 0.75 ? 4 : o.prog >= 1 ? 3 : o.prog > 0.5 ? 2 : o.prog > 0.18 ? 1 : 0, sd = seed(o.x, o.y), fresh = tick - (o.used ?? 0) < 1200 || st < 3, bed = o.bed > 0.4, shut = grid.season === 3 && st === 3;
    const p = { cx: o.x * G + 4, foot: o.y * G + 7, sd, side: sd % 2 ? 2 : -2, fresh, straw: bed, shut, roots: st > 1 };
    if (st === 0) Object.assign(p, { fx: 5, fy: 2.4, claws: true });
    else if (st === 1) Object.assign(p, { rx: 9, ry: 4.6, hw: 4.2, hh: 2.6, fx: 8, fy: 3, roots: false });
    else if (st === 2) Object.assign(p, { rx: 11.5, ry: 8.5, hw: 3.8, hh: 4.8, fx: 10, fy: 3.8, turf: 0.62 });
    else if (st === 3) Object.assign(p, { rx: 14.5, ry: 11.5, hw: 4.6, hh: 6.6, fx: 8.5, fy: 3, turf: 0.86 });
    else Object.assign(p, { rx: 13, ry: 6.5, hw: 3, hh: 1.8, fx: 7, fy: 2.4, turf: 0.72 });
    add('den' + o.id, `${st}${fresh}${bed}${shut}`, den, p, [19, 19, 14, 8]);
  }
  for (const b of grid.sowNests ?? []) {
    const old = (tick - b.at) / TICKS_PER_DAY, n = Math.min(6, b.n);
    if (!n || old > 7) continue;
    const gone = Math.max(0, Math.floor((old - 3) * 2) / 9);              // se va deshaciendo de a medio día
    add(`sow${b.x},${b.y}`, `${n}|${gone}`, straw, { cx: b.x * G + 4, foot: b.y * G + 5.5, rx: 3.4 + n * 0.55, ry: 1.9 + n * 0.28, thin: gone, sd: seed(b.x, b.y) }, [11, 11, 6, 6]);
  }
  const cs = grid.critterState;
  for (const n of cs?.tortNests ?? []) add(`tor${n.x},${n.y}`, '', cache, { cx: n.x * G, foot: n.y * G, rx: 3.4, ry: 1.9, sd: seed(n.x, n.y) }, [6, 6, 4, 4]);
  for (const n of cs?.turtleNests ?? []) add(`tur${n.x},${n.y}`, '', cache, { cx: n.x * G, foot: n.y * G, rx: 4.6, ry: 2.6, own: true, tracks: true, sd: seed(n.x, n.y) }, [8, 8, 5, 15]);
  for (const c of grid.critters ?? []) {
    if (c.gone || !NESTY(c)) continue;
    if (c.k === 'crab') { const x = c.home % W, y = (c.home / W) | 0; add(`cra${c.home}`, c.plug ? 1 : 0, cache, { cx: x * G + 4, foot: y * G + 5, rx: 2.9, ry: 1.7, own: true, hole: !c.plug, sd: seed(x, y) }, [5, 5, 4, 4]); }
    else if (c.k === 'duck') add(`duc${c.nx},${c.ny}`, '', straw, { cx: c.nx * G, foot: c.ny * G - 1, rx: 4.2, ry: 2.2, sd: seed(c.nx, c.ny) }, [8, 8, 4, 4]);
    else add(`cai${c.nest.x},${c.nest.y}`, '', straw, { cx: c.nest.x * G, foot: c.nest.y * G - 1, rx: 5.6, ry: 3.3, heap: true, sd: seed(c.nest.x, c.nest.y) }, [10, 10, 6, 6]);
  }
  return list;
}
// Qué hay de esta obra en el punto (X, Y). El resultado se pisa en la próxima llamada.
export function digAt(w, X, Y, white) {
  out.m = 0; out.t = 0; out.lift = 0; out.body = false;
  (w.at ??= w.make(w.p))(X, Y, white);
  return out;
}
// La elegida: el borde amarillo que sigue su forma.
export function drawDigPick(ctx, cam, w) {
  if (!w) return;
  if (!w.edge) {
    const c = document.createElement('canvas'), bw = c.width = w.x1 - w.x0 + 3, bh = c.height = w.y1 - w.y0 + 3, x = c.getContext('2d');
    const inn = (a, b) => { const o = digAt(w, w.x0 - 1 + a, w.y0 - 1 + b, false); return o.body; };
    x.fillStyle = '#f2c94c';
    for (let b = 0; b < bh; b++) for (let a = 0; a < bw; a++) if (!inn(a, b) && (inn(a - 1, b) || inn(a + 1, b) || inn(a, b - 1) || inn(a, b + 1))) x.fillRect(a, b, 1, 1);
    w.edge = c;
  }
  const S = TILE * cam.z / G;
  ctx.drawImage(w.edge, cam.x + (w.x0 - 1) * S, cam.y + (w.y0 - 1) * S, w.edge.width * S, w.edge.height * S);
}

// ---- caminos ----
// El sendero es pasto pisado con la tierra asomando; el de tierra, dos huellas con el lomo en el medio; el de piedra, cantos
// desparejos hundidos en la tierra. Corren de centro a centro de las casillas, también en diagonal, y así doblan en curva.
const HALF = [0, 1.7, 3.1, 0];
export function roadsIn(grid, stone, OX, OY, bw, bh, s) {
  const { road, w, h } = grid, rd = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? road[y * w + x] : 0);
  const tx0 = Math.floor(OX / G) - 1, ty0 = Math.floor(OY / G) - 1, tx1 = Math.floor((OX + bw) / G) + 1, ty1 = Math.floor((OY + bh) / G) + 1;
  let any = false;
  for (let y = ty0; y <= ty1 && !any; y++) for (let x = tx0; x <= tx1; x++) if (rd(x, y)) { any = true; break; }
  if (!any) return null;
  const P = new Float32Array(bw * bh).fill(-9), lvl = new Uint8Array(bw * bh), off = new Float32Array(bw * bh).fill(9);
  const ctr = (x, y) => [x * G + 4 + (hash(x, y, s + 181) - 0.5) * 2, y * G + 4 + (hash(x, y, s + 182) - 0.5) * 2], rad = (x, y) => HALF[rd(x, y)] + (hash(x, y, s + 183) - 0.5) * 0.7;
  const seg = (x, y, x2, y2) => {
    const la = rd(x, y), lb = rd(x2, y2);
    if (!la || !lb || (la === 3 && lb === 3)) return;
    const [ax, ay] = ctr(x, y), [bx, by] = ctr(x2, y2), ra = la === 3 ? rad(x2, y2) : rad(x, y), rb = lb === 3 ? ra : rad(x2, y2), l1 = la === 3 ? lb : la, l2 = lb === 3 ? la : lb;
    const dx = bx - ax, dy = by - ay, LL = dx * dx + dy * dy, len = Math.sqrt(LL) || 1, R = Math.max(ra, rb) + 2;
    for (let Y = Math.max(OY, Math.floor(Math.min(ay, by) - R)); Y < Math.min(OY + bh, Math.max(ay, by) + R); Y++) for (let X = Math.max(OX, Math.floor(Math.min(ax, bx) - R)); X < Math.min(OX + bw, Math.max(ax, bx) + R); X++) {
      const u = X + 0.5 - ax, v = Y + 0.5 - ay, k = LL ? Math.max(0, Math.min(1, (u * dx + v * dy) / LL)) : 0, d = ra + (rb - ra) * k - Math.hypot(u - dx * k, v - dy * k), o = (Y - OY) * bw + X - OX;
      if (d > P[o]) { P[o] = d; lvl[o] = k + (hash(X, Y, s + 184) - 0.5) * 0.5 < 0.5 ? l1 : l2; off[o] = LL ? (u * dy - v * dx) / len : 9; }
    }
  };
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const r = rd(x, y);
    if (!r) continue;
    if (r < 3) seg(x, y, x, y);
    seg(x, y, x + 1, y); seg(x, y, x, y + 1);
    if (!rd(x + 1, y) && !rd(x, y + 1)) seg(x, y, x + 1, y + 1);
    if (!rd(x - 1, y) && !rd(x, y + 1)) seg(x, y, x - 1, y + 1);
  }
  return (X, Y) => {
    out.m = 0;
    const tx = X >> 3, ty = Y >> 3, n1 = vnoise(X / 3.2, Y / 2.8, s + 185) - 0.5, n2 = vnoise(X / 1.8, Y / 1.5, s + 186) - 0.5, g = hash(X, Y, s + 187) - 0.5;
    if (rd(tx, ty) === 3 || rd(tx - 1, ty) === 3 || rd(tx + 1, ty) === 3 || rd(tx, ty - 1) === 3 || rd(tx, ty + 1) === 3) {
      const q = lerpArr(stone, w, h, (X + 0.5) / G, (Y + 0.5) / G) + n1 * 0.28;
      if (q > 0.42) {
        const c = cobble(X, Y, s + 188);
        if (c.gap || (q < 0.52 && c.id < 0.4)) say(M.DIRT, 1 + g); else say(M.STONE, 4.1 + (c.id - 0.5) * 1.1 + c.rim * 0.7);   // en los bordes faltan piedras
        return out;
      }
    }
    const o = (Y - OY) * bw + X - OX, v = P[o] + n1 * 1.7;
    if (v <= 0) return out;
    if (lvl[o] === 1) { if (v + n2 * 3 > 0.75) say(M.TRAIL, 2.8 + n1 * 1.2 + n2 * 1.3 + g * 0.4); return out; }
    const a = Math.abs(off[o]), rut = a > 1 && a < 2.1 && vnoise(X / 7, Y / 7, s + 189) > 0.3;
    if (g < -0.488) say(M.PEBBLE, 4); else say(M.DIRT, 3 + n1 * 1.2 + n2 * 1.1 + g * 0.35 - (rut ? 0.9 : 0) + (a < 0.6 ? 0.35 : 0));
    return out;
  };
}
// Cantos de piedra de forma despareja: la junta (gap), cuál es (id) y si el punto está del lado de la luz (rim).
const cob = { gap: false, id: 0, rim: 0 };
function cobble(X, Y, s) {
  const CW = 4.4, CH = 3.4, cx = Math.floor(X / CW), cy = Math.floor(Y / CH);
  let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0;
  for (let b = cy - 1; b <= cy + 1; b++) for (let a = cx - 1; a <= cx + 1; a++) {
    const x = (a + 0.2 + hash(a, b, s) * 0.6 + (b & 1) * 0.4) * CW, y = (b + 0.25 + hash(a, b, s + 1) * 0.5) * CH, d = Math.hypot(x - X, (y - Y) * 1.2);
    if (d < d1) { d2 = d1; d1 = d; ax = x; ay = y; cob.id = hash(a, b, s + 2); } else if (d < d2) d2 = d;
  }
  cob.gap = d2 - d1 < 0.7; cob.rim = X - ax + (Y - ay) * 1.3 < -0.4 ? 1 : X - ax + (Y - ay) * 1.3 > 1 ? -1 : 0;
  return cob;
}

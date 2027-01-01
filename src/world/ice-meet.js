// Un mutante que nada y el hielo que flota (icebergs.js): no le pasa por encima. Choca, y ahí decide él si lo rodea o lo rompe. Vale para todos los que nadan con ai/mutant-swim.js, también
// los que se agreguen, y para el Kraken. Qué se tomó de lo de verdad: la ballena boreal rompe con la cabeza el hielo que puede, y si es más grueso busca por otro lado; el que está suelto
// se aparta cuando algo pesado lo empuja; y el hielo no se achica parejo: se raja, y al rajado lo parte el golpe que antes aguantaba (ice-break.js).
// · Cada tick (iceMeet): lo que se tocan se separa. El pedazo chico se corre o se deshace; al grande apenas lo mueve.
// · Lo ve venir (iceAhead) y elige (decide): por lo valiente, lo nervioso, lo furioso, lo cansado y lo lastimado que está, y por cuántos golpes le va a costar con la fuerza que tiene.
import { burst, floatText } from '../core/fx.js';
import { mindOf } from '../ai/mind.js';
import { mindOfC } from './critter-mind.js';
import { bergsOf, bergById, radius, firm, fits } from './icebergs.js?v=897';
import { strikeIce } from './ice-break.js?v=897';
import { seaWetAt } from './sea.js';

// a: medio largo · up: cuánto sube el cuerpo desde el agua (de este lado del hielo lo taparía) · hit: fuerza contra el hielo (la escala de iceForce: una dinamita, cerca de 2).
const BODY = { atomo: { a: 2.3, up: 1.3, hit: 0.62 }, coloso: { a: 1.9, up: 1.9, hit: 0.6 }, sobek: { a: 2.05, up: 0.8, hit: 0.5 }, socavon: { a: 0.95, up: 1.1, hit: 0.38 }, encono: { a: 0.95, up: 1.1, hit: 0.38 }, raigon: { a: 0.95, up: 1.1, hit: 0.38 }, amasijo: { a: 0.95, up: 1.1, hit: 0.38 }, engendro: { a: 0.9, up: 1.2, hit: 0.35 }, lobizon: { a: 0.8, up: 0.8, hit: 0.22 }, aracne: { a: 1, up: 0.8, hit: 0.18 }, kraken: { a: 1.9, up: 1.2, hit: 0.6 } }, OTHER = { a: 1.7, up: 1.2, hit: 0.45 };
const SOFT = 0.34, CRACK = 0.12, TRY = 0.08, SEE = 7, REST = 26;           // desde cuánto se parte y cuánto ayuda cada rajadura (como strikeIce); menos de TRY, ni lo intenta; a cuántas casillas lo mira; cada cuánto pega
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
export const bodyOf = (w, e) => BODY[w.get(e, 'Species')?.id] ?? OTHER;
// Lo que ocupa dibujado: el pico del iceberg sube para el fondo, la pared baja para acá, y el que nada adelante sube hasta taparlo.
export function touchIce(b, B, x, y) {
  const R = radius(b), peak = !b.flat && R > 1.05 ? R * b.q * 0.52 + Math.min(84, 14 + R * 25) / 32 : 0, dy = y - b.y;
  const n = Math.max(R * b.q * 1.12, peak) + 0.25, s = R * b.q * 1.12 + (b.flat ? 0.1 : 0.4) + B.up;
  return Math.pow(Math.pow(Math.abs(x - b.x) / (R * 1.14 + B.a), 2.5) + Math.pow(Math.abs(dy) / (dy < 0 ? n : s), 2.5), 0.4);
}
const near = (grid, x, y, far) => bergsOf(grid).filter(b => !b.gone && Math.abs(b.x - x) < far + b.r && Math.abs(b.y - y) < far + b.r);
const force = (b, B) => B.hit / (Math.max(0.3, radius(b)) * (b.flat ? 0.8 : 1.25));
export const blows = (b, B) => 1 + Math.max(0, Math.ceil((SOFT - force(b, B)) / CRACK - (b.crk ?? 0)));

// ---- cada tick ---- Devuelve el hielo grande que toca, o null.
export function iceMeet(grid, p, B, rng, side = 1) {
  let hit = null;
  for (const b of near(grid, p.x, p.y, 4.5)) {
    const u = touchIce(b, B, p.x, p.y); if (u >= 1.03) continue; const big = firm(b); if (big) hit = b; if (u >= 1) continue;
    const s = B.up + b.r, dx = p.x - b.x || 0.01 * side, dy = (p.y - b.y) * ((B.a + b.r) / s), d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, v = Math.min(0.13, 0.02 + (1 - u) * 1.2);
    if (big) {                                                             // al grande apenas lo mueve: el que se corre es él, y un poco de costado, así no queda trabado de frente
      const k = 0.004 / Math.max(0.8, radius(b)); if (Math.hypot(b.vx, b.vy) < 0.012) { b.vx -= nx * k; b.vy -= ny * k; } if (!b.rock) b.rock = 0.25;
      for (const [a, c] of [[nx - ny * 0.35 * side, ny + nx * 0.35 * side], [nx, ny], [-ny * side, nx * side], [ny * side, -nx * side]]) if (seaWetAt(grid, p.x + a * v, p.y + c * v)) { p.x += a * v; p.y += c * v; break; }
    } else if (fits(grid, b, b.x - nx * v, b.y - ny * v)) { b.x -= nx * v; b.y -= ny * v; b.vx = -nx * 0.01; b.vy = -ny * 0.01; b.rock = Math.max(b.rock, 0.4); }
    else { b.m = Math.max(0.02, b.m - 0.08); b.rock = 1; if (rng() < 0.3) burst(b.x, b.y, 'ice', rng); }   // no tiene para dónde correrse: lo aplasta
  }
  return hit;
}

// ---- por dónde nadar ----
// Si de p a q no hay hielo grande en el medio. Si ya lo está tocando, vale alejarse. skip: el que va a romper.
export function iceOn(grid, B, p, q, skip = null) {
  const D = Math.hypot(q.x - p.x, q.y - p.y); if (D < 1e-6) return null; let best = null, bd = 1e9;
  for (const b of near(grid, (p.x + q.x) / 2, (p.y + q.y) / 2, D / 2 + 5)) {
    if (!firm(b) || b.id === skip) continue; let last = touchIce(b, B, p.x, p.y);
    for (let s = 0.4; s <= D + 0.39; s += 0.4) { const f = Math.min(1, s / D), u = touchIce(b, B, p.x + (q.x - p.x) * f, p.y + (q.y - p.y) * f); if (u < 1 && u < last - 1e-4) { if (s < bd) { bd = s; best = b; } break; } last = u; }
  }
  return best;
}
// Para buscar camino: cuán adentro del hielo cae cada casilla (0: agua libre). Entre dos con hielo solo se puede ir para afuera.
export function iceMask(grid, B, skip = null) {
  const L = bergsOf(grid).filter(b => firm(b) && !b.gone && b.id !== skip); if (!L.length) return null; const M = new Float32Array(grid.w * grid.h);
  for (const b of L) { const r = b.r * 1.2 + Math.max(B.a, B.up) + 3; for (let y = Math.max(0, Math.floor(b.y - r)); y <= Math.min(grid.h - 1, b.y + r); y++) for (let x = Math.max(0, Math.floor(b.x - r)); x <= Math.min(grid.w - 1, b.x + r); x++) { const u = touchIce(b, B, x + 0.5, y + 0.5); if (u < 1.05) M[y * grid.w + x] = Math.max(M[y * grid.w + x], 1.06 - u); } }
  return M;
}

// ---- rodearlo o romperlo ----
// Lo piensa una vez por cada uno que se le cruza. mind: { bold, nervous, active } · o: { hot, hp (0 a 1), energy (0 a 1) }.
export function decide(b, B, mind, o, rng) {
  if (force(b, B) < TRY) return 'round';                                   // se le nota que no puede
  const v = mind.bold * 0.55 - mind.nervous * 0.2 + ((mind.active ?? 0.5) - 0.5) * 0.3 + (o.hot ? 0.45 : 0) - (o.hp < 0.45 ? 0.4 : 0) - (o.energy < 0.3 ? 0.3 : 0) - blows(b, B) * 0.11 + (rng() - 0.5) * 0.2;
  return v > 0.08 ? 'break' : 'round';
}
// Un golpe. Devuelve true si lo partió.
export function punch(grid, rng, tick, b, B, p) {
  const out = strikeIce(grid, rng, tick, b, force(b, B), p.x, p.y); floatText(b.x, b.y - 1.4, out ? '¡CRAAAC!' : '¡Crac!', '#dff4ff'); count(grid, out ? 'mutanteRompeHielo' : 'mutanteRajaHielo'); return out;
}
// Lo llama MutantSwim en cada paso, con q, adonde va. Devuelve null: sigue · 'round': hay que buscar otro camino · 'hold': está pegando · { x, y }: se le acerca para pegarle.
export function iceWay(ctx, e, job, M, q, hot) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), B = bodyOf(w, e); M.ice ??= {};
  if (!job.ice) {
    if (tick < (job.look ?? 0)) return null; job.look = tick + 8; const D = Math.hypot(q.x - p.x, q.y - p.y) || 1, f = Math.min(1, SEE / D), b = iceOn(grid, B, p, { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }); if (!b) return null;
    if (M.ice[b.id]?.until > tick) { job.look = tick + 24; return 'round'; }
    const H = w.get(e, 'Health'), how = decide(b, B, mindOf(w, e), { hot, hp: H ? H.hp / H.max : 1, energy: w.get(e, 'Needs').energy }, rng); for (const k in M.ice) if (!(M.ice[k].until > tick)) delete M.ice[k];
    M.ice[b.id] = { how, until: tick + 1500 }; count(grid, how === 'break' ? 'mutanteEligeRomper' : 'mutanteRodeaHielo'); if (how === 'round') { job.look = tick + 24; return 'round'; }
    job.ice = { id: b.id, t: 0, n: 0, max: blows(b, B) * 2 + 1 }; job.next = null;
  }
  const S = job.ice, b = bergById(grid, S.id); const stop = how => { job.ice = null; job.next = null; job.look = tick + 20; return how; }; if (!b || !firm(b)) return stop(null);
  if (++S.t > 500 || S.n >= S.max) { M.ice[b.id] = { how: 'round', until: tick + 1500 }; return stop('round'); }   // se cansó
  job.label = b.flat ? 'Rompe una placa de hielo' : 'Rompe un témpano'; const u = touchIce(b, B, p.x, p.y); if (u > 1.4) job.next = null;
  if (u > 1.12 && job.next == null) {                                      // le pega de costado, que es para donde llega
    const s = p.x < b.x ? -1 : 1, R = (radius(b) * 1.14 + B.a) * 1.02; for (const k of [s, -s]) { const g = { x: b.x + k * R, y: b.y + 0.35 }; if (seaWetAt(grid, g.x, g.y) && (k === s || !iceOn(grid, B, p, g))) return Math.hypot(g.x - p.x, g.y - p.y) < 0.35 ? hit() : g; } return { x: b.x, y: b.y };
  }
  return hit();
  function hit() {
    if (Math.abs(b.x - p.x) > 0.15) p.face = b.x > p.x ? 1 : -1; job.next ??= tick + 10; if (tick < job.next) return 'hold';
    job.hitAt = tick; job.next = tick + REST; S.n++; S.t = 0; const n = w.get(e, 'Needs'); n.energy = Math.max(0.1, n.energy - 0.006); burst((p.x + b.x) / 2, p.y, 'splash', rng);
    if (punch(grid, rng, tick, b, B, p)) { job.look = tick + 12; job.ice = null; } return 'hold';
  }
}
// El Kraken no nada con esa tarea: cuando va a flor de agua lo choca, se corre, y si le sigue estorbando decide.
export function krakenIce(grid, c, rng, tick, wild) {
  const K = c.kr, B = BODY.kraken; if ((c.dp ?? 0) > 0.45) { K.ice = null; return; }
  const b = iceMeet(grid, c, B, rng, c.e % 2 ? 1 : -1); if (!b) { if (K.ice && tick - K.ice.at > 80) K.ice = null; return; }
  if (K.ice?.id !== b.id) K.ice = { id: b.id, at: tick, since: tick, n: 0, how: null }; const S = K.ice; S.at = tick; if (tick - S.since < 40) return;
  S.how ??= decide(b, B, mindOfC(c), { hot: wild, hp: c.vh ?? 1, energy: 1 }, rng); if (S.how !== 'break' || tick < (S.next ?? 0)) return;
  S.next = tick + 40; if (Math.abs(b.x - c.x) > 0.15) c.face = b.x > c.x ? 1 : -1; if (punch(grid, rng, tick, b, B, c)) K.ice = null; else if (++S.n > 6) S.how = 'round';
}

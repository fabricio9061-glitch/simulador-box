// El Pie Grande que aparece solo (pedido del dueño, 30 dic). El que sale del menú Vida vive en la isla como cualquiera; este está de paso.
// · Es uno solo y siempre el mismo: cuando se va se guarda entero (cuerpo, mente, recuerdos) y la próxima vez vuelve él. Si muere, muere: al tiempo llega otro.
// · Llega cada varios días, sin aviso, a lo más cerrado del bosque y donde quien juega no está mirando. Casi siempre al anochecer o con lluvia.
// · Se queda una noche. Si lo ve una persona, se escapa y se va antes.
// · Se va caminando a lo más tupido, y recién ahí deja de estar. NUNCA mientras quien juega lo tiene en pantalla, abierta su ficha o seguido con la cámara.
// grid.bigVisit: { next, odd, e, gone, was } · next: cuándo le toca · odd: esta vez llega a cualquier hora · e: el que está ahora · was: el que se fue, con todo lo suyo.
// En su mente, Brain.eth.visit: { at, until, met, cry, late } · until: hasta cuándo se queda · met: quien juega ya lo encontró · late: último paso en que quien juega lo tenía a la vista.
// Lo que hace mientras está: ai/bigfoot.js (BfLeave es irse).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { spawnAnimal } from '../entities/spawn.js';
import { newBrain, newMover } from './being.js';
import { restBrain } from './soul.js';
import { coverFrom } from '../ai/cover.js?v=852';
import { B } from './biomes.js';
import { isleTile } from './ice-isle.js';
import { homes, woods } from '../ai/bigfoot.js?v=852';

const EVERY = 20, CALM = 120, DENSE = 5;                                  // cada cuántos ticks se mira; cuánto hace que no lo ven para poder irse (12 segundos a x1); árboles alrededor para desaparecer
const at = (w, e) => w.get(e, 'Position'), gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
export const visitOf = (w, e) => w.get(e, 'Brain')?.eth?.visit ?? null;

// Lo más cerrado del monte, lejos de la gente y fuera de la pantalla. Entre los buenos elige uno al azar: no llega siempre al mismo lugar.
function wayIn(w, grid, rng, looked) {
  const H = homes(w).map(h => at(w, h)), P = [...w.query('Person', 'Position', 'Health')].map(o => at(w, o)), L = [];
  for (let y = 5; y < grid.h - 5; y += 3) for (let x = 5; x < grid.w - 5; x += 3) {
    const n = woods(grid, x, y); if (n < 8 || isleTile(grid.map, y * grid.w + x) || looked(x, y)) continue;
    let near = 40; for (const q of H) near = Math.min(near, Math.hypot(q.x - x, q.y - y)); if (near < 14) continue;
    if (P.some(q => Math.hypot(q.x - x, q.y - y) < 14)) continue;
    L.push([n + near * 0.15 + rng() * 5 + (grid.map.bio[y * grid.w + x] === B.forest ? 12 : 0), x, y]);   // lo suyo es el bosque; la selva, si no hay otro monte cerrado
  }
  L.sort((a, b) => b[0] - a[0]);
  for (const [, x, y] of L.slice(0, 12)) { const c = coverFrom(grid, { x, y }, null, 3, 1); if (c && !looked(...c)) return c; }
  return null;
}
function arrive(w, grid, tick, rng, V, [x, y]) {
  let e;
  if (V.was) {
    e = V.was.e; for (const [k, d] of Object.entries(V.was.has)) w.add(e, k, k === 'Brain' ? newBrain(d) : d);
    const p = at(w, e), a = w.get(e, 'Age'); p.x = x + 0.5; p.y = y + 0.5; if (a) a.ticks += tick - V.gone;
    w.add(e, 'Mover', newMover({ path: [], run: false })); w.get(e, 'Brain').nextThink = tick; V.was = null;
  } else e = spawnAnimal(w, rng, 'bigfoot', x, y, { ageFrac: 0.25 + rng() * 0.25 });
  const M = (w.get(e, 'Brain').eth ??= {}); M.lair = null; M.seen = null; M.bother = 0; M.foot = null; M.howlAt = tick + 120 + Math.floor(rng() * 300);
  M.visit = { at: tick, until: tick + Math.round((0.5 + rng() * 0.35) * TPD), n: (M.visit?.n ?? 0) + 1 };
  V.e = e; const E = (grid.eth ??= {}); E.pieGrandeLlega = (E.pieGrandeLlega ?? 0) + 1;
}
function leave(w, grid, tick, rng, V, e) {
  const has = {}; for (const [k, s] of w.stores) if (s.has(e)) has[k] = k === 'Brain' ? JSON.parse(JSON.stringify(restBrain(s.get(e)))) : k === 'Mover' ? {} : JSON.parse(JSON.stringify(s.get(e)));
  w.destroy(e); V.was = { e, has }; V.gone = tick; V.e = null; plan(V, tick + (3 + rng() * 3) * TPD, rng); const E = (grid.eth ??= {}); E.pieGrandeSeFue = (E.pieGrandeSeFue ?? 0) + 1;
}
const plan = (V, next, rng) => { V.next = Math.round(next); V.odd = rng() < 0.12; };

// Cada tick (main.js). player: { sees(x, y): esa casilla se ve en la pantalla · on(e): su ficha está abierta o la cámara lo sigue · any(x, y): lo mismo que sees, aunque esté muy alejada }
export function visitSystem(w, grid, tick, rng, { hour, rain }, player) {
  if (tick % EVERY || grid.lifeless || grid.arena) return;
  let V = grid.bigVisit; if (!V) { V = grid.bigVisit = { e: null, was: null }; plan(V, tick + (1.5 + rng() * 2) * TPD, rng); }
  if (V.e == null) {
    if (tick < V.next || !(V.odd || rain || hour >= 18.5 && hour < 21.5)) return;
    const c = wayIn(w, grid, rng, (x, y) => player.sees(x, y)); if (c) arrive(w, grid, tick, rng, V, c); else V.next = tick + Math.round(TPD / 8);   // no hay bosque, o lo está mirando: más tarde
    return;
  }
  const e = V.e;
  if (!w.has(e, 'Health') || w.has(e, 'Carcass')) { V.e = null; plan(V, tick + (8 + rng() * 6) * TPD, rng); return; }   // murió: algún día llegará otro
  const b = w.get(e, 'Brain'), M = (b.eth ??= {}), S = M.visit; if (!S) { V.e = null; return; }
  const p = at(w, e), m = w.get(e, 'Mover');
  if (player.on(e) || (S.met ? player.any : player.sees)(p.x, p.y)) S.late = tick;
  if (M.seen && tick - M.seen.at < EVERY && S.until > tick) S.until = tick;                                       // lo vio una persona: se escapa
  if (tick < S.until || tick - (S.late ?? -1e9) < CALM || b.mad || m.aloft || m.swim) return;
  if (M.seen && tick - M.seen.at < 60 || woods(grid, Math.floor(p.x), Math.floor(p.y), 2) < DENSE) return;         // desaparece entre los árboles, nunca en un claro ni delante de alguien
  for (const o of w.query('Person', 'Brain', 'Position')) { const q = w.get(o, 'Brain'); if (!q.asleep && !q.inside && gap(at(w, o), p) < 9) return; }
  leave(w, grid, tick, rng, V, e);
}
// Quien juega lo tocó en el mapa. Devuelve si es el que anda suelto (el del menú no cuenta para el logro).
export function metBigfoot(w, e) { const S = e != null && w.has(e, 'Health') ? visitOf(w, e) : null; if (S) S.met = 1; return !!S; }

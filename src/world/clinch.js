// Agarrar con una mano y pegar con la otra (el dueño, 30 dic: «Puede agarrar con una mano y golpear con la otra?»). Vale para la gente de cualquier raza, el gorila, el mono,
// Pie Grande y los mutantes que tienen manos (HANDS): un cuerpo nuevo con manos se anota ahí y ya lo hace.
// Lo decide cada uno cuando el golpe le llega (felt.js avisa): pesan su coraje, si es más fuerte que el otro, si tiene la mano libre y si el otro es de un tamaño que se pueda sujetar.
// El sujetado no puede irse: queda al alcance y, si corre, lo frena la mano del otro. Él también decide: forcejea cada tanto, y el más fuerte o el más asustado zafa antes. Una piña
// suya bien puesta hace que el otro lo suelte. El que sujeta y el sujetado se ven en render/gestures.js (folkGesture: clinch y caught), beasts.js y primate.js.
// Dura unos segundos y no se guarda con la partida.
import { mindOf } from '../ai/mind.js';
import { mindOfC } from './critter-mind.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { news } from './felt.js';
import { halfX } from './frenzy.js';
import { armKind } from './melee.js?v=717';
import { forceOf } from './mettle.js?v=717';
import { FEET } from './solid.js';
import { openWay } from './height.js';

export const HANDS = new Set(['human', 'gorilla', 'coloso', 'lobizon', 'engendro', 'socavon', 'encono', 'raigon', 'bigfoot', 'monkey']);
export const EAGER = { k: 1 };                                               // para las pruebas: con más, se agarran más seguido
export const COUNT = { sujeta: 0, zafa: 0, suelta: 0, afloja: 0 };                   // para las pruebas
const BY = new Map(), OF = new Map(), LAST = 42, MOST = 260, REST = 90;   // BY: por el que sujeta; OF: por el sujetado · LAST: cuánto lo tiene sin volver a pegarle · MOST: como mucho, por más ganas que tenga (se le cansa la mano) · REST: cuánto espera para agarrar de nuevo
const TIRED = new Map();
const crit = (w, k) => w.get(k, 'Critter') ?? null, at = (w, k) => crit(w, k) ?? w.get(k, 'Position'), idOf = (w, k) => crit(w, k)?.k ?? w.get(k, 'Species')?.id;
const alive = (w, k) => { const c = crit(w, k); return c ? !c.gone && !c.away : w.has(k, 'Health') && w.has(k, 'Position') && !w.has(k, 'Carcass') && w.get(k, 'Health').hp > 0; };
const young = (w, k) => { const c = crit(w, k); return c ? !!c.young : lifeStage(w, k) === 'young'; };
const soul = (w, k) => (crit(w, k) ? mindOfC(crit(w, k)) : mindOf(w, k));
// Lo que siente ahora contra ese: la bronca, el miedo y lo lastimado que está (0 a 1).
function feels(w, k, foe) {
  const c = crit(w, k), b = c ?? w.get(k, 'Brain'), I = b?.ire?.foe === foe ? b.ire : null, H = c ? null : w.get(k, 'Health'), one = v => Math.max(0, Math.min(1, v || 0));
  return { ...soul(w, k), anger: one(I ? I.v : b?.brawl?.who === foe ? 0.65 : w.get(k, 'Mood')?.stress), fear: one(I?.fear), hurt: one(1 - (c ? c.vh ?? 1 : H.hp / H.max)) };
}
// Cuánta fuerza hace: lo que le queda de vida, su coraje y lo fuerte que nació.
const might = (w, k) => { const c = crit(w, k), H = c ? null : w.get(k, 'Health'); return (c ? 25 * (c.vh ?? 1) : H.hp) * (0.7 + soul(w, k).bold * 0.6) * forceOf(w, c ?? k); };
const share = (w, a, b) => { const x = might(w, a), y = might(w, b); return x / Math.max(0.01, x + y); };

export const gripBy = k => BY.get(k) ?? null, gripOn = k => OF.get(k) ?? null;   // a quién tiene agarrado este · quién lo tiene agarrado
function drop(G, tick, why) { BY.delete(G.by); OF.delete(G.who); TIRED.set(G.by, tick + REST); if (why) COUNT[why]++; }
export function letGo(k, tick = 0) { for (const G of [BY.get(k), OF.get(k)]) if (G) drop(G, tick); }   // se terminó la pelea

// ¿Tiene una mano libre para sujetar? El que lleva arma o escudo, no; el que tiene un arma en la mano ya la usa para pegar.
function freeHand(w, k) {
  if (!HANDS.has(idOf(w, k)) || young(w, k)) return false; const c = crit(w, k); if (c) return !(c.z > 0.3) && !c.climb && !c.mad?.z;
  const b = w.get(k, 'Brain'), m = w.get(k, 'Mover'); if (!b || b.asleep || b.mad?.z || b.eth?.club > 0 || m?.aloft || m?.swim) return false;
  return !w.has(k, 'Person') || armKind(w, k) === 'fists' && !w.has(k, 'Soldier') && !b.gear;
}
function tries(w, tick, rng, by, x) {
  const old = OF.get(by); if (old?.who === by && old.by === x) {           // el sujetado le pegó al que lo tiene: capaz que afloja la mano
    if (rng() < 0.15 + 0.5 * share(w, by, x) * (1 - soul(w, x).bold * 0.5)) drop(old, tick, 'suelta'); return;
  }
  const G = BY.get(by); if (G) { if (G.who === x) G.hit = tick; return; }
  if (OF.has(by) || OF.has(x) || BY.has(x) || tick < (TIRED.get(by) ?? 0) || !freeHand(w, by)) return;
  const c = crit(w, x), a = crit(w, by), p = at(w, by), q = at(w, x), size = halfX(w, c ?? x) / Math.max(0.05, halfX(w, a ?? by)); if (size < 0.4 || size > 1.6 || (c?.z ?? 0) > 0.4 || w.get(x, 'Mover')?.aloft) return;
  if (Math.abs(p.y - q.y) > 0.5 || Math.abs(p.x - q.x) < 0.15) return;     // de costado: a uno que está justo atrás o adelante no lo agarra
  const M = feels(w, by, x), want = 0.12 + (M.bold - 0.45) * 0.7 + (share(w, by, x) - 0.5) * 0.7 + (M.anger - 0.3) * 0.3 - M.fear * 0.25 - M.hurt * 0.2; if (rng() > want * EAGER.k) return;
  const room = (halfX(w, a ?? by) + halfX(w, c ?? x)) * 0.85 + 0.12;       // ni encimados ni más lejos de lo que da el brazo
  const N = { by, who: x, px: p.x, qx: q.x, at: tick, hit: tick, room, reach: Math.max(room + 0.1, Math.min(Math.abs(p.x - q.x) + 0.05, room + (w.has(by, 'Person') ? 0.12 : 0.35))) }; N.back = answers(w, N); BY.set(by, N); OF.set(x, N); COUNT.sujeta++;   // la gente tiene el brazo corto: lo arrima
  if (w.has(by, 'Person') && rng() < 0.4) floatText(p.x, p.y - 1.2, '¡Vení acá!');
}
// Cada tanto los dos lo vuelven a pensar. El sujetado: ¿le contesta a las piñas o trata de zafar? El que sujeta: ¿lo sigue teniendo? El asustado o el lastimado lo suelta; al que tiene bronca le cuesta.
function answers(w, G) { const M = feels(w, G.who, G.by); return M.bold + M.anger * 0.35 - M.nervous * 0.3 - M.fear * 0.4 - M.hurt * 0.4 > 0.38; }
function tiresOf(w, G) { const M = feels(w, G.by, G.who); return 0.05 + (M.nervous - M.bold) * 0.25 + M.hurt * 0.25 + M.fear * 0.25 - M.anger * 0.12; }
export function clinchTick(w, grid, rng, tick) {
  for (const f of news()) if (f.by != null && f.k !== f.by && tick - f.at < 3 && alive(w, f.by) && alive(w, f.k)) tries(w, tick, rng, f.by, f.k);
  if (TIRED.size > 400) TIRED.clear();
  for (const G of [...BY.values()]) {
    if (tick < G.at || tick - G.hit > LAST || tick - G.at > MOST || !alive(w, G.by) || !alive(w, G.who) || !freeHand(w, G.by)) { drop(G, tick); continue; }
    const p = at(w, G.by), q = at(w, G.who), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), b = w.get(G.who, 'Brain');
    G.px = p.x; G.qx = q.x; G.now = tick;
    if (d > G.reach + 1 || b?.inside || w.get(G.who, 'Mover')?.aloft) { drop(G, tick); continue; }
    if ((tick - G.at) % 8 === 7) {                                         // forcejea: el fuerte zafa por fuerza y el asustado porque no para de tironear
      if (rng() < (0.08 + 0.4 * share(w, G.who, G.by)) * (0.8 + soul(w, G.who).nervous * 0.4) * (G.back ? 0.5 : 1.25)) { drop(G, tick, 'zafa'); if (w.has(G.who, 'Person') && rng() < 0.6) floatText(q.x, q.y - 1.2, '¡Soltame!'); if (b) b.reel = tick; continue; }
      if (rng() < tiresOf(w, G)) { drop(G, tick, 'afloja'); continue; }
      G.back = answers(w, G);
    }
    if (d > G.reach && d > 0) {                                            // la mano no lo deja irse
      const k = G.reach / d, nx = p.x + dx * k, ny = p.y + dy * k, X = Math.floor(nx), Y = Math.floor(ny);
      if (grid.inside(X, Y) && grid.passable(X, Y) && openWay(grid, q.x, q.y + FEET, nx, ny + FEET)) { q.x = nx; q.y = ny; } else { drop(G, tick); continue; }
    }
    else if (Math.abs(dx) < G.room - 0.05) {                               // muy pegados: de a poco lo pone a la distancia del brazo
      const nx = q.x + (dx < 0 ? -0.04 : 0.04); if (grid.inside(Math.floor(nx), Math.floor(q.y)) && grid.passable(Math.floor(nx), Math.floor(q.y)) && openWay(grid, q.x, q.y + FEET, nx, q.y + FEET)) q.x = nx;
    }
    if (!crit(w, G.by) && Math.abs(dx) > 0.05) { p.face = dx > 0 ? 1 : -1; if (w.has(G.by, 'Person')) p.dir = 'side'; }
    if (Math.abs(dx) > 0.05 && w.has(G.who, 'Person') && !w.get(G.who, 'Mover')?.path.length) { q.face = dx > 0 ? -1 : 1; q.dir = 'side'; }
  }
}

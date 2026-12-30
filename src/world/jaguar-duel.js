// Dos jaguares machos en la misma zona. Casi siempre alcanza con mostrarse los dientes: en el Pantanal los machos rara vez llegan a pegarse
// (ielc.libguides.com/sdzg/factsheets/jaguar). Se plantan de costado, gruñen y cada uno se fija si puede con el otro; si ninguno cede, van a los
// zarpazos hasta que uno se cansa o le duele demasiado. Con qué golpe pega cada uno: ai/fight-moves.js; cómo se ve: render/jaguar-acts.js.
import { burst, floatText } from '../core/fx.js';
import { hurtF, DEFENSE, BODY } from '../ai/fight.js';
import { bout, pickBoth, landed, hugging, HUG } from '../ai/fight-moves.js?v=715';
import { forceOf } from './mettle.js?v=715';
import { might, beat } from '../ai/relations.js';
import { mindOfC } from './critter-mind.js';
import { tickNow } from '../ai/mind.js';
import { calmOf, madOf } from './mad.js';
import { tally } from '../ai/wild-ethology.js';

const FACE = 0.98, FIGHT = 0.96;                                           // a cuántas casillas queda cada uno del otro: FACE, cada uno hasta el medio; FIGHT, los dos juntos
const free = c => !c.gone && !calmOf(c, tickNow()) && !madOf(c, tickNow()) && !c.young && !c.cp && !c.wrath && c.s === 'walk' && (c.z ?? 0) < 0.3;
export function startDuel(a, b, tick) {
  const D = { a, b, stage: 'come', from: tick, t: 0, next: 0, hitAt: -99, hit: null, mv: null, did: null, hurt: [0, 0], blows: 0, talk: 70 };
  a.clash = b.clash = D; a.trk = b.trk = false;
}
const stop = D => { for (const c of [D.a, D.b]) { if (c.clash === D) c.clash = null; c.spo = null; } };
// Un tick del duelo, para uno de los dos. leave(gana, pierde): qué pasa con la zona. Devuelve true mientras dura.
export function duelStep(w, grid, rng, o, tick, leave) {
  const D = o.clash; if (!D) return false;
  const k = o === D.a ? 0 : 1, foe = k ? D.a : D.b;
  if (foe.clash !== D || !free(o) || !free(foe) || tick - (D.seen?.[1 - k] ?? D.from) > 40) { stop(D); return false; }   // uno se distrajo con otra cosa
  (D.seen ??= [D.from, D.from])[k] = tick;
  if (D.tick !== tick) { D.tick = tick; advance(w, grid, rng, D, tick, leave); if (o.clash !== D) return true; }
  const side = o.x < foe.x || (o.x === foe.x && k === 0) ? -1 : 1, cx = (D.a.x + D.b.x) / 2, cy = (D.a.y + D.b.y) / 2, close = D.stage === 'fight';
  const since = tick - D.hitAt, push = close && since < 7 && !hugging(D, tick) ? (D.hit === k ? 0.14 : -0.1) : 0;   // al que le dan recula
  const half = close ? hugging(D, tick) ? HUG * 0.9 : FIGHT / 2 + 0.06 : FACE, X = cx + side * (half + push), dx = X - o.x, dy = cy - o.y, d = Math.hypot(dx, dy), v = close ? 0.045 : 0.028;
  if (d > 0.02) { const q = Math.min(1, v / d), nx = o.x + dx * q, ny = o.y + dy * q; if (grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { o.x = nx; o.y = ny; } }
  o.face = -side; o.tx = o.x; o.ty = o.y; o.t = Math.max(o.t ?? 0, 30); o.look = { x: foe.x, y: foe.y, until: tick + 20 };
  const blow = { hit: since < 12 && D.hit !== k, move: D.mv?.[k], next: close ? D.next : undefined };
  if (D.did) landed(blow, D.hitAt, D.did[k], D.hit !== k); if (D.hit === k) blow.reel = D.hitAt;
  o.spo = bout(w, o, foe, D.stage, blow);
  return true;
}
function advance(w, grid, rng, D, tick, leave) {
  const { a, b } = D, dist = Math.hypot(a.x - b.x, (a.y - b.y) * 2); D.t++;
  if (D.stage === 'come') {
    if (dist < FACE * 2 + 0.5) { D.stage = 'face'; D.t = 0; D.talk = 80 + Math.floor(rng() * 70); } else if (D.t > 320) stop(D);   // hay agua o algo en el medio
    return;
  }
  const end = (lose, fought) => { const L = lose ? b : a, W = lose ? a : b; beat(W, L, tick); stop(D); tally(grid, fought ? 'jaguarPelea' : 'jaguarCede'); leave(W, L); };
  const pa = might(a, b, tick), pb = might(b, a, tick);
  if (D.stage === 'face') {
    if (D.t === 8) floatText(a.x, a.y - 1.2, '¡Rrraaar!', '#ffd890'); if (D.t === 44) floatText(b.x, b.y - 1.2, '¡Rrraaar!', '#ffb070');
    if (D.t < D.talk) return;
    const will = (c, me, him) => me - him + 0.55 * mindOfC(c).bold - 0.35 * mindOfC(c).nervous + rng() * 0.35, wa = will(a, pa, pb), wb = will(b, pb, pa);   // ¿puedo con ese?
    if (Math.min(wa, wb) < 0.3) { end(wa < wb ? 0 : 1, false); return; }
    D.stage = 'fight'; D.next = tick + 14; D.mv = pickBoth({ w, rng }, a, b); return;
  }
  if (tick < D.next) return;
  const v = rng() < pb / (pa + pb) ? 0 : 1, vic = v ? b : a, att = v ? a : b;
  D.did = D.mv; D.mv = pickBoth({ w, rng }, a, b); D.hitAt = tick; D.hit = v; D.next = tick + 22 + Math.floor(rng() * 14); D.blows++;
  const part = DEFENSE.jaguar.hit * forceOf(w, att) * 0.3 * (0.6 + 0.7 * rng()) / BODY.jaguar; D.hurt[v] += part;   // se cuidan: un jaguar herido no caza
  hurtF(w, vic, part * BODY.jaguar, 'otro jaguar'); burst(vic.x, vic.y - 0.3, 'dust'); if (rng() < 0.6) floatText(vic.x, vic.y - 1, '¡Zas!', '#ffb070');
  if (vic.gone || (vic.vh ?? 1) < 0.45 || D.hurt[v] > 0.1 + 0.2 * mindOfC(vic).bold || (D.blows >= 7 && D.hurt[v] >= D.hurt[1 - v])) end(v, true);
}

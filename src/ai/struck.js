// Al que le pegan, primero se ocupa del que le pega.
//
// Hasta la v666 el que estaba cazando, comiendo o durmiendo muchas veces seguía con lo suyo mientras otro lo atacaba. Lo vio el dueño con el atomosaurio y pidió que valga
// para todos (30 dic). Lo que hace cada uno lo sigue decidiendo cada uno, con su enojo y su miedo (ai/temper.js): se da vuelta y pelea, o se va. Lo que ya no puede es ignorarlo.
//
// · struck: lo llama todo el que pega, por hooks.struck (world/mad.js). Anota quién fue (foeHit, en el Brain o en la criatura chica) y ahí mismo decide. Un ataque nuevo
//   tiene que llamarlo; el que pasa por strike o handled (ai/temper.js) ya lo hace.
// · foeHitting: quién le está pegando ahora, o null. Se le pasa si el otro muere, se aleja o hace rato que no lo toca.
// · struckScores: mientras dure, no hay comida, agua, sueño ni caza que valga; solo defenderse o escapar (ai/utility.js). Los mutantes no escapan: ai/mutant-mind.js.
// La gente contra la gente tiene lo suyo (world/invaders.js, ai/jobs/brawl-jobs.js) y no pasa por acá.
import { SPECIES } from '../data/species.js';
import { hooks, madOf, calmOf } from '../world/mad.js';
import { at, aliveX, byKey, keyOf, idOf, youngX, provoke, standsUp, stirred, letGo, canTurn, raging, TEMPER } from './temper.js';
import { runAway } from './witness.js';
import { felt } from '../world/felt.js';

const HOLD = 150, FAR = 13, GRUDGE = 600, HUNT = 30;                      // cuánto le dura y hasta qué distancia; en los mutantes, bastante más
const isE = x => typeof x === 'number', holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mutant = (w, x) => (isE(x) ? !!SPECIES[idOf(w, x)]?.mutant : !!x.kr);   // el Kraken es una criatura del mar: world/kraken.js

export function foeHitting(w, x, tick) {
  const S = holder(w, x)?.foeHit; if (!S) return null;
  const big = mutant(w, x), F = byKey(w, S.k);
  if (tick < S.at || tick - S.at > (big ? GRUDGE : HOLD) || !aliveX(w, F) || gap(at(w, F), at(w, x)) > (big ? HUNT : FAR)) { holder(w, x).foeHit = undefined; return null; }
  return F;
}
// ¿Ya está peleando con ese? (lo caza, lo enfrenta, se le planta por la comida)
export function facing(w, x, foe) {
  const k = keyOf(foe), H = holder(w, x);
  if (!isE(x)) return H.wrath && H.ire?.foe === k || H.prey != null && (H.prey.c === foe || H.prey.e === k || H.prey.q === k);
  const j = H.job; return !!j && (j.foe === k || j.target === k || j.prey === k);
}
hooks.struck = struck;
export function struck(w, tick, x, by, frac = 0.1) {
  if (x == null || by == null || x === by || !aliveX(w, x) || !aliveX(w, by)) return;
  felt(x, by, at(w, by), tick);
  const H = holder(w, x), k = keyOf(by), big = mutant(w, x), person = isE(x) && w.has(x, 'Person'); if (!H || madOf(H, tick) || person && isE(by) && w.has(by, 'Person')) return;
  const old = foeHitting(w, x, tick);                                     // si le pegan varios, no se marea: sigue con el que tiene encima
  if (old != null && keyOf(old) !== k && tick - H.foeHit.at < (big ? 120 : 40) && gap(at(w, old), at(w, x)) < (big ? 8 : 2.5)) return;
  H.foeHit = { k, at: tick }; const busy = facing(w, x, by);
  if (isE(x)) { if (!H.inside) H.asleep = false; H.resting = false; if (!busy) H.nextThink = tick; }
  if (big) { const M = H.eth; if (M) { M.roar = false; if (M.skip) delete M.skip[k]; } return; }
  if (person || busy) return;
  if (!calmOf(H, tick) && !youngX(w, x)) {
    if (H.ire?.why === 'caza' && H.ire.foe !== k) return;                 // van por su cría: eso le importa más que el golpe
    provoke(w, x, by, 0.3 + frac * 3, tick, 'dolor'); stirred(w, x, by, frac, tick);
    if (standsUp(w, x, by, tick)) {
      if (isE(x)) { H.retreat = null; return; }
      letGo(x); if (raging(x) || canTurn(x)) return;
    }
  }
  runAway(w, x, by, tick); if (isE(x)) (H.cooldown ??= {}).Hunt = Math.max(H.cooldown.Hunt ?? 0, tick + 300);
}

// Lo que sirve para defenderse, para escapar o para no morir quemado. Todo lo demás espera.
const DEF = new Set(['Flee', 'FleeFire', 'Retreat', 'Hide', 'Defend', 'Stand', 'Repel', 'Succor', 'Protect', 'Threaten', 'Charge', 'LeadAway', 'Contest', 'Frenzy', 'Zombie', 'StandGround', 'FaceOff', 'Mob', 'Hold', 'PlayDead', 'DiveAway', 'TreeHide', 'DenHide',
  'HoleUp', 'InHole', 'TakeCover', 'Shoot', 'ShootShip', 'Evacuate', 'Rescue', 'Brawl', 'March', 'Raid', 'Morph', 'PetHiss', 'Heed', 'BfHide', 'BearDuel', 'InArms']);
export function struckScores(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'); if (!b.foeHit || mutant(w, e)) return;
  const F = foeHitting(w, e, tick); if (F == null || b.crossing || w.get(e, 'Mover')?.swim) return;   // nadando, primero la orilla
  const j = b.job, own = facing(w, e, F) ? j.type : null; let top = 0;
  for (const k in o) if (o[k] > 0) { if (!DEF.has(k) && k !== own) o[k] = 0; else if (o[k] > top) top = o[k]; }
  if (top > 0.7) return;
  if (tick < (b.cooldown?.Retreat ?? 0)) {                               // no tiene por dónde irse: acorralado, hasta el manso pelea
    if (TEMPER[idOf(w, e)] && !youngX(w, e) && !w.get(e, 'Livestock')?.penned) { stirred(w, e, F, 0, tick, true); if (b.ire) { o.Charge = 2.4; return; } }
    o.Wander = 1; return;
  }
  const q = at(w, F); b.retreat = { x: q.x, y: q.y, until: tick + 90 }; o.Retreat = 2.4;
}

// Los que van en un barco grande (el de carga y el ballenero) se defienden de un mutante que los ataca. Lo pidió el dueño (30 dic): hasta la v685 seguían como si nada.
// Cada uno decide por su cuenta, por su valor, sus nervios, cómo está y lo que tiene a mano:
// · pelea: el arponero del ballenero tira los arpones; el que tiene arco, ballesta o rayo dispara; los demás, desde la borda, con su lanza, con las lanzas de a bordo o con el bichero.
//   El bichero es el palo con punta de hierro que lleva todo barco para arrimarse al muelle, y con él y con las lanzas las tripulaciones de antes frenaban a los que querían subir.
// · se agarra: el que tiene miedo se cubre y espera. Un golpe puede quebrar al valiente, o hacer que el miedoso pelee porque no hay adónde irse.
// El barco también decide, según lo que quieran los de a bordo: el ballenero corta lo que lleva atado y pelea, o se vuelve; el de carga no frena, y si está más cerca de casa pega la vuelta.
// El mutante también siente: si le duele bastante, lo suelta (world/sea-giant.js y world/kraken.js preguntan con hadEnough).
// Todo queda en Boat.def y en job.ward, y se guarda con la partida.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst, floatText } from '../core/fx.js';
import { BODY, hurtF } from '../ai/fight.js';
import { mindOf, aName } from '../ai/mind.js';
import { feel } from './feelings.js';
import { nameOf } from './family.js';
import { skill, practice } from './skills.js';
import { allVillages } from './kingdoms.js';
import { armedOf } from './armed.js';
import { aim, arrowDamage, bowOdds, bowReady, shotLands, RANGE } from './bow.js?v=820';
import { raceArmOf, volley } from './race-strike.js?v=820';
import { hooks } from './mad.js';
import { seaTouch } from './sea-giant.js';
import { aboard, krakens } from './kraken.js?v=820';
import { breakOff } from './whaling.js?v=820';

export const BIG = new Set(['cargo', 'whaler']);
export const manned = bt => !!bt && (BIG.has(bt.kind) || !!bt.war);          // los que se defienden: los grandes y el bote de guerra, que lleva tres armados
const SEEN = 40, CALM = 90, LANDS = 6, HARPOON = 5.4, NEAR = 1.36;         // cuánto tarda en olvidarse de que lo vio y de que lo atacó; en qué tick llega el lanzazo; hasta dónde vuela el arpón; qué tan pegado tiene que estar para llegarle desde la borda
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; }, gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), isE = x => typeof x === 'number';
const cap = s => s[0].toUpperCase() + s.slice(1);
const foeOf = (w, k) => (k == null ? null : w.get(k, 'Critter') ?? (w.has(k, 'Position') && w.has(k, 'Health') && !w.has(k, 'Carcass') ? k : null));
const placeOf = (w, x) => (isE(x) ? w.get(x, 'Position') : x), idOf = (w, x) => (isE(x) ? w.get(x, 'Species').id : x.k);
const lifeOf = (w, x) => (isE(x) ? w.get(x, 'Health').max : BODY[x.k]);

// ¿Ya le dolió bastante lo que le hicieron desde ese barco? El valiente y el furioso aguantan más. big: lo que aguanta de más el Kraken, que ya lo tiene abrazado.
export function hadEnough(w, b, x, bold, hot, big = 1) { const D = w.get(b, 'Boat')?.def; return !!D && (D.took ?? 0) > lifeOf(w, x) * (0.05 + 0.06 * bold) * (hot ? 1.5 : 1) * big; }
// El golpe contra el casco: lo sienten todos, y alguno se lastima.
export function rammed(w, grid, b, e, tick, rng, cause) {
  const bt = w.get(b, 'Boat'), D = bt.def ??= { t0: tick, took: 0 }; D.e = e; D.at = D.ram = tick; D.rams = (D.rams ?? 0) + 1; bt.sway = 1;
  if (bt.kind === 'whaler') bt.hull = Math.max(0.1, (bt.hull ?? 1) - 0.08 - rng() * 0.08);
  const on = aboard(w, b), o = on[Math.floor(rng() * on.length)];
  for (const q of on) w.get(q, 'Brain').reel = tick;
  if (o != null && rng() < 0.45) { const H = w.get(o, 'Health'); H.hp -= H.max * (0.05 + rng() * 0.1); H.cause = cause; D.hurt = o; count(grid, 'tripulanteGolpeado'); }
}

// ---- lo que decide cada uno ----
function resolve(w, e, bt, k, D) {
  const m = mindOf(w, e), H = w.get(e, 'Health'), armed = armedOf(w, e) >= 1 || bowReady(w, e) || !!raceArmOf(w, e);
  const v = m.bold - (m.nervous - 0.5) * 0.35 + (armed ? 0.2 : 0) + (bt.kind === 'whaler' ? k === 0 ? 0.2 : 0.1 : 0) + (D.ram ? 0.12 : 0) - (H.hp < H.max * 0.5 ? 0.3 : 0);   // en el ballenero hay con qué; ya chocado, no hay adónde irse
  return v > 0.5 ? 'fight' : 'hide';
}
const SAY = { harpoon: 'Le tira arpones', bow: 'Le dispara desde el barco', far: 'Le dispara desde el barco', lance: 'Se defiende con la lanza desde la borda', hook: 'Lo aparta con el bichero', ready: 'Lo espera desde la borda' };
const farReady = (w, e) => { const A = raceArmOf(w, e); return !!A?.far && (!!A.beam || (w.get(e, 'Soldier').bolts ?? 0) > 0); };   // sin virotes, la ballesta no sirve
const tools = (w, e, bt, k) => (bt.kind === 'whaler' && k === 0 ? 'harpoon' : farReady(w, e) ? 'far' : bowReady(w, e) ? 'bow' : bt.kind === 'whaler' || armedOf(w, e) >= 1 ? 'lance' : 'hook');

// Le llegó un golpe al mutante.
function wound(C, D, e, x, v, how) {
  const { w, grid, rng, tick } = C, q = placeOf(w, x), M = lifeOf(w, x); if (isE(x)) v = Math.min(v, M * 0.03);
  D.took = (D.took ?? 0) + v; D.by = e; burst(q.x, q.y - 0.4, 'dust', rng); count(grid, `tripulacion:${how}`); practice({ w, tick, village: C.v, grid }, e, 'hunt', 0.012);
  if (hurtF(w, x, v, 'cazado')) { D.dead = true; return; } if (isE(x)) w.get(x, 'Brain').reel = tick;
  hooks.struck?.(w, tick, x, e, v / M);
}
// Un paso del que pelea.
function fightOn(C, D, e, k, x, near) {
  const { w, grid, rng, tick, bt } = C, B = w.get(e, 'Brain'), job = B.job, W = job.ward, p = w.get(e, 'Position'), q = placeOf(w, x), d = gap(p, q), T = W.tool = W.shot || W.hurl || W.hit != null ? W.tool : tools(w, e, bt, k);
  p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; job.act = 'guard'; job.label = W.said = T === 'lance' && raceArmOf(w, e) && !raceArmOf(w, e).far ? `Se defiende con su ${raceArmOf(w, e).name} desde la borda` : SAY[T];
  if (T === 'far' && isE(x)) { const got = volley({ ...C, clock: null }, e, x, W); job.act = W.act ?? 'guard'; job.aimAt = W.aimAt; if (got > 0) wound(C, D, e, x, 20 * got, 'dispara'); if (got != null) return; }
  if (T === 'bow') {
    const c = { w, grid, rng, tick };
    if (W.shot) { job.act = 'bow'; job.aimAt = W.aimAt; const r = shotLands(c, e, W, q.x, q.y); if (r) wound(C, D, e, x, arrowDamage(rng), 'flecha'); return; }
    if (tick >= (W.cd ?? 0) && d < RANGE + 0.8) { aim(c, e, W, q.x, q.y, rng() < bowOdds(0.72 + skill(w, e, 'hunt') * 0.2, d)); W.cd = tick + 44 + Math.floor(rng() * 14); job.act = 'bow'; job.aimAt = tick; }
    return;
  }
  if (T === 'harpoon') {
    if (W.hurl) {
      job.act = 'thrust'; if (tick < W.hurl.at) return;
      if (!W.hurl.land) { const x0 = p.x + p.face * 0.6, y0 = p.y - 0.35, miss = W.hurl.hit ? 0 : 1.1, x1 = q.x + p.face * miss, y1 = q.y - (W.hurl.hit ? 0.5 : -0.2), F = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.4)); W.hurl.land = tick + F; (grid.spears ??= []).push({ by: e, x0, y0, x1, y1, at: tick, T: F, miss: false, until: tick + F }); }
      if (tick < W.hurl.land) return; if (W.hurl.hit) { wound(C, D, e, x, 46 + skill(w, e, 'hunt') * 30 + rng() * 16, 'arpon'); floatText(q.x, q.y - 1.6, '¡Le clavó el arpón!', '#ffd890'); } else burst(q.x + p.face, q.y, 'splash', rng); W.hurl = null; return;
    }
    if (d < HARPOON && tick >= (W.cd ?? 0)) { W.hurl = { at: tick + LANDS, hit: rng() < 0.6 + skill(w, e, 'hunt') * 0.25 }; W.cd = tick + 62 + Math.floor(rng() * 16); B.strike = tick; job.act = 'thrust'; }
    return;
  }
  // Desde la borda, cuando lo tiene pegado al barco.
  if (!near && W.hit == null) { job.label = W.said = SAY.ready; return; }
  const arm = T === 'lance' ? raceArmOf(w, e) : null; job.act = arm && !arm.far ? arm.act : 'thrust'; if (W.hit != null) { if (tick < W.hit) return; W.hit = null; if (near && rng() < 0.62 + skill(w, e, 'hunt') * 0.25) wound(C, D, e, x, (T === 'lance' ? 20 + armedOf(w, e) * 8 : 9) * (0.8 + rng() * 0.4), T === 'lance' ? 'lanza' : 'bichero'); return; }
  if (near && tick >= (W.cd ?? 0)) { B.strike = tick; W.hit = tick + LANDS; W.cd = tick + 26 + Math.floor(rng() * 12); }
}
const relax = (w, e) => { const j = w.get(e, 'Brain')?.job, W = j?.ward; if (!W) return; if (W.label && j.label === W.said) j.label = W.label; j.act = null; j.ward = null; };
const HIDES = 'Se agarra fuerte: un monstruo ataca el barco';

// Cada paso, después de mover los barcos.
export function shipDefense(w, grid, root, rng, tick) {
  for (const b of w.query('Boat', 'Position')) {
    const bt = w.get(b, 'Boat'); if (!manned(bt) || bt.sink || bt.ashore) continue;
    if (bt.sway > 0) bt.sway = Math.max(0, bt.sway - 1 / 70);
    const near = bt.beast && tick - bt.beast.at < SEEN && tick >= bt.beast.at ? bt.beast.e : null, K = bt.kraken && tick - bt.kraken < 260 ? krakens(grid).find(c => c.kr?.act?.k === 'wrap' && c.kr.act.id === b && c.kr.act.hold != null) : null;
    if (near == null && !K && !bt.def) { if (bt.beast && tick - bt.beast.at > SEEN) bt.beast = null; continue; }
    const on = aboard(w, b); for (const e of bt.def?.crew ?? []) if (!on.includes(e)) relax(w, e); if (!on.length) { bt.def = null; continue; }   // el que ya bajó, deja de pelear
    const comes = near != null && w.get(near, 'Brain')?.job?.sea?.id === b, D0 = bt.def;
    if (!D0 && !comes && !K) continue;                                      // pasa de largo: lo miran y siguen
    const v = allVillages(root).find(t => (t.id ?? 0) === (bt.village ?? 0)), D = bt.def ??= { t0: tick, took: 0 }, C = { w, grid, rng, tick, bt, v, village: v, root }, tell = (text, big) => { if (v) { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, w: big ? 1 : 0, text }); if (v.log.length > 30) v.log.shift(); } };
    if (K) { D.e = K.e; D.at = D.ram = tick; } else if (comes) { D.e = near; D.at = tick; } D.at ??= tick; D.crew = on;
    const x = foeOf(w, D.e), q = x != null ? placeOf(w, x) : null, p = w.get(b, 'Position'), id = x != null ? idOf(w, x) : D.id; D.id = id; const name = id === 'kraken' ? 'el Kraken' : aName(id), first = nameOf(w, bt.crew != null && on.includes(bt.crew) ? bt.crew : on[0]);
    const who = on.length > 1 ? `La tripulación de ${first}` : first, over = x == null || D.dead || tick - D.at > CALM || gap(p, q) > 12;
    if (over) {                                                          // se terminó
      if (D.ram) { const won = D.dead || D.gone; if (won) count(grid, 'tripulacionGana'); tell(D.dead ? `${who} mató a ${name} en el mar` : won ? `${who} se defendió de ${name} y lo hizo soltar el barco` : `${who} aguantó el ataque de ${name} en el mar`, true); }
      for (const e of on) { const W = w.get(e, 'Brain').job?.ward; if (W && D.ram) { if (W.how === 'fight') feel(w, e, 'orgullo', `defendió el barco de ${name}`, tick, 900); else w.get(e, 'Brain').sailFear = tick; } relax(w, e); }
      bt.def = null; bt.beast = null; if (bt.kind === 'whaler' && bt.trip && D.ram && ((bt.hull ?? 1) < 0.5 || D.scared)) breakOff(w, grid, b, `los atacó ${name}`); continue;
    }
    if (!D.told) { D.told = true; floatText(p.x, p.y - 2.4, '¡Un monstruo! ¡A defender el barco!', '#ffd890'); count(grid, 'tripulacionAlerta'); tell(`${cap(name)} atacó el ${bt.war ? 'bote de guerra' : bt.kind === 'whaler' ? 'barco ballenero' : 'barco de carga'} de ${first}`, true); }
    const touch = K ? true : seaTouch(w, D.e, b) < NEAR; let brave = 0;
    on.forEach(e => {
      const job = w.get(e, 'Brain').job; if (!job || job.row) return; const k = Math.max(0, bt.hands?.indexOf(e) ?? 0), W = job.ward ??= { label: job.label, rams: 0 };
      if (!W.how || (D.rams ?? 0) > W.rams) { W.rams = D.rams ?? 0; W.how = resolve(w, e, bt, k, D); if (!W.felt) { W.felt = true; feel(w, e, 'miedo', `${name} ataca su barco`, tick, 500); const M = w.get(e, 'Mood'); if (M) M.stress = Math.min(0.95, M.stress + 0.12); count(grid, W.how === 'fight' ? 'tripulantePelea' : 'tripulanteSeCubre'); } }   // cada golpe, lo piensa de nuevo
      if (W.how === 'fight') { brave++; if (!D.dead) fightOn(C, D, e, k, x, touch); return; }
      const P = w.get(e, 'Position'); P.dir = 'side'; if (Math.abs(q.x - P.x) > 0.1) P.face = q.x > P.x ? -1 : 1; job.act = 'cover'; job.label = W.said = HIDES;
    });
    D.scared = brave * 2 < on.length; D.hold = bt.kind === 'whaler' && !!bt.trip && bt.trip.ph !== 'home' && !D.scared && (bt.hull ?? 1) >= 0.5;   // hold: el ballenero se queda a pelear (whaling.js)
    if (bt.kind === 'whaler' && bt.trip) { if (D.hold) { bt.path = []; if (Math.abs(q.x - p.x) > 0.6) p.face = q.x > p.x ? 1 : -1; if (!D.cut) { D.cut = true; breakOff(w, grid, b, null); } } else if (bt.trip.ph !== 'home') breakOff(w, grid, b, `los atacó ${name}`); }
    if (bt.war && !D.back && D.scared && bt.leg === 'sail') D.back = true;   // el de guerra pega la vuelta si a la mayoría le ganó el miedo (fleet-steps.js)
    if (bt.kind === 'cargo' && !D.back && D.ram && (D.scared || (bt.path?.length ?? 0) > Math.hypot(p.x - bt.home?.[0], p.y - bt.home?.[1]))) D.back = true;   // back: el que lleva el timón pega la vuelta (trade-jobs.js y envoy-jobs.js)
  }
  if (grid.spears?.length && tick % 50 === 0) grid.spears = grid.spears.filter(s => tick < s.until);
}
// Lo que piensa el que está en eso (human-mind.js).
export function shipThought(w, e) {
  const W = w.get(e, 'Brain')?.job?.ward; if (!W?.how) return '';
  return W.how === 'hide' ? 'Que se vaya, que se vaya... Yo de acá no me suelto.' : { harpoon: 'Es más grande que una ballena. Mejor: así no le erro.', bow: 'Con el barco moviéndose así... Respiro hondo y tiro.', far: 'Con el barco moviéndose así... Respiro hondo y tiro.', lance: 'Si se arrima otra vez, lanza. ¡Este barco no lo hunde nadie!', hook: 'No tengo más que este palo, pero de acá no pasa.' }[W.tool] ?? '¡Todos a la borda!';
}

// Un tiburón muerto de hambre y un bote. Muy rara vez, como pidió el dueño. Lo que hacen los de verdad, y qué se tomó de ahí:
// · Casi nunca es un ataque: chocan o prueban de un mordisco lo que flota, porque de abajo parece una foca, y al ver que no es comida se van. De
//   todos los ataques registrados, cerca del 1 % son a kayaks (biologyinsights.com, con datos del International Shark Attack File).
// · Los atraen la sangre y los peces: el que lleva una foca atada, o pescado, tienta más.
// · En 1932, en la bahía de Fundy, uno chocó varias veces un bote de pesca y dejó dientes clavados en la madera; en 1953 otro abrió el bote de un
//   mordisco, los dos pescadores cayeron al agua y a ellos no los atacó (uni.hi.is/scampana, Shark attacks).
// Primero da vueltas. El que rema lo ve y decide: el valiente (o el que tiene lanza) le pega en la nariz; el otro rema a casa. Un bote de cuero se
// puede dar vuelta, y ahí se nada hasta el bote y se vuelve a subir. El de madera aguanta.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { armedOf, strikeBack } from './armed.js';
import { skill, practice } from './skills.js';
import { mindOf, aName } from '../ai/mind.js';
import { mindOfC } from './critter-mind.js';
import { learnHurt } from '../ai/learning.js';
import { feel } from './feelings.js';
import { nameOf } from './family.js';

const SMALL = new Set(['umiak', 'raft', 'boat']);                         // a los barcos grandes no se les arrima, ni a los de guerra: son tres remando a la par, y hacen mucho ruido
export const STARVING = 0.5;                                             // muerto de hambre: el que ya sigue a los cardúmenes por todo el mar (critters.js). Con 0,12 no llegaba nunca ninguno
const SEES = 14, SMELLS = 30;                                            // a cuántas casillas nota el bote; la sangre de una foca o el pescado, desde mucho más lejos
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const day = tick => Math.floor(tick / TPD) + 1;
// El que va arriba de ese bote, si está en el agua.
export function crewOf(w, b) {
  const bt = w.get(b, 'Boat'), e = bt?.crew; if (!bt || bt.ashore || e == null || !w.has(e, 'Health') || w.has(e, 'Carcass')) return null;
  const B = w.get(e, 'Brain'); return B?.canoe === b || (B?.job?.aboard && B.job.boat === b) ? e : null;
}
const towing = (w, e) => { const o = w.get(e, 'Brain')?.job?.body; return o != null && w.has(o, 'Carcass') ? o : null; };

// ¿Se tienta? Una sola vez por encuentro: si no se anima, a ese bote y a los demás los deja en paz medio día.
export function tempted(w, grid, rng, o, tick, seaWet) {
  if (!w || o.young || (o.vf ?? 1) >= STARVING || tick < (o.boatNo ?? 0)) return false;
  for (const b of w.query('Boat', 'Position')) {
    if (!SMALL.has(w.get(b, 'Boat').kind) || w.get(b, 'Boat').war) continue; const q = w.get(b, 'Position'), d = gap(q, o); if (d > SMELLS || !seaWet(grid, q.x, q.y)) continue;
    const e = crewOf(w, b); if (e == null) continue;
    const blood = towing(w, e) != null || (w.get(e, 'Inventory')?.items.fish ?? 0) > 0; if (d > SEES && !blood) continue;
    if (rng() > (blood ? 0.8 : 0.5) * (0.5 + mindOfC(o).bold)) { o.boatNo = tick + TPD * 0.5; return false; }
    count(grid, 'tiburonBote'); o.s = 'boat'; o.prey = null; o._fish = null; o.bt = { b, ph: 'come', t: 500, n: 0 }; return true;
  }
  return false;
}
const leave = (o, tick, days, S) => { o.s = 'swim'; o.bt = null; o.boatNo = tick + TPD * days; S.away(o); };
// S: cómo nada y qué toca el tiburón de critters.js (cruise, seaWet, away, claim).
export function sharkBoat(w, grid, rng, o, tick, S) {
  const T = o.bt, e = T && w ? crewOf(w, T.b) : null;
  if (e == null) { o.bt = null; o.s = 'swim'; o.t = 0; return; }
  const bt = w.get(T.b, 'Boat'), q = w.get(T.b, 'Position'), d = gap(q, o);
  if (--T.t <= 0 || !S.seaWet(grid, q.x, q.y)) return leave(o, tick, 0.5, S);
  if (T.ph === 'come') { S.cruise(grid, o, q.x, q.y, 0.062); if (d < 2.6) { T.ph = 'ring'; T.t = 170; T.a = Math.atan2(o.y - q.y, o.x - q.x); } return; }
  bt.shark = { at: tick, x: o.x, y: o.y, n: T.n };                       // el que rema lo ve
  if (T.ph === 'ring') {                                                 // da una vuelta alrededor, mirando
    T.a += 0.024; const r = 2.3, x = q.x + Math.cos(T.a) * r, y = q.y + Math.sin(T.a) * r * 0.8;
    if (S.seaWet(grid, x, y)) S.cruise(grid, o, x, y, 0.062);
    if (T.t < 40) { T.ph = 'ram'; T.t = 220; }
    return;
  }
  S.cruise(grid, o, q.x, q.y + 0.2, 0.085); if (gap(q, o) > 1.05) return;
  // ---- el golpe ----
  T.n++; count(grid, 'tiburonChoca'); burst(q.x, q.y + 0.3, 'splash', rng); S.ring(grid, q.x, q.y, true);
  const arm = armedOf(w, e), B = w.get(e, 'Brain'), fights = B.job?.vsShark === 'fight', name = nameOf(w, e).split(' ')[0];
  if (fights && rng() < Math.min(0.85, (arm >= 1 ? 0.55 : 0.35) + skill(w, e, 'hunt') * 0.3)) {
    o.vh = Math.max(0.05, (o.vh ?? 1) - strikeBack(Math.max(arm, 0.3))); learnHurt(o, 'human', 0.5, tick); o.fight = { k: 'human', at: tick, role: 'att', quit: true, did: arm >= 1 ? 'me dio con la lanza desde un bote' : 'me dio con el remo desde un bote' };
    bt.hit = { at: tick, how: 'won', arm: arm >= 1 }; floatText(o.x, o.y - 1, arm >= 1 ? '¡Le clavó la lanza!' : '¡Le dio en la nariz con el remo!', '#ffd890'); burst(o.x, o.y, 'splash', rng);
    return leave(o, tick, 10, S);
  }
  const body = towing(w, e);
  if (body != null) {                                                    // lo que olía era la foca atada: se la lleva
    w.get(e, 'Brain').job.body = null; w.get(body, 'Carcass').taken = null; S.claim(w, body, o, tick); bt.hit = { at: tick, how: 'stole' };
    floatText(q.x, q.y - 1.2, '¡El tiburón le arrancó la foca que llevaba atada!', '#cfe8ff'); o.s = 'swim'; o.bt = null; o.boatNo = tick + TPD * 4; return;
  }
  const skin = bt.kind === 'umiak', over = skin && rng() < 0.24, bite = !over && rng() < 0.4;
  bt.hit = { at: tick, how: over ? 'over' : bite ? 'bite' : 'bump', from: [o.x, o.y] }; if (bite && skin) bt.torn = true;
  floatText(q.x, q.y - 1.2, over ? `¡${name} cayó al agua!` : bite ? '¡El tiburón mordió el bote!' : '¡Toc! Un tiburón chocó el bote', '#ffb0a0');
  if (over && rng() < 0.25) { o.s = 'hunt'; o.prey = { e, id: 'human' }; o.t = 260; o.bt = null; o.boatNo = 0; return; }   // casi siempre se va; alguna vez, sigue al que cayó
  if (over || rng() < [0.35, 0.65, 1][Math.min(2, T.n - 1)] + (bite ? 0.3 : 0)) {   // probó, y era cuero o madera: no se come
    learnHurt(o, 'boat', 0.3, tick); return leave(o, tick, 8, S);
  }
  T.ph = 'ring'; T.t = 150; T.a = Math.atan2(o.y - q.y, o.x - q.x);
}

// ---- el que va arriba ----
const SCARED = 'Hay un tiburón: rema a casa lo más rápido que puede';
// Lo llama el trabajo de cada bote, a cada paso. Dice 'fight' mientras se queda peleando, 'home' si hay que volver, 'over' si cayó al agua.
export function riding(ctx, e, job, bt, q) {
  const { w, tick, village: v } = ctx, S = bt.shark, H = bt.hit, p = w.get(e, 'Position');
  if (bt.sway > 0) bt.sway = Math.max(0, bt.sway - 1 / 70);
  if (bt.beast && tick - bt.beast.at < 90) {                              // un mutante nada cerca (world/sea-giant.js): no hay remo que alcance, vuelve a casa
    if (!job.vsBeast && !H) { job.vsBeast = true; job.label = 'Rema a casa: hay un monstruo cerca'; feel(w, e, 'miedo', `${aName(bt.beast.id)} nadaba cerca del bote`, tick, 600); floatText(q.x, q.y - 1.3, '¡Un monstruo! ¡A casa!', '#ffb0a0'); return 'home'; }
  } else if (bt.beast) { bt.beast = null; job.vsBeast = null; }
  if (bt.kraken && tick - bt.kraken < 240) {                              // vio salir al Kraken (world/kraken.js): deja lo que hacía y rema a su muelle
    if (!job.vsKraken) { job.vsKraken = true; floatText(q.x, q.y - 1.3, '¡A la orilla!', '#ffb0a0'); feel(w, e, 'miedo', 'salió del mar un monstruo con ocho brazos', tick, 700); } return 'home';
  }
  if (job.vsKraken) job.vsKraken = null;
  if (!S && !H) return null;
  let out = null; const who = H?.by ? aName(H.by) : 'un tiburón', Who = who[0].toUpperCase() + who.slice(1);
  if (S && tick - S.at > 60) bt.shark = null;
  else if (S) {
    if (!job.vsShark) {                                                  // lo ve dar vueltas y decide: su carácter, y lo que tiene en la mano
      const bold = mindOf(w, e).bold + (armedOf(w, e) >= 1 ? 0.2 : 0); job.vsShark = bold > 0.5 ? 'fight' : 'row'; bt.held = bt.path; job.was = job.label;
      feel(w, e, 'miedo', 'un tiburón da vueltas alrededor del bote', tick, 400); floatText(q.x, q.y - 1.3, '¡Cuidado, un tiburón!', '#ffd890');
    }
    if (job.vsShark === 'fight') {
      if (bt.path.length) { bt.held = bt.path; bt.path = []; }
      const spear = armedOf(w, e) >= 1; job.act = spear ? 'thrust' : 'guard'; bt.oar = spear ? 0 : 1; job.label = spear ? 'Se defiende del tiburón con la lanza' : 'Se defiende del tiburón con el remo';
      p.dir = 'side'; if (Math.abs(S.x - q.x) > 0.3) p.face = q.face = S.x > q.x ? 1 : -1; out = 'fight';
    } else { job.label = SCARED; if (!job.ran) { job.ran = true; out = 'home'; } }
  }
  if (H && !H.seen && tick - H.at < 80) {                                 // (la marca va en el golpe, que se guarda: al abrir la partida no lo cuenta dos veces)
    H.seen = true; bt.sway = 1; const M = w.get(e, 'Mood'), name = nameOf(w, e).split(' ')[0], first = !job.told; job.told = true;
    if (M) M.stress = Math.min(0.95, M.stress + (H.how === 'won' ? 0.05 : 0.15));
    const tell = (text, big = false) => { (v.log ??= []).push({ day: day(tick), w: big ? 1 : 0, text }); };
    if (H.how === 'won') { practice(ctx, e, 'hunt', 0.04); feel(w, e, 'orgullo', 'echó a un tiburón desde el bote', tick, 900); tell(H.arm ? `Un tiburón con hambre atacó el bote de ${name}, que lo echó con la lanza` : `Un tiburón con hambre atacó el bote de ${name}, que lo echó a golpes de remo`, true); }
    else if (H.how === 'stole') { tell(`Un tiburón le sacó a ${name} la foca que traía atada al bote`); out = 'home'; }
    else if (H.how === 'over') { tell(`${Who} dio vuelta el bote de ${name}, que cayó al mar`, true); bt.hit = null; return 'over'; }
    else if (H.how === 'bite') { tell(bt.kind === 'umiak' ? `Un tiburón mordió el bote de ${name}: hay que ${bt.hull ? 'arreglarlo antes de volver a salir' : 'coserle un cuero nuevo'}` : `Un tiburón mordió el bote de ${name} y dejó un diente clavado en la madera`, true); if (!S || job.vsShark !== 'fight') out = 'home'; else job.after = 'home'; }
    else if (H.by) { if (first) tell(`${Who} chocó el bote de ${name}`, true); out = 'home'; }
    else if (first) tell(`Un tiburón chocó el bote de ${name}`);
  }
  if (H && tick - H.at > 80) bt.hit = null;
  if (!bt.shark && job.vsShark) {                                        // ya se fue
    const was = job.vsShark; job.vsShark = null; job.act = null; bt.oar = 0; job.label = job.was ?? job.label; job.was = null; if (bt.held && !bt.path.length && was === 'fight') bt.path = bt.held; bt.held = null;
    if (job.after || was === 'row') { job.after = null; out = 'home'; }
    const B = w.get(e, 'Brain'); (B.cooldown ??= {})[(bt.kind === 'umiak' ? 'no' : '') + job.type] = tick + Math.round(TPD * (0.4 + 3 * (1 - mindOf(w, e).bold)));   // el miedo le dura según cómo es
  }
  if (out === 'home' && job.vsShark !== 'row' && bt.kind !== 'umiak') job.label = 'Volviendo al muelle';   // (el de cuero ya lo dice en su trabajo)
  return out;
}
// Cayó al agua: nada hasta el bote y se sube. Brain.over se guarda con la partida.
export function fallIn(ctx, e, b, seaWet) {
  const { w, grid, tick, rng } = ctx, B = w.get(e, 'Brain'), p = w.get(e, 'Position'), q = w.get(b, 'Position'), m = w.get(e, 'Mover'), bt = w.get(b, 'Boat');
  B.canoe = null; B.over = { boat: b, at: tick }; m.path.length = 0; m.stroke = true; m.swim = 1; bt.path = []; bt.moving = false; bt.shark = null; bt.held = null; bt.oar = 0;
  const s = Math.floor(rng() * 8); for (let k = 0; k < 8; k++) { const a = (k + s) * Math.PI / 4, x = q.x + Math.cos(a) * 1.9, y = q.y + Math.sin(a) * 1.6; if (seaWet(grid, x, y)) { p.x = x; p.y = y; break; } }
  burst(p.x, p.y, 'splash', rng); const n = w.get(e, 'Needs'); if (n?.warm != null) n.warm = Math.max(0.05, n.warm - 0.3);
}
export function overboard(w, grid, tick) {
  for (const e of w.query('Person', 'Brain', 'Mover')) {
    const B = w.get(e, 'Brain'), O = B.over; if (!O) continue; const m = w.get(e, 'Mover'), p = w.get(e, 'Position'), H = w.get(e, 'Health');
    if (m.aloft || !H || w.has(e, 'Carcass')) { B.over = null; m.stroke = false; continue; }
    const q = w.has(O.boat, 'Boat') ? w.get(O.boat, 'Position') : null, d = q ? gap(p, q) : 99;
    if (d > 8 || w.get(O.boat, 'Boat').ashore || tick - O.at > 600) { B.over = null; m.stroke = false; m.swim = tick - O.at + 2; continue; }   // el bote ya no está: a la orilla, como cualquiera
    m.path.length = 0; m.vx = m.vy = 0; m.stroke = true; m.swim = tick - O.at + 2; B.asleep = false; B.nextThink = Math.max(B.nextThink, tick + 2); B.label = d > 0.5 ? 'Nada hasta su bote' : 'Se sube al bote'; m.shore = [q.x, q.y];
    if (d > 0.45) { m.lx = p.x; m.ly = p.y; p.x += (q.x - p.x) / d * 0.028; p.y += (q.y - p.y) / d * 0.028; O.up = tick; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; continue; }
    if (tick - (O.up ?? tick) < 45) continue;                             // le cuesta subirse
    B.over = null; B.canoe = O.boat; m.stroke = false; m.swim = 0; m.wet = tick; B.nextThink = tick; w.get(O.boat, 'Boat').crew = e; burst(q.x, q.y + 0.3, 'splash'); floatText(q.x, q.y - 1, 'Se volvió a subir al bote', '#cfe8ff');
  }
}
export const boatText = o => (o.bt?.ph === 'come' ? '¡yendo hacia un bote!' : o.bt?.ph === 'ring' ? 'dando vueltas alrededor de un bote' : '¡atacando un bote!');

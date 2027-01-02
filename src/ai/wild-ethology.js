// Comportamientos propios de los que viven en la playa, la laguna, el mar, el monte y la cueva (los de patos, monos, abejas... están
// en ai/critter-ethology.js). Lo que hacen sale de lo que se sabe de sus parientes de verdad:
// · Cangrejo: el macho levanta la pinza grande y saluda al lado de su cueva, para llamar a las hembras y correr a los rivales; al comer
//   va dejando bolitas de arena; cuando no es su hora tapa la entrada con arena.
// · Tortuga marina: algunos días sale a la playa a calentarse al sol; de noche duerme quieta bajo el agua. El calor de la arena decide
//   si nacen hembras o machos.
// · Garza: revuelve el barro con una pata para que salgan los peces; alguna descubre que con una pluma en el agua los peces se acercan,
//   y las otras lo aprenden mirando. No quiere a otra de su sexo pescando en su pedazo de orilla.
// · Tiburón: en una ballena muerta comen por turno, del más grande al más chico; el chico da vueltas y come los pedazos que se sueltan.
// · Rana: los machos cantan por turnos, sin pisarse, y con más vecinos el canto es más largo; la hembra elige al que mejor canta.
// · Murciélago: oye el zumbido de otro que está atrapando bichos y va a cazar ahí.
// · Jaguar: rasguña árboles para marcar su zona, y el que pasa lee la marca. Los cachorros juegan en la orilla.
// · Peces: cuando uno se asusta, los de su especie que están cerca lo notan: unos se quedan duros, otros salen disparados, y se juntan.
// · Ballena: la madre descansa panza arriba para que la cría no mame un rato; y cada tanto asoma la cabeza, parada, a mirar.
// Lo que aprende cada uno queda en él, con la partida.
import { leopardThought } from '../world/leopards.js';
import { crocThought } from './croc-mind.js';
import { crabReady, likesHim } from './shore-mind.js';
import { swallowThought, swallowLife } from './swallow-mind.js';
import { birdThought } from './parrot-mind.js';
import { monkeyThought } from './monkey-mind.js';
import { batThought, batLife } from './bat-mind.js';
import { eagleThought, owlThought, vultureThought, raptorLife } from './raptor-mind.js';
import { sharkThought, sharkLife } from './shark-mind.js';
import { anteaterThought, anteaterLife } from './anteater-mind.js';
import { heronThought, heronLife } from './heron-mind.js';
import { forceOf } from '../world/mettle.js?v=950';
import { onesOf } from '../world/kinds.js';
import { coralThought } from '../world/corals.js?v=950';
import { YEAR } from '../core/calendar.js?v=950';
import { TICKS_PER_DAY } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { remember } from './mind.js';
import { seaOtterThought } from '../world/sea-otters.js';
import { axolotlThought } from '../world/axolotls.js?v=950';
import { octopusThought } from '../world/octopus.js?v=950';
import { camazotzThought } from '../world/camazotz.js?v=950';
import { krakenThought } from '../world/kraken.js?v=950';
import { tortoiseThought, tortoiseText } from '../world/tortoises.js';
import { mindOfC } from '../world/critter-mind.js';
import { frogRipe, accepts, goodWater, kidsHere } from './frog-mind.js';
import { chameleonThought } from '../world/chameleons.js';
import { lizardThought } from '../world/lizards.js';
import { freezing } from '../world/cold-blood.js?v=950';
import { squirrelThought } from '../world/squirrels.js';
import { fairyThought } from '../world/fairies.js?v=950';
import { hedgehogThought } from '../world/hedgehog.js';
import { moleThought } from '../world/star-mole.js';
import { scorpionThought } from '../world/scorpions.js';

const TPD = TICKS_PER_DAY;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const uidOf = o => o.uid ??= 1 + Math.floor(Math.random() * 2 ** 30);
const times = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

// ---------------------------------------------------------------- cangrejo
const crabUp = c => c.k === 'crab' && !c.gone && !c.young && c.s !== 'hole' && c.s !== 'hib';
// ¿Se pone a saludar? Sin hambre, sobre todo si hay otro cangrejo que lo vea.
export function waveWant(grid, rng, o, tick, env) {
  if (o.sex !== 'M' || o.young || (o.vf ?? 0.7) < 0.45 || tick < (o.waveAt ?? 0)) return false;
  if (rng() < (grid.critters.some(c => c !== o && crabUp(c) && gap(c, o) < 12) ? 0.3 + mindOfC(o).bold * 0.5 : 0.12)) return true;   // aunque no vea a nadie, a veces prueba
  o.waveAt = tick + 250;
  return false;
}
export const might = o => forceOf(null, o) * 0.6 - 0.6 + (o.vh ?? 1) * 0.5 + (o.vf ?? 0.7) * 0.2 + mindOfC(o).bold * 0.4 + Math.min(3, (o.age ?? 0) / YEAR) * 0.1;
// Parado al lado de la cueva, sube y baja la pinza. true: terminó.
export function waveStep(grid, rng, o, tick, env) {
  if (--o.t <= 0) { o.waveAt = tick + 500 + Math.floor(rng() * 700); return true; }
  if (tick % 20) return false;
  for (const c of grid.critters) {
    if (c === o || !crabUp(c)) continue;
    const d = gap(c, o);
    if (c.sex === 'M' && d < 1.8 && c.s !== 'home') {                    // un rival se arrimó: se miden las pinzas y el más flojo se va
      const [win, lose] = might(o) + rng() * 0.25 >= might(c) + rng() * 0.25 ? [o, c] : [c, o];
      win.duels = (win.duels ?? 0) + 1; lose.s = 'home'; lose.v = 0.05; lose.waveAt = tick + 1500; lose.toWave = false;
      tally(grid, 'cangrejoDuelo'); burst((o.x + c.x) / 2, (o.y + c.y) / 2, 'dust');
      return false;
    }
    if (c.sex !== 'F' || d > 18 || !crabReady(c, env.year, tick) || tick < (c.sawWave ?? 0) || (c.s !== 'walk' && c.s !== 'pick') || c.toMeal) continue;
    if (c.lured && c.lured === o.uid && d >= 1) { o.t = Math.max(o.t, 80); continue; }   // viene en camino: sigue saludando
    if (d < 1) {                                                          // llegó: mira la cueva y al que la hizo
      if (!likesHim(c, o, might(o), (tick % YEAR) / YEAR)) { c.lured = null; c.s = 'walk'; c.sawWave = tick + 900; tally(grid, 'cangrejaSigue'); continue; }
      c.preg = tick; c.mateY = env.year; c.lured = null; c.s = 'pick'; c.t = 120; o.courts = (o.courts ?? 0) + 1; o.t = Math.min(o.t, 60);
      tally(grid, 'cangrejoPareja'); floatText(c.x, c.y - 0.6, 'Eligió su cueva', '#f4d8b0');
    } else if (rng() < 0.25 + mindOfC(o).active * 0.4) {                  // al que saluda con más ganas lo miran más
      c.s = 'walk'; c.tx = o.x + (c.x > o.x ? 0.6 : -0.6); c.ty = o.y + 0.05; c.lured = o.uid ?? uidOf(o); tally(grid, 'cangrejoLlama');
    } else c.sawWave = tick + 100;
  }
  return false;
}
// Lo que escarbó y no sirve: una bolita de arena que deja al costado.
export function sandBall(o, rng) {
  const P = (o.pel ??= []);
  P.push(Math.round((o.x + (rng() - 0.5) * 0.5) * 100) / 100, Math.round((o.y + 0.05 + rng() * 0.2) * 100) / 100);
  if (P.length > 24) P.splice(0, 2);
}

// ---------------------------------------------------------------- tortuga marina
// ¿Sale a tomar sol? De mañana o al mediodía, con buen tiempo, una vez por día y no todos los días.
export function baskWant(grid, rng, o, tick, env) {
  const day = Math.floor(tick / TPD);
  if (env.wet || env.hour < 8.5 || env.hour > 14 || o.baskDay === day || (o.vf ?? 1) < 0.4) return false;
  o.baskDay = day;
  return rng() < 0.3 + (1 - (o.ve ?? 1)) * 0.5 + (1 - mindOfC(o).nervous) * 0.15;
}

// ---------------------------------------------------------------- garza
// No sale nada: ¿revuelve el barro con la pata o pone una carnada? (esto último, solo la que lo descubrió o lo aprendió)
export function heronTrick(grid, rng, o, tick, wb) {
  if (!wb || o.young || tick < (o.trickAt ?? 0)) return false;
  const m = mindOfC(o);
  if (!o.bait && rng() < 0.012 * (0.2 + m.curious * 1.5)) { o.bait = 0.25; o.baitBy = 'sola'; tally(grid, 'garzaInventa'); floatText(o.x, o.y - 1.1, '¿Y si...?', '#e8f0ff'); }
  const bait = o.bait && rng() < 0.3 + o.bait * 0.4;
  if (!bait && rng() > 0.55) return false;
  o.s = bait ? 'bait' : 'stir'; o.t = bait ? 280 : 110; o.lx = wb[0]; o.ly = wb[1];
  o.face = wb[0] >= o.x ? 1 : -1; o.trickAt = tick + 300;
  tally(grid, bait ? 'garzaCarnada' : 'garzaRevuelve');
  return true;
}
// true: se cansó.
export function trickStep(grid, rng, o, tick) {
  if (tick % 15 === 0) for (const c of grid.critters) {
    if (c.gone || c.L !== o.L || (c.k !== 'pfish' && c.k !== 'tadpole')) continue;
    const d = Math.hypot(c.x - o.lx, c.y - o.ly);
    if (o.s === 'stir') {                                                // los que estaban quietos en el fondo salen de golpe
      if (d > 2.6 || rng() > 0.3 || (c.s !== 'rest' && c.s !== 'swim' && !(c.hide > 0))) continue;
      c.hide = 0; c.s = 'flee'; c.t = 25; c.tx = c.x + (rng() - 0.5) * 1.6; c.ty = c.y + (rng() - 0.5) * 1.2;
    } else if (c.k === 'pfish' && (c.sz ?? 1) < 0.95 && d < 4.5 && (c.s === 'swim' || c.s === 'rest') && (c.fooled ?? 0) < 3 && rng() < 0.12 + (o.bait ?? 0) * 0.15) {
      c.hide = 0; c.s = 'swim'; c.tx = o.lx; c.ty = o.ly; c.t = 160;      // «¿qué es eso que flota?»
      if (d < 0.5) c.fooled = (c.fooled ?? 0) + 1;                       // no era comida: a la tercera ya no le cree
    }
  }
  if (o.s === 'stir') { if (tick % 24 === 0) burst(o.x + (o.face ?? 1) * 0.15, o.y + 0.05, 'dust'); }
  else if (tick % 60 === 0) for (const q of onesOf(grid, 'heron')) {             // las que miran de cerca lo van aprendiendo
    if (q.k !== 'heron' || q === o || q.gone || q.bait || q.nest || gap(q, o) > 8 || q.s === 'roost') continue;
    q.baitSeen = (q.baitSeen ?? 0) + (q.young ? 0.09 : 0.04) * (0.6 + mindOfC(q).curious);
    if (q.baitSeen >= 1) { q.bait = 0.2; q.baitBy = 'otra'; q.baitSeen = undefined; tally(grid, 'garzaAprende'); floatText(q.x, q.y - 1.1, '¡Ajá!', '#e8f0ff'); }
  }
  return --o.t <= 0;
}
// ---------------------------------------------------------------- tiburón
export const sharkSize = o => (o.young ? 0.5 : 1) + Math.min(6, (o.age ?? 0) / YEAR) * 0.06 + (o.sex === 'F' ? 0.12 : 0) + ((o.ph ?? 0) % 1) * 0.15;
// En la ballena muerta: ¿hay uno más grande comiendo? Entonces espera su turno. (Muerto de hambre se mete igual.)
export function sharkBoss(grid, o, body) {
  if ((o.vf ?? 1) < 0.12) return null;
  const me = sharkSize(o);
  let boss = null;
  for (const c of onesOf(grid, 'shark')) if (c.k === 'shark' && c !== o && !c.gone && c.s === 'scav' && c._body === body && !c.waits && c._at && gap(c, { x: c._at[0], y: c._at[1] }) < 1.5 && sharkSize(c) > me && (!boss || sharkSize(c) > sharkSize(boss))) boss = c;
  return boss;
}

// ---------------------------------------------------------------- ranas
// Cada 10 ticks. El que canta espera a que se calle el vecino (el impaciente a veces lo pisa); con más vecinos, canto más largo.
export function chorus(grid, rng, list, tick, say) {
  const by = new Map();
  for (const f of list) {
    if (f.k !== 'frog' || f.gone) continue;
    if (!f.sing || f.s !== 'sit') { if (f.notes) f.notes = 0; if (f.puff) f.puff = false; continue; }
    const l = by.get(f.L); if (l) l.push(f); else by.set(f.L, [f]);
  }
  for (const L of by.values()) for (const f of L) {
    if (f.notes > 0) {
      f.puff = !f.puff;
      if (!f.puff && --f.notes <= 0) f.quiet = tick + 50 + Math.floor(rng() * 110);
      continue;
    }
    if (tick < (f.quiet ?? 0)) continue;
    const near = L.filter(q => q !== f && gap(q, f) < 10), busy = near.some(q => q.notes > 0);
    if (busy && rng() > 0.03 + mindOfC(f).bold * 0.12) { f.quiet = tick + 10 + Math.floor(rng() * 30); f.waited = tick; continue; }
    f.notes = 1 + Math.min(4, near.length) + (rng() < mindOfC(f).active ? 1 : 0);
    f.charm = Math.round(((f.charm ?? 1) * 0.8 + f.notes * (busy ? 0.4 : 1) * 0.2) * 100) / 100;   // un canto largo y limpio gusta más
    f.puff = true; f.sangAt = tick;
    if (near.length) tally(grid, busy ? 'ranaPisada' : 'ranaTurno');
    say(f, f.notes > 3 ? 'croaaac croac croac' : f.notes > 1 ? 'croac croac' : 'croac');
  }
}
// El canto se contagia: con otro cantando en la laguna dan más ganas.
export const chorusPull = (grid, f) => onesOf(grid, 'frog').some(q => q !== f && q.k === 'frog' && q.sing && !q.gone && q.L === f.L) ? 0.4 : 0;
// La hembra, en su época de cría: escucha y va hacia el que mejor canta. Devuelve el macho (o null).
export function frogSuitor(grid, f, tick, env) {
  if (!env.frogSing || f.trip || tick < (f.waitAt ?? 0) || !frogRipe(f, tick)) return null;
  let best = null, bs = 0;
  for (const m of onesOf(grid, 'frog')) {
    if (m.k !== 'frog' || m.gone || m.young || !(m.sing || tick - (m.sangAt ?? -1e9) < 900) || m.s === 'under' || m.L !== f.L || m.sex !== 'M' || (f.shunE === m.e && tick - (f.shunAt ?? 0) < 1800)) continue;
    const s = (m.charm ?? 1) / (1 + gap(m, f) * 0.06);
    if (s > bs) { bs = s; best = m; }
  }
  if (!best) return null;
  if (gap(best, f) < 1.1) {
    if (!accepts(f, best, tick)) { f.shunE = best.e; f.shunAt = tick; tally(grid, 'ranaRechaza'); return null; }   // de cerca no la convenció: escucha a otro
    if (!goodWater(f, kidsHere(grid, f.L, env.cs))) { f.waitAt = tick + 700; tally(grid, 'ranaEsperaAgua'); return null; }   // demasiados renacuajos: a los suyos no les alcanzaría la comida
    f.chose = uidOf(best); best.picked = (best.picked ?? 0) + 1; tally(grid, 'ranaElige'); f.t = 60; env.frogLay(f, best);
    return null;
  }
  f.toSong = tick;
  return best;
}

// ---------------------------------------------------------------- murciélago
// Oye que otro está atrapando bichos (el zumbido que hacen al cazar) y va para ahí.
export function hearBuzz(grid, b, tick) {
  let best = null, bd = 14;
  for (const q of onesOf(grid, 'bat')) {
    if (q.k !== 'bat' || q === b || q.gone || q.s !== 'out' || tick - (q.buzz ?? -1e9) > 90) continue;
    const d = gap(q, b); if (d > 3 && d < bd) { bd = d; best = q; }
  }
  if (!best) return false;
  b.cx = best.x; b.cy = best.y; b.heard = tick; b.heards = (b.heards ?? 0) + 1; tally(grid, 'murcielagoOye');
  return true;
}

// ---------------------------------------------------------------- jaguar
const FRESH = 4 * TPD;
export function clawWant(grid, rng, o, tick) {                          // ¿le toca marcar por acá?
  if (o.young || tick < (o.clawAt ?? 0)) return false;
  o.clawAt = tick + 500;
  const id = uidOf(o);
  if ((grid.claws ?? []).some(m => m.uid === id && tick - m.at < FRESH * 0.7 && Math.hypot(m.x - o.x, m.y - o.y) < 9)) return false;
  return rng() < (o.sex === 'M' ? 0.6 : 0.35);
}
export function clawMark(grid, o, i, tick, jit = 0) {
  const L = (grid.claws = (grid.claws ?? []).filter(m => m.i !== i && tick - m.at < FRESH * 2 && grid.tree[m.i]));
  L.push({ i, x: i % grid.w + 0.5 + jit, y: ((i / grid.w) | 0) + 0.9, uid: uidOf(o), sex: o.sex, at: tick });
  if (L.length > 60) L.shift();
  o.claws = (o.claws ?? 0) + 1; o.clawAt = tick + 1500; tally(grid, 'jaguarMarca');
}
// Pasa al lado de la marca de otro: la huele y sabe quién vive ahí.
export function readClaws(grid, o, tick) {
  if (o.young || tick < (o.readAt ?? 0)) return;
  const id = uidOf(o), m = (grid.claws ?? []).find(q => q.uid !== id && tick - q.at < FRESH && Math.hypot(q.x - o.x, q.y - o.y) < 2.5);
  if (!m) return;
  o.readAt = tick + TPD; o.readSex = m.sex; o.readT = tick; tally(grid, 'jaguarLee');
  const dx = o.hx - m.x, dy = o.hy - m.y, d = Math.hypot(dx, dy) || 1, far = m.sex === o.sex ? (mindOfC(o).bold > 0.7 ? 4 : 14) : -Math.min(8, d * 0.3);
  o.hx = Math.max(3, Math.min(grid.w - 3, o.hx + dx / d * far)); o.hy = Math.max(3, Math.min(grid.h - 3, o.hy + dy / d * far));   // del mismo sexo: corre su zona; del otro: la acerca
  o.t = 0;
}

// ---------------------------------------------------------------- peces
// Uno se llevó un susto (lo persiguen, lo pescaron): los de su especie que están cerca lo notan en el agua.
export function alarmCue(grid, fish, c, foe, tick, rng, name) {
  if (c.k !== 'pfish' || tick - (c.cue ?? -1e9) < 200) return;
  c.cue = tick;
  let n = 0;
  for (const q of fish ?? []) {
    if (q === c || q === foe || q.gone || q.sp !== c.sp || q.s === 'flop' || q.s === 'jump' || q.s === 'chase' || gap(q, c) > 4) continue;
    n++; q.tight = tick + 700; q.prey = null;
    if (rng() < 0.35 + mindOfC(q).nervous * 0.3) { q.s = 'rest'; q.t = 40 + Math.floor(rng() * 60); q.froze = tick; }   // duro, sin moverse
    else { const a = Math.atan2(q.y - foe.y, q.x - foe.x) + (rng() - 0.5) * 1.4; q.s = 'flee'; q.tx = q.x + Math.cos(a) * 1.3; q.ty = q.y + Math.sin(a) * 1.3; q.t = 35; }
    remember(q, 'danger', Math.floor(c.x), Math.floor(c.y), tick, 0.35, name);
  }
  if (n) tally(grid, 'pecesAlarma');
}

// ---------------------------------------------------------------- en palabras
export function wildThought(c, tick) {
  switch (c.k) {
    case 'scorpion': return scorpionThought(c);
    case 'mole': return moleThought(c);
    case 'squirrel': return squirrelThought(c);
    case 'fairy': return fairyThought(c, tick);                            // world/fairies.js
    case 'hedgehog': return hedgehogThought(c);
    case 'chameleon': return chameleonThought(c);
    case 'lizard': return lizardThought(c);
    case 'crab':
      if (c.toSee != null) return 'A ver qué cueva se hizo aquel.';
      if (c.preg != null && c.s !== 'home') return 'Llevo los huevos en la panza. Una noche de estas bajo a soltarlos al agua.';
      if (c.s === 'mend') return 'El agua me aflojó las paredes: saco la arena caída antes de que se venga todo abajo.';
      if (c.seal) return 'Está entrando agua: tapé la boca y espero acá abajo a que baje.';
      if (c.s === 'hole' && (c.flood ?? 0) > 0.5) return 'Se me está llenando la cueva de agua.';
      if (c.home == null && c.washed) return c.s === 'pick' ? 'Acá el agua no llega tanto: me hago una cueva nueva.' : 'El agua me tiró abajo la cueva: busco arena más alta.';
      if (c.home == null) return c.s === 'pick' ? 'Esta arena está firme: me hago una cueva nueva.' : 'Me quedé sin cueva: busco arena sana para cavar otra.';
      if (c.s === 'wave') return 'Levanto la pinza grande y la muevo: que las cangrejas vean mi cueva y los otros machos no se arrimen.';
      if (c.s === 'dip') return 'Se me secaban las branquias. Un ratito en el agua y salgo.';
      if (c.lured && c.s === 'walk') return 'Aquel me saluda con la pinza: voy a mirar su cueva.';
      if (c.s === 'hole' && c.plug) return 'Tapé la entrada con arena: acá abajo está fresco y nadie me encuentra.';
      return '';
    case 'caiman': return crocThought(c, tick);
    case 'turtle':
      if (c.young) return '';
      if (c.flee) return freezing(c) ? 'No siento las aletas. Floto y espero que la corriente me saque de acá.' : 'Esta agua está helada: nado para donde se siente más tibia.';
      if ((c.s === 'out' || c.s === 'crawl') && !c.sun) return c.nestAt2 ? 'Esta es mi playa: acá ya puse una vez.' : 'Esta arena está seca. Subo a poner, si no anda nadie.';
      if ((c.layNo ?? 0) > tick && (c.fat ?? 0) >= 1) return 'Había alguien en la arena. Pruebo otra noche.';
      if (c.s === 'bask') return 'Qué lindo está el sol: me quedo en la arena hasta entrar en calor.';
      if (c.sun && (c.s === 'out' || c.s === 'crawl')) return 'Salgo un rato a la playa a calentarme al sol.';
      return (c.nap ?? 0) > tick ? 'Duermo quieta bajo el agua. Cuando me falte el aire, subo.' : '';
    case 'tortoise': return tortoiseThought(c);
    case 'anteater': return anteaterThought(c, tick);
    case 'heron':
      return heronThought(c, tick);
    case 'swallow': return swallowThought(c);
    case 'eagle': return eagleThought(c);
    case 'owl': return owlThought(c);
    case 'vulture': return vultureThought(c);
    case 'shark': return c.s === 'boat' ? 'Desde abajo parece una foca grande. Tengo tanta hambre que voy a probar.' : tick - (c.scram ?? -1e9) < 0 && (c.boatNo ?? 0) > tick + 3600 * 5 ? 'Eso no era comida. No vuelvo a morder una cosa así.' : c.s === 'scav' && c.waits ? 'Ese es más grande que yo: que coma primero. Doy vueltas y agarro lo que se suelta.' : c.s === 'swim' ? sharkThought(c, tick) : '';
    case 'frog':
      if (c.sing && c.notes > 0) return c.notes > 2 ? '¡Hay otros cantando! Canto más largo, para que me elijan a mí.' : '¡Croac! Acá estoy.';
      if (c.sing && tick - (c.waited ?? -1e9) < 60) return 'Espero que se calle el de al lado: si cantamos juntos no se nos entiende.';
      return tick - (c.toSong ?? -1e9) < 200 ? 'Escucho a los que cantan y voy hacia el que mejor lo hace.' : '';
    case 'bat': return batThought(c, tick);
    case 'sloth': return c.want === 'Call' ? '¡Aaay! Que me oigan los machos de por acá.' : c.lure && !c.mom ? 'Una hembra gritó para aquel lado. Voy yendo...' : c.preg ? 'Llevo una cría en la panza.' : '';
    case 'monkey': return monkeyThought(c, tick);
    case 'parrot': case 'toucan': return birdThought(c, tick);
    case 'jaguar':
      if (c.want === 'Call') return 'Rujo fuerte. Que me oiga alguno, esté donde esté.';
      if (c.want === 'Court') return 'La oí rugir. Voy con ella, despacio y sin apurarla.';
      if (c.wooing != null && c.sex === 'F') return 'Este me acompaña hace un rato. Todavía lo estoy mirando.';
      if (c.due) return 'Vienen cachorros. Mejor como bien ahora.';
      if (c.s === 'rake') return 'Dejo mis garras marcadas en este árbol: el que pase va a saber que acá vivo yo.';
      if (tick - (c.readT ?? -1e9) < 250) return c.readSex === c.sex ? 'Estas marcas son de otro: mejor corro mi zona para otro lado.' : 'Estas marcas son de un jaguar que me interesa: anda por acá.';
      return c.young && c.wetPlay > tick ? '¡Agua! Chapoteo en la orilla mientras mamá descansa.' : '';
    case 'pfish':
      if (c.s === 'ford') return (c.vf ?? 1) < 0.5 ? 'Acá no hay para comer. El agua corre para allá: me voy con ella.' : 'Se abrió un paso. ¿A dónde irá?';
      if (c.s === 'flop' && c.ri) return 'Se fue el agua y me quedé en el camino...';
      if (c.s === 'court') return 'Ese macho hizo un buen nido: ahí pongo mis huevos.';
      if ((c.puff ?? 0) > tick) return '¡Me inflo! A ver quién se traga esto.';
      if (c.s === 'shoo') return '¡Fuera! Acá están mis huevos.';
      if (c.s === 'dig') return 'Que quede bien prolijo: si le gusta, una hembra va a poner acá.';
      if (c.bx != null && (c.gd ?? 0) > tick) return 'Les muevo el agua con las aletas para que respiren. No me voy de acá.';
      if (c.bx != null && c.bq >= 1) return 'Mi nido está listo. Ahora falta que venga una hembra.';
      if (c.coc) return 'Acá adentro, en mi capullo, nadie me huele.';
      if (c.bury) return 'Quieto en la arena: no me ven. Cuando pase algo chico, salto.';
      if (tick - (c.froze ?? -1e9) < 60) return 'Algo asustó a otro de los míos: me quedo duro, que no me vean.';
      return (c.tight ?? 0) > tick ? 'Hay peligro en el agua: nado bien pegado a los demás.' : '';
    case 'orca':
      if (c.wash) return c.s === 'spy' ? 'Ahí arriba hay una foca. La veo. ¡Vengan!' : 'Todas juntas, en fila: la ola la va a bajar del hielo.';
      if (c.s === 'rest') return 'Descanso al lado de las mías. Subimos a respirar todas a la vez.';
      if (c.s === 'spy') return 'Saco la cabeza para mirar qué hay arriba del hielo.';
      if (c.s === 'hunt') return c.prey?.c?.k === 'pfish' ? 'Un coletazo, y a comer los que queden mareados.' : 'No la dejen llegar al hielo.';
      if (c.want === 'Social' && !c.young) return 'Una de las mías quiere conocer a alguien. Vamos mar afuera, a escuchar.';
      return c.young && c.mom ? 'Voy pegada a mamá.' : '';
    case 'seaotter': return seaOtterThought(c, tick);
    case 'axolotl': return axolotlThought(c, tick);
    case 'octopus': return octopusThought(c, tick);
    case 'camazotz': return camazotzThought(c, tick);
    case 'kraken': return krakenThought(c, tick);
    case 'coral': return coralThought(c, tick);
    case 'urchin': return c.s === 'hide' ? 'Algo hizo sombra. Púas para arriba y quieto.' : c.s === 'dry' ? 'Me seco... ¿dónde está el mar?' : '';
    case 'clam': return c.s === 'hide' ? 'La arena tembló: cierro y me hundo.' : c.s === 'dry' ? 'Aprieto fuerte, que no se me vaya el agua de adentro.' : '';
    case 'polar': return c.want === 'Court' ? 'Encontré su rastro en la nieve. La sigo, sin apurarla.' : c.sex === 'F' && Object.values(c.pals ?? {}).some(v => v > 0.1) ? 'Ese me viene siguiendo. Todavía no sé si me gusta.' : '';
    case 'leopard': return leopardThought(c, tick);
    case 'seal': case 'penguin':
      if (tick - (c.leoAt ?? -1e9) < 500) return 'Hay una foca leopardo ahí abajo. Todavía no me tiro.';
      if (c.s === 'flee' && c.safe) return '¡Al hielo, rápido! Ahí arriba no me alcanzan.';
      if (c.ice && tick - (c.peril ?? -1e9) < 240) return 'Siguen ahí abajo. Yo de acá no me muevo.';
      if (c.k === 'penguin' && c.want === 'Court') return 'Llamo con el pico para arriba, parado en mi nido. Miren qué piedras.';
      if (c.k === 'seal' && c.want === 'Court') return 'Doy vueltas, largo burbujas y canto bajo el agua. ¿Me estará mirando?';
      if (c.k === 'seal' && c.preg && !c.ice) return 'Falta poco: busco una orilla tranquila para mi cría.';
      return c.ice ? (c.k === 'seal' ? 'Acá arriba estoy tranquila: en el agua hay cosas con dientes.' : 'Miro bien el agua antes de tirarme.') : '';
    case 'whale':
      if (c.s === 'belly') return 'Me pongo panza arriba para descansar: así mi cría no mama por un rato.';
      if (c.s === 'spy') return 'Saco la cabeza del agua, parada, para mirar qué hay alrededor.';
      if (c.want === 'Calve') return 'Ya casi nace. Busco agua baja y tranquila.';
      if (c.want === 'Court') return c.sex === 'F' ? 'Me rodean varios. Me quedo con el que más me guste.' : 'Doy vueltas a su lado. Que me vea fuerte.';
      return c.young && c.mom?.s === 'belly' ? 'Mamá está panza arriba y no puedo mamar. Espero al lado.' : '';
  }
  return '';
}
export function wildText(c) {
  const out = [], f = c.sex === 'F';
  if (c.k === 'crab') {
    if (c.courts) out.push(`Saludando con la pinza atrajo a su cueva a ${times(c.courts, 'una cangreja', 'cangrejas')}`);
    if (c.duels) out.push(`Le ganó ${times(c.duels, 'un duelo', 'duelos')} de pinzas a otro macho`);
    if (c.mended) out.push(`Arregló su cueva ${times(c.mended, 'una vez', 'veces')} después de que le entró agua`);
  }
  if (c.k === 'tortoise') { const t = tortoiseText(c); if (t) out.push(t); }
  if (c.k === 'heron') out.push(...heronLife(c, times));
  if (c.k === 'anteater') out.push(...anteaterLife(c, times));
  if (c.k === 'shark') out.push(...sharkLife(c, times));
  if (c.k === 'swallow') out.push(...swallowLife(c, times));
  if (c.k === 'eagle' || c.k === 'owl' || c.k === 'vulture') out.push(...raptorLife(c, times));
  if (c.k === 'frog') {
    if (c.picked) out.push(`Por su canto ${times(c.picked, 'lo eligió una rana', 'ranas lo eligieron')}`);
    else if (c.charm > 2 && c.voice) out.push('Tiene un canto largo, de los que gustan');
    if (f && c.chose) out.push('Eligió pareja escuchando cantar a los machos');
  }
  if (c.k === 'jaguar' && c.claws) out.push(`Marcó su zona con las garras en ${times(c.claws, 'un árbol', 'árboles')}`);
  if (c.k === 'bat') out.push(...batLife(c, times));
  if (c.k === 'bat' && c.heards > 2) out.push('Escucha a los demás para saber dónde hay bichos');
  return out.join(' · ');
}

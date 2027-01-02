// El dragón. Sale de las leyendas de verdad, y de cada una se tomó algo:
// · El de Wawel (Cracovia) vivía en una cueva de la roca y bajaba a llevarse el ganado; con hambre, también gente.
// · El de Beowulf duerme sobre su cueva. Si lo molestan se acuerda de quién fue: sale de noche, quema el pueblo y vuelve a dormir.
// · Los de los cuentos ingleses (Lambton, Mordiford, Kellington) comían ovejas y vacas de los campos, y tomaban sol echados en la loma.
// Acá: tiene su guarida en la roca, duerme casi todo el día, y cuando tiene hambre sale a la tardecita o de noche. Busca ovejas, vacas, cabras y
// cerdos; si no hay, animales del monte; gente, solo muerto de hambre. Baja en picada, lo agarra con las garras, lo levanta y se lo lleva a comer
// a la guarida. Lo que sobra lo guarda y vuelve a comer de ahí. Si le pegan, suelta la presa, larga fuego y se acuerda del pueblo.
// Nunca aparece solo: lo suelta quien juega. No tiene cría (todavía).
import { hooks } from './mad.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=918';
import { SPECIES } from '../data/species.js';
import { burst, floatText } from '../core/fx.js';
import { did } from '../core/achievements.js?v=918';
import { lifeStage } from '../entities/spawn.js';
import { clamp, fly3 } from './critters.js';
import { cliffHome } from './vultures.js';
import { mindOfC, scared } from './critter-mind.js';
import { ownHours } from '../ai/own-hours.js?v=918';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { remember, aName } from '../ai/mind.js';
import { fightBack } from '../ai/fight.js';
import { spook } from '../ai/temper.js';
import { taste, ate } from '../ai/diet.js';
import { claim, myKill, biteC, killText } from '../ai/larder.js';
import { seize, unhand } from './powers.js?v=918';
import { structures, fuelAt, ignite } from './fire.js';
import { singe } from './sear.js';
import { noteDanger } from './danger.js';
import { ownerAt } from './kingdoms.js';
import { nameOf } from './family.js';

const DAY = TICKS_PER_DAY, HIGH = 3.6, CRUISE = 0.085, DIVE = 0.19, LOADED = 0.06, HUNGRY = 0.6, starved = o => 0.06 + 0.2 * mindOfC(o).bold;   // con cuánta hambre se anima a la gente: el atrevido antes, el cauto recién al final
export const FLAME = 60;                                                  // cuántos ticks dura una llamarada (lo mismo que en render/dragon-body.js)
const HERD = new Set(['sheep', 'cow', 'goat', 'pig']), GAME = new Set(['sheep', 'cow', 'goat', 'pig', 'cerdoli', 'deer', 'boar']);
const NECK = 1.05;                                                        // del medio del cuerpo a la boca, en casillas
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export const denOf = (grid, o) => [o.home % grid.w + 0.5, ((o.home / grid.w) | 0) + 0.8];
const say = (o, tick) => { o.roarAt = tick; floatText(o.x, o.y - 1.5 - (o.z ?? 0), '¡GROAAAR!'); };

// ---- la guarida: roca pelada lejos de las casas y de otro dragón; sin montañas, el lugar donde lo soltaron ----
function findDen(grid, rng, x, y, me = null) {
  let best = -1, bs = Infinity;
  for (let k = 0; k < 8; k++) {
    const h = cliffHome(grid, rng, [x, y]); if (h < 0) break;
    const q = { x: h % grid.w, y: (h / grid.w) | 0 }, other = onesOf(grid, 'dragon').some(c => c.k === 'dragon' && c !== me && !c.gone && Math.hypot(c.home % grid.w - q.x, ((c.home / grid.w) | 0) - q.y) < 14);
    const s = Math.hypot(q.x - x, q.y - y) + (other ? 60 : 0); if (s < bs) { bs = s; best = h; }
  }
  if (best >= 0) return best;
  let bd = Infinity; const cx = Math.floor(x), cy = Math.floor(y);         // sin roca en toda la isla: tierra firme cerca de donde cayó
  for (let r = 0; r <= Math.max(grid.w, grid.h) && best < 0; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !grid.inside(cx + dx, cy + dy)) continue;
    const i = (cy + dy) * grid.w + cx + dx, d = Math.hypot(dx, dy); if (d < bd && grid.passable(cx + dx, cy + dy) && !grid.tree[i] && !grid.built[i]) { bd = d; best = i; }
  }
  return best;
}
const badDen = (grid, i) => i == null || i < 0 || (grid.lava?.[i] ?? 0) > 0.02 || !!grid.cone?.[i] || !!grid.lakeWet?.[i];

// ---- la presa ----
const person = (w, e) => w.has(e, 'Person');
function wants(w, o, e, starving) {                                       // cuánto le tienta (0: ni la mira)
  const id = w.get(e, 'Species').id, b = w.get(e, 'Brain');
  if (w.get(e, 'Mover')?.aloft || w.get(e, 'Mover')?.swim || b?.inDen || b?.inside || w.has(e, 'Carcass') || !(w.get(e, 'Health')?.hp > 0)) return 0;
  if (person(w, e)) return starving && lifeStage(w, e) !== 'young' ? 0.5 : 0;
  if (!GAME.has(id)) return 0;
  return Math.max(0.3, taste(o, id)) * (HERD.has(id) ? 1.5 : 0.6) * (lifeStage(w, e) === 'young' ? 0.6 : 1);
}
function preyBy(w, o, x, y, r) {
  const starving = (o.vf ?? 1) < starved(o); let best = null, bs = Infinity;
  for (const e of w.query('Species', 'Position', 'Health', 'Mover')) {
    const p = w.get(e, 'Position'); if (Math.abs(p.x - x) > r || Math.abs(p.y - y) > r) continue;
    const d = Math.hypot(p.x - x, p.y - y); if (d > r) continue;
    const like = wants(w, o, e, starving); if (!(like > 0)) continue;
    const s = (d + 3) / like; if (s < bs) { bs = s; best = e; }
  }
  return best;
}
// Lo ven venir (o caer): los animales corren y la gente grita.
function terror(w, grid, o, tick, r, hurt = false) {
  for (const e of w.query('Species', 'Position', 'Brain', 'Health')) {
    const p = w.get(e, 'Position'); if (e === o.hold || Math.abs(p.x - o.x) > r || Math.abs(p.y - o.y) > r || gap(p, o) > r) continue;
    const b = w.get(e, 'Brain'); if (b.inside || b.inDen || w.get(e, 'Mover')?.aloft) continue;
    if (person(w, e)) { b.asleep = false; if (!w.has(e, 'Soldier') && !w.has(e, 'Bow') && b.job?.type !== 'Stand' && !(b.job?.type === 'DareDragon' && b.job.face)) spook(w, grid, e, o, tick, hurt); remember(b, 'danger', o.x, o.y, tick, 0.6, 'dragon'); continue; }
    if ((SPECIES[w.get(e, 'Species').id].scale ?? 1) > 1.9 && !HERD.has(w.get(e, 'Species').id)) continue;                                   // el elefante no corre
    b.asleep = false; b.retreat = { x: o.x, y: o.y, until: tick + 160 }; b.nextThink = tick; remember(b, 'danger', o.x, o.y, tick, 0.7, 'dragon');
  }
  if (tick % 3 === 0) for (const c of grid.critters) if (c !== o && !c.gone && c.mi && c.k !== 'dragon' && (c.z ?? 0) < 2 && gap(c, o) < r * 0.7) scared(c, o.x, o.y, tick, 'dragon', 0.5);
}
function drop(w, grid, o) {                                               // abre las garras
  const e = o.hold; o.hold = null; o.prey = null; if (e != null) unhand(w, grid, e);
}

// ---- el fuego ----
function breathe(w, o, x, y, tick, rest = 260) {
  if (tick < (o.flameNext ?? 0)) return false;
  o.flameAt = tick; o.flameNext = tick + rest; o.aim = { x, y }; if (Math.abs(x - o.x) > 0.2) o.face = x > o.x ? 1 : -1;
  floatText(o.x, o.y - 1, '¡Fuuush!'); return true;
}
export const flaming = (o, tick) => tick >= (o.flameAt ?? 1e9) && tick - o.flameAt < FLAME;
function burnAhead(w, grid, rng, o, tick) {
  if (!flaming(o, tick) || !o.aim || tick - o.flameAt < 14 || tick % 8) return;
  const { x, y } = o.aim, tx = Math.floor(x), ty = Math.floor(y), hot = (px, py) => Math.hypot(px - x, py - y) < 1.1;
  for (const e of w.query('Health', 'Position', 'Species')) {
    const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (e === o.hold || b?.inside || b?.inDen || w.get(e, 'Mover')?.aloft || !hot(p.x, p.y)) continue;
    const H = w.get(e, 'Health'); H.hp -= Math.min(H.max * 0.05, 6); singe(H, tick, 0.2); if (H.hp <= 0) { H.cause = 'dragón'; continue; }
    w.add(e, 'OnFire', { until: tick + 40 }); hooks.struck?.(w, tick, e, o, 0.08); if (b) { b.asleep = false; b.nextThink = tick; if (!person(w, e)) b.retreat = { x: o.x, y: o.y, until: tick + 200 }; }
  }
  if (!grid.inside(tx, ty) || grid.weather === 'rain') return;            // con lluvia no prende
  const i = ty * grid.w + tx, kind = fuelAt(grid, i, tick, structures(w, grid));
  if (kind && rng() < (kind === 'stone' ? 0.1 : kind === 'grass' ? 0.12 : 0.6) && ignite(grid, i, tick, kind)) tally(grid, 'dragonPrende');
  else if (!grid.built[i] && grid.burnt) grid.burnt[i] = Math.max(grid.burnt[i], 12);
}

// ---- lo que siente cuando le pegan ----
// Una persona le dio (ai/temper.js, handled). true: afloja y se va.
export function dragonStruck(w, grid, rng, o, who, frac, tick) {
  o.pain = (o.pain ?? 0) + frac; const p = w.get(who, 'Position'), m = mindOfC(o);
  const v = ownerAt(grid, Math.floor(p.y) * grid.w + Math.floor(p.x)), home = v >= 0 ? v : w.get(who, 'Home')?.village ?? -1;
  if (home >= 0) o.grudge = { v: home, n: (o.grudge?.v === home ? o.grudge.n ?? 1 : 0) + 1, until: tick + (1.5 + 3 * m.bold) * DAY, by: person(w, who) ? nameOf(w, who) : null };   // se acuerda de qué pueblo fue
  remember(o, 'danger', o.x, o.y, tick, 0.5, 'human');
  if (o.pain > 0.06 + 0.12 * m.bold || (o.vh ?? 1) < 0.4) { if (o.hold != null) tally(grid, 'dragonSuelta'); drop(w, grid, o); leave(o, 'home'); o.pain = 0; return true; }
  if (!(o.z > 0.6) && gap(p, o) < 5 && breathe(w, o, p.x, p.y, tick)) say(o, tick);
  return false;
}
export function dragonYield(w, grid, o) { drop(w, grid, o); leave(o, 'home'); }
function leave(o, s) { o.s = s; o.t = 0; o.prey = null; }

// Vuela hacia (x, y) y a la vez sube o baja hacia z, cada cosa a su paso (con fly3 no levantaba vuelo si iba lejos). true: llegó.
function wingTo(o, x, y, z, v, lift = 0.035) {
  v *= o.sk ?? 1; const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy), dz = z - (o.z ?? 0);
  o.z = (o.z ?? 0) + clamp(dz, -lift, lift); if (Math.abs(dx) > 0.06) o.face = dx > 0 ? 1 : -1;
  if (d <= v) { o.x = x; o.y = y; return Math.abs(z - o.z) < 0.02; }
  o.x += dx / d * v; o.y += dy / d * v; return false;
}

// ---- cada paso ----
export function dragonStep(w, grid, rng, o, tick, env) {
  let news = null; const Z = o.z ?? 0;
  if (badDen(grid, o.home) || (tick % 900 === o.e % 900 && grid.built[o.home])) { const h = findDen(grid, rng, o.x, o.y, o); if (h < 0) { o.home = Math.floor(o.y) * grid.w + Math.floor(o.x); } else o.home = h; if (o.s === 'sleep' || o.s === 'lie') leave(o, 'home'); }
  if (o.pain > 0 && tick % 60 === 0) o.pain = Math.max(0, o.pain - 0.02);
  if (o.grudge && tick > o.grudge.until) o.grudge = null;
  if (o.hold != null) {                                                   // ¿la sigue teniendo?
    const A = w.get(o.hold, 'Mover')?.aloft;
    if (A?.by === 'mano') { did('sueltapresa'); o.hold = null; o.prey = null; say(o, tick); leave(o, 'home'); }   // se la sacó la mano
    else if (A?.by !== 'dragon') { o.hold = null; o.prey = null; if (o.s === 'grip' || o.s === 'haul') leave(o, 'home'); }
    else if (o.s !== 'grip' && o.s !== 'haul') { o.s = 'haul'; o.t = 6000; }   // algo lo distrajo (la lava de abajo) y la tiene igual: sigue viaje con ella
  }
  burnAhead(w, grid, rng, o, tick);
  const [dx, dy] = denOf(grid, o);
  switch (o.s) {
    case 'sleep': case 'lie': return atDen(w, grid, rng, o, tick, env, dx, dy);
    case 'took': {                                                        // el cuerpo ya está en el suelo
      let e = null, bd = 3; for (const q of w.query('Carcass', 'Position')) { const d = gap(w.get(q, 'Position'), o); if (d < bd) { bd = d; e = q; } }
      if (e != null) { o.meal = e; o.s = 'eat'; o.t = 900; claim(w, e, o, o.e, 'dragon', tick); } else if (--o.t <= 0) o.s = 'lie';
      return null;
    }
    case 'eat': eat(w, grid, o, tick); return null;
    case 'gift': return eatGift(grid, o, tick);
    case 'up': {
      if (fly3(o, clamp(o.x + (o.face ?? 1) * 3, 1, grid.w - 1), clamp(o.y - 0.4, 1, grid.h - 1), HIGH, 0.05) || o.z >= HIGH - 0.1) { o.s = 'soar'; o.t = 1500; if (o.wx == null) aimSoar(w, grid, rng, o, tick); }
      return null;
    }
    case 'soar': return soar(w, grid, rng, o, tick, env);
    case 'dive': {
      const e = o.prey?.e, p = e != null && w.has(e, 'Health') ? w.get(e, 'Position') : null;
      if (!p || --o.t <= 0 || !(wants(w, o, e, (o.vf ?? 1) < starved(o) + 0.1) > 0)) { leave(o, 'up'); o.wx = null; return null; }   // se le metió adentro, o al agua
      if (o.t % 12 === 0) terror(w, grid, o, tick, 7);
      const d = gap(p, o); if (!fly3(o, p.x, p.y + 0.12, d > 3 ? Math.max(0.6, Z - 0.05) : 0.1, DIVE)) return null;
      if (!seize(w, grid, e)) { leave(o, 'up'); return null; }
      o.hold = e; o.s = 'grip'; o.t = 100; o.z = 0.5; tally(grid, 'dragonAgarra'); burst(p.x, p.y, 'dust'); say(o, tick); terror(w, grid, o, tick, 9, person(w, e));
      noteDanger(grid, Math.floor(p.x), Math.floor(p.y), 'dragon', tick, person(w, e)); remember(o, 'food', p.x, p.y, tick, 1);
      const fb = person(w, e) ? null : fightBack(w, rng, tick, o, e, { surprise: true }); if (o.gone) { drop(w, grid, o); return null; }
      if (fb?.quit) { drop(w, grid, o); leave(o, 'up'); o.wx = null; }     // una vaca que se defiende le puede costar un ojo
      return null;
    }
    case 'grip': {
      o.z = 0.5 + Math.sin(tick * 0.35) * 0.08;                                                        // la aprieta contra el suelo y toma impulso: es cuando la gente lo puede alcanzar
      if (o.hold == null) { leave(o, 'up'); return null; }
      const near = o.t % 20 === 0 ? nearFolk(w, o, 3.2) : null; if (near) breathe(w, o, near.x, near.y, tick);
      if (--o.t > 0) return null;
      o.s = 'haul'; o.t = 6000; const id = w.get(o.hold, 'Species').id;
      const what = person(w, o.hold) ? nameOf(w, o.hold) : aName(id);
      return `¡Un dragón se llevó por el aire a ${what}!`;
    }
    case 'haul': {
      if (o.hold == null) { leave(o, 'home'); return null; }
      const d = Math.hypot(dx - o.x, dy - o.y), z = d < 0.5 ? 0.75 : Math.min(HIGH * 0.85, 0.75 + d * 0.6); if (tick % 90 === 0 && Z < 4) terror(w, grid, o, tick, 5);
      if (!wingTo(o, dx, dy, z, LOADED * (Z < 0.9 && d > 2.4 ? 0.5 : 1))) return null;
      const e = o.hold, id = w.get(e, 'Species').id, H = w.get(e, 'Health'), p = w.get(e, 'Position'), folk = person(w, e);
      drop(w, grid, o); p.x = clamp(dx + (o.face ?? 1) * 1.1, 0.5, grid.w - 0.5); p.y = dy + 0.06; H.hp = 0; H.cause = 'dragón'; ate(o, id, true, 0.7); tally(grid, `dragonCome:${id}`);
      if (folk) noteDanger(grid, Math.floor(p.x), Math.floor(p.y), 'dragon', tick, true);
      o.z = 0; o.s = 'took'; o.t = 60; return null;
    }
    case 'raid': return raid(w, grid, rng, o, tick);
    default: {                                                            // 'home': de vuelta
      const d = Math.hypot(dx - o.x, dy - o.y), z = d < 0.15 ? 0 : Math.min(HIGH, d * 0.6);
      if (wingTo(o, dx, dy, z, d < 2 ? CRUISE * 0.6 : CRUISE, 0.05)) { o.z = 0; o.s = 'lie'; o.t = 200; }
      return news;
    }
  }
}
const nearFolk = (w, o, r) => { let best = null, bd = r; for (const e of w.query('Person', 'Position', 'Health')) { const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (e === o.hold || b?.inside || w.get(e, 'Mover')?.aloft) continue; const d = gap(p, o); if (d < bd) { bd = d; best = p; } } return best; };

// ¿Se la cobra? No todos los dragones son rencorosos: el atrevido, enseguida; el nervioso, solo si le pegaron muchas veces.
const vengeful = o => { const m = mindOfC(o); return 0.9 * m.bold - 0.5 * m.nervous + 0.12 * Math.min(5, o.grudge?.n ?? 1); };
// En la guarida: duerme, toma sol, echa al que se acerca y piensa si sale.
function atDen(w, grid, rng, o, tick, env, dx, dy) {
  if (Math.hypot(o.x - dx, o.y - dy) > 0.3) { leave(o, 'home'); return null; }
  o.z = 0;
  if (tick % 20 === o.e % 20) {
    const p = nearFolk(w, o, o.s === 'sleep' ? 2.6 : 4.2);
    if (p) {                                                              // alguien en su puerta: primero ruge, y si no se va, fuego
      o.look = { x: p.x, y: p.y, until: tick + 60 }; o.face = p.x > o.x ? 1 : -1; if (o.s === 'sleep') { o.s = 'lie'; o.t = 500; }
      o.irked = (o.irked ?? 0) + 1; if (o.irked === 1) { say(o, tick); terror(w, grid, o, tick, 5); tally(grid, 'dragonRuge'); } else if (o.irked > 5 && gap(p, o) < 3 && breathe(w, o, p.x, p.y, tick)) o.irked = 1;
    } else if (o.irked > 0) o.irked = 0;
  }
  if (--o.t > 0) return null;
  o.t = 80 + Math.floor(rng() * 60);
  const gift = (o.vf ?? 1) < 0.85 ? giftBy(grid, o, tick) : null; if (gift) { o.gift = gift.at; o.ate = 0; o.s = 'gift'; o.t = 900; return null; }   // le dejaron carne (world/dragon-folk.js)
  const left = myKill(w, o, tick), vf = o.vf ?? 1, dark = ownHours(o, env, 17, 6.5);
  if (left && vf < 0.75 && gap(left, o) < 4) { o.meal = left.e; o.s = 'eat'; o.t = 900; return null; }
  const raidy = o.grudge && vengeful(o) > 0.3 && dark && env.hour !== 0 && (o.vh ?? 1) > 0.55 && (env.hour >= 20 || env.hour < 4);
  const want = decide(o, tick, rng, { can: ['Rest', 'Sleep', 'Bask', 'Explore', ...(vf < HUNGRY && !left && (dark || vf < 0.3) ? ['Hunt'] : []), ...(raidy ? ['Avenge'] : [])], prey: foodMemory(o, tick, 80) ? 1 : 0.6, huntBelow: HUNGRY, night: true,
    extra: { Bask: !env.wet && env.hour >= 9 && env.hour < 16 ? 0.95 : 0, Avenge: raidy ? 0.7 + vengeful(o) : 0 }, scale: { Explore: dark ? 1 : 0.4 }, add: { Hunt: vf < 0.3 ? 0.8 : 0.35 } });
  if (want === 'Hunt' || want === 'Explore' || want === 'Avenge') {
    o.goal = want === 'Avenge' ? 'raid' : want === 'Hunt' ? 'hunt' : 'roam'; o.s = 'up'; o.t = 0; o.wx = null; if (want !== 'Explore') say(o, tick); return null;
  }
  o.s = want === 'Bask' ? 'lie' : 'sleep'; o.t = 300 + Math.floor(rng() * 500); return null;
}
function eat(w, grid, o, tick) {
  const c = o.meal != null ? w.get(o.meal, 'Carcass') : null, q = c && w.get(o.meal, 'Position');
  if (!c || c.meat <= 0.4 || (o.vf ?? 1) >= 0.98 || --o.t <= 0) { if (c && c.meat > 1) claim(w, o.meal, o, o.e, 'dragon', tick); o.meal = null; o.s = 'lie'; o.t = 160; return; }
  const s = o.x <= q.x ? 1 : -1, tx = q.x - s * NECK, d = Math.hypot(tx - o.x, q.y - 0.05 - o.y);
  if (gap(q, o) > 5) { o.meal = null; o.s = 'home'; return; }
  o.face = s; if (d > 0.05) { const k = Math.min(1, 0.03 / d); o.x += (tx - o.x) * k; o.y += (q.y - 0.05 - o.y) * k; if (d > 0.4) return; }
  if (tick % 14 === 0) { biteC(o, c, 0.9); if (tick % 28 === 0) burst(q.x, q.y, 'dust'); }
}
// La carne que le dejó la gente del pueblo. Con la panza llena no sale a cazar, y el enojo se le pasa antes.
const MORSEL = 0.08, giftBy = (grid, o, tick) => (grid.dragonGifts ?? []).filter(g => g.n > 0 && tick - g.at < 1.5 * DAY && gap(g, o) < 10).sort((a, b) => gap(a, o) - gap(b, o))[0] ?? null;
function eatGift(grid, o, tick) {
  const g = (grid.dragonGifts ?? []).find(q => q.at === o.gift && gap(q, o) < 12); if (!g || --o.t <= 0) { leave(o, 'home'); return null; }
  const s = o.x <= g.x ? 1 : -1; if (!o.ate && !wingTo(o, g.x - s * NECK, g.y - 0.05, 0, CRUISE * 0.35)) return null; if (!o.ate) { o.face = s; o.ate = 1; }
  if (tick % 20) return null; g.n--; o.vf = Math.min(1, (o.vf ?? 1) + MORSEL); burst(g.x, g.y, 'dust'); if (g.n > 0) return null;
  tally(grid, 'dragonOfrenda'); if (o.grudge) o.grudge.until -= DAY; leave(o, 'home'); return (o.vf ?? 1) > HUNGRY ? 'El dragón se comió la carne que le dejaron y se quedó tranquilo en su guarida' : 'El dragón se comió la carne que le dejaron, pero se quedó con hambre';
}
// Hacia dónde va: a un lugar donde ya comió, a los campos de un pueblo, o a dar una vuelta por la isla.
function aimSoar(w, grid, rng, o, tick) {
  if (o.goal === 'raid') return;
  const mem = o.goal === 'hunt' && rng() < 0.6 ? foodMemory(o, tick, 90) : null;
  if (mem) { o.wx = mem.x; o.wy = mem.y; return; }
  if (o.goal === 'hunt') {                                                // desde arriba ve lejos: si hay un rebaño, va para ahí
    const e = preyBy(w, o, o.x, o.y, 34); if (e != null) { const p = w.get(e, 'Position'); o.wx = p.x; o.wy = p.y; return; }
  }
  for (let k = 0; k < 14; k++) { const x = 3 + rng() * (grid.w - 6), y = 3 + rng() * (grid.h - 6), i = Math.floor(y) * grid.w + Math.floor(x); if (grid.lakeWet?.[i] || !grid.terrainPassable(Math.floor(x), Math.floor(y))) continue; o.wx = x; o.wy = y; if (Math.hypot(x - o.x, y - o.y) < 45) break; }
  o.wx ??= grid.w / 2; o.wy ??= grid.h / 2;
}
function soar(w, grid, rng, o, tick) {
  if (o.goal === 'raid') { o.s = 'raid'; o.t = 2600; o.mark = null; return null; }
  if (o.wx == null) aimSoar(w, grid, rng, o, tick);
  o.a = (o.a ?? 0) + 0.02; const far = Math.hypot(o.wx - o.x, o.wy - o.y);
  wingTo(o, o.wx + (far < 6 ? Math.cos(o.a) * 4 : 0), o.wy + (far < 6 ? Math.sin(o.a) * 2.4 : 0), HIGH, CRUISE);
  if (far < 5 && tick % 40 === 0 && rng() < 0.25) o.wx = null;            // ya dio unas vueltas acá: a otro lado
  if (o.goal === 'hunt' && (tick + o.e) % 15 === 0) {
    const e = preyBy(w, o, o.x, o.y, 9.5); if (e != null) { o.prey = { e, id: w.get(e, 'Species').id }; o.s = 'dive'; o.t = 190; terror(w, grid, o, tick, 8); floatText(o.x, o.y - 3, '¡GROAAAR!'); return null; }
  }
  if (--o.t <= 0 || (o.ve ?? 1) < 0.08) { if (o.goal === 'hunt') tally(grid, 'dragonNoEncuentra'); leave(o, 'home'); }
  return null;
}
// La venganza: de noche, una pasada sobre el pueblo que lo lastimó. Prende una casa o un sembrado y se va. Con eso queda a mano.
function raid(w, grid, rng, o, tick) {
  const G = o.grudge; if (!G || --o.t <= 0) { o.grudge = null; leave(o, 'home'); return null; }
  if (!o.mark) {
    const L = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'), p = w.get(e, 'Position'); if ((s.village ?? 0) !== G.v || fuelAt(grid, Math.floor(p.y) * grid.w + Math.floor(p.x), tick, structures(w, grid)) == null) continue; L.push(p); }
    const p = L.length ? L[Math.floor(rng() * L.length)] : null; if (!p) { o.grudge = null; leave(o, 'home'); return null; }
    o.mark = { x: p.x, y: p.y, side: o.x < p.x ? -1 : 1 };
  }
  const M = o.mark, d = Math.hypot(M.x - o.x, M.y - o.y);
  if (M.lit) { if (!flaming(o, tick)) { o.grudge = null; o.mark = null; leave(o, 'home'); } return null; }
  if (d < 9 && tick % 30 === 0) terror(w, grid, o, tick, 8);
  if (!wingTo(o, M.x + M.side * 2.6, M.y + 0.2, d > 8 ? HIGH : 1.3, d > 8 ? CRUISE * 1.2 : CRUISE, 0.05)) return null;
  o.face = -M.side; o.flameNext = 0; breathe(w, o, M.x, M.y, tick); say(o, tick); M.lit = true; tally(grid, 'dragonVenganza');
  noteDanger(grid, Math.floor(M.x), Math.floor(M.y), 'dragon', tick, true);
  return 'El dragón se acordó de quiénes lo lastimaron: volvió de noche y quemó el pueblo';
}
// Algo lo asustó o lo golpeó (el rayo, otro animal): si está quieto, se levanta y se va; en vuelo, sigue.
export function dragonScare(o, from, tick) { if (o.s === 'sleep') { o.s = 'lie'; o.t = 60; } if (from) o.look = { x: from.x, y: from.y, until: tick + 90 }; }

export function releaseDragon(grid, x, y, rng, tick) {
  const near = onesOf(grid, 'dragon').filter(c => c.k === 'dragon' && !c.gone), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : rng() < 0.5 ? 'M' : 'F', home = findDen(grid, rng, x + 0.5, y + 0.5);
  const tint = [0, 1, 2, 3].sort((a, b) => near.filter(c => c.tint === a).length - near.filter(c => c.tint === b).length || rng() - 0.5)[0], rock = home >= 0 && grid.map.bio[home] !== undefined && Math.hypot(home % grid.w - x, ((home / grid.w) | 0) - y);
  grid.critters.push(being({ k: 'dragon', home: home < 0 ? y * grid.w + x : home, sex, tint, x: x + 0.5, y: y + 0.6, z: 1.4, s: 'home', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, vf: 0.55, born: tick - Math.floor((8 + rng() * 30) * YEAR) }));
  tally(grid, 'dragonSuelto');
  return rock > 1.5 ? `${sex === 'F' ? 'Una dragona' : 'Un dragón'}: va a buscar su guarida en la roca. Cuando tenga hambre va a salir por ovejas y vacas` : `${sex === 'F' ? 'Una dragona' : 'Un dragón'}: esta es su guarida. Cuando tenga hambre va a salir por ovejas y vacas`;
}

// ---- la ficha ----
export function dragonDoing(grid, o) {
  const f = o.sex === 'F', w = grid._w, id = o.hold != null && w?.has(o.hold, 'Species') ? (w.has(o.hold, 'Person') ? nameOf(w, o.hold) : aName(w.get(o.hold, 'Species').id)) : null;
  if (flaming(o, grid.tickNow ?? 0)) return '¡echando fuego!';
  if (o.s === 'soar' || o.s === 'up') return o.goal === 'hunt' ? 'volando alto, buscando un rebaño' : o.goal === 'raid' ? 'volando hacia el pueblo que lo lastimó' : 'dando una vuelta por la isla';
  return { sleep: f ? 'dormida en su guarida' : 'dormido en su guarida', lie: f ? 'echada en la puerta de su guarida' : 'echado en la puerta de su guarida', dive: '¡en picada sobre su presa!', grip: `apretando contra el suelo a ${id ?? 'su presa'}`, haul: `llevándose por el aire a ${id ?? 'su presa'}`, took: 'en su guarida, con lo que cazó', eat: 'comiendo en su guarida', gift: 'comiendo la carne que le dejaron', raid: '¡atacando el pueblo que lo lastimó!' }[o.s] ?? 'volviendo a su guarida';
}
export function dragonInfo(grid, o) {
  const own = grid._w ? killText(grid._w, o, o.x, o.y, grid.tickNow ?? 0, o.sex === 'F') : '', G = o.grudge ? `Se acuerda del pueblo que lo lastimó${vengeful(o) > 0.3 ? ' y va a volver de noche' : ', pero no quiere volver a acercarse'}` : '';
  return `<strong>${o.sex === 'F' ? 'Dragona' : 'Dragón'}</strong>${dragonDoing(grid, o)}${own ? ` · ${own}` : ''}${G ? ` · ${G}` : ''} · Duerme casi todo el día en la roca y sale al atardecer. Se lleva ovejas y vacas en las garras y las come en su guarida. El fuego no lo quema. Con flechas y entre varios se lo puede correr, pero no se olvida`;
}

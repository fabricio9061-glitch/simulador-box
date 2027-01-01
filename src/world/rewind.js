// El Reloj (pestaña Divinidad): para atrás, una persona pasa a ser un neandertal; para adelante, un mono también. Cambian el cuerpo y la mente. Tocado de nuevo, vuelve a ser quien era.
// (En la vida real los neandertales eran primos nuestros y no venían de los monos de hoy: es un poder del que juega, no una clase de historia.)
// · Lo que era queda entero en Brain.was: de la persona, sus componentes y de quién era pareja; del mono, su alma (soul.js). Se guarda con la partida.
// · Mientras cambia no hace nada (Brain.turn, tarea ClockTurn): se marea, y el cuerpo le va y viene entre los dos (render/realm-cloth.js). El mono espera quieto (c.rw).
// · A las otras razas, a los mutantes, a los zombies y al que nació neandertal no les hace nada.
import { SPECIES } from '../data/species.js';
import { RACES } from '../data/races.js?v=877';
import { traitsOf } from '../data/atomo.js?v=877';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { lifeStage, spawnAnimal } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { being } from './being.js';
import { critSoul } from './soul.js';
import { lifeFor } from './mettle.js?v=877';
import { feel } from './feelings.js';
import { bond } from './social.js';
import { nameOf } from './family.js';
import { afloatNow, leaveTown } from './person-mutant.js?v=877';
import { kinBack } from './revive.js';

export const TURN = 90, APE = 50;                                         // cuánto tarda, en ticks (10 por segundo)
const race = (w, e) => w.get(e, 'Person')?.race ?? null, copy = v => (v ? JSON.parse(JSON.stringify(v)) : undefined);
const grownUp = w => [...w.query('Person', 'Health')].some(e => race(w, e) === 'neander' && !w.has(e, 'Carcass') && lifeStage(w, e) !== 'young');
// De qué lado se lo ve en este momento mientras cambia: al principio casi siempre el de antes, al final casi siempre el nuevo. true: el nuevo.
export const flips = (b, e, tick) => { const T = b?.turn; if (!T) return false; const u = (tick - T.at) / TURN, k = Math.floor(tick / 5); return ((Math.sin(k * 12.9898 + e * 7.13) * 43758.5453) % 1 + 1) % 1 < (u - 0.12) * 1.25; };

// Lo que pasa al tocar a uno: 'atras', 'adelante', 'vuelve', 'ya', 'nacido', 'raza', 'mutante', 'zombie', 'espera', 'agua', 'chico', 'upa' o 'nada'.
export function rewind(w, grid, o, tick) {
  const c = o?.c; if (c) {
    if (c.k !== 'monkey' || c.gone || c.e == null || !c.mi) return 'nada'; if (c.mad?.z || c.zv) return 'zombie'; if (c.rw != null) return 'ya'; if (c.preg != null) return 'espera'; if (c.young && c.mom) return 'upa'; if (c.young && !grownUp(w)) return 'chico';
    c.rw = tick; return 'adelante';
  }
  const e = o?.e; if (e == null || !w.has(e, 'Species') || w.has(e, 'Carcass')) return 'nada'; const b = w.get(e, 'Brain'); if (!b) return 'nada';
  if (b.mad?.z || b.zv) return 'zombie'; if (b.mutant || b.morph) return 'mutante'; if (!w.has(e, 'Person')) return 'nada'; const r = race(w, e);
  if (b.turn) return 'ya'; if (r && r !== 'neander') return 'raza'; if (r && !b.was) return 'nacido'; if (w.has(e, 'Pregnancy')) return 'espera'; if (afloatNow(w, e) || !grid.terrainPassable(...spot(w, e))) return 'agua'; if (!r && lifeStage(w, e) === 'young' && !grownUp(w)) return 'chico';
  const m = w.get(e, 'Mover'), p = w.get(e, 'Position'); if (b.job?.type === 'InArms' && w.has(b.job.mom, 'Position')) { const q = w.get(b.job.mom, 'Position'); p.x = q.x; p.y = q.y; }
  b.turn = { at: tick, back: !!r }; b.asleep = b.resting = false; b.nextThink = tick; m.path.length = 0; m.run = m.sneak = false; return r ? 'vuelve' : 'atras';
}
const spot = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };
const sparks = (x, y, rng) => burst(x + (rng() - 0.5) * 0.8, y - rng() * 0.9, 'spark', rng);

// Cada tick (main.js). settle(e, race): en qué pueblo queda. Devuelve los que terminaron: [{ e, to, name, c }] (c: volvió a ser un mono).
export function rewindSystem(w, grid, tick, rng, root, settle) {
  let out = null;
  for (const c of grid.critters ?? []) {
    if (c.rw == null || c.gone) continue; if (c.mad?.z || c.zv) { c.rw = undefined; continue; }
    c.s = 'still'; c.t = 30; c.z = (c.z ?? 0) * 0.86; if (c.z < 0.05) c.z = 0; if (tick % 6 === 0) sparks(c.x, c.y - c.z, rng);
    if (tick - c.rw >= APE) { const e = rise(w, grid, c, tick, rng); settle(e, 'neander'); welcome(w, e, tick); (out ??= []).push({ e, from: c, to: 'neander', name: nameOf(w, e) }); }
  }
  for (const e of [...w.query('Person', 'Brain', 'Position')]) {
    const b = w.get(e, 'Brain'), T = b.turn; if (!T || w.has(e, 'Carcass')) continue; const p = w.get(e, 'Position'); w.get(e, 'Mover').path.length = 0; if (tick % 6 === 0) sparks(p.x, p.y, rng);
    if (tick - T.at < TURN) continue; b.turn = null; for (let n = 0; n < 5; n++) sparks(p.x, p.y, rng);
    if (!T.back) { back(w, e, b, tick); settle(e, 'neander'); welcome(w, e, tick); (out ??= []).push({ e, to: 'neander', name: nameOf(w, e) }); }
    else if (b.was.from === 'monkey') { const name = nameOf(w, e), c = shrink(w, grid, e, b); grid.critters.push(c); (out ??= []).push({ e, to: 'monkey', name, c }); }
    else { again(w, grid, root, e, b, settle, tick); (out ??= []).push({ e, to: 'human', name: nameOf(w, e) }); }
  }
  return out;
}
// Los que lo ven cambiar se quedan de una pieza, y el que cambió tampoco entiende nada.
function welcome(w, e, tick) {
  const p = w.get(e, 'Position'), n = nameOf(w, e), mine = w.get(e, 'Home')?.village; feel(w, e, 'miedo', 'no entiende qué le pasó', tick, 400);
  for (const o of w.query('Person', 'Brain', 'Position')) { const q = w.get(o, 'Position'), k = w.get(o, 'Home')?.village === mine; if (o === e || w.get(o, 'Brain').asleep || Math.hypot(q.x - p.x, q.y - p.y) > 9) continue; if (k) { bond(w, o, e, 0.1); bond(w, e, o, 0.1); feel(w, o, 'alegria', `llegó ${n}`, tick, 200); } else feel(w, o, 'miedo', `vio cambiar a ${n}`, tick, 300); }
}
const resize = (w, e, k) => { const H = w.get(e, 'Health'); H.max = Math.round(H.max * k); H.hp *= k; const v = w.get(e, 'Vital'); if (v) v.hpSeen = H.hp; };
const might = (w, e) => { const g = w.get(e, 'Genes'); return lifeFor(100, g, 'neander') / lifeFor(100, g, null); };
// La mente: más pegado a los suyos y más corajudo para lo grande, y con menos ganas de ver qué hay lejos.
const SHIFT = { social: 0.16, bold: 0.14, curious: -0.14 };
function rethink(w, e, was) { const m = mindOf(w, e, true); was.mind = { ...m }; for (const k in SHIFT) if (m[k] != null) m[k] = Math.round(Math.min(0.97, Math.max(0.03, m[k] + SHIFT[k])) * 100) / 100; }
// Pareja: siguen juntos si los dos son de lo mismo. Si no, el otro queda libre; si después también cambia, se vuelven a encontrar.
function pairUp(w, e, mate) {
  const f = w.get(e, 'Family'), now = f.partner, g = now != null && w.has(now, 'Health') ? w.get(now, 'Family') : null; if (g && race(w, now) !== race(w, e)) { if (g.partner === e) g.partner = null; f.partner = null; }
  if (f.partner == null && mate != null && w.has(mate, 'Health') && w.has(mate, 'Person') && race(w, mate) === race(w, e) && w.get(mate, 'Family')?.partner == null) { f.partner = mate; w.get(mate, 'Family').partner = e; }
}
function back(w, e, b, tick) {                                            // de persona a neandertal
  const P = w.get(e, 'Person'), inv = w.get(e, 'Inventory'), mate = w.get(e, 'Family').partner ?? null, L = leaveTown(w, e, tick), was = { from: 'human', at: tick, has: L.has, color: L.color, max: w.get(e, 'Health').max, mate }; w.get(e, 'Genes').color = L.color;
  delete was.has.Inventory; if (inv) w.add(e, 'Inventory', inv); b.was = was; w.add(e, 'Person', { name: P.name, temper: P.temper, race: 'neander', tone: e % RACES.neander.skins.length }); rethink(w, e, was); resize(w, e, might(w, e)); pairUp(w, e, mate);
}
function again(w, grid, root, e, b, settle, tick) {                       // y de vuelta
  const S = b.was, mate = w.get(e, 'Family').partner ?? S.mate, inv = w.get(e, 'Inventory'), k = might(w, e); leaveTown(w, e, tick); w.remove(e, 'Person'); w.get(e, 'Genes').mind = S.mind;
  for (const [c, v] of Object.entries(S.has)) if (!w.has(e, c)) w.add(e, c, v); if (inv) w.add(e, 'Inventory', inv); b.was = undefined; b.home = undefined; resize(w, e, 1 / k); if (S.max) w.get(e, 'Health').max = S.max; w.get(e, 'Genes').color = S.color ?? w.get(e, 'Genes').color;
  const f = w.get(e, 'Family'); pairUp(w, e, mate === f.partner ? S.mate : mate); const h = w.get(e, 'Home'); if (h) h.hut = w.has(h.hut ?? -1, 'Structure') ? h.hut : null;
  if (settle(e, null)) kinBack(w, grid, root, e); feel(w, e, 'alegria', 'volvió a ser quien era', tick, 400);
}
function rise(w, grid, c, tick, rng) {                                    // de mono a neandertal: el mismo ser, con su número, su mente, sus recuerdos y su edad
  const e = c.e, soul = critSoul(c, tick), hurt = Math.max(0.6, c.vh ?? 1), old = Math.min(0.85, (c.age ?? 0) / (c.agemax || 1)), adult = SPECIES.human.adultDays / SPECIES.human.maxAgeDays;
  let x = Math.floor(c.x), y = Math.floor(c.y); if (!grid.passable(x, y)) [x, y] = grid.nearbyTile(rng, x, y, 2) ?? [x, y];
  const t = spawnAnimal(w, rng, 'human', x, y, { ageFrac: c.young ? adult * 0.35 : Math.max(adult * 1.1, old), sex: c.sex ?? 'M', race: 'neander' });
  c.gone = true; for (const [, m] of w.stores) if (m.has(e)) m.delete(e); for (const [k, m] of [...w.stores]) if (m.has(t)) { w.add(e, k, m.get(t)); m.delete(t); } w.destroy(t);
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), H = w.get(e, 'Health'); w.get(e, 'Genes').mind = traitsOf(c.mi); H.hp = H.max * hurt; n.hunger = Math.max(0.5, c.vf ?? 1); n.energy = Math.max(0.5, c.ve ?? 1); n.sleep = c.vs ?? 1; n.thirst = Math.max(0.5, c.vw ?? 1);
  Object.assign(b, { mem: copy(c.mem) ?? b.mem, learn: copy(c.learn) ?? b.learn, luck: c.luck, zimm: c.zimm, nextThink: tick, was: { from: 'monkey', at: tick, soul, age: w.get(e, 'Age').ticks } }); rethink(w, e, b.was); return e;
}
function shrink(w, grid, e, b) {                                          // y de vuelta, con lo que vivió
  const s = b.was.soul, p = w.get(e, 'Position'), n = w.get(e, 'Needs'), H = w.get(e, 'Health'), h = w.get(e, 'Home'), f = w.get(e, 'Family'), C = copy(s.c), g = f?.partner != null ? w.get(f.partner, 'Family') : null; if (g?.partner === e) g.partner = null;
  const st = h?.hut != null ? w.get(h.hut, 'Structure') : null; if (st?.owners) st.owners = st.owners.filter(o => o !== e);
  const c = being({ ...C, e, x: p.x, y: p.y, z: 0, s: 'still', t: 30, face: p.face ?? 1, rw: undefined, preg: undefined, vh: Math.max(0.3, H.hp / H.max), vf: Math.max(0.3, n.hunger), ve: n.energy, vs: n.sleep, vw: n.thirst ?? 1, luck: b.luck, zimm: b.zimm ?? C.zimm, age: Math.min((C.agemax ?? 1e9) * 0.95, (C.age ?? 0) + Math.max(0, w.get(e, 'Age').ticks - b.was.age)), mem: copy(b.mem) ?? C.mem, learn: copy(b.learn) ?? C.learn });
  for (const [k, q] of Object.entries(s.refs ?? {})) { const o = w.get(q, 'Critter'); if (o && !o.gone && (k !== 'mate' || !o.mate || o.mate.e === e)) { c[k] = o; if (k === 'mate') o.mate = c; } }
  for (const [, m] of w.stores) if (m.has(e)) m.delete(e); return c;
}

// Mientras cambia: se agarra la cabeza y no llega a hacer otra cosa.
export const REWIND_JOBS = {
  ClockTurn: { label: 'El tiempo le cambia el cuerpo', start(ctx, e, job) { job.act = 'head'; ctx.w.get(e, 'Mover').path = []; }, step(ctx, e, job) { job.act = 'head'; return ctx.w.get(e, 'Brain').turn ? 'RUNNING' : 'DONE'; }, end(ctx, e, job) { job.act = null; } },
};

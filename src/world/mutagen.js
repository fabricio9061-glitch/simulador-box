// El Mutágeno (pestaña Divinidad): un químico que hace mutar a algunas criaturas. Solo muta: a como era la devuelve el Antídoto (revert).
// · Al mutar cambian el cuerpo y la mente: otra especie (Species.id), otra fuerza, otros pensamientos y otra manera de vivir (ai/mutant-mind.js). Los recuerdos y la
//   familia de antes quedan guardados, y vuelven cuando vuelve a ser el que era. En Brain.mutant queda qué era antes.
// · Nadie cambia de golpe: en Brain.morph está cuándo empezó y para qué lado va, y stature() dice de qué tamaño se lo ve en cada momento.
// · Para que otra criatura mute: su especie nueva en src/data (con mutant: la de antes), una línea en MUTATIONS, su cuerpo en render y su mente en ai.
// · El del mar y el que vuela son distintos: siguen siendo una criatura chica (Critter). Es el final de este archivo (swell y ebb).
// No tiene que ver con las secuelas de la tierra radiactiva (mutants.js).
import { genesMettle, gritOf, ofMi } from './mettle.js?v=954';
import { SPECIES } from '../data/species.js';
import { kidSize } from '../data/kid-size.js';
import { burst, floatText } from '../core/fx.js';
import { FOODWEB } from '../data/foodweb.js';
import { RACES } from '../data/races.js';
import { traitsOf } from '../data/atomo.js?v=954';
import { TICKS_PER_DAY } from '../core/time.js';
import { being, newBrain, newMover } from './being.js';
import { critSoul } from './soul.js';
import { newKind } from './kinds.js';
import { adopt, hasMind } from './critter-mind.js';
import { bindCritters } from './critter-view.js';
import { kidBig, kidSmall, vigor, youth } from './mutant-kid.js?v=954';
import { afloatNow, leaveTown } from './person-mutant.js?v=954';

export const MUTATIONS = { gorilla: 'coloso', lizard: 'atomo', octopus: 'kraken', caiman: 'sobek', spider: 'aracne', wolf: 'lobizon', bat: 'camazotz', human: 'engendro' };
// La gente de las otras razas (Person.race): cada una muta en lo suyo. La que todavía no está acá se enferma, como cualquiera que no puede mutar (mutagen-sick.js).
export const RACE_MUTATIONS = { dwarf: 'socavon', orc: 'encono', elf: 'raigon', alien: 'amasijo' };
const turns = (w, e, id) => { const r = w.get(e, 'Person')?.race; return r ? RACE_MUTATIONS[r] : MUTATIONS[id]; };
const SAME = new Set(['octopus', 'bat']);                                  // los que mutan sin dejar de ser una criatura chica (swell): el del mar y el que vuela
export const mutantNames = () => [...Object.keys(MUTATIONS).map(id => id === 'human' ? 'persona' : (SPECIES[id] ?? FOODWEB[id]).name.toLowerCase()), ...Object.keys(RACE_MUTATIONS).map(r => RACES[r].name.toLowerCase())].join(', ');
export const GROW = 170, SHRINK = 110;                                    // cuánto tarda, en ticks (10 por segundo)
const eased = u => { const n = 4, s = Math.min(n - 1, Math.floor(u * n)), f = u * n - s; return (s + Math.min(1, Math.max(0, f * 1.7 - 0.35)) ** 1.5) / n; };   // crece a tirones, con cada espasmo
// Cuánto mide ahora respecto de lo que va a medir. En escalones, porque cada tamaño es un cuerpo que se arma y se guarda.
export function stature(b, tick) {
  const M = b?.morph, y = youth(b, tick); if (!M) return y === 1 ? 1 : Math.round(y * 24) / 24;   // (la cría que mutó todavía está creciendo: mutant-kid.js)
  const u = Math.min(1, Math.max(0, (tick - M.at) / (M.dir > 0 ? GROW : SHRINK))), v = M.dir > 0 ? eased(u) : 1 - eased(u), k0 = Math.min(M.k0, y), k = k0 < 0.15 ? k0 ** (1 - v) * y ** v : k0 + (y - k0) * v;   // el que era diminuto se multiplica en cada tirón: si no, el primero ya lo dejaba gigante
  return Math.round(k * 24) / 24;
}
export const mutantOf = b => b?.mutant?.from ?? null;

// Lo que pasa al tocar a uno. 'ok', 'mutante' (ya mutó), 'ya' (está cambiando), 'cria' (todavía no nació), 'espera' (está preñada), 'zombie' o 'nada'.
export function mutate(w, grid, o, tick) {
  ready(w, grid, o, tick);
  if (o?.c?.kr) return o.c.kr.morph ? 'ya' : 'mutante';
  if (o?.c && SAME.has(o.c.k)) return swell(w, grid, o.c, tick);
  if (o?.c && MUTATIONS[o.c.k]) return growCrit(w, grid, o.c, tick);
  if (o?.b && MUTATIONS[o.b.k]) return growCrit(w, grid, o.b, tick);       // la araña: un insecto (grid.bugs)
  const e = o?.e; if (e == null || !w.has(e, 'Species') || w.has(e, 'Carcass')) return 'nada';
  const S = w.get(e, 'Species'), b = w.get(e, 'Brain'), to = turns(w, e, S.id); if (!b || !to && !b.mutant) return 'nada';
  if (b.mad?.z || b.zv) return 'zombie';
  if (b.morph) return 'ya';
  if (b.mutant) return 'mutante';
  if (w.has(e, 'Pregnancy')) return 'espera';
  if (S.id === 'human' && afloatNow(w, e)) return 'agua';
  const p = w.get(e, 'Position'), kid = kidBig(w, e, tick); if (b.job?.type === 'InArms' && w.has(b.job.mom, 'Position')) { const q = w.get(b.job.mom, 'Position'); p.x = q.x; p.y = q.y; } b.nb = null;   // el que iba en brazos se cae
  const H = w.get(e, 'Health'), was = S.id, A = SPECIES[was], Z = SPECIES[to], fem = w.get(e, 'Sex')?.sex === 'F', k = Z.maxHp / A.maxHp * (fem ? (Z.femHp ?? 1) / (A.femHp ?? 1) : 1);
  b.mutant = { ...(was === 'human' && leaveTown(w, e, tick)), from: was, at: tick, max: H.max, ...(kid && { kid: { ...kid, k0: kidSize(was, w.get(e, 'Age').ticks) } }) }; H.max *= k; if (kid) { b.mutant.kid.full = H.max; H.max = Math.round(H.max * vigor(b, tick)); H.hp = Math.min(H.hp, H.max / k); } H.hp = Math.max(H.hp * k, H.max * 0.6); seen(w, e, H.hp);
  // Reemplazar el componente avisa tanto a las listas de especie como a las de percepción.
  w.add(e, 'Species', { ...S, id: to }); b.morph = { at: tick, dir: 1, k0: small(w, e, b) };
  wake(w, e, b, tick);
  for (let n = 0; n < 7; n++) burst(p.x + (n % 3 - 1) * 0.35, p.y - 0.2 - n * 0.12, 'mutagen');
  return 'ok';
}
// Recién abierta una partida y todavía en pausa, las criaturas chicas no entraron al mundo (entran en el primer instante de juego): sin esto, la lagartija y el cocodrilo no mutaban y se enfermaban.
function ready(w, grid, o, tick) {
  const c = o?.c ?? o?.b; if (!c || c.gone || !hasMind(c)) return;
  if (o.c) bindCritters(grid, w);
  if (c.e == null || !c.mi || w.get(c.e, 'Critter') !== c) adopt(w, c, (o.c ? grid.critters : grid.bugs) ?? [], tick);
}
// Lo que medía antes de mutar, contra lo que mide mutado.
function small(w, e, b) {
  if (b.mutant.soul) return SEEDS[w.get(e, 'Species').id] * (b.mutant.kid?.k0 ?? 1); const y = b.mutant.kid?.k0 ?? 1;
  if (SPECIES[w.get(e, 'Species').id].seed) return SPECIES[w.get(e, 'Species').id].seed * y;
  const A = SPECIES[b.mutant.from], Z = SPECIES[w.get(e, 'Species').id], fem = w.get(e, 'Sex')?.sex === 'F';
  return y * A.scale * (fem ? A.fem ?? 1 : 1) / (Z.scale * (fem ? Z.fem ?? 1 : 1));
}
// El Antídoto: el mutante vuelve a ser lo que era. Al que todavía está creciendo lo agarra del tamaño que tenga y de ahí se achica.
// 'vuelve', 'ya' (ya está volviendo) o 'nada' (no es un mutante).
export function revert(w, grid, o, tick) {
  if (o?.c?.kr) return ebb(o.c, tick);
  const e = o?.e, b = e != null && w.has(e, 'Species') && !w.has(e, 'Carcass') ? w.get(e, 'Brain') : null; if (!b?.mutant) return 'nada';
  if (b.morph?.dir < 0) return 'ya';
  const now = stature(b, tick), M = b.morph = { at: tick, dir: -1, k0: small(w, e, b) };
  while (M.at > tick - SHRINK && stature(b, tick) > now) M.at--;
  wake(w, e, b, tick);
  return 'vuelve';
}
const seen = (w, e, hp) => { const v = w.get(e, 'Vital'); if (v) v.hpSeen = hp; };                                                         // que al cambiar la vida que tiene no crea que lo lastimaron (ai/vitality.js)
function wake(w, e, b, tick) {                                            // suelta lo que hacía, y lo que pensaba hacer
  const m = w.get(e, 'Mover'); b.job = null; b.plan = b.planDone = null; b.asleep = b.resting = false; b.ire = null; b.retreat = null; b.nextThink = tick; if (m) { m.path.length = 0; m.run = m.sneak = false; }
}
// Cada tick, para los que están cambiando: el vapor, y el final. Devuelve { news }.
export function morphTick(w, e, tick, rng) {
  const b = w.get(e, 'Brain'), M = b.morph; if (!M) return null;
  const p = w.get(e, 'Position'), t = tick - M.at, k = stature(b, tick) * (SPECIES[w.get(e, 'Species').id].scale ?? 1);
  if (t % 7 === 0) burst(p.x + (rng() - 0.5) * k * 0.45, p.y + 0.2 - rng() * k * 0.4, M.dir > 0 ? 'mutagen' : 'antidote');
  if (t < (M.dir > 0 ? GROW : SHRINK)) return null;
  b.morph = null; b.nextThink = tick;
  { const m = w.get(e, 'Mover'); if (M.dir < 0 && m?.stroke) { m.stroke = false; if (m.swim) m.swim = 2; } }   // volvió a ser el de antes en el agua: nada a la orilla como cualquiera (flood.js)
  if (M.dir > 0) return { grown: true };
  if (b.mutant.soul) return { back: true, crit: shrinkCrit(w, e, b, tick) };
  const S = w.get(e, 'Species'), H = w.get(e, 'Health'), frac = H.hp / H.max, X = b.eth ?? {};
  w.add(e, 'Species', { ...S, id: b.mutant.from });
  H.max = b.mutant.max; H.hp = H.max * Math.max(0.3, frac); seen(w, e, H.hp); b.mutant = null; b.ire = null;
  for (const q of ['rage', 'town', 'hp', 'goal', 'wild', 'lair', 'raidAt', 'itch', 'why', 'foe', 'house', 'skip', 'roar']) delete X[q];
  wake(w, e, b, tick); floatText(p.x, p.y - 1.2, 'Mmmh...'); return { back: true };
}

// ---- las criaturas chicas ----
// La lagartija es de las chicas (Critter) y el gigante de los grandes, que piensan, comen y pelean con otros componentes. Pasa de un lado al otro con su mismo
// número, su mente, sus miedos, sus recuerdos, su familia, su edad y su color; lo que era queda entero en Brain.mutant.soul para cuando vuelva.
const SEEDS = { atomo: 0.075, sobek: 0.3, aracne: 0.07 };                                 // lo que mide el chico contra el gigante
export const coatOf = c => c.k === 'spider' ? (c.c ?? 0) % SPECIES.aracne.colors.length : Math.floor((c.ph ?? 0) * 10) % SPECIES[MUTATIONS[c.k]].colors.length;   // (el mismo que le toca en render/lizard-body.js)
function growCrit(w, grid, c, tick) {
  if (c.gone || c.e == null || w.get(c.e, 'Critter') !== c || !c.mi) return 'nada';
  if (c.mad?.z || c.zv) return 'zombie';
  if (c.k === 'spider' && (c.guard != null || c.layAt)) return 'espera';
  if (c.preg != null || c.k === 'caiman' && c.nest && !c.nest.done) return 'espera';
  const e = c.e, id = MUTATIONS[c.k], Z = SPECIES[id], soul = critSoul(c, tick), kid = kidSmall(c, tick), old = Math.min(0.95, Math.max(0.05, (c.age ?? 0) / (c.agemax || 1))), fem = c.sex === 'F';
  const full = Math.round(Z.maxHp * (fem ? Z.femHp ?? 1 : 1) * gritOf(w, c)), life = Math.round(full * vigor({ kid }, tick)), hurt = Math.max(0.6, Math.min(1, c._H ? c._H.hp / (c._H.max || 1) : 1)), copy = v => (v ? JSON.parse(JSON.stringify(v)) : undefined), max = Math.round(Z.maxAgeDays * TICKS_PER_DAY);
  if (c.with) c.with.with = null;
  c.gone = true; for (const [, m] of w.stores) if (m.has(e)) m.delete(e);  // deja de ser una criatura chica, sin haberse muerto
  const add = (k, v) => w.add(e, k, v);
  add('Position', { x: c.x, y: c.y, face: c.face === -1 ? -1 : 1 }); add('Species', { id }); add('Sex', { sex: c.sex ?? 'M' }); add('Age', { ticks: Math.round(old * max), max });
  add('Genes', { speed: 1, stamina: 1, size: 1, fertility: 0.5, color: Z.colors[coatOf(c)], mind: traitsOf(c.mi), ...genesMettle(ofMi(c)) });
  add('Health', { hp: life * hurt, max: life }); add('Needs', { hunger: Math.max(0.55, c.vf ?? 1), energy: Math.max(0.5, c.ve ?? 1), sleep: c.vs ?? 1, thirst: Math.max(0.6, c.vw ?? 1) });
  add('Mover', newMover({ path: [], run: false }));
  add('Brain', newBrain({ job: null, nextThink: tick, asleep: false, label: 'Pensando', home: [Math.floor(c.x), Math.floor(c.y)], mem: copy(c.mem), learn: copy(c.learn), warm: c.warm, luck: c.luck, zimm: c.zimm, reborn: copy(c.reborn),
    mutant: { from: c.k, at: tick, soul, ...(kid && { kid: { ...kid, full, k0: 0.6 } }) }, morph: { at: tick, dir: 1, k0: SEEDS[id] * (kid ? 0.6 : 1) } }));
  add('Family', { mother: c.fam?.[0] ?? null, father: c.fam?.[1] ?? null, generation: c.fam?.[2] ?? 0, children: 0 });
  for (let n = 0; n < 7; n++) burst(c.x + (n % 3 - 1) * 0.35, c.y - 0.2 - n * 0.12, 'mutagen');
  return 'ok';
}
// De vuelta: la misma lagartija, con lo que se acuerda de cuando fue gigante. Entra sola en grid.critters (la pone quien llama, que tiene la grilla).
function shrinkCrit(w, e, b, tick) {
  const s = b.mutant.soul, p = w.get(e, 'Position'), n = w.get(e, 'Needs'), H = w.get(e, 'Health'), A = w.get(e, 'Age'), C = JSON.parse(JSON.stringify(s.c));
  const c = being({ ...C, e, x: p.x, y: p.y, z: 0, s: 'still', t: 30, face: p.face ?? 1, home: undefined, preg: undefined, vh: Math.max(0.3, H.hp / H.max), vf: Math.max(0.3, n.hunger), ve: n.energy, vs: n.sleep, vw: n.thirst ?? 1, warm: b.warm ?? C.warm, zimm: b.zimm ?? C.zimm,
    age: C.agemax ? Math.max(C.age ?? 0, Math.round(A.ticks / A.max * C.agemax)) : C.age, mem: b.mem ? JSON.parse(JSON.stringify(b.mem)) : C.mem, learn: b.learn ? JSON.parse(JSON.stringify(b.learn)) : C.learn });
  for (const [k, q] of Object.entries(s.refs ?? {})) { const o = w.get(q, 'Critter'); if (o && !o.gone && (k !== 'mate' || !o.mate || o.mate.e === e)) { c[k] = o; if (k === 'mate') o.mate = c; } }
  for (const [, m] of w.stores) if (m.has(e)) m.delete(e);
  const Y = youth(b, tick); if (b.mutant.kid) { if (c.k === 'spider') c.g = Math.max(C.g ?? 0, Math.min(1, (Y - 0.45) / 0.55)); else if (c.k === 'lizard') { c.sz = Math.max(C.sz ?? 0.35, Math.min(1, 0.35 + (Y - 0.45) / 0.55 * 0.65)); if (c.sz >= 0.95) c.young = false; } }   // lo que creció mientras era un gigante
  if (c.k === 'spider') { c.s = 'rest'; if (!b.mutant.kid) c.g = 1; c.home = undefined; } else floatText(p.x, p.y - 0.4, c.k === 'caiman' ? '¡Jsss!' : '¡Tss!');
  return c;
}

// ---- el del mar y el que vuela ----
// El pulpo y el murciélago siguen siendo una criatura chica (Critter), la misma, con otro cuerpo y otra cabeza (world/kraken.js y world/camazotz.js). Todo lo del mutante va en c.kr;
// en kr.was queda de qué tamaño era y cuánto le quedaba de vida.
const SEED = { kraken: 0.09, camazotz: 0.1 }, MAXAGE = { kraken: 18, camazotz: 18 };                         // lo que mide el pulpo contra el gigante, y los días que puede vivir
function swell(w, grid, c, tick) {
  if (c.gone || c.e == null || !c.mi) return 'nada';
  if (c.mad?.z || c.zv) return 'zombie';
  if (c.em || c.egg) return 'cria';
  if (c.s === 'brood' || c.preg != null || c.due != null || c.eggs?.n) return 'espera';
  const kid = kidSmall(c, tick), max = MAXAGE[MUTATIONS[c.k]] * TICKS_PER_DAY, old = Math.min(0.9, Math.max(0.05, (c.age ?? 0) / (c.agemax || 1)));
  c.kr = { from: c.k, at: tick, was: { sz: c.sz ?? 1, age: c.age ?? 0, agemax: c.agemax ?? 0, ...(kid && { young: true }) }, ...(kid && { kid }), morph: { at: tick, dir: 1, k0: SEED[MUTATIONS[c.k]] * (kid ? 0.6 : 1) } }; c.young = undefined;
  c.k = MUTATIONS[c.k]; newKind(); c.sz = 1; c.agemax = max; c.age = Math.round(old * max); c.vh = Math.max(0.6, c.vh ?? 1); c.s = 'morph'; c.den = null; c.cam = c.jet = false; c.prey = c.meal = c.with = c.then = null; c.dp = 0.4; c.spent = undefined;
  for (let n = 0; n < 7; n++) burst(c.x + (n % 3 - 1) * 0.35, c.y - 0.2 - n * 0.12, 'mutagen');
  return 'ok';
}
function ebb(c, tick) {
  const M = c.kr; if (M.morph?.dir < 0) return 'ya';
  const now = stature(M, tick); M.act = null; M.morph = { at: tick, dir: -1, k0: SEED[c.k] * (M.kid ? 0.6 : 1) };
  while (M.morph.at > tick - SHRINK && stature(M, tick) > now) M.morph.at--;
  return 'vuelve';
}

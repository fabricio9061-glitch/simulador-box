// Revivir (pestaña Divinidad): quien juega toca a un muerto y vuelve a ser el que era, con sus recuerdos, su familia y su carácter.
// Se lo puede tocar en su cuerpo (una persona, un animal grande, una criatura) o en su tumba. Lo que hace falta quedó guardado al morir
// (world/soul.js). Del que se comieron entero, del que se pudrió y de los insectos no queda cuerpo: ahí no hay a quién traer.
// Vuelve débil, curado de lo que lo mató, y sabiendo dónde y cómo murió. Cómo lo toman los demás: world/risen.js.
import { being, newBrain, newMover } from './being.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst, beam } from '../core/fx.js';
import { remember } from '../ai/mind.js';
import { learnFear } from '../ai/learning.js';
import { driftE, driftC } from '../ai/inner.js';
import { fling } from './powers.js';
import { villageById } from './kingdoms.js';
import { singe } from './sear.js';
import { rose } from './risen.js';
import { SPENT } from './luck.js';
import { mendOrgans } from './lifespan.js?v=897';

// Quién lo mató, para tenerle miedo a esa especie.
const KILLER = { camazotz: 'camazotz', socavón: 'socavon', encono: 'encono', raigón: 'raigon', amasijo: 'amasijo', engendro: 'engendro', dragón: 'dragon', lobo: 'wolf', oso: 'bear', zorro: 'fox', jaguar: 'jaguar', cocodrilo: 'caiman', león: 'lion', 'oso polar': 'polar', tiburón: 'shark', orca: 'orca', serpiente: 'snake', cobra: 'cobra', boa: 'boa', jabalí: 'boar', alce: 'moose', unicornio: 'unicorn', elefante: 'elephant', gorila: 'gorilla', coloso: 'coloso', atomosaurio: 'atomo', sobek: 'sobek', aracne: 'aracne', lobizon: 'lobizon', 'pie grande': 'bigfoot', escorpión: 'scorpion', águila: 'eagle', búho: 'owl' };
const AGED = SPENT;
const VIGOR = 0.38, MORE = 0.76;                                           // con cuánta salud vuelve, y (al que murió de viejo) en qué parte de su vida queda

// Qué se tocó: { e } (cuerpo o tumba) o { c } (ballena muerta). null: ahí no hay ningún muerto. sinAlma: quedó de una partida vieja.
export function deadAt(w, t) {
  if (t?.k === 'critter') return t.o.dead && t.o.what === 'whale' && !t.o.gone ? { c: t.o, soul: t.o.soul } : null;
  if (t?.k || t?.e == null) return null;
  const c = w.get(t.e, 'Carcass'), st = w.get(t.e, 'Structure');
  if (c) return { e: t.e, soul: c.soul, who: c.who };
  return st?.kind === 'memorial' ? { e: t.e, soul: st.soul, who: st.who, tomb: true } : null;
}

// d: lo que devolvió deadAt. Devuelve { e } o { c } del que volvió, o null si no se puede.
export function revive(w, grid, root, d, tick) {
  if (!d?.soul) return null;
  const s = d.soul, small = !!s.c, p = d.e != null ? { ...w.get(d.e, 'Position') } : { x: d.c.x, y: d.c.y, face: d.c.face }, was = d.e != null ? w.get(d.e, 'Carcass') : null;
  const back = { at: tick, gone: Math.max(0, tick - s.at), cause: s.cause ?? was?.cause ?? 'otra', ...(d.tomb ? { tomb: true } : {}), ...(d.who ? { who: { name: d.who.name, rank: d.who.rank, fem: d.who.fem, town: d.who.town, ties: d.who.ties } } : {}) };
  if (d.tomb) { grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)] = 0; grid.buildVersion = (grid.buildVersion ?? 0) + 1; w.destroy(d.e); for (let i = 0; i < 4; i++) burst(p.x + (i - 1.5) * 0.25, p.y, 'soil'); }
  const o = small ? { c: critBack(w, grid, d, s, p, back, tick) } : { e: bigBack(w, grid, root, s, p, back, tick) };
  beam(p.x, p.y, true);
  burst(p.x, p.y - 0.3, 'divine'); burst(p.x - 0.2, p.y - 0.2, 'grace'); burst(p.x + 0.2, p.y - 0.5, 'grace');
  fling(w, grid, o, 0, 0, 0.17);                                          // la luz lo levanta un poco; al apoyar los pies sigue su vida desde donde está (powers.js)
  grid.boom = { x: p.x, y: p.y, until: tick + 14, r: 5, k: 'revivir' };      // el que se lo estaba comiendo, y los que andaban cerca, salen corriendo
  grid.raised = { at: tick };                                             // para el sonido (audio/life.js)
  rose(w, grid, o, tick);
  return o;
}

// La gente y los animales grandes: los mismos componentes, con el mismo número, así los que lo recuerdan lo reconocen.
function bigBack(w, grid, root, s, p, back, tick) {
  const e = s.e, H = { ...s.has.Health }, dead = back.gone;
  w.remove(e, 'Carcass');
  for (const [k, v] of Object.entries(s.has)) if (!w.has(e, k)) w.add(e, k, k === 'Brain' ? newBrain(v) : v);
  w.add(e, 'Position', { x: p.x, y: p.y, face: p.face ?? 1 }); w.add(e, 'Mover', newMover({ path: [], run: false }));
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), a = w.get(e, 'Age'), V = w.get(e, 'Vital');
  for (const k of ['cause', 'venom', 'venomBy', 'aflame', 'by']) delete H[k];
  H.hp = H.max * VIGOR; w.add(e, 'Health', H);
  if (back.cause === 'fuego' || back.cause === 'lava' || back.cause === 'rayo') { singe(H, tick, 0.5, 0); }   // le quedan las quemaduras
  for (const k in n) if (typeof n[k] === 'number' && n[k] < 0.5) n[k] = 0.5;
  if (n.energy < 0.75) n.energy = 0.75; if (n.sleep < 0.75) n.sleep = 0.75;                                   // recién despierto: no se vuelve a acostar enseguida
  if (AGED.has(back.cause)) mendOrgans(w.get(e, 'Toll'));
  if (a && AGED.has(back.cause)) a.max = Math.max(a.max, Math.round(a.ticks / MORE));   // le queda un rato más de vida
  if (V) { V.injury = null; V.hpSeen = H.hp; if (V.ill) { (V.imm ??= {})[V.ill.k] = tick + 30 * TPD; V.ill = null; } }
  if (w.has(e, 'Sick') || back.cause === 'peste') { w.remove(e, 'Sick'); w.add(e, 'Immune', { until: 0, ...w.get(e, 'Immune'), ...(back.cause === 'peste' ? { peste: tick + 400 * TPD } : { until: tick + 8 * TPD }) }); }
  const P = w.get(e, 'Pregnancy'); if (P) { P.dueAt += dead; P.since += dead; }
  w.remove(e, 'Bruise');
  b.reborn = back; b.label = 'Volvió de la muerte'; b.saw = null; b.luckHp = b.luck ? H.hp : null;
  remember(b, 'danger', s.x, s.y, tick, 0.8, back.cause);
  if (KILLER[back.cause]) learnFear(b, KILLER[back.cause], 0.5, tick);
  driftE(w, e, 'nervous', AGED.has(back.cause) ? -0.06 : 0.07, 'murió y volvió', tick);
  if (w.has(e, 'Person')) kinBack(w, grid, root, e);
  return e;
}
// Su casa, su pareja, su lugar en el pueblo: lo que siga ahí.
export function kinBack(w, grid, root, e) {
  const f = w.get(e, 'Family'), h = w.get(e, 'Home'), L = w.get(e, 'Leader'), mate = f?.partner;
  if (mate != null) {
    const g = w.has(mate, 'Health') ? w.get(mate, 'Family') : null;
    if (g && g.partner == null) g.partner = e; else f.partner = null;        // ya no está, o rehízo su vida
  }
  if (h) {
    const room = x => x != null && w.get(x, 'Structure')?.owners && w.get(x, 'Structure').owners.length < (w.get(x, 'Structure').beds ?? 0) + 2;
    const theirs = f?.partner != null ? w.get(f.partner, 'Home')?.hut : null;
    h.hut = [theirs, h.hut].find(room) ?? null; if (h.hut != null) { const O = w.get(h.hut, 'Structure').owners; if (!O.includes(e)) O.push(e); }
    if (h.storage != null && !w.has(h.storage, 'Structure')) { h.storage = null; (grid.astray ??= []).push(e); }   // su pueblo se quedó sin nadie y ya no está: main.js (resettle) le busca otro
  }
  if (L && (root ? villageById(root, h?.village ?? 0) : null)?.leader !== e) w.remove(e, 'Leader');   // ya manda otro
  for (const o of w.query('Person', 'Brain')) { const b = w.get(o, 'Brain'); if (b.loss) { b.loss = b.loss.filter(x => x.e !== e); if (!b.loss.length) b.loss = undefined; } }   // el que no se había enterado no se entera nunca
}

// Las criaturas chicas: la misma, con sus recuerdos. Los que quería, si siguen vivos.
function critBack(w, grid, d, s, p, back, tick) {
  if (d.e != null) w.destroy(d.e); else { d.c.gone = true; if (d.c.ce != null) w.destroy(d.c.ce); }
  const c = being({ ...JSON.parse(JSON.stringify(s.c)), x: p.x, y: p.y, z: 0, face: p.face ?? 1, vh: VIGOR, reborn: back });
  for (const [k, e] of Object.entries(s.refs ?? {})) {
    const o = w.get(e, 'Critter'); if (!o || o.gone) continue;
    if ((k === 'mate' || k === 'bride') && o[k] && o[k] !== c) continue;     // rehízo su vida
    c[k] = o; if (k === 'mate' || k === 'bride') o[k] = c;
  }
  for (const k of ['vf', 've', 'vw']) c[k] = Math.max(0.5, c[k] ?? 0.5);
  if (AGED.has(back.cause)) mendOrgans(c.toll);
  if (AGED.has(back.cause)) c.agemax = Math.max(c.agemax ?? 0, Math.round((c.age ?? 0) / MORE));
  if (c.vt) { c.vt.injury = null; c.vt.hpSeen = VIGOR; if (c.vt.ill) { (c.vt.imm ??= {})[c.vt.ill.k] = tick + 30 * TPD; c.vt.ill = null; } if (back.cause === 'peste') (c.vt.imm ??= {}).peste = tick + 400 * TPD; }
  c.luckHp = undefined; c.t = 20;
  if (c.k === 'whale' || c.k === 'orca') { c.air = 1; }
  if (back.cause === 'zombie') c.zimm = 1;
  if (c.mi) { remember(c, 'danger', s.x, s.y, tick, 0.8, KILLER[back.cause]); if (KILLER[back.cause]) learnFear(c, KILLER[back.cause], 0.5, tick); driftC(c, 'nervous', AGED.has(back.cause) ? -0.06 : 0.07, 'murió y volvió', tick); }
  grid.critters.push(c);
  return c;
}

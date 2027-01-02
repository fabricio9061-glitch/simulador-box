// Los títulos y la fama de los guerreros (30 dic). Ninguno se reparte: sale de algo que esa persona hizo de verdad, y lo que cambia es cómo la tratan los que se enteraron.
//
// · Lo que hizo queda en Person.renown = { t: { título: { at, of, realm } }, n: { título: veces }, win: peleas ganadas seguidas, saves: a cuántos salvó }.
// · Lo que cada uno sabe queda en Brain.hum.fame = { [quién]: { k: [títulos], m: qué siente, at, cheer } }. Se entera el que lo vio, y los demás cuando alguien se los
//   cuenta. Quien no se enteró, no le teme ni lo admira.
// · Al enterarse, cada uno siente lo suyo (moodOf): lo admira, le tiene envidia, lo odia (mató a su rey) o no le mueve un pelo.
//
// Qué otorga, siempre a través de la mente del otro (nada de fuerza ni vida de regalo):
//   respeto   más cariño (social.js), que es lo que pesa al elegir pareja y a quien guía; y un poco más de voto (esteem)
//   miedo     el enemigo que sabe quién es se rinde antes, duda en salirle al cruce o se vuelve a su casa (dread, spooked)
//   coraje    el que pelea al lado de alguien a quien admira se anima más (heart)
//   un costo  el envidioso lo desafía a las piñas (brawl.js, 'fama'), y el pueblo del rey muerto no lo perdona (grudgeOf)
// Para sumar un título: su línea en TITLES, su nombre en NAMES y quién llama a award.
import { believes } from './tidings.js?v=929';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, tickNow } from '../ai/mind.js';
import { findPath } from '../ai/pathfinding.js';
import { nameOf } from './family.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalOf, rankLabel, realmId } from './realm.js?v=929';
import { relation } from './diplomacy.js';
import { bond, opinion } from './social.js';
import { feel } from './feelings.js';
import { hitters } from './felt.js';
import { hooks } from './mad.js';
import { hash } from '../core/rng.js';
import { greedOf, mourns } from './unicorn-folk.js?v=929';

// shame: no es una hazaña, es una vergüenza y no se borra nunca (world/unicorn-curse.js)
// w: cuánto pesa (0 a 1) · dread: si además da miedo · icon: su dibujo en la ficha
export const TITLES = {
  dragon: { w: 1, dread: 1, icon: 'drake' }, king: { w: 0.8, dread: 1, icon: 'crown' }, giant: { w: 0.8, dread: 1, icon: 'skull' }, unicorn: { w: 0.6, shame: 1, icon: 'skull' }, unbeaten: { w: 0.55, dread: 1, icon: 'sword' },
  saver: { w: 0.5, icon: 'heart' }, wall: { w: 0.4, dread: 1, icon: 'axe' }, lion: { w: 0.35, dread: 1, icon: 'skull' }, bear: { w: 0.35, dread: 1, icon: 'skull' },
};
export const ORDER = Object.keys(TITLES);                                  // del más grande al más chico: el primero es el que se dice
// Cada raza lo dice a su manera. Si son dos, el segundo es para una mujer.
const NAMES = {
  human: { dragon: ['Matadragones'], king: ['Matarreyes'], giant: ['Matagigantes'], unicorn: ['Mataunicornios'], unbeaten: ['El Invicto', 'La Invicta'], saver: ['El Salvador', 'La Salvadora'], wall: ['Rompemurallas'], lion: ['Mataleones'], bear: ['Mataosos'] },
  orc: { dragon: ['Comedragones'], king: ['Tumbarreyes'], giant: ['Volteagigantes'], unicorn: ['Comeunicornios'], unbeaten: ['Nunca Cae'], saver: ['Lomo Ancho'], wall: ['Tumbapuertas'], lion: ['Comeleones'], bear: ['Comeosos'] },
  dwarf: { dragon: ['Yunque de Dragones'], king: ['Quiebracoronas'], giant: ['Quiebragigantes'], unicorn: ['Quiebracuernos'], unbeaten: ['El Inquebrantable', 'La Inquebrantable'], saver: ['Roca Firme'], wall: ['Quiebramuros'], lion: ['Puño de León'], bear: ['Puño de Oso'] },
  elf: { dragon: ['Ocaso de Dragones'], king: ['Ocaso de Reyes'], giant: ['Ocaso de Gigantes'], unicorn: ['Ocaso Blanco'], unbeaten: ['El Intocable', 'La Intocable'], saver: ['Rama Amiga'], wall: ['Paso de Viento'], lion: ['Sombra del León'], bear: ['Sombra del Oso'] },
  alien: { dragon: ['Apagadragones'], king: ['Apagarreyes'], giant: ['Apagagigantes'], unicorn: ['Apagaunicornios'], unbeaten: ['Luz Entera'], saver: ['Luz Amiga'], wall: ['Luz Adelantada'], lion: ['Apagaleones'], bear: ['Apagaosos'] },
};
const WINS = 5, SAVES = 3, SOLO = 1200, FRESH = 260, EYES = 13;            // peleas seguidas para el invicto; rescates; hace cuánto no lo tocó otro para que cuente como solo; hasta cuándo el último golpe fue suyo; desde dónde se ve
const HIT = new Set(['guerra', 'soldados', 'los aldeanos', 'cazado', 'pelea']);   // de qué se muere alguien a quien mató una persona
const GIANTS = new Set(['kraken', 'camazotz']);                            // los mutantes que no son del grupo de los grandes
const FIERCE = new Set(['jaguar', 'polar', 'caiman', 'dragon', 'kraken', 'camazotz']);
const OFF = new Set(['Sleep', 'Flee', 'FleeFire', 'Hide']);

let G = null;                                                             // { w, grid, root, tick }: el mundo que corre (lo deja renownSystem)
const real = w => w.real ?? w, fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', gap = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return p && q ? Math.hypot(p.x - q.x, p.y - q.y) : 1e9; };
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0, first = (w, e) => nameOf(w, e).split(' ')[0];
const tally = k => { const E = (G.grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const villageOf = id => (G?.root ? allVillages(G.root).find(v => (v.id ?? 0) === id) ?? null : null);
const humOf = b => (b.hum ??= { y: {} });
const log = (v, text) => { if (!v) return; (v.log ??= []).push({ day: Math.floor(G.tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const here = w => G && G.w === real(w);

// ---- los nombres ----
export const titleName = (w, e, k) => { const L = (NAMES[w.get(e, 'Person')?.race] ?? NAMES.human)[k]; return L[fem(w, e) ? 1 : 0] ?? L[0]; };
export const titlesOf = (w, e) => { const T = w.get(e, 'Person')?.renown?.t; return T ? ORDER.filter(k => T[k]) : []; };
export const mainTitle = (w, e) => { const k = titlesOf(w, e)[0]; return k ? titleName(w, e, k) : null; };
const called = (w, e, k) => { const n = titleName(w, e, k); return /^(El|La) /.test(n) ? n.replace(/^./, c => c.toLowerCase()) : n; };
const withTitle = (w, e, k) => `${nameOf(w, e)}, ${called(w, e, k)}`;

// ---- lo que sabe uno del otro ----
const knows = (w, e, x) => w.get(e, 'Brain')?.hum?.fame?.[x] ?? null;
// Los títulos que e sabe que tiene x (y que todavía tiene).
const heard = (w, e, x) => { const F = knows(w, e, x), T = F && w.get(x, 'Person')?.renown?.t; return T ? F.k.filter(k => T[k]) : []; };
const weight = (L, dread) => Math.min(1, L.filter(k => !dread || TITLES[k].dread).reduce((s, k) => Math.max(s, TITLES[k].w) + (s ? 0.1 : 0), 0));
export const fame = (w, e, x) => weight(heard(w, e, x), false);
// Cuánto le teme en una pelea: 0 si no sabe quién es.
export function dread(w, e, x) { if (x == null || !knows(w, e, x)) return 0; return weight(heard(w, e, x), true); }
// Cuánto lo respeta para seguirlo: el que lo admira, mucho; el envidioso, poco; el que lo odia, al revés.
export function esteem(w, e, x) { const F = knows(w, e, x); return F ? fame(w, e, x) * ({ odio: -1, envidia: 0.2, admira: 1, asco: -0.6, miedo: -0.3, pena: 0 }[F.m] ?? 0.5) : 0; }
export const hates = (w, e, x) => knows(w, e, x)?.m === 'odio';
// Cuánto coraje le da tener cerca a alguien a quien admira.
export function heart(w, e, pals) { if (!w.get(e, 'Brain')?.hum?.fame) return 0; let k = 0; for (const o of pals) if (o !== e) k = Math.max(k, knows(w, e, o)?.m === 'admira' ? fame(w, e, o) : 0); return k; }
// ¿Se vuelve a su casa al reconocerlo? Lo piensa una vez por rival: el muy valiente, casi nunca.
export function spooked(w, e, x, tick) {
  const D = dread(w, e, x); if (!D) return false;
  const F = knows(w, e, x); if (F.sized != null && tick - F.sized < TPD / 2) return false;
  F.sized = tick; const m = mindOf(w, e), yes = !hates(w, e, x) && D * (1.15 - m.bold + 0.2 * (m.nervous - 0.5)) > 0.5;
  if (yes) { feel(w, e, 'miedo', `reconoció a ${withTitle(w, x, heard(w, e, x)[0])}`, tick, 400); if (here(w)) tally('famaAsusta'); } return yes;
}
// Lo que le cuesta a un pueblo perdonar que le hayan matado al rey (race-war.js y royal-needs.js): 0 a 1, y se va pasando.
export const slainBy = (r, tick) => (r?.slain ? Math.max(0, 1 - (tick - r.slain.at) / (10 * TPD)) : 0);

// ---- enterarse ----
function moodOf(w, o, x, k) {
  const T = w.get(x, 'Person').renown.t[k], mine = villageOf(townOf(w, o)), his = villageOf(townOf(w, x)), m = mindOf(w, o);
  if (k === 'king' && mine && T.realm === realmId(mine)) return 'odio';
  if (TITLES[k].shame) {                                                  // cada uno decide qué le da: asco, pena, miedo, o admiración si él también quería el cuerno
    const op = opinion(w, o, x), h = n => 0.2 * hash(o, x * 3 + n, 6420), S = { asco: 0.2 + 0.35 * m.social + 0.6 * mourns(w, o) - 0.4 * Math.max(0, op) - (T.why === 'save' ? 0.3 : 0) + h(1), pena: 0.12 + 0.3 * m.social + 0.5 * Math.max(0, op) + (T.why === 'save' ? 0.4 : 0) + h(2), miedo: 0.15 + 0.5 * m.nervous - 0.25 * Math.max(0, op) - (T.why === 'save' ? 0.1 : 0) + h(3), admira: greedOf(w, o, m) * 0.9 + h(4), nada: 0.35 };
    return Object.keys(S).reduce((a, q) => (S[q] > S[a] ? q : a), 'nada');
  }
  if (mine && his && realmId(mine) !== realmId(his) && relation(capitalOf(G.root, mine), realmId(his)).state === 'war') return 'nada';   // es del enemigo: le puede temer, pero no lo festeja
  if (lifeStage(w, o) === 'young') return 'admira';
  const f = w.get(o, 'Family'), g = w.get(x, 'Family'), kin = f?.partner === x || f?.mother === x || f?.father === x || g?.mother === o || g?.father === o || (f?.mother != null && f.mother === g?.mother);
  const envy = 0.75 * m.bold + 0.35 * m.nervous - 0.55 * m.social - Math.max(0, opinion(w, o, x)) * 0.8 + Math.max(0, -opinion(w, o, x)) * 0.4 + (w.has(o, 'Soldier') ? 0.12 : 0) - (kin ? 1 : 0) - (k === 'saver' ? 0.25 : 0);
  return envy > 0.52 ? 'envidia' : m.social * 0.5 + opinion(w, o, x) * 0.6 + TITLES[k].w * 0.4 > 0.25 ? 'admira' : 'nada';
}
// o se entera de que x tiene ese título. from: quién se lo contó (null: lo vio).
export function learn(w, o, x, k, from = null) {
  const b = w.get(o, 'Brain'); if (!b || o === x || !w.has(o, 'Person') || !here(w)) return false;
  const all = (humOf(b).fame ??= {}), F = all[x] ?? { k: [], m: 'nada', at: 0 }; if (F.k.includes(k)) return false;
  const T = w.get(x, 'Person')?.renown?.t[k]; if (!T) return false;
  const mood = moodOf(w, o, x, k), t = G.tick; all[x] = F; F.k.push(k); F.at = t; if (from != null) F.from = nameOf(w, from);
  if (F.m !== 'odio' && !(F.m === 'admira' && mood === 'nada')) F.m = mood;
  tally(`fama:${mood}`);
  if (mood === 'odio') {
    bond(w, o, x, -0.7, false); feel(w, o, 'enojo', `${nameOf(w, x)} mató ${to(T.of)}`, t, 900);
    const mine = villageOf(townOf(w, o)), his = villageOf(townOf(w, x)), cap = mine && capitalOf(G.root, mine), r = cap && his && realmId(his) !== realmId(mine) ? relation(cap, realmId(his)) : null;
    if (r && r.slain?.by !== nameOf(w, x)) { r.slain = { of: T.of, by: nameOf(w, x), at: t }; r.opinion = Math.max(-1, r.opinion - 0.4); log(cap, `En ${factionOf(mine).name} ya saben quién mató ${to(T.of)}: fue ${withTitle(w, x, 'king')}`); }
  } else if (TITLES[k].shame) {
    bond(w, o, x, { asco: -0.25, miedo: -0.15, pena: T.why === 'save' ? 0.06 : 0, admira: 0.1 }[mood] ?? 0, false); if (mood !== 'nada') feel(w, o, { asco: 'asco', miedo: 'miedo', pena: 'tristeza', admira: 'curioso' }[mood], `${first(w, x)} mató a un unicornio${T.why === 'save' ? ', pero fue para salvar a los suyos' : ''}`, t, 400);
  } else if (mood === 'admira') { bond(w, o, x, 0.12 + 0.3 * TITLES[k].w * (0.5 + mindOf(w, o).social), false); F.cheer = t + Math.round(TPD * 0.6); feel(w, o, 'alegria', `${first(w, x)} es ${called(w, x, k)}`, t, 300); }
  else if (mood === 'envidia') { bond(w, o, x, -0.12, false); F.itch = t + 200 + Math.round(600 * (1 - mindOf(w, o).bold)); }
  return true;
}

// ---- ganarlo ----
const to = of => `a ${of}`.replace(/^a el /, 'al ');               // «al rey», «al Coloso»
const DEED = {
  unicorn: T => `mató a un unicornio${T.why === 'save' ? ', para salvar a alguien que quería' : ''}`, dragon: () => 'mató al dragón', king: T => `mató ${to(T.of)}`, giant: T => `venció ${to(T.of)}`, unbeaten: () => `ganó ${WINS} peleas seguidas`, saver: () => `ya salvó a ${SAVES} personas`,
  wall: T => `entró antes que nadie en ${T.of}`, lion: () => 'mató a un león sin ayuda de nadie', bear: () => 'mató a un oso sin ayuda de nadie',
};
// at: quién lo hizo; T: { of: a quién o adónde, realm }; helpers: los que también le pegaron.
export function award(w0, e, k, T = {}, helpers = []) {
  const w = real(w0); if (!here(w) || !w.has(e, 'Person') || !w.has(e, 'Health') || lifeStage(w, e) === 'young') return false;
  const P = w.get(e, 'Person'), R = (P.renown ??= { t: {}, n: {} }), t = G.tick, had = !!R.t[k]; R.n[k] = (R.n[k] ?? 0) + 1;
  if (had) { if (k === 'king') R.t[k] = { ...T, at: t }; return false; }
  R.t[k] = { ...T, at: t }; tally(`título:${k}`);
  const did = DEED[k](T), v = villageOf(townOf(w, e)), help = helpers.length ? `, con la ayuda de ${helpers.length > 2 ? 'los suyos' : helpers.map(o => nameOf(w, o)).join(' y ')}` : '';
  if (TITLES[k].shame) log(v, `${nameOf(w, e)} ${did}. Desde hoy es ${called(w, e, k)}: la mano le quedó manchada, y eso no se borra`);
  else log(v, `Hazaña: ${nameOf(w, e)} ${did}${help}. Desde hoy es ${called(w, e, k)}`);
  if (G.root && (k === 'dragon' || k === 'king' || k === 'giant')) G.root.headline = { title: titleName(w, e, k), text: `${nameOf(w, e)}${v ? `, de ${factionOf(v).name},` : ''} ${did}${help}.` };
  if (!TITLES[k].shame) feel(w, e, 'orgullo', did, t, TPD / 2);
  const p = w.get(e, 'Position'); if (p) floatText(p.x, p.y - 1.2, `¡${titleName(w, e, k)}!`, '#ffcf7a', 'human');
  for (const o of helpers) if (w.has(o, 'Brain')) feel(w, o, 'orgullo', `ayudó a ${first(w, e)}: ${did}`, t, TPD / 4);
  for (const o of w.query('Person', 'Brain', 'Position')) { const b = w.get(o, 'Brain'); if (o !== e && !b.asleep && !b.inside && gap(w, o, e) < EYES) learn(w, o, e, k); }   // los que lo vieron
  return true;
}
export function won(w0, e, n = 1) {
  const w = real(w0), P = w.get(e, 'Person'); if (!P || !here(w)) return;
  const R = (P.renown ??= { t: {}, n: {} }); R.win = (R.win ?? 0) + n; if (R.win >= WINS) award(w, e, 'unbeaten');
}
// Perdió: se le corta la racha y, si era invicto, deja de serlo. by: quién le ganó (se queda con parte de la fama).
export function lost(w0, e, by = null) {
  const w = real(w0), R = w.get(e, 'Person')?.renown; if (!here(w)) return;
  if (R) {
    if (R.t.unbeaten) { log(villageOf(townOf(w, e)), `${withTitle(w, e, 'unbeaten')}, perdió una pelea${by != null && w.has(by, 'Person') ? ` contra ${nameOf(w, by)}` : ''}: ya no lo llaman así`); delete R.t.unbeaten; }
    R.win = 0;
  }
  if (by != null && w.has(by, 'Person')) won(w, by, R && titlesOf(w, e).length ? 2 : 1);
}
export function saved(w0, e) { const w = real(w0), P = w.get(e, 'Person'); if (!P || !here(w)) return; const R = (P.renown ??= { t: {}, n: {} }); R.saves = (R.saves ?? 0) + 1; if (R.saves >= SAVES) award(w, e, 'saver'); }

// Murió x (systems/death.js con su número; world/critter-mind.js con la criatura): ¿lo mató alguien?
hooks.slain = (w0, x, cause) => {
  const w = real(w0); if (!here(w) || G.grid.arena || !HIT.has(cause)) return;
  const e = typeof x === 'number' ? x : null, L = hitters(x, G.tick, SOLO); if (!L.length) return;
  const last = L[0], by = last.by; if (G.tick - last.at > FRESH || by === e || !w.has(by, 'Person') || !w.has(by, 'Health')) return;
  const alone = L.every(h => h.by === by), helpers = L.slice(1).map(h => h.by).filter(o => w.has(o, 'Person') && w.has(o, 'Health'));
  if (e != null && w.has(e, 'Person')) {
    const v = villageOf(townOf(w, e)), his = villageOf(townOf(w, by)); if (!v || !his || realmId(v) === realmId(his)) return;   // al de su propio reino no: eso no es una hazaña
    const F = fem(w, e), head = w.get(e, 'Leader')?.rank === 'king' || (v.race && (v.head === e || w.get(e, 'Brain')?.head));
    if (head) award(w, by, 'king', { of: v.race ? `${nameOf(w, e)}, que guiaba ${factionOf(v).name}` : `${F ? 'la' : 'el'} ${rankLabel(w, e)} ${nameOf(w, e)}`, realm: realmId(v) }, helpers);
    won(w, by); return;
  }
  const id = e != null ? w.get(e, 'Species')?.id : x.k, M = e != null ? w.get(e, 'Brain')?.mutant : null, young = e != null && w.has(e, 'Age') && lifeStage(w, e) === 'young'; if (young && !M) return;
  if (id === 'dragon') award(w, by, 'dragon', { of: 'el dragón' }, helpers);
  else if (SPECIES[id]?.mutant || GIANTS.has(id)) award(w, by, 'giant', { of: beastName(id, w, e) }, helpers);
  else if (alone && id === 'lion') award(w, by, 'lion'); else if (alone && (id === 'bear' || id === 'polar')) award(w, by, 'bear');
  if (id === 'dragon' || SPECIES[id]?.mutant || GIANTS.has(id)) { if (w.get(by, 'Brain')?.luck > 0) G.did = 'elegido'; }   // el dios lo había bendecido
  if (FIERCE.has(id) || (e != null && (w.get(e, 'Health')?.max ?? 0) >= 60)) won(w, by);
};
const beastName = (id, w, e) => { const N = SPECIES[id]?.names; return { kraken: 'el Kraken', camazotz: 'Camazotz', sobek: 'Sobek', aracne: 'Aracne' }[id] ?? (N ? `${w.get(e, 'Sex')?.sex === 'F' ? 'la' : 'el'} ${N[w.get(e, 'Sex')?.sex === 'F' ? 'F' : 'M']}` : 'un gigante'); };

// ---- cada paso (main.js) ---- Devuelve un logro de quien juega, si hubo.
const EVERY = 60;
export function renownSystem(w, grid, root, rng, tick) {
  if (!G || G.w !== w) G = { w }; Object.assign(G, { grid, root, tick }); const out = G.did ?? null; G.did = null;
  if (tick % EVERY) return out;
  const folk = [], heroes = [];
  for (const e of w.query('Person', 'Brain', 'Position', 'Health')) { if (titlesOf(w, e).length) heroes.push(e); const b = w.get(e, 'Brain'); if (!b.asleep && !b.mad?.z) folk.push(e); }
  if (!heroes.length) return out;
  // De boca en boca: el que lo sabe se lo cuenta al que tiene al lado. El propio héroe también, si es de los que se agrandan; el tímido, solo a los que quiere.
  for (const a of folk) {
    const mine = w.get(a, 'Brain').hum?.fame, self = heroes.includes(a), pa = w.get(a, 'Position'); if (!mine && !self) continue;
    for (const o of folk) {
      if (o === a) continue; const q = w.get(o, 'Position'); if (Math.abs(q.x - pa.x) > 3 || Math.abs(q.y - pa.y) > 3 || atWar(w, a, o)) continue;
      const m = mindOf(w, a); if (rng() > 0.12 + 0.45 * m.social) continue;
      const x = heroes.find(h => h !== o && (h === a ? m.bold > 0.45 || opinion(w, a, o) > 0.3 || w.get(h, 'Person').renown.t.unicorn : mine?.[h]) && titlesOf(w, h).some(k => (h === a || mine[h].k.includes(k)) && !knows(w, o, h)?.k.includes(k))); if (x == null) continue;
      const k = titlesOf(w, x).find(k => (x === a || mine[x].k.includes(k)) && !knows(w, o, x)?.k.includes(k));
      if (learn(w, o, x, k, a)) { tally('cuentaHazaña'); floatText(pa.x, pa.y - 1.2, '¿Te enteraste?', '#f4e6c8', 'people'); break; }
    }
  }
  // El envidioso: cuando le pica, se le mete en la cabeza que puede ganarle. Si va o no, lo decide su bronca (rage, en brawl.js).
  for (const e of folk) {
    const H = w.get(e, 'Brain').hum, all = H?.fame; if (!all) continue;
    for (const [x, F] of Object.entries(all)) {
      if (!w.has(+x, 'Person')) { if (tick - F.at > 8 * TPD) delete all[x]; continue; }   // murió: se acuerdan un año, por si vuelve (revive.js)
      if (F.m !== 'envidia' || tick < (F.itch ?? 0) || !heard(w, e, +x).length || H.wrong || gap(w, e, +x) > 10 || lifeStage(w, e) === 'young') continue;
      const m = mindOf(w, e); F.itch = tick + 3 * TPD; H.wrong = { who: +x, why: 'fama', at: tick, k: Math.round(Math.min(0.9, 0.3 + 0.5 * m.bold - 0.25 * dread(w, e, +x) * (1 - m.bold)) * 100) / 100 };
    }
  }
  return out;
}
function atWar(w, a, b) { const p = villageOf(townOf(w, a)), q = villageOf(townOf(w, b)); return !!p && !!q && believes(w, a, G.root, p, q, tickNow()) === 'war'; }   // lo que cree a: capaz no se enteró

// ---- ir a festejarlo ---- (tarea Cheer; el festejado hace la misma, con lead)
const calmHour = h => h >= 6.5 && h < 23;
const free = b => b && !b.captive && !b.asleep && !b.inside && !b.march && !b.trade && !b.envoy && b.canoe == null && !b.borne;
// Desde ai/utility.js, al final. Solo si no hay nada más urgente.
export function cheerScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), j = b.job, n = w.get(e, 'Needs'); if (!free(b) || w.has(e, 'Grief')) return;
  for (const k of ['Flee', 'FleeFire', 'Hide', 'Defend', 'Repel', 'Stand', 'Rescue', 'Retreat', 'Succor', 'TakeCover', 'CarryHome', 'Extinguish', 'Brawl']) if (S[k] > 0) return;
  if (n.hunger < 0.3 || (n.thirst ?? 1) < 0.3 || n.energy < 0.2 || !calmHour(ctx.clock.hour)) return;
  if (j?.type === 'Cheer' && !j.over) { S.Cheer = 1.45; return; }
  const all = b.hum?.fame;
  if (all) for (const x in all) { const F = all[x]; if (!(F.cheer > tick) || !w.has(+x, 'Health') || townOf(w, +x) !== townOf(w, e) || !free(w.get(+x, 'Brain')) || OFF.has(w.get(+x, 'Brain').job?.type) || gap(w, e, +x) > 32) continue; b.hum.cheers = +x; S.Cheer = 0.75 + 0.5 * mindOf(w, e).social; return; }
  if (titlesOf(w, e).length && (b.hum?.basked ?? -1e9) < tick - TPD / 3 && crowd(w, e).length) { b.hum.cheers = e; S.Cheer = 1.2; }   // vinieron a verlo: se queda con ellos
}
const crowd = (w, x) => [...w.query('Person', 'Brain')].filter(o => o !== x && w.get(o, 'Brain').job?.type === 'Cheer' && w.get(o, 'Brain').job.who === x);
// Un lugar alrededor, sin pararse encima de otro.
function spotBy(ctx, e, x) {
  const { w, grid } = ctx, q = w.get(x, 'Position'), cx = Math.floor(q.x), cy = Math.floor(q.y), used = crowd(w, x).filter(o => o !== e).map(o => w.get(o, 'Brain').job.spot).filter(Boolean), p = w.get(e, 'Position');
  const there = [...w.query('Person', 'Position')].filter(o => o !== e && gap(w, o, x) < 7).map(o => w.get(o, 'Position')), L = []; for (const r of [2, 3, 4]) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, X = Math.round(cx + Math.cos(a) * r), Y = Math.round(cy + Math.sin(a) * r * 0.8); if (grid.inside(X, Y) && grid.passable(X, Y) && !used.some(u => Math.abs(u[0] - X) < 2 && Math.abs(u[1] - Y) < 2) && !there.some(o => Math.abs(o.x - X - 0.5) < 0.9 && Math.abs(o.y - Y - 0.5) < 0.9)) L.push([X, Y, r * 4 + Math.hypot(X - p.x, Y - p.y)]); }
  for (const [X, Y] of L.sort((a, b) => a[2] - b[2]).slice(0, 4)) { const path = findPath(grid, Math.floor(p.x), Math.floor(p.y), X, Y, { maxNodes: 4000, gates: true }); if (path) { w.get(e, 'Mover').path = path; return [X, Y]; } }
  return null;
}
export const RENOWN_JOBS = {
  Cheer: {
    label: 'Festejando una hazaña',
    start(ctx, e, job) {
      const { w } = ctx, x = job.who = w.get(e, 'Brain').hum?.cheers ?? null; job.t = 0; job.lead = x === e; if (x == null || !w.has(x, 'Person')) return;
      if (job.lead) { w.get(e, 'Mover').path.length = 0; job.ok = true; job.label = 'Con los que vinieron a festejar su hazaña'; return; }
      job.of = heard(w, e, x).find(k => !TITLES[k].shame) ?? null; job.spot = job.of && spotBy(ctx, e, x); job.ok = !!job.spot; if (job.ok) job.label = `Va a felicitar a ${withTitle(w, x, job.of)}`;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, x = job.who, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), p = w.get(e, 'Position'), n = w.get(e, 'Needs'); if (!job.ok || !w.has(x, 'Health') || ++job.t > 900) return 'FAIL';
      if (job.lead) {
        const L = crowd(w, e); if (!L.length || job.t > 420) { b.hum.basked = tick; job.over = true; return 'DONE'; }
        const q = w.get(L[Math.floor(job.t / 70) % L.length], 'Position'); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; job.act = job.t % 90 < 45 ? 'shake' : null; n.fun = Math.min(1, (n.fun ?? 1) + 0.002); return 'RUNNING';
      }
      if (m.path.length) return 'RUNNING';
      if (gap(w, e, x) > 5.5) { if ((job.tries = (job.tries ?? 0) + 1) > 5) return 'FAIL'; job.spot = spotBy(ctx, e, x); return job.spot ? 'RUNNING' : 'FAIL'; }   // el otro se movió
      if (!job.on) { job.on = tick; job.label = `Festejando a ${withTitle(w, x, job.of)}`; w.get(x, 'Brain').nextThink = tick; floatText(p.x, p.y - 1.2, `¡Viva ${first(w, x)}!`, '#ffcf7a', 'human'); tally('festeja'); }
      const q = w.get(x, 'Position'); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;
      job.act = (tick + e * 37) % 80 < 50 ? 'shake' : null; n.fun = Math.min(1, (n.fun ?? 1) + 0.002);
      if (tick - job.on < 220) return 'RUNNING';
      job.over = true; feel(w, x, 'orgullo', 'los suyos lo festejaron', tick, TPD / 4); bond(w, x, e, 0.05, false); return 'DONE';
    },
    end(ctx, e, job) { const H = humOf(ctx.w.get(e, 'Brain')); job.act = null; if (!job.lead && job.who != null && H.fame?.[job.who] && (job.over || !job.ok || job.t > 900)) H.fame[job.who].cheer = 0; (ctx.w.get(e, 'Brain').cooldown ??= {}).Cheer = ctx.tick + 60; },
  },
};

// ---- en palabras ----
export function renownThought(w, e, tick) {
  const b = w.get(e, 'Brain'), H = b.hum, j = b.job, who = x => first(w, x);
  if (j?.type === 'Cheer') return j.lead ? '¿Todo esto es por mí?' : w.has(j.who, 'Person') && j.of ? `¡${who(j.who)}! ¡${titleName(w, j.who, j.of)}!` : '';
  for (const [x, F] of Object.entries(H?.fame ?? {})) if (tick - F.at < TPD / 3 && w.has(+x, 'Person')) { const k = heard(w, e, +x)[0]; if (!k) continue;
    if (TITLES[k].shame) return { asco: `No le puedo ni mirar la mano a ${who(+x)}.`, miedo: `El que mata a un unicornio trae desgracia. Que ${who(+x)} no se me acerque.`, pena: `Pobre ${who(+x)}. Con eso se carga toda la vida.`, admira: `${who(+x)} se animó. Yo no sé si hubiera podido.` }[F.m] ?? ''; if (F.m === 'odio') return `${who(+x)} mató a los nuestros. Eso no se lo perdono.`; if (F.m === 'envidia') return `Todos hablan de ${who(+x)}. Yo también podría.`; if (F.m === 'admira') return `${who(+x)} es ${called(w, +x, k)}. ¡Y lo conozco!`; }
  return '';
}
const FEEL = { asco: ['Le da asco', 'Le da asco'], miedo: ['Le tiene miedo', 'Le tiene miedo'], pena: ['Le da pena', 'Le da pena'], admira: ['Lo admira', 'La admira'], envidia: ['Le tiene envidia', 'Le tiene envidia'], odio: ['No lo perdona', 'No la perdona'], nada: ['Sabe quién es', 'Sabe quién es'] };
// Las hazañas que conoce este: [[qué siente, de quién]].
export const heardRows = (w, e) => Object.entries(w.get(e, 'Brain')?.hum?.fame ?? {}).filter(([x]) => w.has(+x, 'Person') && heard(w, e, +x).length).slice(-6).map(([x, F]) => [F.m, `${withTitle(w, +x, heard(w, e, +x)[0])}${F.from ? ` (se lo contó ${F.from})` : ''}`, `${FEEL[F.m][fem(w, +x) ? 1 : 0]}:`]);
// Para su ficha: los títulos con lo que hizo, y cómo lo tomaron los demás.
export function renownCard(w, e) {
  const R = w.get(e, 'Person')?.renown, L = titlesOf(w, e); if (!R || !(L.length || R.saves || R.win > 1)) return null;
  const by = { admira: 0, envidia: 0, odio: 0, nada: 0, asco: 0, miedo: 0, pena: 0 }; let fear = 0;
  if (L.length) for (const o of w.query('Person', 'Brain')) { const F = o !== e && heard(w, o, e).length ? knows(w, o, e) : null; if (F) { by[F.m]++; if (atWarSafe(w, o, e)) fear++; } }
  return { titles: L.map(k => ({ k, name: titleName(w, e, k), icon: TITLES[k].icon, day: Math.floor(R.t[k].at / TPD) + 1, did: DEED[k](R.t[k]), n: R.n[k] })), by, fear, know: Object.values(by).reduce((a, n) => a + n, 0), win: R.win ?? 0, saves: R.saves ?? 0 };
}
const atWarSafe = (w, a, b) => here(w) && G.root != null && atWar(w, a, b);
export const fameWord = (w, e) => { const L = titlesOf(w, e); return L.length ? L.slice(0, 2).map(k => titleName(w, e, k)).join(' y ') : null; };   // va con el muerto, a su tumba (farewell.js)

// Espantar y matar moscas y mosquitos con las manos: toda la gente, de cualquier raza.
// · Nadie está obligado. Primero la tiene que notar (la oye o la siente en la piel). Después pesa cuánto lo viene molestando, su carácter y, apenas, su raza
//   (ai/own-way.js: share, lo que cada uno trae de los suyos): la aguanta, la espanta con la mano o le tira a matar.
// · A la que se le posó le pega una palmada; a la que pasa volando, un aplauso. Le puede errar: escapan más veces de las que mueren (Cribellier y otros, 2022,
//   nature.com/articles/s41598-022-25461-2). La mosca es más rápida que el mosquito. Con la práctica se le da mejor; cansado o de chico, peor.
// · La que se salva se acuerda de quién fue y por un día busca a otro, como los mosquitos de verdad (Vinauger y otros, 2018).
// · Con las manos ocupadas, peleando, escapando, en el agua o durmiendo, no puede.
// El gesto lo dibuja render/rig-human.js ('slap', 'clap' y 'shoo') con lo que queda en brain.swat: { at, how, k, hit, got, miss }.
import { mindOf } from '../ai/mind.js';
import { share } from '../ai/own-way.js';
import { raceOf } from '../data/races.js?v=913';
import { lifeStage } from '../entities/spawn.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { die, scared } from './critter-mind.js';
import { gnat } from './being.js';
import { fed } from './vitals.js';
import { waterOn } from './dry-steps.js';
import { gripBy, gripOn } from './clinch.js';

export const LEN = 10, HIT = 5;                                          // cuánto dura el gesto, en ticks, y en cuál llega la mano
const NEAR = 0.8, SETTLE = 18;                                           // desde dónde molesta, y lo que tarda el mosquito en picar ya posado
const PUSH = { orc: 0.14, dwarf: 0.05, neander: 0.03, elf: -0.16, alien: -0.1 };
const IRE = new Map(), NEXT = new Map(), GO = new Map();                 // lo molesto que está cada uno · cuándo lo vuelve a pensar · el manotazo que está dando. No se guardan: duran segundos
let folk = [], lastTick = -1;
export const COUNT = { aguanta: 0, espanta: 0, mata: 0, erra: 0 };       // para las pruebas
export const noises = [];                                                // las palmadas, para el sonido (audio/life.js)

const BUSY = new Set(['Flee', 'Hide', 'Evacuate', 'Arena', 'Brawl', 'March', 'Duel', 'Stand', 'Repel', 'Breakdown', 'Frenzy', 'GrudgeHunt', 'TrophyHunt', 'Defend', 'Succor', 'Raid', 'HuntGame', 'WhaleHunt', 'Flense', 'Shoot', 'ShootShip', 'ShootBird', 'PartFight',
  'Bury', 'Farewell', 'Haul', 'Iglu', 'Caravan', 'Envoy', 'SealHunt', 'Decamp', 'UnloadShip', 'Umiak', 'FishBoat', 'SkinBoat', 'Sleep', 'Rest', 'Extinguish']);
// ¿Tiene una mano libre y la cabeza en esto? Devuelve 0 (no), 1 (una mano) o 2.
function hands(w, grid, e) {
  const b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), p = w.get(e, 'Position'), j = b?.job;
  if (!b || b.asleep || b.inside || b.captive || b.envoy || b.canoe != null || b.loaded || b.mad || b.fight || b.visit || m?.aloft || m?.washed || m?.swim || m?.crawl || m?.run || w.has(e, 'Carcass') || !(w.get(e, 'Health')?.hp > 0)) return 0;
  if (j && (BUSY.has(j.type) || j.arms || j.slab || j.orb || j.clay > 0 || j.phase === 'carry' || j.phase === 'home' || j.type === 'Farm' && m?.path.length && (w.get(e, 'Inventory')?.items.wheat ?? 0) >= 10)) return 0;
  if (gripBy(e) || gripOn(e) || waterOn(grid, Math.floor(p.y) * grid.w + Math.floor(p.x))) return 0;
  return w.has(e, 'Arms') || w.get(e, 'Soldier')?.weapon || (w.get(e, 'Spear')?.uses ?? 0) > 0 ? 1 : 2;
}
const ireOf = (e, tick) => { const I = IRE.get(e); return I ? I.v * Math.exp(-(tick - I.t) / 350) : 0; };
export function bother(e, tick, k) { IRE.set(e, { v: Math.min(1, ireOf(e, tick) + k), t: tick }); }
const on = (b, e) => b.prey?.e === e && b.sit > 0;
export const shuns = (b, e, tick) => b.shunE === e && tick - (b.shunAt ?? -1e9) < DAY;

// ---- lo que decide cada uno ----
function choose(w, e, b, tick, rng, free) {
  const m = mindOf(w, e), skin = on(b, e), S = w.get(e, 'Brain').swat;
  if (rng() > (skin ? 0.3 : 0.4) + 0.3 * m.nervous) { NEXT.set(e, tick + 6); return null; }   // todavía no se dio cuenta
  bother(e, tick, (skin ? 0.14 : 0.07) * (0.6 + 0.8 * m.nervous));
  const push = (PUSH[raceOf(w, e)] ?? 0) * share(e), ire = ireOf(e, tick), fuss = ire + 0.3 * m.nervous + 0.15 * m.active + 0.2 * (w.get(e, 'Mood')?.stress ?? 0) + push + (rng() - 0.5) * 0.3;
  if (fuss < 0.34) { COUNT.aguanta++; NEXT.set(e, tick + 25 + Math.floor(rng() * 30)); return null; }
  const luck = S ? (S.got - S.miss * 0.3) * 0.02 : 0, kill = 0.55 * ire + 0.45 * m.bold + push + Math.max(-0.1, Math.min(0.1, luck)) + (rng() - 0.5) * 0.3;
  return kill < 0.3 ? 'shoo' : skin || free < 2 ? 'slap' : 'clap';
}
function begin(w, e, b, how, tick) {
  const B = w.get(e, 'Brain'), p = w.get(e, 'Position'), S = B.swat;
  B.swat = { at: tick, how, k: b.k, side: b.x < p.x - 0.05 ? -1 : b.x > p.x + 0.05 ? 1 : 0, hit: null, got: S?.got ?? 0, miss: S?.miss ?? 0 };
  GO.set(e, { b, at: tick, how }); NEXT.set(e, tick + LEN + 12);
}
function land(w, e, A, tick, rng) {
  const B = w.get(e, 'Brain'), p = w.get(e, 'Position'), S = B?.swat, b = A.b; if (!S || !p) return;
  if (A.how !== 'shoo') { noises.push({ x: p.x, y: p.y, how: A.how }); if (noises.length > 12) noises.shift(); }
  if (b.gone || b.net != null || b.s === 'float' || Math.hypot(b.x - p.x, b.y - p.y) > 1.2) { S.hit = false; return; }   // ya se había ido
  const m = mindOf(w, e), tired = 1 - (w.get(e, 'Needs')?.energy ?? 1);
  const k = A.how === 'shoo' ? 0 : (A.how === 'slap' ? 0.45 : 0.34) - (b.k === 'fly' ? 0.1 : 0) + Math.min(0.15, S.got * 0.015) + (m.active - 0.5) * 0.12 - tired * 0.15 - (lifeStage(w, e) === 'young' ? 0.1 : 0);
  S.hit = rng() < k;
  if (S.hit) { die(b, 'manotazo'); S.hit = b.gone; }
  if (S.hit) { COUNT.mata++; S.got++; bother(e, tick, -0.35); return; }
  if (A.how === 'shoo') COUNT.espanta++; else { COUNT.erra++; S.miss++; bother(e, tick, 0.06); }
  scared(b, p.x, p.y, tick, 'human', A.how === 'shoo' ? 0.3 : 0.6);        // el aire que empuja la mano la avisa: se escapa
  b.shunE = e; b.shunAt = tick; b.sit = undefined; b.host = undefined; b.prey = null; if (b.home?.t === 'herd' && b.home.e === e) { b.home = null; b._at = undefined; } b.shy = tick + 120 + Math.floor(rng() * 200); b.perch = null; b.s = 'buzz'; b.z = Math.max(b.z, 0.9); b.goal = null; b.t = 0;
  if (b.k === 'mosquito' && b.home) { const d = Math.hypot(b.x - p.x, b.y - p.y) || 1; b.goal = 'dance'; b.t = 40; b.x += (b.x - p.x) / d * 0.1; }
}
// Cada tick, después de los insectos.
export function swatTick(w, grid, rng, tick) {
  if (tick < lastTick || tick - lastTick > 50) { IRE.clear(); NEXT.clear(); GO.clear(); folk = []; } lastTick = tick;   // se abrió otra partida
  for (const [e, A] of GO) if (tick - A.at >= HIT) { GO.delete(e); if (w.has(e, 'Brain')) land(w, e, A, tick, rng); }
  if (tick % 3 || grid.arena) return;
  folk = []; for (const e of w.query('Person', 'Position', 'Brain')) { const b = w.get(e, 'Brain'); if (!b.inside && !b.asleep && !b.mad?.z && !w.has(e, 'Carcass')) folk.push([e, w.get(e, 'Position')]); }
  if (!folk.length) return;
  for (const b of grid.bugs ?? []) {
    if (!gnat(b) || b.gone || b.s === 'float' || b.s === 'rest' || b.net != null || b.aloft || b.em || b.rise || b.z > 1.3) continue;
    for (const [e, p] of folk) {
      if (Math.abs(p.x - b.x) > NEAR || Math.abs(p.y - b.y) > NEAR || tick < (NEXT.get(e) ?? 0) || GO.has(e)) continue;
      const free = hands(w, grid, e); if (!free) { NEXT.set(e, tick + 15); continue; }
      const how = choose(w, e, b, tick, rng, free); if (how) { begin(w, e, b, how, tick); break; }
    }
  }
  if (NEXT.size > 600) { for (const [e, t] of NEXT) if (t < tick) NEXT.delete(e); for (const e of IRE.keys()) if (ireOf(e, tick) < 0.02) IRE.delete(e); }
}

// ---- del lado del bicho ----
// El mosquito que se le posa a alguien despierto tarda un momento en picar: ahí es cuando se lo puede sentir. true: ya picó.
export function settles(w, b, e) { if (!w.has(e, 'Person')) return true; b.sit = (b.sit ?? 0) + 1; return b.sit > SETTLE; }
// La mosca que pasa cerca de alguien a veces va a chuparle el sudor, como al ganado. true: está en eso.
export function visits(w, rng, b, tick, move) {
  if (b.host == null) {
    if ((tick + Math.floor(b.ph * 100)) % 40 || (b.vf ?? 1) > 0.97 || rng() > 0.35) return false;
    for (const [e, p] of folk) if (Math.abs(p.x - b.x) < 12 && Math.abs(p.y - b.y) < 12 && !shuns(b, e, tick)) { b.host = e; b.until = tick + 150 + Math.floor(rng() * 150); break; }
    if (b.host == null) return false;
  }
  const p = w.get(b.host, 'Position'), B = w.get(b.host, 'Brain');
  if (!p || !B || B.inside || tick > b.until || w.has(b.host, 'Carcass') || Math.hypot(p.x - b.x, p.y - b.y) > 14) { b.host = undefined; return false; }
  const a = tick * 0.17 + b.ph; b.s = 'buzz'; b.perch = null;
  move(b, p.x + Math.sin(a) * 0.38, p.y + 0.05, 0.75 + Math.sin(a * 1.7) * 0.18, 0.12);
  if (tick % 25 === 0 && Math.hypot(p.x - b.x, p.y - b.y) < 0.6) fed(b, 0.05);
  return true;
}

// ---- en palabras ----
export function swatThought(w, e, tick) {
  const S = w.get(e, 'Brain')?.swat; if (!S || S.hit == null || tick - S.at > 90 || tick < S.at) return '';
  const fly = S.k === 'fly', soft = mindOf(w, e).bold < 0.45 || raceOf(w, e) === 'elf';
  if (S.hit) return soft ? `Pobre ${fly ? 'mosca' : 'mosquito'}, pero no me dejaba en paz.` : S.got > 9 ? `¡Ot${fly ? 'ra mosca' : 'ro mosquito'}! Ya les tomé la mano.` : `¡Te agarré! ${fly ? 'Una mosca' : 'Un mosquito'} menos.`;
  return S.how === 'shoo' ? `¡Fuera, ${fly ? 'mosca' : 'mosquito'}! Andá a molestar a otro.` : `¡Uf, se me escapó ${fly ? 'la mosca' : 'el mosquito'}!`;
}

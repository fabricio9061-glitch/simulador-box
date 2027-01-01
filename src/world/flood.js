// El terreno cambió (el jugador hundió o levantó tierra): todo lo que estaba encima reacciona.
// Lo que queda bajo el agua: las flores y el pasto se pierden, las rocas sueltas se hunden, los hormigueros, madrigueras y
// panales se inundan. Los animales de tierra que quedan en el agua nadan hasta la orilla (y si está lejos, se ahogan);
// los del agua siguen en su agua (cada uno pasa a ser del lago o del mar donde quedó); el tiburón que queda en tierra
// queda varado y coletea buscando el mar.
import { onesOf } from './kinds.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { FIRST_LAND } from './biomes.js';
import { initLakes } from './lakes.js';
import { floatText, burst } from '../core/fx.js';
import { die } from './critter-mind.js';
import { canGo } from './heed-small.js?v=872';
import { dropQuarry } from './quarry.js?v=872';
import { canFord, fordAt, fording } from './ford.js';
import { foeHitting, bitesBack, wayOut } from '../ai/struck.js?v=872';

const LAND = new Set(['sloth', 'jaguar', 'monkey', 'anteater', 'crab', 'scorpion', 'mole', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'tortoise']);      // se mojan y nadan hasta la orilla
const WATER = new Set(['pfish', 'tadpole', 'shark', 'orca', 'duck', 'caiman', 'turtle', 'frog']);   // tienen lago (o mar) propio

// Los hormigueros y termiteros que tapa el agua: se pierden, con las que estaban adentro.
export function drownAnthills(grid, wet) {
  let n = 0;
  for (const a of grid.anthills ?? []) if (!a.dead && wet(a)) {
    a.dead = true; a.flooded = true; n++;
    floatText(a.x + 0.5, a.y - 0.4, `Se inundó el ${a.name}`, '#cfe8ff', 'event'); burst(a.x + 0.5, a.y + 0.5, 'splash');
  }
  if (n) for (const b of grid.bugs ?? []) if (!b.gone && (b.k === 'ant' || b.k === 'termite') && b.a?.dead) die(b, 'ahogada');
}
export function terrainChanged(grid, world, tick = grid.tickNow ?? 0) {
  const { w, h } = grid, bio = grid.map.bio, N = w * h;
  const oldLakes = grid.lakes, oldId = grid.lakeId;
  initLakes(grid);
  const wet = i => i >= 0 && i < N && bio[i] < FIRST_LAND;
  // flores, pasto y rocas sueltas bajo el agua
  let rocks = 0;
  for (let i = 0; i < N; i++) {
    if (!wet(i)) continue;
    if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
    if (grid.grass) grid.grass[i] = 0;
    if (grid.ore?.[i]) { grid.ore[i] = 0; rocks++; }
  }
  if (rocks && grid.oreList) { grid.oreList = grid.oreList.filter(i => grid.ore[i]); grid.oreVersion = (grid.oreVersion ?? 0) + 1; }
  dropQuarry(grid);
  drownAnthills(grid, a => wet(a.y * w + a.x));
  // las madrigueras inundadas las resuelve world/warren.js (echa a los de adentro, se ahogan las crías, se pierde la despensa)
  for (const hv of grid.hives ?? []) if (!hv.dead && !hv.kept && wet(Math.floor(hv.y) * w + Math.floor(hv.x))) { hv.dead = true; hv.flooded = true; }
  // cada animal del agua pasa a ser del agua donde quedó
  const remap = new Map();
  if (oldLakes && oldId) for (const L of oldLakes) {
    const t = L.tiles.find(i => grid.lakeId[i] >= 0);
    if (t != null) remap.set(L.id, grid.lakeId[t]);
  }
  const sea = grid.lakes.find(L => L.sea);
  for (const c of grid.critters ?? []) {
    if (c.gone || c.L == null || !WATER.has(c.k)) continue;
    const i = Math.floor(c.y) * w + Math.floor(c.x), here = grid.lakeId[i];
    if (here >= 0 && ((c.k !== 'shark' && c.k !== 'orca') || grid.lakes[here].sea)) c.L = here;
    else if (c.k === 'shark' || c.k === 'orca') { if (sea) c.L = sea.id; }
    else if (remap.has(c.L)) c.L = remap.get(c.L);
    else c.L = here >= 0 ? here : (grid.lakes.length ? nearestLake(grid, c.x, c.y) : -1);
  }
  // el cuerpo de un pez o tiburón muerto que queda bajo el agua se lo lleva el agua
  for (const c of onesOf(grid, 'stranded')) if (!c.gone && c.k === 'stranded' && c.dead && wet(Math.floor(c.y) * w + Math.floor(c.x))) c.gone = true;
  // los animales grandes (vacas, lobos, aldeanos...) que estaban en tierra y quedaron en el agua empiezan a nadar
  if (world && oldId) for (const e of [...world.query('Mover', 'Position')]) {
    const p = world.get(e, 'Position'), i = Math.floor(p.y) * w + Math.floor(p.x), m = world.get(e, 'Mover');
    if (wet(i) && oldId[i] === -1 && !m.swim && grid.built[i] !== 18) m.swim = 1;
  }
  grid.floodedAt = tick;
}
function nearestLake(grid, x, y) {
  let best = -1, bd = 1e9;
  for (const L of grid.lakes) for (const j of L.tiles) { const d = Math.hypot(j % grid.w - x, ((j / grid.w) | 0) - y); if (d < bd) { bd = d; best = L.id; } }
  return best;
}

// Animales de tierra en el agua (el jugador hundió el suelo donde estaban): nadan hasta la orilla más cercana, cansándose.
// Si la orilla está lejos, se ahogan. Devuelve true si este tick lo pasó nadando.
const DROWN = 900;
// La lagartija pesa casi nada y flota: de los anolis puestos en agua de mar con olas, todos aguantaron una hora y tres de cada diez seguían a flote al otro
// día (Oecologia, doi.org/10.1007/BF00390655). Nada un rato, descansa flotando y sigue; unas aguantan más que otras.
const lasts = c => (c.k === 'lizard' ? Math.round(TICKS_PER_DAY * (2.2 + (c.ph ?? 0) * 10 % 1)) : DROWN);
export const afloatNow = c => c.k === 'lizard' && c.swim > 200 && !c.foeHit && (c.swim + Math.floor((c.ph ?? 0) * 40)) % 260 > 170;   // descansando, estirada sobre el agua
const inWater = (grid, i) => i >= 0 && (grid.lakeId?.[i] ?? -1) >= 0 && !!grid.lakeWet?.[i];   // agua de verdad (el fondo de un lago seco se camina)
function shoreDir(grid, x, y, far = 60) {
  const w = grid.w;
  for (let r = 1; r <= far; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx += dy === r || dy === -r ? 1 : 2 * r) {   // solo el borde del cuadrado
      const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy;
      if (!grid.inside(tx, ty) || inWater(grid, ty * w + tx) || !grid.terrainPassable(tx, ty)) continue;
      const d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y); if (d < bd) { bd = d; best = [tx + 0.5, ty + 0.5]; }
    }
    if (best) return best;
  }
  return null;
}
export function critterSwim(grid, c, tick, w = null) {
  if (!LAND.has(c.k) || (c.z ?? 0) > 0.3 || c.mom || c.stroke || c.whisp?.k === 'go' && c.whisp.yes && !c.whisp.done && canGo(c)) return false;
  const i = Math.floor(c.y) * grid.w + Math.floor(c.x);
  if (!c.swim && grid.built[i] === 18) return false;                       // va por el puente
  if (!inWater(grid, i)) { if (c.swim) { c.swim = 0; burst(c.x, c.y, 'splash'); } return false; }
  if (fording(grid, c, i, tick)) return false;                            // va cruzando a pie por donde hace pie (ford.js)
  if (c.k === 'crab' && c.s === 'dip') return false;                      // se metió solo (shore-life.js)
  if (!c.swim) c.swim = 1;
  if (c.swim === 25 && c.k !== 'crab' && tick - (c.swimSaid ?? -1e9) > 2400) { c.swimSaid = tick; floatText(c.x, c.y - 0.6, '¡Al agua! Nada hasta la orilla', '#cfe8ff'); }   // solo si de verdad quedó nadando (no al mojarse las patas tomando agua), y no a cada rato
  c.swim++; const foe = c.foeHit && w ? foeHitting(w, c, tick) : null;      // le están pegando en el agua: sale por otro lado, y más rápido (ai/struck.js)
  if (c.swim % 30 === 1) c.shore = shoreDir(grid, c.x, c.y, c.k === 'lizard' ? 160 : 60);
  const p = foe ? wayOut(w, grid, c, foe, c.shore) : c.shore;
  if (p && !afloatNow(c)) { const dx = p[0] - c.x, dy = p[1] - c.y, d = Math.hypot(dx, dy) || 1, v = foe ? 0.045 : 0.025; c.x += dx / d * v; c.y += dy / d * v; c.face = dx >= 0 ? 1 : -1; c.tx = p[0]; c.ty = p[1]; }
  c.ve = Math.max(0, (c.ve ?? 0.8) - 1.35 / lasts(c));
  if (c.swim > lasts(c)) { die(c, 'ahogado'); return true; }
  return true;
}
export function ecsSwim(w, grid, tick, rng = Math.random) {
  const bio = grid.map.bio;
  for (const e of [...w.query('Mover', 'Position')]) {
    const m = w.get(e, 'Mover'); if (!m.swim || m.aloft || m.stroke || (m.washed && grid.wave)) continue;   // (washed: lo lleva la gran ola, wave-hits.js)
    const p = w.get(e, 'Position'), i = Math.floor(p.y) * grid.w + Math.floor(p.x);
    if (i < 0 || i >= bio.length) continue;
    if (!m.swim) continue;                                              // (solo los que el agua agarró en tierra: los botes navegan solos)
    if (!m.ashore && !m.washed && m.swim > 2 && fordAt(grid, i) && canFord(w, e) && !w.get(e, 'Brain')?.foeHit) { m.swim = 0; m.ford = 1; m.path.length = 0; const b = w.get(e, 'Brain'); if (b) b.nextThink = tick; continue; }   // ya hace pie: sigue caminando
    if (!inWater(grid, i)) { m.swim = 0; m.ashore = 0; m.out = 1; burst(p.x, p.y, 'splash'); continue; }
    if (m.swim === 25 && !m.ashore && tick - (m.swimSaid ?? -1e9) > 2400) { m.swimSaid = tick; floatText(p.x, p.y - 0.6, '¡Al agua! Nada hasta la orilla', '#cfe8ff'); }
    if (m.ashore && !fordAt(grid, i)) m.ashore = 0;
    m.swim++; m.path.length = 0; m.vx = m.vy = 0;
    if (m.swim % 30 === 1 || m.swim === 2) m.shore = shoreDir(grid, p.x, p.y);
    const b = w.get(e, 'Brain'), foe = b?.foeHit ? foeHitting(w, e, tick) : null;
    if (foe) bitesBack(w, grid, rng, tick, e, foe);                         // si lo tiene encima y se le anima, le contesta ahí mismo
    if (b) { b.asleep = false; b.nextThink = Math.max(b.nextThink, tick + 2); b.label = m.ashore && fordAt(grid, i) ? 'Sale del agua' : m.shore ? 'Nada hacia la orilla' : 'Nada, pero no ve la orilla'; }
    if (b && foe) b.label = 'Nada para escaparse del que lo ataca';
    const s = foe ? wayOut(w, grid, p, foe, m.shore) : m.shore, v = foe ? 0.05 : 0.03;
    if (s) { const dx = s[0] - p.x, dy = s[1] - p.y, d = Math.hypot(dx, dy) || 1; m.lx = p.x; m.ly = p.y; p.x += dx / d * v; p.y += dy / d * v; if (foe && Math.abs(dx) > 0.2) p.face = dx > 0 ? 1 : -1; }
    const H = w.get(e, 'Health');
    if (H && m.swim > DROWN * 1.5) { H.hp = 0; H.cause = 'ahogado'; }
  }
}

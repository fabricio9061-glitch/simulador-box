// Las larvas de mosca. Antes un huevo se volvía mosca de golpe; ahora de cada huevo sale una larva de verdad, con su vida, su hambre y
// sus padres, que se ve y que otros se comen antes de que vuele.
// · Vive donde nació: en la carne, la bosta o la fruta podrida (rot.js), amontonada con las demás y escapándole a la luz. Cuando ya creció se va
//   caminando a tierra seca, se hace pupa (un barrilito marrón) y de ahí sale la mosca. Si la comida se termina antes, busca otra cerca; si no hay, se muere de hambre.
// · En el agua se ahoga (las que viven en el agua son las del mosquito: mosquitoes.js).
// · Son demasiadas para la comida que hay: donde están apretadas cada una come menos, crece más lento y muchas no llegan. Con carne de verdad,
//   de 50 larvas llega a mosca más de la mitad, y de 1000 apiñadas, una de cada diez o menos (PMC12295159).
// Se las comen las hormigas (que también se llevan los huevos), los escarabajos, las gallinas, los patos, las ranas y los ratones; a la que cae al agua, los peces.
import { being } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die } from './critter-mind.js';
import { newFly } from './flies.js';
import { organicAt, eachOrganic, keyOf, NIGH, BODY } from './rot.js';
import { coldTile } from './bug-cold.js';
import { tileAt, wetAt } from './anywhere.js';

const DAY = TICKS_PER_DAY, EVERY = 20;
const BITES = 75;                                                       // bocados hasta terminar de crecer (medio día largo, si come siempre)
const MEAT = 0.0008;                                                    // lo que gasta cada bocado
const SHARE = 0.45;                                                     // con lugar justo para todas, cada una come casi la mitad de las veces. Para no morirse necesita una de cada cuatro (BURN en vitals.js): con el doble de larvas ya no alcanza, y las que no llegan a comer se mueren de hambre
const PUPA_DRY = 0.6 * DAY;

export const newMaggot = (x, y, tick, rng, home, extra = {}) => (being({ k: 'maggot', x, y, z: 0, s: 'crawl', wet: false,
  home, g: 0, young: true, sex: rng() < 0.5 ? 'M' : 'F', born: tick, dies: tick + 6 * DAY, ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, t: Math.floor(rng() * 40), ...extra }));
export const inWaterBug = b => b.k === 'wriggler' || (b.k === 'maggot' || b.k === 'nymph') && !!b.wet;   // la que está bajo el agua: el pico de la gallina o la lengua de la rana no llegan

const toward = (b, x, y, v) => { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d <= v) { b.x = x; b.y = y; return true; } b.x += dx / d * v; b.y += dy / d * v; if (Math.abs(dx) > 0.01) b.face = dx > 0 ? 1 : -1; return false; };
const dryTile = (grid, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !wetAt(grid, i) && grid.terrainPassable(i % grid.w, (i / grid.w) | 0); };

// La comida sobre la que está parada (al abrir una partida guardada los cadáveres cambian de número): sigue siendo de ese lugar y cuenta entre las que comen ahí.
export function rehome(w, grid, b) {
  let best = null, bd = NIGH; eachOrganic(w, grid, b.x, b.y, NIGH, (h, d) => { if (d < bd) { bd = d; best = h; } });
  if (best) b.home = best;
  return !!best;
}
// La larva o los huevos que una hormiga encuentra en este cadáver y se lleva. Devuelve si había.
export function antTakes(grid, e, rng) {
  const l = grid.bugs.filter(b => b.k === 'maggot' && !b.gone && !b.wet && b.home?.t === 'carcass' && b.home.e === e && b.s === 'crawl');
  if (l.length) { die(l[Math.floor(rng() * l.length)], 'hormiga'); return true; }
  const q = grid.bugLife?.flyEggs?.find(o => !o.done && o.home.t === 'carcass' && o.home.e === e);
  if (!q) return false;
  if (--q.n <= 0) q.done = true;
  return true;
}
// La larva suelta (o la pupa) que una hormiga encuentra en el suelo.
export const looseGrub = (grid, x, y, r) => grid.bugs?.find(b => b.k === 'maggot' && !b.gone && !b.aloft && !b.wet && (b.s !== 'crawl' || b.home?.t !== 'carcass') && Math.abs(b.x - x) < r && Math.abs(b.y - y) < r) ?? null;

// Cada tick: solo cómo se mueve.
export function maggotStep(w, grid, rng, b, tick) {
  if (b.s === 'pupa') return;
  if (b.wet) { b.x += Math.cos(b.ph + tick * 0.01) * 0.001; return; }    // cayó al agua: flota y se retuerce, no sabe nadar (maggotLife)
  if (b.s === 'go') {                                                    // ya creció: busca tierra seca donde hacerse pupa
    if (toward(b, b.tx, b.ty, 0.007)) { b.s = 'pupa'; b.z = 0; b.up = tick + Math.floor(PUPA_DRY * (0.8 + rng() * 0.4)); }
    b.z = Math.max(0, b.z - 0.01); return;
  }
  const o = b.home && b.t <= 1 ? organicAt(w, grid, b.home) : null;
  if (--b.t <= 0) {
    b.t = 30 + Math.floor(rng() * 80);
    if (o) { const r = o.wide, a = rng() * 6.283; b.tx = o.x + Math.cos(a) * r; b.ty = o.y + Math.sin(a) * r * (b.home.t === 'carcass' ? 0.25 : 0.5); b.tz = b.home.t === 'carcass' ? rng() * r * 0.2 : 0; }   // sobre el cuerpo, que se dibuja un poco más abajo de su punto
    else { const a = rng() * 6.283, x = b.x + Math.cos(a) * 0.6, y = b.y + Math.sin(a) * 0.4; if (dryTile(grid, x, y)) { b.tx = x; b.ty = y; } b.tz = 0; }
  }
  if (b.tx != null) toward(b, b.tx, b.ty, 0.005);
  b.z += Math.max(-0.006, Math.min(0.006, (b.tz ?? 0) - b.z));
}
// Cada 20 ticks, todas: comen (lo que hay se reparte entre las que están juntas), crecen, se hacen pupa y salen moscas.
export function maggotLife(w, grid, rng, tick) {
  if (tick % EVERY) return;
  const list = grid.bugs.filter(b => b.k === 'maggot' && !b.gone && !b.aloft && b.wet != null); if (!list.length) return;
  for (const b of list) if (!b.home && b.s === 'crawl') rehome(w, grid, b);
  const crowd = new Map(), food = new Map(), what = h => { const k = keyOf(h); if (!food.has(k)) food.set(k, organicAt(w, grid, h)); return food.get(k); };
  for (const b of list) if (b.s !== 'pupa' && b.s !== 'go' && b.home) { const k = keyOf(b.home); crowd.set(k, (crowd.get(k) ?? 0) + 1); }
  for (const b of list) {
    if (tick > b.dies) { die(b, 'vejez'); continue; }
    const i = tileAt(grid, b.x, b.y), under = i >= 0 && wetAt(grid, i) && !(b.home && what(b.home)); b.wet = under; b.L = under ? grid.lakeId?.[i] : undefined;
    if (under) { b.off = (b.off ?? 0) + 1; if (b.off > 18) die(b, 'ahogada'); continue; } b.off = 0;
    const cold = coldTile(grid, b.x, b.y);
    if (cold) { b.cold = (b.cold ?? 0) + EVERY / 1500; if (b.cold >= 1) { die(b, 'frío'); continue; } } else if (b.cold) b.cold = undefined;
    if (b.s === 'pupa') { if (tick >= b.up && !cold) emerge(grid, rng, b, tick); continue; }
    if (cold || b.s === 'go') { if (b.s === 'go') b.vf = Math.max(b.vf ?? 1, 0.3); continue; }   // (la que ya creció vive de su grasa)
    const n = crowd.get(keyOf(b.home)) ?? 1, o = b.home && what(b.home);
    if (o && Math.hypot(o.x - b.x, o.y - b.y) < NIGH) {
      if ((b.vf ?? 0.6) < 0.98 && rng() < SHARE * o.room / n) { o.take(MEAT); grow(b); }
      if (b.g < 1) continue;
    } else if (b.g < 0.6) {                                              // se quedó sin comida: huele otra cerca y va
      let best = null, bd = 5, at = null;
      eachOrganic(w, grid, b.x, b.y, 5, (h, d, x, y) => { if (d < bd) { bd = d; best = h; at = [x, y]; } });
      if (best) { b.home = best; b.tx = at[0]; b.ty = at[1]; b.tz = 0; b.t = Math.ceil(bd / 0.005); } else b.home = null;
      continue;
    }
    for (let k = 0; k < 10; k++) {                                       // creció lo suficiente: se va de la carne
      const a = rng() * 6.283, r = 0.8 + rng() * 1.4, x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r * 0.8;
      if (dryTile(grid, x, y)) { b.tx = x; b.ty = y; b.s = 'go'; break; }
    }
  }
}
function grow(b) { fed(b, 0.05); b.g = Math.min(1, b.g + 1 / BITES); }
// De la pupa sale la mosca: es la misma, con su carácter, su familia y lo que aprendió.
function emerge(grid, rng, b, tick) {
  b.gone = true;
  const f = newFly(b.x, b.y, tick, rng, null, { sex: b.sex, z: 0.3 });
  if (b.mi) { f.mi = b.mi; f.mem = b.mem; f.fam = b.fam && [...b.fam]; }
  f.z = 0; grid.bugs.push(hatchTiny(f, tick));
}

// ---- soltarlas, guardarlas y contarlas ----
export function releaseMaggots(grid, x, y, tick, rng = Math.random) {
  for (let k = 0; k < 6; k++) (grid.bugs ??= []).push(newMaggot(x + 0.5 + (rng() - 0.5), y + 0.5 + (rng() - 0.5) * 0.8, tick, rng, null));
  return 'Soltaste larvas de mosca: buscan carne, bosta o fruta podrida cerca, y en unos días se hacen moscas. En el agua se ahogan';
}
const r2 = v => Math.round(v * 100) / 100;
export const packMaggot = b => ({ g: r2(b.g), s: b.s, up: b.up, wet: b.wet, home: b.home && b.home.t !== 'carcass' ? { ...b.home } : undefined, tx: b.tx == null ? undefined : r2(b.tx), ty: b.ty == null ? undefined : r2(b.ty) });
export function maggotText(b, tick) {
  const dd = b.up != null ? Math.max(0, b.up - tick) / DAY : 0;
  if (b.s === 'pupa') return `<strong>Pupa de mosca</strong>quieta en su barrilito marrón: ${dd < 0.15 ? 'ya está por salir la mosca' : 'adentro se está volviendo mosca'} · Las gallinas y las hormigas la pueden encontrar antes`;
  return `<strong>Larva de mosca</strong>${b.wet ? '¡cayó al agua! No sabe nadar: se ahoga' : b.s === 'go' ? 'ya comió bastante: busca tierra seca donde hacerse pupa' : EATS[b.home?.t] ?? 'se quedó sin comida: busca carne, bosta o fruta podrida'} · Creció ${Math.round(b.g * 100)}%. Se la comen las hormigas, los escarabajos, las gallinas, los patos, las ranas y los ratones; la que llega, sale volando`;
}
const EATS = { carcass: 'comiendo carne con las demás', dung: 'comiendo adentro de la bosta, donde está húmedo y oscuro', fruit: 'comiendo la fruta podrida' };
export function maggotThought(b) {
  if (b.s === 'pupa') return 'Estoy cambiando toda. Cuando salga, voy a tener alas.';
  if (b.wet) return '¡Me ahogo!';
  if (b.s === 'go') return 'Ya comí bastante: busco un rincón seco para hacerme pupa.';
  if (!b.home) return (b.vf ?? 1) < 0.4 ? 'Me muero de hambre y no huelo nada podrido.' : 'Se terminó la comida: busco más.';
  return (b.vf ?? 1) < 0.4 ? 'Somos demasiadas y no alcanza la comida.' : 'Como y como: tengo que crecer.';
}

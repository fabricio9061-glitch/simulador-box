// Las larvas de mosca. Antes un huevo se volvía mosca de golpe; ahora de cada huevo sale una larva de verdad, con su vida, su hambre y
// sus padres, que se ve y que otros se comen antes de que vuele.
// · En la carne (b.wet falso): come del cadáver, todas amontonadas. Cuando ya creció se va caminando a tierra seca, se hace pupa (un barrilito
//   marrón) y de ahí sale la mosca. Si el cadáver se termina antes, busca otro cerca; si no hay, se muere de hambre.
// · En el agua (b.wet): cuelga de la superficie en el agua baja de la orilla y filtra algas. Si un pez se le viene encima, se retuerce para el fondo.
// · Son demasiadas para la comida que hay: donde están apretadas cada una come menos, crece más lento y muchas no llegan. Con carne de verdad,
//   de 50 larvas llega a mosca más de la mitad, y de 1000 apiñadas, una de cada diez o menos (PMC12295159).
// Se las comen: en el agua, los peces, los renacuajos, los patos y las crías de libélula; en tierra, las hormigas (que también se llevan los
// huevos), las gallinas, los patos, las ranas y los ratones.
import { being } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die } from './critter-mind.js';
import { newFly } from './flies.js';
import { eatAlgae, algaeOf } from './algae.js';
import { coldTile } from './bug-cold.js';
import { tileAt, wetAt } from './anywhere.js';

const DAY = TICKS_PER_DAY, EVERY = 20;
const BITES = 75;                                                       // bocados hasta terminar de crecer (medio día largo, si come siempre)
const MEAT = 0.0008, ALGA = 0.0003;                                     // lo que gasta cada bocado
const TILE_ROOM = 6;                                                    // larvas que comen tranquilas en una casilla de agua llena de algas
const SHARE = 0.45;                                                     // con lugar justo para todas, cada una come casi la mitad de las veces. Para no morirse necesita una de cada cuatro (BURN en vitals.js): con el doble de larvas ya no alcanza, y las que no llegan a comer se mueren de hambre
const PUPA_WET = 0.35 * DAY, PUPA_DRY = 0.6 * DAY;
export const BODY = 0.26;                                               // el lomo del cadáver, desde su punto
const NIGH = 1.6;                                                       // hasta acá está "en" su cadáver

export const newMaggot = (x, y, tick, rng, home, extra = {}) => (being({ k: 'maggot', x, y, z: 0, s: home?.t === 'shore' ? 'hang' : 'crawl', wet: home?.t === 'shore', L: home?.t === 'shore' ? home.L : undefined,
  home, g: 0, young: true, sex: rng() < 0.5 ? 'M' : 'F', born: tick, dies: tick + 6 * DAY, ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, t: Math.floor(rng() * 40), ...extra }));
export const inWaterBug = b => (b.k === 'maggot' || b.k === 'nymph') && !!b.wet;             // la que está bajo el agua: el pico de la gallina o la lengua de la rana no llegan

// Cuántas larvas alimenta un cadáver o la orilla de una laguna. La hembra prueba antes de poner: si ya está lleno, no pone ahí.
export const meatRoom = meat => Math.min(40, 5 + meat * 1.5);

const toward = (b, x, y, v) => { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (d <= v) { b.x = x; b.y = y; return true; } b.x += dx / d * v; b.y += dy / d * v; if (Math.abs(dx) > 0.01) b.face = dx > 0 ? 1 : -1; return false; };
const dryTile = (grid, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !wetAt(grid, i) && grid.terrainPassable(i % grid.w, (i / grid.w) | 0); };
const inLake = (grid, b, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] === b.L; };
const meatOf = (w, h) => (h?.t === 'carcass' && w.has(h.e, 'Carcass') && w.has(h.e, 'Position') ? w.get(h.e, 'Carcass') : null);

// La carne sobre la que está parada (al abrir una partida guardada los cadáveres cambian de número): sigue siendo de ese lugar y cuenta entre las que comen ahí.
export function rehome(w, b) {
  for (const e of w.query('Carcass', 'Position')) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - b.x, p.y - b.y) < NIGH) { b.home = { t: 'carcass', e }; return true; } }
  return false;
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
export const looseGrub = (grid, x, y, r) => grid.bugs?.find(b => b.k === 'maggot' && !b.gone && !b.aloft && !b.wet && b.home?.t !== 'shore' && (b.s !== 'crawl' || b.home?.t !== 'carcass') && Math.abs(b.x - x) < r && Math.abs(b.y - y) < r) ?? null;

// Cada tick: solo cómo se mueve.
export function maggotStep(w, grid, rng, b, tick) {
  if (b.wet == null) {                                                  // recién soltada por el jugador (o la largó un tornado): donde cayó
    const i = tileAt(grid, b.x, b.y); b.wet = i >= 0 && !!grid.lakeWet?.[i] && !grid.lakes?.[grid.lakeId[i]]?.sea;
    b.L = b.wet ? grid.lakeId[i] : undefined; b.home = b.wet ? { t: 'shore', L: b.L, x: b.x, y: b.y } : null; b.s = b.wet ? 'hang' : 'crawl'; b.z = 0;
  }
  if (b.s === 'pupa') return;
  if (b.wet) {
    if (!inLake(grid, b, b.x, b.y)) return;                              // el agua bajó y quedó en el barro (se seca: maggotLife)
    if (--b.t <= 0) {
      const far = b.s === 'dive', poor = (b.vf ?? 0.6) < 0.45, a = rng() * 6.283, r = poor ? 0.6 + rng() * 0.8 : 0.15 + rng() * 0.5, home = b.home;   // con hambre nada más lejos: donde nacieron todas juntas no alcanza
      if (far || rng() < 0.45) { b.s = 'hang'; b.t = 40 + Math.floor(rng() * 90); }   // cuelga de la superficie, comiendo
      else {
        let x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r;
        if (home && Math.hypot(x - home.x, y - home.y) > (poor ? 6 : 2.2)) { x = b.x + (home.x - b.x) * 0.3; y = b.y + (home.y - b.y) * 0.3; }   // no se va de la orilla donde nació
        if (inLake(grid, b, x, y)) { b.tx = x; b.ty = y; b.s = 'swim'; b.t = poor ? 150 : 60; } else b.t = 10;
      }
    }
    if (b.s !== 'hang') { const x = b.x, y = b.y; if (toward(b, b.tx ?? b.x, b.ty ?? b.y, b.s === 'dive' ? 0.03 : 0.008)) b.t = Math.min(b.t, 1); if (!inLake(grid, b, b.x, b.y)) { b.x = x; b.y = y; b.t = 1; } }
    return;
  }
  if (b.s === 'go') {                                                    // ya creció: busca tierra seca donde hacerse pupa
    if (toward(b, b.tx, b.ty, 0.007)) { b.s = 'pupa'; b.z = 0; b.up = tick + Math.floor(PUPA_DRY * (0.8 + rng() * 0.4)); }
    b.z = Math.max(0, b.z - 0.01); return;
  }
  const c = meatOf(w, b.home), p = c && w.get(b.home.e, 'Position');
  if (--b.t <= 0) {
    b.t = 30 + Math.floor(rng() * 80);
    if (p) { const r = 0.12 + Math.min(0.32, c.meat * 0.012), a = rng() * 6.283; b.tx = p.x + Math.cos(a) * r; b.ty = p.y + BODY + Math.sin(a) * r * 0.25; b.tz = rng() * r * 0.2; }   // sobre el cuerpo, que se dibuja un poco más abajo de su punto
    else { const a = rng() * 6.283, x = b.x + Math.cos(a) * 0.6, y = b.y + Math.sin(a) * 0.4; if (dryTile(grid, x, y)) { b.tx = x; b.ty = y; } b.tz = 0; }
  }
  if (b.tx != null) toward(b, b.tx, b.ty, 0.005);
  b.z += Math.max(-0.006, Math.min(0.006, (b.tz ?? 0) - b.z));
}
// Un pez se le vino encima: a veces lo siente y se retuerce para otro lado.
export function squirm(b, x, y, rng) {
  if (b.s === 'pupa' || rng() > 0.35) return;
  const a = Math.atan2(b.y - y, b.x - x) + (rng() - 0.5) * 1.5; b.s = 'dive'; b.t = 22; b.tx = b.x + Math.cos(a) * 0.7; b.ty = b.y + Math.sin(a) * 0.7;
}

// Cada 20 ticks, todas: comen (lo que hay se reparte entre las que están juntas), crecen, se hacen pupa y salen moscas.
export function maggotLife(w, grid, rng, tick) {
  if (tick % EVERY) return;
  const list = grid.bugs.filter(b => b.k === 'maggot' && !b.gone && !b.aloft && b.wet != null); if (!list.length) return;
  for (const b of list) if (!b.wet && !b.home && b.s === 'crawl') rehome(w, b);
  const crowd = new Map(), at = b => (b.wet ? tileAt(grid, b.x, b.y) : b.home?.t === 'carcass' ? 'c' + b.home.e : null);
  for (const b of list) if (b.s !== 'pupa' && b.s !== 'go') { const k = at(b); if (k != null) crowd.set(k, (crowd.get(k) ?? 0) + 1); }
  for (const b of list) {
    if (tick > b.dies) { die(b, 'vejez'); continue; }
    const i = tileAt(grid, b.x, b.y), ok = b.wet ? inLake(grid, b, b.x, b.y) : !wetAt(grid, i) || !!meatOf(w, b.home);
    if (!ok && b.s !== 'pupa') { b.off = (b.off ?? 0) + 1; if (b.off > 18) { die(b, b.wet ? 'sequía' : 'ahogada'); continue; } } else b.off = 0;   // fuera de lo suyo no dura
    const cold = coldTile(grid, b.x, b.y);
    if (cold) { b.cold = (b.cold ?? 0) + EVERY / 1500; if (b.cold >= 1) { die(b, 'frío'); continue; } } else if (b.cold) b.cold = undefined;
    if (b.s === 'pupa') { if (tick >= b.up && !cold && !(b.wet && grid.weather === 'rain')) emerge(grid, rng, b, tick); continue; }   // la del agua siente las gotas y espera a que pare: con las alas blandas, una la tira al agua
    if (cold || b.s === 'go') { if (b.s === 'go') b.vf = Math.max(b.vf ?? 1, 0.3); continue; }   // (la que ya creció vive de su grasa)
    const n = crowd.get(at(b)) ?? 1;
    if (b.wet) {
      if (ok && (b.vf ?? 0.6) < 0.98 && rng() < SHARE * TILE_ROOM * Math.min(1, algaeOf(grid, grid.lakes?.[b.L]) * 3) / n && eatAlgae(grid, grid.lakes?.[b.L], ALGA)) grow(b);
      if (b.g >= 1) { b.s = 'pupa'; b.up = tick + Math.floor(PUPA_WET * (0.8 + rng() * 0.4)); }
      continue;
    }
    const c = meatOf(w, b.home), p = c && w.get(b.home.e, 'Position');
    if (c && c.meat > 0.02 && Math.hypot(p.x - b.x, p.y - b.y) < NIGH) {
      if ((b.vf ?? 0.6) < 0.98 && rng() < SHARE * meatRoom(c.meat) / n) { c.meat = Math.max(0, c.meat - MEAT); grow(b); }
      if (b.g < 1) continue;
    } else if (b.g < 0.6) {                                              // se quedó sin carne: huele otra cerca y va
      let best = null, bd = 5;
      for (const e of w.query('Carcass', 'Position')) { if (w.get(e, 'Carcass').meat <= 0.3) continue; const q = w.get(e, 'Position'), d = Math.hypot(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; best = e; } }
      if (best != null) { b.home = { t: 'carcass', e: best }; const q = w.get(best, 'Position'); b.tx = q.x; b.ty = q.y; b.tz = 0; b.t = Math.ceil(bd / 0.005); } else b.home = null;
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
  const f = newFly(b.x, b.y, tick, rng, b.wet && b.home ? { t: 'shore', L: b.L, x: b.home.x, y: b.home.y } : null, { sex: b.sex, z: 0.3 });
  if (b.mi) { f.mi = b.mi; f.mem = b.mem; f.fam = b.fam && [...b.fam]; }
  f.z = 0; if (b.wet) f.rise = true; grid.bugs.push(hatchTiny(f, tick));   // rise: parada sobre su capullito vacío, que flota: de ahí sube derecho (flies.js)
}

// ---- soltarlas, guardarlas y contarlas ----
export function releaseMaggots(grid, x, y, tick, rng = Math.random) {
  for (let k = 0; k < 6; k++) (grid.bugs ??= []).push(newMaggot(x + 0.5 + (rng() - 0.5), y + 0.5 + (rng() - 0.5) * 0.8, tick, rng, null, { wet: null }));
  return 'Soltaste larvas de mosca: en una laguna comen algas y en tierra buscan un cadáver cerca. En unos días se hacen moscas';
}
const r2 = v => Math.round(v * 100) / 100;
export const packMaggot = b => ({ g: r2(b.g), s: b.s, up: b.up, wet: b.wet, L: b.L, home: b.home?.t === 'shore' ? { t: 'shore', L: b.home.L, x: r2(b.home.x), y: r2(b.home.y) } : undefined, tx: b.tx == null ? undefined : r2(b.tx), ty: b.ty == null ? undefined : r2(b.ty) });
export function maggotText(b, tick) {
  const dd = b.up != null ? Math.max(0, b.up - tick) / DAY : 0;
  if (b.s === 'pupa') return `<strong>Pupa de mosca</strong>${b.wet ? 'flotando en el agua baja' : 'quieta en su barrilito marrón'}: ${dd < 0.15 ? 'ya está por salir la mosca' : 'adentro se está volviendo mosca'} · ${b.wet ? 'Los peces, los renacuajos y los patos se la pueden comer antes' : 'Las gallinas y las hormigas la pueden encontrar antes'}`;
  const big = `Creció ${Math.round(b.g * 100)}%`;
  if (b.wet) return `<strong>Larva de mosca</strong>${(b.off ?? 0) > 0 ? 'quedó en seco: si el agua no vuelve, se muere' : b.s === 'dive' ? '¡se retuerce para escapar de un pez!' : b.s === 'swim' ? 'nadando a los latigazos' : 'colgada de la superficie, filtrando algas'} · ${big}. Se la comen los peces, los renacuajos, los patos y las crías de libélula; la que llega, sale volando`;
  return `<strong>Larva de mosca</strong>${b.s === 'go' ? 'ya comió bastante: busca tierra seca donde hacerse pupa' : b.home?.t === 'carcass' ? 'comiendo carne con las demás' : 'se quedó sin carne: busca otro cadáver'} · ${big}. Se la comen las hormigas, las gallinas, los patos, las ranas y los ratones; la que llega, sale volando`;
}
export function maggotThought(b) {
  if (b.s === 'pupa') return 'Estoy cambiando toda. Cuando salga, voy a tener alas.';
  if ((b.off ?? 0) > 0) return b.wet ? '¡Me quedé sin agua!' : '¡Me ahogo!';
  if (b.s === 'dive') return '¡Se me viene uno encima! Me retuerzo.';
  if (b.s === 'go') return 'Ya comí bastante: busco un rincón seco para hacerme pupa.';
  if (!b.wet && b.home?.t !== 'carcass') return (b.vf ?? 1) < 0.4 ? 'Me muero de hambre y no huelo carne.' : 'Se terminó la carne: busco más.';
  return (b.vf ?? 1) < 0.4 ? 'Somos demasiadas y no alcanza la comida.' : b.wet ? 'Junto algas y respiro por la cola.' : 'Como y como: tengo que crecer.';
}

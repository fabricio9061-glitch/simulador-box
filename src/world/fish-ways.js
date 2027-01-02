// Las costumbres de cada pez: lo que lo distingue de los otros (nadar, comer, crecer y huir es igual para todos: pond-life.js).
// Así son de verdad:
// · Pez loro: raspa las algas con su pico todo el día y larga arena fina. De noche duerme adentro de un capullo de baba, y el que
//   caza de noche no lo nota. Nacen todos hembras: la más grande se vuelve macho, de colores vivos.
// · Pez globo: nada despacio, así que cuando algo lo persigue se infla y queda hecho una pelota con pinches: lo sueltan (y el que
//   lo probó no lo vuelve a intentar). El macho dibuja un círculo en la arena del fondo, durante días, para que la hembra ponga ahí.
// · Lenguado: chato, se entierra en la arena y espera quieto a que le pase cerca un pez chico. Enterrado, nadie lo ve.
// · Mero: grande y solitario, vive siempre en el mismo pedazo de costa. También nace hembra y la más grande se vuelve macho.
// · Pez sol: el macho limpia un hoyito en el agua baja, la hembra pone ahí y él cuida los huevos y a los alevines a los empujones.
// · Bagre: de noche anda y de día descansa. Busca con los bigotes lo que quedó en el fondo, también animales muertos. El macho
//   cuida la bola amarilla de huevos.
import { roeBeside } from './axolotls.js?v=919';
import { spot, seaDist, wetIn, swimTo, coastOn, layAt, FISH_SP } from './pond-life.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { FISH_ID, eats } from '../data/foodweb.js';
import { fed } from './vitals.js';

export const LORO = 6, GLOBO = 7, LENGUADO = 8, MERO = 9, SOL = 10, BAGRE = 11;
const DAY = TICKS_PER_DAY;
// Los que hacen nido: radio en casillas, días que tarda en hacerlo y días que cuida (huevos y, después, alevines).
export const NEST = {
  [GLOBO]: { r: 0.95, build: 2.2, guard: 2 },                             // cuida solo los huevos: cuando nacen, se van con la corriente
  [SOL]: { r: 0.5, build: 0.35, guard: 4 },
  [BAGRE]: { r: 0.45, build: 0.3, guard: 4 },
};
export const nests = c => c.k === 'pfish' && c.bx != null && !!NEST[c.sp];
export function guardsRoe(c, r, L) {
  if (!nests(c) || c.gone || c.L !== L.id || c.sp !== r.sp || Math.hypot(c.bx - r.x, c.by - r.y) >= 1) return false;
  const dad = r.par?.[1]?.e;
  return (dad == null || dad === c.e) && c.gd >= r.at + NEST[r.sp].guard * DAY;
}
const TURNS = new Set([LORO, MERO]);                                      // nacen hembras y la más grande cambia a macho
export const bornSex = (sp, rng) => (TURNS.has(sp) ? 'F' : rng() < 0.5 ? 'M' : 'F');
const free = c => c.s === 'swim' || c.s === 'rest' || c.s === 'eat';

// Un lugar para el nido: todo el círculo adentro del agua, y lejos de los otros nidos.
export function nestSpot(grid, L, rng, c, fish) {
  const R = NEST[c.sp].r + 0.25;
  for (let k = 0; k < 24; k++) {
    const p = spot(grid, L, rng, c.x, c.y, 4 + k * 0.2, c.sp !== GLOBO); if (!p) continue;
    const d = L.sea ? seaDist(grid, L)[Math.floor(p[1]) * grid.w + Math.floor(p[0])] : 2;
    if (d < (c.sp === GLOBO ? 2 : 1) || d > 5) continue;
    let ok = true;
    for (let a = 0; a < 12 && ok; a++) ok = wetIn(grid, L, p[0] + Math.cos(a * 0.5236) * R, p[1] + Math.sin(a * 0.5236) * R);
    if (ok && !L.sea) ok = !(grid.critterState.lily ?? []).some(l => Math.hypot(l.x - p[0], l.y - p[1]) < (l.r ?? 0) + R * 0.6);   // no abajo de los nenúfares
    if (ok && !fish.some(o => o !== c && nests(o) && Math.hypot(o.bx - p[0], o.by - p[1]) < NEST[o.sp].r + R + 0.4)) return p;
  }
  return null;
}
export function leaveNest(c) { c.bx = c.by = c.bq = c.gd = c.bs = null; if (c.s === 'dig' || c.s === 'fan' || c.s === 'shoo') { c.s = 'swim'; c.t = 0; c.prey = null; } }

// ¿Le sirve de presa? Por tamaño lo mira pond-life; acá, si su especie lo come y si lo puede encontrar.
export function preyOk(c, o) {
  if (o.coc || o.bury) return false;                                      // en su capullo, o enterrado en la arena
  const me = FISH_ID[c.sp ?? 0], it = FISH_ID[o.sp ?? 0];
  if (o.sp === GLOBO && (o.sz ?? 1) >= 0.35) return c.sp === MERO && !c.noGlobo;   // el que nunca probó uno, prueba
  return eats(me, it) || ((o.sz ?? 1) < 0.35 && eats(me, 'alevines'));
}
// Los huevos que nadie cuida se los come cualquiera que pase con hambre. true si comió.
export function eatRoe(grid, rng, c, tick, L, P) {
  if ((c.vf ?? 1) > 0.85 || (c.sz ?? 1) < 0.5 || !eats(FISH_ID[c.sp ?? 0], 'huevas')) return false;
  const r = grid.critterState.roe?.[L.id]?.find(q => q.n > 0 && Math.hypot(q.x - c.x, q.y - c.y) < 1.3);
  if (!r) { const e = roeBeside(grid, c, 1.3); if (e && rng() < 0.3) { e.n--; fed(c, 0.07); c.s = 'eat'; c.t = 25; c.ate = 'huevas'; c.fx = e.x; c.fy = e.y; c.fAt = tick; (grid.eth ??= {}).pezHuevoAjolote = (grid.eth.pezHuevoAjolote ?? 0) + 1; return true; } }   // los del ajolote, pegados en las plantas
  if (!r || rng() > 0.3 || P?.fish.some(o => (o.gd ?? 0) > tick && o !== c && Math.hypot(o.x - r.x, o.y - r.y) < 1.2)) return false;
  r.n--; fed(c, 0.07); c.s = 'eat'; c.t = 25; c.ate = 'huevas'; c.fx = r.x; c.fy = r.y; c.fAt = tick;
  return true;
}
// A dónde va cuando pasea: el mero vuelve a su lugar. null = a donde quiera.
export function roam(grid, L, c, rng) {
  if (c.sp !== MERO) return null;
  if (c.homx == null) { c.homx = c.x; c.homy = c.y; }
  return Math.hypot(c.x - c.homx, c.y - c.homy) > 3.5 ? spot(grid, L, rng, c.homx, c.homy, 1.5, false) : null;
}

// En cada paso, antes de lo que hacen todos. true si se ocupó.
export function fishWays(grid, rng, c, tick, L, P, night) {
  if (c.s === 'jump' || c.s === 'flop') return false;
  const beat = (tick + (c.e ?? 0)) % 10 === 0;
  if ((c.ku ?? 0) > tick && c.s === 'swim' && beat && Math.hypot(c.x - c.kx, c.y - c.ky) > 0.7) {   // recién nacido de un nido: todos juntos, al lado del padre
    c.tx = c.kx + (rng() - 0.5) * 0.9; c.ty = c.ky + (rng() - 0.5) * 0.7; c.t = 60;
  }
  switch (c.sp) {
    case LORO:
      if (c.coc && (c.s !== 'rest' || !night)) c.coc = 0;
      else if (!c.coc && c.s === 'rest' && night && c.want === 'Sleep') c.coc = 1;
      if (c.s === 'eat' && c.t === 1 && c.ate == null && (c.sz ?? 1) > 0.5 && rng() < 0.4) c.sand = tick + 70;   // la arena que larga, ya molida
      break;
    case GLOBO: if (puff(grid, rng, c, tick, L, P, beat)) return true; break;
    case LENGUADO:
      if (c.bury && c.s !== 'rest') c.bury = 0;
      else if (!c.bury && c.s === 'rest') c.bury = 1;
      if (c.bury && beat && (c.vf ?? 1) < 0.85 && P) {                     // algo pasó cerca: sale de la arena de golpe
        const o = P.fish.find(o => o !== c && !o.gone && (o.sz ?? 1) * FISH_SP[o.sp].len * 1.6 < FISH_SP[c.sp].len * (c.sz ?? 1) && Math.hypot(o.x - c.x, o.y - c.y) < 1.4 && preyOk(c, o));
        if (o) { c.bury = 0; c.s = 'chase'; c.prey = o; c.t = 60; c.want = 'Hunt'; return true; }
      }
      break;
    case MERO:
      if (beat && c.s === 'swim' && P) {                                   // no se aguantan: el más chico se va
        const o = P.fish.find(o => o !== c && o.sp === MERO && !o.gone && (o.sz ?? 1) < (c.sz ?? 1) && (o.sz ?? 1) > 0.5 && o.s === 'swim' && Math.hypot(o.x - c.x, o.y - c.y) < 1.3);
        if (o) flee(o, c, rng);
      }
      break;
  }
  if (c.s === 'court') return court(grid, rng, c, tick, L, P);
  return nests(c) ? nestStep(grid, rng, c, tick, L, P, night, beat) : false;
}
const flee = (o, c, rng, d = 1.6) => { const a = Math.atan2(o.y - c.y, o.x - c.x) + (rng() - 0.5) * 0.6; o.s = 'flee'; o.prey = null; o.t = 45; o.tx = o.x + Math.cos(a) * d; o.ty = o.y + Math.sin(a) * d; };

// El globo se infla cuando lo persiguen o le pasa un tiburón al lado: queda flotando, casi sin poder nadar.
function puff(grid, rng, c, tick, L, P, beat) {
  if ((c.puff ?? 0) > tick) { coastOn(grid, L, c); return true; }
  if (!P || (tick + (c.e ?? 0)) % 4) return false;
  const h = P.hunted?.get(c), near = h && h.s === 'chase' && Math.hypot(h.x - c.x, h.y - c.y) < 0.9;
  if (!near && !(beat && P.sharks?.some(s => !s.gone && Math.hypot(s.x - c.x, s.y - c.y) < 1.8))) return false;
  c.puff = tick + 260 + Math.floor(rng() * 160); c.s = 'swim'; c.t = 0; c.tx = c.x; c.ty = c.y;
  if (near) { h.prey = null; h.noGlobo = 1; h.s = 'swim'; h.t = 40; }      // lo suelta, y aprende
  return true;
}

// La hembra que va al nido: pone ahí, sobre el fondo, y se va. Los cuida el macho.
function court(grid, rng, c, tick, L, P) {
  const m = P?.fish.find(o => o.e === c.hm && !o.gone && nests(o));
  if (!m || --c.t <= 0) { c.hm = null; c.s = 'swim'; c.t = 0; return false; }
  if (!swimTo(grid, L, c, m.bx, m.by, 0.028) && Math.hypot(m.bx - c.x, m.by - c.y) > 0.3) return true;
  c.hm = null; c.s = 'swim'; c.t = 60;
  if (layAt(grid, rng, L, c, m, m.bx, m.by, tick)) { m.gd = tick + NEST[m.sp].guard * DAY; flee(c, m, rng, 2); }
  return true;
}

function nestStep(grid, rng, c, tick, L, P, night, beat) {
  if (!wetIn(grid, L, c.bx, c.by)) { leaveNest(c); return false; }
  const N = NEST[c.sp], out = Math.hypot(c.x - c.bx, c.y - c.by);
  if (c.s === 'shoo') {                                                    // echa al que se arrimó
    const o = c.prey;
    if (!o || o.gone || --c.t <= 0 || out > N.r + 2) { c.prey = null; c.s = 'swim'; c.t = 0; return false; }
    if (swimTo(grid, L, c, o.x, o.y, 0.05, true) || Math.hypot(o.x - c.x, o.y - c.y) < 0.4) { flee(o, c, rng); c.prey = null; c.s = 'swim'; c.t = 0; }
    return true;
  }
  const guard = (c.gd ?? 0) > tick;
  if (c.gd && !guard) {
    // El globo termina la guardia a los dos días. El recuento diario puede hacerlos nacer unas horas después.
    for (const r of grid.critterState.roe?.[L.id] ?? []) if (guardsRoe(c, r, L)) r.tended = true;
    leaveNest(c); return false;
  }
  if (!free(c) && c.s !== 'dig' && c.s !== 'fan') return false;
  if (guard) {
    if (beat && P) {
      const big = FISH_SP[c.sp].len * (c.sz ?? 1);
      const o = P.fish.find(o => o !== c && !o.gone && o.s !== 'flee' && o.s !== 'court' && (o.sz ?? 1) > 0.4 && FISH_SP[o.sp].len * (o.sz ?? 1) < big * 2.2 && Math.hypot(o.x - c.bx, o.y - c.by) < N.r + 0.7);
      if (o) { c.s = 'shoo'; c.prey = o; c.t = 60; return true; }
    }
    if (out < N.r + 0.1 || c.s === 'fan') {                                 // encima de los huevos, abanicándolos con las aletas
      if (c.s !== 'fan') { c.s = 'fan'; c.t = 40 + Math.floor(rng() * 60); const a = rng() * 6.283; c.tx = c.bx + Math.cos(a) * N.r * 0.5; c.ty = c.by + Math.sin(a) * N.r * 0.4; }
      swimTo(grid, L, c, c.tx, c.ty, 0.006);
      if (--c.t <= 0) { c.s = 'swim'; c.t = 0; if ((c.vf ?? 1) < 0.35 && rng() < 0.5) return false; }   // con mucha hambre, sale un rato a comer
      return true;
    }
    if ((c.vf ?? 1) < 0.35 && out < 3) return false;
    swimTo(grid, L, c, c.bx, c.by, 0.03); c.s = 'swim';
    return true;
  }
  // Todavía sin huevos: lo hace, y cuando está listo espera a una hembra.
  if ((night && c.sp !== BAGRE) || ((c.vf ?? 1) < 0.4 && c.s !== 'dig')) { if (c.s === 'dig') { c.s = 'swim'; c.t = 0; } return false; }
  if (c.bq < 1) {
    if (c.s !== 'dig') { if (rng() > 0.02) return false; c.s = 'dig'; c.t = 300 + Math.floor(rng() * 300); c.di = Math.floor(rng() * 16); }
    c.bq = Math.min(1, c.bq + 1.6 / (N.build * DAY));                       // (descansa y come entre medio)
    const a = c.di * 2.42, r = (c.sp === GLOBO ? (c.dn ? 1 : 0.35) : 0.5) * N.r;   // el globo va del borde al centro, abriendo surcos; los otros barren dando vueltas
    if (swimTo(grid, L, c, c.bx + Math.cos(a) * r, c.by + Math.sin(a) * r * 0.9, 0.02)) { c.dn = c.dn ? 0 : 1; if (!c.dn) c.di++; c.dust = tick + 25; }
    if (--c.t <= 0 || (c.vf ?? 1) < 0.3) { c.s = 'swim'; c.t = 0; }
    if (c.bq >= 1) c.bs = tick;
    return true;
  }
  if (tick - (c.bs ?? tick) > 4 * DAY) { leaveNest(c); c.laid = tick; return false; }   // no vino nadie
  if (beat && P && rng() < 0.05 && !P.fish.some(o => o.hm === c.e && o.s === 'court')) {
    let f = null, bd = 40;
    for (const o of P.fish) if (o.sp === c.sp && o.sex === 'F' && !o.gone && free(o) && (o.sz ?? 1) >= 0.8 && (o.vf ?? 0.6) > 0.35 && (o.eggAt ?? 0) <= tick) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; f = o; } }
    if (f) { f.hm = c.e; f.s = 'court'; f.t = 2600; f.coc = 0; }
  }
  if (out > 1.6 && free(c) && beat) { c.s = 'swim'; c.tx = c.bx + (rng() - 0.5); c.ty = c.by + (rng() - 0.5); c.t = 200; }
  return false;
}
// Una vez por día: si no queda ningún macho grande, la hembra más grande cambia.
export function turnMale(fish) {
  for (const sp of TURNS) {
    const big = fish.filter(c => c.sp === sp && !c.gone && (c.sz ?? 1) >= 0.8), m = big.filter(c => c.sex === 'M').length;
    if (big.length < 2 || m >= Math.max(1, Math.round(big.length / 6))) continue;
    const f = big.filter(c => c.sex === 'F' && c.sz >= 0.95).sort((a, b) => hash(b.e ?? 0, 9, 3) + (b.age ?? 0) / DAY - hash(a.e ?? 0, 9, 3) - (a.age ?? 0) / DAY)[0];
    if (f) { f.sex = 'M'; f.was = 'F'; }
  }
}
// Para la ficha: lo suyo, en este momento. null si está haciendo lo de cualquier pez.
export function waysText(c, tick) {
  if (c.s === 'court') return 'yendo al nido de un macho a poner sus huevos';
  if ((c.puff ?? 0) > tick) return '¡inflado como una pelota! Así nadie se lo traga';
  if (c.coc) return 'durmiendo adentro de su capullo de baba: así no lo encuentran';
  if (c.bury) return 'enterrado en la arena, quieto, esperando que pase algo';
  if (c.s === 'shoo') return '¡echando a uno que se acercó a su nido!';
  if (nests(c)) {
    if ((c.gd ?? 0) > tick) return c.s === 'fan' ? 'abanicando los huevos de su nido con las aletas' : 'cuidando su nido';
    if (c.s === 'dig') return c.sp === GLOBO ? 'dibujando su círculo en la arena del fondo' : 'limpiando el fondo para hacer su nido';
    if (c.bq >= 1 && c.s === 'swim') return 'al lado de su nido, esperando a una hembra';
  }
  return null;
}
export const aboutWays = c => ({
  [LORO]: 'Raspa las algas con su pico y larga arena fina. De noche se hace un capullo de baba para dormir. Nacen todos hembras: la más grande se vuelve macho y cambia de color. Se lo comen el tiburón, el mero y la foca',
  [GLOBO]: 'Nada despacio: si algo lo persigue, se infla y lo sueltan. El macho dibuja un círculo en la arena para que la hembra ponga ahí y cuida los huevos. Solo el tiburón se anima a comerlo',
  [LENGUADO]: 'Es chato y se entierra en la arena, con los dos ojos para arriba. Se lo comen el tiburón, el mero y la foca',
  [MERO]: 'Vive solo, siempre en el mismo pedazo de costa. Nace hembra; la más grande se vuelve macho. Se lo comen el tiburón y las personas',
  [SOL]: 'El macho limpia un hoyito en el agua baja, la hembra pone ahí y él cuida los huevos y a los alevines. Se lo comen la trucha, la garza, el águila y el cocodrilo',
  [BAGRE]: 'De día descansa y de noche busca comida con los bigotes. El macho cuida los huevos hasta que los alevines nadan solos. Se lo comen el cocodrilo, el águila y las personas',
}[c.sp] ?? null);

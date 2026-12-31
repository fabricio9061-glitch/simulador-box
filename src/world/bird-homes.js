// Nidos de aves que quien juega pone y saca desde Terreno (nature-small.js).
// · El de ramas aparece vacío en un árbol (grid.bareNests: { i, at, by, no }). Los de verdad se aprovechan: el búho no arma nido, usa el que dejó otra ave; la garza
//   vuelve a uno viejo y lo arregla, y el águila tiene varios en su zona y va cambiando (journals en sora.unm.edu, Journal of Raptor Research). Acá, el ave que pasa
//   cerca lo ve y decide según lo que tiene y cómo es: la que no tiene casa casi siempre se queda. Si nadie lo usa en un año, el viento lo deshace.
// · El de barro es uno más de los de golondrina (swallowNests): el primero que busca nido se queda con el que está libre.
// · Sacar: se va el nido, no la familia. Si hay huevos o pichones, los padres los pasan a otro lugar cercano, y si no hay dónde, el nido se queda.
import { onesOf } from './kinds.js';
import { YEAR } from '../core/calendar.js?v=809';
import { TICKS_PER_DAY } from '../core/time.js';
import { branchy, strong } from './boughs.js';
import { perchOf } from './critters.js';
import { freeHome } from './critter-life.js';
import { cliffPerch } from './vultures.js';
import { swNests, mudSpot, nestSpot } from './swallows.js';
import { atNest } from './brood.js';
import { rate } from './habitat.js';
import { mindOfC } from './critter-mind.js';

const GUESTS = ['owl', 'eagle', 'heron'], APART = { owl: 15, eagle: 42, heron: 0 }, SEES = 14;
const gap = (grid, i, j) => Math.hypot(i % grid.w - j % grid.w, ((i / grid.w) | 0) - ((j / grid.w) | 0));
const birds = (grid, k) => onesOf(grid, k).filter(c => c.k === k && !c.gone);
const touch = grid => { grid.nestV = (grid.nestV ?? 0) + 1; };             // que el dibujo se fije de nuevo (render/bird-nests.js)
const eggsIn = (c, i) => c.eggs?.n > 0 && (c.eggs.home == null || c.eggs.home === i);
const nested = c => c.k === 'heron' ? !!c.eggs || (c.young && c.nest) : !((c.k === 'owl' || c.k === 'eagle') && (c.floater || (c.young && !c.nest)));   // quién hace que se vea un nido
export const bareAt = (grid, i) => (grid.bareNests ?? []).find(n => n.i === i) ?? null;

// ---- poner ----
const taken = (grid, i) => !!bareAt(grid, i) || [...GUESTS, 'parrot', 'toucan'].some(k => birds(grid, k).some(c => c.home === i)) || (grid.hives ?? []).some(h => !h.dead && h.y * grid.w + h.x === i) || swNests(grid).some(n => !n.gone && n.on === 'tree2' && Math.floor(n.y) * grid.w + Math.floor(n.x) === i);
export const twigRoom = (grid, i) => strong(grid, i) && i >= grid.w * 3 && !grid.tree[i + grid.w] && !taken(grid, i);   // sin otro árbol justo adelante, que lo taparía
export function putTwig(grid, i, tick) { grid.bareNests = [...(grid.bareNests ?? []), { i, at: tick, by: null, no: {} }]; touch(grid); }
export function putMud(grid, w, x, y) { const s = mudSpot(grid, w, x, y); if (!s) return null; swNests(grid).push({ ...s, built: true }); return s; }

// ---- quién se lo queda ----
export function bareStep(grid, rng, tick) {
  let news = null; const l = grid.bareNests; if (!l?.length) return null;
  const keep = l.filter(n => {
    if (!strong(grid, n.i)) return false;                                  // sin árbol no hay nido
    if (GUESTS.some(k => k !== 'heron' && birds(grid, k).some(c => c.home === n.i))) return false;   // ya es de alguien: lo dibuja su dueño
    if (birds(grid, 'heron').some(c => c.home === n.i)) { n.by = 'heron'; n.at = tick; return true; }
    n.by = null; if (tick - n.at > YEAR) return false;
    const X = n.i % grid.w + 0.5, Y = ((n.i / grid.w) | 0) + 0.5;
    for (const k of GUESTS) for (const c of birds(grid, k)) {
      if (c.young || c.away || c.prey || c.preyE || Math.hypot(c.x - X, c.y - Y) > SEES || (n.no[c.e] ?? -1e9) > tick - TICKS_PER_DAY) continue;
      if (c.home >= 0 && birds(grid, k).some(o => atNest(o, c)) || c.eggs || c.mate?.eggs) continue;   // está criando
      n.no[c.e] = tick;                                                    // lo vio: hasta mañana no lo piensa de nuevo
      if (rate(k, grid.map.bio[n.i]) === 'bad' || birds(grid, k).some(o => o !== c && o !== c.mate && !o.young && !o.floater && o.home >= 0 && gap(grid, o.home, n.i) < APART[k])) continue;
      const m = mindOfC(c), none = c.floater || c.home == null || c.home < 0, want = none ? 0.9 : k === 'heron' ? 0.35 + m.curious * 0.4 : k === 'owl' ? 0.1 + m.curious * 0.4 : m.curious * 0.3;
      if (rng() > want) continue;
      for (const o of [c, c.mate]) if (o && !o.gone) { o.home = n.i; o.floater = false; o.s = 'home'; [o.tx, o.ty, o.tz] = perchOf(grid, n.i, o.sex === 'F'); }
      (grid.eth ??= {}).nidoVacio = (grid.eth.nidoVacio ?? 0) + 1; touch(grid);
      news = { owl: 'Un búho encontró un nido vacío y se lo quedó', eagle: 'Un águila encontró un nido vacío y se mudó', heron: 'Una garza encontró un nido vacío y se lo quedó' }[k];
      n.by = k; n.at = tick; return k === 'heron';
    }
    return true;
  });
  if (keep.length !== l.length) { grid.bareNests = keep; touch(grid); }
  return news;
}

// ---- sacar ----
// Los nidos que se ven: { o, at: [[x, y]] }, con y ya a su altura.
export function nestsSeen(grid) {
  const out = [], put = (o, i, perch) => { const [a, b] = [perch(grid, i), perch(grid, i, true)]; out.push({ o, at: [[(a[0] + b[0]) / 2, a[1] - a[2]]], r: 0.8 }); };
  for (const k of [...GUESTS, 'vulture']) for (const i of new Set(birds(grid, k).filter(c => c.home >= 0 && c.home != null && nested(c)).map(c => c.home))) if (k === 'vulture' || grid.tree[i]) put({ k, i }, i, k === 'vulture' ? cliffPerch : perchOf);
  for (const n of grid.bareNests ?? []) if (!out.some(q => q.o.i === n.i && q.o.k !== 'vulture')) put({ k: 'bare', i: n.i }, n.i, perchOf);
  swNests(grid).forEach((n, j) => { if (n.built && !n.gone) out.push({ o: { k: 'swallow', j }, at: [[n.x, n.y - n.z]], r: 0.6 }); });
  return out;
}
// El árbol sano más cercano donde quepa otro nido.
function nextTree(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0; let best = -1, bd = 26;
  for (let dy = -25; dy <= 25; dy++) for (let dx = -25; dx <= 25; dx++) { const d = Math.hypot(dx, dy), j = i + dy * grid.w + dx; if (d >= 1 && d < bd && grid.inside(x + dx, y + dy) && branchy(grid, j) && twigRoom(grid, j)) { bd = d; best = j; } }
  return best;
}
// Devuelve { ok, say }.
export function takeNest(grid, w, rng, { k, i, j }) {
  touch(grid);
  if (k === 'bare') { grid.bareNests = grid.bareNests.filter(n => n.i !== i); return { ok: true, say: '' }; }
  const kept = (kids, eggs, where) => kids ? `Los padres se llevaron a los pichones a ${where}: están todos bien` : eggs ? `Los padres pasaron los huevos a ${where}` : `Salieron volando sin lastimarse: hacen su nido en ${where}`;
  if (k === 'swallow') {
    const n = swNests(grid)[j], own = birds(grid, 'swallow').filter(c => c.nest === j && !c.away), kids = own.some(c => c.young && c.inNest);
    if (!own.length) { n.gone = true; n.eggs = 0; return { ok: true, say: '' }; }
    if (!kids && !n.eggs) { n.gone = true; return { ok: true, say: 'Las golondrinas salieron volando: buscan dónde hacer otro nido de barro' }; }
    const s = nestSpot(grid, w, rng, n); if (!s) return { ok: false, say: 'Hay huevos o pichones, y cerca no hay dónde hacer otro nido: queda ahí' };
    delete n.ti; Object.assign(n, s); return { ok: true, say: kept(kids, n.eggs, 'otro nido cercano') };
  }
  const own = birds(grid, k).filter(c => c.home === i), kids = own.some(c => c.young && c.nest), eggs = own.some(c => eggsIn(c, i)), to = k === 'vulture' ? freeHome(grid, rng, k, [i % grid.w, (i / grid.w) | 0]) : nextTree(grid, i);
  if (to < 0 || to === i) return { ok: false, say: 'No hay otro lugar cerca para esa familia: el nido queda ahí' };
  const perch = k === 'vulture' ? cliffPerch : perchOf;
  grid.bareNests = (grid.bareNests ?? []).filter(n => n.i !== i);
  for (const c of own) {
    if (c.eggs && eggsIn(c, i) && c.eggs.home != null) c.eggs.home = to;
    c.home = to; if (c.young && c.nest) { const [a, b] = [perch(grid, to), perch(grid, to, true)]; c.x = (a[0] + b[0]) / 2; c.y = a[1]; c.z = a[2]; continue; }
    if (['nest', 'roost', 'home'].includes(c.s) && !c.sit) { c.s = 'home'; [c.tx, c.ty, c.tz] = perch(grid, to, c.sex === 'F'); }
  }
  return { ok: true, say: kept(kids, eggs, k === 'vulture' ? 'otra repisa de la roca' : 'otro árbol') };
}
export function whyNoNest(grid, i, mud) {
  if (mud) return 'El barro se pega a algo firme: tocá el costado de una casa, un árbol grande o un peñasco de la sierra, lejos de otro nido y de un volcán';
  return !grid.tree[i] ? 'El nido de ramas va arriba de un árbol: tocá uno' : taken(grid, i) ? 'En ese árbol ya vive alguien: tocá otro' : 'Ese árbol no sirve: hace falta uno con ramas fuertes y sin otro adelante que lo tape';
}

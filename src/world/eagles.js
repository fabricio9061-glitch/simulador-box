// La vida del águila fuera de la caza: la pareja, las ramas, los huevos y los hijos. Lo que quiere sale de ai/eagle-mind.js; la caza está en critters.js (eagleStep).
import { hatch } from './hatching.js';
import { YEAR } from '../core/calendar.js?v=791';
import { TICKS_PER_DAY } from '../core/time.js';
import { perchOf, owlTree } from './critters.js';
import { raptor } from './critter-life.js';
import { rate } from './habitat.js';
import { eaglesOf, mateOf, clutchOf, suitor, clutch, fledges, goesAway, STICKS, WARM, CHILL } from '../ai/eagle-mind.js';

const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const APART = 42;                                                          // el terreno que cuida cada pareja
const gap = (grid, i, x, y) => Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y);
const touch = grid => { grid.nestV = (grid.nestV ?? 0) + 1; };

// Los huevos: mientras alguno de los dos está echado se calientan, cada uno por su cuenta; si se enfrían mucho rato, se pierden.
function eggs(grid, rng, f, tick, dt) {
  const E = f.eggs, m = mateOf(f), warm = f.sit || m?.sit && m.home === f.home;
  if (E.home !== f.home) { f.eggs = null; f.sit = undefined; return null; }
  E.w0 ??= tick - E.at; E.w1 ??= E.n > 1 ? tick - E.at : 0;                // (de una partida vieja)
  if (warm) { E.cool = Math.max(0, (E.cool ?? 0) - dt * 2); E.w0 += dt; if (E.n > 1) E.w1 += dt; } else E.cool = (E.cool ?? 0) + dt;
  if (E.cool > CHILL) { f.eggs = null; f.sit = undefined; if (m) m.sit = undefined; count(grid, 'aguilaHuevoFrio'); return null; }
  if (E.more && tick - E.at > TICKS_PER_DAY * 0.35) { E.more = 0; if ((f.vf ?? 0) > 0.5) { E.n++; E.w1 = 0; } }   // el segundo, después
  if (E.w0 < WARM) return null;
  const k = f.sib = (f.sib ?? 0) + 1;
  grid.critters.push(hatch(raptor('eagle', f.home, rng() < 0.5 ? 'M' : 'F', grid, rng, tick, { young: true, nest: true, vf: 0.85 }), tick, k)); count(grid, 'aguilaNace');
  E.w0 = E.w1 ?? 0; E.w1 = 0; E.n--; E.more = 0;
  if (E.n <= 0) { f.eggs = null; f.sit = undefined; if (m) m.sit = undefined; }
  return k > 1 && E.n <= 0 ? null : 'Nació un aguilucho en el nido de las águilas';
}
// Cada tanto (dt pasos) mira cómo viene lo suyo. Devuelve una noticia o null.
export function eagleLifeStep(grid, rng, o, tick, env, dt) {
  if (o.young) {
    if (o.nest) { if (fledges(o, tick)) { o.nest = false; count(grid, 'aguilaVuela'); touch(grid); } return null; }
    if (!goesAway(o, tick)) return null;
    o.young = false; o.floater = true; o.looks = undefined; count(grid, 'aguilaSeVa');
    return 'El águila joven dejó el nido de sus padres: busca su propio territorio';
  }
  if (o.mate && !mateOf(o)) { o.mate = null; o.looks = tick; }
  const pal = mateOf(o);
  if (o.eggs) return eggs(grid, rng, o, tick, dt);
  if (o.sit && !clutchOf(o)) o.sit = undefined;
  if (o.floater && !pal && o.s === 'soar') settle(grid, o, tick);
  if (!pal && o.sex === 'F' && o.s !== 'eat' && env.hour > 7 && env.hour < 18) {
    const m = suitor(grid, o, tick); if (!m) return null;
    const stay = m.floater && !o.floater ? o : m, go = stay === m ? o : m;
    o.mate = m; m.mate = o; o.exE = m.e; m.exE = o.e; o.looks = undefined; o.twigs = 0; go.home = stay.home; go.floater = stay.floater; count(grid, 'aguilaPareja'); touch(grid);
    return 'Dos águilas formaron pareja y arreglan su nido';
  }
  if (pal && o.floater && pal.floater && o.sex === 'M' && o.s === 'soar' && settle(grid, o, tick)) { pal.home = o.home; pal.floater = false; }
  if (o.sex === 'F' && pal && o.s === 'nest' && pal.home === o.home && !o.floater) {
    const n = clutch(o, pal, env, (tick % YEAR) / YEAR); if (!n) return null;
    o.eggs = { n: 1, at: tick, home: o.home, w0: 0, w1: 0, cool: 0, more: n - 1 }; o.sib = 0; o.bredYear = env.year; o.twigs = 0; o.t = 1; count(grid, 'aguilaPone'); touch(grid);
    return 'El águila puso un huevo en su nido y se echó encima';
  }
  return null;
}
// La que no tiene lugar prueba el árbol que tiene debajo: que sea bueno y que no haya otra pareja cerca.
function settle(grid, o, tick) {
  const X = Math.floor(o.x), Y = Math.floor(o.y); let best = -1, bd = 7; o.looks ??= tick;
  for (const c of eaglesOf(grid)) if (c !== o && c !== o.mate && !c.young && !c.floater && gap(grid, c.home, X, Y) < APART) return false;
  const easy = tick - o.looks > 2 * TICKS_PER_DAY;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const i = (Y + dy) * grid.w + X + dx, d = Math.hypot(dx, dy); if (d >= bd || Y + dy < 3 || !grid.inside(X + dx, Y + dy) || !owlTree(grid, i)) continue;
    const r = rate('eagle', grid.map.bio[i]); if (r === 'home' || easy && r === 'ok') { bd = d; best = i; }
  }
  if (best < 0) return false;
  o.home = best; o.floater = false; count(grid, 'aguilaLugar'); touch(grid); return true;
}
// Va a cortar una rama a un árbol de por ahí.
export function fetchStick(grid, rng, o) {
  const hx = o.home % grid.w, hy = (o.home / grid.w) | 0;
  for (let k = 0; k < 40; k++) {
    const x = hx + Math.round((rng() - 0.5) * 18), y = hy + Math.round((rng() - 0.5) * 14), i = y * grid.w + x;
    if (i === o.home || y < 3 || !grid.inside(x, y) || !owlTree(grid, i)) continue;
    o.s = 'twig'; [o.tx, o.ty, o.tz] = perchOf(grid, i); return true;
  }
  return false;
}
export function stickHome(o) {                                             // la acomoda en el nido
  if (!o.twig) return; o.twig = undefined;
  const pal = mateOf(o), f = o.sex === 'F' ? o : pal; if (f) f.twigs = Math.min(STICKS, (f.twigs ?? 0) + 1);
}
// Se echa sobre los huevos; el que estaba se corre.
export function sitDown(grid, o) {
  if (o.sit || !clutchOf(o)) return; const pal = mateOf(o);
  if (pal?.sit) { pal.sit = undefined; [pal.x, pal.y, pal.z] = perchOf(grid, pal.home, pal.sex === 'F'); pal.t = 1; count(grid, 'aguilaRelevo'); }
  const a = perchOf(grid, o.home), b = perchOf(grid, o.home, true); o.sit = true; o.x = (a[0] + b[0]) / 2; o.y = a[1]; o.z = a[2];
}

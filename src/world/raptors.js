// La vida de las aves de presa fuera de la caza (águila, búho y buitre): la pareja, las ramas, los huevos y los hijos. Lo que quiere sale de ai/raptor-mind.js; la caza está en critters.js (eagleStep).
import { hatch } from './hatching.js';
import { YEAR } from '../core/calendar.js?v=881';
import { TICKS_PER_DAY } from '../core/time.js';
import { perchOf, owlTree } from './critters.js';
import { raptor } from './critter-life.js';
import { cliffPerch } from './vultures.js';
import { rate } from './habitat.js';
import { KIN, allOf, mateOf, clutchOf, suitor, clutch, fledges, goesAway } from '../ai/raptor-mind.js';
import { spoil, cracks, leaveEgg, nestId } from './egg-fate.js';

const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const DAY = TICKS_PER_DAY;
const NAME = { eagle: 'aguila', owl: 'buho', vulture: 'buitre' }, SAYS = {
  eagle: { pair: 'Dos águilas formaron pareja y arreglan su nido', lay: 'El águila puso un huevo en su nido y se echó encima', born: 'Nació un aguilucho en el nido de las águilas', off: 'El águila joven dejó el nido de sus padres: busca su propio territorio' },
  vulture: { pair: 'Dos buitres formaron pareja en el risco', lay: 'Una pareja de buitres puso su huevo en el risco: se turnan para empollarlo', born: 'Nació un pichón de buitre en el risco', off: 'Un buitre joven ya encuentra carne solo: vive por su cuenta con la colonia' },
  owl: { pair: 'Dos búhos formaron pareja: van a compartir el árbol', lay: 'Una hembra de búho puso un huevo en un nido viejo que dejó otra ave: ella empolla y el macho le trae la comida', born: 'Nació un pichón de búho en un nido viejo de ramas: los padres le traen ratones de noche', off: 'Un búho joven dejó a sus padres y salió a buscar su propio territorio' },
};
const tell = (grid, o, k) => count(grid, NAME[o.k] + k);
const seatOf = o => o.k === 'vulture' ? cliffPerch : perchOf;
const gap = (grid, i, x, y) => Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y);
const touch = grid => { grid.nestV = (grid.nestV ?? 0) + 1; };

// Los huevos: mientras alguno de los dos está echado se calientan, cada uno por su cuenta; si se enfrían mucho rato, se pierden.
function eggs(grid, rng, f, tick, dt) {
  const E = f.eggs, m = mateOf(f), K = KIN[f.k], warm = f.sit || m?.sit && m.home === f.home, off = () => { f.eggs = null; f.sit = undefined; if (m) m.sit = undefined; };
  if (E.home !== f.home) { off(); return null; }
  E.w ??= Array(E.n).fill(tick - E.at);                                    // (de una partida vieja)
  if (warm) { E.cool = Math.max(0, (E.cool ?? 0) - dt * 2); E.w = E.w.map(v => v + dt); } else { E.cool = (E.cool ?? 0) + dt; E.cc = (E.cc ?? 0) + dt; }   // cc: todo el rato que estuvieron destapados
  if (E.cool > K.chill * DAY) { for (let q = 0; q < E.w.length; q++) leaveEgg(grid, f.k, 'rot', tick, { nest: nestId(f.k, f.home), cold: 1 }); off(); tell(grid, f, 'HuevoFrio'); return null; }
  if (E.more > 0 && tick - E.at > K.gap * DAY * E.w.length && E.w[0] < K.warm * DAY * 0.8) { E.more = (f.vf ?? 0) > 0.5 ? E.more - 1 : 0; if ((f.vf ?? 0) > 0.5) E.w.push(0); }   // el que sigue, si está para ponerlo
  const W = K.warm * DAY, at = { nest: nestId(f.k, f.home) };
  if (warm && E.w.length && cracks(rng, f.k, f.sit ? f : m, dt / W * E.w.length)) { E.w.pop(); leaveEgg(grid, f.k, 'broken', tick, at); if (!E.w.length) { if (E.more > 0 && (f.vf ?? 0) > 0.5) { E.more--; E.w.push(0); } else { off(); return null; } } }
  E.n = E.w.length;
  if (E.w[0] < W) return null;
  const bad = (E.cc ?? 0) / (W + (E.cc ?? 0)), why = spoil(rng, f.k, bad);
  if (why) { leaveEgg(grid, f.k, why, tick, { ...at, ...(why === 'rot' && bad > 0.2 ? { cold: 1 } : {}) }); E.w.shift(); E.n = E.w.length; if (!E.n) off(); return null; }
  const k = f.sib = (f.sib ?? 0) + 1;
  grid.critters.push(hatch(raptor(f.k, f.home, rng() < 0.5 ? 'M' : 'F', grid, rng, tick, { young: true, nest: true, vf: 0.85 }), tick, k)); tell(grid, f, 'Nace');
  E.w.shift(); E.n = E.w.length; if (!E.n) off();
  return k > 1 ? null : SAYS[f.k].born;
}
// Cada tanto (dt pasos) mira cómo viene lo suyo. Devuelve una noticia o null.
export function raptorLifeStep(grid, rng, o, tick, env, dt) {
  if (o.young) {
    if (o.nest) { if (fledges(o, tick)) { o.nest = false; tell(grid, o, 'Vuela'); touch(grid); } return null; }
    if (!goesAway(o, tick)) return null;
    o.young = false; o.floater = true; o.looks = undefined; tell(grid, o, 'SeVa');
    return SAYS[o.k].off;
  }
  if (o.mate && !mateOf(o)) { o.mate = null; o.looks = tick; }
  const pal = mateOf(o);
  if (o.eggs) return eggs(grid, rng, o, tick, dt);
  if (o.sit && !clutchOf(o)) o.sit = undefined;
  const bird = o.k !== 'owl';
  if (o.k === 'eagle' && o.floater && !pal && o.s === 'soar') settle(grid, o, tick);
  if (!pal && o.sex === 'F' && o.s !== 'eat' && (!bird || env.hour > 7 && env.hour < 18)) {
    const m = suitor(grid, o, tick); if (!m || !bird && Math.hypot(m.x - o.x, m.y - o.y) > 9) return null;   // (la del búho, cuando ya lo fue a ver)
    const stay = m.floater && !o.floater ? o : m, go = stay === m ? o : m;
    o.mate = m; m.mate = o; o.exE = m.e; m.exE = o.e; o.looks = undefined; o.twigs = 0; go.home = stay.home; go.floater = stay.floater; tell(grid, o, 'Pareja'); touch(grid);
    return SAYS[o.k].pair;
  }
  if (o.k === 'eagle' && pal && o.floater && pal.floater && o.sex === 'M' && o.s === 'soar' && settle(grid, o, tick)) { pal.home = o.home; pal.floater = false; }
  if (o.sex === 'F' && pal && o.s === (bird ? 'nest' : 'roost') && pal.home === o.home && !o.floater) {
    const n = clutch(o, pal, env, (tick % YEAR) / YEAR); if (!n) return null;
    o.eggs = { n: 1, at: tick, home: o.home, w: [0], cool: 0, more: n - 1 }; o.sib = 0; o.bredYear = env.year; o.twigs = 0; o.t = 1; tell(grid, o, 'Pone'); touch(grid);
    return SAYS[o.k].lay;
  }
  return null;
}
// La que no tiene lugar prueba el árbol que tiene debajo: que sea bueno y que no haya otra pareja cerca.
function settle(grid, o, tick) {
  const X = Math.floor(o.x), Y = Math.floor(o.y); let best = -1, bd = 7; o.looks ??= tick;
  for (const c of allOf(grid, o.k)) if (c !== o && c !== o.mate && !c.young && !c.floater && gap(grid, c.home, X, Y) < KIN[o.k].apart) return false;
  const easy = tick - o.looks > 2 * DAY;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const i = (Y + dy) * grid.w + X + dx, d = Math.hypot(dx, dy); if (d >= bd || Y + dy < 3 || !grid.inside(X + dx, Y + dy) || !owlTree(grid, i)) continue;
    const r = rate(o.k, grid.map.bio[i]); if (r === 'home' || easy && r === 'ok') { bd = d; best = i; }
  }
  if (best < 0) return false;
  o.home = best; o.floater = false; tell(grid, o, 'Lugar'); touch(grid); return true;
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
  const pal = mateOf(o), f = o.sex === 'F' ? o : pal; if (f) f.twigs = Math.min(KIN[o.k].sticks, (f.twigs ?? 0) + 1);
}
// Se echa sobre los huevos; el que estaba se corre.
export function sitDown(grid, o) {
  if (o.sit || !clutchOf(o)) return; const pal = mateOf(o);
  if (pal?.sit) { pal.sit = undefined; [pal.x, pal.y, pal.z] = seatOf(pal)(grid, pal.home, pal.sex === 'F'); pal.t = 1; tell(grid, o, 'Relevo'); }
  if (pal && pal.s === 'nest') pal.t = 1;                                  // que se corra al borde
  const at = seatOf(o), a = at(grid, o.home), b = at(grid, o.home, true); o.sit = true; o.sitAt = grid.tickNow ?? 0; o.x = (a[0] + b[0]) / 2; o.y = a[1]; o.z = a[2];
}

// Yaguareté: el gran felino del bosque. Vive solo, cada uno en su zona. De día descansa estirado en una rama; al
// atardecer, de noche y temprano a la mañana sale a cazar: acecha despacio y salta encima de la presa. Caza monos (en el
// suelo, o dormidos en los árboles, porque trepa), ciervos, jabalíes, conejos y tortugas que salen a la playa. Lo que deja
// lo aprovechan los buitres. Los monos lo ven y dan la alarma. La hembra tiene una o dos crías por año en primavera, si
// comió bien y hay un macho en la isla; las crías la siguen hasta la primavera siguiente.
import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS } from './seasons.js';
import { hash } from '../core/rng.js';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { B } from './biomes.js';
import { clamp, perchOf } from './critters.js';
import { treeAt } from './trees.js';
import { hidden } from '../ai/senses.js';

const DAY = TICKS_PER_DAY, YEAR = SEASON_DAYS * 4 * DAY;
const ODDS = { monkey: 0.3, sleeping: 0.2, turtle: 0.6, deer: 0.3, boar: 0.25, rabbit: 0.5 };
const NAME = { monkey: 'un mono', sleeping: 'un mono dormido en un árbol', turtle: 'una tortuga marina en la playa', deer: 'un ciervo', boar: 'un jabalí', rabbit: 'un conejo', carrion: 'carroña' };
const ECS_PREY = new Set(['deer', 'boar', 'rabbit']);

function move3(c, tx, ty, tz, v) {
  const dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { c.x = tx; c.y = ty; c.z = tz; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.z += dz / d * v;
  if (Math.abs(dx) > 0.01) c.face = dx > 0 ? 1 : -1;
  return false;
}
function say(grid, key, tick, wait, x, y, text, color = '#f6d890') {
  const cs = grid.critterState, at = cs.said[key] ?? -1e9;
  if (tick < at) return;
  cs.said[key] = tick + wait;
  floatText(x, y, text, color);
}
const catTree = (grid, i) => !!grid.tree[i] && !grid.fire?.[i] && treeAt(grid, i)?.[0] !== 'palm';
function treeNear(grid, rng, x, y, r) {
  for (let k = 0; k < 30; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r);
    if (ty >= 3 && grid.inside(tx, ty) && catTree(grid, ty * grid.w + tx)) return ty * grid.w + tx;
  }
  return -1;
}
export const jaguarRoom = grid => { let n = 0; const { bio } = grid.map; for (let i = 0; i < bio.length; i += 7) if (bio[i] === B.forest && grid.tree[i]) n++; return clamp(Math.floor(n * 7 / 700), 0, 4); };
export function newJaguar(rng, x, y, extra = {}) {
  return { k: 'jaguar', x, y, z: 0, s: 'walk', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex: rng() < 0.5 ? 'M' : 'F', tx: x, ty: y, tz: 0, hx: x, hy: y, ...extra };
}

// ¿Qué hay para cazar cerca? (lo más cercano, entre monos, tortugas en la playa y animales del monte)
function findPrey(w, grid, o, tick, env) {
  let best = null, bd = (o.vf ?? 1) < 0.4 ? 30 : 16;                  // con mucha hambre busca más lejos
  for (const c of grid.critters) {
    if (c.gone || c.mom) continue;
    let kind = null;
    if (c.k === 'monkey') kind = c.z < 0.3 ? 'monkey' : c.s === 'sleep' ? 'sleeping' : null;
    else if (c.k === 'turtle' && !c.young && (c.s === 'crawl' || c.s === 'dig' || c.s === 'back')) kind = 'turtle';
    if (!kind) continue;
    const d = Math.hypot(c.x - o.x, c.y - o.y) * (c.k === 'monkey' ? 1.35 : 1);   // los monos son difíciles: prefiere otra cosa
    if (d < bd) { bd = d; best = { c, kind }; }
  }
  if (w) for (const e of w.query('Species', 'Position', 'Health')) {
    const id = w.get(e, 'Species').id;
    if (!ECS_PREY.has(id) || w.has(e, 'Livestock') || w.has(e, 'Carcass') || w.get(e, 'Brain')?.inDen || hidden(w, e, tick)) continue;
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d < bd * 0.9) { bd = d; best = { e, kind: id }; }                // prefiere la carne grande si está igual de cerca
  }
  if (w && (o.vf ?? 1) < 0.45) for (const e of w.query('Carcass', 'Position')) {   // con hambre no le hace asco a la carroña
    if (w.get(e, 'Carcass').meat <= 4) continue;
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y) * 0.8;
    if (d < bd) { bd = d; best = { e, kind: 'carrion' }; }
  }
  return best;
}
const preyPos = (w, p) => p.c ? [p.c.x, p.c.y, p.c.z] : (() => { const q = w?.get(p.e, 'Position'); return q ? [q.x, q.y, 0] : null; })();
const preyGone = (w, p) => p.c ? p.c.gone : p.kind === 'carrion' ? !w?.has(p.e, 'Carcass') || w.get(p.e, 'Carcass').meat <= 1 : !w?.has(p.e, 'Health') || w.has(p.e, 'Carcass');

export function jaguarStep(w, grid, rng, o, tick, env) {
  if (o.young && o.mom) {                                                // la cría sigue a la madre a todos lados
    const m = o.mom;
    if (m.gone) { o.mom = null; if (tick - (o.born ?? tick) < YEAR * 0.5) { o.gone = true; return; } o.young = false; }
    else { const k = hash(Math.floor(o.ph * 100), 1, 2) < 0.5 ? 0.7 : -0.5; move3(o, m.x - (m.face ?? 1) * k, m.y + 0.15, m.z, 0.1); o.s = m.s === 'rest' || m.s === 'eat' ? m.s : 'walk'; if (m.s === 'eat') fed(o, 0.004); return; }
  }
  const active = env.hour >= 17 || env.hour < 8 || (o.vf ?? 1) < 0.3;   // con mucha hambre caza también de día
  switch (o.s) {
    case 'eat':
      if (--o.t > 0) return;
      if (o.meal != null) { const c = w?.get(o.meal, 'Carcass'); if (c) c.meat = Math.max(0, c.meat - 8); o.meal = null; }   // lo que sobra queda para los buitres
      o.s = 'walk'; o.t = 0; return;
    case 'rest':                                                         // estirado en una rama
      if (active && --o.t <= 0) { o.s = 'down'; o.tx = o.x + (rng() - 0.5); o.ty = o.y + 0.4; o.tz = 0; }
      return;
    case 'climb': if (move3(o, o.tx, o.ty, o.tz, 0.05)) { o.s = 'rest'; o.t = 200 + Math.floor(rng() * 300); } return;
    case 'down': if (move3(o, o.tx, o.ty, 0, 0.05)) { o.s = 'walk'; o.t = 0; } return;
    case 'stalk': case 'pounce': {
      const p = o.prey;
      if (!p || preyGone(w, p)) { o.prey = null; o.s = 'walk'; o.t = 0; return; }
      const pos = preyPos(w, p); if (!pos) { o.prey = null; o.s = 'walk'; return; }
      const d = Math.hypot(pos[0] - o.x, pos[1] - o.y);
      if (o.s === 'stalk') {
        if (d > 18 || --o.t <= 0) { o.prey = null; o.s = 'walk'; o.t = 0; return; }   // se le alejó
        if (p.kind === 'carrion' && d < 1) {                              // carroña: come lo que encontró
          const cc = w.get(p.e, 'Carcass'); cc.meat = Math.max(0, cc.meat - 10); fed(o, 0.6); o.ate = 'carrion'; o.prey = null; o.s = 'eat'; o.t = 300; return;
        }
        if (d < 2.2 && p.kind !== 'carrion') { o.s = 'pounce'; o.t = 60; return; }
        const nx = o.x + (pos[0] - o.x) / (d || 1) * 0.5, ny = o.y + (pos[1] - o.y) / (d || 1) * 0.5;
        if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { o.prey = null; o.s = 'walk'; o.t = 0; return; }
        move3(o, pos[0], pos[1], 0, p.kind === 'carrion' ? 0.04 : 0.016);                              // se acerca agachado, despacio
        return;
      }
      if (!move3(o, pos[0], pos[1], pos[2], p.kind === 'sleeping' ? 0.06 : 0.1) && --o.t > 0) return;
      o.prey = null;
      if (rng() < ODDS[p.kind]) {
        if (p.c) { p.c.gone = true; burst(o.x, o.y, 'dust'); o.s = 'eat'; o.t = 300; }
        else { const h = w.get(p.e, 'Health'); h.hp = 0; h.cause = 'yaguareté'; o.meal = p.e; o.s = 'eat'; o.t = 450; }
        (grid.jagKills ??= {})[p.kind] = (grid.jagKills[p.kind] ?? 0) + 1;
        o.z = 0; fed(o, p.kind === 'rabbit' ? 0.5 : 0.95); o.ate = p.kind;
        say(grid, 'jaguar', tick, 900, o.x, o.y - 1.2, `¡El yaguareté cazó ${NAME[p.kind]}!`, '#ffd890');
      } else {                                                           // se le escapó
        o.s = o.z > 0.3 ? 'down' : 'walk'; o.tx = o.x; o.ty = o.y + 0.3; o.tz = 0; o.t = 80;
      }
      return;
    }
  }
  // caminando por su zona
  if (!active) {                                                         // de día, a una rama a descansar
    const t = treeNear(grid, rng, o.x, o.y, 4);
    if (t >= 0) { const [x, y, z] = perchOf(grid, t); o.s = 'climb'; o.tx = x; o.ty = y; o.tz = z * 0.55; return; }
  }
  if ((o.vf ?? 1) < 0.7 && active && (tick + Math.floor(o.ph * 10)) % 30 === 0) {
    const p = findPrey(w, grid, o, tick, env);
    if (p) { o.prey = p; o.s = 'stalk'; o.t = 900; return; }
  }
  if (move3(o, o.tx, o.ty, 0, 0.02) || --o.t <= 0) {
    for (let k = 0; k < 10; k++) {                                       // recorre su zona (no se aleja de su centro)
      const far = (o.vf ?? 1) < 0.35, r = far ? 90 : 30;                 // con hambre se muda a buscar otra zona con presas
      const x = Math.floor(o.hx + (rng() - 0.5) * r), y = Math.floor(o.hy + (rng() - 0.5) * r);
      if (grid.inside(x, y) && grid.terrainPassable(x, y)) { o.tx = x + 0.5; o.ty = y + 0.6; if (far) { o.hx = o.tx; o.hy = o.ty; } break; }
    }
    o.t = 300 + Math.floor(rng() * 300);
  }
  const nx = o.x + Math.sign(o.tx - o.x) * 0.6, ny = o.y + Math.sign(o.ty - o.y) * 0.6;
  if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { o.tx = o.x; o.ty = o.y; o.t = 0; }
}

// Una vez por día: crías, independencia, vejez.
export function jaguarDay(w, grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'jaguar' && !c.gone);
  if (!all.length) return null;
  const { season, sd } = env;
  let news = null;
  if (season === 0 && sd === 0) for (const c of all) if (c.young && c.mom && tick - (c.born ?? tick) > YEAR * 0.8) {
    c.mom = null; c.young = false; c.s = 'walk'; c.t = 0; c.z = 0;
    const far = all.filter(o => !o.young && o !== c);
    c.hx = c.x + (rng() - 0.5) * 50; c.hy = c.y + (rng() - 0.5) * 50;     // se va a buscar su propia zona
    if (far.length) news ??= 'El cachorro de yaguareté ya es grande: dejó a su madre y se fue a buscar su propia zona';
  }
  if (season === 0 && sd === 3) for (const f of all) {
    if (f.sex !== 'F' || f.young || f.bredYear === env.year || tick - (f.born ?? 0) < YEAR * 2) continue;
    f.bredYear = env.year;
    const adults = all.filter(c => !c.young).length;
    if ((f.vf ?? 0.6) < 0.45 || all.some(c => c.mom === f) || !all.some(m => m.sex === 'M' && !m.young) || adults >= jaguarRoom(grid) + 1) continue;
    const n = rng() < 0.4 ? 2 : 1;
    for (let k = 0; k < n; k++) list.push(newJaguar(rng, f.x - 0.6, f.y + 0.2, { young: true, mom: f, born: tick, vf: 0.8, hx: f.hx, hy: f.hy }));
    news ??= n === 2 ? 'Nacieron dos cachorros de yaguareté: siguen a su madre a todos lados' : 'Nació un cachorro de yaguareté: sigue a su madre a todos lados';
  }
  for (const c of all) if (!c.young && c.born != null && tick - c.born > YEAR * (10 + hash(Math.floor(c.ph * 1000), 6, 9) * 3)) { c.gone = true; c.old = true; news ??= 'Murió de viejo un yaguareté'; }
  return news;
}

// El mundo arranca con una pareja si hay bosque grande (también en partidas viejas).
export function initJaguars(grid, rng, list, tick, env, cs) {
  if (jaguarRoom(grid) < 2) return;
  const pts = []; const { bio } = grid.map;
  for (let k = 0; k < 3000 && pts.length < 80; k++) { const i = Math.floor(rng() * bio.length); if (bio[i] === B.forest && grid.terrainPassable(i % grid.w, (i / grid.w) | 0)) pts.push(i); }
  if (pts.length < 2) return;
  const a = pts[0], b = pts.reduce((best, i) => Math.hypot(i % grid.w - a % grid.w, ((i / grid.w) | 0) - ((a / grid.w) | 0)) > Math.hypot(best % grid.w - a % grid.w, ((best / grid.w) | 0) - ((a / grid.w) | 0)) ? i : best, pts[1]);
  for (const [i, sex] of [[a, 'M'], [b, 'F']]) {
    const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.6;
    list.push(newJaguar(rng, x, y, { sex, born: tick - Math.floor((3 + rng() * 4) * YEAR) }));
  }
}

export function jaguarInfo(grid, c) {
  if (c.young) return `<strong>Cachorro de yaguareté</strong>${c.mom ? 'siguiendo a su madre' : 'solo'} · Aprende a cazar mirando a su madre; a la primavera siguiente se va a buscar su propia zona`;
  const doing = { rest: 'descansando estirado en una rama', climb: 'trepando a un árbol', down: 'bajando del árbol', walk: 'recorriendo su zona, en silencio', stalk: '¡acechando una presa, agachado!', pounce: '¡saltando sobre la presa!', eat: 'comiendo lo que cazó' }[c.s] ?? 'en el bosque';
  const ATE = { monkey: 'un mono', sleeping: 'un mono', turtle: 'una tortuga', deer: 'un ciervo', boar: 'un jabalí', rabbit: 'un conejo', carrion: 'los restos de un animal muerto' };
  return `<strong>Yaguareté</strong>${c.s === 'eat' && c.ate ? `comiéndose ${ATE[c.ate]}` : doing} · El gran felino del bosque: vive solo y caza al atardecer y de noche. Come monos (trepa a buscarlos dormidos), ciervos, jabalíes, conejos y tortugas que salen a la playa. Lo que deja lo aprovechan los buitres`;
}

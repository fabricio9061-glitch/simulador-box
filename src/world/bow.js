// Lo que se hace con cuerda y piedra: cuchillo, cuerda, arco, flechas y red de pesca. Todo sale de lo que ya hay en el mundo.
// · Knife { uses }: con filo se saca el cuero entero (sin cuchillo se rompe un pedazo), queda menos carne en el hueso y se carnea más rápido.
// · Cuerda: de algodón hilado, de tiras de cuero o, si no hay otra cosa, de corteza trenzada. Sirve para el arco y para la red.
// · Bow { uses, arrows }: se tira desde lejos, antes de que la presa se dé cuenta, y también para espantar un lobo sin acercarse.
//   Las flechas vuelan de verdad (grid.arrows). La que erra queda clavada en el suelo: quien pasa con un arco la levanta, o se pierde.
// · Rod { uses }: caña de pescar, un palo largo y un hilo (la misma cuerda). Sin caña ni red no se pesca, ni en la orilla ni en barco.
//   Se hace en el almacén; si no hay ninguna, el que quiere pescar se la hace con una rama y corteza (villager-jobs.js, getTackle).
// · Net { uses }: en la orilla saca el doble de peces que la caña.
import { countOf, take } from '../entities/inventory.js';
import { floatText, burst } from '../core/fx.js';
import { tally } from './brawl.js?v=723';

export const KNIFE_USES = 25, BOW_USES = 45, NET_USES = 14, ROD_USES = 20, QUIVER = 8, RANGE = 6.2;
export const bowReady = (w, e) => { const b = w.get(e, 'Bow'); return !!b && b.uses > 0 && b.arrows > 0; };
export const hasKnife = (w, e) => (w.get(e, 'Knife')?.uses ?? 0) > 0;
// ¿Hay algo en el almacén que le vendría bien para cazar?
export function wantsGear(w, e, store) {
  const b = w.get(e, 'Bow');
  return !hasKnife(w, e) && countOf(store, 'knife') > 0 || (b ? b.arrows < 3 && countOf(store, 'arrow') > 0 : countOf(store, 'bow') > 0 && countOf(store, 'arrow') >= 3);
}
export const canShoot = (w, e, store) => bowReady(w, e) || (w.has(e, 'Bow') ? countOf(store, 'arrow') > 0 : countOf(store, 'bow') > 0 && countOf(store, 'arrow') >= 3);
export function gearUp(w, e, store) {
  if (!store) return;
  if (!hasKnife(w, e) && take(store, 'knife', 1)) w.add(e, 'Knife', { uses: KNIFE_USES });
  if (!w.has(e, 'Bow') && countOf(store, 'arrow') >= 3 && take(store, 'bow', 1)) w.add(e, 'Bow', { uses: BOW_USES, arrows: 0 });
  const b = w.get(e, 'Bow'); if (b && b.arrows < QUIVER) b.arrows += take(store, 'arrow', Math.min(QUIVER - b.arrows, countOf(store, 'arrow')));
}
// ---- con qué pescar ----
export const hasTackle = (w, e) => w.has(e, 'Rod') || w.has(e, 'Net');
// Agarra una caña (o una red) de donde haya. true si ya tiene con qué.
export function takeTackle(w, e, from) {
  if (hasTackle(w, e)) return true;
  if (from && take(from, 'rod', 1)) w.add(e, 'Rod', { uses: ROD_USES });
  else if (from && take(from, 'net', 1)) w.add(e, 'Net', { uses: NET_USES });
  return hasTackle(w, e);
}
// La red la usa quien pesca: se la lleva cuando pasa por el almacén. Y si no tiene nada, una caña.
export function takeNet(w, e, store) {
  if (w.get(e, 'Brain')?.task !== 'fisher' || !store) return;
  if (!w.has(e, 'Net') && take(store, 'net', 1)) w.add(e, 'Net', { uses: NET_USES });
  takeTackle(w, e, store);
}
export function castNet(w, e) {
  const n = w.get(e, 'Net');
  if (!n) { const r = w.get(e, 'Rod'); if (r && --r.uses <= 0) w.remove(e, 'Rod'); return 2; }   // la caña se gasta: se quiebra la punta o se corta el hilo
  if (--n.uses <= 0) w.remove(e, 'Net');
  return 4;
}
export const wearKnife = (w, e) => { const k = w.get(e, 'Knife'); if (k && --k.uses <= 0) w.remove(e, 'Knife'); };

// ---- qué hace falta fabricar ---- (desde world/workshops.js)
export const KNIVES = { knife: 'stone', bknife: 'bones', oknife: 'obsidian' }, ARROWS = { arrows: 'stone', barrows: 'bones', oarrows: 'obsidian', warrows: 'wood' };
// Una caña por pescador, y siempre una para el que se anime. Va antes que las lanzas: con hambre es lo primero que da de comer.
export function wantedRod(w, village, store, adults) {
  let rods = countOf(store, 'rod') + countOf(store, 'net'), cord = 0, fishers = 0;
  for (const e of w.query('Person', 'Home')) {
    if ((w.get(e, 'Home').village ?? 0) !== (village.id ?? 0)) continue;
    const inv = w.get(e, 'Inventory'), b = w.get(e, 'Brain'), r = b?.job?.type === 'Craft' ? b.job.recipe : null;
    if (hasTackle(w, e)) rods++;
    rods += countOf(inv, 'rod') + countOf(inv, 'net') + (r === 'rod' || r === 'net' ? 1 : 0); cord += countOf(inv, 'cord') + (/^[hb]?cord$/.test(r ?? '') ? 1 : 0);
    if (b?.task === 'fisher') fishers++;
  }
  if (rods >= Math.max(1, Math.min(fishers, Math.ceil(adults / 4)))) return null;
  const has = (k, m = 1) => countOf(store, k) >= m;
  if (has('cord') && has('wood')) return 'rod';
  if (cord || !has('wood')) return null;                                 // el hilo ya viene en camino
  return has('cotton', 2) ? 'cord' : has('hide') ? 'hcord' : has('wood', 5) ? 'bcord' : null;   // el hilo: de algodón, de cuero o de corteza trenzada
}
export function wantedGear(w, village, store, adults) {
  const n = { knife: countOf(store, 'knife'), bow: countOf(store, 'bow'), arrow: countOf(store, 'arrow'), net: countOf(store, 'net'), cord: countOf(store, 'cord') };
  let fishers = 0;
  for (const e of w.query('Person', 'Home')) {                          // lo que llevan encima, lo que traen y lo que están haciendo
    if ((w.get(e, 'Home').village ?? 0) !== (village.id ?? 0)) continue;
    if (w.has(e, 'Knife')) n.knife++; if (w.has(e, 'Bow')) { n.bow++; n.arrow += w.get(e, 'Bow').arrows; } if (w.has(e, 'Net')) n.net++;
    const inv = w.get(e, 'Inventory'), b = w.get(e, 'Brain'), r = b?.job?.type === 'Craft' ? b.job.recipe : null;
    for (const k of Object.keys(n)) n[k] += countOf(inv, k);
    if (b?.task === 'fisher') fishers++;
    if (KNIVES[r]) n.knife++; else if (r === 'bow') n.bow++; else if (r === 'net') n.net++; else if (ARROWS[r]) n.arrow += 6; else if (r === 'cord' || r === 'hcord') n.cord += 2; else if (r === 'bcord') n.cord++;
  }
  const has = (k, m = 1) => countOf(store, k) >= m, wood = has('wood', 4);
  if (!wood) return null;                                               // con poca leña, primero el campamento
  const tip = has('bones', 2) ? 'bones' : has('stone', 2) ? 'stone' : has('obsidian') ? 'obsidian' : has('wood', 8) ? 'wood' : null, of = L => Object.keys(L).find(k => L[k] === tip);
  if (n.knife < Math.max(1, Math.ceil(adults / 4)) && tip && tip !== 'wood') return of(KNIVES);
  const bows = Math.max(1, Math.ceil(adults / 5)), nets = Math.min(2, fishers);
  if (n.bow > 0 && n.arrow < n.bow * QUIVER && has('feather') && tip) return of(ARROWS);
  if (n.bow < bows && has('cord')) return 'bow';
  if (n.net < nets && n.bow > 0 && has('cord', 3)) return 'net';
  if (n.cord < (n.bow < bows ? 1 : 0) + (n.net < nets && n.bow > 0 ? 3 : 0)) { if (has('cotton', 2)) return 'cord'; if (has('hide', 2)) return 'hcord'; if (has('wood', 9)) return 'bcord'; }
  return null;
}

// ---- tirar ----
const DRAW = 10, SPEED = 0.9, STUCK = 1500;                              // DRAW: lo que tarda en tensar; SPEED: casillas por tick; STUCK: lo que dura clavada
// Tensa el arco y apunta. Si acierta se sabe al soltar; la flecha tarda en llegar (shotLands).
export function aim(ctx, e, job, x, y, hit) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover');
  m.path.length = 0; m.vx = m.vy = 0; m.run = m.sneak = false; p.face = x > p.x ? 1 : -1; p.dir = 'side';
  job.act = 'bow'; job.aimAt = tick; job.shot = { at: tick + DRAW, hit, x, y, tile: Math.floor(y) * grid.w + Math.floor(x) }; job.tile = job.shot.tile;
}
// Un paso del tiro: null mientras vuela; al llegar, true si le dio y false si no. tx, ty: dónde está el blanco ahora.
export function shotLands(ctx, e, job, tx, ty, bolts = null) {   // bolts: los virotes del ballestero (race-strike.js), que no lleva arco
  const { w, grid, tick, rng } = ctx, S = job.shot, b = bolts ?? w.get(e, 'Bow'), p = w.get(e, 'Position');
  if (tick < S.at) { S.x = tx; S.y = ty; p.face = tx > p.x ? 1 : -1; return null; }
  if (!S.land) {
    if (!b || b.arrows <= 0) { job.shot = null; job.act = null; return false; }
    b.arrows--; b.uses--; tally(grid, 'flechas');
    let x = tx, y = ty - 0.25;
    if (!S.hit) { const d = Math.hypot(tx - p.x, ty - p.y) || 1, over = 0.7 + rng() * 1.1, side = (rng() - 0.5) * 1.2; x = tx + (tx - p.x) / d * over - (ty - p.y) / d * side; y = ty + (ty - p.y) / d * over + (tx - p.x) / d * side; }
    const x0 = p.x + p.face * 0.35, y0 = p.y - 0.45, T = Math.max(2, Math.round(Math.hypot(x - x0, y - y0) / SPEED));
    (grid.arrows ??= []).push({ x0, y0, x1: x, y1: y, at: tick, T, miss: !S.hit, until: tick + T + (S.hit ? 0 : STUCK) }); if (grid.arrows.length > (grid.arena ? 400 : 60)) grid.arrows.shift();
    S.land = tick + T; floatText(p.x, p.y - 1, '¡Fsss!');
    if (b.uses <= 0 && !bolts) w.remove(e, 'Bow');                                  // se cortó la cuerda o se partió la madera
  }
  if (tick < S.land) return null;
  job.shot = null; job.act = null; if (S.hit) { burst(tx, ty - 0.2, 'dust', rng); job.stuckIn = (job.stuckIn ?? 0) + 1; }
  return S.hit;
}
// De lejos se erra más, pero mucho menos que con la lanza.
export const bowOdds = (base, d) => Math.max(0.06, Math.min(0.88, base * (1 - Math.max(0, d - 3) * 0.05)));
export const arrowDamage = rng => 34 * (0.8 + rng() * 0.4);
// Saca del cuerpo las flechas que quedaron sanas.
export function pullArrows(w, e, job, rng) {
  const b = w.get(e, 'Bow'); let n = 0; for (let k = 0; k < (job.stuckIn ?? 0); k++) if (rng() < 0.6) n++;
  job.stuckIn = 0; if (b && n) b.arrows = Math.min(QUIVER + 4, b.arrows + n);
}
export const stuckNear = (grid, tick, p, r) => { let best = null, bd = r; for (const a of grid.arrows ?? []) if (a.miss && tick > a.at + a.T && grid.passable(Math.floor(a.x1), Math.floor(a.y1))) { const d = Math.hypot(a.x1 - p.x, a.y1 - p.y); if (d < bd) { bd = d; best = a; } } return best; };
export function arrowSystem(w, grid, tick) {
  if (!grid.arrows?.length || tick % 5) return;
  grid.arrows = grid.arrows.filter(a => tick < a.until);
  for (const e of w.query('Bow', 'Position')) {                         // el que pasa al lado de una flecha clavada la levanta
    const b = w.get(e, 'Bow'); if (b.arrows >= QUIVER + 4 || w.has(e, 'Carcass')) continue;
    const a = stuckNear(grid, tick, w.get(e, 'Position'), 0.9); if (a) { b.arrows++; grid.arrows = grid.arrows.filter(x => x !== a); }
  }
}
export function gearText(w, e) {
  const k = w.get(e, 'Knife'), b = w.get(e, 'Bow'), n = w.get(e, 'Net'), r = w.get(e, 'Rod');
  return [k && `Tiene un cuchillo (${k.uses} usos)`, b && `Lleva un arco con ${b.arrows} ${b.arrows === 1 ? 'flecha' : 'flechas'}`, n && 'Pesca con una red', r && `Tiene una caña de pescar (${r.uses} usos)`].filter(Boolean);
}

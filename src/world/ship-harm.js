// El daño a la nave nodriza y a sus platillos (mothership.js): cuánto aguanta el casco, qué le hace cada golpe, cómo lo toma el piloto y cómo se cae.
// · Le pegan los rayos, las bombas y los meteoritos (tirados encima, o si explotan cerca) y las flechas de la gente (ai/jobs/mothership-jobs.js).
// · La vida está en la memoria del piloto (m.hp, en grid.naveLog, que se guarda): si se va golpeada, vuelve golpeada; en dos días la arreglan.
// · Cada piloto reacciona según su carácter. El miedoso se vuelve a la madre con pocos golpes; el valiente aguanta y va a buscar al que le tiró;
//   el cuidadoso sube y esquiva. La madre, cuando ya no aguanta, junta a los suyos y se va.
// · Sin vida, se cae: suelta a los que tenía, que bajan sanos con la luz que le queda, y explota al tocar el suelo (el golpe es de bombs.js).
//   Si cae la madre, caen con ella los platillos que tenía adentro, y los otros se van. Los aliens que manejaban saltan antes (ship-crew.js).
// · En tierra quedan los restos (grid.wrecks, se guardan): { k, n, x, y, at, sd }. Los dibuja render/mothership.js y son un obstáculo (solid.js).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { back as cameBack } from './mothership-mind.js?v=673';
import { bail, waft } from './ship-crew.js?v=673';
import { letDown, go } from './mothership.js?v=673';
import { alive, holder } from './powers.js?v=673';

export const HULL = { madre: 100, plato: 26 }, WRECK_DAYS = { madre: 14, plato: 7 };
const BLOW = { dynamite: 16, shard: 17, bomb: 34, meteor: 42, nuke: 400 }, REACH = { dynamite: 2.4, shard: 2.6, bomb: 4.6, meteor: 4.8, nuke: 17 };
export const BOLT = 20;
const SKY = { bomb: [0, 13, 2], meteor: [10, 15, 1], shard: [9, 14, 1] };   // desde dónde viene cada uno y cómo acelera (igual que en render/blasts.js)
const HALF = { madre: [5.4, 1.9], plato: [1.35, 0.6] };
export const out = C => C.s !== 'dock' && C.s !== 'fall' && C.z < 14;    // se la ve en el aire y se le puede pegar
export const left = C => Math.max(0, C.m.hp / HULL[C.kind]);             // de 0 a 1

// Al llegar: lo que alcanzaron a arreglar desde la última vez. La que se había caído es otra, nueva, y trae a otro piloto: el de antes se quedó acá.
export function repaired(m, kind, tick) {
  const max = HULL[kind]; if (!(m.hp > 0)) { if (m.hp != null) { m.falls = (m.falls ?? 0) + 1; m.bold = Math.random(); m.curious = 0.35 + Math.random() * 0.65; m.careful = Math.random(); } m.hp = max; }
  m.hp = Math.min(max, m.hp + max * Math.max(0, tick - (m.hurtAt ?? 0)) / (2 * TPD)); m.hurtAt = tick;
}

// Un golpe. by: { e } si fue una persona. Devuelve true si la tiró.
export function harm(w, grid, C, dmg, tick, by = null) {
  const N = grid.nave, m = C.m; if (!N || !(dmg > 0) || C.s === 'fall' || C.s === 'dock' || C.z > 16) return false;
  m.hp -= dmg; m.hurtAt = tick; C.shake = tick + Math.round(Math.min(30, 4 + dmg));
  if (m.hp <= 0) { fall(w, grid, C, tick, by); return true; }
  const big = C.kind === 'madre', nerve = 0.22 + 0.5 * (1 - m.bold);     // con cuánto casco se asusta
  if (left(C) < nerve) { if (big) { if (!N.lost) free(w, grid, C, tick); N.lost ||= tick; } else if (!C.scared) { C.scared = true; free(w, grid, C, tick); if (C.s !== 'leave') go(C, 'seek'); } return false; }
  if (m.careful > 0.5) C.dodge = tick + 220;                              // sube y no se queda quieto
  if (!big && by?.e != null && m.bold > 0.55 && !C.who && C.s === 'seek' && !N.know.get(by.e)?.done && !N.crafts.some(c => c.who?.e === by.e)) { C.who = { e: by.e }; C.t = 0; C.angry = tick + 420; }   // ¿quién fue? lo va a buscar
  return false;
}
// Suelta al que tiene, y ese se acuerda. true si tenía a alguien.
// La madre suelta también a los que ya tenía en la bodega.
export function free(w, grid, C, tick) {
  let n = 0; const N = grid.nave;
  if (C.kind === 'madre' && N) for (const q of N.aboard.splice(0)) { q.z = C.z; if (free(w, grid, q, tick)) n++; }
  const o = C.who; if (letDown(w, C)) { cameBack(w, grid, o, false, tick, true); n++; }
  return n;
}

// ---- lo que explota ----
// Antes de que las bombas lleguen al suelo: si cruzan el casco, o si se las tiraron encima (f.on), explotan ahí arriba.
export function catchBombs(w, grid, rng, tick) {
  const N = grid.nave, list = grid.falling;
  if (list?.length) grid.falling = list.filter(f => {
    if (!BLOW[f.k] || tick < f.born) return true;
    if (f.on) {
      let C = f.on; if (C.s === 'dock') C = N.crafts.find(c => c.kind === 'madre') ?? C;
      if (!N.crafts.includes(C) || !out(C)) { f.x = C.x; f.y = C.y; f.on = null; return true; }   // ya no está: sigue de largo hasta el suelo
      f.on = C; f.x = C.x; f.y = C.y - C.z; if (tick < f.hit - 1) return true;
      burstUp(w, grid, rng, tick, C, f.k); return false;
    }
    const S = SKY[f.k]; if (!S) return true;
    const at = t => 1 - Math.max(0, Math.min(1, (t - f.born) / (f.hit - f.born))) ** S[2], k = at(tick), x = f.x + S[0] * k;
    const C = N.crafts.find(c => out(c) && S[1] * k <= c.z && S[1] * at(tick - 1) >= c.z - 0.1 && ((x - c.x) / HALF[c.kind][0]) ** 2 + ((f.y - c.y) / HALF[c.kind][1]) ** 2 < 1); if (!C) return true;
    burstUp(w, grid, rng, tick, C, f.k); return false;
  });
  // las que explotaron en el suelo, abajo o cerca: llega lo que alcanza a subir
  for (const b of N.blows ?? []) for (const C of [...N.crafts]) {
    if (!out(C) || !BLOW[b.k]) continue;
    const R = REACH[b.k] * 1.15, d = Math.hypot(Math.max(0, Math.hypot(C.x - b.x, C.y - b.y) - HALF[C.kind][0]), C.z * 0.8); if (d < R) blow(w, grid, C, BLOW[b.k] * (1 - d / R), tick);
  }
  N.blows = null;
}
function burstUp(w, grid, rng, tick, C, k) {
  (grid.blasts ??= []).push({ k, x: C.x, y: C.y - C.z, r: REACH[k] * 0.8, wet: false, air: true, t: null, seed: Math.floor(rng() * 9999) });
  for (let j = 0; j < 4; j++) burst(C.x + (rng() - 0.5) * 2, C.y - C.z, j % 2 ? 'spark' : 'bigsmoke');
  blow(w, grid, C, BLOW[k] * (0.85 + rng() * 0.3), tick);
}
function blow(w, grid, C, dmg, tick) { if (dmg > 6) free(w, grid, C, tick) && C.s !== 'leave' && C.s !== 'come' && (go(C, 'seek'), C.wait = tick + 200); harm(w, grid, C, dmg, tick); }

// ---- caerse ----
// El cuidadoso busca dónde caer sin aplastar a nadie; el otro cae donde cae.
function aim(w, grid, C, rng) {
  const R = C.kind === 'madre' ? 6.4 : 3.2, wide = C.kind === 'madre' ? 5 : 3, folk = [...w.query('Person', 'Position')].map(e => w.get(e, 'Position'));
  let best = null, bs = Infinity; const a0 = rng() * 6.283;
  for (let k = 0; k < 8; k++) {
    const x = C.x + Math.cos(a0 + k * 0.785) * R, y = C.y + Math.sin(a0 + k * 0.785) * R; if (x < 4 || y < 4 || x > grid.w - 4 || y > grid.h - 4) continue;
    let n = 0; if (C.m.careful > 0.45) { for (const p of folk) if (Math.hypot(p.x - x, p.y - y) < wide) n += 3; for (let b = -wide; b <= wide; b++) for (let a = -wide; a <= wide; a++) if (grid.inside(Math.floor(x + a), Math.floor(y + b)) && grid.blocked[Math.floor(y + b) * grid.w + Math.floor(x + a)]) n++; }
    if (n < bs) { bs = n; best = [x, y]; }
  }
  return best ?? [C.x, C.y];
}
function fall(w, grid, C, tick, by) {
  const N = grid.nave, big = C.kind === 'madre', rng = Math.random, falls = [], held = []; C.m.hp = 0;
  const drop = c => { const l = [...(c.kind === 'madre' ? N.aboard : []), c].map(q => q.who).filter(Boolean); if (free(w, grid, c, tick)) held.push(...l.filter(o => alive(w, o) && holder(w, o).aloft)); };
  drop(C);
  const start = (c, late) => { const [x, y] = aim(w, grid, c, rng), T = c.kind === 'madre' ? 60 : 28; go(c, 'fall', -late); c.vz = 0; c.vx = (x - c.x) / T; c.vy = (y - c.y) / T; c.spin = (c.vx < 0 ? -1 : 1) * (0.7 + rng() * 0.6); c.beam = 0; c.m.hp = 0; falls.push({ C: c, x, y, late }); };
  start(C, 0);
  (N.downs ??= []).push({ kind: C.kind, by: by?.e ?? null });
  if (big) {
    N.fell = true; N.leaving = true;
    for (const c of N.crafts) if (c !== C && c.s !== 'fall') { drop(c); if (c.s === 'dock') { c.x += (c.n - 2) * 1.6; start(c, 8 + c.n * 7); N.downs.push({ kind: 'plato', by: by?.e ?? null, inside: true }); } else go(c, 'leave'); }
  }
  for (const o of held) waft(w, grid, o, falls, rng);
  (N.crew ??= []).push(...bail(grid, falls, rng).map(o => ({ ...o, at: tick + o.wait })));   // los que iban adentro saltan
  for (const e of w.query('Brain', 'Position')) {                         // se viene encima: el que está abajo corre
    const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (Math.hypot(p.x - C.x, p.y - C.y) > (big ? 9 : 5) || b.inside || b.inDen) continue;
    N.know.set(e, { ...N.know.get(e), st: 'run', at: tick, why: 'cae' }); b.asleep = false; b.nextThink = tick + (e % 4);
  }
}
// Un paso de la caída. true cuando ya tocó el suelo.
export function falling(grid, C, rng, tick) {
  const big = C.kind === 'madre'; if (C.t < 0) { C.z += 0.01; return false; }
  C.vz += big ? 0.0035 : 0.008; C.z -= C.vz; C.x += C.vx; C.y += C.vy;
  if (C.t % 2 === 0) { const r = HALF[C.kind][0] * 0.7; burst(C.x + (rng() - 0.5) * 2 * r, C.y - C.z - 0.3, C.t % 4 ? 'ember' : big ? 'bigsmoke' : 'smoke'); }
  if (C.z > 0) return false;
  C.z = 0; (grid.falling ??= []).push({ k: C.kind, x: C.x, y: C.y, n: C.n, born: tick, hit: tick + 1, seed: Math.floor(rng() * 9999), heard: true });   // el choque lo resuelve bombs.js
  return true;
}
// Echa humo cuando está muy golpeada, y adentro de la madre la van arreglando.
export function mend(C, rng) {
  const k = left(C);
  if (C.s === 'dock') { C.m.hp = Math.min(HULL.plato, C.m.hp + HULL.plato / 1500); if (C.scared && k > 0.85) C.scared = false; return; }
  if (k < 0.6 && C.s !== 'come' && C.t % (k < 0.3 ? 5 : 11) === 0) burst(C.x + (rng() - 0.3) * HALF[C.kind][0], C.y - C.z - 0.3, k < 0.3 && rng() < 0.4 ? 'ember' : 'smoke');
}

// ---- los restos ----
export function leaveWreck(grid, f, tick) {
  const x = Math.floor(f.x), y = Math.floor(f.y), i = y * grid.w + x; if (!grid.inside(x, y) || !grid.terrainPassable(x, y) || grid.blocked[i] || grid.built[i] || grid.lakeWet?.[i]) return false;   // en el agua se hunde
  grid.wrecks = (grid.wrecks ?? []).filter(o => Math.hypot(o.x - f.x, o.y - f.y) > (f.k === 'madre' ? 5 : 1.6));   // lo que cae encima de otros restos los hace polvo
  grid.wrecks.push({ k: f.k, n: f.n ?? 0, x: f.x, y: f.y, at: tick, sd: f.seed ?? 1 }); grid.buildVersion++;
  return true;
}
export const wreckAge = (o, tick) => (tick - o.at) / (WRECK_DAYS[o.k] * TPD);   // de 0 (recién caída) a 1 (ya no queda nada)
export function rot(grid, tick) { if (grid.wrecks?.length && tick % 200 === 0) { const n = grid.wrecks.length; grid.wrecks = grid.wrecks.filter(o => wreckAge(o, tick) < 1); if (grid.wrecks.length !== n) grid.buildVersion++; } }
export const wreckAt = (grid, x, y) => (grid.wrecks ?? []).find(o => ((x - o.x) / (o.k === 'madre' ? 3.2 : 1.3)) ** 2 + ((y - o.y + (o.k === 'madre' ? 1 : 0.3)) / (o.k === 'madre' ? 2 : 0.8)) ** 2 < 1);

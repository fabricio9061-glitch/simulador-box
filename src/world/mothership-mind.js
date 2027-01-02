// Quién ve la nave nodriza (mothership.js) y qué hace cada uno. Como en lo que cuentan los que dicen haberla visto:
// · El nervioso, el chico y los animales asustadizos corren. El curioso se arrima a mirar, y es al que más fácil se llevan.
// · Al que está en la luz se le va la voluntad: no puede correr. Los suyos gritan y tratan de llegar.
// · El que vuelve no sabe qué le pasó: queda un rato parado, no le cierra la hora, y piensa en eso por días. Si la ve de nuevo, corre.
// Lo que sabe cada uno mientras la nave está, en grid.nave.know; que se lo llevaron queda para siempre en brain.ufo (o en c.ufo).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf, remember } from '../ai/mind.js';
import { escapePath } from '../ai/pathfinding.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { mindOfC, scared } from './critter-mind.js';
import { feel } from './feelings.js';
import { nameOf } from './family.js';
import { isAlien } from '../data/races.js?v=924';
import { bowReady, canShoot } from './bow.js?v=924';

const JUMPY = { socavon: 0.1, encono: 0.1, raigon: 0.1, amasijo: 0.1, engendro: 0.1, lobizon: 0.1, aracne: 0.15, cow: 0.35, unicorn: 0.45, sheep: 0.75, goat: 0.6, chicken: 0.8, deer: 0.85, rabbit: 0.85, mouse: 0.8, dog: 0.45, cat: 0.7, elephant: 0.35, bear: 0.3, lion: 0.35, gorilla: 0.4, sobek: 0.1, atomo: 0.1, coloso: 0.1, bigfoot: 0.6 };
const FAR = 7;                                                          // hasta dónde le tiene miedo el que corre
const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// La nave que tiene más cerca (la que está guardada adentro de la madre no cuenta).
// up: solo las que siguen volando, para tirarles.
export function nearShip(grid, x, y, up = false) {
  let best = null, bd = Infinity;
  for (const C of grid.nave?.crafts ?? []) { if (C.s === 'dock' || C.z > 12 || (C.s === 'fall' && (up || C.t < 0)) || (up && C.s === 'leave' && C.z > 8)) continue; const d = Math.max(0, Math.hypot(C.x - x, C.y - y) - (C.kind === 'madre' ? 3 : 0)); if (d < bd) { bd = d; best = C; } }
  return best && { C: best, d: bd };
}

// Cada 5 ticks: quién la ve por primera vez, y qué decide según su carácter.
export function shipMinds(w, grid, tick) {
  if (tick % 5) return;
  const N = grid.nave, K = N.know;
  for (const e of w.query('Brain', 'Position', 'Species')) {
    const b = w.get(e, 'Brain'), k = K.get(e); if (k && !(k.st === 'nada' && tick - k.at > 260) || b.asleep || b.inside || b.inDen || b.mad?.z || w.has(e, 'Carcass')) continue;
    const p = w.get(e, 'Position'), S = nearShip(grid, p.x, p.y), m = mindOf(w, e), man = w.has(e, 'Person'); if (!S || S.d > 6 + 3 * m.curious) continue;
    if (isAlien(w, e)) { K.set(e, { st: 'look', at: tick }); feel(w, e, 'alegria', 've una nave de los suyos', tick, 300); continue; }
    const id = w.get(e, 'Species').id, kid = lifeStage(w, e) === 'young', had = b.ufo && b.ufo.at < N.born;
    if (had || h(e, N.born) < (man ? (kid ? 0.6 : 0.08) + 0.5 * m.nervous - 0.25 * m.bold : (JUMPY[id] ?? 0.5) + 0.35 * (m.nervous - 0.5) - 0.25 * (m.bold - 0.5))) {
      K.set(e, { st: 'run', at: tick, why: had ? 'ya' : 'miedo' }); b.nextThink = tick + (e % 5); remember(b, 'danger', S.C.x, S.C.y, tick, 0.5, null);
      if (man) floatText(p.x, p.y - 1.2, '¡Ay!', '#f4e6c8', 'people');
    } else {
      const look = h(e, N.born + 4) < 0.3 + 0.6 * m.curious && (man || m.curious > 0.5) && !w.get(e, 'Livestock')?.penned;
      K.set(e, { st: look ? 'look' : 'nada', at: tick }); if (look) feel(w, e, 'curioso', 've luces en el cielo', tick, 200);
    }
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || !c.mi || c.mad?.z || c.aloft) continue; const key = c.e ?? c; if (K.get(key)) continue;
    const S = nearShip(grid, c.x, c.y); if (!S || S.d > 6) continue;
    const run = c.ufo || h(c.e ?? 1, N.born) < 0.3 + 0.5 * mindOfC(c).nervous; K.set(key, { st: run ? 'run' : 'nada', at: tick });
    c.look = { x: S.C.x, y: S.C.y - S.C.z, until: tick + 90 };
  }
}

// ---- la gente y los animales grandes ----
const spooked = (grid, e) => grid.nave?.know.get(e)?.st === 'run';
export function shipFlee(grid, e, p) { if (!spooked(grid, e)) return false; const S = nearShip(grid, p.x, p.y); return !!S && S.d < FAR - 1.5; }
export const shipWay = (grid, x, y, gates) => escapePath(grid, x, y, (X, Y) => { const S = nearShip(grid, X + 0.5, Y + 0.5); return S ? Math.min(FAR + 1, S.d) : FAR + 1; }, { gates, maxNodes: 900, want: FAR });
export function shipScores(ctx, e, o) {
  const b = ctx.w.get(e, 'Brain'), u = b.ufo;
  if (ctx.grid.nave && ctx.w.has(e, 'Person')) o.ShootShip = fightScore(ctx, e, o);
  if (u && ctx.tick - u.at < 90 && ctx.tick >= u.at && !(o.FleeFire > 0 || o.Flee > 0)) { o.ShipDazed = 4; return; }
  const k = ctx.grid.nave?.know.get(e); if (k?.st !== 'look' || o.FleeFire > 0 || o.Flee > 0 || o.Defend > 0 || o.Rescue > 0 || b.asleep || b.inside) return;
  o.WatchShip = 1.35;
}

// El que se planta a tirarle flechas: lo decide cada uno. Tiran las ganas (el coraje, que se hayan llevado a alguien, y más si es de los suyos, o a
// él mismo otra vez, y ver a otros tirando) contra los nervios. El guardia siente que le toca. Hace falta un arco: el suyo, o uno que haya en el almacén.
function fightScore(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), N = grid.nave, h = w.get(e, 'Health'), on = b.job?.type === 'ShootShip';
  if (isAlien(w, e) || o.FleeFire > 0 || o.Flee > 0 || b.asleep || b.inside || b.inDen || b.mad || lifeStage(w, e) === 'young' || h.hp < h.max * 0.5 || (w.get(e, 'Sick')?.severity ?? 0) > 0.3 || tick < (b.noShip ?? 0)) return 0;
  const p = w.get(e, 'Position'), S = nearShip(grid, p.x, p.y, true); if (!S || S.d > (on ? 17 : 13)) return 0;
  if (!bowReady(w, e)) { const st = w.get(e, 'Home')?.storage, box = st != null ? w.get(st, 'Inventory') : null, q = st != null ? w.get(st, 'Position') : null; if (!box || !q || !canShoot(w, e, box) || Math.hypot(q.x - p.x, q.y - p.y) > 22) return 0; }
  const m = mindOf(w, e), k = N.know.get(e), took = b.ufo && b.ufo.at !== tick, others = N.shooters?.at > tick - 90 ? 0.22 : 0;
  const want = 0.75 * m.bold - 0.3 * m.nervous + (w.has(e, 'Soldier') ? 0.3 : 0) + (k?.kin != null ? 0.45 : 0) + (N.took.people ? 0.2 : 0) + (took ? (m.bold > 0.45 ? 0.3 : -0.3) : 0) + others - 0.08 * m.curious + (on ? 0.12 : 0);
  return want > 0.34 ? 2.2 + 0.3 * Math.min(1, want) : 0;
}

// Lo agarró la luz. Los suyos que lo ven gritan; a los demás que miraban se les va la curiosidad.
export function taken(w, grid, o, C, tick) {
  const N = grid.nave, p = o.e != null ? w.get(o.e, 'Position') : o.c;
  if (o.e == null) { if (o.c.mi) scared(o.c, p.x, p.y, tick, null, 0.6); }
  else { const b = w.get(o.e, 'Brain'); remember(b, 'danger', p.x, p.y, tick, 0.7); feel(w, o.e, 'miedo', 'una luz lo levantó por el aire', tick, 400); }
  if (o.e == null) return;
  const F = w.get(o.e, 'Family');
  for (const q of w.query('Brain', 'Position', 'Species')) {
    const b = w.get(q, 'Brain'), t = w.get(q, 'Position'); if (q === o.e || b.asleep || b.inside || b.inDen || Math.hypot(t.x - p.x, t.y - p.y) > 8 || w.get(q, 'Species').id !== w.get(o.e, 'Species').id) continue;
    const G = w.get(q, 'Family'), kin = F && G && (F.partner === q || F.mother === q || F.father === q || G.mother === o.e || G.father === o.e);
    if (w.has(q, 'Person') && kin) { feel(w, q, 'miedo', `una luz se llevó a ${nameOf(w, o.e)}`, tick, 900); floatText(t.x, t.y - 1.2, `¡${nameOf(w, o.e)}!`, '#f4e6c8', 'people'); b.nextThink = tick + 1; N.know.set(q, { st: 'look', at: tick, kin: o.e }); }
    else if (N.know.get(q)?.st === 'look' && h(q, tick) < 0.3 + 0.5 * mindOf(w, q).nervous) { N.know.set(q, { st: 'run', at: tick, why: 'vio' }); b.nextThink = tick + 1; }
  }
}
// Volvió (o lo soltaron: freed). far: lo dejaron en otro lado.
export function back(w, grid, o, far, tick, freed = false) {
  if (o.e == null) { o.c.ufo = tick; return; }
  const b = w.get(o.e, 'Brain'), n = (b.ufo?.n ?? 0) + 1; b.ufo = { at: tick, n, far, freed }; b.job = null; b.nextThink = tick + 1;
  if (!w.has(o.e, 'Person')) { feel(w, o.e, 'miedo', 'no entiende qué le pasó', tick, 300); return; }
  feel(w, o.e, freed || mindOf(w, o.e).nervous > 0.5 ? 'miedo' : 'curioso', freed ? 'casi se lo llevan' : 'le falta un rato que no recuerda', tick, TPD / 3);
  const F = w.get(o.e, 'Family'); for (const q of w.query('Person', 'Brain', 'Family')) { const G = w.get(q, 'Family'); if (F.partner === q || G.mother === o.e || G.father === o.e || F.mother === q || F.father === q) if (grid.nave?.know.get(q)?.kin === o.e) { feel(w, q, 'alegria', `volvió ${nameOf(w, o.e)}`, tick, 600); grid.nave.know.set(q, { st: 'nada', at: tick }); } }
}

// ---- las criaturas chicas ----
const PACE = { jaguar: 0.13, monkey: 0.1, tortoise: 0.012, anteater: 0.06, frog: 0.07, scorpion: 0.045, chameleon: 0.02, lizard: 0.06, fairy: 0.1, squirrel: 0.09, hedgehog: 0.05, crab: 0.05, caiman: 0.05, polar: 0.1, penguin: 0.03, seal: 0.025, leopard: 0.025 };
export function shipRun(grid, c, tick) {
  if (c.ufo && tick - c.ufo < 60 && tick >= c.ufo) return true;           // recién bajada: se queda quieta un momento
  if (!grid.nave || !PACE[c.k] || !spooked(grid, c.e ?? c)) return false;
  if (['hib', 'hole', 'under', 'carried', 'nest'].includes(c.s) || (c.young && c.mom && !c.mom.gone) || (c.z ?? 0) > 0.6 || c.swim) return false;
  const S = nearShip(grid, c.x, c.y); if (!S || S.d > 5) return false;
  const a0 = Math.atan2(c.y - S.C.y, c.x - S.C.x), v = PACE[c.k];
  if (c.scareAt == null || tick - c.scareAt > 60) { c.scareAt = tick; c.scareK = 'scare'; }
  for (const a of [0, 0.6, -0.6, 1.2, -1.2]) {
    const x = Math.cos(a0 + a), y = Math.sin(a0 + a); if (!grid.passable(Math.floor(c.x + x * 0.8), Math.floor(c.y + y * 0.8), false)) continue;
    c.x += x * v; c.y += y * v; c.hx = x; c.hy = y; if (Math.abs(x) > 0.2) c.face = x > 0 ? 1 : -1; c.tx = c.x; c.ty = c.y; c.pose = null; return true;
  }
  return false;
}

// ---- lo que piensa, para la ficha. '' si nada ----
export function shipThought(w, grid, e, tick, fem) {
  const b = w.get(e, 'Brain'), A = w.get(e, 'Mover')?.aloft, k = grid.nave?.know.get(e), u = b.ufo, j = b.job?.type, man = w.has(e, 'Person');
  if (A?.by === 'nave') return !man ? (A.in ? '¿Dónde está el pasto? Todo brilla.' : '¡No toco el suelo!') : A.in ? 'Hay una luz blanca. No puedo moverme.' : 'No me puedo mover… y no toco el suelo.';
  if (j === 'ShipDazed') return man ? (u.far ? '¿Cómo llegué hasta acá?' : u.freed ? '¡Me soltó! ¿Qué era eso?' : '¿Qué hora es? Recién era otra.') : '¿Qué pasó? No entiendo nada.';
  if (k?.st === 'run' && j === 'FleeFire') return !man ? '¡Eso no es un pájaro! ¡Corro!' : k.why === 'cae' ? '¡Se viene abajo! ¡Corran!' : k.why === 'ya' ? '¡Otra vez esa luz! ¡No, no, no!' : k.why === 'vio' ? '¡Se lo llevó! ¡Yo no me quedo!' : '¡Hay algo enorme en el cielo! ¡Corro!';
  if (j === 'ShootShip') return b.job.phase === 'arm' ? 'Con las manos no la alcanzo. ¡El arco!' : k?.kin != null ? `¡Suelten a ${nameOf(w, k.kin)}!` : u ? 'A mí ya me llevaron una vez. ¡Nunca más!' : mindOf(w, e).bold > 0.7 ? '¡Bajen, si se animan!' : 'Si le damos entre todos, se va.';
  if (j === 'WatchShip') return !man ? '¿Qué es eso que brilla?' : isAlien(w, e) ? '¡Son los míos! ¡Acá abajo!' : k?.kin != null ? `¡Devuélvanme a ${nameOf(w, k.kin)}!` : '¿Qué es eso? No hace ningún ruido.';
  if (!u || !man || tick - u.at > TPD * 2 || Math.floor(tick / 400 + e) % 3) return '';   // de a ratos, durante dos días
  const m = mindOf(w, e);
  return u.n > 1 ? 'Ya van varias veces. ¿Por qué siempre a mí?' : m.nervous > 0.6 ? 'De noche ya no miro para arriba.' : m.curious > 0.6 ? '¿Volverán? Me quedé con ganas de preguntarles algo.' : m.social > 0.6 ? 'Lo cuento y nadie me cree.' : 'Me falta un rato de ese día, y no sé dónde quedó.';
}
export const critterShipThought = (c, tick) => (c.aloft?.by === 'nave' ? (c.aloft.in ? '¿Dónde está el pasto? Todo brilla.' : '¡No toco el suelo!') : c.ufo && tick - c.ufo < 60 && tick >= c.ufo ? '¿Qué pasó? No entiendo nada.' : '');

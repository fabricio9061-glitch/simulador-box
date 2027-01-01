// La comida chica (v505): lo que el zorro, el gato y el oso comen de verdad entre presa y presa, y que acá no tocaban.
// · Zorro: después de los ratones y los conejos, lo que más aparece en lo que come son lombrices, escarabajos y otros bichos (HAL, INRAE).
// · Gato: grillos y saltamontes, de a uno (PMC10716121).
// · Oso: es omnívoro y casi todo lo que come son plantas y bichos. Pasta como una vaca, rompe hormigueros y pesca truchas en lo bajito (National Park
//   Service, Yellowstone). Cazar animales grandes es lo menos frecuente.
// Cada bocado sale de algo que está ahí y se gasta: el bicho muere, el hormiguero pierde hormigas, el pasto queda corto y al lago le falta un pez.
import { onesOf } from '../world/kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { FISH_ID } from '../data/foodweb.js';
import { lifeStage } from '../entities/spawn.js';
import { bugToPeck, antEaten } from '../world/insects.js';
import { isTermite } from '../world/savanna.js';
import { frostTile } from '../world/frost.js';
import { shores, wetAt } from '../world/otter-swim.js?v=883';
import { pounceOn } from '../world/bite.js';
import { catchLizard } from '../world/lizards.js';
import { die } from '../world/critter-mind.js';
import { carcassNear } from './senses.js';
import { SPECIES } from '../data/species.js';
import { mindOf, dangerAt, remember } from './mind.js';
import { memoOf, count } from './ethology.js';
import { mealFrac, ate, taste } from './diet.js';
import { closeIn, spotFood, muzzleOf, FEET } from './reach.js';
import { goTo, walking } from './meerkats.js';

const BUGS = { fox: new Set(['worm', 'beetle', 'cricket', 'hopper', 'caterpillar']), cat: new Set(['cricket', 'hopper']), bear: new Set(['caterpillar', 'beetle', 'worm']) };
const EATER = { fox: 'zorro', cat: 'gato', bear: 'oso' };
const REACH = { fox: 7, cat: 6, bear: 3.5 };                              // hasta dónde va por un bicho
const NAME = { squirrel: 'una ardilla', lizard: 'una lagartija', worm: 'una lombriz', beetle: 'un escarabajo', cricket: 'un grillo', hopper: 'un saltamontes', caterpillar: 'una oruga' };
const need = v => (1 - v) ** 2;
const idOf = (w, e) => w.get(e, 'Species').id;
const feed = (n, k) => { n.hunger = Math.min(1, n.hunger + k); };

// Un bicho o, si está más a mano, una lagartija que ande afuera de su grieta (el gato y el zorro).
function morsel(grid, x, y, r, id) {
  const b = bugToPeck(grid, x, y, r, BUGS[id]); if (id === 'bear') return b; let best = b, bd = b ? Math.hypot(b.x - x, b.y - y) : r;
  for (const c of onesOf(grid, 'squirrel')) if (c.k === 'squirrel' && !c.gone && !c.aloft && !c.swim && !(c.z > 0.3) && !c.fast) { const d = Math.hypot(c.x - x, c.y - y) * 0.8; if (d < bd) { bd = d; best = c; } }   // la que bajó al suelo
  for (const c of onesOf(grid, 'lizard')) if (c.k === 'lizard' && !c.gone && !c.aloft && !c.swim && c.s !== 'den' && !(c.z > 0.3)) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
  return best;
}
// Lo que tiene cerca se mira cada tanto, no cada vez que piensa.
function look(M, key, tick, every, find) {
  const S = (M.fare ??= {})[key];
  if (S && tick < S.at) return S.v;
  const v = find(); M.fare[key] = { at: tick + every, v }; return v;
}
const hillNear = (grid, p, M, tick) => {
  let best = null, bd = 14;
  for (const a of grid.anthills ?? []) {
    if (a.dead || isTermite(grid, a) || a.ants < 12 || tick < (M.hills?.[`${a.x},${a.y}`] ?? 0)) continue;
    const d = Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y); if (d < bd) { bd = d; best = a; }
  }
  return best;
};
// ---- los peces que un oso puede sacar: grandes y en lo bajito ----
const CATCH = new Set(['trucha', 'carpa', 'bagre']);
export const catchable = (grid, c) => c.k === 'pfish' && !c.gone && !c.hide && (c.sz ?? 1) >= 0.45 && CATCH.has(FISH_ID[c.sp ?? 0]) && !grid.lakes?.[c.L]?.sea && grid.lakeRank[Math.floor(c.y) * grid.w + Math.floor(c.x)] <= 2;
// La orilla con más peces a mano.
export function fishingSpot(ctx, e, M) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), fish = onesOf(grid, 'pfish').filter(c => c.k === 'pfish' && Math.abs(c.x - p.x) < 24 && Math.abs(c.y - p.y) < 24 && catchable(grid, c));
  if (!fish.length) return null;
  let best = null, bs = 0;
  for (const s of shores(grid)) {
    const d = Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y); if (d > 22 || s.islet || grid.lakes?.[s.lake]?.sea || tick < (M.noFish?.[s.lake] ?? 0)) continue;
    let q = 0; for (const c of fish) { const f = Math.hypot(c.x - s.wx - 0.5, c.y - s.wy - 0.5); if (f < 3) q += 1.2 - f * 0.3; }
    const k = q - d * 0.05 - dangerAt(b, s.x, s.y) * 2; if (q > 0.4 && k > bs) { bs = k; best = s; }
  }
  return best;
}

export function fareScores(ctx, e, o, milk, kill) {
  const { w, grid, tick } = ctx, id = idOf(w, e); if (!BUGS[id] || milk) return;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), p = w.get(e, 'Position'), M = memoOf(b), job = b.job?.type, v = n.hunger;
  if (b.inDen || b.inside) return;
  if (v < (job === 'NabBug' ? 0.95 : 0.82) && tick >= (M.nabAt ?? 0)) {
    const near = job === 'NabBug' || look(M, 'bug', tick, 50, () => !!morsel(grid, p.x, p.y, REACH[id], id));
    if (near) o.NabBug = need(v) * 1.2 + (id === 'bear' ? 0.12 : 0.26);
  }
  if (id !== 'bear') return;
  if (w.get(e, 'Mover').stroke && job !== 'PawFish' && job !== 'SwimHome' && !b.crossing) dryOff(ctx, e);   // la partida se guardó con él metido en el agua
  if (v < (job === 'OpenAnts' ? 0.95 : 0.75) && (job === 'OpenAnts' || look(M, 'hill', tick, 120, () => !!hillNear(grid, p, M, tick)))) o.OpenAnts = need(v) * 1.5 + 0.28;
  if (lifeStage(w, e) !== 'young' && v < (job === 'PawFish' ? 0.97 : 0.8) && tick >= (M.pawAt ?? 0) && (job === 'PawFish' || look(M, 'fish', tick, 200, () => !!fishingSpot(ctx, e, M))))
    o.PawFish = need(v) * 1.6 + 0.34 * Math.min(1.3, taste(b, 'trucha', id) || 1);
  // Cazar un animal grande cansa y es lo menos frecuente: mientras el hambre no apriete, va primero por lo fácil. Un cuerpo ya muerto no se lo pierde.
  if ((o.Hunt > 0 || o.Track > 0) && job !== 'Hunt' && v > 0.35 && !b.packHunt && !kill && !look(M, 'body', tick, 40, () => !!carcassNear(w, e, SPECIES.bear.sight * 1.5))) { o.Hunt *= 0.55; o.Track *= 0.55; }
  // El pasto llena poco, pero está en todas partes y es parte de su comida de todos los días: pasta un rato cada tanto, y más si no hay nada mejor.
  const better = ['EatBerries', 'RaidHive', 'OpenAnts', 'PawFish', 'NabBug'].some(k => o[k] > 0);
  if (v < (job === 'BearGraze' ? 0.88 : 0.76)) o.BearGraze = need(v) * (better ? 0.9 : 1.3) + (job === 'BearGraze' || tick >= (M.grassAt ?? 0) ? 0.36 : 0.12);
}

export const FARE_JOBS = {
  // Va por un bicho: se arrima despacio y se le tira encima. Si salta a tiempo, lo intenta otra vez.
  NabBug: {
    label: 'Va por un bicho',
    start(ctx, e, job) {
      const { w, grid } = ctx, id = idOf(w, e), p = w.get(e, 'Position');
      job.bug = morsel(grid, p.x, p.y, REACH[id] + 1, id); job.miss = 0; job.at = 0; job.t = 0; job.got = false;
      if (job.bug) job.label = `Va por ${NAME[job.bug.k]}`;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, id = idOf(w, e), p = w.get(e, 'Position'), M = memoOf(w.get(e, 'Brain')), g = job.bug;
      if (job.got) return ++job.t > 14 ? 'DONE' : 'RUNNING';               // lo mastica
      if (!g || g.gone || ((g.k === 'lizard' || g.k === 'squirrel') && (g.s === 'den' || g.z > 0.3)) || ++job.t > 260 || job.miss > 2) { M.nabAt = tick + 90; return 'FAIL'; }
      const d = Math.hypot(g.x - p.x, g.y - p.y - FEET * 0.5), near = muzzleOf(w, e) + 0.55;
      if (d < near && tick >= (job.hitAt ?? 0)) {
        job.hitAt = tick + 14;
        if (rng() < (g.tired || g.k === 'caterpillar' || g.k === 'worm' ? 0.85 : g.k === 'beetle' ? 0.7 : g.k === 'squirrel' ? g.fast ? 0.12 : 0.35 : 0.45) && pounceOn(w, grid, e, g.x, g.y, tick)) {
          if (g.k === 'lizard') { const got = catchLizard(grid, rng, g, EATER[id], tick, p); feed(w.get(e, 'Needs'), 0.1 * got); ate(w.get(e, 'Brain'), 'lizard', true, 0.1 * got, id); count(grid, `${EATER[id]}Lagartija`); job.got = true; job.t = 0; job.label = got < 1 ? 'Se come la cola que soltó una lagartija' : 'Se come una lagartija'; return 'RUNNING'; }
          die(g, EATER[id]); feed(w.get(e, 'Needs'), id === 'bear' ? 0.02 : g.k === 'squirrel' ? id === 'cat' ? 0.45 : 0.25 : g.k === 'worm' ? 0.07 : 0.05); ate(w.get(e, 'Brain'), g.k, true, 0.1, id);
          count(grid, `${EATER[id]}Bicho`); if (g.k === 'worm') burst(g.x, g.y, 'soil', rng);
          job.got = true; job.t = 0; job.label = `Se come ${NAME[g.k]}`; return 'RUNNING';
        }
        job.miss++; return 'RUNNING';
      }
      if (d >= near && (tick >= job.at || !walking(ctx, e))) { job.at = tick + 20; if (!goTo(ctx, e, Math.floor(g.x), Math.floor(g.y), { maxNodes: 200 })) { M.nabAt = tick + 200; return 'FAIL'; } }
      return 'RUNNING';
    },
  },
  // El oso rompe un hormiguero con las garras y lame las hormigas que salen. Al que ya rompió no vuelve hasta que se repone.
  OpenAnts: {
    label: 'Va a un hormiguero',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, a = hillNear(grid, w.get(e, 'Position'), memoOf(w.get(e, 'Brain')), tick);
      job.hill = a; job.t = 0; job.eat = false; job.ants = 0; job.ok = !!a && goTo(ctx, e, a.x, a.y, { adjacent: true, maxNodes: 1200 });
      if (a && !job.ok) shut(ctx, e, a, 0.5);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, a = job.hill, p = w.get(e, 'Position'), n = w.get(e, 'Needs');
      if (!job.ok) return 'FAIL';
      if (a.dead) return 'DONE';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const at = closeIn(ctx, e, spotFood(a.x + 0.5, a.y + 0.72, 0.16), job);
      if (at !== 'there') { if (at === 'no') { shut(ctx, e, a, 0.5); return 'FAIL'; } return 'RUNNING'; }
      job.t++; a.alarm = tick + 90;
      if (job.t < 50) { job.label = 'Rompe un hormiguero con las garras'; if (job.t % 9 === 0) burst(a.x + 0.5, a.y + 0.6, 'soil', rng); return 'RUNNING'; }
      if (job.t === 50) { a.open = tick; a.side = -(p.face ?? 1); count(grid, 'osoHormiguero'); remember(w.get(e, 'Brain'), 'food', a.x, a.y, tick, 0.6, 'hormigas'); }
      job.eat = true; job.label = 'Lame las hormigas que salen';
      if (job.t % 15 === 0) {
        const k = Math.min(5, Math.max(1, Math.round(a.ants * 0.05))); job.ants += k; antEaten(a, k, 'oso'); feed(n, 0.03);
        if (rng() < 0.3) burst(a.x + 0.5, a.y + 0.6, 'dust', rng);
      }
      if (job.t > 170 || a.dead || n.hunger >= 0.95) { shut(ctx, e, a, 2.5); ate(w.get(e, 'Brain'), 'ant', true, 0.3, 'bear'); return 'DONE'; }
      return 'RUNNING';
    },
  },
  // El oso pasta: brotes y pasto tierno.
  BearGraze: {
    label: 'Come pasto',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y), b = w.get(e, 'Brain');
      let best = null, bs = 0.35; job.ok = false; job.ate = 0;
      for (let k = 0; k < 40; k++) {
        const r = k ? 1 + rng() * 8 : 0, a = rng() * 6.283, tx = Math.round(x + Math.cos(a) * r), ty = Math.round(y + Math.sin(a) * r);
        if (!grid.inside(tx, ty) || !grid.passable(tx, ty, false) || frostTile(grid, ty * grid.w + tx)) continue;
        const s = grid.grass[ty * grid.w + tx] - r * 0.03 - dangerAt(b, tx, ty) * 0.3; if (s > bs) { bs = s; best = [tx, ty]; }
      }
      job.ok = !!best && goTo(ctx, e, best[0], best[1], { maxNodes: 500 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid } = ctx, p = w.get(e, 'Position'), i = Math.floor(p.y + FEET) * grid.w + Math.floor(p.x), n = w.get(e, 'Needs'), k = Math.min(grid.grass[i], 0.006);
      grid.grass[i] -= k; feed(n, k * 0.16); job.ate += k;                 // no tiene panza de rumiante: del pasto saca menos de la mitad que una vaca
      if (n.hunger < 0.85 && grid.grass[i] >= 0.05 && job.ate < 0.9) return 'RUNNING';
      if (job.ate > 0.2) { count(grid, 'osoPasta'); ate(w.get(e, 'Brain'), 'pasto', true, 0.05, 'bear'); }
      memoOf(w.get(e, 'Brain')).grassAt = ctx.tick + 0.3 * TPD; return 'DONE';
    },
  },
  // El oso pesca como los de Katmai (National Park Service: «stand and wait» y «dash and grab»): espera quieto en la orilla y, cuando un pez grande
  // pasa cerca, entra corriendo al agua bajita y lo aprieta contra el fondo. Lo que agarra lo saca a la orilla y lo come ahí.
  PawFish: {
    label: 'Va a pescar',
    start(ctx, e, job) {
      const { w } = ctx, s = fishingSpot(ctx, e, memoOf(w.get(e, 'Brain'))), p = w.get(e, 'Position');
      Object.assign(job, { shore: s, t: 0, miss: 0, meal: null, prey: null, hitAt: -99, phase: 'go', ok: !!s && (Math.floor(p.x) === s.x && Math.floor(p.y) === s.y || goTo(ctx, e, s.x, s.y, { maxNodes: 2500 })) });
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), p = w.get(e, 'Position'), n = w.get(e, 'Needs'), s = job.shore;
      if (!job.ok) { M.pawAt = tick + 0.3 * TPD; return 'FAIL'; }
      if (job.phase === 'go') {
        if (walking(ctx, e)) return 'RUNNING';
        if (Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y) > 1.2) { M.pawAt = tick + 0.3 * TPD; return 'FAIL'; }
        job.phase = 'wait'; job.t = 0; job.long = 380 + 320 * (1 - mindOf(w, e).active);
      }
      if (job.phase === 'eat') {
        job.label = `Se come ${FISH_NAME[job.meal.id]}`; if (++job.t < 70) return 'RUNNING';
        feed(n, job.meal.v); job.meal = null; job.phase = 'wait'; job.t = 0; return n.hunger < 0.9 ? 'RUNNING' : 'DONE';
      }
      if (job.phase === 'dash') return dash(ctx, e, job, b, p);
      if (job.phase === 'back') {
        job.label = job.meal ? `Saca ${FISH_NAME[job.meal.id]} a la orilla` : 'Vuelve a la orilla';
        const there = wade(ctx, e, s.x + 0.5, s.y + 0.5, 0.05); if (!there && ++job.t < 200) return 'RUNNING';
        dryOff(ctx, e); if (!there) return 'FAIL';
        job.phase = job.meal ? 'eat' : 'wait'; job.t = 0; return 'RUNNING';
      }
      if (s.wx !== s.x) p.face = s.wx > s.x ? 1 : -1;
      job.label = 'Espera quieto a que pase un pez';
      if (tick >= job.hitAt + 40 && tick % 4 === 0) {
        let f = null, bd = LUNGE; for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && Math.abs(c.x - p.x) < LUNGE && catchable(grid, c)) { const d = Math.hypot(c.x - p.x, c.y - p.y - FEET); if (d < bd) { bd = d; f = c; } }
        if (f) { job.prey = f; job.phase = 'dash'; job.t = 0; return 'RUNNING'; }
      }
      if (++job.t < job.long && job.miss < 5) return 'RUNNING';
      (M.noFish ??= {})[s.lake] = tick + 0.4 * TPD; M.pawAt = tick + 0.12 * TPD; return 'DONE';   // acá no pica: prueba en otra agua, o más tarde
    },
    end(ctx, e) { dryOff(ctx, e); },
  },
};
const LUNGE = 2.7;                                                        // a cuántas casillas se le tira a un pez
// Un paso vadeando hacia (x, y), solo por tierra o por agua donde hace pie. true: llegó; null: no puede seguir.
function wade(ctx, e, x, y, v) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover'), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), k = Math.min(1, v / (d || 1)), nx = p.x + dx * k, ny = p.y + dy * k;
  const i = Math.floor(ny) * grid.w + Math.floor(nx), wet = wetAt(grid, nx, ny);
  if (!(wet ? grid.lakeRank[i] <= 2 : grid.passable(Math.floor(nx), Math.floor(ny), false))) return null;
  m.path.length = 0; m.vx = m.vy = 0; m.run = false; m.stroke = true;      // flood.js no lo lleva a la orilla: entró porque quiso
  if (wet && !m.swim) burst(nx, ny, 'splash', rng);
  m.swim = wet ? 1 : 0; p.x = nx; p.y = ny; if (Math.abs(dx) > 0.12) p.face = dx > 0 ? 1 : -1;
  return d <= v;
}
function dryOff(ctx, e) { const { w, grid } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position'); if (!m?.stroke) return; m.stroke = false; if (!m.aloft) m.swim = wetAt(grid, p.x, p.y) ? 2 : 0; }
function dash(ctx, e, job, b, p) {
  const { w, grid, tick, rng } = ctx, f = job.prey; job.label = 'Se tira al agua atrás de un pez';
  const back = () => { job.prey = null; job.phase = 'back'; job.t = 0; return 'RUNNING'; };
  if (f.gone || !catchable(grid, f) || ++job.t > 40) { job.miss++; job.hitAt = tick; return back(); }
  const side = f.x > p.x ? 1 : -1, at = wade(ctx, e, f.x - side * muzzleOf(w, e), f.y - FEET, 0.13);
  if (at === null) { job.miss++; job.hitAt = tick; return back(); }
  p.face = side;
  if (!at && Math.hypot(f.x - p.x - side * muzzleOf(w, e), f.y - FEET - p.y) > 0.3) return 'RUNNING';
  job.hitAt = tick; burst(f.x, f.y, 'splash', rng);
  if (rng() < 0.45) {
    const id = FISH_ID[f.sp ?? 0], sz = f.sz ?? 1; job.meal = { id, sp: f.sp ?? 0, L: sz, v: Math.max(0.08, mealFrac('bear', id, sz) * 1.5) };
    die(f, 'oso'); const L = grid.lakes[f.L]; if (L) L.fish = Math.max(0, (L.fish ?? 0) - 1);
    ate(b, id, true, job.meal.v, 'bear'); remember(b, 'food', job.shore.x, job.shore.y, tick, 1, 'peces'); count(grid, 'osoPesca');
  } else {                                                                 // se le escapó entre las garras
    const a = Math.atan2(f.y - p.y, f.x - p.x); f.s = 'flee'; f.prey = null; f.t = 40; f.tx = f.x + Math.cos(a) * 1.8; f.ty = f.y + Math.sin(a) * 1.8; count(grid, 'osoFallaPez'); job.miss++;
  }
  return back();
}
const FISH_NAME = { trucha: 'una trucha', carpa: 'una carpa', bagre: 'un bagre' };
function shut(ctx, e, a, days) { const H = (memoOf(ctx.w.get(e, 'Brain')).hills ??= {}); for (const k in H) if (H[k] < ctx.tick) delete H[k]; H[`${a.x},${a.y}`] = ctx.tick + days * TPD; }

export function fareThought(w, e) {
  const j = w.get(e, 'Brain').job; if (!j) return null;
  if (j.type === 'NabBug' && j.bug) return j.got ? 'Chiquito, pero suma.' : j.miss ? 'Casi. A ver si ahora no salta.' : idOf(w, e) === 'cat' ? 'Eso se mueve. Tengo que atraparlo.' : 'Un bicho. Algo es algo.';
  if (j.type === 'OpenAnts') return j.eat ? 'Pican un poco, pero son muchas y están ricas.' : 'Ese montoncito está lleno de hormigas.';
  if (j.type === 'BearGraze') return 'Este pasto está tierno. Un rato pastando y sigo.';
  if (j.type === 'PawFish') return j.meal ? '¡Te agarré! Fresquito, recién salido del agua.' : j.phase === 'dash' ? '¡Ahora!' : j.phase === 'wait' ? 'Quieto... Que se acerque un poco más.' : 'En lo bajito siempre pasa algún pez.';
  return null;
}

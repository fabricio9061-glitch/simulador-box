// Cómo hace cada especie lo suyo (cuándo le dan ganas y de dónde sale: ai/ethology.js).
import { dislike } from '../../world/habitat.js';
import { dryFor } from '../dry-bed.js';
import { findPath } from '../pathfinding.js';
import { SPECIES } from '../../data/species.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { lifeStage } from '../../entities/spawn.js';
import { floatText, burst } from '../../core/fx.js';
import { tileOf } from '../senses.js';
import { closeIn, muzzleOf, treeFood, bushFood, FEET } from '../reach.js';
import { mindOf, dangerAt, remember } from '../mind.js';
import { coverAt, shelterAt } from '../../world/animal-life.js';
import { plantByMouth } from '../../world/on-den.js';
import { coldAt } from '../../world/frost.js';
import { warmOf } from '../../world/cold-blood.js?v=777';
import { groupOf, rankOf, kin } from '../herd.js';
import { vitalOf } from '../vitality.js';
import { noteMark } from '../territory.js';
import { trunkAt } from '../../world/monkeys.js';
import { learnHunt } from '../learning.js';
import { huntOver } from '../craft-moves.js';
import { memoOf, count, hiddenKids, straggler, bondPal, treeBy, rubAt, takeLeaves, leafBy, findBite } from '../ethology.js';

const TPD = TICKS_PER_DAY;
const BACK = 0.42, FLANK = 0.4;                                          // del medio del tronco al del cuerpo: el oso parado, con el lomo apoyado; el jabalí, con el costado
export const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const gates = ctx.w.get(e, 'Mover').gates ?? !!SPECIES[ctx.w.get(e, 'Species').id].opensGates;
  const path = findPath(ctx.grid, x, y, tx, ty, { gates, ...opts });
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const halt = (ctx, e) => { const m = ctx.w.get(e, 'Mover'); m.path.length = 0; m.run = false; };
const dist = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };
const faceTo = (w, e, x) => { const p = w.get(e, 'Position'); if (Math.abs(x - p.x) > 0.05) p.face = x >= p.x ? 1 : -1; };
const relax = (w, e, k) => { const v = vitalOf(w, e); if (v) { v.stress = Math.max(0, v.stress - k); v.chronic = Math.max(0, v.chronic - k * 0.3); } };
const mem = (ctx, e) => memoOf(ctx.w.get(e, 'Brain'));
const days = (ctx, a, b) => ctx.tick + Math.round((a + ctx.rng() * (b - a)) * TPD);
// Se acerca al otro hasta quedar al lado. Devuelve true cuando llegó; job.ok = false si no hay cómo.
function beside(ctx, e, o, job, near = 1.35) {
  if (dist(ctx.w, e, o) <= near) { halt(ctx, e); return true; }
  if (ctx.tick >= (job.repathAt ?? 0) || !walking(ctx, e)) {
    const [tx, ty] = tileOf(ctx.w.get(o, 'Position'));
    job.ok = goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 1500 }); job.repathAt = ctx.tick + 20;
  }
  return false;
}
// El mejor lugar a menos de r casillas según score(x, y).
export function pick(ctx, e, r, score, bed = false) {                             // bed: es para echarse ahí, así que en seco
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const dry = bed ? dryFor(ctx.w, e, ctx.grid) : null;
  const id = ctx.w.get(e, 'Species')?.id, own = !ctx.w.has(e, 'Livestock');
  let best = null, bs = -1e9;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!ctx.grid.inside(tx, ty) || !ctx.grid.passable(tx, ty, false) || (dry && !dry(tx, ty))) continue;
    const s = score(tx, ty, Math.hypot(dx, dy)) - (own ? 3 * dislike(ctx.grid, id, x, y, tx, ty) : 0);   // en la nieve no, si no es de ahí
    if (s > bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}

// Cuánto pasto hay alrededor de un lugar (0..1).
function around(grid, x, y) {
  let s = 0, n = 0;
  for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) if (grid.inside(x + dx, y + dy)) { s += grid.grass[(y + dy) * grid.w + x + dx] ?? 0; n++; }
  return n ? s / n : 0;
}

export const ETHOLOGY_JOBS = {
  // La cría recién nacida: echada e inmóvil en un lugar tapado (el jabato, en el nido).
  LieLow: {
    label: 'Echada entre el pasto, sin moverse',
    start(ctx, e, job) {
      const { w, grid } = ctx, sp = SPECIES[w.get(e, 'Species').id], mom = w.get(e, 'Family')?.mother, nest = w.has(mom, 'Brain') ? w.get(mom, 'Brain').farrow : null, b = w.get(e, 'Brain');
      const s = nest ? [nest.x, nest.y] : pick(ctx, e, 4, (x, y, d) => (coverAt(grid, sp, x, y) ? 1.2 : 0) + shelterAt(grid, x, y) + grid.grass[y * grid.w + x] * 0.8 - d * 0.15 - dangerAt(b, x, y) * 0.6, true);
      job.nest = !!nest;
      job.ok = !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 400 });
      job.label = nest ? 'Va al nido' : 'Busca dónde esconderse';
    },
    step(ctx, e, job) {
      if (job.ok && walking(ctx, e)) return 'RUNNING';
      const { w, grid } = ctx, fem = w.get(e, 'Sex')?.sex === 'F';
      if (!job.down) { job.down = true; count(grid, 'escondida'); }
      w.get(e, 'Brain').resting = true;
      const n = w.get(e, 'Needs'); if (n.energy < 1) n.energy = Math.min(1, n.energy + 0.0006);   // dormita ahí mismo
      job.label = job.nest ? 'En el nido, con sus hermanos' : fem ? 'Escondida: echada y sin moverse' : 'Escondido: echado y sin moverse';
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },
  // La madre vuelve al escondite a darle de mamar y se vuelve a ir.
  VisitKid: {
    label: 'Vuelve a darle de mamar a su cría escondida',
    start(ctx, e, job) {
      const { w } = ctx, ks = hiddenKids(w, e).sort((a, b) => w.get(a, 'Needs').hunger - w.get(b, 'Needs').hunger);
      job.kid = ks[0] ?? null; job.t = 0; job.wait = 0;
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, k = job.kid;
      if (k == null || !w.has(k, 'Health') || ++job.t > 1500) return 'FAIL';
      if (!job.near) {
        if (!beside(ctx, e, k, job, 1.5)) return job.ok === false ? 'FAIL' : 'RUNNING';
        job.near = true; count(grid, 'visita');
        const p = w.get(e, 'Position'); floatText(p.x, p.y - 1.1, w.get(e, 'Species').id === 'goat' ? 'Mee...' : w.get(e, 'Species').id === 'deer' ? 'Iiu...' : 'Grru...', '#e8e0c8');   // llama bajito
      }
      job.label = 'Amamantando a su cría en el escondite';
      const kids = hiddenKids(w, e).filter(o => dist(w, e, o) < 3);
      for (const o of kids) { const ob = w.get(o, 'Brain'); if (w.get(o, 'Needs').hunger < 0.9) ob.nextThink = Math.min(ob.nextThink, tick + 2); }
      if (++job.wait > 30 && (job.wait > 320 || kids.every(o => w.get(o, 'Needs').hunger > 0.88))) return 'DONE';
      return 'RUNNING';
    },
    end(ctx, e, job) { if (job.near) mem(ctx, e).visit = ctx.tick; },
  },
  // El recién nacido quedó atrás (dormía, o se asustó): la madre vuelve hasta donde está y se queda comiendo cerca.
  FetchKid: {
    label: 'Vuelve por su cría, que quedó atrás',
    start(ctx, e, job) { job.kid = straggler(ctx.w, e); job.t = 0; },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, k = job.kid;
      if (k != null && w.has(k, 'Health') && ++job.t < 1500) {
        if (!beside(ctx, e, k, job, 1.8)) { if (job.ok !== false) return 'RUNNING'; }
        else { count(grid, 'vuelvePorCria'); return 'DONE'; }
      }
      mem(ctx, e).fetch = tick + 300;                                   // no hay por dónde llegar: prueba más tarde
      return 'FAIL';
    },
  },
  // Jabalina y chancha: se apartan y juntan pasto de alrededor para el nido (el pasto sale del suelo).
  NestBuild: {
    label: 'Busca un lugar para su nido',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id];
      job.trip = 0;
      if (!b.farrow) {
        const others = groupOf(w, e, 14).map(o => w.get(o, 'Position'));
        const s = pick(ctx, e, 9, (x, y, d) => (coverAt(grid, sp, x, y) ? 1.5 : 0) + shelterAt(grid, x, y) * 1.2 + around(grid, x, y) * 1.6 - d * 0.04 - dangerAt(b, x, y) * 1.5
          - others.reduce((t, q) => t + Math.max(0, 5 - Math.hypot(q.x - x, q.y - y)) * 0.25, 0) - (grid.farm[y * grid.w + x] ? 5 : 0) - (plantByMouth(grid, y * grid.w + x, 'fox') || grid.bush[y * grid.w + x] ? 4 : 0), true);   // ni encima de una planta: el nido la taparía
        if (!s) { job.ok = false; return; }
        b.farrow = { x: s[0], y: s[1], n: 0, at: ctx.tick };
        (grid.sowNests ??= []).push({ x: s[0], y: s[1], n: 0, at: ctx.tick });
        if (grid.sowNests.length > 30) grid.sowNests.shift();
      }
      const f = b.farrow;                                               // si un susto la cortó, sigue por donde iba (no suelta lo que traía)
      if (f.cut) { job.phase = 'cut'; job.at = f.cut; job.twig = f.twig; job.label = f.twig ? 'Juntando ramitas y hojas secas para su nido' : 'Juntando pasto para su nido'; if (goTo(ctx, e, f.cut[0], f.cut[1], { maxNodes: 800 })) return; f.cut = null; }
      job.phase = 'home'; job.load = f.load ?? 0; job.twig = f.twig; if (job.load) job.label = f.twig ? 'Lleva ramitas a su nido' : 'Lleva pasto a su nido';
      job.ok = goTo(ctx, e, f.x, f.y, { maxNodes: 2000 });
    },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), f = b.farrow;
      if (!f) return 'FAIL';
      if (!job.ok) { f.cut = null; if ((f.miss = (f.miss ?? 0) + 1) > 6) b.farrow = null; return 'FAIL'; }   // ahora no puede llegar: prueba más tarde; si nunca puede, busca otro lugar
      f.miss = 0;
      if (walking(ctx, e)) return 'RUNNING';
      const N = (grid.sowNests ?? []).find(q => q.x === f.x && q.y === f.y);
      if (job.phase === 'home') {
        if (job.load) { f.n++; if (N) N.n = f.n; job.load = f.load = 0; burst(f.x + 0.5, f.y + 0.6, 'dust'); if (f.n === 6) count(grid, 'nido'); }
        if (f.n >= 6) { job.lying = true; b.resting = true; job.label = 'Echada en su nido de pasto, por parir'; return 'RUNNING'; }
        let best = null, bs = -1;
        for (let k = 0; k < 40; k++) {
          const r = k < 25 ? 7 : 13, x = f.x + Math.round((rng() - 0.5) * r), y = f.y + Math.round((rng() - 0.5) * r);
          if ((x === f.x && y === f.y) || !grid.passable(x, y, false)) continue;
          const g = grid.inside(x, y) ? grid.grass[y * grid.w + x] : 0, v = g > 0.12 ? g - Math.hypot(x - f.x, y - f.y) * 0.05 : -9; if (v > bs) { bs = v; best = [x, y]; }
        }
        job.twig = false;
        if (!best) {                                                    // en el bosque casi no hay pasto: ramitas y hojas secas del pie de un árbol
          const i = treeBy(grid, f.x, f.y, 7, (q, x, y) => rng() < 0.6 && [[0, 1], [1, 0], [-1, 0]].some(([dx, dy]) => grid.inside(x + dx, y + dy) && grid.passable(x + dx, y + dy, false)));
          if (i >= 0) { const x = i % grid.w, y = (i / grid.w) | 0, s = [[0, 1], [1, 0], [-1, 0]].find(([dx, dy]) => grid.inside(x + dx, y + dy) && grid.passable(x + dx, y + dy, false)); if (s) { best = [x + s[0], y + s[1]]; job.twig = true; } }
          if (!best && ++job.trip < 5) return 'RUNNING';
        }
        if (!best) { f.n = 6; return 'RUNNING'; }                       // no hay con qué: queda como está
        job.phase = 'cut'; job.at = f.cut = best; f.twig = job.twig; job.label = job.twig ? 'Juntando ramitas y hojas secas para su nido' : 'Juntando pasto para su nido'; job.ok = goTo(ctx, e, best[0], best[1], { maxNodes: 800 });
        return 'RUNNING';
      }
      if ((f.c = (f.c ?? 0) + 1) < 25) return 'RUNNING';
      f.c = 0;
      const i = job.at[1] * grid.w + job.at[0];
      f.cut = null;
      if (job.twig) job.load = 1;
      else if (grid.grass[i] > 0.12) { grid.grass[i] = Math.max(0, grid.grass[i] - 0.18); job.load = 1; }
      f.load = job.load; job.phase = 'home'; job.label = job.twig ? 'Lleva ramitas a su nido' : 'Lleva pasto a su nido'; job.ok = goTo(ctx, e, f.x, f.y, { maxNodes: 800 });
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },
  // Lobo y zorro: devuelve comida para los cachorros. Lo que le da es lo que él pierde.
  FeedPups: {
    label: 'Les lleva comida a los cachorros',
    start(ctx, e, job) {
      const { w } = ctx, id = w.get(e, 'Species').id;
      const c = groupOf(w, e, 24).filter(o => w.has(o, 'Health') && w.get(o, 'Needs').hunger < 0.62 && !w.get(o, 'Brain').inDen && (id === 'wolf' || kin(w, e, o)));
      const s = o => w.get(o, 'Needs').hunger + (lifeStage(w, o) === 'young' ? 0 : 0.4);
      job.pup = c.sort((a, b) => s(a) - s(b))[0] ?? null; job.t = 0; job.gave = 0;
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, k = job.pup, n = w.get(e, 'Needs');
      if (k == null || !w.has(k, 'Health') || ++job.t > 1200) return 'FAIL';
      const kb = w.get(k, 'Brain'), kn = w.get(k, 'Needs'), young = lifeStage(w, k) === 'young';
      if (!job.near) {
        if (dist(w, e, k) < 5 && !kb.asleep) kb.hold = { until: tick + 20, label: young ? 'Pide comida: le lame el hocico al grande' : 'Pide comida para seguir criando', score: 1, face: e };
        if (!beside(ctx, e, k, job)) return job.ok === false ? 'FAIL' : 'RUNNING';
        job.near = true; count(grid, 'regurgita');
      }
      if (dist(w, e, k) > 2) { job.near = false; return 'RUNNING'; }     // el cachorro se corrió
      { const q = w.get(k, 'Position'), at = closeIn(ctx, e, { x: q.x, y: q.y + FEET, r: muzzleOf(w, k) * 0.8 }, job.seat ??= {});   // boca con boca
        if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING'; }
      kb.hold = { until: tick + 20, label: 'Come lo que le trajeron', score: 1.4, face: e };
      faceTo(w, e, w.get(k, 'Position').x);
      job.label = young ? 'Devuelve comida para los cachorros' : 'Devuelve comida para la madre que cría';
      const g = Math.min(0.004, n.hunger - 0.4, 1 - kn.hunger);
      if (g <= 0 || job.gave > 0.3) return 'DONE';
      n.hunger -= g; kn.hunger += g; job.gave += g;
      return 'RUNNING';
    },
    end(ctx, e, job) { const M = mem(ctx, e); if (job.gave > 0.05) { M.fedN = (M.fedN ?? 0) + 1; M.fed = ctx.tick + 250; } else M.fed = ctx.tick + 120; },
  },
  // Rascarse contra un árbol. El oso, parado en dos patas y de espaldas al tronco; deja su olor y lee el de los otros.
  Rub: {
    label: 'Va a rascarse contra un árbol',
    start(ctx, e, job) {
      const { w, grid } = ctx, [x, y] = tileOf(w.get(e, 'Position')), bear = w.get(e, 'Species').id === 'bear';
      const no = mem(ctx, e).noRub, busy = new Set([...w.query('Brain')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'Rub').map(o => w.get(o, 'Brain').job.tree));   // uno por tronco
      const free = q => !busy.has(q) && !(no && no.i === q && ctx.tick < no.until);
      let i = bear ? treeBy(grid, x, y, 9, q => free(q) && !!rubAt(grid, q)) : -1;   // prefieren los que ya usan los osos
      if (i < 0) i = treeBy(grid, x, y, 9, free);
      job.tree = i; job.t = 0;
      if (i < 0) { job.ok = false; return; }
      const tx = i % grid.w, ty = (i / grid.w) | 0;
      job.ok = goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 1200 });
    },
    step(ctx, e, job) {
      const { w, tick, grid, rng } = ctx, b = w.get(e, 'Brain');
      if (!job.ok || !grid.tree[job.tree]) return 'FAIL';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const [tx, ty] = trunkAt(grid, job.tree), bear = w.get(e, 'Species').id === 'bear', p = w.get(e, 'Position');
      // pegado al tronco, de costado: hasta tocarlo no se para ni empieza
      const reach = (bear ? BACK : FLANK) * (w.get(e, 'Genes')?.size ?? 1), at = closeIn(ctx, e, { x: tx, y: ty, r: 0 }, job, { gap: reach - muzzleOf(w, e) });
      if (at === 'going') { job.at = false; return 'RUNNING'; }
      if (at === 'no' || Math.abs(Math.abs(tx - p.x) - reach) > 0.1 || Math.abs(p.y + FEET - ty) > 0.25) { if (!job.t) mem(ctx, e).noRub = { i: job.tree, until: tick + TPD }; return 'FAIL'; }   // no hay lugar al lado: la próxima, otro árbol
      if (bear) p.face = tx > p.x ? -1 : 1;                                 // de espaldas al tronco
      if (!job.at) {
        job.at = true; if (!job.t) count(grid, bear ? 'rascaOso' : 'rascaJabali');
        const r = bear && rubAt(grid, job.tree);
        if (r && r.e !== e) { job.rival = r.sex === w.get(e, 'Sex')?.sex; if (job.rival) noteMark(b, tx, ty, tick, r.e); remember(b, 'smell', Math.floor(tx), Math.floor(ty), tick, 0.5, 'bear'); }
      }
      job.label = bear ? 'Parado en dos patas, se rasca el lomo contra un árbol' : 'Se rasca contra un tronco para sacarse el barro';
      if (w.get(e, 'Sex')?.sex === 'F') job.label = job.label.replace('Parado', 'Parada');
      if (job.t % 45 === 20) burst(tx, ty - 0.8, 'dust', rng);
      return ++job.t > (bear ? 170 : 100) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, grid, tick } = ctx, M = mem(ctx, e), male = w.get(e, 'Sex')?.sex === 'M', bear = w.get(e, 'Species').id === 'bear';
      if (!job.t) { M.rub = tick + 400; return; }
      M.rub = days(ctx, 0.6, 1.1) + (bear && !male ? Math.round(1.3 * TPD) : 0);   // el macho casi el triple
      relax(w, e, 0.12);
      if (!bear) { w.get(e, 'Brain').mudUntil = tick; return; }
      const L = (grid.rubs ??= []), r = rubAt(grid, job.tree), rec = { i: job.tree, e, sex: w.get(e, 'Sex')?.sex, at: tick, n: (r?.n ?? 0) + 1 };
      if (r) Object.assign(r, rec); else L.push(rec);
      if (L.length > 40) L.shift();
    },
  },
  // La vaca lame a otra: la otra se queda quieta y a veces después devuelve la lamida.
  Lick: {
    label: 'Se acerca a su compañera',
    start(ctx, e, job) {
      const { w, tick } = ctx, M = mem(ctx, e);
      job.back = !!(M.owe && tick < M.owe.until && w.has(M.owe.e, 'Health'));
      job.pal = job.back ? M.owe.e : groupOf(w, e, 9).filter(o => w.has(o, 'Health') && lifeStage(w, o) !== 'young' && !w.get(o, 'Brain').asleep).sort((a, b) => (M.pals?.[b]?.v ?? 0) - (M.pals?.[a]?.v ?? 0) + (dist(w, e, a) - dist(w, e, b)) * 0.05)[0] ?? null;
      M.owe = null; job.t = 0; job.w = 0;
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, o = job.pal;
      if (o == null || !w.has(o, 'Health') || ++job.w > 700) return 'FAIL';
      const ob = w.get(o, 'Brain');
      if (ob.aware || ob.job?.type === 'Flee') return 'DONE';
      if (dist(w, e, o) < 3) ob.hold = { until: tick + 15, label: 'Se deja lamer', score: 0.9, face: e };
      if (!beside(ctx, e, o, job, 1.2)) return job.ok === false ? 'FAIL' : 'RUNNING';
      if (!job.t) count(grid, 'lamida');
      faceTo(w, e, w.get(o, 'Position').x);
      job.label = job.back ? 'Le devuelve la lamida a su compañera' : 'Lamiendo a su compañera';
      if (job.t % 20 === 0) { relax(w, o, 0.012); relax(w, e, 0.007); const n = w.get(o, 'Needs'), m = w.get(e, 'Needs'); n.social = Math.min(1, (n.social ?? 1) + 0.03); m.social = Math.min(1, (m.social ?? 1) + 0.03); }
      return ++job.t > 130 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick, rng } = ctx, M = mem(ctx, e);
      M.lick = job.t > 40 ? days(ctx, 0.35, 0.8) : tick + 300;
      if (job.t <= 40 || !w.has(job.pal, 'Brain')) return;
      const ob = w.get(job.pal, 'Brain');
      bondPal(w.get(e, 'Brain'), job.pal, 0.08, tick); bondPal(ob, e, 0.12, tick);
      if (!job.back && rng() < 0.15 + 0.2 * mindOf(w, job.pal).social) { const m = memoOf(ob); m.owe = { e, until: tick + 400 }; m.lick = 0; }   // una de cada cuatro la devuelve
    },
  },
  // Comer hojas: la cabra se para en dos patas contra el tronco; el ciervo, las ramas bajas.
  Browse: {
    label: 'Va a comer hojas de un árbol',
    start(ctx, e, job) {
      const { grid } = ctx, i = leafBy(ctx, e);
      job.tree = i; job.t = 0; job.bush = i >= 0 && !grid.tree[i];
      job.ok = i >= 0 && goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 1200 });
      if (i >= 0 && !job.ok) ctx.w.get(e, 'Brain').noFruit = { i, until: ctx.tick + 500 };
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, n = w.get(e, 'Needs'), id = w.get(e, 'Species').id, goat = id === 'goat';
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const at = closeIn(ctx, e, job.bush ? bushFood(grid, job.tree) : treeFood(grid, job.tree), job);   // contra el tronco, donde llega a las ramas, o con el hocico en la mata
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      if (!job.at) { job.at = true; count(grid, goat ? 'cabraHojas' : id === 'deer' ? 'ciervoHojas' : `${id}Hojas`); remember(w.get(e, 'Brain'), 'food', job.tree % grid.w, (job.tree / grid.w) | 0, tick, 0.4, 'hojas'); }
      job.label = job.bush ? (id === 'rabbit' ? 'Mordisquea los brotes de una mata' : 'Come hojas de una mata') : goat ? (w.get(e, 'Sex')?.sex === 'F' ? 'Parada' : 'Parado') + ' en dos patas, come las hojas de arriba' : 'Ramoneando hojas de las ramas bajas';
      if (++job.t % 10 === 0) {
        if (!(job.bush ? grid.bush[job.tree] : grid.tree[job.tree]) || !takeLeaves(grid, job.tree, tick, 0.02)) return 'DONE';   // no quedan hojas a su alcance
        n.hunger = Math.min(1, n.hunger + 0.02);
      }
      return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
    },
  },
  // Baño de tierra: un hoyito en el suelo pelado; se echa, se revuelca y aletea. Le saca los bichos de la piel.
  DustBath: {
    label: 'Busca tierra suelta para bañarse',
    start(ctx, e, job) {
      const { grid } = ctx, s = pick(ctx, e, 5, (x, y, d) => -(grid.grass[y * grid.w + x] ?? 0) * 2 - d * 0.08 - (grid.lakeWet?.[y * grid.w + x] ? 5 : 0), true);
      job.t = 0; job.ok = !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 400 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, rng, grid } = ctx, p = w.get(e, 'Position');
      if (!job.down) { job.down = true; count(grid, 'banoTierra'); }
      w.get(e, 'Brain').resting = true;
      job.label = 'Bañándose en tierra';
      if (job.t % 22 === 4) burst(p.x, p.y + 0.1, 'dust', rng);
      return ++job.t > 210 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, v = vitalOf(w, e), M = mem(ctx, e);
      w.get(e, 'Brain').resting = false;
      if (job.t < 100) { M.dust = tick + 400; return; }
      M.dust = days(ctx, 1.6, 2.4); relax(w, e, 0.15);
      if (v) { (v.imm ??= {}).sarna = Math.max(v.imm.sarna ?? 0, tick + 2 * TPD); if (v.ill?.k === 'sarna') v.ill.sev = Math.max(0.02, v.ill.sev - 0.12); }   // limpia no se agarra la sarna
    },
  },
  // El canto del gallo.
  Crow: {
    label: 'Cantando al amanecer',
    start(ctx, e, job) {
      const { w, clock } = ctx, M = mem(ctx, e), rivals = groupOf(w, e, 14).filter(o => w.get(o, 'Sex')?.sex === 'M' && lifeStage(w, o) !== 'young');
      job.first = !rivals.some(o => rankOf(w, o) > rankOf(w, e)); job.t = 0; job.rivals = rivals.length;
      M.crow = clock.day; halt(ctx, e); count(ctx.grid, job.first ? 'cantaPrimero' : 'cantaDespues');
      job.label = job.first ? 'Canta antes que nadie: amanece' : 'Canta después del que manda';
    },
    step(ctx, e, job) {
      const p = ctx.w.get(e, 'Position');
      if (job.t % 40 === 5) floatText(p.x, p.y - 1, '¡Kikirikí!', '#ffe08a');
      job.sing = job.t % 40 < 26;
      return ++job.t > 90 ? 'DONE' : 'RUNNING';
    },
  },
  // Encontró comida buena: llama a las gallinas, picotea señalándola y espera a que coman ellas.
  Tidbit: {
    label: 'Encontró comida buena',
    start(ctx, e, job) {
      const [x, y] = tileOf(ctx.w.get(e, 'Position')), f = findBite(ctx, e, x, y);
      job.f = f; job.t = 0; job.ok = !!f && goTo(ctx, e, f.x, f.y, { maxNodes: 300 });
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, f = job.f;
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position');
      if (!job.called) {
        job.called = true; job.hens = []; count(grid, 'galloLlama');
        floatText(p.x, p.y - 0.9, '¡Toc toc toc!', '#ffe9b0');
        for (const o of groupOf(w, e, 9)) {
          const ob = w.get(o, 'Brain');
          if (ob.asleep || ob.nest || ob.clutch || w.get(o, 'Needs').hunger > 0.88 || (w.get(o, 'Sex')?.sex === 'M' && lifeStage(w, o) !== 'young')) continue;
          ob.call = { x: f.x, y: f.y, until: tick + 250, by: 'chicken', why: 'comida', e }; job.hens.push(o);
        }
        if (!job.hens.length) return 'DONE';
      }
      job.label = job.came ? 'Las deja comer primero' : 'Llama a las gallinas y les muestra la comida';
      if (!job.came && job.hens.some(o => w.has(o, 'Position') && dist(w, e, o) < 2)) { job.came = true; job.t = 120; count(grid, 'gallinaVino'); }
      return ++job.t > 220 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, M = mem(ctx, e);
      M.tid = days(ctx, 0.2, 0.45);
      if (job.came) for (const o of job.hens) if (w.has(o, 'Brain') && dist(w, e, o) < 3) bondPal(w.get(o, 'Brain'), e, 0.1, tick);   // se acuerdan de quién las llama a comer
    },
  },
  // La serpiente al sol.
  Bask: {
    label: 'Busca un lugar al sol',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain');
      const s = pick(ctx, e, 6, (x, y, d) => -shelterAt(grid, x, y) * 2 - (grid.grass[y * grid.w + x] ?? 0) * 0.6 - d * 0.08 - dangerAt(b, x, y) - (grid.lakeWet?.[y * grid.w + x] ? 5 : 0) - (coldAt(grid, x, y) ? 6 : 0), true);
      job.t = 0; job.ok = !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 500 });
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain');
      if (!job.ok) { b.noSun = tick + 300; return 'FAIL'; }
      if (walking(ctx, e)) return 'RUNNING';
      if (!job.down) { job.down = true; count(grid, 'solSerpiente'); }
      b.resting = true; job.label = 'Estirada al sol, entrando en calor';
      if (b.digest && b.digest > tick) b.digest--;                      // al sol la digestión va más rápido
      return ++job.t > 600 || warmOf(b) > 0.9 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = false; if (job.t > 0) b.noSun = ctx.tick + 200; },
  },
  // El zorro (o la víbora) que ve a la pata arrastrando un ala: presa fácil. La sigue... y ella vuela.
  Lured: {
    label: 'Persigue a una pata herida',
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), l = b.lure;
      if (!l || tick > l.until) return 'DONE';
      if (tick >= (job.repathAt ?? 0)) { goTo(ctx, e, Math.floor(l.x), Math.floor(l.y), { maxNodes: 600 }); job.repathAt = tick + 12; }
      return 'RUNNING';
    },
  },
  // Lavarse: sentado, se pasa las manos por la cara y las orejas.
  Wash: {
    label: 'Lavándose la cara',
    start(ctx, e, job) { halt(ctx, e); job.t = 0; job.n = 70 + Math.floor(ctx.rng() * 50); count(ctx.grid, 'seLava'); },
    step(ctx, e, job) { return ++job.t > job.n ? 'DONE' : 'RUNNING'; },
    end(ctx, e, job) { mem(ctx, e).wash = days(ctx, 0.25, 0.6); if (job.t > 40) relax(ctx.w, e, 0.05); },
  },
  // El conejo contento: unos saltos en el lugar, girando en el aire.
  Binky: {
    label: 'Saltando de contento',
    start(ctx, e, job) { halt(ctx, e); job.t = 0; job.n = 2 + Math.floor(ctx.rng() * 3); count(ctx.grid, 'saltoConejo'); },
    step(ctx, e, job) {
      const { w } = ctx, L = 16, k = job.t % L, p = w.get(e, 'Position');
      job.pz = k < 11 ? Math.sin(Math.PI * k / 11) * 0.55 : 0;
      if (k === 5) p.face = -(p.face ?? 1);                            // la vuelta en el aire
      return ++job.t >= job.n * L ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick, rng } = ctx; job.pz = 0;
      mem(ctx, e).binky = days(ctx, 0.3, 0.9); relax(w, e, 0.05);
      for (const o of groupOf(w, e, 4)) if (rng() < 0.4 && !w.get(o, 'Brain').asleep) { const m = memoOf(w.get(o, 'Brain')); if (tick - (m.joy ?? -1e9) > 500) { m.joy = tick; m.binky = 0; } }   // se contagia
    },
  },
};

// El zorro que caza un ratón de oído: se queda duro, apunta las orejas y salta alto para caerle encima con las manos.
// Desde la tarea de cazar (Hunt): devuelve qué hace en este tick, o null si no está saltando.
export function mousing(ctx, e, t, d, job) {
  const { w, tick, rng, grid } = ctx;
  if (job.leap) {                                                      // en el aire
    const l = job.leap, p = w.get(e, 'Position'), k = Math.min(1, ++l.k / l.n);
    p.x = l.x + (l.tx - l.x) * k; p.y = l.y + (l.ty - l.y) * k;
    job.pz = Math.sin(Math.PI * k) * l.h; job.label = '¡Salta sobre el ratón!';
    if (k < 1) return 'RUNNING';
    const hit = job.leap.hit; job.leap = null; job.pz = 0; job.jumpAt = tick + 90;
    const M = mem(ctx, e); M.jumps = (M.jumps ?? 0) + 1;
    burst(p.x, p.y + 0.1, 'dust', rng);
    if (hit) { M.hits = (M.hits ?? 0) + 1; const h = w.get(t, 'Health'); if (h) { h.hp = 0; h.cause = w.get(e, 'Species').id === 'cat' ? 'gato' : 'zorro'; } count(grid, 'saltoZorroSi'); learnHunt(w.get(e, 'Brain'), 'mouse', true); huntOver(ctx, e, t, job, true); }
    else { count(grid, 'saltoZorroNo'); const b = w.get(t, 'Brain'); if (b) { b.alarm = { x: p.x, y: p.y, at: tick, k: w.get(e, 'Species').id, by: 'mouse', cls: 'ground', panic: true }; b.nextThink = tick; } }
    return 'RUNNING';
  }
  if (w.get(t, 'Species')?.id !== 'mouse' || w.get(t, 'Carcass') || tick < (job.jumpAt ?? 0)) { job.listen = 0; return null; }
  if (d < 1.2 || d > 3.6) { job.listen = 0; return null; }
  const q = w.get(t, 'Position');
  if (!job.listen) job.wait = 22 + Math.floor(rng() * 26);
  halt(ctx, e); faceTo(w, e, q.x);
  job.label = 'Quieto, escuchando al ratón bajo el pasto';
  if (++job.listen < job.wait) return 'RUNNING';
  job.listen = 0;
  if (!grid.passable(Math.floor(q.x), Math.floor(q.y), false)) { job.jumpAt = tick + 60; return null; }
  const p = w.get(e, 'Position'), M = mem(ctx, e), moving = w.get(t, 'Mover')?.run ? 0.5 : 1;
  const odds = (0.28 + Math.min(0.3, (M.jumps ?? 0) * 0.012) + (lifeStage(w, e) === 'young' ? -0.12 : 0)) * moving;   // practicando mejora (los de verdad, de 23 a 60 %)
  const hit = rng() < odds, off = hit ? 0 : 0.7;
  job.leap = { x: p.x, y: p.y, tx: q.x + (rng() - 0.5) * off, ty: q.y + (rng() - 0.5) * off, k: 0, n: 11, h: 1 + d * 0.2, hit };
  if (!grid.passable(Math.floor(job.leap.tx), Math.floor(job.leap.ty), false)) { job.leap.tx = q.x; job.leap.ty = q.y; }
  return 'RUNNING';
}

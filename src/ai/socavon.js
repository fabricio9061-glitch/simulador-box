// El Socavón: el enano que mutó (world/mutagen.js y world/person-mutant.js). La mente que comparten los mutantes de tierra está en ai/mutant-mind.js. Lo propio de él sale de dos cosas de
// verdad: la rata topo ciega, que vive cavando, casi no ve y siente en el cuerpo los golpes del suelo (elifesciences.org/articles/78295, en.wikipedia.org/wiki/Seismic_communication), y
// la fibrodisplasia osificante, la enfermedad del «hombre de piedra»: cada lastimadura se cierra con hueso, y el cuerpo se pone más duro y más tieso (my.clevelandclinic.org/health/diseases/24476).
// · Ve poco, pero siente los pasos: al que camina lo nota de cualquier lado, también atrás. Al que se queda quieto lejos, no.
// · Cava: se mete en la tierra y va por abajo, más rápido que caminando. Arriba se ve el montículo que avanza. Sale de golpe de abajo del que busca y lo manda por el aire.
//   Pasa por abajo de las murallas, las casas y los árboles. Por abajo del agua no puede.
// · A las casas las hunde: les saca la tierra de abajo.
// · Rodeado, golpea el suelo con los dos puños, y el temblor voltea a los que tiene cerca.
// · Cada herida se le cierra con piedra: las armas le hacen cada vez menos, y él queda cada vez más lento (eth.crust). Durmiendo se le afloja.
// · Come piedra y metal. El sol le molesta: de día duerme enterrado y de noche sale.
// · Le queda el canto de la mina: cuando extraña mucho (eth.miss) vuelve de noche a donde vivía y golpea el suelo con el ritmo de antes. Nadie le contesta.
import { dozes } from './sleep.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=815';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { FIRST_LAND } from '../world/biomes.js';
import { rise } from '../world/powers.js?v=815';
import { structures } from '../world/fire.js';
import { topple } from '../world/bombs.js?v=815';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare, thud, prey, flatten } from './coloso.js?v=815';
import { foeHitting } from './struck.js?v=815';
import { mutantScores, enraged, inLair } from './mutant-mind.js?v=815';
import { spend } from './mutant-itch.js?v=815';
import { inWater } from './mutant-swim.js?v=815';
import { FOLK, around, at, dist, face, harm, memo, nameOf, near, wasText } from './folk-kit.js?v=815';

export const isSocavon = (w, e) => w.get(e, 'Species')?.id === 'socavon';
const DOWN = 16, UP = 12, UNDER = 0.105, FAR = 20, SLAM = 3.1, KNOCK = [0, 14, 28, 35, 42], BEAT = 62, SONG = BEAT * 5;   // cuánto tarda en meterse y en salir; qué tan rápido va por abajo; hasta dónde va a buscar; cuánto agarra el temblor; el ritmo de la mina
const dry = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X; return grid.inside(X, Y) && grid.map.bio[i] >= FIRST_LAND && !(grid.lakeWet?.[i]); };
const open = (grid, x, y) => dry(grid, x, y) && grid.passable(Math.floor(x), Math.floor(y), false);
const steps = (w, o, was) => { const m = w.get(o, 'Mover'), q = at(w, o); return m?.path?.length > 0 || was && Math.hypot(q.x - was[0], q.y - was[1]) > 0.015; };
// El lugar firme más cerca de ahí, para salir. La tierra se le abre donde haya lugar, nunca adentro de una casa ni en el agua.
function wayOut(grid, x, y) { for (let r = 0; r < 9; r += 0.5) for (let k = 0, n = r ? 12 : 1; k < n; k++) { const a = k / n * 6.283 + 1.57, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; if (open(grid, X, Y)) return [X, Y]; } return null; }
const mark = (grid, x, y, r, tick, k) => { (grid.furrows ??= []).push({ x, y, r, at: tick, k, s: (x * 73 + y * 131 | 0) & 63 }); if (grid.furrows.length > 160) grid.furrows.shift(); };
const DUG = new Set(['SocDig', 'SocSink', 'SocSleep']);
// Lo saca a la superficie, esté como esté.
function surface(w, grid, e, tick) { const b = w.get(e, 'Brain'), p = at(w, e), q = wayOut(grid, p.x, p.y); b.inDen = false; b.asleep = false; if (q) { p.x = q[0]; p.y = q[1]; } mark(grid, p.x, p.y, 1.1, tick, 'hole'); }

// ---- lo que decide ----
export function socavonScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, day = !clock.isNight, only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  if (b.job?.busy) return only(job, 46);
  const wet = inWater(w, grid, e), wild = enraged(M, tick), by = foeHitting(w, e, tick);
  if (M.roar && !wet) return only('SocRoar', 40);
  if (!wild && by == null && (M.rage ?? 0) < 0.34 && !(M.lair && inLair(w, e, M, 4)) && !(tick < (M.lairAt ?? 0)) && !(M.raidAt <= tick && !day) && job !== 'Savage') { M.nextAt = Math.max(M.nextAt ?? 0, tick + 30); M.wreckAt = Math.max(M.wreckAt ?? 0, tick + 30); }   // se le pasó la furia: primero se va lejos
  // Para él la noche es el día: la mente de los mutantes se la lee dada vuelta.
  mutantScores(Object.create(ctx, { clock: { value: Object.create(clock, { isNight: { value: day } }) } }), e, o); o.Scavenge = 0; if (o.MutantSwim > 1 || wet) return;
  const p = at(w, e), Z = size(w, e, tick), go = job === 'Savage' ? b.job.foe : M.foe, q = o.Savage && go != null && near(w, go) ? at(w, go) : null, d = q ? dist(p, q) : 0;
  if (o.Savage && tick >= (M.slamAt ?? 0) && around(ctx, e, p.x, p.y, 2.5 * Z, () => {}) > (by != null ? 0 : 1)) { o.SocSlam = 8.8; return; }
  if (q && d > 2.6 && d < FAR && tick >= (M.digAt ?? 0) && dry(grid, p.x, p.y) && dry(grid, q.x, q.y)) { M.aim = go; M.to = null; o.SocDig = 8.6; return; }
  const away = !M.lair || !inLair(w, e, M, 4), calm = !o.Savage && !(o.SocSink > 1) && !wild && by == null;
  if (n.hunger < (job === 'SocFeed' ? 0.97 : wild ? 0.35 : 0.8) && (!o.Savage || n.hunger < 0.3 && by == null) && (job === 'SocFeed' || tick >= (M.feedAt ?? 0))) { o.SocFeed = 7.9; return; }
  if (!calm) return; o.MutantRest = 0;
  if ((n.thirst ?? 1) < 0.2) return;
  if (away && M.lair && tick >= (M.digAt ?? 0) && Math.hypot(M.lair[0] - p.x, M.lair[1] - p.y) > 7 && job !== 'SocDig') { M.aim = null; M.to = M.lair; o.MutantGo = 0; o.SocDig = 3; return; }
  if (away && !b.asleep && n.sleep > 0.12 && (day || !M.lair)) { o.Sleep = 0; o.MutantGo = 3; return; }
  if (day || n.sleep < 0.12) { o.Sleep = 0; o.SocSleep = 3; return; }
  o.Sleep = 0; b.asleep = false;
  if (b.mutant?.home && (job === 'SocSong' || (M.miss ?? 0) >= 1 && tick >= (M.songAt ?? 0) && n.hunger > 0.2)) { o.SocSong = 2.6; return; }
}
// La veta más cercana, o nada: siempre puede arrancar la piedra de abajo.
function vein(ctx, e) { const { w, grid } = ctx, p = at(w, e), M = memo(w, e), W = grid.w; let best = -1, bd = 20; for (const i of grid.oreList ?? []) { if (!grid.ore[i] || M.noVein === i) continue; const d = Math.hypot(i % W + 0.5 - p.x, Math.floor(i / W) + 0.5 - p.y); if (d < bd) { bd = d; best = i; } } return best; }

// Ir por abajo de la tierra. job.phase: 'down' se mete · 'go' avanza hacia job.x, job.y · 'up' sale. job.sink: qué parte del cuerpo ya está bajo tierra (render/entity-render.js).
function tunnel(ctx, e, job) {
  const { w, grid, tick, rng } = ctx, p = at(w, e), b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); m.path = []; m.run = false; b.asleep = false;
  if (job.phase === 'down') {
    job.act = 'dig'; job.sink = Math.max(0, (job.k - 5) / (DOWN - 5)); if (job.k % 3 === 0) { burst(p.x + (rng() - 0.5), p.y + 0.2, 'soil', rng); burst(p.x + (rng() - 0.5) * 1.4, p.y + 0.3, 'dust', rng); }
    if (++job.k < DOWN) return 'down'; b.inDen = true; job.sink = 1; job.phase = 'go'; mark(grid, p.x, p.y, 1.1, tick, 'hole'); return 'go';
  }
  if (job.phase === 'go') {
    const dx = job.x - p.x, dy = job.y - p.y, d = Math.hypot(dx, dy), v = UNDER * (0.7 + 0.3 * size(w, e, tick)); b.inDen = true; if (d <= v) return 'there';
    const X = p.x + dx / d * v, Y = p.y + dy / d * v; if (!dry(grid, X, Y)) return 'wet'; p.x = X; p.y = Y; if (Math.abs(dx) > 0.2) p.face = dx > 0 ? 1 : -1; job.gone = (job.gone ?? 0) + v;
    if (job.gone >= 0.42) { job.gone = 0; mark(grid, p.x, p.y, 0.5, tick); if (rng() < 0.6) burst(p.x + (rng() - 0.5) * 0.7, p.y, 'soil', rng); if (rng() < 0.25) thud(grid, p.x, p.y, 0.6); }
    return 'go';
  }
  job.act = 'rise'; job.k++; job.sink = Math.max(0, 1 - job.k / 7); return job.k < UP ? 'up' : 'out';
}
function emerge(ctx, e, job) {                                              // sale de golpe, y lo que esté arriba vuela
  const { w, grid, tick, rng } = ctx, p = at(w, e), o = wayOut(grid, p.x, p.y); surface(w, grid, e, tick); if (!o) return 0;
  job.phase = 'up'; job.k = 0; job.sink = 1; job.act = 'rise'; job.hitAt = tick; thud(grid, p.x, p.y, 3); flatten(grid, p.x, p.y, 1.2 * size(w, e, tick), tick, rng); for (let k = 0; k < 7; k++) { burst(p.x + (rng() - 0.5) * 1.8, p.y + (rng() - 0.5) * 0.8, 'soil', rng); burst(p.x + (rng() - 0.5) * 2, p.y, 'dust', rng); }
  let hit = 0; around(ctx, e, p.x, p.y, 1.45 * size(w, e, tick), (q, d, max) => {
    hit++; const dead = harm(ctx, e, q, (48 + max * 0.16) * (d < 0.8 ? 1 : 0.6), 0.45); if (dead || max > 420 || w.has(q, 'Critter')) return;
    const c = at(w, q), l = Math.hypot(c.x - p.x, c.y - p.y) || 1; rise(w, grid, { e: q }, { by: null, vz: 0.26 * vigor(w.get(e, 'Brain'), tick) ** 0.3, vx: (c.x - p.x) / l * 0.05, vy: (c.y - p.y) / l * 0.03 });
  });
  scare(w, grid, e, tick, 10, 'socavon'); count(grid, hit ? 'socavonAcierta' : 'socavonSale'); return hit;
}
const endDig = (ctx, e, job) => { const { w, grid, tick } = ctx; if (w.get(e, 'Brain').inDen) surface(w, grid, e, tick); job.busy = false; };

export const SOCAVON_JOBS = {
  // Lo primero: se toca la cara. También ruge cada vez que se descarga.
  SocRoar: {
    label: 'Se toca la cara: es de piedra',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = job.first ? 'look' : 'roar'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e), t0 = job.first ? 44 : 6; job.t++;
      if (job.t === t0) { job.act = 'roar'; job.label = job.first ? 'Quiere cantar y le sale un derrumbe' : 'Ruge, y tiembla el suelo'; floatText(p.x, p.y - 4.4, '¡BRRRRUUUM!', '#d8c8b0'); scare(w, grid, e, tick, 22, 'socavon'); thud(grid, p.x, p.y, 2); count(grid, 'socavonRuge'); }
      return job.t < t0 + 46 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
  // Se mete en la tierra, va por abajo hasta donde siente los pasos y sale de golpe. Con to: solo viaja, y sale tranquilo.
  SocDig: {
    label: 'Se mete en la tierra',
    start(ctx, e, job) { const { w } = ctx, M = memo(w, e), f = M.aim, q = f != null && near(w, f) ? at(w, f) : null; job.foe = q ? f : null; job.trip = !q; const t = q ?? (M.to && { x: M.to[0], y: M.to[1] }); job.ok = !!t; if (!t) return; job.x = t.x; job.y = t.y; job.phase = 'down'; job.k = job.t = 0; job.busy = true; job.felt = ctx.tick; face(w, e, t.x); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok) return 'FAIL'; job.t++;
      if (job.phase === 'go' && job.foe != null) {
        if (!near(w, job.foe)) job.foe = null; else { const q = at(w, job.foe); if (steps(w, job.foe, job.was)) { job.x = q.x; job.y = q.y; job.felt = tick; } job.was = [q.x, q.y]; }
        job.label = job.foe == null ? 'Bajo tierra: perdió los pasos' : tick - job.felt > 25 ? 'Bajo tierra, espera oír un paso' : `Va por abajo de la tierra, hacia los pasos de ${nameOf(w, job.foe)}`;
      } else if (job.phase === 'go') job.label = 'Va por abajo de la tierra';
      const r = tunnel(ctx, e, job);
      if (r === 'there' && !job.trip && !job.off && tick - job.felt > 25) { job.off = true; job.x += (rng() - 0.5) * 2.4; job.y += (rng() - 0.5) * 1.8; return 'RUNNING'; }   // se quedó quieto: ya no sabe bien dónde está
      if (r === 'there' || r === 'wet' || r === 'go' && job.t > 420) { const n = emerge(ctx, e, job); job.label = n ? 'Sale de abajo de la tierra y lo manda por el aire' : 'Sale de abajo de la tierra'; count(grid, 'socavonCava'); if (r === 'wet' && job.foe != null) (memo(w, e).skip ??= {})[job.foe] = tick + 400; }
      return r === 'out' ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { endDig(ctx, e, job); const M = memo(ctx.w, e); M.digAt = ctx.tick + (job.trip ? 200 : 40 + Math.round(ctx.rng() * 50)); M.aim = null; },
  },
  // Con varios encima: los dos puños al suelo, y tiembla todo alrededor.
  SocSlam: {
    label: 'Levanta los dos puños',
    start(ctx, e, job) { const m = ctx.w.get(e, 'Mover'); m.path = []; m.run = false; job.t = 0; job.busy = true; job.act = 'pound'; job.next = ctx.tick + 13; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), R = SLAM * size(w, e, tick); if (tick === job.next) {
        job.hitAt = tick; job.label = 'Golpea el suelo y tiembla todo'; thud(grid, p.x, p.y, 4.4); mark(grid, p.x, p.y, R, tick, 'crack'); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; burst(p.x + Math.cos(a) * R * 0.7, p.y + Math.sin(a) * R * 0.5, k % 2 ? 'dust' : 'soil', rng); }
        around(ctx, e, p.x, p.y, R, (q, d, max) => { if (harm(ctx, e, q, 16 + max * 0.09, 0.35) || max > 420 || w.has(q, 'Critter')) return; const c = at(w, q), l = Math.hypot(c.x - p.x, c.y - p.y) || 1; rise(w, grid, { e: q }, { by: null, vz: 0.13, vx: (c.x - p.x) / l * 0.09, vy: (c.y - p.y) / l * 0.06 }); }); count(grid, 'socavonTiembla');
      }
      return tick < job.next + 12 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { job.busy = false; memo(ctx.w, e).slamAt = ctx.tick + 110 + Math.round(ctx.rng() * 80); },
  },
  // Va por abajo hasta la casa y le saca la tierra: se hunde sola.
  SocSink: {
    label: 'Se mete en la tierra para hundir una casa',
    start(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), s = [...structures(w, grid).values()].find(q => q.e === M.house) ?? prey(ctx, e, M); job.ok = !!s; job.t = 0; if (!s) return;
      job.house = s.e; job.town = s.st.village ?? 0; job.x = s.ax + 0.5; job.y = s.ay + 0.3; job.phase = 'down'; job.k = 0; face(w, e, job.x);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), p = at(w, e); if (!job.ok) return 'FAIL'; if (++job.t > 700) return 'FAIL'; job.busy = job.phase !== 'go' || job.dig > 0;
      const gone = !w.has(job.house, 'Structure') || w.get(job.house, 'Structure').kind === 'ruin';
      if (job.dig > 0) {
        if (job.dig % 7 === 0) { thud(grid, p.x, p.y, 1.5); burst(p.x + (rng() - 0.5) * 2, p.y + 0.4, 'dust', rng); burst(p.x + (rng() - 0.5) * 2, p.y + 0.4, 'soil', rng); }
        if (--job.dig > 0 && !gone) return 'RUNNING'; job.dig = 0; const s = [...structures(w, grid).values()].find(q => q.e === job.house);
        if (s && !gone) {
          const R = grid.colosoNews ??= { news: [], destroyed: false }, inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (s.st.owners?.includes(o) || b.job?.tav === s.e); });
          topple(w, grid, s, { wreck: false }, false, R, 'socavon'); thud(grid, p.x, p.y, 3.6); floatText(job.x, job.y - 1.6, '¡BRRUM!', '#d8c8b0'); mark(grid, job.x, job.y + 0.5, 1.7, tick, 'hole');
          for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.2 + rng() * 0.35); H.cause = 'socavon'; b.asleep = false; b.nextThink = tick; }
          if (!(tick < (M.toldAt ?? 0))) { R.news.push([job.town, 'socavon']); M.toldAt = tick + TPD; } M.rage = Math.max(0, (M.rage ?? 0) - 0.12); spend(M); scare(w, grid, e, tick, 12, 'socavon'); count(grid, 'colosoRompeCasa'); job.done = true;
        }
        job.x = p.x + (rng() < 0.5 ? -1.6 : 1.6); job.y = p.y + 1.6; job.phase = 'go'; return 'RUNNING';
      }
      if (gone && !job.done && job.phase === 'down') return 'DONE';
      const r = tunnel(ctx, e, job); if (job.phase === 'go') job.label = job.done ? 'Vuelve a salir' : 'Va por abajo de la tierra hacia una casa';
      if (r === 'there' && !job.done && !gone) { job.dig = 34; job.label = 'Le saca la tierra a una casa, desde abajo'; }
      else if (r === 'there' || r === 'wet' || r === 'go' && job.t > 520) { emerge(ctx, e, job); job.label = 'Sale de abajo de la tierra'; }
      return r === 'out' ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { endDig(ctx, e, job); const M = memo(ctx.w, e), t = ctx.tick; M.wreckAt = t + (!job.done ? 260 : enraged(M, t) || M.town != null ? 30 : 220); M.house = null; M.turn = false; if (!job.done) M.rage = (M.rage ?? 0) * 0.7; if ((M.rage ?? 0) <= 0.34 && job.done && M.town != null) { M.roar = true; M.town = null; } },
  },
  // Se come una veta a manotazos. Si no hay ninguna cerca, arranca la piedra que hay abajo de la tierra.
  SocFeed: {
    label: 'Busca piedra para comer',
    start(ctx, e, job) {
      const { w, grid } = ctx, W = grid.w, i = vein(ctx, e); job.t = 0; job.ok = true; job.vein = i; if (i < 0) return; job.x = i % W + 0.5; job.y = Math.floor(i / W) + 0.5;
      if (Math.hypot(at(w, e).x - job.x, at(w, e).y - job.y) > 1.8 && !goTo(ctx, e, i % W, Math.floor(i / W), { adjacent: true, maxNodes: 3000 })) { memo(w, e).noVein = i; job.vein = -1; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), n = w.get(e, 'Needs'), V = job.vein; if (++job.t > 1100 || n.hunger >= 0.97) return 'DONE';
      if (V >= 0 && walking(ctx, e)) return 'RUNNING'; if (V >= 0 && (!grid.ore[V] || Math.hypot(p.x - job.x, p.y - job.y) > 2.6)) return 'DONE';
      const X = V >= 0 ? job.x : p.x + (p.face ?? 1) * 1.2, Y = V >= 0 ? job.y : p.y + 0.1; face(w, e, X); job.eating = true; job.label = V >= 0 ? 'Arranca la roca a tirones y se la come' : 'Escarba y se come la piedra de abajo';
      if ((job.bite = (job.bite ?? 0) + 1) % 22 === 0) {
        burst(X, Y, 'dust', rng); burst(X, Y - 0.2, V >= 0 ? 'stone' : 'soil', rng); thud(grid, X, Y, 0.8); n.hunger = Math.min(1, n.hunger + (V >= 0 ? 0.09 : 0.035)); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.008); count(grid, V >= 0 ? 'socavonVeta' : 'socavonPiedra');
        if (V >= 0 && job.bite % 44 === 0 && --grid.oreLeft[V] <= 0) { grid.ore[V] = 0; grid.oreLeft[V] = 0; const k = grid.oreList.indexOf(V); if (k >= 0) grid.oreList.splice(k, 1); grid.oreVersion = (grid.oreVersion ?? 0) + 1; return 'DONE'; }
      }
      return 'RUNNING';
    },
    end(ctx, e, job) { memo(ctx.w, e).feedAt = ctx.tick + (job.eating ? 6 : 90); },
  },
  // De día duerme enterrado. Al que camina por arriba lo siente igual.
  SocSleep: {
    label: 'Se entierra para dormir',
    start(ctx, e, job) { job.t = 0; job.phase = 'down'; job.k = 0; const p = at(ctx.w, e); job.x = p.x; job.y = p.y; },
    step(ctx, e, job) {
      const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memo(w, e); job.busy = job.phase !== 'go';
      if (job.phase !== 'go') { const r = tunnel(ctx, e, job); return r === 'out' ? 'DONE' : 'RUNNING'; }
      job.t++; b.inDen = true; b.asleep = dozes(b, n); b.resting = !b.asleep; job.label = b.asleep ? 'Duerme enterrado, lejos del sol' : 'Espera enterrado a que se vaya el sol'; if (M.crust) M.crust = Math.max(0, M.crust - 0.00012);
      let who = false; if (tick % 20 === e % 20 && M.lair && inLair(w, e, M, 4) && tick >= (M.wokeAt ?? 0)) around(ctx, e, at(w, e).x, at(w, e).y, 5, o => { if (!who && steps(w, o)) { who = true; M.foe = o; } });
      if (who) { M.wokeAt = tick + 700; M.nextAt = tick; count(grid, 'socavonDespierta'); }
      if (who || !clock.isNight && clock.hour < 6 || clock.isNight && n.sleep > 0.7 || n.hunger < 0.12 || (n.thirst ?? 1) < 0.15) { b.asleep = b.resting = false; emerge(ctx, e, job); job.label = who ? 'Sintió pasos arriba: sale' : 'Sale de la tierra'; job.busy = true; }
      return 'RUNNING';
    },
    end: endDig,
  },
  // El canto de la mina, a golpes. Nadie le contesta, y se enfurece.
  SocSong: {
    label: 'Camina hacia un lugar que le suena',
    start(ctx, e, job) { const { w } = ctx, H = w.get(e, 'Brain').mutant.home, p = at(w, e); job.t = job.k = 0; job.x = H[0]; job.y = H[1]; job.ok = Math.hypot(p.x - job.x, p.y - job.y) < 5 || goTo(ctx, e, Math.floor(job.x), Math.floor(job.y + 1), { adjacent: true, maxNodes: 9000 }); },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx, p = at(w, e); if (!job.ok || ++job.t > 2600) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING'; if (Math.hypot(p.x - job.x, p.y - job.y) > 6) return 'FAIL';
      job.act = 'knock'; job.label = 'Golpea el suelo con el ritmo del canto de la mina'; const u = job.k++ % BEAT; job.beat = KNOCK.findIndex(q => u >= q - 7 && u < q + 4); job.u = job.beat < 0 ? null : u - KNOCK[job.beat];
      if (KNOCK.includes(u)) { thud(grid, p.x, p.y, 0.9); burst(p.x + (p.face ?? 1), p.y + 0.2, 'dust', rng); if (u === 0) floatText(p.x, p.y - 3.6, 'Tum... tum...', '#d8c8b0'); } if (job.k === 2) count(grid, 'socavonCanta');
      return job.k < SONG ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const { w, tick, rng } = ctx, M = memo(w, e); if (job.k >= SONG) M.miss = 0; else M.songAt = tick + Math.round((0.1 + rng() * 0.2) * TPD);   // si no pudo llegar, prueba más tarde
      if (job.k >= SONG) { M.roar = true; M.wild = Math.max(M.wild ?? 0, tick + 450); M.wreckAt = 0; } },
  },
};

FOLK.socavon = {
  first: M => { M.roar = 'first'; M.crust = 0; }, forget: ['crust', 'digAt', 'slamAt', 'feedAt', 'songAt', 'noVein', 'aim', 'to', 'wokeAt', 'pace'],
  always(ctx, e, M, b) {                                                    // lo sacaron de su tarea estando abajo, o se abrió una partida guardada con él debajo de una casa: sale
    const { w, grid, tick } = ctx, p = at(w, e), dug = DUG.has(b.job?.type) && b.job.phase === 'go';
    if (!dug && (b.inDen || tick % 20 === e % 20 && !w.has(e, 'Carcass') && !w.get(e, 'Mover')?.aloft && dry(grid, p.x, p.y) && !grid.passable(Math.floor(p.x), Math.floor(p.y), false))) surface(w, grid, e, tick);
  },
  hurt(ctx, e, M, v) {                                                      // cada herida se le cierra con piedra
    const { w } = ctx, H = w.get(e, 'Health'), was = Math.floor((M.crust ?? 0) * 3); if (H.hp > 0 && !w.has(e, 'OnFire')) H.hp = Math.min(H.max, H.hp + v * (0.25 + 0.35 * (M.crust ?? 0))); M.crust = Math.min(1, (M.crust ?? 0) + v / H.max * 1.5);
    if (Math.floor(M.crust * 3) > was) { const p = at(w, e); floatText(p.x, p.y - 3.6, '¡Crrrk!', '#d8c8b0'); burst(p.x, p.y - 1.4, 'dust', ctx.rng); count(ctx.grid, 'socavonPiel'); }
  },
  step(ctx, e, M) { const g = ctx.w.get(e, 'Genes'); M.pace ??= g.speed ?? 1; g.speed = M.pace * (1 - 0.3 * (M.crust ?? 0)); },   // tieso: con tanta piedra encima anda más lento
  back(w, e, M) { if (M.pace) w.get(e, 'Genes').speed = M.pace; },
};

export function socavonThought(w, e) {
  if (!isSocavon(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job, n = b.mutant?.who?.name?.split(' ')[0] ?? '';
  if (b.morph) return b.morph.dir > 0 ? 'Se me duerme la piel. ¡Se me pone de piedra!' : 'La piedra se afloja. Siento el aire otra vez.';
  switch (j?.type) {
    case 'SocRoar': return j.act === 'look' ? 'Esto no es mi barba. Es roca.' : 'Quise cantar. Salió un derrumbe.';
    case 'SocDig': return j.trip ? 'Abajo no hay sol. Abajo está bien.' : j.phase === 'go' ? 'Pasos. Los siento en los dientes.' : 'La tierra se abre sola.';
    case 'SocSink': return j.dig > 0 ? 'Una viga. Otra viga. Ya cede.' : 'Arriba hay una casa. Pesa.';
    case 'SocSlam': return '¡Que tiemble! ¡Que se caigan!';
    case 'SocFeed': return j.vein >= 0 ? 'Hierro. Cruje rico.' : 'Tierra, tierra, piedra. Piedra.';
    case 'SocSleep': return b.asleep ? null : 'La luz pincha. Para abajo.';
    case 'SocSong': return j.act === 'knock' ? j.k > SONG * 0.6 ? 'Nadie contesta. ¡Nadie!' : 'Tum, tum, tum. Alguien tiene que contestar.' : 'Por acá se bajaba a la mina.';
    case 'Savage': return w.has(j.foe, 'Person') ? 'Blando. Se mueve. Aplastarlo.' : 'Pisa mi techo.';
    case 'MutantSeek': return 'Un golpeteo lejos. Voy a hacerlo callar.';
    case 'MutantGo': return 'Un lugar sin pasos. Uno solo.';
  }
  if (b.asleep) return null; return n ? `${n}... Así le decían a alguien en la mina.` : 'Abajo se oía martillar.';
}
export function socavonText(w, e) {
  if (!isSocavon(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), c = M.crust ?? 0;
  return `${wasText(b)}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno lo volvió de piedra. Casi no ve, pero siente los pasos de cualquiera, y viaja por abajo de la tierra. Quedarse quieto ayuda a que no te encuentre.'}${c > 0.66 ? ' Tiene tantas heridas cerradas con roca que casi no se dobla.' : c > 0.3 ? ' Las heridas se le cerraron con roca.' : ''}${kidText(b)}${(M.rage ?? 0) > 0.34 ? ' Está enfurecido.' : ''}`;
}

// El alce, como vive de verdad (Animal Diversity Web; Alaska Department of Fish and Game; los estudios de lobos y alces de Isle Royale):
// · Anda solo. La hembra con cría no quiere a otro alce cerca. Solo se juntan en la brama, una vez por año.
// · Come ramitas: en la nieve, las puntas de los pinos y los sauces, y corteza cuando no queda otra cosa. Alcanza muy alto.
// · En la nieve no necesita agua: come nieve.
// · Al lado del agua mete la cabeza y arranca las plantas de abajo.
// · El calor lo cansa enseguida: se echa a la sombra.
// · En la brama el macho cava un pozo con las patas, lo orina y se revuelca; brama, y la hembra contesta con un gemido y va. Los machos miden las astas.
// · Contra los lobos, muchas veces no corre: se planta y patea con las patas de adelante. De los que se plantaron, los lobos no mataron a ninguno.
import { kinds } from '../core/kinds.js';
import { armsLength, slide } from './fight-moves.js?v=949';
import { phaseOf } from '../core/calendar.js?v=949';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { hotNow } from '../world/climate.js';
import { drinkableNear } from '../world/lakes.js';
import { dislike } from '../world/habitat.js';
import { frostTile } from '../world/frost.js';
import { inHeat, rutting } from '../systems/reproduction.js';
import { fightBack } from './fight.js';
import { tileOf, threatNear } from './senses.js';
import { mindOf, dangerAt, remember } from './mind.js';
import { memoOf, count, treeBy, leavesLeft, takeLeaves } from './ethology.js';
import { closeIn, treeFood } from './reach.js';
import { makeRoom } from './big-game.js?v=949';
import { goTo, walking } from './meerkats.js';

const TREE = 12, NEAR = 7, HEAR = 45;                                     // hasta dónde ve un árbol para comer; a cuánto ya decide si se planta; hasta dónde se oye la brama
export const isMoose = (w, e) => w.get(e, 'Species')?.id === 'moose';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const grown = (w, e) => lifeStage(w, e) !== 'young';
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
function* moose(w) { for (const e of kinds(w, 'moose', k => k === 'moose', 'Health', 'Brain')) if (!w.has(e, 'Carcass')) yield e; }
const calfOf = (w, e, r = 9) => { for (const o of moose(w)) if (w.get(o, 'Family')?.mother === e && !grown(w, o) && dist(w.get(o, 'Position'), w.get(e, 'Position')) < r) return o; return null; };
const kin = (w, a, b) => w.get(a, 'Family')?.mother === b || w.get(b, 'Family')?.mother === a;

// Un árbol con ramitas a su altura: no el que está del otro lado de donde no le gusta estar, ni donde lo asustaron.
function twigTree({ w, grid, tick }, e) {
  const [x, y] = tileOf(w.get(e, 'Position')), b = w.get(e, 'Brain'), no = memoOf(b).noTree;
  const good = most => treeBy(grid, x, y, TREE, (i, tx, ty) => i !== no && leavesLeft(grid, i, tick) > 0.1 && dangerAt(b, tx, ty) < 0.5 && dislike(grid, 'moose', x, y, tx, ty, b.likes) < most);
  const near = good(0.1); return near >= 0 || w.get(e, 'Needs').hunger > 0.5 ? near : good(0.6);   // primero los de la nieve; recién con hambre sale a buscar afuera
}
// El otro alce grande que se le vino encima fuera de la brama.
function crowding(w, e) {
  const p = w.get(e, 'Position'); let best = null, bd = calfOf(w, e) != null ? 7 : 3.5;
  for (const o of moose(w)) { if (o === e || !grown(w, o) || kin(w, e, o)) continue; const d = dist(w.get(o, 'Position'), p); if (d < bd) { bd = d; best = o; } }
  return best;
}
// ¿Se planta o corre? Lo decide una vez por susto: el tranquilo y valiente, la madre con su cría al lado y el que está sano se plantan más.
function stands(ctx, e, M) {
  const { w, tick, rng } = ctx;
  if (M.stood && tick < M.stood.until) return M.stood.yes;
  const m = mindOf(w, e), h = w.get(e, 'Health');
  const yes = h.hp > h.max * 0.35 && rng() < 0.3 + 0.45 * m.bold - 0.2 * m.nervous + (calfOf(w, e) != null ? 0.35 : 0);
  M.stood = { yes, until: tick + 500 }; return yes;
}

// El cazador que deja de insistir: se aleja, y por un rato no vuelve a cazar por ahí.
function backOff(w, o, p, tick, rest) {
  const b = w.get(o, 'Brain'); if (!b) return;
  b.retreat = { x: p.x, y: p.y, until: tick + 220 }; b.packHunt = null; (b.cooldown ??= {}).Hunt = tick + rest; remember(b, 'danger', p.x, p.y, tick, 0.5, 'moose'); b.nextThink = tick;
}
// ¿Ese lo está cazando a él? ¿Y ya se va?
const after = (w, o, e, tick) => { const b = w.get(o, 'Brain'); return !!b && (b.job?.type === 'Hunt' && b.job.target === e || b.packHunt?.t === e && tick < b.packHunt.until); };
const going = (w, o, tick) => { const b = w.get(o, 'Brain'); return !!b && (tick < (b.retreat?.until ?? 0) || b.job?.type === 'Retreat' || b.job?.type === 'Flee' || b.job?.type === 'LeadAway'); };
// Cuántos de esos cazadores lo están rodeando, sin contar a los que ya se van.
function packOn(w, a, p, tick) {
  const id = w.get(a, 'Species').id; let n = 0;
  for (const o of w.query('Species', 'Brain', 'Health')) if (w.get(o, 'Species').id === id && grown(w, o) && !(tick < (w.get(o, 'Brain').retreat?.until ?? 0)) && dist(w.get(o, 'Position'), p) < 10) n++;
  return n;
}

export function mooseScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, adult = grown(w, e), p = w.get(e, 'Position');
  if (o.FleeFire > 0 || w.has(e, 'Livestock')) return;
  const t = o.Flee > 0 || job === 'StandGround' ? threatNear(w, e) : null, who = t && w.get(t.e, 'Species')?.id;
  if (adult && t && who !== 'human' && (t.d < NEAR || job === 'StandGround') && !(M.calm?.e === t.e && tick < M.calm.until && !after(w, t.e, e, tick)) && stands(ctx, e, M)) { for (const k in o) o[k] = 0; o.StandGround = 4; return; }
  if (o.Flee > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9) return;
  if (!adult && w.has(w.get(e, 'Family')?.mother, 'Health') && n.hunger > 0.5) return;   // la cría mama y copia a la madre
  // Ramitas antes que pasto.
  if (n.hunger < (job === 'Twigs' ? 0.97 : 0.85) && (job === 'Twigs' || tick >= (M.twigAt ?? 0))) {
    if (job === 'Twigs' || twigTree(ctx, e) >= 0) o.Twigs = (1 - n.hunger) ** 2 * 1.6 + 0.3; else M.twigAt = tick + 80;
  }
  // En la nieve no necesita ir hasta una laguna: come nieve.
  if (frostTile(grid, tileOf(p)[1] * grid.w + tileOf(p)[0]) && (n.thirst ?? 1) < (job === 'EatSnow' ? 0.95 : 0.6)) o.EatSnow = job === 'EatSnow' ? 0.95 : Math.max(0.5, o.Drink ?? 0);
  if (frostTile(grid, tileOf(p)[1] * grid.w + tileOf(p)[0])) o.Drink = 0;
  const [x, y] = tileOf(p), fine = n.hunger > 0.25 && (n.thirst ?? 1) > 0.25 && n.energy > 0.15 && !b.aware;
  if (n.hunger < 0.9 && !b.aware && (job === 'WaterPlants' || tick >= (M.plantsAt ?? 0) && !frostTile(grid, y * grid.w + x) && drinkableNear(grid, x, y))) o.WaterPlants = job === 'WaterPlants' ? 0.9 : 0.6;
  if (fine && (hotNow(grid, clock.hour) || b.cal > 0.15) && !frostTile(grid, y * grid.w + x) && (job === 'Shade' || tick >= (M.shadeAt ?? 0))) o.Shade = job === 'Shade' ? 0.7 : 0.55;
  if (!adult || !fine) return;
  // La brama.
  if (phaseOf(tick) === 2) {
    if (!fem(w, e) && rutting(w, e, tick)) o.RutPit = job === 'RutPit' ? 1.3 : tick >= (M.pitAt ?? 0) ? 0.45 : 0;
    const c = M.call; if (c && (tick > c.until || !w.has(c.e, 'Health'))) M.call = null; else if (c && (fem(w, e) ? inHeat(w, e, tick) : rutting(w, e, tick))) o.AnswerCall = job === 'AnswerCall' ? 0.9 : 0.62;
    return;
  }
  if (job === 'KeepApart' || tick >= (M.apartAt ?? 0)) { const c = job === 'KeepApart' ? 1 : crowding(w, e); if (c != null) o.KeepApart = job === 'KeepApart' ? 0.7 : 0.5; else M.apartAt = tick + 30; }
}

export const MOOSE_JOBS = {
  // Estira el cuello y arranca las puntas de las ramas. Si el árbol ya está pelado hasta donde llega, le come la corteza.
  Twigs: {
    label: 'Va a comer ramitas de un árbol',
    start(ctx, e, job) {
      const i = twigTree(ctx, e), W = ctx.grid.w; job.tree = i; job.t = 0;
      job.ok = i >= 0 && goTo(ctx, e, i % W, (i / W) | 0, { adjacent: true, maxNodes: 1200 });
      if (!job.ok) { const M = memoOf(ctx.w.get(e, 'Brain')); M.noTree = i; M.twigAt = ctx.tick + 150; }
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'), at = treeFood(grid, job.tree), c = closeIn(ctx, e, at, job);
      if (c !== 'there') return c === 'no' ? 'FAIL' : 'RUNNING';
      if (!grid.tree[job.tree]) return 'DONE';
      if (!job.t) { count(grid, 'alceRamonea'); remember(w.get(e, 'Brain'), 'food', at.x, at.y, tick, 0.6, 'ramitas'); }
      job.label = job.bark ? 'Pela la corteza con los dientes de abajo' : 'Come las puntas de las ramas';
      if (job.t % 30 === 8) burst(at.x, at.y - 1.8, 'leaf', rng);
      if (++job.t % 10 === 0) {
        if (takeLeaves(grid, job.tree, tick, 0.03)) n.hunger = Math.min(1, n.hunger + 0.026);
        else if (n.hunger < 0.6 && !job.bark) { job.bark = job.t; count(grid, 'alceCorteza'); }
        else if (job.bark && job.t - job.bark < 90) n.hunger = Math.min(1, n.hunger + 0.012);
        else return 'DONE';
      }
      return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).twigAt = ctx.tick + 40; },
  },
  // Después de tomar se queda en la orilla y come lo que crece abajo del agua.
  WaterPlants: {
    label: 'Mete la cabeza en el agua y arranca plantas',
    start(ctx, e, job) { const q = drinkableNear(ctx.grid, ...tileOf(ctx.w.get(e, 'Position'))); job.t = 0; job.ok = !!q; ctx.w.get(e, 'Mover').path = []; const p = ctx.w.get(e, 'Position'), [x, y] = tileOf(p), wet = d => ctx.grid.inside(x + d, y) && ctx.grid.lakeWet?.[y * ctx.grid.w + x + d]; if (wet(1)) p.face = 1; else if (wet(-1)) p.face = -1; },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx, n = w.get(e, 'Needs'), p = w.get(e, 'Position'); if (!job.ok) return 'FAIL';
      if (!job.t) count(grid, 'alcePlantasDeAgua');
      job.up = ++job.t % 110 > 80; job.label = job.up ? 'Mastica con el agua chorreándole del hocico' : 'Mete la cabeza en el agua y arranca plantas';
      if (job.t % 110 === 81) burst(p.x + (p.face ?? 1) * 0.7, p.y - 0.2, 'splash', rng);
      if (job.t % 10 === 0 && job.up) n.hunger = Math.min(1, n.hunger + 0.03);
      return job.t > 450 || n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).plantsAt = ctx.tick + 0.4 * TPD; },
  },
  EatSnow: {
    label: 'Come nieve para sacarse la sed',
    start(ctx, e, job) { job.t = 0; ctx.w.get(e, 'Mover').path = []; count(ctx.grid, 'alceComeNieve'); },
    step(ctx, e, job) { const n = ctx.w.get(e, 'Needs'); if (++job.t > 20) n.thirst = Math.min(1, (n.thirst ?? 1) + 0.004); return n.thirst >= 0.95 || job.t > 200 ? 'DONE' : 'RUNNING'; },
  },
  Shade: {
    label: 'Tiene calor: busca la sombra de un árbol',
    start(ctx, e, job) { const { w, grid } = ctx, [x, y] = tileOf(w.get(e, 'Position')), i = treeBy(grid, x, y, 14, () => true); job.t = 0; job.lie = false; job.ok = i >= 0 && goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 900 }); },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (!job.lie) { job.lie = true; count(ctx.grid, 'alceSombra'); }
      job.label = 'Echado a la sombra: el calor lo cansa'; return ++job.t > 500 || !hotNow(ctx.grid, ctx.clock.hour) && !(ctx.w.get(e, 'Brain').cal > 0.04) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).shadeAt = ctx.tick + 250; },
  },
  // Se planta frente al que lo quiere cazar, con las orejas para atrás. Si se arrima, patea. El que no lo ve correr se cansa y se va.
  StandGround: {
    label: '¡Se planta y no corre!',
    start(ctx, e, job) { job.t = 0; job.kick = 0; job.hit = 0; job.far = 0; ctx.w.get(e, 'Mover').path = []; count(ctx.grid, 'alceSePlanta'); const p = ctx.w.get(e, 'Position'); floatText(p.x, p.y - 1.6, '¡Bruuf!', '#ffd98a'); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), M = memoOf(w.get(e, 'Brain')), t = threatNear(w, e), h = w.get(e, 'Health');
      if (job.kick > 0) job.kick--;
      if (h.hp < h.max * 0.3) { M.stood = { yes: false, until: tick + 600 }; return 'DONE'; }   // muy herido: ahora sí, corre
      if (!t) return ++job.far > 40 ? 'DONE' : 'RUNNING';
      job.far = 0; job.t++;
      const q = w.get(t.e, 'Position'), fb = w.get(t.e, 'Brain'), d = dist(p, q); p.face = q.x >= p.x ? 1 : -1; job.foe = t.e; job.close = d < 1.9;
      const hunts = after(w, t.e, e, tick), gone = going(w, t.e, tick);
      if (job.close && !gone) { const L = armsLength(w, e, t.e); slide(ctx, e, q.x - p.face * L, q.y, 0.03); }   // se acomoda de frente para que la patada llegue
      job.label = job.kick > 0 ? 'Patea con las patas de adelante' : hunts ? '¡Se planta y no corre!' : 'Bufa y agacha las orejas: que nadie se arrime';
      // Al que pasa sin cazarlo primero le avisa, y el otro decide si le hace lugar (ai/big-game.js). Al que se va no le pega.
      if (!hunts && !gone && fb && d < 4.5 && job.told !== t.e) { job.told = t.e; job.toldAt = tick; floatText(p.x, p.y - 1.6, '¡Bruuf!', '#ffd98a'); makeRoom(ctx, t.e, e); }
      if (d < 1.9 && !job.kick && !gone && (hunts || tick - (job.toldAt ?? tick) > 40)) {
        job.kick = 34; const r = fightBack(w, rng, tick, t.e, e, { cornered: true }); if (r) {
          job.hit++; count(grid, 'alcePatea'); burst(q.x, q.y, 'dust', rng);
          if (r.dead) return 'RUNNING';
          if (r.quit) { backOff(w, t.e, p, tick, 900); count(grid, 'loboDesiste'); return 'RUNNING'; }   // le dolió y no quiere más: se va, y los demás deciden por su cuenta
        }
      }
      // Cada uno de los que lo cazan espera lo que le da su paciencia: el valiente y el que tiene hambre, más. Uno o dos solos, poco: así no pueden con él.
      if (job.t % 10 === 0) {
        const n = packOn(w, t.e, p, tick) > 2 ? 1 : 0.35; let on = 0;
        for (const o of w.query('Species', 'Brain', 'Health')) {
          if (!after(w, o, e, tick) || dist(w.get(o, 'Position'), p) > 9) continue;
          if (job.t > (160 + 260 * mindOf(w, o).bold + 120 * (1 - (w.get(o, 'Needs')?.hunger ?? 1))) * n / (1 + 0.5 * job.hit)) { backOff(w, o, p, tick, 500); count(grid, 'alceLosCansa'); } else on++;
        }
        if (on) job.quiet = 0; else if ((job.quiet = (job.quiet ?? 0) + 10) > 120) { M.calm = { e: t.e, until: tick + 400 }; return 'DONE'; }   // nadie lo caza: sigue con lo suyo
      }
      return 'RUNNING';
    },
  },
  // El pozo de la brama: cava, orina, se revuelca y brama. Lo oyen de lejos.
  RutPit: {
    label: 'Cava un pozo con las patas',
    start(ctx, e, job) { job.t = 0; ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'); job.t++;
      job.lie = job.t >= 150 && job.t < 260; job.label = job.t < 110 ? 'Cava un pozo con las patas' : job.t < 150 ? 'Orina en el pozo: es su perfume' : job.lie ? 'Se revuelca en el pozo' : 'Brama para que lo oigan de lejos';
      if (job.t < 110 && job.t % 9 === 0) burst(p.x + (p.face ?? 1) * 0.5, p.y, 'soil', rng);
      if (job.t < 260) return 'RUNNING';
      if ((job.t - 260) % 70 === 0) {
        floatText(p.x, p.y - 1.7, '¡Unnh! ¡Unnh!', '#ffd0a8');
        for (const o of moose(w)) { const q = w.get(o, 'Position'); if (o !== e && grown(w, o) && !kin(w, e, o) && dist(p, q) < HEAR) memoOf(w.get(o, 'Brain')).call = { e, until: tick + 0.4 * TPD }; }
      }
      if (job.t < 420) return 'RUNNING';
      count(grid, 'alceBrama'); return 'DONE';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).pitAt = ctx.tick + (0.35 + ctx.rng() * 0.3) * TPD; },
  },
  // Oyó la brama: la hembra va y contesta con un gemido; el otro macho va a medirse.
  AnswerCall: {
    label: 'Oyó una brama y va para allá',
    start(ctx, e, job) { job.who = memoOf(ctx.w.get(e, 'Brain')).call?.e; job.t = 0; job.at = 0; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, M = memoOf(w.get(e, 'Brain')), q = w.has(job.who, 'Health') ? w.get(job.who, 'Position') : null, p = w.get(e, 'Position');
      if (!q || ++job.t > 1800) { M.call = null; return 'FAIL'; }
      if (fem(w, e) && job.t % 220 === 40) floatText(p.x, p.y - 1.5, 'Unnnh...', '#ffd0e0');
      if (dist(p, q) < 3) { M.call = null; for (const x of [e, job.who]) w.get(x, 'Brain').nextThink = tick; count(grid, fem(w, e) ? 'alceVaALaBrama' : 'alceVaAMedirse'); return 'DONE'; }
      if (tick < job.at && walking(ctx, e)) return 'RUNNING';
      job.at = tick + 60; if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 6000 })) { M.call = null; return 'FAIL'; }
      return 'RUNNING';
    },
  },
  // Otro alce demasiado cerca: se aleja caminando.
  KeepApart: {
    label: 'Se aleja: le gusta andar solo',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, o = crowding(w, e), p = w.get(e, 'Position'), q = o != null ? w.get(o, 'Position') : null; job.ok = false; if (!q) return;
      const a0 = Math.atan2(p.y - q.y, p.x - q.x), [x, y] = tileOf(p);
      for (let k = 0; k < 10 && !job.ok; k++) { const a = a0 + (rng() - 0.5) * (1 + k * 0.4), tx = Math.round(x + Math.cos(a) * 10), ty = Math.round(y + Math.sin(a) * 10); if (grid.inside(tx, ty) && !dislike(grid, 'moose', x, y, tx, ty, w.get(e, 'Brain').likes)) job.ok = goTo(ctx, e, tx, ty, { maxNodes: 700 }); }
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).apartAt = ctx.tick + 300; },
  },
};

export function mooseThought(w, e) {
  if (!isMoose(w, e)) return '';
  const j = w.get(e, 'Brain').job, f = fem(w, e);
  switch (j?.type) {
    case 'Twigs': return j.bark ? 'Ya no quedan ramitas acá. La corteza también llena.' : 'Las puntas tiernas son lo mejor del árbol.';
    case 'WaterPlants': return 'Abajo del agua está lo más rico.';
    case 'EatSnow': return 'Nieve fresca. Para qué ir hasta la laguna.';
    case 'Shade': return 'Con este pelo, el calor me mata. Acá no me muevo.';
    case 'StandGround': return calfOf(w, e) != null ? 'Al mío no lo tocan. Que vengan.' : 'Si corro me agarran. Acá me quedo, y al que se arrime lo pateo.';
    case 'RutPit': return j.t < 260 ? 'Que todos huelan que acá estoy yo.' : '¡Que me oigan hasta la otra punta!';
    case 'AnswerCall': return f ? 'Ese bramido... voy a ver quién es.' : '¿Quién brama en mi monte? Vamos a medir las astas.';
    case 'KeepApart': return calfOf(w, e) != null ? 'Con mi cría no quiero a nadie cerca.' : 'Hay lugar de sobra. Mejor cada uno por su lado.';
  }
  return '';
}

import { RENOWN_JOBS } from '../world/renown.js?v=949';
import { WRITHE_JOBS } from '../world/mutagen-sick.js?v=949';
import { think } from '../ai/utility.js';
import { ENTERS, doorTile, startVisit, stepIn, stepOut, visitStep } from '../ai/doorway.js?v=949';
import { roofOver } from '../world/indoors.js';
import { beside } from '../ai/bedtime.js';
import { total } from '../entities/inventory.js';
import { JOBS as ANIMAL_JOBS } from '../ai/jobs/animal-jobs.js';
import { VILLAGER_JOBS } from '../ai/jobs/villager-jobs.js';
import { PEN_JOBS } from '../ai/jobs/pen-jobs.js';
import { HUMAN_JOBS } from '../ai/jobs/human-jobs.js';
import { VITAL_JOBS } from '../ai/jobs/vital-jobs.js';
import { ETHOLOGY_JOBS, goTo } from '../ai/jobs/ethology-jobs.js';
import { BIRTH_JOBS } from '../ai/jobs/birth-jobs.js';
import { ELEPHANT_JOBS } from '../ai/elephants.js';
import { MEERKAT_JOBS } from '../ai/meerkats.js';
import { LODGER_JOBS } from '../ai/lodgers.js?v=949';
import { RATEL_JOBS } from '../ai/ratel.js';
import { AARDVARK_JOBS } from '../ai/aardvarks.js';
import { FARE_JOBS } from '../ai/small-fare.js?v=949';
import { OTTER_JOBS } from '../ai/otters.js?v=949';
import { PET_JOBS } from '../ai/pets.js?v=949';
import { PET_PEOPLE_JOBS } from '../ai/jobs/pet-jobs.js?v=949';
import { UNICORN_JOBS } from '../ai/unicorn.js?v=949';
import { MOOSE_JOBS } from '../ai/moose.js?v=949';
import { COMFORT_JOBS } from '../ai/comfort.js?v=949';
import { ICE_EXIT_JOBS } from '../world/ice-exit.js?v=949';
import { LION_JOBS } from '../ai/lions.js?v=949';
import { GORILLA_JOBS } from '../ai/gorillas.js?v=949';
import { COLOSO_JOBS } from '../ai/coloso.js?v=949';
import { MUTANT_JOBS } from '../ai/mutant-mind.js?v=949';
import { ATOMO_JOBS } from '../ai/atomo.js?v=949';
import { SOBEK_JOBS } from '../ai/sobek.js?v=949';
import { LOBIZON_JOBS } from '../ai/lobizon.js?v=949';
import { SOCAVON_JOBS } from '../ai/socavon.js?v=949';
import { ENCONO_JOBS } from '../ai/encono.js?v=949';
import { RAIGON_JOBS } from '../ai/raigon.js?v=949';
import { ENGENDRO_JOBS } from '../ai/engendro.js?v=949';
import { ARACNE_JOBS } from '../ai/aracne.js?v=949';
import { silkStep } from '../world/snares.js?v=949';
import { rootStep } from '../world/roots.js?v=949';
import { AMASIJO_JOBS } from '../ai/amasijo.js?v=949';
import { BIGFOOT_JOBS } from '../ai/bigfoot.js?v=949';
import { BIGFOOT_PEOPLE_JOBS } from '../ai/jobs/bigfoot-jobs.js?v=949';
import { FAIRY_JOBS } from '../ai/jobs/fairy-jobs.js?v=949';
import { DRAGON_FOLK_JOBS } from '../ai/jobs/dragon-folk-jobs.js?v=949';
import { UNICORN_CURSE_JOBS } from '../ai/jobs/unicorn-curse-jobs.js?v=949';
import { UNICORN_FOLK_JOBS } from '../ai/jobs/unicorn-folk-jobs.js?v=949';
import { BLAME_JOBS } from '../ai/jobs/blame-jobs.js?v=949';
import { CANNIBAL_JOBS } from '../ai/jobs/cannibal-jobs.js?v=949';
import { SNAKE_JOBS } from '../ai/snakes.js?v=949';
import { MIND_JOBS } from '../ai/jobs/mind-jobs.js';
import { SETTLE_JOBS } from '../ai/jobs/settle-jobs.js';
import { FILL_JOBS } from '../ai/jobs/fill-jobs.js';
import { FAREWELL_JOBS } from '../ai/jobs/farewell-jobs.js';
import { SUCCOR_JOBS } from '../world/succor.js';
import { CLAY_JOBS } from '../ai/jobs/clay-jobs.js';
import { COAL_JOBS } from '../ai/jobs/coal-jobs.js';
import { ICE_JOBS } from '../ai/jobs/ice-jobs.js?v=949';
import { ALIEN_JOBS } from '../ai/jobs/alien-jobs.js?v=949';
import { START_JOBS } from '../ai/jobs/start-jobs.js?v=949';
import { ORC_JOBS } from '../ai/jobs/orc-jobs.js?v=949';
import { CAVE_JOBS } from '../ai/jobs/cave-jobs.js?v=949';
import { NEANDER_JOBS } from '../ai/jobs/neander-jobs.js?v=949';
import { REWIND_JOBS } from '../world/rewind.js?v=949';
import { FOREST_JOBS } from '../ai/jobs/forest-jobs.js?v=949';
import { ELF_JOBS } from '../ai/jobs/elf-jobs.js?v=949';
import { LORE_JOBS } from '../ai/jobs/lore-jobs.js?v=949';
import { TOWN_JOBS } from '../ai/jobs/town-jobs.js?v=949';
import { DWARF_JOBS } from '../ai/jobs/dwarf-jobs.js?v=949';
import { WHALE_JOBS } from '../ai/jobs/whale-jobs.js?v=949';
import { CLAIM_JOBS } from '../ai/jobs/claim-jobs.js?v=949';
import { BRAWL_JOBS } from '../ai/jobs/brawl-jobs.js?v=949';
import { WORSHIP_JOBS } from '../ai/jobs/worship-jobs.js?v=949';
import { TOGETHER_JOBS } from '../ai/jobs/together-jobs.js?v=949';
import { LEAN_JOBS } from '../ai/jobs/lean-to-jobs.js?v=949';
import { RUIN_JOBS } from '../ai/jobs/ruin-jobs.js?v=949';
import { ORDER_JOBS } from '../ai/jobs/order-jobs.js?v=949';
import { HEED_JOBS } from '../ai/jobs/heed-jobs.js?v=949';
import { FRENZY_JOBS } from '../ai/jobs/frenzy-jobs.js';
import { ZOMBIE_JOBS } from '../ai/jobs/zombie-jobs.js';
import { BOW_JOBS } from '../ai/jobs/bow-jobs.js?v=949';
import { CARRY_JOBS } from '../ai/jobs/carry-jobs.js?v=949';
import { CAPTIVE_JOBS } from '../ai/jobs/captive-jobs.js?v=949';
import { SAVE_KID_JOBS } from '../ai/jobs/save-kid-jobs.js?v=949';
import { UNBIND_JOBS } from '../ai/jobs/unbind-jobs.js?v=949';
import { TRADE_JOBS } from '../ai/jobs/trade-jobs.js';
import { TIE_JOBS } from '../ai/jobs/neander-ties-jobs.js?v=949';
import { ENVOY_JOBS } from '../ai/jobs/envoy-jobs.js';
import { WAR_JOBS } from '../ai/jobs/war-jobs.js';
import { ICE_BOAT_JOBS } from '../ai/jobs/ice-boat-jobs.js?v=949';
import { PLAGUE_JOBS } from '../ai/jobs/plague-jobs.js';
import { LUCK_JOBS } from '../ai/jobs/luck-jobs.js';
import { RISEN_JOBS } from '../ai/jobs/risen-jobs.js';
import { WAVE_JOBS } from '../ai/jobs/wave-jobs.js';
import { SHIP_JOBS } from '../ai/jobs/mothership-jobs.js?v=949';
import { jobStarted, jobEnded, smallTalk } from '../ai/human-mind.js';
import { setNow } from '../ai/mind.js';
import { rallyTick, driftTick, planChose, planEnded } from '../ai/inner.js';
import { senseGrid } from '../ai/senses.js';
import { fightGrid, snakeGuard } from '../ai/fight.js';
import { treadTick, TRODDEN_JOB } from '../ai/trodden.js';
import { asWalker, asAnyone } from '../world/height.js';
import { spoilsTick } from '../ai/spoils.js';
import { STAND_JOBS } from '../ai/stand.js';
import { REPEL_JOBS } from '../world/invaders.js?v=949';
import { WATCH_JOBS } from '../world/watch.js?v=949';
import { DRY_JOBS } from '../world/drying.js?v=949';
import { STALL_JOBS } from '../world/stall.js?v=949';
import { SHOP_JOBS } from '../world/shops.js?v=949';
import { COIN_JOBS } from '../world/coinage.js?v=949';
import { LOOKOUT_JOBS } from '../world/lookout.js?v=949';
import { temperTick, TEMPER_JOBS } from '../ai/temper.js';
import { kithTick, kithJobs } from '../ai/kith.js';
import { afterPath, beforePath, CLEAR_JOBS } from '../ai/keep-clear.js?v=949';
import { headingDry, leaveWetBed } from '../ai/dry-bed.js';

const mv0 = (w, e) => { w.get(e, 'Mover').path.length = 0; };
const nearTo = (w, e, h) => { const p = w.get(e, 'Position'), q = w.get(h, 'Position'); return Math.abs(p.x - q.x) < 3.4 && Math.abs(p.y - q.y) < 2.6; };
export const JOBS = { ...ANIMAL_JOBS, ...LEAN_JOBS, ...CLEAR_JOBS, ...FAIRY_JOBS, ...UNICORN_FOLK_JOBS, ...UNICORN_CURSE_JOBS, ...CANNIBAL_JOBS, ...BLAME_JOBS, ...DRAGON_FOLK_JOBS, ...UNICORN_JOBS, ...FOREST_JOBS, ...kithJobs(goTo), Trodden: TRODDEN_JOB, ...NEANDER_JOBS, ...CAVE_JOBS, ...REWIND_JOBS, ...RENOWN_JOBS, ...WAVE_JOBS, ...SHIP_JOBS, ...HEED_JOBS, ...FRENZY_JOBS, ...ZOMBIE_JOBS, ...WRITHE_JOBS, ...ICE_BOAT_JOBS, ...VILLAGER_JOBS, ...CARRY_JOBS, ...SAVE_KID_JOBS, ...UNBIND_JOBS, ...CAPTIVE_JOBS, ...TRADE_JOBS, ...ENVOY_JOBS, ...TIE_JOBS, ...WAR_JOBS, ...STALL_JOBS, ...COIN_JOBS, ...SHOP_JOBS, ...CLAY_JOBS, ...SUCCOR_JOBS(VILLAGER_JOBS.Defend), ...HUMAN_JOBS, ...PEN_JOBS, ...VITAL_JOBS, ...ETHOLOGY_JOBS, ...BIRTH_JOBS, ...ELEPHANT_JOBS, ...MEERKAT_JOBS, ...LODGER_JOBS, ...RATEL_JOBS, ...AARDVARK_JOBS, ...OTTER_JOBS, ...FARE_JOBS, ...PET_JOBS, ...PET_PEOPLE_JOBS, ...MOOSE_JOBS, ...COMFORT_JOBS, ...LION_JOBS, ...GORILLA_JOBS, ...COLOSO_JOBS, ...ATOMO_JOBS, ...SOBEK_JOBS, ...LOBIZON_JOBS, ...ENGENDRO_JOBS, ...RAIGON_JOBS, ...AMASIJO_JOBS, ...ENCONO_JOBS, ...SOCAVON_JOBS, ...ARACNE_JOBS, ...MUTANT_JOBS, ...BIGFOOT_JOBS, ...BIGFOOT_PEOPLE_JOBS, ...ICE_EXIT_JOBS, ...SNAKE_JOBS, ...MIND_JOBS, ...WATCH_JOBS, ...LOOKOUT_JOBS, ...DRY_JOBS, ...SETTLE_JOBS, ...CLAIM_JOBS, ...FILL_JOBS, ...COAL_JOBS, ...WHALE_JOBS, ...ICE_JOBS, ...ALIEN_JOBS, ...START_JOBS, ...DWARF_JOBS, ...TOWN_JOBS, ...LORE_JOBS, ...ORC_JOBS, ...ELF_JOBS, ...FAREWELL_JOBS, ...BRAWL_JOBS, ...BOW_JOBS, ...WORSHIP_JOBS, ...TOGETHER_JOBS, ...RUIN_JOBS, ...ORDER_JOBS, ...TEMPER_JOBS, ...STAND_JOBS, ...REPEL_JOBS, ...PLAGUE_JOBS, ...LUCK_JOBS, ...RISEN_JOBS };

// Lo que alguien apartó para trabajarlo (un plano, una casilla, una mata, un tocón) se libera si ya no está en eso. El que se moría en medio de la
// tarea lo dejaba apartado para siempre: un solo tocón así tuvo una casa diez días marcada y sin hacer.
function freeReserved(w, grid) {
  for (const k of ['planReserved', 'farmReserved', 'bushReserved', 'pickReserved']) for (const [i, e] of grid[k] ?? []) if (!w.has(e, 'Health') || !w.get(e, 'Brain')?.job) grid[k].delete(i);
  if (!grid.stumpReserved?.size) return;
  const live = new Set();
  for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'Uproot' && w.has(e, 'Health')) live.add(j.tile); }
  for (const i of grid.stumpReserved) if (!live.has(i)) grid.stumpReserved.delete(i);
}

// También se avisa cuando lo interrumpen, por ejemplo si lo levantan en el aire.
function finish(ctx, e, brain, result) {
  const job = brain.job;
  JOBS[job.type].end?.(ctx, e, job);
  jobEnded(ctx, e, job, result);
  if (brain.plan) planEnded(ctx, e, job, result);
}

// Cada animal piensa cada ~1-2 s de juego y avanza un paso de su tarea cada tick.
// Va de a pedazos (core/slices.js): cada yield es un lugar donde puede esperar al cuadro que sigue. Lo que se deja entre dos seres tiene que servir igual si en el medio se dibuja.
export function aiSystem(ctx) { const it = aiSystem.parts(ctx); let r; do r = it.next(); while (!r.done); return r.value; }
aiSystem.parts = function* (ctx) {
  const { w, tick, rng } = ctx;
  const base = ctx.village, people = ctx.villagers;
  setNow(tick, ctx.clock?.isNight);                              // los sentidos necesitan la hora
  senseGrid(ctx.grid);                                            // y el terreno (dónde hay reparo para esconderse)
  fightGrid(ctx.grid);                                            // las criaturas (para las peleas: ai/fight.js)
  treadTick(w, ctx.grid, rng, tick);                              // y a la que le ponen la pata encima, aunque duerma (ai/trodden.js)
  snakeGuard(w, rng, tick);                                       // la víbora pica al que la pisa
  spoilsTick(w, ctx.grid, rng, tick);                             // cada uno defiende su comida (ai/spoils.js)
  temperTick(w, ctx.grid, tick, ctx.clock?.isNight);              // el enojo y el miedo de cada uno (ai/temper.js)
  kithTick(w, ctx.grid, tick);                                    // con quién anda cada uno, y a quién perdió (ai/kith.js)
  yield;
  if (tick % 600 === 300) freeReserved(w, ctx.grid);
  if (tick % 40 === 0) rallyTick(ctx);                            // los de manada se llaman para juntarse
  if (tick % 300 === 150) driftTick(ctx);                         // el carácter cambia de a poco con la vida (ai/inner.js)
  let turn = 0; const some = ctx.grid.speed > 3 ? 15 : 3;         // a x10, pedazos más grandes
  for (const e of [...w.query('Brain')]) {
    if (!(++turn & some)) { asAnyone(); yield; }                     // en el medio se puede dibujar: que nadie quede como el que camina
    const brain = w.get(e, 'Brain');
    asWalker(w, e);                                               // por dónde puede ir depende de quién es y cómo está
    if (ctx.byId) {                                               // cada aldeano piensa con su propia aldea
      const vid = w.get(e, 'Home')?.village ?? 0;
      ctx.village = ctx.byId[vid] ?? base; ctx.villagers = ctx.pop?.[vid] ?? people;
    }
    const M = w.get(e, 'Mover');
    if (M?.aloft || M?.dropped) {                                 // en el aire, en la mano del jugador, en un tornado o en la luz de la nave (world/powers.js): larga lo que hacía
      if (brain.job) {
        const p = w.get(e, 'Position'), { x, y } = p;
        finish(ctx, e, brain, 'RUNNING'); brain.job = null;
        p.x = x; p.y = y; M.path.length = 0;
      }
      M.dropped = 0;
      if (M.aloft) { brain.visit = brain.sill = undefined; brain.asleep = brain.inside = false; brain.inDen = !!M.aloft.in; brain.nextThink = tick; brain.label = M.aloft.by === 'mano' ? '¡Algo lo levantó por el aire!' : M.aloft.by === 'nave' ? M.aloft.in ? 'Adentro de la nave nodriza' : '¡Sube por la luz!' : M.aloft.by === 'camazotz' ? '¡Se lo lleva Camazotz!' : M.aloft.by === 'dragon' ? '¡Se lo lleva un dragón!' : M.aloft.by ? '¡Se lo lleva el tornado!' : '¡Cae!'; continue; }
    }
    if (M?.washed && ctx.grid.wave) continue;                     // lo lleva la gran ola (world/wave-hits.js)
    if (brain.over) {                                             // lo tiró del bote un tiburón: hasta subirse no piensa en otra cosa (world/shark-boat.js)
      if (brain.job) { finish(ctx, e, brain, 'RUNNING'); brain.job = null; }
      continue;
    }
    if (brain.silk) {                                             // pegado en una tela de Aracne, o envuelto (world/snares.js)
      if (brain.job) { finish(ctx, e, brain, 'RUNNING'); brain.job = null; }
      if ((brain.silk.root ? rootStep : silkStep)(w, ctx.grid, e, tick, rng)) continue;   // root: lo agarraron las raíces del Raigón (world/roots.js)
    }
    let mid = false;
    if (brain.visit) { const v = visitStep(ctx, e); if (v === true) continue; mid = v === 'mid'; }   // está entrando a un depósito a dejar o buscar algo (ai/doorway.js)
    let was = brain.inside && ENTERS.has(brain.job?.type) ? roofOver(w, e) : null;
    if (!mid && tick >= brain.nextThink) {
      brain.nextThink = tick + 10 + Math.floor(rng() * 10);
      const choice = think(ctx, e);
      const change = choice !== brain.job?.type;
      if (change && brain.job) finish(ctx, e, brain, 'RUNNING');
      if (brain.plan) planChose(ctx, e, brain, choice);
      if (change) {
        brain.job = { type: choice }; jobStarted(ctx, e, brain.job);
        beforePath(w, e, choice, tick); JOBS[choice].start?.(ctx, e, brain.job);
        if (afterPath(ctx, e, choice)) { mv0(w, e); finish(ctx, e, brain, 'FAIL'); (brain.cooldown ??= {})[choice] = tick + 90; brain.job = null; brain.nextThink = tick + 2; continue; }   // eso queda al lado de quien lo asustó: más tarde
        if (was != null && !brain.inside) stepOut(w, e, was, tick);
      }
    }
    if (!brain.job) continue;
    const job = brain.job, def = JOBS[job.type], mv = w.get(e, 'Mover');
    const cut = mv?.fire; if (cut) mv.fire = false;                // las llamas le cortaron el paso: no llegó (no es que haya terminado)
    if (!cut && headingDry(w, e, brain, job)) continue;            // se levantó porque se mojaba: primero, a lo seco
    if (job.enter && !cut) {                                      // camina hasta la puerta y la cruza; recién ahí queda adentro
      const N = job.enter, ok = w.has(N.h, 'Structure'); if (ok && !stepIn(ctx, e, job, N.h)) { brain.label = N.run ? 'Metiéndose adentro' : 'Entrando'; if (N.run && mv.path.length) mv.run = true; continue; }
      if (N.run) mv.run = false; job.enter = undefined; if (ok) { brain.inside = true; brain.asleep = N.asleep; was = N.h; }
    }
    const store = brain.visit || job.shown || mv?.path.length || !w.has(e, 'Person') ? null : w.get(e, 'Home')?.storage, near = store != null && w.has(store, 'Inventory') && nearTo(w, e, store) ? w.get(store, 'Inventory') : null, had = near ? total(near) : 0, out = !brain.inside;
    const r = cut ? 'FAIL' : def.step(ctx, e, job);
    brain.label = job.label ?? def.label;
    if (r === 'RUNNING' && (tick + e * 7) % 80 === 0 && w.has(e, 'Person')) smallTalk(ctx, e);   // al lado de otro, a veces le cuenta algo
    if (near && total(near) !== had && !mv.path.length && !brain.inside) { job.shown = 1; startVisit(ctx, e, store); }   // dejó o agarró algo del depósito: que se vea
    if (r === 'RUNNING' && out && brain.inside && ENTERS.has(job.type) && !job.sill) { const h = roofOver(w, e); if (h != null && doorTile(w, h) && beside(w, e, h)) { job.enter = { h, asleep: brain.asleep, run: job.type === 'TakeCover' }; brain.inside = brain.asleep = false; } }
    const bad = r === 'RUNNING' && leaveWetBed(ctx, e, brain, job); if (bad) brain.label = bad === 'fuego' ? 'Se va a acostar lejos del fuego' : 'Se corre de la orilla: se estaba mojando';
    if (r !== 'RUNNING') { finish(ctx, e, brain, r);
      if (r === 'FAIL' && job.type !== 'FleeFire' && job.type !== 'Flee') (brain.cooldown ??= {})[job.type] = tick + 60;   // si le cortaron la huida, que pueda volver a elegirla
      if (was != null && !brain.inside) stepOut(w, e, was, tick);
      brain.job = null; brain.nextThink = tick;
    }
  }
  asAnyone();
};

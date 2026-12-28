// El cerdo hormiguero, como vive de verdad (Animal Diversity Web; Africa Geographic; estudios de sus madrigueras en BioOne):
// · Es de noche y anda solo. De día duerme bajo tierra. Antes de salir se queda un rato en la boca, con la nariz y las orejas afuera, y
//   recién cuando está seguro pega un salto y se va.
// · Come hormigas y termitas. Camina varios kilómetros por noche con la nariz pegada al suelo, le abre un costado al termitero con las garras y
//   mete la lengua, larga y pegajosa. Se va antes de acabarlo: las termitas lo arreglan y vuelve otra noche. También cava donde huele hormigas.
// · Cava como nadie. Cada pocos días se hace otra madriguera, y la vieja le sirve a medio mundo: conejos, tejones, zorros, suricatas.
// · Ve muy poco, pero oye y huele muy bien. Si lo persiguen corre a un pozo o se entierra ahí mismo; acorralado, se para sobre las patas de
//   atrás y la cola y tira garrazos.
// · Tiene una cría sola, que pasa sus primeros días abajo.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { isTermite } from '../world/savanna.js';
import { antEaten } from '../world/insects.js';
import { smellIsoca, isocaMeal } from '../world/toritos.js';
import { onwardSpot } from './moving.js';
import { die } from '../world/critter-mind.js';
import { burrowById, foundWarren, hideable, residents, siteScore } from '../world/warren.js';
import { tileOf, threatNear } from './senses.js';
import { mindOf, dangerAt, remember } from './mind.js';
import { memoOf, count } from './ethology.js';
import { goTo, walking, soil, emptied } from './meerkats.js';

export const isAardvark = (w, e) => w.get(e, 'Species')?.id === 'aardvark';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const NOSE = 16, LEAVE = 5, AGAIN = 0.8 * TPD;                           // hasta dónde huele un termitero; con cuántas termitas lo deja; cuándo vuelve
const name = a => a.name ?? 'hormiguero';

// El termitero al que le conviene ir: los que huele y los que recuerda. Al que abrió hace poco no vuelve.
function pickMound(grid, b, M, p, tick) {
  let best = null, bs = -1e9;
  for (const a of grid.anthills ?? []) {
    if (a.dead || a.ants < LEAVE + 3 || tick - (M.opened?.[`${a.x},${a.y}`] ?? -1e9) < AGAIN) continue;
    const d = Math.hypot(a.x - p.x, a.y - p.y), known = b.mem?.food?.some(m => Math.abs(m.x - a.x) < 3 && Math.abs(m.y - a.y) < 3);
    if (d > (known ? 45 : NOSE)) continue;
    const s = Math.min(1, a.ants / 40) + (isTermite(grid, a) ? 0.6 : 0) - d * 0.05 - dangerAt(b, a.x, a.y);
    if (s > bs) { bs = s; best = a; }
  }
  return best;
}

export function aardvarkScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, own = burrowById(grid, b.warren);
  if (b.kit || o.FleeFire > 0) return;
  const eat = o.Grub ?? 0; o.Grub = 0;
  const adult = lifeStage(w, e) !== 'young', night = clock.isNight, inside = b.inDen && b.burrow != null;
  if (o.Flee > 0) {                                                       // sin un pozo a mano, se entierra donde está
    const p = w.get(e, 'Position'), t = threatNear(w, e), hole = (grid.burrows ?? []).some(h => hideable(h) && Math.hypot(h.x - p.x, h.y - p.y) < 9);
    if (adult && !inside && (job === 'DigIn' || t && !hole)) { o.DigIn = o.Flee + 0.6; }
    return;
  }
  if (job === 'DigIn') { o.DigIn = 2; return; }
  // De día, adentro. Sale solo si tiene mucha hambre o sed.
  if (!night && own && hideable(own) && !(b.mv && Math.hypot(own.x - w.get(e, 'Position').x, own.y - w.get(e, 'Position').y) > 30) && n.hunger > 0.2 && (n.thirst ?? 1) > 0.2) {
    for (const k of ['Wander', 'Play', 'Investigate', 'Loaf', 'Regroup']) o[k] = 0;
    o.HoleUp = Math.max(o.HoleUp ?? 0, 0.9);
    return;
  }
  // Antes de salir a la noche, se asoma y escucha.
  const day = Math.floor(tick / TPD + 0.5);
  if (adult && night && own && hideable(own) && M.peek !== day) { const p = w.get(e, 'Position'); if (Math.hypot(own.x + 0.5 - p.x, own.y + 0.5 - p.y) < 1.6) o.PeekOut = 1.5; else M.peek = day; }
  if (job === 'PeekOut') o.PeekOut = 1.6;
  if (eat > 0 || job === 'OpenMound') o.OpenMound = tick < (M.moundAt ?? 0) ? 0 : Math.max(eat, n.hunger < 0.96 && job === 'OpenMound' ? 0.6 : 0);
  // Cada pocos días se muda y deja la madriguera vacía.
  if (adult && own && !inside && !b.moveOut && (own.prog ?? 1) >= 1 && night && !w.has(e, 'Pregnancy') && tick - (own.since ?? own.dug ?? 0) > (2.5 + 2.5 * (1 - mindOf(w, e).active)) * TPD && !residents(w, own.id, tick).kits.length) {
    b.moveOut = own.id; b.moveWhy = 'como hace cada tantos días: abrió otra más cerca de la comida';
  }
}

export const AARDVARK_JOBS = {
  // Sale a buscar termitas: va al termitero que huele; si no huele ninguno, camina oliendo y cava donde hay hormigas bajo tierra.
  OpenMound: {
    label: 'Camina con la nariz pegada al suelo',
    start(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), M = memoOf(b), a = pickMound(grid, b, M, p, tick), [x, y] = tileOf(p);
      Object.assign(job, { t: 0, ok: false, hill: null, eat: false, bites: 0 });
      if (a && goTo(ctx, e, a.x, a.y, { adjacent: true, maxNodes: 2500 })) { job.hill = a; job.at = { x: a.x, y: a.y }; job.ok = true; job.label = isTermite(grid, a) ? 'Huele un termitero y va para allá' : 'Huele un hormiguero y va para allá'; return; }
      const trip = onwardSpot(ctx, e, x, y); if (trip) M.way = Math.atan2(trip[1] - y, trip[0] - x);   // se muda porque acá no hay qué comer (moving.js)
      let best = null, bs = 0.1; const h = (M.way ??= rng() * 6.283);     // anda en zigzag, más o menos para el mismo lado
      for (let k = 0; k < 18; k++) {
        const r = 3 + rng() * 7, ang = h + (rng() - 0.5) * (k < 12 ? 1.8 : 6.2), tx = Math.round(x + Math.cos(ang) * r), ty = Math.round(y + Math.sin(ang) * r), s = soil(grid, tx, ty, tick) - dangerAt(b, tx, ty) * 0.6 + rng() * 0.2;
        if (s > bs) { bs = s; best = [tx, ty, ang]; }
      }
      const g = rng() < 0.8 ? smellIsoca(grid, p.x, p.y, 9, tick) : null;   // de paso, una isoca
      if (g && grid.passable(Math.floor(g.x), Math.floor(g.y)) && dangerAt(b, g.x, g.y) < 0.5) best = [Math.floor(g.x), Math.floor(g.y), Math.atan2(g.y - p.y, g.x - p.x)];
      if (!best) { M.way = rng() * 6.283; return; }
      M.way = best[2]; job.spot = best; job.ok = goTo(ctx, e, best[0], best[1], { maxNodes: 500 }); job.label = 'Camina con la nariz pegada al suelo'; job.long = 46 + rng() * 30;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), n = w.get(e, 'Needs'), b = w.get(e, 'Brain'), M = memoOf(b), a = job.hill;
      job.t++;
      if (a && job.t === 1 && tick - (a.open ?? -1e9) < 600) { job.t = 61; job.eat = true; }   // el boquete de recién sigue abierto (lo interrumpió un susto): vuelve a meter la lengua
      if (!a) {                                                           // cava un hoyo corto donde olió algo: una isoca, o las hormigas que andan por ahí
        job.label = 'Cava donde olió algo'; if (job.t % 10 === 0) burst(p.x + (p.face ?? 1) * 0.4, p.y, 'soil', rng);
        if (job.t < job.long) return 'RUNNING';
        const s = soil(grid, job.spot[0], job.spot[1], tick); emptied(grid, job.spot[0], job.spot[1], tick);
        const g = smellIsoca(grid, job.spot[0] + 0.5, job.spot[1] + 0.5, 1.4, tick) ?? (grid.bugs ?? []).find(o => (o.k === 'ant' || o.k === 'termite') && !o.gone && (o.z ?? 0) < 0.3 && Math.hypot(o.x - p.x, o.y - p.y) < 1.8);
        if (g && rng() < 0.4 + 0.5 * s) { const iso = g.k === 'isoca' || g.k === 'torito', M2 = iso ? isocaMeal(g) : { v: 0.03 }; die(g, 'cerdo hormiguero'); n.hunger = Math.min(1, n.hunger + M2.v * 0.7); job.eat = true; job.label = iso ? `Se come ${M2.name}` : 'Lame las hormigas del suelo'; if (job.t < job.long + 20) { job.long = job.t + 20; job.spot = [-9, -9]; return 'RUNNING'; } }
        return 'DONE';
      }
      if (a.dead) return 'DONE';
      if (Math.hypot(a.x + 0.5 - p.x, a.y + 0.5 - p.y) > 2.2) return 'FAIL';
      p.face = a.x + 0.5 >= p.x ? 1 : -1;
      if (job.t < 60) { job.eat = false; job.label = isTermite(grid, a) ? 'Le abre un costado al termitero con las garras' : 'Abre el hormiguero con las garras'; if (job.t % 9 === 0) burst(a.x + 0.5 - p.face * 0.3, a.y + 0.7, 'soil', rng); return 'RUNNING'; }
      if (job.t === 60) { a.open = tick; a.side = -p.face; a.hole = 1; count(grid, 'cerdoAbreTermitero'); remember(b, 'food', a.x, a.y, tick, 1, 'termitas'); }
      job.eat = true; job.label = isTermite(grid, a) ? 'Mete la lengua larga y saca termitas' : 'Mete la lengua larga y saca hormigas';
      if (job.t % 18 === 0) {
        a.alarm = tick + 90; n.hunger = Math.min(1, n.hunger + 0.055); job.bites++;
        for (const g of grid.bugs ?? []) if ((g.k === 'ant' || g.k === 'termite') && g.a === a && !g.gone && Math.hypot(g.x - p.x, g.y - p.y) < 1.3 && rng() < 0.2) die(g, 'cerdo hormiguero');
        if (rng() < 0.2) antEaten(a, 1, 'cerdo hormiguero');              // de los miles que hay, cada lengüetazo saca unas pocas: al otro día la colonia ya se repuso
        if (a.ants <= LEAVE || job.bites > Math.min(a.ants, 7 + mindOf(w, e).active * 4) || n.hunger > 0.97) { count(grid, 'cerdoDejaTermitero'); return 'DONE'; }   // los soldados pican: se va antes de acabarlo
      }
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const M = memoOf(ctx.w.get(e, 'Brain')), a = job.hill;
      if (a && job.bites > 2) { (M.opened ??= {})[`${a.x},${a.y}`] = ctx.tick; for (const k in M.opened) if (ctx.tick - M.opened[k] > 3 * TPD) delete M.opened[k]; }   // comió de verdad: a este lo deja descansar. Si lo corrieron sin probar bocado, puede volver
      if (!job.ok) M.moundAt = ctx.tick + 50;
    },
  },
  PeekOut: {
    label: 'Asoma la nariz y escucha antes de salir',
    start(ctx, e, job) { const o = burrowById(ctx.grid, ctx.w.get(e, 'Brain').warren); job.t = 0; job.ok = !!o; job.long = 70 + ctx.rng() * 90; if (o) goTo(ctx, e, o.x, o.y, { maxNodes: 60 }); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain');
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (job.t++ % 40 === 20) p.face = -(p.face ?? 1);
      job.scan = true;
      if (threatNear(w, e)) return 'DONE';                                // hay alguien: Flee lo vuelve a meter
      if (job.t < job.long) return 'RUNNING';
      memoOf(b).peek = Math.floor(tick / TPD + 0.5); count(grid, 'cerdoSeAsoma'); burst(p.x, p.y, 'dust', rng); w.get(e, 'Mover').run = true;   // el salto, y a caminar
      const [x, y] = tileOf(p), a = rng() * 6.283; goTo(ctx, e, Math.round(x + Math.cos(a) * 3), Math.round(y + Math.sin(a) * 3), { maxNodes: 80 });
      return 'DONE';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).peek = Math.floor(ctx.tick / TPD + 0.5); ctx.w.get(e, 'Mover').run = false; },
  },
  // Se entierra para salvarse. Si el cazador ya está encima, se para en dos patas y le muestra las garras.
  DigIn: {
    label: '¡Se entierra para esconderse!',
    start(ctx, e, job) { job.t = 0; job.dug = 0; job.up = 0; job.ok = true; job.id = null; ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), [x, y] = tileOf(p), t = threatNear(w, e), q = t && w.get(t.e, 'Position'), d = q ? dist(p, q) : 99;
      if (++job.t > 900) return 'DONE';
      if (job.id != null) {                                               // ya está abajo
        b.inDen = true; b.burrow = job.id; job.label = 'Enterrado, tapó la entrada con tierra';
        return --job.wait > 0 ? 'RUNNING' : 'DONE';
      }
      if (job.run > 0) { job.run--; if (walking(ctx, e)) return 'RUNNING'; job.run = 0; w.get(e, 'Mover').run = false; }
      if (d < 1.8 || job.up > 0) {
        if (job.up <= 0) { job.up = 34; count(grid, 'cerdoSeParaEnDosPatas'); floatText(p.x, p.y - 1.4, '¡Mmmrrr!', '#ffd98a'); }
        job.up--; if (q) p.face = q.x >= p.x ? 1 : -1; job.label = 'Se para en dos patas y tira garrazos';
        if (job.up === 0 && q && d < 3 && rng() < 0.45) { const fb = w.get(t.e, 'Brain'); if (fb) { fb.retreat = { x: p.x, y: p.y, until: tick + 200 }; fb.nextThink = tick; (fb.cooldown ??= {}).Hunt = tick + 400; remember(fb, 'danger', p.x, p.y, tick, 0.7, 'aardvark'); } }
        return 'RUNNING';
      }
      const can = siteScore(grid, w, e, x, y, 'aardvark', tick) >= 0;
      if (!can || (d < 5 && job.dug < 20)) {                              // muy cerca o piedra: corre en zigzag y prueba más allá
        const away = q ? Math.atan2(p.y - q.y, p.x - q.x) : rng() * 6.283;
        for (let k = 0; k < 6; k++) { const a = away + (rng() - 0.5) * 1.8, tx = Math.round(x + Math.cos(a) * 6), ty = Math.round(y + Math.sin(a) * 6); if (grid.inside(tx, ty) && goTo(ctx, e, tx, ty, { maxNodes: 250 })) { job.run = 90; job.dug = 0; w.get(e, 'Mover').run = true; job.label = 'Corre en zigzag'; return 'RUNNING'; } }
        if (!can) return 'DONE';
      }
      job.dug++; job.label = '¡Se entierra para esconderse!'; if (job.dug % 5 === 0) burst(p.x, p.y, 'soil', rng);
      if (job.dug < 95) return 'RUNNING';
      const o = foundWarren(grid, 'aardvark', x, y, tick); o.prog = 0.55; o.owner = e; o.camp = true; job.id = o.id; job.wait = 260 + rng() * 200; count(grid, 'cerdoSeEntierra');
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; if (b.burrow != null) { b.inDen = false; b.burrow = null; } },
  },
};

export function aardvarkThought(w, e) {
  if (!isAardvark(w, e)) return '';
  const j = w.get(e, 'Brain').job;
  switch (j?.type) {
    case 'OpenMound': return j.hill ? j.eat ? 'Pican un poco, pero están riquísimas.' : 'Acá adentro hay miles. Lo abro por el costado.' : j.eat ? 'Unas pocas. Sigo buscando.' : 'Veo poco, pero la nariz no me falla.';
    case 'PeekOut': return '¿Hay alguien? Escucho un rato y recién salgo.';
    case 'DigIn': return j.id != null ? 'Acá abajo no me saca nadie.' : j.up > 0 ? '¡Atrás! ¡Mirá estas garras!' : '¡A cavar, rápido!';
    case 'HoleUp': return 'De día duermo. Salgo cuando oscurezca.';
    case 'Dig': return 'Cavar es lo mío. Esta me dura unos días.';
  }
  return '';
}

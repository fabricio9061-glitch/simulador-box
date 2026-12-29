// El tejón de la miel, como vive de verdad (Kalahari, Begg y otros):
// · Anda solo. Recorre mucho y casi todos los días se cava una madriguera nueva para dormir (world/warren.js: KIND.ratel).
// · Come lo que encuentra: larvas, escorpiones, ratones, serpientes (el veneno casi no le hace nada), huevos y miel.
//   Rompe el panal para comerse las larvas; la piel es tan gruesa que las abejas apenas lo molestan.
// · No le escapa a nadie. Al que se le arrima le hace frente: eriza el lomo, para la cola, gruñe, amaga y larga un olor horrible. La piel
//   le queda floja, así que aunque lo agarren se da vuelta y muerde. Hasta el jaguar suele dejarlo en paz.
// · La madre cría una sola, y la cambia de madriguera cada pocos días.
import { onesOf } from '../world/kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { burrowById, residents } from '../world/warren.js';
import { mindOf, remember } from './mind.js';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';

export const isRatel = (w, e) => w.get(e, 'Species')?.id === 'ratel';
const BULLIES = new Set(['lion', 'wolf', 'bear', 'fox', 'boar']), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Quién lo está molestando: un cazador grande que se le vino cerca. { x, y, e? , c? }
function bully(w, grid, e, r) {
  const p = w.get(e, 'Position'); let best = null, bd = r;
  for (const o of w.query('Species', 'Position', 'Health', 'Brain')) {
    if (!BULLIES.has(w.get(o, 'Species').id) || w.get(o, 'Brain').asleep || w.get(o, 'Brain').inDen || w.get(o, 'Livestock')?.penned) continue;
    const q = w.get(o, 'Position'), d = dist(p, q); if (d < bd) { bd = d; best = { e: o, at: q }; }
  }
  for (const c of onesOf(grid, 'jaguar')) if (c.k === 'jaguar' && !c.gone && c.s !== 'sleep') { const d = dist(p, c); if (d < bd) { bd = d; best = { c, at: c }; } }
  return best;
}
const there = (w, F) => F && (F.e != null ? w.has(F.e, 'Health') : !F.c.gone);

export function ratelScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, adult = lifeStage(w, e) !== 'young';
  if (b.kit || o.FleeFire > 0) return;
  const milk = !adult && w.has(w.get(e, 'Family')?.mother, 'Health') && (w.get(e, 'Age')?.ticks ?? 0) < 6 * TPD;
  if (adult) {
    const F = !b.asleep && !b.inDen && tick >= (M.faceAt ?? 0) ? bully(w, grid, e, job === 'FaceOff' ? 7 : 3.6) : null;
    if (F) { M.foe = F; o.FaceOff = 2.7; o.Flee = 0; o.Alert = 0; o.Threaten = 0; o.Charge = 0; return; }
    if (o.Flee > 0) o.Flee = Math.min(o.Flee, 0.5);
  }
  // Escarba si no tiene a la vista nada mejor: una presa, un panal o un nido.
  if (!milk && n.hunger < (job === 'Grub' ? 0.95 : 0.75) && tick >= (M.grubAt ?? 0)) o.Grub = (1 - n.hunger) ** 2 * 1.5 + 0.2;
  if (o.RaidHive > 0) { o.RaidHive *= 1.35; o.Grub = Math.min(o.Grub ?? 0, 0.3); }
  // Cada mañana sigue viaje: la madriguera de anoche queda para quien la quiera. Con la cría adentro, espera unos días.
  const own = burrowById(grid, b.warren), day = Math.floor(tick / TPD);
  if (adult && own && !b.inDen && !b.moveOut && (own.prog ?? 1) >= 1 && ctx.clock.hour > 14 && Math.floor((own.dug ?? 0) / TPD) < day - (residents(w, own.id, tick).kits.length ? 3 : 0) && !w.has(e, 'Pregnancy') && !residents(w, own.id, tick).kits.length) {
    b.moveOut = own.id; b.moveWhy = 'a cavarse otra cama: casi nunca duerme dos noches en el mismo lugar';
  }
}

export const RATEL_JOBS = {
  FaceOff: {
    label: 'Le hace frente',
    start(ctx, e, job) { job.t = 0; job.foe = memoOf(ctx.w.get(e, 'Brain')).foe; job.ok = there(ctx.w, job.foe); ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, F = job.foe;
      if (!job.ok || !there(w, F)) return 'DONE';
      const p = w.get(e, 'Position'), q = F.e != null ? w.get(F.e, 'Position') : F.c, d = dist(p, q);
      if (d > 7.5 || job.t > 260) return 'DONE';
      if (!walking(ctx, e)) p.face = q.x >= p.x ? 1 : -1;
      if (job.t++ === 0) { count(grid, 'tejonFrente'); floatText(p.x, p.y - 1.2, '¡Jrrrrak!', '#ffd98a'); }
      job.label = 'Eriza el lomo, muestra los dientes y no retrocede';
      if (job.t % 40 === 25 && d > 1.4) { w.get(e, 'Mover').run = true; goTo(ctx, e, Math.floor((p.x + q.x) / 2), Math.floor((p.y + q.y) / 2), { maxNodes: 80 }); }   // amaga: corre unos pasos y frena
      if (job.t > 55 && d < 4) {                                          // larga el olor
        burst(p.x, p.y - 0.4, 'dust', rng); floatText(p.x, p.y - 1.2, '¡Puaj!', '#c8d880'); count(grid, 'tejonOlor');
        const from = { x: p.x, y: p.y, until: tick + 260 };
        if (F.e != null) { const fb = w.get(F.e, 'Brain'); fb.retreat = from; fb.nextThink = tick; (fb.cooldown ??= {}).Hunt = tick + 500; remember(fb, 'danger', p.x, p.y, tick, 0.8, 'ratel'); }
        else { F.c.s = 'walk'; F.c.prey = null; F.c.hunt = null; F.c.leave = tick + 260; }
        return 'DONE';
      }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; memoOf(ctx.w.get(e, 'Brain')).faceAt = ctx.tick + 240; },
  },
};

export function ratelThought(w, e) {
  if (!isRatel(w, e)) return '';
  const j = w.get(e, 'Brain').job;
  switch (j?.type) {
    case 'Grub': return j.eat ? 'Rico. ¿Qué más hay por acá?' : 'Algo se mueve abajo. Lo saco.';
    case 'FaceOff': return '¿Y vos qué mirás? Yo de acá no me muevo.';
    case 'RaidHive': return 'Miel y larvas. Que piquen, ni las siento.';
    case 'Dig': return mindOf(w, e).active > 0.5 ? 'Una cama nueva, como todas las noches.' : 'Con un pozo cualquiera me alcanza para dormir.';
  }
  return '';
}

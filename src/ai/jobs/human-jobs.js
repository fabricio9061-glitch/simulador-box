// Tareas de las necesidades de los aldeanos: tomar agua, lavarse o bañarse, divertirse y calentarse en invierno.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { lifeStage } from '../../entities/spawn.js';
import { drinkableNear } from '../../world/lakes.js';
import { floatText, burst } from '../../core/fx.js';
import { nameOf } from '../../world/family.js';
import { bond, friendsOf } from '../../world/social.js';
import { waterFor } from '../utility.js';
import { wellOf, fireOf } from '../../world/human-needs.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const dist = (p, x, y) => Math.hypot(p.x - x - 0.5, p.y - y - 0.5);

// Agua para tomar o lavarse: el pozo de la aldea o la orilla de un lago (la que quede más cerca). { kind, at } o null.
function waterSource(ctx, e, lakeFirst = false) {
  const { w } = ctx, p = w.get(e, 'Position'), well = wellOf(w, ctx.village), lake = waterFor(ctx, e);
  const wp = well != null ? tileOf(w.get(well, 'Position')) : null;
  const dW = wp ? dist(p, ...wp) : Infinity, dL = lake ? dist(p, ...lake) : Infinity;
  if (lake && (dL + 4 < dW || (lakeFirst && dL < 12))) return { kind: 'lake', at: lake };
  return wp ? { kind: 'well', at: wp } : lake ? { kind: 'lake', at: lake } : null;
}
function goToWater(ctx, e, job, src) {
  job.src = src;
  if (!src) return false;
  return src.kind === 'well' ? goTo(ctx, e, src.at[0], src.at[1], { adjacent: true, maxNodes: 6000 }) : goTo(ctx, e, src.at[0], src.at[1], { maxNodes: 6000 });
}
// Llegó al agua: el lago de esa orilla (si sigue habiendo agua), o el pozo.
function atWater(ctx, e, job) {
  if (job.src.kind === 'well') return 'el pozo';
  const [x, y] = tileOf(ctx.w.get(e, 'Position')), L = drinkableNear(ctx.grid, x, y);
  if (!L) ctx.w.get(e, 'Brain').water = null;
  return L ? `el ${L.name}` : null;
}

export const HUMAN_JOBS = {
  // Sed: al pozo o al lago a tomar agua hasta saciarse.
  DrinkWater: {
    label: 'Yendo a tomar agua',
    start(ctx, e, job) {
      job.t = 0;
      job.ok = goToWater(ctx, e, job, waterSource(ctx, e));
      if (job.ok) job.label = job.src.kind === 'well' ? 'Yendo al pozo a tomar agua' : 'Yendo al lago a tomar agua';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return ++job.t > 2000 ? 'FAIL' : 'RUNNING';
      const where = atWater(ctx, e, job), n = ctx.w.get(e, 'Needs');
      if (!where) return 'FAIL';
      job.label = `Tomando agua en ${where}`;
      n.thirst = Math.min(1, (n.thirst ?? 1) + 0.02);
      return n.thirst >= 0.98 ? 'DONE' : 'RUNNING';
    },
  },

  // Higiene: en primavera y verano prefieren bañarse en un lago; si no, se lavan en el pozo (o en casa).
  Bathe: {
    label: 'Yendo a lavarse',
    start(ctx, e, job) {
      const warm = (ctx.grid.season ?? 0) === 0 || (ctx.grid.season ?? 0) === 1;
      job.t = 0;
      job.ok = goToWater(ctx, e, job, waterSource(ctx, e, warm));
      if (!job.ok) {                                                       // sin agua cerca: se lava en casa con lo que tenga
        const hut = ctx.w.get(e, 'Home')?.hut;
        if (hut != null && ctx.w.has(hut, 'Structure')) { const [x, y] = tileOf(ctx.w.get(hut, 'Position')); job.ok = goTo(ctx, e, x, y, { adjacent: true, maxNodes: 6000 }); job.src = { kind: 'home' }; }
      }
      if (job.ok) job.label = job.src.kind === 'lake' ? 'Yendo a bañarse al lago' : job.src.kind === 'well' ? 'Yendo a lavarse al pozo' : 'Yendo a lavarse a casa';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return ++job.t > 2000 ? 'FAIL' : 'RUNNING';
      const { w, rng } = ctx, n = w.get(e, 'Needs'), p = w.get(e, 'Position');
      if (job.src.kind === 'home') job.label = 'Lavándose en casa';
      else {
        const where = atWater(ctx, e, job);
        if (!where) return 'FAIL';
        job.label = job.src.kind === 'lake' ? `Bañándose en ${where}` : 'Lavándose en el pozo';
        if (rng() < 0.08) burst(p.x, p.y - 0.3, 'splash');
      }
      n.clean = Math.min(1, (n.clean ?? 1) + 0.025);
      if (job.src.kind === 'lake') n.fun = Math.min(1, (n.fun ?? 1) + 0.002);   // un baño en el lago también divierte
      return n.clean >= 0.98 ? 'DONE' : 'RUNNING';
    },
  },

  // Ocio: los chicos juegan a la mancha; los grandes charlan con un amigo o, al atardecer, se juntan junto al fuego.
  Leisure: {
    label: 'Descansando un rato',
    start(ctx, e, job) {
      const { w, tick, rng, clock } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position');
      const young = lifeStage(w, e) === 'young', hour = clock.hour;
      job.t = 0; job.next = 0;
      const invited = b.chatWith != null && tick < (b.chatUntil ?? 0) && w.has(b.chatWith, 'Health') ? b.chatWith : null;
      if (young) {
        job.mate = invited ?? nearPerson(w, e, 14, o => lifeStage(w, o) === 'young');
        job.kind = job.mate != null ? 'tag' : 'solo';
        if (job.mate != null) invite(w, job.mate, e, tick);
        job.label = job.kind === 'tag' ? `Jugando a la mancha con ${nameOf(w, job.mate)}` : ['Jugando con una pelota de trapo', 'Juntando piedritas', 'Haciendo dibujos en la tierra'][Math.floor(rng() * 3)];
        return;
      }
      const fire = fireOf(w, ctx.village);
      if (fire && hour >= 17.5 && hour < 21 && !invited) {                       // al atardecer, junto al fuego
        job.kind = 'fire';
        const a = rng() * 6.283, tx = Math.floor(fire[0] + Math.cos(a) * 2.2), ty = Math.floor(fire[1] + Math.sin(a) * 1.6 + 0.8);
        job.ok = ctx.grid.passable(tx, ty) && goTo(ctx, e, tx, ty, { maxNodes: 4000 });
        job.label = ['Charlando junto al fuego', 'Contando historias junto al fuego', 'Cantando junto al fuego'][Math.floor(rng() * 3)];
        if (job.ok) return;
      }
      const friend = invited ?? nearPerson(w, e, 20, o => lifeStage(w, o) !== 'young' && (friendsOf(w, e).includes(o) || w.get(e, 'Family')?.partner === o));
      if (friend != null) {
        job.kind = 'chat'; job.mate = friend; invite(w, friend, e, tick);
        job.label = `Charlando con ${nameOf(w, friend)}`;
        return;
      }
      job.kind = 'walk';
      const t = ctx.grid.nearbyTile(rng, Math.floor(p.x), Math.floor(p.y), 6);
      job.ok = !!t && goTo(ctx, e, t[0], t[1], { maxNodes: 1500 });
      job.label = 'Paseando para despejarse';
    },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, n = w.get(e, 'Needs'), mover = w.get(e, 'Mover');
      if (++job.t > 450 || (n.fun ?? 1) >= 0.97) return 'DONE';
      let gain = 0.003;
      if (job.kind === 'tag' || job.kind === 'chat') {
        const m = job.mate;
        if (m == null || !w.has(m, 'Position')) return 'DONE';
        const mp = w.get(m, 'Position'), p = w.get(e, 'Position'), d = Math.hypot(mp.x - p.x, mp.y - p.y);
        if (job.kind === 'tag') {                                              // se persiguen alrededor del otro
          if (arrived(ctx, e) || tick >= job.next) {
            const tx = Math.floor(mp.x + (rng() - 0.5) * 6), ty = Math.floor(mp.y + (rng() - 0.5) * 6);
            if (ctx.grid.passable(tx, ty)) goTo(ctx, e, tx, ty, { maxNodes: 300 });
            mover.run = rng() < 0.7; job.next = tick + 25 + Math.floor(rng() * 20);
            if (rng() < 0.05) floatText(p.x, p.y - 1.2, '¡Te toqué!', '#f4e6c8');
          }
          gain = d < 4 ? 0.006 : 0.002;
        } else {                                                               // charla: se acerca y se queda al lado
          if (d > 1.6) { if (tick >= job.next) { goTo(ctx, e, Math.floor(mp.x), Math.floor(mp.y), { adjacent: true, maxNodes: 1500 }); job.next = tick + 20; } gain = 0.001; }
          else { mover.path.length = 0; p.face = mp.x > p.x ? 1 : -1; gain = 0.006; if (tick % 20 === 0) bond(w, e, m, 0.004, false); }
        }
      } else if (job.kind === 'fire') {
        if (!arrived(ctx, e)) return 'RUNNING';
        gain = company(w, e) ? 0.006 : 0.004;
      } else if (job.kind === 'walk') {
        if (!job.ok) return 'FAIL';
        if (arrived(ctx, e)) { if (tick >= job.next) { const p = w.get(e, 'Position'), t = ctx.grid.nearbyTile(rng, Math.floor(p.x), Math.floor(p.y), 5); if (t) goTo(ctx, e, t[0], t[1], { maxNodes: 800 }); job.next = tick + 60; } }
      } else {                                                                 // un chico que juega solo, cerca de donde está
        if (arrived(ctx, e) && tick >= job.next) { const p = w.get(e, 'Position'), t = ctx.grid.nearbyTile(rng, Math.floor(p.x), Math.floor(p.y), 2); if (t) goTo(ctx, e, t[0], t[1], { maxNodes: 200 }); job.next = tick + 50; }
        gain = 0.004;
      }
      n.fun = Math.min(1, (n.fun ?? 1) + gain);
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; b.chatWith = null; },
  },

  // Frío en invierno: a casa si el hogar está encendido, si no al fuego del campamento o del almacén.
  WarmUp: {
    label: 'Buscando calor',
    start(ctx, e, job) {
      const { w } = ctx, hut = w.get(e, 'Home')?.hut, st = hut != null && w.has(hut, 'Structure') ? w.get(hut, 'Structure') : null;
      const fire = fireOf(w, ctx.village);
      job.t = 0;
      if (st?.lit) { const [x, y] = tileOf(w.get(hut, 'Position')); job.home = true; job.ok = goTo(ctx, e, x, y, { adjacent: true, maxNodes: 6000 }); job.label = 'Volviendo a casa a calentarse'; }
      if (!job.ok && fire) {
        job.home = false;
        const tx = Math.floor(fire[0] + (ctx.rng() < 0.5 ? -2 : 2)), ty = Math.floor(fire[1] + 1);
        job.ok = (ctx.grid.passable(tx, ty) && goTo(ctx, e, tx, ty, { maxNodes: 6000 })) || goTo(ctx, e, Math.floor(fire[0]), Math.floor(fire[1]), { adjacent: true, maxNodes: 6000 });
        job.label = 'Yendo al fuego a calentarse';
      }
    },
    step(ctx, e, job) {
      const { w } = ctx, n = w.get(e, 'Needs'), b = w.get(e, 'Brain');
      if (!job.ok) { (b.cooldown ??= {}).WarmUp = ctx.tick + 300; return 'DONE'; }   // no hay fuego: aguanta
      if (!arrived(ctx, e)) return ++job.t > 2000 ? 'FAIL' : 'RUNNING';
      if (job.home) { b.inside = true; job.label = 'Calentándose en casa'; }
      else job.label = 'Calentándose junto al fuego';
      return (n.warm ?? 1) >= 0.95 || ++job.t > 2600 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').inside = false; },
  },
};

// Otra persona cerca que cumpla el filtro (despierta, sin crisis).
function nearPerson(w, e, r, filter) {
  const p = w.get(e, 'Position');
  let best = null, bd = r;
  for (const o of w.query('Person', 'Position', 'Health')) {
    if (o === e || w.get(o, 'Brain')?.asleep || w.get(o, 'Mood')?.break || !filter(o)) continue;
    const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
// Invita al otro a sumarse (si no estaba ya en lo mismo).
function invite(w, o, from, tick) { const b = w.get(o, 'Brain'); if (b && b.job?.type !== 'Leisure') { b.chatWith = from; b.chatUntil = tick + 60; } }
// ¿Hay alguien más a menos de 3 casillas?
function company(w, e) {
  const p = w.get(e, 'Position');
  for (const o of w.query('Person', 'Position')) { if (o === e) continue; const q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) < 3 && Math.abs(q.y - p.y) < 3) return true; }
  return false;
}

// Lo que hace cada uno alrededor de un parto (cuándo nace cada una: world/birth.js).
// · La madre: se aparta a un lugar tapado y seco, se echa y hace fuerza. Ya con las crías afuera se da vuelta y las lame; la que las tiene
//   ciegas o débiles se queda echada mientras maman por primera vez. La mujer pare en su casa, y sale con el bebé en brazos.
// · La cría: sale mojada y descansa. El ternero prueba a pararse, se cae y vuelve a probar; el cachorro se arrastra hasta la panza.
// · Los suyos: las elefantas rodean a la que pare mirando para afuera y tocan al recién nacido; el padre y el sanador esperan en la puerta.
import { leaveShell } from '../../world/hatching.js';
import { SPECIES } from '../../data/species.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { floatText } from '../../core/fx.js';
import { lifeStage } from '../../entities/spawn.js';
import { birthOf, inLabor, laboring, kidsBeside, roomBehind, seen, damp, MILK } from '../../world/birth.js';
import { halfLong } from '../../world/bodies-apart.js';
import { shelterAt, coverAt } from '../../world/animal-life.js';
import { roofOver } from '../../world/indoors.js';
import { closeIn, spotFood, FEET } from '../reach.js';
import { dangerAt } from '../mind.js';
import { groupOf } from '../herd.js';
import { tileOf } from '../senses.js';
import { foeHitting } from '../struck.js?v=744';
import { headHome, walkHome, homeOf, beside } from '../bedtime.js';
import { memoOf, count } from '../ethology.js';
import { goTo, pick } from './ethology-jobs.js';

const ARMS = 1.6 * TICKS_PER_DAY, NEAR_HOME = 40;                         // cuánto anda el bebé en brazos; de qué distancia vienen a la puerta
const HEAVY = ['Chop', 'Uproot', 'MineCoal', 'Mine', 'HuntGame', 'Raid', 'March', 'Defend', 'Repel', 'FishBoat', 'WhaleHunt', 'SealHunt', 'Umiak', 'Caravan', 'Envoy', 'Train', 'FillDen', 'Extinguish'];
const walking = (w, e) => w.get(e, 'Mover').path.length > 0, halt = (w, e) => { const m = w.get(e, 'Mover'); m.path.length = 0; m.run = false; };
const human = (w, e) => w.has(e, 'Person');
const gap = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };
const age = (w, e) => w.get(e, 'Age')?.ticks ?? 1e9;

// Su madre lo puede llevar encima: está viva, en tierra y no se fue a la guerra ni al mar.
function carrier(w, e) {
  if (!human(w, e) || age(w, e) > ARMS) return null;
  const m = w.get(e, 'Family')?.mother; if (m == null || !w.has(m, 'Health') || !w.has(m, 'Brain')) return null;
  const b = w.get(m, 'Brain'), j = b.job;
  if (b.canoe != null || j?.aboard || j?.type === 'Raid' || w.get(m, 'Mover')?.aloft) return null;
  return gap(w, e, m) < (b.job && w.get(e, 'Brain').job?.type === 'InArms' ? 6 : 1.8) ? m : null;
}
// Qué hace por el parto, si le toca algo: le gana a todo menos al fuego y a un cazador encima. Lo llama think() (ai/utility.js).
export function birthJob(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), job = b.job?.type;
  if (b.nb) {
    if (human(w, e) && !b.nb.hid) b.nb.up = 1;                            // la madre lo levanta enseguida
    if (!b.nb.up) return o.FleeFire > 0 && !b.nb.hid && tick - b.nb.at > b.nb.out ? null : 'Newborn';
    if (!damp(b.nb, tick)) b.nb = null;                                   // ya se secó
  }
  if (b.wasIn) { b.wasIn = 0; if (!b.kit) b.inDen = false; }              // nació bajo tierra: desde acá se ocupan de ella los de la cueva
  if (human(w, e) && age(w, e) < ARMS) return carrier(w, e) != null ? 'InArms' : null;
  if (tick - (b.babe ?? -99) < 40) for (const k of HEAVY) if (o[k] > 0) o[k] *= 0.2;   // con el bebé encima, lo pesado y lo peligroso lo hacen otros
  const scared = o.FleeFire > 0 || o.Flee > 0.9 || o.Protect > 0.9;
  if (w.has(e, 'Pregnancy') && inLabor(w, e, tick) && !b.inDen && b.canoe == null && !b.job?.aboard) {
    const n = w.get(e, 'Needs'), close = w.get(e, 'Pregnancy').dueAt - tick < 60;
    if (scared || o.NestBuild > 0 && !w.get(e, 'Brain').farrow || !close && job !== 'Labor' && ((n.thirst ?? 1) < 0.2 || n.hunger < 0.15)) return null;   // primero toma agua
    return 'Labor';
  }
  if (b.fresh != null) { const hit = scared || foeHitting(w, e, tick) != null; if (hit || b.inDen || tick - b.fresh > 700) b.fresh = hit ? b.fresh : null; else return 'AfterBirth'; }   // con uno encima, primero se ocupa de ése; después vuelve a sus recién nacidos
  if (b.asleep || scared || w.has(e, 'Sick') || b.job?.aboard || b.canoe != null) return null;
  const id = w.get(e, 'Species').id;
  if (id !== 'elephant' && id !== 'human') return null;
  for (const [m] of laboring(w, tick)) if (m !== e && w.get(m, 'Species').id === id && cares(ctx, e, m, id)) { b.attend = m; return 'Attend'; }
  return null;
}
function cares(ctx, e, m, id) {
  const { w } = ctx, n = w.get(e, 'Needs');
  if (n.hunger < 0.25 || (n.thirst ?? 1) < 0.25 || n.energy < 0.2 || lifeStage(w, e) === 'young') return false;
  if (id === 'elephant') return w.get(e, 'Sex')?.sex === 'F' && !w.has(e, 'Livestock') && gap(w, e, m) < 14;
  if (!w.get(m, 'Brain').inside || w.has(e, 'Soldier') || w.get(e, 'Mood')?.break || gap(w, e, m) > NEAR_HOME) return false;   // en su casa: esperan en la puerta
  if (w.get(e, 'Home')?.village !== w.get(m, 'Home')?.village) return false;
  return w.get(m, 'Pregnancy')?.fatherId === e || w.has(e, 'Healer') || w.get(m, 'Family')?.mother === e;
}

// Dónde parir: tapado, en seco, lejos de los demás y de donde vio peligro.
function quiet(ctx, e) {
  const { w, grid } = ctx, b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id], herd = groupOf(w, e, 16).map(o => w.get(o, 'Position')), r = w.has(e, 'Livestock') || w.has(e, 'Pet') ? 4 : 8;
  return pick(ctx, e, r, (x, y, d) => (coverAt(grid, sp, x, y) ? 0.6 : 0) + shelterAt(grid, x, y) + (grid.grass[y * grid.w + x] ?? 0) * 0.4 - d * 0.06 - dangerAt(b, x, y) * 1.5 - (grid.tree[y * grid.w + x] ? 2 : 0)
    - (grid.farm?.[y * grid.w + x] ? 3 : 0) - herd.reduce((t, q) => t + Math.max(0, 5 - Math.hypot(q.x - x, q.y - y)) * 0.2, 0), true);
}
const LABEL = { lie: 'Echada, haciendo fuerza: está pariendo', stand: 'Parada, haciendo fuerza: está pariendo', sit: 'Sentada, haciendo fuerza: está pariendo' };
export const BIRTH_JOBS = {
  Labor: {
    label: 'Se aparta: siente que ya viene su cría',
    start(ctx, e, job) {
      const { w } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, L = w.get(e, 'Pregnancy')?.lab;
      job.ok = true;
      if (human(w, e)) { job.label = 'Siente que ya viene su bebé: vuelve a su casa'; job.going = homeOf(w, e) != null && headHome(ctx, e, 1); if (job.going) return; }
      if (L?.k > 0) { halt(w, e); return; }                              // ya nació la primera: no se va
      const s = b.farrow ? [b.farrow.x, b.farrow.y] : id === 'lion' && memoOf(b).lair ? memoOf(b).lair : quiet(ctx, e);
      if (s) goTo(ctx, e, s[0], s[1], { maxNodes: 2500 });               // si no hay cómo, es acá
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), preg = w.get(e, 'Pregnancy'), B = birthOf(w.get(e, 'Species').id), p = w.get(e, 'Position');
      if (!preg) return 'DONE';
      if (job.going) {
        const r = walkHome(ctx, e, job); if (r === 'go') return 'RUNNING';
        job.going = false; if (r === 'in') { b.inside = true; job.hut = homeOf(w, e); halt(w, e); }
      }
      if (b.inside) {
        if (!beside(w, e, job.hut)) { b.inside = false; return 'RUNNING'; }   // se quedó sin casa
        job.down = true; job.label = preg.lab?.k ? 'En su casa: ya nació su bebé' : 'En su casa, está pariendo'; return 'RUNNING';
      }
      if (walking(w, e)) return 'RUNNING';
      if (!job.down) {
        job.down = true; b.resting = B.how !== 'stand';
        const f = p.face ?? 1; if (!roomBehind(w, grid, e, f) && roomBehind(w, grid, e, -f)) p.face = -f;   // deja lugar atrás
        if (!preg.lab?.k) count(grid, 'parto');
      }
      job.label = human(w, e) ? 'Está pariendo' : preg.lab?.k ? 'Pariendo: ya nació una' : LABEL[B.how];
      return 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = false; if (job.hut != null && b.fresh == null) b.inside = false; },
  },

  // Recién paridas: las lame y las deja mamar.
  AfterBirth: {
    label: 'Con su recién nacida',
    start(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); job.t = 0; if (human(ctx.w, e) && beside(ctx.w, e, homeOf(ctx.w, e))) { job.hut = homeOf(ctx.w, e); b.inside = true; } },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, B = birthOf(id), all = kidsBeside(w, e, tick), kids = all.filter(k => !w.get(k, 'Brain').nb.up);
      seen(e, tick, true); job.t++;
      if (b.inside) {
        if (!beside(w, e, job.hut)) b.inside = false;
        if (job.t === 12 && all.length) { const h = w.get(job.hut, 'Position'); if (h) floatText(h.x, h.y - 1.6, '¡Buaaa!', '#ffe9c8'); }
        job.label = 'En la cama, con su bebé recién nacido'; if (job.t < MILK) return 'RUNNING'; b.fresh = null; return 'DONE';
      }
      if (!all.length || (B.up || human(w, e) ? !kids.length : job.t > MILK + 260)) { b.fresh = null; return 'DONE'; }
      if (human(w, e)) { job.label = 'Con su bebé recién nacido'; halt(w, e); return 'RUNNING'; }
      if (!B.up || !B.dry) {                                             // se queda echada (la gorila, sentada con la cría contra el pecho)
        halt(w, e); job.sit = true; b.resting = true; const f = tick % 90 < 45 && B.dry; if (!f && !B.dry) { job.label = 'Echada, los deja prenderse a las tetas'; return 'RUNNING'; }
        job.label = kids.length > 1 || all.length > 1 ? 'Echada: lame a sus recién nacidos y los deja mamar' : 'Echada: lame a su recién nacida y la deja mamar'; return 'RUNNING';
      }
      const k = kids[Math.floor(job.t / 80) % kids.length]; job.kid = k; job.sit = job.licks = false;
      if (k == null) return 'RUNNING';
      const q = w.get(k, 'Position');
      if (tick < w.get(k, 'Brain').nb.at + w.get(k, 'Brain').nb.out) return 'RUNNING';   // todavía está saliendo
      const c = closeIn(ctx, e, spotFood(q.x, q.y + FEET, halfLong(w, k) * 0.5), job); job.label = 'Se levanta y busca a su recién nacida';
      if (c !== 'there') { if (c === 'no') halt(w, e); return 'RUNNING'; }
      job.licks = true; job.label = B.how === 'stand' ? 'Ayuda a su cría a pararse, con la trompa' : 'Lame a su recién nacida: la seca y la hace moverse';
      w.get(k, 'Brain').nb.at -= tick % 4 === 0 ? 1 : 0;                 // lamida, se seca y se anima antes
      return 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = false; if (job.hut != null) b.inside = false; },
  },

  // La recién nacida.
  Newborn: {
    label: 'Naciendo',
    start(ctx, e, job) { const { w } = ctx, b = w.get(e, 'Brain'); b.asleep = false; job.near = true; job.mom = w.get(e, 'Family').mother; job.pose = 'sleep'; halt(w, e); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), nb = b.nb, n = w.get(e, 'Needs'), mom = w.has(job.mom, 'Health') ? job.mom : null, B = birthOf(w.get(e, 'Species').id), p = w.get(e, 'Position');
      if (!nb) return 'DONE';
      n.energy = Math.max(n.energy, 0.5);
      if (nb.hid) {                                                       // en la cueva o en la casa: al lado de la madre, hasta que termine
        const mb = mom != null ? w.get(mom, 'Brain') : null, on = mb && tick - nb.at < 400 && (w.has(mom, 'Pregnancy') || !mb.inDen && mb.fresh != null && mb.inside) && (mb.inDen || mb.inside);
        if (on) { const q = w.get(mom, 'Position'); p.x = q.x; p.y = q.y; b.inDen = !!mb.inDen; b.inside = !!mb.inside; if (b.inside) job.hut = roofOver(w, mom); job.label = 'Recién nacido, con su madre'; return 'RUNNING'; }
        nb.up = 1; if (b.inDen) b.wasIn = 1; b.inside = false; return 'DONE';
      }
      const t = tick - nb.at - nb.out;
      if (nb.egg) {                                                       // sale del huevo, queda rendida y se seca (la serpiente asoma la cabeza y mira un buen rato)
        job.inside = t < 0; job.pose = t < 0 ? (nb.egg === 'snake' ? 'lie' : null) : t < 90 ? 'sleep' : t < 200 ? 'lie' : null; job.label = t < 0 ? (nb.egg === 'snake' ? 'Asoma la cabeza del huevo y mira' : 'Saliendo del huevo') : t < 90 ? 'Recién salida del huevo: descansa' : 'Se seca';
        if (t === 0) { leaveShell(grid, p.x, p.y + 0.3, 0, nb.egg, tick); count(grid, 'naceUno'); }
        if (t < 260) return 'RUNNING'; nb.up = 1; return 'DONE';
      }
      if (t < 0) { job.label = 'Está naciendo'; return 'RUNNING'; }
      if (t === 1 || !job.out) { job.out = true; if (t < 10) count(grid, 'naceUno'); }
      if (B.up) {                                                         // se para: descansa, prueba, se cae, prueba, y al final se sostiene
        const u = t / (B.up * (0.8 + (e * 0.618 % 1) * 0.45)); job.near = true;
        job.pose = u < 0.14 ? 'sleep' : u < 0.36 ? 'lie' : u < 0.45 ? 'rise' : u < 0.58 ? 'lie' : u < 0.7 ? 'rise' : u < 0.78 ? 'lie' : u < 0.86 ? 'rise' : 'wobble';
        job.label = u < 0.14 ? 'Recién nacida: respira por primera vez' : u < 0.36 ? 'Levanta la cabeza por primera vez' : job.pose === 'rise' ? 'Prueba a pararse' : job.pose === 'lie' ? 'Se cayó: descansa y prueba otra vez' : 'Parada, con las patas temblando';
        if (u < 1.05) return 'RUNNING';
        nb.up = 1; n.hunger = Math.min(n.hunger, 0.55); count(grid, 'seParo'); return 'DONE';   // y con hambre: va derecho a mamar
      }
      if (t < 40) { job.pose = 'sleep'; job.label = 'Recién nacido: respira por primera vez'; return 'RUNNING'; }
      if (mom == null || gap(w, e, mom) > 2.5) { nb.up = 1; return 'DONE'; }
      const q = w.get(mom, 'Position'), f = q.face ?? 1, L = halfLong(w, mom), long = halfLong(w, e), tx = q.x - f * L * 0.35 + ((nb.k % 6) - 1.5) * Math.min(0.16, long * 0.7) * -f, ty = q.y + 0.1 + (nb.k % 2) * 0.05;
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
      if (d > 0.05 && !job.on) { const v = Math.min(d, t % 22 < 12 ? 0.022 : 0.004); p.x += dx / d * v; p.y += dy / d * v; if (Math.abs(dx) > 0.05) p.face = dx > 0 ? 1 : -1; job.pose = 'low'; job.label = 'Todavía no ve: se arrastra hasta la panza de su madre'; if (t < 300) return 'RUNNING'; }
      job.on ??= tick; job.pose = 'lie'; job.label = 'Mamando por primera vez'; n.hunger = Math.min(1, n.hunger + 0.01); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.01);
      if (tick - job.on < MILK && w.get(mom, 'Brain').job?.type !== 'Flee' && (w.has(mom, 'Pregnancy') || w.get(mom, 'Brain').fresh != null)) return 'RUNNING';
      nb.up = 1; return 'DONE';
    },
  },

  // El bebé, en brazos de su madre: va adonde va ella y mama ahí mismo.
  InArms: {
    label: 'En brazos de su madre',
    start(ctx, e, job) { const { w } = ctx; job.near = true; job.mom = w.get(e, 'Family').mother; halt(w, e); w.get(e, 'Brain').asleep = false; },
    step(ctx, e, job) {
      const { w } = ctx, m = carrier(w, e), b = w.get(e, 'Brain'); if (m == null) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(m, 'Position'), n = w.get(e, 'Needs'), mn = w.get(m, 'Needs'); halt(w, e);
      p.x = q.x; p.y = q.y; p.face = q.face; w.get(m, 'Brain').babe = ctx.tick;
      const hut = roofOver(w, m); b.inside = !!w.get(m, 'Brain').inside; job.hut = hut;
      for (const k of ['hunger', 'thirst']) if (job[k] || (n[k] ?? 1) < 0.5) { job[k] = n[k] < 0.95; if (mn[k] > 0.08) { n[k] = Math.min(1, n[k] + 0.012); mn[k] -= 0.0025; } }
      n.energy = Math.min(1, n.energy + 0.002); for (const k of ['clean', 'fun', 'warm', 'social']) if (n[k] != null) n[k] = Math.min(1, Math.max(n[k], 0.6));
      job.eats = !!(job.hunger || job.thirst); job.label = job.eats ? 'Mamando en brazos de su madre' : n.energy < 0.7 || ctx.clock?.isNight ? 'Durmiendo en brazos de su madre' : 'En brazos de su madre, mirando todo';
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').inside = false; },
  },

  // Los que esperan al lado de la que está pariendo.
  Attend: {
    label: 'Va con la que está por parir',
    start(ctx, e, job) {
      const { w, grid } = ctx, m = w.get(e, 'Brain').attend; job.mom = m; job.t = 0; if (m == null || !w.has(m, 'Position')) { job.ok = false; return; }
      const H = human(w, e), h = H ? roofOver(w, m) : null, q = w.get(h ?? m, 'Position'), [mx, my] = tileOf(q);
      if (H) { job.ok = gap(w, e, m) < 1.8 || goTo(ctx, e, mx, my, { adjacent: true, maxNodes: 6000 }); return; }
      const slots = []; for (let k = 0; k < 8; k++) { const a = (e * 0.618 % 1 + k / 8) * Math.PI * 2, x = Math.round(mx + Math.cos(a) * 2.6), y = Math.round(my + Math.sin(a) * 2); if (grid.inside(x, y) && grid.passable(x, y, false)) slots.push([x, y]); }
      job.ok = slots.some(s => goTo(ctx, e, s[0], s[1], { maxNodes: 900 }));
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, it = job.ok && laboring(w, tick).find(([m]) => m === job.mom); if (!it || ++job.t > 1600) return job.ok ? 'DONE' : 'FAIL';
      const H = human(w, e), born = it[1] || w.get(job.mom, 'Pregnancy')?.lab?.k > 0, p = w.get(e, 'Position'), q = w.get(job.mom, 'Position');
      if (walking(w, e)) { job.label = H ? 'Corre a la casa: está por nacer el bebé' : 'Va a rodear a la que está pariendo'; return 'RUNNING'; }
      if (H) { p.face = q.x >= p.x ? 1 : -1; job.label = born ? '¡Nació! Escucha llorar al bebé desde la puerta' : w.has(e, 'Healer') ? 'En la puerta, atento por si hace falta' : 'En la puerta, esperando que nazca el bebé'; return 'RUNNING'; }
      job.touch = born && gap(w, e, job.mom) < 3.4; p.face = (born ? q.x >= p.x : q.x < p.x) ? 1 : -1;   // cuidan mirando para afuera; cuando nace, se dan vuelta
      job.label = born ? 'Toca al recién nacido con la trompa' : 'Rodea a la que está pariendo, mirando para afuera';
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').attend = null; },
  },
};

// Lo que piensa cada uno (ai/inner.js).
export function birthThought(w, e, fem) {
  const b = w.get(e, 'Brain'), j = b.job, H = human(w, e);
  switch (j?.type) {
    case 'Labor': return !j.down ? (H ? 'Ya viene. Quiero estar en casa.' : 'Algo se mueve adentro mío. Quiero estar sola, en un lugar tranquilo.') : w.get(e, 'Pregnancy')?.lab?.k ? (H ? 'Ya está acá...' : '¡Ya salió una! Y todavía falta.') : H ? 'Duele. Respiro hondo. Ya falta poco.' : 'Duele... una fuerza más.';
    case 'AfterBirth': return H ? 'Hola. Al fin te veo la cara.' : j.licks ? 'Hola. Así huele la mía. ¡Arriba, vamos!' : 'Son míos. Que nadie se acerque.';
    case 'Newborn': return b.nb?.egg ? (j.inside ? 'Está apretado acá. ¡Empujo!' : 'Afuera es enorme. Tengo frío.') : b.nb?.hid ? 'Oscuro y calentito.' : j.pose === 'rise' ? '¿Cómo se usan estas patas?' : j.pose === 'wobble' ? '¡Me paré! Se mueve todo...' : j.on ? 'Leche. Calor. Mamá.' : j.pose === 'low' ? 'No veo nada. Huelo leche, por ahí.' : 'Hay luz. Hace frío. ¿Quién me toca?';
    case 'InArms': return j.eats ? 'Leche...' : 'Mamá camina y me hamaca.';
    case 'Attend': return H ? (w.get(j.mom, 'Pregnancy')?.fatherId === e ? 'Que salga todo bien. Que salga todo bien.' : 'Me quedo cerca: puede hacer falta una mano.') : j.touch ? '¡Uno nuevo! Que me conozca el olor.' : 'Mientras ella puja, nadie pasa.';
  }
  return '';
}

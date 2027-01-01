// Tareas de las necesidades de los aldeanos: tomar agua, lavarse o bañarse, divertirse y calentarse.
import { drankAt } from '../unicorn.js?v=895';
import { swap } from '../../world/economy.js?v=895';
import { goFront } from '../doorway.js?v=895';
import { coldFor } from '../../world/frost.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { lifeStage } from '../../entities/spawn.js';
import { drinkableNear } from '../../world/lakes.js';
import { floatText as fxText, burst } from '../../core/fx.js';
const floatText = (x, y, text, color) => fxText(x, y, text, color, 'people');   // textos de la gente: se ven con cualquier zoom
import { nameOf } from '../../world/family.js';
import { bond, friendsOf } from '../../world/social.js';
import { gossip } from '../human-mind.js';
import { waterFor } from '../utility.js';
import { nearTown } from '../../world/on-road.js';
import { wellOf, fireOf } from '../../world/human-needs.js';
import { plazaFire, plazaSeat, seatTile, tavernOf } from '../../world/commons.js';
import { byTheFire, tellerNear } from '../../world/together.js?v=895';
import { countOf, take } from '../../entities/inventory.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const dist = (p, x, y) => Math.hypot(p.x - x - 0.5, p.y - y - 0.5);

// Agua para tomar o lavarse: el pozo de la aldea o la orilla de un lago (la que quede más cerca). { kind, at } o null.
export function waterSource(ctx, e, lakeFirst = false) {
  const { w } = ctx, p = w.get(e, 'Position'), well = wellOf(w, ctx.village), lake = waterFor(ctx, e);
  const wp = well != null ? tileOf(w.get(well, 'Position')) : null;
  const dW = wp ? dist(p, ...wp) : Infinity, dL = lake ? dist(p, ...lake) : Infinity;
  if (lake && (dL + 4 < dW || (lakeFirst && dL < 12))) return { kind: 'lake', at: lake };
  return wp ? { kind: 'well', at: wp, e: well } : lake ? { kind: 'lake', at: lake } : null;
}
export function goToWater(ctx, e, job, src) {
  job.src = src;
  if (!src) return false;
  return src.kind === 'well' ? goFront(ctx, e, src.e) : goTo(ctx, e, src.at[0], src.at[1], { maxNodes: 6000 });
}
// En el pozo se ve lo que hace: primero sube el balde tirando de la soga, después toma o se lava. En el lago junta el agua con las manos.
export function atWell(ctx, e, job, act) {
  const p = ctx.w.get(e, 'Position'), well = job.src.kind === 'well'; job.up = (job.up ?? 0) + 1; p.dir = 'side';
  if (well) p.face = Math.sign(job.src.at[0] + 0.5 - p.x) || p.face;
  else { const [x, y] = tileOf(p), wet = [1, -1, 2, -2].find(d => ctx.grid.inside(x + d, y) && !ctx.grid.passable(x + d, y)); if (wet) p.face = Math.sign(wet); }
  job.act = well && job.up < 14 ? 'draw' : !well && act === 'wash' ? null : act;
}
// Llegó al agua: el lago de esa orilla (si sigue habiendo agua), o el pozo.
export function atWater(ctx, e, job) {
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
      job.label = `Tomando agua en ${where}`; atWell(ctx, e, job, 'sip');
      n.thirst = Math.min(1, (n.thirst ?? 1) + 0.02);
      if (n.thirst >= 0.98) { if (job.src?.kind === 'lake') drankAt(ctx, e); return 'DONE'; }
      return 'RUNNING';
    },
  },

  // Higiene: prefieren bañarse en un lago (donde no hace frío); si no, se lavan en el pozo (o en casa).
  Bathe: {
    label: 'Yendo a lavarse',
    start(ctx, e, job) {
      const warm = !coldFor(ctx.w, ctx.grid, e);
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
        job.label = job.src.kind === 'lake' ? `Bañándose en ${where}` : 'Lavándose en el pozo'; atWell(ctx, e, job, 'wash');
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
      job.t = 0; job.next = 0; job.walk = 0;
      const invited = b.chatWith != null && tick < (b.chatUntil ?? 0) && w.has(b.chatWith, 'Health') ? b.chatWith : null;
      const teller = young && hour >= 17.5 && !invited ? tellerNear(w, e, 18) : null;
      if (teller != null) {                                                      // los chicos se arriman al que cuenta una historia
        const q = w.get(teller, 'Position'), a = rng() * 6.283, tx = Math.floor(q.x + Math.cos(a) * 2.4), ty = Math.floor(q.y + Math.sin(a) * 1.8 + 0.6);
        job.kind = 'fire'; job.label = 'Se arrima a escuchar una historia';
        job.ok = ctx.grid.passable(tx, ty) && !ctx.grid.blocked[ty * ctx.grid.w + tx] && goTo(ctx, e, tx, ty, { maxNodes: 4000 });
        if (job.ok) return;
      }
      if (young) {
        job.mate = invited ?? nearPerson(w, e, 14, o => lifeStage(w, o) === 'young');
        job.kind = job.mate != null ? 'tag' : 'solo';
        if (job.mate != null) invite(w, job.mate, e, tick);
        job.label = job.kind === 'tag' ? `Jugando a la mancha con ${nameOf(w, job.mate)}` : ['Jugando con una pelota de trapo', 'Juntando piedritas', 'Haciendo dibujos en la tierra'][Math.floor(rng() * 3)];
        return;
      }
      const fire = fireOf(w, ctx.village), plaza = plazaFire(w, ctx.village), tav = tavernOf(w, ctx.village);
      const evening = hour >= 17.5 && hour < 23, rain = ctx.grid.weather === 'rain', cold = coldFor(w, ctx.grid, e);
      const tq = tav != null ? w.get(tav, 'Position') : null, near = tq && Math.hypot(tq.x - w.get(e, 'Position').x, tq.y - w.get(e, 'Position').y) < 24;
      if (near && evening && !invited && (rain || !plaza || rng() < (cold ? 0.6 : 0.45))) {   // a la taberna: siempre si llueve
        job.kind = 'tavern'; job.tav = tav;
        job.ok = goToDoor(ctx, e, tav);
        job.label = rain ? 'Yendo a la taberna a resguardarse de la lluvia' : 'Yendo a la taberna';
        if (job.ok) return;
      }
      if (plaza && evening && !invited) {                                        // a la plaza: una ronda alrededor del fogón
        const s = plazaSeat(w, ctx.grid, ctx.village, rng, seatsTaken(w, e));
        if (s && goTo(ctx, e, s[0], s[1], { maxNodes: 4000 })) {
          job.ok = true; job.seat = s[2]; job.seatAt = s[1] * ctx.grid.w + s[0]; job.fire = plaza;
          const k = Math.floor(rng() * 5);
          job.kind = k === 4 ? 'dance' : 'fire'; job.sing = k === 2;
          job.label = ['Charlando junto al fogón', 'Mirando el fuego del fogón', 'Cantando junto al fogón', 'Asando castañas en el fogón', 'Bailando alrededor del fogón'][k];
          return;
        }
      }
      if (fire && hour >= 17.5 && hour < 21 && !invited) {                       // al atardecer, junto al fuego
        job.kind = 'fire';
        const a = rng() * 6.283, tx = Math.floor(fire[0] + Math.cos(a) * 2.2), ty = Math.floor(fire[1] + Math.sin(a) * 1.6 + 0.8);
        job.ok = ctx.grid.passable(tx, ty) && goTo(ctx, e, tx, ty, { maxNodes: 4000 });
        job.label = ['Charlando junto al fuego', 'Mirando el fuego', 'Cantando junto al fuego'][Math.floor(rng() * 3)];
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
      if (++job.t > 450 || ((n.fun ?? 1) >= 0.97 && !(job.kind === 'fire' && (job.sat ?? 0) < 250) && !job.tell)) return 'DONE';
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
          else { mover.path.length = 0; p.face = mp.x > p.x ? 1 : -1; gain = 0.006; if (tick % 20 === 0) bond(w, e, m, 0.004, false); if (job.t % 60 === 30) { const deal = swap(ctx, e, m); if (deal) floatText(p.x, p.y - 1.3, deal, '#f4e6c8', 'people'); else gossip(ctx, e, m); } }
        }
      } else if (job.kind === 'tavern') {                                        // adentro de la taberna: no se lo ve; se toma algo y se charla
        const tav = job.tav, b = w.get(e, 'Brain');
        if (tav == null || !w.has(tav, 'Structure')) { b.inside = false; b.inTavern = false; return 'DONE'; }
        if (!job.ok) return 'FAIL';
        if (!arrived(ctx, e)) { job.t--; return job.walk++ > 900 ? 'FAIL' : 'RUNNING'; }   // el camino no cuenta como rato en la taberna
        const q = w.get(tav, 'Position');
        if (!b.inTavern) { b.inside = true; b.inTavern = true; job.label = 'En la taberna, con los amigos'; job.drinkAt = tick + 20 + Math.floor(rng() * 60); }
        gain = 0.0025;                                                        // en la taberna el rato es largo
        if (!job.drank && tick >= job.drinkAt) {
          job.drank = true;
          const inv = w.get(tav, 'Inventory'), mead = countOf(inv, 'mead'), beer = countOf(inv, 'beer');
          const k = mead && (!beer || rng() < 0.5) ? 'mead' : beer ? 'beer' : null;
          if (k) {
            take(inv, k, 1); n.fun = Math.min(1, (n.fun ?? 1) + 0.2);
            job.label = k === 'mead' ? 'Tomando hidromiel en la taberna' : 'Tomando una cerveza en la taberna';
            if (rng() < 0.5) floatText(q.x + (rng() - 0.5) * 1.5, q.y - 2.6, '¡Salud!', '#f2c94c');
          } else job.label = 'Charlando en la taberna (no queda nada para tomar)';
        }
        if (tick % 40 === 0) { const m = patronOf(w, e, tav, rng); if (m != null) { bond(w, e, m, 0.004, false); if (tick % 80 === 0) gossip(ctx, e, m); } }
        if (tick % 90 === 0 && rng() < 0.3) floatText(q.x + (rng() - 0.5) * 1.6, q.y - 3, '♪', '#f4e6c8');   // música que se oye desde afuera
      } else if (job.kind === 'dance') {                                       // la ronda: de un lugar al siguiente alrededor del fogón
        if (!job.ok) return 'FAIL';
        if (!ctx.w.get(e, 'Brain') || !plazaFire(w, ctx.village)) return 'DONE';
        if (arrived(ctx, e) && tick >= job.next) {
          const t = seatTile(w, ctx.village, ++job.seat);
          if (t && ctx.grid.passable(t[0], t[1])) goTo(ctx, e, t[0], t[1], { maxNodes: 200 });
          job.next = tick + 18 + Math.floor(rng() * 10);
          if (rng() < 0.15) floatText(w.get(e, 'Position').x, w.get(e, 'Position').y - 1.4, '♪', '#f4e6c8');
        }
        gain = company(w, e) ? 0.008 : 0.005;
        n.energy = Math.max(0, n.energy - 0.0004);                             // bailar cansa
      } else if (job.kind === 'fire') {
        if (!arrived(ctx, e)) return 'RUNNING';
        if (job.fire) { const p = w.get(e, 'Position'); p.face = job.fire[0] > p.x ? 1 : -1; }   // mirando al fuego
        if (job.sing && tick % 60 === 0 && rng() < 0.35) { const p = w.get(e, 'Position'); floatText(p.x, p.y - 1.4, '♪', '#f4e6c8'); }
        if (!byTheFire(ctx, e, job) && tick % 60 === e * 7 % 60 && tellerNear(w, e) == null) { const m = besideFire(w, e, rng); if (m != null) gossip(ctx, e, m); }   // contar o escuchar historias (world/together.js), y si nadie cuenta nada, hablar con el de al lado
        gain = job.fire && job.seatAt != null ? (company(w, e) ? 0.003 : 0.002) : company(w, e) ? 0.006 : 0.004;   // la ronda del fogón dura más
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
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; b.chatWith = null; if (b.inTavern) { b.inside = false; b.inTavern = false; } },
  },

  // Frío en la tierra nevada: a casa si el hogar está encendido, si no al fuego del campamento o del almacén.
  WarmUp: {
    label: 'Buscando calor',
    start(ctx, e, job) {
      const { w } = ctx, town = nearTown(ctx, e), away = town !== ctx.village, hut = away ? null : w.get(e, 'Home')?.hut, st = hut != null && w.has(hut, 'Structure') ? w.get(hut, 'Structure') : null;
      const fire = fireOf(w, town);
      job.t = 0;
      if (st?.lit) { const [x, y] = tileOf(w.get(hut, 'Position')); job.home = true; job.ok = goTo(ctx, e, x, y, { adjacent: true, maxNodes: 6000 }); job.label = 'Volviendo a casa a calentarse'; }
      if (!job.ok && fire) {
        job.home = false;
        const plaza = plazaFire(w, town), s = plaza && plazaSeat(w, ctx.grid, town, ctx.rng, seatsTaken(w, e));
        const tx = s ? s[0] : Math.floor(fire[0] + (ctx.rng() < 0.5 ? -2 : 2)), ty = s ? s[1] : Math.floor(fire[1] + 1);
        job.ok = (ctx.grid.passable(tx, ty) && goTo(ctx, e, tx, ty, { maxNodes: 6000 })) || goTo(ctx, e, Math.floor(fire[0]), Math.floor(fire[1]), { adjacent: true, maxNodes: 6000 });
        if (s && job.ok) job.seatAt = s[1] * ctx.grid.w + s[0];
        job.label = plaza ? 'Yendo al fogón de la plaza a calentarse' : 'Yendo al fuego a calentarse';
      }
      const tav = tavernOf(w, town);
      if (!job.ok && tav != null) { job.home = false; job.tav = tav; job.ok = goToDoor(ctx, e, tav); job.label = 'Yendo a la taberna a calentarse'; }
    },
    step(ctx, e, job) {
      const { w } = ctx, n = w.get(e, 'Needs'), b = w.get(e, 'Brain');
      if (!job.ok) { (b.cooldown ??= {}).WarmUp = ctx.tick + 300; return 'DONE'; }   // no hay fuego: aguanta
      if (!arrived(ctx, e)) return ++job.t > 2000 ? 'FAIL' : 'RUNNING';
      if (job.home) { b.inside = true; job.label = 'Calentándose en casa'; }
      else if (job.tav != null) {
        if (!w.has(job.tav, 'Structure')) return 'DONE';
        b.inside = true; b.inTavern = true; job.label = 'Calentándose en la taberna';
      }
      else job.label = plazaFire(w, nearTown(ctx, e)) ? 'Calentándose junto al fogón de la plaza' : 'Calentándose junto al fuego';
      return (n.warm ?? 1) >= 0.95 || ++job.t > 2600 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inside = false; b.inTavern = false; },
  },
};

// A la puerta de un edificio (la casilla de adelante, al sur) o, si está tapada, a cualquier casilla de al lado.
function goToDoor(ctx, e, b) {
  const [x, y] = tileOf(ctx.w.get(b, 'Position'));
  return (ctx.grid.passable(x, y + 1) && !ctx.grid.blocked[(y + 1) * ctx.grid.w + x] && goTo(ctx, e, x, y + 1, { maxNodes: 6000 })) || goTo(ctx, e, x, y, { adjacent: true, maxNodes: 6000 });
}
// Lugares alrededor del fogón que ya eligieron otros (para no pararse dos en la misma casilla).
function seatsTaken(w, e) {
  const out = new Set();
  for (const o of w.query('Person', 'Brain')) { if (o === e) continue; const j = w.get(o, 'Brain').job; if (j?.seatAt != null) out.add(j.seatAt); }
  return out;
}
// Otro parroquiano adentro de la misma taberna (para charlar y hacerse amigos).
function patronOf(w, e, tav, rng) {
  const list = [];
  for (const o of w.query('Person', 'Brain')) { if (o === e) continue; const b = w.get(o, 'Brain'); if (b.inTavern && b.job?.tav === tav) list.push(o); }
  return list.length ? list[Math.floor(rng() * list.length)] : null;
}
// Con quién habla el que está junto al fuego: alguien despierto que también está ahí. De noche, junto al fuego, es cuando la gente de verdad habla de los otros, de lo que
// pasó y de lo que cree (Wiessner 2014); antes se sentaban «charlando» y nadie decía nada: en un día entero, seis pueblos juntos tenían ocho charlas.
function besideFire(w, e, rng) {
  const p = w.get(e, 'Position'), L = []; for (const o of w.query('Person', 'Brain')) { if (o === e) continue; const q = w.get(o, 'Position'), b = w.get(o, 'Brain'); if (Math.abs(q.x - p.x) < 5 && Math.abs(q.y - p.y) < 5 && !b.asleep && !b.inside && (b.job?.type === 'WarmUp' || b.job?.type === 'Leisure' && b.job.kind === 'fire')) L.push(o); }
  return L.length ? L[Math.floor(rng() * L.length)] : null;
}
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

// Tareas de los animales. Cada una es una pequeña máquina de estados:
// start(ctx, e, job) prepara; step(ctx, e, job) devuelve 'RUNNING' | 'DONE' | 'FAIL'; end(ctx, e, job) limpia.
import { findPath } from '../pathfinding.js';
import { SPECIES } from '../../data/species.js';
import { threatNear, carcassNear, preyNear, tileOf, mateNear } from '../senses.js';
import { canBreed, conceive, rest } from '../../systems/reproduction.js';
import { lifeStage } from '../../entities/spawn.js';
import { B } from '../../world/biomes.js';
import { drinkableNear, drink } from '../../world/lakes.js';
import { hazardNear as fireNear } from '../../world/volcano.js';   // fuego, lava o erupción
import { noteDanger } from '../../world/danger.js';
import { floatText } from '../../core/fx.js';
import { nearestCave } from '../../world/caves.js';
import { waterFor } from '../utility.js';
import { hiveNear, stirHive, grazeFlower } from '../../world/insects.js';
import { TICKS_PER_DAY } from '../../core/time.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const gates = ctx.w.get(e, 'Mover').gates ?? !!SPECIES[ctx.w.get(e, 'Species').id].opensGates;
  const path = findPath(ctx.grid, x, y, tx, ty, { gates, ...opts });
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;

// Aviso de peligro: quien ve o sufre un ataque grita; la aldea recuerda el lugar unos días y los niños cercanos
// corren a esconderse en casa. Un lugar nuevo queda anotado en el registro de la aldea.
const SHOUT = { wolf: '¡Cuidado, un lobo!', bear: '¡Un oso!', fox: '¡Un zorro!' };
export function warn(ctx, e, predator, q, hurt) {
  const { w, grid, tick } = ctx, id = w.get(predator, 'Species')?.id, p = w.get(e, 'Position');
  const z = noteDanger(grid, q.x, q.y, id, tick, hurt);
  if (w.get(e, 'Brain')) { const b = w.get(e, 'Brain'); if (tick >= (b.shoutAt ?? 0)) { floatText(p.x, p.y - 1, hurt ? '¡Auxilio!' : SHOUT[id] ?? '¡Cuidado!', '#ff8a7a'); b.shoutAt = tick + 300; } }
  for (const o of w.query('Person', 'Brain', 'Position')) {                // los que oyen el grito
    if (o === e) continue;
    const r = w.get(o, 'Position');
    if (Math.hypot(r.x - p.x, r.y - p.y) > 12) continue;
    const ob = w.get(o, 'Brain'); ob.alertUntil = tick + 250; ob.alertAt = [q.x, q.y];
  }
  if (z && hurt && ctx.village && w.has(e, 'Person')) {                   // al registro solo los ataques; los avisos se ven en el mapa
    const name = w.get(e, 'Person').name;
    (ctx.village.log ??= []).push({ day: Math.floor(tick / 2400) + 1, text: hurt ? `Atacaron a ${name}: la aldea evitará ese lugar unos días` : `${name} vio ${id === 'bear' ? 'un oso' : id === 'fox' ? 'un zorro' : 'un lobo'} y avisó a los demás` });
  }
}

export const JOBS = {
  Wander: {
    label: 'Paseando',
    start(ctx, e, job) {
      const [x, y] = tileOf(ctx.w.get(e, 'Position'));
      const nd = ctx.w.get(e, 'Needs'), hungry = nd.hunger < 0.6 || (nd.thirst ?? 1) < 0.5;      // con hambre o sed explora más lejos
      const home = ctx.w.get(e, 'Home')?.storage;
      let t = null;
      if (home != null && ctx.w.has(home, 'Position')) {        // los aldeanos pasean cerca de la aldea
        const [hx, hy] = tileOf(ctx.w.get(home, 'Position'));
        t = ctx.grid.nearbyTile(ctx.rng, hx, hy, 6);
      } else t = ctx.grid.nearbyTile(ctx.rng, x, y, hungry ? ((nd.thirst ?? 1) < 0.5 ? 24 : 14) : 6);
      job.ok = t && goTo(ctx, e, t[0], t[1], { maxNodes: 1200 });
      job.wait = 20 + Math.floor(ctx.rng() * 60);
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      return --job.wait > 0 ? 'RUNNING' : 'DONE';
    },
  },

  // Siesta: busca un refugio cerca (sombra de un árbol, maleza o bosque), se echa y duerme hasta llenar la energía.
  // Si un peligro entra en su radio de alerta se despierta, pero tarda un momento en levantarse.
  Sleep: {
    label: 'Buscando dónde dormir',
    start(ctx, e, job) {
      const { w, grid } = ctx, sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs');
      w.get(e, 'Mover').path.length = 0; job.t = 0;
      if (n.energy < 0.1 || !sp.shelter) return;                          // rendido: se echa donde está
      const [x, y] = tileOf(w.get(e, 'Position'));
      if (sp.den && goToDen(ctx, e, job, x, y)) return;                   // osos: a dormir a su cueva
      const good = i => sp.shelter === 'tree' ? grid.tree[i] : sp.shelter === 'bush' ? grid.bush[i] || grid.tree[i] : grid.map.bio[i] === B.forest || grid.tree[i];
      let best = null, bd = 7;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy);
        if (d >= bd || !grid.inside(tx, ty) || !good(ty * grid.w + tx)) continue;
        const sx = tx, sy = ty + 1;                                         // al pie del árbol o la mata, del lado de la sombra
        if (grid.passable(sx, sy)) { best = [sx, sy]; bd = d; }
      }
      if (best && (best[0] !== x || best[1] !== y)) job.going = goTo(ctx, e, best[0], best[1], { maxNodes: 300 });
    },
    step(ctx, e, job) {
      const { w } = ctx, brain = w.get(e, 'Brain'), n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
      job.t++;
      if (job.going && !arrived(ctx, e) && job.t < (job.den != null ? 1500 : 240)) return 'RUNNING';
      if (!brain.asleep) { brain.asleep = true; job.label = sp.deep && n.hunger > 0.75 ? 'Durmiendo profundo (bien comido)' : 'Durmiendo una siesta'; enterDen(ctx, e, job); }
      if (job.wakeAt != null) return ctx.tick >= job.wakeAt ? 'DONE' : 'RUNNING';
      if (threatNear(w, e)) { job.wakeAt = ctx.tick + (sp.deep ? 30 : 18); job.label = 'Despertando sobresaltado'; return 'RUNNING'; }   // tarda en levantarse
      return n.energy >= 0.98 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; b.inDen = false; },
  },

  // Beber: ir a la orilla con agua más cercana (aunque quede lejos: así se mueven las manadas cuando un lago se seca).
  Drink: {
    label: 'Yendo a tomar agua',
    start(ctx, e, job) {
      const t = waterFor(ctx, e), brain = ctx.w.get(e, 'Brain');
      job.ok = t != null && goTo(ctx, e, t[0], t[1], { maxNodes: 6000 });
      if (!job.ok && brain.water) brain.water.at = ctx.tick + 300;          // no llega: no insistir con esa orilla un rato
      job.t = 0;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return ++job.t > 2400 ? 'FAIL' : 'RUNNING';
      const { w, grid } = ctx, [x, y] = tileOf(w.get(e, 'Position')), n = w.get(e, 'Needs');
      const L = drinkableNear(grid, x, y);
      if (!L) { w.get(e, 'Brain').water = null; return 'FAIL'; }          // el agua bajó: buscar la orilla nueva
      job.label = `Tomando agua en el ${L.name}`;
      const sip = 0.012;
      n.thirst = Math.min(1, (n.thirst ?? 1) + sip); drink(grid, L, sip);
      return n.thirst >= 0.99 ? 'DONE' : 'RUNNING';
    },
  },

  // Comer bayas de una mata (osos).
  EatBerries: {
    label: 'Buscando bayas',
    start(ctx, e, job) {
      const { grid } = ctx, [x, y] = tileOf(ctx.w.get(e, 'Position'));
      let best = -1, bd = 26;
      for (const i of grid.bushList) {
        if (grid.berries[i] < 1) continue;
        const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y);
        if (d < bd) { bd = d; best = i; }
      }
      job.bush = best; job.next = 0;
      job.ok = best >= 0 && goTo(ctx, e, best % grid.w, (best / grid.w) | 0, { adjacent: true, maxNodes: 1500 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { grid, w, tick } = ctx, n = w.get(e, 'Needs');
      job.label = 'Comiendo bayas';
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 15;
      if (grid.berries[job.bush] < 1) return 'DONE';
      grid.berries[job.bush] -= 1; n.hunger = Math.min(1, n.hunger + 0.08);
      return n.hunger >= 0.95 ? 'DONE' : 'RUNNING';
    },
  },

  // Asaltar un panal (osos): va al árbol, lo sacude y se come la miel mientras las abejas lo pican. Si lo pican mucho, se va.
  RaidHive: {
    label: 'Yendo a un panal',
    start(ctx, e, job) {
      const p = ctx.w.get(e, 'Position');
      job.hv = hiveNear(ctx.grid, p.x, p.y, 30, 3); job.next = 0;
      job.ok = !!job.hv && goTo(ctx, e, job.hv.x, job.hv.y, { adjacent: true, maxNodes: 2500 });
    },
    step(ctx, e, job) {
      if (!job.ok || job.hv.dead) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, tick, rng } = ctx, n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), p = w.get(e, 'Position'), h = job.hv;
      job.label = `Comiendo miel del ${h.name}`;
      stirHive(h, e, tick, 200); h.raider = e;
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 20;
      if (h.honey < 1) return 'DONE';
      h.honey -= 1; h.bees = Math.max(1, h.bees - 0.25); n.hunger = Math.min(1, n.hunger + 0.1);
      hp.hp -= hp.max * 0.012; hp.cause = 'picaduras';                         // las abejas pican, pero el pelo grueso lo protege
      if (rng() < 0.3) floatText(p.x, p.y - 1.6, '¡Bzzz!', '#f2c94c');
      if (hp.hp < hp.max * 0.6) { floatText(p.x, p.y - 1.6, '¡Demasiadas picaduras!', '#ff8a7a'); return 'DONE'; }
      return n.hunger >= 0.95 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      if (job.hv?.raider === e) job.hv.raider = null;
      const b = ctx.w.get(e, 'Brain'); (b.cooldown ??= {}).RaidHive = ctx.tick + TICKS_PER_DAY * 0.6;   // por un rato no vuelve
    },
  },

  // Hibernar (osos): camina hasta su cueva y duerme adentro dos días seguidos, gastando muy poco. Sin cueva, donde está.
  Hibernate: {
    label: 'Yendo a su cueva a hibernar',
    start(ctx, e, job) {
      ctx.w.get(e, 'Mover').path.length = 0; job.t = 0;
      const [x, y] = tileOf(ctx.w.get(e, 'Position'));
      if (!goToDen(ctx, e, job, x, y)) job.going = false;
    },
    step(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain');
      if (job.going && !arrived(ctx, e) && ++job.t < 1500) return 'RUNNING';
      if (!b.hibernating) { b.asleep = true; b.hibernating = true; job.label = 'Hibernando'; enterDen(ctx, e, job); }
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; b.hibernating = false; b.inDen = false; },
  },

  Flee: {
    label: 'Huyendo',
    start(ctx, e, job) {
      const t = threatNear(ctx.w, e);
      if (!t) { job.ok = false; return; }
      const p = ctx.w.get(e, 'Position'), q = ctx.w.get(t.e, 'Position');
      if (ctx.w.has(e, 'Person')) warn(ctx, e, t.e, q, false);       // el aldeano grita y la aldea recuerda el lugar
      const d = Math.hypot(p.x - q.x, p.y - q.y) || 1, ux = (p.x - q.x) / d, uy = (p.y - q.y) / d;
      let target = null;
      for (const ang of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {     // probar direcciones cerca de "lejos del lobo"
        const c = Math.cos(ang), s = Math.sin(ang);
        const tx = Math.round(p.x + (ux * c - uy * s) * 8), ty = Math.round(p.y + (ux * s + uy * c) * 8);
        if (ctx.grid.passable(tx, ty)) { target = [tx, ty]; break; }
      }
      job.ok = target && goTo(ctx, e, target[0], target[1], { maxNodes: 600 });
      ctx.w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : arrived(ctx, e) ? 'DONE' : 'RUNNING'; },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // Huir del fuego: alejarse de las llamas, mejor hacia un lugar sin nada que arda.
  FleeFire: {
    label: '¡Huyendo del fuego!',
    start(ctx, e, job) {
      const { w, grid } = ctx, p = w.get(e, 'Position'), f = fireNear(grid, p.x, p.y, 8);
      if (f < 0) { job.ok = false; return; }
      const fx = f % grid.w + 0.5, fy = ((f / grid.w) | 0) + 0.5, d = Math.hypot(p.x - fx, p.y - fy) || 1;
      const ux = (p.x - fx) / d, uy = (p.y - fy) / d;
      let target = null;
      search: for (const dist of [9, 6, 4]) for (const ang of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4]) {
        const c = Math.cos(ang), s = Math.sin(ang), tx = Math.round(p.x + (ux * c - uy * s) * dist), ty = Math.round(p.y + (ux * s + uy * c) * dist);
        if (grid.passable(tx, ty) && fireNear(grid, tx + 0.5, ty + 0.5, 4) < 0 && !grid.tree[ty * grid.w + tx]) { target = [tx, ty]; break search; }
      }
      if (!target) {                                             // rodeado: a la casilla libre más lejos del fuego que encuentre
        let bd = -1;
        for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
          const tx = Math.round(p.x) + dx, ty = Math.round(p.y) + dy;
          if (!grid.passable(tx, ty) || grid.fire?.[ty * grid.w + tx]) continue;
          const f2 = fireNear(grid, tx + 0.5, ty + 0.5, 9), d = f2 < 0 ? 9 : Math.hypot(f2 % grid.w - tx, ((f2 / grid.w) | 0) - ty);
          if (d > bd) { bd = d; target = [tx, ty]; }
        }
      }
      job.ok = target && goTo(ctx, e, target[0], target[1], { maxNodes: 900 });
      w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : arrived(ctx, e) ? 'DONE' : 'RUNNING'; },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // Vacas: buscar la mejor casilla con pasto cerca, ir y comer.
  Graze: {
    label: 'Pastando',
    start(ctx, e, job) {
      const { grid, rng } = ctx, [x, y] = tileOf(ctx.w.get(e, 'Position'));
      let best = null, bs = 0.2;
      const here = y * grid.w + x;
      if (grid.grass[here] > 0.3) best = [x, y];
      else for (let k = 0; k < 50; k++) {
        const r = 1 + rng() * 9, a = rng() * 6.283, tx = Math.round(x + Math.cos(a) * r), ty = Math.round(y + Math.sin(a) * r);
        if (!grid.passable(tx, ty)) continue;
        const s = grid.grass[ty * grid.w + tx] - r * 0.03;
        if (s > bs) { bs = s; best = [tx, ty]; }
      }
      job.ok = best && goTo(ctx, e, best[0], best[1], { maxNodes: 800 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { grid, w } = ctx, [x, y] = tileOf(w.get(e, 'Position')), i = y * grid.w + x, n = w.get(e, 'Needs');
      const bite = Math.min(grid.grass[i], 0.003);
      grid.grass[i] -= bite; n.hunger = Math.min(1, n.hunger + bite * 1.6);
      grazeFlower(grid, i, ctx.rng);                                          // a veces se comen una flor con el pasto
      if (n.hunger >= 0.97) return 'DONE';
      return grid.grass[i] < 0.03 ? 'DONE' : 'RUNNING';     // se acabó aquí: volver a pensar
    },
  },

  // Lobos: comer un cadáver cercano o perseguir y atacar una presa.
  Hunt: {
    label: 'Cazando',
    start(ctx, e, job) {
      const sp = SPECIES[ctx.w.get(e, 'Species').id];
      const smell = sp.sight * (ctx.w.get(e, 'Needs').hunger < 0.5 ? 2.5 : 1.5);
      const c = carcassNear(ctx.w, e, smell);
      job.target = c ? c.e : preyNear(ctx.w, e, smell)?.e;
      job.repathAt = 0; job.giveUpAt = ctx.tick + 350; job.nextBite = 0;
    },
    step(ctx, e, job) {
      const { w } = ctx, t = job.target;
      if (t == null || !w.has(t, 'Position') || w.get(t, 'Livestock')?.penned) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(t, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      const [ax, ay] = tileOf(p), [bx, by] = tileOf(q), touching = Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1;
      const mover = w.get(e, 'Mover'), carcass = w.get(t, 'Carcass');
      job.label = carcass ? 'Comiendo' : 'Cazando';
      if (touching) {                                         // casilla vecina (también en diagonal)
        mover.path.length = 0; mover.run = false;
        if (carcass) {                                          // comer
          const n = w.get(e, 'Needs'), bite = Math.min(carcass.meat, 0.08);
          carcass.meat -= bite; n.hunger = Math.min(1, n.hunger + bite / 12);
          return n.hunger >= 0.97 || carcass.meat <= 0 ? 'DONE' : 'RUNNING';
        }
        if (ctx.tick >= job.nextBite) {                         // atacar
          const sp = SPECIES[w.get(e, 'Species').id], h = w.get(t, 'Health');
          const young = lifeStage(w, e) === 'young' ? 0.4 : 1;
          h.hp -= sp.attack * w.get(e, 'Genes').size * young * (w.get(t, 'Brain')?.asleep ? 1.5 : 1);   // dormida, la presa es más vulnerable
          h.cause = sp.name.toLowerCase();   // 'lobo', 'zorro', 'oso'
          if (w.has(t, 'Person') && ctx.tick >= (job.warned ?? 0)) { warn(ctx, t, e, q, true); job.warned = ctx.tick + 200; }
          job.nextBite = ctx.tick + 10;
        }
        return 'RUNNING';
      }
      if (!carcass && ctx.tick > job.giveUpAt) return 'FAIL';   // se escapó
      if (ctx.tick >= job.repathAt || !mover.path.length) {
        const [tx, ty] = tileOf(q);
        if (!goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 1500 })) return 'FAIL';
        job.repathAt = ctx.tick + 15;
      }
      mover.run = !carcass && d < 9;
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // El macho busca a una hembra lista, se le acerca y pasan un rato juntos; puede quedar preñada.
  Mate: {
    label: 'Cortejando',
    start(ctx, e, job) {
      job.target = mateNear(ctx.w, e, ctx.tick)?.e;
      job.together = 0; job.repathAt = 0; job.giveUpAt = ctx.tick + 600;
    },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.target;
      if (f == null || !canBreed(w, f, tick) || !canBreed(w, e, tick) || tick > job.giveUpAt) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(f, 'Position');
      const [ax, ay] = tileOf(p), [bx, by] = tileOf(q);
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) {
        w.get(e, 'Mover').path.length = 0;
        w.get(f, 'Mover').path.length = 0;                     // ella se queda quieta
        w.get(f, 'Brain').label = 'Cortejo';
        job.label = 'Apareándose';
        if (++job.together < 40) return 'RUNNING';
        const chance = (w.get(e, 'Genes').fertility + w.get(f, 'Genes').fertility) / 2;
        if (rng() < chance) conceive(w, f, e, tick);
        rest(w, e, tick, 1); rest(w, f, tick, 0.5);
        return 'DONE';
      }
      if (tick >= job.repathAt) {
        if (!goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 1500 })) return 'FAIL';
        job.repathAt = tick + 20;
      }
      return 'RUNNING';
    },
  },

  // Vaca domada: sigue al aldeano que la lleva al corral (puede cruzar la puerta mientras la guían).
  Led: {
    label: 'Siguiendo al aldeano',
    start(ctx, e, job) { ctx.w.get(e, 'Mover').gates = true; job.repathAt = 0; },
    step(ctx, e, job) {
      const { w } = ctx, ls = w.get(e, 'Livestock');
      if (!ls?.led || ls.leader == null || !w.has(ls.leader, 'Health')) { if (ls) ls.led = false; return 'DONE'; }
      const [ax, ay] = tileOf(w.get(e, 'Position')), [bx, by] = tileOf(w.get(ls.leader, 'Position'));
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) { w.get(e, 'Mover').path.length = 0; return 'RUNNING'; }
      if (ctx.tick >= job.repathAt) { goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 1500 }); job.repathAt = ctx.tick + 12; }
      return 'RUNNING';
    },
    end(ctx, e) { delete ctx.w.get(e, 'Mover').gates; },
  },

  // Las crías siguen a su madre.
  Follow: {
    label: 'Siguiendo a su madre',
    step(ctx, e, job) {
      const { w } = ctx, mom = w.get(e, 'Family')?.mother;
      if (mom == null || !w.has(mom, 'Health')) return 'FAIL';
      const [ax, ay] = tileOf(w.get(e, 'Position')), [bx, by] = tileOf(w.get(mom, 'Position'));
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) return 'DONE';
      if (!job.path || ctx.tick >= job.repathAt) {
        job.path = goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 800 });
        if (!job.path) return 'FAIL';
        job.repathAt = ctx.tick + 30;
      }
      return 'RUNNING';
    },
  },
};

// Cuevas (osos): ir a la cueva más cercana (la suya si ya tiene) y, al llegar, entrar: deja de verse hasta despertar.
function goToDen(ctx, e, job, x, y) {
  const { w, grid } = ctx, b = w.get(e, 'Brain');
  let k = b.den != null && grid.caves?.[b.den] && Math.hypot(grid.caves[b.den].x - x, grid.caves[b.den].y - y) < 60 ? b.den : nearestCave(grid, x, y);
  if (k < 0) return false;
  const c = grid.caves[k];
  if (c.x === x && c.y === y) { job.den = k; b.den = k; return true; }
  if (!goTo(ctx, e, c.x, c.y, { maxNodes: 5000 })) return false;
  job.den = k; job.going = true; b.den = k;
  job.label = `Yendo a ${c.name}`;
  return true;
}
function enterDen(ctx, e, job) {
  if (job.den == null) return;
  const { w, grid } = ctx, c = grid.caves?.[job.den], [x, y] = tileOf(w.get(e, 'Position'));
  if (!c || Math.hypot(c.x - x, c.y - y) > 1.5) return;                  // no llegó: duerme afuera
  w.get(e, 'Brain').inDen = true;
  job.label = `${w.get(e, 'Brain').hibernating ? 'Hibernando' : 'Durmiendo'} en ${c.name}`;
}

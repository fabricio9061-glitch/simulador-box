// La visita entre neandertales y gente, paso a paso (quién va, quién recibe y qué queda de eso: world/neander-ties.js). Todo está en Brain.tie: si lo interrumpe
// un susto, el sueño o que se cierre la partida, sigue desde ahí.
//   load: toma algo de su almacén para regalar · go: camina hasta el otro lugar · meet: se acerca alguien que quiera, le da el regalo, se muestran cómo hacen algo
//   y le dan algo a cambio · stay: se hizo tarde y duerme ahí · back: vuelve y guarda lo que le dieron
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { hash } from '../../core/rng.js';
import { floatText } from '../../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { ITEM_NAMES } from '../../world/build.js';
import { ate } from '../../world/stress.js';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { bond } from '../../world/social.js';
import { practice } from '../../world/skills.js';
import { allVillages, factionOf } from '../../world/kingdoms.js';
import { bundle, count } from '../../world/market.js';
import { atWarWith, log, storeOf } from '../../world/trade.js?v=915';
import { courting, elope, hostWish, memo, PACE, present, SHOWN, warmth } from '../../world/neander-ties.js?v=915';
import { KEEPS, MEALS, ROAD } from './trade-jobs.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length, id = v => v.id ?? 0;
const goTo = (ctx, e, [tx, ty], opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 20000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const townOf = (ctx, k) => allVillages(ctx.root).find(v => id(v) === k) ?? null;
const doorOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Position') ? tileOf(w.get(v.storage, 'Position')) : null);
const NEAR = 5.2, TALK = 460, SEES = 26, WAIT = 1100;
const good = (ctx, H) => { const T = ctx.w.has(H.e, 'Health') && !ctx.w.has(H.e, 'Carcass') ? ctx.w.get(H.e, 'Brain')?.tie : null; return T?.phase === 'meet' && ctx.tick < H.until; };

export function tieScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), T = b.tie, cur = b.job?.type, may = k => cur === k || tick >= (b.cooldown?.[k] ?? 0);
  if (b.tieHost) { if (!good(ctx, b.tieHost)) b.tieHost = null; else if (may('TieHost') && !b.asleep && !(S.Flee > 0 || S.FleeFire > 0 || S.Hide > 0)) S.TieHost = 1.9; }
  if (T?.phase === 'load' && tick - T.left > TPD / 5) { TIE_JOBS.TieVisit.drop(ctx, e); return; }   // se le fue la mañana en otra cosa: hoy no va
  if (!T) return; const n = w.get(e, 'Needs'), out = T.phase !== 'load', eats = count(T.food) > 0;
  if (may('TieVisit')) S.TieVisit = cur === 'TieVisit' ? 1.3 : out ? 1.25 : 1.05; if (!out) return;
  for (const k in S) if (k !== 'TieVisit' && !ROAD.has(k) && !((k === 'Forage' || k === 'PickFruit') && !eats)) S[k] = 0;   // lo suyo quedó lejos
  if (T.phase === 'stay' && (ctx.clock.isNight || n.sleep < 0.4)) S.Rest = S.TieVisit + 0.4; if (n.hunger < 0.35 && !eats && !(S.Forage > 0)) S.Forage = 1.35;
}

const IDLE = /^(Rest|Flee|FleeFire|Hide|Defend|Succor|Repel|Rescue|Extinguish|Evacuate|Raid|Stand|Labor|Nurse|Farewell|Bury|Mourn|HuntGame|Mate|Hold|SickBed|TreatPatient|Command)$/;
function pick(ctx, e, u, no) {
  const { w, tick } = ctx, p = w.get(e, 'Position'); let best = null, bs = 0.34;
  for (const o of w.query('Person', 'Health', 'Home', 'Brain')) {
    if ((w.get(o, 'Home').village ?? 0) !== id(u) || no[o] || w.has(o, 'Carcass') || w.has(o, 'Sick') || lifeStage(w, o) === 'young' || w.get(o, 'Mood')?.break) continue; const b = w.get(o, 'Brain'), d = gap(p, w.get(o, 'Position'));
    if (d > SEES || b.asleep || b.inside || b.inDen || b.host || b.guest || b.tie || b.tieHost || b.trade || b.envoy || b.canoe != null || b.mad || b.captive || IDLE.test(b.job?.type ?? '')) continue;
    const s = hostWish(w, o, e, tick) - d * 0.004; if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// Un claro para los dos, uno al lado del otro: lejos del fuego y de las cosas, para que se vea lo que hace cada uno con las manos.
function spotFor(ctx, e, u) {
  const { w, grid } = ctx, [x, y] = tileOf(w.get(e, 'Position')), [a, b] = tileOf(w.get(u.storage, 'Position')), B = [...w.query('Structure', 'Position')].map(o => w.get(o, 'Position')), P = [...w.query('Person', 'Position')].filter(o => o !== e).map(o => w.get(o, 'Position'));
  const ok = (X, Y) => grid.passable(X, Y) && !grid.tree[Y * grid.w + X] && !grid.tree[(Y + 1) * grid.w + X] && !grid.blocked[Y * grid.w + X]; let best = null, bs = 1e9;
  for (let Y = b - 5; Y <= b + 6; Y++) for (let X = a - 6; X <= a + 6; X++) {
    if (!grid.inside(X, Y) || !grid.inside(X + 1, Y + 1) || !ok(X, Y) || !ok(X + 1, Y) || B.some(q => Math.abs(q.x - X - 1) < 2.6 && q.y - Y > -1.2 && q.y - Y < 3) || P.some(q => Math.abs(q.x - X - 1) < 1.3 && Math.abs(q.y - Y - 0.5) < 0.8)) continue;
    const s = Math.hypot(X - x, Y - y); if (s < bs) { bs = s; best = [X, Y]; }
  }
  return best;
}
const settleAt = (w, e, x, y) => { const p = w.get(e, 'Position'), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.05) return true; const k = Math.min(1, 0.04 / d); p.x += dx * k; p.y += dy * k; return d < 0.1; };
const face = (w, e, o) => { const p = w.get(e, 'Position'), q = w.get(o, 'Position'); p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; };
const kindOf = (w, e) => (w.get(e, 'Person').race === 'neander' ? 'neander' : 'human');
const shows = (w, e, day) => { const L = SHOWN[kindOf(w, e)]; return Math.floor(hash(e, day, 19) * L.length); }, HANDS = { neander: ['knife', 'pat', 'speak'], human: ['weave', 'mold', 'pat'] };

export const TIE_JOBS = {
  TieVisit: {
    label: 'Yendo de visita',
    start(ctx, e, job) { job.ok = this.go(ctx, e, job); },
    go(ctx, e, job) {
      const { w } = ctx, T = w.get(e, 'Brain').tie; if (!T) return false; const v = townOf(ctx, T.from), u = townOf(ctx, T.to), home = doorOf(w, v), to = doorOf(w, u), U = u ? factionOf(u).name : 'el otro lugar';
      if (!home) { this.drop(ctx, e); return false; } if (!to && T.phase !== 'load') T.phase = 'back'; job.phase = T.phase; job.host = null; job.talk = null; job.act = null;
      if (T.phase === 'load') { job.label = `Buscando algo para llevar a ${U}`; return goTo(ctx, e, home); }
      if (T.phase === 'go') { job.label = `De visita a ${U}${count(T.gift) ? `, con ${bundle(T.gift)}` : ''}`; return goTo(ctx, e, to); }
      if (T.phase === 'meet') { job.label = `Llegó a ${U}: mira quién anda por ahí`; return gap(w.get(e, 'Position'), w.get(u.storage, 'Position')) < NEAR || goTo(ctx, e, to); }
      if (T.phase === 'stay') { job.label = `Se queda a dormir en ${U}: ya es tarde para volver`; return gap(w.get(e, 'Position'), w.get(u.storage, 'Position')) < NEAR || goTo(ctx, e, to); }
      job.label = `Volviendo de ${U}${count(T.got) ? `, con ${bundle(T.got)}` : ''}`; return goTo(ctx, e, home);
    },
    next(ctx, e, job, phase) { ctx.w.get(e, 'Brain').tie.phase = phase; job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); },
    stuck(ctx, e) { const T = ctx.w.get(e, 'Brain').tie; if (!T) return 'FAIL'; T.fails = (T.fails ?? 0) + 1; if (T.fails >= 3) { if (T.phase === 'load' || T.fails > 10) this.drop(ctx, e); else T.phase = 'back'; } return 'FAIL'; },
    drop(ctx, e) {
      const { w } = ctx, b = w.get(e, 'Brain'), T = b.tie; if (!T) return; const v = townOf(ctx, T.from), st = storeOf(w, v), near = st && w.has(v.storage, 'Position') && gap(w.get(e, 'Position'), w.get(v.storage, 'Position')) < NEAR;
      for (const bag of [T.gift, T.got, T.food]) for (const k in bag) put(near ? st : w.get(e, 'Inventory'), k, bag[k]); memo(w, e).at = ctx.tick; b.tie = null;
    },
    // Ya se vieron: ¿vuelve hoy o se hizo tarde?
    leave(ctx, e, job) { const T = ctx.w.get(e, 'Brain').tie; return this.next(ctx, e, job, ctx.clock.hour + (T.len ?? 30) / PACE / TPD * 24 > 20.5 ? 'stay' : 'back'); },
    step(ctx, e, job) {
      const { w, tick, root } = ctx, b = w.get(e, 'Brain'), T = b.tie, n = w.get(e, 'Needs'), p = w.get(e, 'Position'); if (!T) return 'FAIL'; if (!job.ok) return this.stuck(ctx, e);
      if (n.hunger < 0.5 && tick % 20 === 0) { const k = Object.keys(T.food).find(k => T.food[k] > 0); if (k) { T.food[k]--; ate(w, e, k); n.hunger = Math.min(1, n.hunger + (MEALS[k] ?? 0.2)); } }
      const v = townOf(ctx, T.from), u = townOf(ctx, T.to); if (!v) { this.drop(ctx, e); return 'DONE'; } if (!u && T.phase !== 'back') return this.next(ctx, e, job, 'back');
      if (T.phase !== 'back' && atWarWith(root, v, u)) return T.phase === 'load' ? (this.drop(ctx, e), 'DONE') : this.next(ctx, e, job, 'back');
      if ((T.phase === 'go' || T.phase === 'meet') && job.talk == null && tick - T.left > 1.3 * TPD) return this.next(ctx, e, job, 'back');   // entre sustos y desvíos se le fue el tiempo
      if (!arrived(ctx, e)) return 'RUNNING';
      if (T.phase === 'load') {
        const st = storeOf(w, v), G = present(w, v, e, tick, ctx.villagers ?? 4) ?? {}; for (const k in G) { const q = take(st, k, G[k]); if (q) T.gift[k] = q; }
        let left = 3; for (const k of KEEPS) { const q = left > 0 && countOf(st, k) > 3 ? take(st, k, left) : 0; if (q) { T.food[k] = q; left -= q; } } T.left = tick; return this.next(ctx, e, job, 'go');
      }
      if (T.phase === 'go') { T.wait = 0; (u.guests ??= {})[id(v)] = [...v.center]; (v.guests ??= {})[id(u)] = [...u.center]; return this.next(ctx, e, job, 'meet'); }
      if (T.phase === 'meet') return this.meet(ctx, e, job, T, v, u);
      if (T.phase === 'stay') { if (!ctx.clock.isNight && ctx.clock.hour > 5.5 && ctx.clock.hour < 15 && n.sleep > 0.5) { T.wait = 0; T.skip = {}; return this.next(ctx, e, job, T.seen ? 'back' : 'meet'); } job.act = null; return 'RUNNING'; }
      const got = count(T.got) ? `: trajo ${bundle(T.got)}` : ''; if (got) log(v, tick, `${nameOf(w, e)} volvió de visitar ${u ? factionOf(u).name : 'a los otros'}${got}`); this.drop(ctx, e); return 'DONE';
    },
    meet(ctx, e, job, T, v, u) {
      const { w, tick } = ctx, p = w.get(e, 'Position'), M = memo(w, e); let h = job.host;
      if (!w.has(u.storage, 'Position')) return this.next(ctx, e, job, 'back'); if (job.talk == null && gap(p, w.get(u.storage, 'Position')) > NEAR + 3) { job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); }
      if (h == null || !w.has(h, 'Brain') || w.get(h, 'Brain').tieHost?.e !== e) {
        if (h != null) (T.skip ??= {})[h] = 1; job.host = null; job.talk = null; job.act = null; T.wait = (T.wait ?? 0) + 1; if (tick % 20) return 'RUNNING';
        if (ctx.clock.isNight) return this.next(ctx, e, job, 'stay');
        h = pick(ctx, e, u, T.skip ?? {}); if (h == null) { if (T.wait < WAIT) return 'RUNNING'; (M.no ??= {})[id(u)] = tick; feel(w, e, 'tristeza', `en ${factionOf(u).name} nadie se le acercó`, tick, 400); T.seen = 1; return this.leave(ctx, e, job); }
        const at = spotFor(ctx, e, u); if (at && !goTo(ctx, e, at, { adjacent: false, maxNodes: 3000 })) return 'RUNNING'; job.at = at; const H = w.get(h, 'Brain'); job.host = h; H.tieHost = { e, until: tick + 1500, at: at && [at[0] + 1, at[1]] }; H.nextThink = tick; return 'RUNNING';
      }
      const on = !job.at || job.talk != null || settleAt(w, e, job.at[0] + 0.45, job.at[1] + 0.5);
      if (gap(p, w.get(h, 'Position')) > 1.7 || !on) { job.label = `Saludando a ${nameOf(w, h)}`; job.act = null; if ((T.wait = (T.wait ?? 0) + 1) > WAIT + 900) { w.get(h, 'Brain').tieHost = null; return this.leave(ctx, e, job); } return 'RUNNING'; }
      face(w, e, h); job.talk ??= TALK; const k = job.talk, day = Math.floor(tick / TPD), who = nameOf(w, h), mine = k > 210, i = shows(w, mine ? e : h, day), R = kindOf(w, mine ? e : h);   // primero muestra uno y después el otro
      if (k === TALK) { floatText(p.x, p.y - 1, '¡Hola!', '#ffe9a8', 'people'); if (!T.give) T.give = bundle(T.gift); }
      if (k > 400) { job.act = 'speak'; job.label = `Saludando a ${who} con las manos`; }
      else if (k > 340) { job.act = count(T.gift) ? 'pat' : 'speak'; job.label = count(T.gift) ? `Le da ${T.give} a ${who}` : `Conversando con ${who}`; if (k === 341) { for (const g in T.gift) put(storeOf(w, u), g, T.gift[g]); T.gave = count(T.gift) > 0; T.gift = {}; } }
      else if (k > 210) { job.act = HANDS[R][i]; job.label = `Enseñándole a ${who} ${SHOWN[R][i]}`; }
      else if (k > 70) { job.act = 'repose'; job.label = `Aprendiendo con ${who} ${SHOWN[R][i]}`; }
      else { job.act = 'speak'; job.label = `Despidiéndose de ${who}`; if (k === 40) { const G = present(w, u, h, tick, [...w.query('Person', 'Home')].filter(o => (w.get(o, 'Home').village ?? 0) === id(u)).length), st = storeOf(w, u); for (const g in G ?? {}) { const q = take(st, g, G[g]); if (q) { T.got[g] = (T.got[g] ?? 0) + q; floatText(p.x, p.y - 1, ITEM_NAMES[g] ?? g, '#c8f08a', 'people'); } } } }
      if (--job.talk > 0) return 'RUNNING';
      const d = warmth(w, e, h); bond(w, e, h, d + (count(T.got) ? 0.03 : 0), false); bond(w, h, e, d + (T.gave ? 0.03 : 0), false); w.get(h, 'Brain').tieHost = null; w.get(h, 'Brain').nextThink = tick; job.host = null; job.act = null; M.n++; T.seen = 1; M.at = tick; M.no = undefined; memo(w, h).at = Math.max(memo(w, h).at, tick - TPD * 0.8);
      practice(ctx, e, 'build', 0.03); practice({ ...ctx }, h, 'build', 0.03); feel(w, e, 'alegria', `pasó un rato con ${who}`, tick, 400); feel(w, h, 'alegria', `${nameOf(w, e)} vino de visita`, tick, 400); const first = !(v.tied ??= {})[id(u)]; (v.tied[id(u)] ??= 0); v.tied[id(u)]++; (u.tied ??= {})[id(v)] = (u.tied[id(v)] ?? 0) + 1;
      const text = first ? `${nameOf(w, e)}, de ${factionOf(v).name}, y ${who}, de ${factionOf(u).name}, pasaron un rato juntos: es la primera vez que los dos pueblos se tratan` : `${nameOf(w, e)}, de ${factionOf(v).name}, visitó a ${who}, de ${factionOf(u).name}`; for (const t of [v, u]) log(t, tick, text, first);
      const C = courting(w, v, u, e, h, tick); if (C) { if (C.goes === e) { this.keep(w, e, T); elope(w, e, h, v, u, tick, true); return 'DONE'; } elope(w, h, e, u, v, tick, false); }
      return this.leave(ctx, e, job);
    },
    keep(w, e, T) { const inv = w.get(e, 'Inventory'); for (const bag of [T.gift, T.got, T.food]) for (const k in bag) put(inv, k, bag[k]); },   // se queda: lo que llevaba es suyo
    end(ctx, e, job) { const { w } = ctx; job.act = null; if (job.host != null && w.get(job.host, 'Brain')?.tieHost?.e === e) w.get(job.host, 'Brain').tieHost = null; },
  },

  // El que lo recibe deja lo suyo, se arrima y hace su parte.
  TieHost: {
    label: 'Recibiendo a una visita',
    start(ctx, e, job) { const H = ctx.w.get(e, 'Brain').tieHost; job.ok = !!H && good(ctx, H) && (H.at ? goTo(ctx, e, H.at, { adjacent: false }) : goTo(ctx, e, tileOf(ctx.w.get(H.e, 'Position')))); },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), H = b.tieHost; if (!H) return 'DONE'; if (!job.ok || !good(ctx, H)) { b.tieHost = null; return 'FAIL'; } const o = H.e, who = nameOf(w, o), g = gap(w.get(e, 'Position'), w.get(o, 'Position'));
      const near = H.at && arrived(ctx, e) && Math.hypot(w.get(e, 'Position').x - H.at[0] - 0.5, w.get(e, 'Position').y - H.at[1] - 0.5) < 1.2, on = near && settleAt(w, e, H.at[0] + 0.65, H.at[1] + 0.5);
      if (H.at ? !on && !(job.set && near) : g > 1.4) { job.label = `Yendo a ver a ${who}, que vino de visita`; job.act = null; if (arrived(ctx, e) && !near) { if ((job.t = (job.t ?? 0) + 1) > 8 || !goTo(ctx, e, H.at ?? tileOf(w.get(o, 'Position')), { adjacent: !H.at })) { b.tieHost = null; return 'FAIL'; } } return 'RUNNING'; }
      job.set = 1; w.get(e, 'Mover').path.length = 0; face(w, e, o); const k = w.get(o, 'Brain').job?.type === 'TieVisit' ? w.get(o, 'Brain').job.talk : null; if (k == null) { job.act = null; job.label = `Saludando a ${who}`; return 'RUNNING'; }
      const mine = k <= 210, day = Math.floor(tick / TPD), i = shows(w, mine ? e : o, day), R = kindOf(w, mine ? e : o);
      if (k > 340) { job.act = k > 400 ? 'speak' : null; job.label = `Recibiendo a ${who}`; } else if (k > 210) { job.act = 'repose'; job.label = `Aprendiendo con ${who} ${SHOWN[R][i]}`; } else if (k > 70) { job.act = HANDS[R][i]; job.label = `Enseñándole a ${who} ${SHOWN[R][i]}`; } else { job.act = k > 40 ? 'pat' : 'speak'; job.label = `Despidiéndose de ${who}`; }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; },
  },
};

export function tieThought(w, e) {
  const b = w.get(e, 'Brain'), T = b.tie, nea = kindOf(w, e) === 'neander';
  if (b.job?.type === 'TieHost') return nea ? 'Cara chica, frente alta. Pero trae algo en las manos y no viene a pelear.' : 'Habla distinto, pero con las manos nos entendemos.';
  return { load: nea ? 'Del otro lado hay humo. Quiero ver quién lo hace.' : 'Hay gente distinta cerca. Quiero conocerla, y con algo en la mano es más fácil.', go: 'Despacio y con las manos a la vista.', meet: b.job?.talk != null ? nea ? 'Hace las cosas de otra manera. Miro y aprendo.' : 'Sabe cosas que nosotros no. Miro y aprendo.' : 'A ver quién se acerca.', stay: 'Hoy duermo acá. Mañana vuelvo con los míos.', back: 'Cuando cuente esto no me van a creer.' }[T?.phase] ?? '';
}

// El enviado, paso a paso (a quién mandan y qué contesta el otro lo deciden en world/envoy.js). Todo está en Brain.envoy: si lo interrumpe el sueño, un lobo o
// que se cierre la partida, sigue desde ahí.
//   load: busca el regalo en su almacén · go: camina hasta el otro pueblo, con un estandarte del color del suyo · talk: espera a quien guía, le habla y le da el
//   regalo · back: vuelve a contar qué le dijeron
// El que recibe (Receive) deja lo que hace, se acerca y escucha.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { floatText } from '../../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { ate } from '../../world/stress.js';
import { nameOf } from '../../world/family.js';
import { bond } from '../../world/social.js';
import { practice } from '../../world/skills.js';
import { allVillages, factionOf } from '../../world/kingdoms.js';
import { bundle, count } from '../../world/market.js';
import { atWarWith, storeOf } from '../../world/trade.js?v=655';
import { answer, ERRANDS, giftFor, log } from '../../world/envoy.js?v=655';
import { rulerOf, rulerText } from '../../world/peoples.js?v=655';
import { KEEPS, MEALS, ROAD } from './trade-jobs.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const goTo = (ctx, e, [tx, ty], opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 20000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const townOf = (ctx, k) => allVillages(ctx.root).find(v => (v.id ?? 0) === k) ?? null;
const doorOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Position') ? tileOf(w.get(v.storage, 'Position')) : null);
const NEAR = 5.2, TALK = 220, FOOD_ROAD = new Set(['Forage', 'PickFruit']);
const WARY = new Set(['Flee', 'FleeFire', 'Hide', 'Defend', 'Succor', 'Repel', 'Stand', 'Rescue', 'Evacuate', 'SickBed', 'Breakdown', 'Labor', 'AfterBirth']);
const guestGood = (ctx, G) => { const T = ctx.w.has(G.e, 'Health') && !ctx.w.has(G.e, 'Carcass') ? ctx.w.get(G.e, 'Brain')?.envoy : null; return !!T && T.phase === 'talk' && ctx.tick < G.until; };

export function envoyScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), T = b.envoy, cur = b.job?.type, may = k => cur === k || tick >= (b.cooldown?.[k] ?? 0);
  if (b.guest) { if (!guestGood(ctx, b.guest)) b.guest = null; else if (may('Receive') && !b.asleep) S.Receive = 1.5; }   // vino alguien de otro pueblo a hablarle
  if (!T) return;
  const out = T.phase !== 'load', eats = Object.values(T.food).some(k => k > 0), n = w.get(e, 'Needs');
  if (may('Envoy')) S.Envoy = cur === 'Envoy' ? 1.3 : out ? 1.25 : 1.05;
  if (!out) return;
  for (const k in S) if (k !== 'Receive' && !ROAD.has(k) && !(FOOD_ROAD.has(k) && !eats)) S[k] = 0;   // lo suyo quedó lejos: mientras viaja, no se pone a otra cosa
  if (n.hunger < 0.35 && !eats && !(S.Forage > 0)) S.Forage = 1.35;
}

export const ENVOY_JOBS = {
  Envoy: {
    label: 'Llevando un recado a otro pueblo',
    start(ctx, e, job) { job.ok = this.go(ctx, e, job); },
    go(ctx, e, job) {
      const { w } = ctx, T = w.get(e, 'Brain').envoy; if (!T) return false;
      const v = townOf(ctx, T.from), u = townOf(ctx, T.to), home = doorOf(w, v), to = doorOf(w, u), U = u ? factionOf(u).name : 'el otro pueblo';
      if (!home) { this.drop(ctx, e); return false; }
      if (!to && T.phase !== 'load') T.phase = 'back'; job.phase = T.phase; job.host = null; job.talk = null;
      if (T.phase === 'load') { job.label = `Buscando un regalo para llevar a ${U}`; return goTo(ctx, e, home); }
      if (T.phase === 'go') { job.label = ERRANDS[T.what].go(U) + (count(T.gift) ? `, con ${bundle(T.gift)}` : ''); return goTo(ctx, e, to); }
      if (T.phase === 'talk') { job.label = `Esperando que lo reciban en ${U}`; return gap(w.get(e, 'Position'), w.get(u.storage, 'Position')) < NEAR || goTo(ctx, e, to); }
      job.label = `Volviendo de ${U} a contar qué le dijeron`; return goTo(ctx, e, home);
    },
    next(ctx, e, job, phase) { ctx.w.get(e, 'Brain').envoy.phase = phase; job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); },
    stuck(ctx, e) {                                                        // no hay camino: prueba más tarde. A la tercera se vuelve
      const T = ctx.w.get(e, 'Brain').envoy; if (!T) return 'FAIL'; T.fails = (T.fails ?? 0) + 1;
      if (T.fails >= 3) { if (T.phase === 'load' || T.fails > 12) this.drop(ctx, e); else T.phase = 'back'; } return 'FAIL';
    },
    drop(ctx, e) {
      const { w } = ctx, b = w.get(e, 'Brain'), T = b.envoy; if (!T) return; const v = townOf(ctx, T.from), st = storeOf(w, v), near = st && gap(w.get(e, 'Position'), w.get(v.storage, 'Position')) < NEAR;
      for (const bag of [T.gift, T.food]) for (const k in bag) put(near ? st : w.get(e, 'Inventory'), k, bag[k]);
      if (v?.envoy?.who === e) v.envoy = null; b.envoy = null; b.tradeAt = ctx.tick;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, root } = ctx, b = w.get(e, 'Brain'), T = b.envoy, n = w.get(e, 'Needs'), p = w.get(e, 'Position'); if (!T) return 'FAIL'; if (!job.ok) return this.stuck(ctx, e);
      if (n.hunger < 0.5 && tick % 20 === 0) { const k = Object.keys(T.food).find(k => T.food[k] > 0); if (k) { T.food[k]--; ate(w, e, k); n.hunger = Math.min(1, n.hunger + MEALS[k]); } }   // come de lo que llevó
      const v = townOf(ctx, T.from), u = townOf(ctx, T.to); if (!v) { this.drop(ctx, e); return 'DONE'; }
      if (T.phase === 'load') {
        if (!arrived(ctx, e)) return 'RUNNING'; const st = storeOf(w, v), inv = w.get(e, 'Inventory');
        for (const k of Object.keys(inv.items)) put(st, k, take(inv, k, countOf(inv, k)));   // deja lo que traía
        if (!u || (T.what !== 'truce' && atWarWith(root, v, u))) { this.drop(ctx, e); return 'DONE'; }
        const bag = giftFor(w, v, u, T, Math.max(4, inv.cap)); if (T.what === 'aid' && count(bag) < 4) { this.drop(ctx, e); return 'DONE'; }
        for (const k in bag) { const q = take(st, k, bag[k]); if (q) T.gift[k] = q; }
        for (const k of KEEPS) while (n.hunger < 0.9 && take(st, k, 1)) { ate(w, e, k); n.hunger = Math.min(1, n.hunger + MEALS[k]); }
        let left = 5; for (const k of KEEPS) { const q = left > 0 ? take(st, k, left) : 0; if (q) { T.food[k] = q; left -= q; } }
        T.left = tick; log(v, tick, `${nameOf(w, e)} salió para ${factionOf(u).name} a ${ERRANDS[T.what].what}${count(T.gift) ? `: lleva ${bundle(T.gift)}` : ''}`); return this.next(ctx, e, job, 'go');
      }
      if ((T.phase === 'go' || T.phase === 'talk') && T.what !== 'truce' && u && atWarWith(root, v, u)) { log(v, tick, `${nameOf(w, e)} pegó la vuelta: empezó la guerra con ${factionOf(u).name}`); return this.next(ctx, e, job, 'back'); }
      if (T.phase === 'go') {
        if (u && tick - T.left > 2.5 * TPD) { log(v, tick, `${nameOf(w, e)} pegó la vuelta sin llegar a ${factionOf(u).name}: el viaje se hizo muy largo`); return this.next(ctx, e, job, 'back'); }
        if (!arrived(ctx, e)) return 'RUNNING'; if (!u) return this.next(ctx, e, job, 'back');
        T.wait = 0; (u.guests ??= {})[v.id ?? 0] = [...v.center]; (v.guests ??= {})[u.id ?? 0] = [...u.center]; return this.next(ctx, e, job, 'talk');
      }
      if (T.phase === 'talk') {
        if (!arrived(ctx, e)) return 'RUNNING'; const st = u && storeOf(w, u); if (!u || !st || !w.has(u.storage, 'Position')) return this.next(ctx, e, job, 'back');
        if (gap(p, w.get(u.storage, 'Position')) > NEAR + 2) { job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); }   // mudaron el campamento
        let h = job.host; const called = h != null && w.has(h, 'Brain') && w.get(h, 'Brain').guest?.e === e;
        if (!called) {
          job.host = null; job.talk = null; job.act = null; T.wait = (T.wait ?? 0) + 1; if (tick % 20) return 'RUNNING';
          h = pickHost(ctx, e, u, T.wait > 1600); if (T.wait > 3200) h = null;
          if (h == null) { job.label = ctx.clock.isNight ? `Esperando que se despierten en ${factionOf(u).name}` : `Esperando que lo reciban en ${factionOf(u).name}`; if (T.wait > 3200) { log(v, tick, `${nameOf(w, e)} volvió de ${factionOf(u).name}: nadie lo pudo recibir`); return this.next(ctx, e, job, 'back'); } return 'RUNNING'; }
          job.host = h; w.get(h, 'Brain').guest = { e, until: tick + 1200 }; w.get(h, 'Brain').nextThink = tick; return 'RUNNING';
        }
        const q = w.get(h, 'Position'), who = h === rulerOf(w, u) ? rulerText(w, u, h) : nameOf(w, h); if (gap(p, q) > 2.4) { job.label = `Esperando a ${who}`; job.act = null; return 'RUNNING'; }
        p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; job.talk ??= TALK; job.label = `Hablando con ${who}`;
        if (job.talk === TALK) floatText(p.x, p.y - 1, ERRANDS[T.what].ask, '#ffe9a8', 'people');
        job.act = job.talk > TALK * 0.45 ? (job.talk % 60 < 26 ? 'shake' : null) : job.talk > TALK * 0.25 && count(T.gift) ? 'pat' : null;   // le habla con las manos y después le da el regalo
        if (--job.talk > 0) return 'RUNNING';
        T.given = {}; for (const k in T.gift) { put(st, k, T.gift[k]); T.given[k] = T.gift[k]; } T.gift = {}; job.act = null;
        const A = answer(w, grid, root, v, u, T, e, h, tick, rng); T.yes = A.yes; floatText(q.x, q.y - 1, A.say, A.yes === false ? '#ff9a8a' : '#c8f08a', 'people');
        practice(ctx, e, 'trade', 0.06); if (A.yes !== false) { bond(w, e, h, 0.06, false); bond(w, h, e, 0.06, false); } w.get(h, 'Brain').guest = null; w.get(h, 'Brain').nextThink = tick; job.host = null;
        return this.next(ctx, e, job, 'back');
      }
      if (!arrived(ctx, e)) return 'RUNNING'; this.drop(ctx, e); return 'DONE';
    },
    end(ctx, e, job) { const { w } = ctx; job.act = null; if (job.host != null && w.get(job.host, 'Brain')?.guest?.e === e) w.get(job.host, 'Brain').guest = null; },
  },
  Receive: {
    label: 'Yendo a ver qué quiere el enviado',
    start(ctx, e, job) { const { w } = ctx, G = w.get(e, 'Brain').guest; job.to = G?.e; job.ok = G != null && w.has(G.e, 'Position') && goTo(ctx, e, tileOf(w.get(G.e, 'Position')), { maxNodes: 8000 }); if (!job.ok) w.get(e, 'Brain').guest = null; },
    step(ctx, e, job) {
      const { w } = ctx, G = w.get(e, 'Brain').guest; if (!job.ok) return 'FAIL'; if (!G || !w.has(job.to, 'Position')) return 'DONE'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.to, 'Position'); if (gap(p, q) > 2.4) return (job.tries = (job.tries ?? 0) + 1) < 4 && goTo(ctx, e, tileOf(q), { maxNodes: 4000 }) ? 'RUNNING' : 'FAIL';
      p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; const T = w.get(job.to, 'Brain')?.envoy; job.label = `Escuchando a ${nameOf(w, job.to)}${T ? `, que viene de ${factionOf(townOf(ctx, T.from) ?? ctx.village).name}` : ''}`; return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').guest = null; },
  },
};
// Quien guía, si está despierto y no está en un apuro. Si pasa mucho rato y no aparece, le dejan dicho a cualquiera.
function pickHost(ctx, e, u, any) {
  const { w } = ctx, R = rulerOf(w, u), p = w.get(e, 'Position'), free = o => { const b = w.get(o, 'Brain'); return !b.asleep && !b.inDen && !b.trade && !b.envoy && !b.guest && !b.host && b.canoe == null && !WARY.has(b.job?.type) && !w.get(o, 'Mood')?.break && !w.get(o, 'Mover')?.aloft; };
  if (R != null && free(R)) return R; if (!any) return null; let best = null, bd = 24;
  for (const o of w.query('Person', 'Health', 'Home')) if ((w.get(o, 'Home').village ?? 0) === (u.id ?? 0) && !w.has(o, 'Carcass') && lifeStage(w, o) !== 'young' && free(o)) { const d = gap(p, w.get(o, 'Position')) - mindOf(w, o).social * 3; if (d < bd) { bd = d; best = o; } }
  return best;
}
export function envoyThought(w, e) {
  const b = w.get(e, 'Brain'), T = b.envoy; if (b.job?.type === 'Receive') return 'A ver qué nos vienen a decir.'; if (!T) return 'Ya les dije lo que tenía que decir.';
  if (T.phase === 'load') return 'Con las manos vacías no se va a ningún lado.'; if (T.phase === 'talk') return ERRANDS[T.what].ask + '.';
  if (T.phase === 'back') return T.yes == null ? 'Les cuento cómo me fue y listo.' : T.yes ? '¡Dijeron que sí! Tengo que contarlo.' : 'No quisieron. Cómo se los digo...';
  return { greet: '¿Cómo serán de cerca?', ally: 'Ojalá digan que sí: juntos es más fácil.', aid: 'Allá hay chicos con hambre. Apuro el paso.', plead: 'Tengo que explicarles que un árbol no es solo leña.', truce: 'Que no me peguen: vengo a hablar.', mend: 'Alguien tiene que hablar primero.' }[T.what];
}

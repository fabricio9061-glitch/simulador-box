// Tapar una madriguera que le trae problemas al pueblo (cuál y por qué: world/den-trouble.js).
// Va con la azada si hay una; escucha en la boca; si oye crías lo vuelve a pensar, y hay quien se vuelve sin tocarla. Si sigue,
// golpea el suelo para que salgan los de adentro, saca a las crías y las deja entre las matas, y recién con la cueva vacía la
// tapa con tierra. Nadie queda enterrado. El que tiene hambre puede quedarse con un conejo de los que escapan.
// Con un zorro o un oso van armados o en grupo, y pueden salir lastimados: la madre defiende a sus crías.
import { lancer } from '../../world/armed.js';
import { hooks } from '../../world/mad.js';
import { good, luckOf } from '../../world/luck.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { closeIn, spotFood, FEET } from '../reach.js';
import { mindOf, remember } from '../mind.js';
import { armKind, blowNow, engage, jolt } from '../../world/melee.js?v=800';
import { SPECIES } from '../../data/species.js';
import { isSnake, VENOMOUS } from '../../data/snake-kinds.js?v=800';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst, floatText } from '../../core/fx.js';
import { countOf, take, put } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { nameOf } from '../../world/family.js';
import { practice, pace, skill } from '../../world/skills.js';
import { residents, bolt, note, larderText } from '../../world/warren.js';
import { insideDen } from '../../world/bear-den.js';
import { HOES, hoeOf, takeHoe } from '../../world/hoe.js';
import { hasSpear, hitChance, spearDamage, SPEAR_USES, partsOf, GAME } from '../../world/hunting.js';
import { holeById, newParty, needed, viewOf, wantsHoe, harmOf } from '../../world/den-trouble.js';
import { nagOf, placeText } from '../../world/in-the-way.js?v=800';
import { zoneFarm } from '../../world/farm.js';

const WORK = { meerkat: 300, ratel: 200, otter: 300, aardvark: 420, rabbit: 200, mouse: 110, fox: 280, bear: 800 };             // cuánta tierra hay que mover (pasos de uno solo)
const NAME = { meerkat: 'una madriguera de suricatas', ratel: 'la madriguera de un tejón de la miel', otter: 'la guarida de una nutria', aardvark: 'la madriguera de un cerdo hormiguero', rabbit: 'una madriguera de conejos', mouse: 'una ratonera', fox: 'una madriguera de zorros', bear: 'una osera' };
const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, { gates: true, maxNodes: 6000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const far = (w, e, x, y) => { const p = w.get(e, 'Position'); return Math.hypot(p.x - x, p.y - y); };
const count = (grid, k, n = 1) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + n; };
const say = (ctx, text) => (ctx.village.log ??= []).push({ day: Math.floor(ctx.tick / TPD) + 1, text });

// Dónde se junta el grupo: unos pasos antes de la cueva o, si queda lejos, a la salida del pueblo, sobre el camino del primero (así van
// todos juntos y no se les va el día esperando allá). Si el rodeo es enorme, no vale la pena.
function meeting(ctx, e, o) {
  const path = findPath(ctx.grid, ...tileOf(ctx.w.get(e, 'Position')), o.x, o.y, { gates: true, maxNodes: 6000, adjacent: true });
  if (!path || path.length > 70) return null;
  if (path.length > 24) return path[8];
  for (let k = path.length - 1; k >= 0; k--) if (Math.hypot(path[k][0] - o.x, path[k][1] - o.y) >= 7) return path[k];
  return tileOf(ctx.w.get(e, 'Position'));                                // ya está al lado
}
// El que se queda sin casa: se acuerda de dónde fue y quién, y va a cavar otra más lejos (pickSite en world/warren.js).
function homeless(w, x, o, tick) {
  const b = w.get(x, 'Brain'); if (!b) return;
  if (b.warren === o.id) b.warren = null;
  b.kit = false; b.moveOut = null; b.home = null; b.carry = null;
  b.evicted = { x: o.x, y: o.y, at: tick };
  remember(b, 'danger', o.x, o.y, tick, 1.5, 'human');
}
function runOff(w, x, from, tick) {
  const b = w.get(x, 'Brain');
  b.retreat = { x: from.x, y: from.y, until: tick + 260 }; b.job = null; b.nextThink = tick; b.asleep = false;
}
const beastsIn = (w, o, k, tick) => (k === 'bear' ? insideDen(w, o.id) : residents(w, o.id, tick).inside).filter(x => w.has(x, 'Health') && !w.has(x, 'Person'));
const cubsOf = (w, o, k, tick) => (k === 'bear' ? insideDen(w, o.id).filter(x => lifeStage(w, x) === 'young') : residents(w, o.id, tick).kits).filter(x => w.has(x, 'Health'));

// La madre (o el que no se deja) se le va encima al que tiene más cerca.
function turnOn(ctx, x, P, cub) {
  const { w, tick } = ctx, p = w.get(x, 'Position'), b = w.get(x, 'Brain');
  const foe = P.members.filter(m => w.has(m, 'Health')).sort((a, c) => far(w, a, p.x, p.y) - far(w, c, p.x, p.y))[0];
  if (foe == null) return false;
  b.protect = { foe, cub, until: tick + 300 }; b.retreat = null; b.job = null; b.asleep = false; b.nextThink = tick;
  return true;
}
// Hacen ruido en la boca: los de adentro salen.
function flush(ctx, e, job, P, o, last) {
  const { w, grid, tick, rng } = ctx, me = w.get(e, 'Position'), cubs = cubsOf(w, o, P.k, tick);
  for (const x of beastsIn(w, o, P.k, tick)) {
    const b = w.get(x, 'Brain'), id = w.get(x, 'Species').id;
    if (cubs.includes(x) || (!last && b.asleep && rng() < 0.5)) continue;
    if (id === 'bear') {
      Object.assign(b, { asleep: false, inDen: false, den: null });
      (b.cooldown ??= {}).Sleep = tick + 300; b.cooldown.BearNurse = tick + 300;
    } else bolt(ctx, x, o, e);
    (P.beasts ??= []).push(x);
    if (isSnake(id)) {                                                 // había una víbora adentro: puede picar al que está agachado
      if (VENOMOUS.has(id) && rng() < 0.3) { const h = w.get(e, 'Health'); h.hp -= 3; h.venom = (h.venom ?? 0) + 14; h.venomBy = h.cause = SPECIES[id].name.toLowerCase(); floatText(me.x, me.y - 1, '¡Ay!', '#ff9a7a'); }
      runOff(w, x, me, tick); continue;
    }
    if (cubs.length ? rng() < 0.75 : id === 'bear' && rng() < mindOf(w, x).bold * 0.6) { if (turnOn(ctx, x, P, cubs[0])) { P.fight = tick; continue; } }
    if (id === 'rabbit' && GAME.has(id) && !P.meat && !w.has(x, 'Pregnancy') && hungryFor(ctx, e)) {   // a mano y con hambre: prueba
      P.meat = 'probó';
      if (rng() < good(luckOf(w, e), hitChance(w, x, 1, skill(w, e, 'hunt'), hasSpear(w, e), true))) {
        const h = w.get(x, 'Health'), q = w.get(x, 'Position'); h.hp = 0; h.cause = 'cazado';
        q.x = o.x + 0.5 + (me.x < o.x + 0.5 ? 0.7 : -0.7); q.y = o.y + 0.75 - FEET; w.get(x, 'Mover').path.length = 0;
        P.meat = x; practice(ctx, e, 'hunt', 0.04); (ctx.village.kills ??= []).push(x); count(grid, 'tapaCaza');
        continue;
      }
    }
    runOff(w, x, me, tick); count(grid, 'tapaEscapa');
  }
}
const hungryFor = (ctx, e) => ctx.w.get(e, 'Needs').hunger < 0.55 || (ctx.village.lowFood ?? 0) > 0;
// A las crías las saca una por una y las deja tapadas entre el pasto, unos pasos más allá. La madre las busca.
function carryKits(ctx, e, P, o) {
  const { w, grid, tick } = ctx, kits = cubsOf(w, o, P.k, tick);
  let spot = null, bs = -1;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = o.x + dx, y = o.y + dy, d = Math.hypot(dx, dy);
    if (d < 2.5 || !grid.inside(x, y) || !grid.passable(x, y) || grid.farm?.[y * grid.w + x]) continue;
    const i = y * grid.w + x, s = (grid.grass[i] ?? 0) + (grid.bush?.[i - 1] || grid.bush?.[i + 1] || grid.tree[i - 1] || grid.tree[i + 1] ? 0.8 : 0); if (s > bs) { bs = s; spot = [x, y]; }
  }
  kits.forEach((x, k) => {
    const b = w.get(x, 'Brain'), q = w.get(x, 'Position');
    Object.assign(b, { kit: false, inDen: false, burrow: null, den: null, asleep: false, job: null, nextThink: tick + 5 });
    if (P.k === 'bear') { b.cub = false; b.outOnce = true; }
    if (spot) { q.x = spot[0] + 0.3 + (k % 3) * 0.2; q.y = spot[1] + 0.35 + (k % 2) * 0.25; }
  });
  if (kits.length) count(grid, 'tapaCrias', kits.length);
  return kits.length;
}
// Todos los que vivían ahí, estén o no.
function evictAll(ctx, P, o) {
  const { w, tick } = ctx;
  if (P.k === 'bear') { for (const x of w.query('Brain', 'Species')) { const b = w.get(x, 'Brain'); if (b.osera === o.id) { b.osera = null; b.denPlan = null; b.home = null; b.evicted = null; remember(b, 'danger', o.x, o.y, tick, 2, 'human'); } } }
  else for (const x of residents(w, o.id, tick).home) homeless(w, x, o, tick);
}
// Si la taparon por el lugar donde estaba: dónde (lo pensó así el que empezó).
const wayOfFill = (ctx, o, P) => { const h = ctx.w.get(P.by, 'Brain')?.hole; return nagOf(o) >= 1 && (h?.id === o.id && h.k === P.k ? h.why === 'estorbo' : harmOf(o, ctx.tick) < 0.1) ? o.nag.way : null; };
function finish(ctx, e, P, o) {
  const way = wayOfFill(ctx, o, P), { w, grid, tick, village: v } = ctx, wheat = Math.floor((o.larder?.wheat ?? 0) / 6), who = nameOf(w, P.by), others = P.members.length - 1;
  const list = P.k === 'bear' ? grid.bearDens : grid.burrows, k = list.indexOf(o);
  if (k >= 0) list.splice(k, 1);
  (grid.filled ??= []).push({ x: o.x, y: o.y, at: tick, k: P.k });
  if (wheat) put(w.get(e, 'Inventory'), 'wheat', wheat);                  // el trigo que le habían guardado
  P.done = true; P.crop = way === 'field'; v.holeAt = tick + (way === 'field' ? 0.02 : 0.25) * TPD; count(grid, 'tapa_' + P.k);
  if (way === 'field' && zoneFarm(grid, o.x, o.y, v.id ?? 0)) count(grid, 'tapaCampo');   // ese pedazo pasa a ser campo
  if (way) count(grid, 'tapaEstorbo');
  say(ctx, `${who}${others ? ` y ${others === 1 ? 'otro' : `otros ${others}`}` : ''} ${others ? 'taparon' : 'tapó'} ${NAME[P.k]}${way ? `: estorbaba ${placeText(way)}` : P.k === 'bear' ? ': el oso andaba demasiado cerca' : P.k === 'fox' ? ': rondaban a las gallinas' : ': se comían el trigo'}${P.kits ? '; a las crías las dejaron entre el pasto' : ''}${wheat ? ` (había ${wheat} de trigo guardado)` : ''}`);
}
function giveUp(ctx, P, o, text) {
  P.done = true; ctx.village.holeAt = ctx.tick + TPD;
  if (o && P.fight) for (const m of P.members) { const b = ctx.w.get(m, 'Brain'); if (b) b.hole = { k: P.k, id: P.id, go: false, why: 'miedo', at: ctx.tick, until: ctx.tick + 2 * TPD }; }
  if (text) say(ctx, text);
  return 'DONE';
}

export const FILL_JOBS = {
  FillDen: {
    label: 'Va a tapar una madriguera',
    start(ctx, e, job) {
      const { w, grid } = ctx, v = ctx.village, P = job.P = v?.holeParty && !v.holeParty.done ? v.holeParty : v ? newParty(ctx, e) : null, o = holeById(grid, P);
      job.ok = !!o;
      if (!o) return;
      if (!P.members.includes(e)) P.members.push(e);
      const st = v.storage, store = st != null && w.has(st, 'Inventory') ? w.get(st, 'Inventory') : null, danger = P.k === 'fox' || P.k === 'bear';
      job.fetch = store && danger && !hasSpear(w, e) && !lancer(w, e) && countOf(store, 'spear') > 0 ? 'spear' : store && !danger && wantsHoe(w, e, store) ? 'hoe' : null;
      job.tile = o.y * grid.w + o.x;
      if (job.fetch && goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true })) { job.phase = 'fetch'; job.label = job.fetch === 'hoe' ? 'Busca una azada para tapar una madriguera' : 'Busca una lanza antes de ir a la cueva'; return; }
      job.phase = 'plan';
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, P = job.P, o = holeById(grid, P), v = ctx.village;
      if (!job.ok) return 'FAIL';
      if (P.done || !o) return 'DONE';
      const me = w.get(e, 'Position'), group = P.k === 'bear' || P.need > 1, name = NAME[P.k];
      if (job.phase === 'fetch') {
        if (walking(ctx, e)) return 'RUNNING';
        const inv = w.get(v.storage, 'Inventory');
        if (inv && job.fetch === 'hoe') takeHoe(w, e, inv, v);
        else if (inv && take(inv, 'spear', 1)) w.add(e, 'Spear', { uses: SPEAR_USES, stone: countOf(inv, 'stone') > 0 });
        P.need = Math.min(P.need, needed(w, P.k, P.members));
        job.phase = 'plan';
      }
      if (job.phase === 'plan') {
        if (group && !P.meet && !(P.meet = meeting(ctx, e, o))) return giveUp(ctx, P, o);
        const to = group && !P.go && P.meet;
        job.phase = to ? 'meet' : 'go';
        job.label = to ? `Junta gente para ir a ${name}` : `Va a tapar ${name}`;
        if (!goTo(ctx, e, ...(to || [o.x, o.y]), { adjacent: true })) return giveUp(ctx, P, o);
        return 'RUNNING';
      }
      if (job.phase === 'meet') {
        if (P.go) { job.phase = 'plan'; return 'RUNNING'; }
        if (walking(ctx, e)) return 'RUNNING';
        if (far(w, e, P.meet[0] + 0.5, P.meet[1] + 0.5) > 3) return 'FAIL';
        const here = P.members.filter(m => w.has(m, 'Health') && w.get(m, 'Brain').job?.type === 'FillDen' && far(w, m, P.meet[0] + 0.5, P.meet[1] + 0.5) < 3.5).length;
        job.label = `Espera a los demás para ir a ${name}`;
        if (here >= P.need) { P.go = true; P.at = tick; return 'RUNNING'; }
        return (job.wait = (job.wait ?? 0) + 1) > (P.members.length >= P.need ? 1100 : 600) ? giveUp(ctx, P, null) : 'RUNNING';
      }
      if (job.act && tick >= job.actUntil) job.act = null;
      if (P.fight && fight(ctx, e, job, P, o)) return P.done ? 'DONE' : 'RUNNING';
      if (job.phase === 'go') { if (walking(ctx, e)) return 'RUNNING'; job.phase = 'at'; }
      // En la boca: cada uno a un costado, a la distancia de la azada.
      if (!job.near && far(w, e, o.x + 0.5, o.y + 0.5) > 3) return (job.lost = (job.lost ?? 0) + 1) > 3 || !goTo(ctx, e, o.x, o.y, { adjacent: true }) ? 'FAIL' : 'RUNNING';
      const at = closeIn(ctx, e, spotFood(o.x + 0.5, o.y + 0.75), job, { gap: P.k === 'bear' ? 0.75 : 0.42 });
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      P.t ??= 0;
      const lead = P.lead != null && w.get(P.lead, 'Brain')?.job?.type === 'FillDen' && w.get(P.lead, 'Brain').job.P === P ? P.lead : (P.lead = e);   // el que llegó primero escucha y golpea
      if (P.k !== 'bear') o.raid = { by: 'human', until: tick + 60 };        // con gente en la puerta, nadie se mete
      if (!P.heard) {
        w.get(e, 'Mover').sneak = true; job.label = 'Escucha si hay alguien adentro';
        if (lead !== e || ++P.t < 50) return 'RUNNING';
        P.heard = true; P.t = 0; P.kits = cubsOf(w, o, P.k, tick).length;
        if (P.kits) {                                                      // oyó crías: lo piensa de nuevo
          o.heardKits = tick; w.get(e, 'Brain').hole = null;
          const s = viewOf(ctx, e, P, o, tick);
          if (!s.go) {
            s.until = tick + 1.5 * TPD; count(grid, 'tapaPerdona'); P.done = true; P.crop = nagOf(o) >= 1 && o.nag.way === 'field'; v.holeAt = tick + (P.crop ? 0.05 : 0.3) * TPD;   // a otro capaz que no le da tanta pena
            note(o, tick, `${nameOf(w, e)} oyó crías adentro y la dejó en paz`); say(ctx, `${nameOf(w, e)} iba a tapar ${name}, oyó crías adentro y la dejó en paz`);
            return 'DONE';
          }
        }
        return 'RUNNING';
      }
      w.get(e, 'Mover').sneak = false;
      if (!P.empty) {
        job.phase = 'noise'; job.label = 'Golpea el suelo para que salgan los de adentro';
        if (lead !== e) return 'RUNNING';
        if (++P.t % 12 === 0) burst(o.x + 0.5, o.y + 0.7, 'soil', rng);
        if (P.t === 25 || P.t === 80) { flush(ctx, e, job, P, o, P.t > 50); if (P.fight) return 'RUNNING'; }
        if (P.t < 100) return 'RUNNING';
        if (!P.told) { P.told = true; evictAll(ctx, P, o); }
        if (P.kits) { P.kits = carryKits(ctx, e, P, o) || P.kits; }
        if (beastsIn(w, o, P.k, tick).length) { flush(ctx, e, job, P, o, true); return 'RUNNING'; }   // alguno se había quedado
        P.empty = true; note(o, tick, `${nameOf(w, e)} hizo salir a los de adentro`);
        return 'RUNNING';
      }
      const c = P.meat != null && P.meat !== 'probó' ? w.get(P.meat, 'Carcass') : null;
      if (c && !c.parts) c.parts = partsOf(w, P.meat);                       // después lo carnea él o el que pase a buscarlo
      job.phase = 'fill';
      const hoe = hoeOf(w, e), slow = hoe ? HOES[hoe.kind].slow : 1.8;         // sin azada: con una piedra y las manos
      o.fill = Math.min(1, (o.fill ?? 0) + 1 / (WORK[P.k] * slow * pace(w, e, 'farm')));
      job.label = `Tapa ${name} con tierra (${Math.round(o.fill * 100)}%)`;
      if (tick % 14 === e % 14) burst(o.x + 0.5 + (rng() - 0.5) * 0.5, o.y + 0.75, 'soil', rng);
      if (o.fill < 1) return 'RUNNING';
      if (hoe && --hoe.uses <= 0) w.remove(e, 'Hoe');
      practice(ctx, e, 'farm', 0.02);
      finish(ctx, e, P, o);
      return 'DONE';
    },
    end(ctx, e, job) {
      const m = ctx.w.get(e, 'Mover'), P = job.P; m.sneak = false; m.run = false; job.act = null;
      if (P && !P.done && P.lead === e) P.lead = null;
      if (P && !P.done && P.k !== 'bear' && P.k !== 'fox' && P.members.length === 1) P.at = Math.min(P.at, ctx.tick - 1200);   // lo dejó por algo urgente: si no vuelve pronto, queda para otro
    },
  },
};
// Un zorro o un oso que no se va: los que están al lado le pegan; si salen lastimados o quedan pocos, se vuelven.
// Devuelve si todavía están en eso.
function fight(ctx, e, job, P, o) {
  const { w, tick, rng, grid } = ctx, me = w.get(e, 'Position'), foes = (P.beasts ?? []).filter(x => w.has(x, 'Health') && w.get(x, 'Brain').protect && tick < w.get(x, 'Brain').protect.until);
  const up = P.members.filter(m => w.has(m, 'Health') && w.get(m, 'Brain').job?.type === 'FillDen').length;
  if (up < (P.k === 'bear' ? 2 : 1) || tick - P.fight > 900) {
    giveUp(ctx, P, o, `Fueron a tapar ${NAME[P.k]} y ${P.k === 'bear' ? 'el oso' : 'el zorro'} los corrió`); count(grid, 'tapaCorridos');
    return true;
  }
  if (!foes.length) {
    const near = (P.beasts ?? []).filter(x => w.has(x, 'Health') && far(w, x, o.x, o.y) < 5);
    for (const x of near) if (!w.get(x, 'Brain').retreat) runOff(w, x, me, tick);
    P.fight = 0; job.near = null; job.phase = 'go'; return false;
  }
  const x = foes.sort((a, b) => far(w, a, me.x, me.y) - far(w, b, me.x, me.y))[0], q = w.get(x, 'Position'), spear = hasSpear(w, e) || lancer(w, e), h = w.get(x, 'Health');
  job.label = `Le hace frente ${P.k === 'bear' ? 'al oso' : 'al zorro'}`; job.phase = 'fight';
  job.foe = x; const near = engage(ctx, e, x, job, { maxNodes: 600 }); job.act = near === 'there' ? { fists: 'guard' }[armKind(w, e)] ?? armKind(w, e) : null; job.tile = -1;
  if (blowNow(ctx, e, job, near === 'there', spear ? 40 : 28) !== 'hit') return true;
  if (rng() < 0.35 + 0.35 * skill(w, e, 'hunt')) {
    h.hp -= spearDamage(spear, w.get(e, 'Spear')?.stone) * (0.7 + rng() * 0.5); h.cause = 'cazado'; if (h.hp > 0) hooks.struck?.(w, tick, x, e, 0.15); burst(q.x, q.y, 'dust'); jolt(ctx, x, e);
    const s = w.get(e, 'Spear'); if (s && --s.uses <= 0) w.remove(e, 'Spear');
    if (h.hp < h.max * 0.55) { w.get(x, 'Brain').protect = null; runOff(w, x, me, tick); }   // herido, se va
  }
  return true;
}
// Lo que piensa (desde ai/human-mind.js).
export function fillThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, h = b.hole;
  if (j?.type === 'FillDen' && j.P) {
    const k = j.P.k;
    if (j.phase === 'fight') return '¡Fuera, fuera! ¡Todos juntos!';
    if (j.phase === 'meet') return k === 'bear' ? 'Solo no voy ni loco: espero a los demás.' : 'De a dos es más seguro.';
    if (j.phase === 'fill') return 'Que se busquen otro lugar, lejos de acá.';
    if (j.P.heard) return j.P.kits ? 'Hay crías... Las saco con cuidado y las dejo entre el pasto.' : '¡Vamos, afuera todos!';
    if (j.phase === 'at') return '¿Hay alguien ahí adentro?';
    return h?.why === 'estorbo' && h.way ? `Esa madriguera estorba ${placeText(h.way)}. Que se hagan otra más lejos.` : h?.why === 'hambre' ? 'Se comen nuestro trigo y falta comida: les tapo la cueva, y si alguno se deja agarrar...' : k === 'bear' ? 'Ese oso duerme demasiado cerca de los chicos.' : k === 'fox' ? 'Ese zorro anda atrás de las gallinas.' : 'Se están comiendo nuestro trigo. Les voy a tapar la cueva.';
  }
  if (h && !h.go && tick - h.at < 150) return { pena: h.way ? 'Estorba un poco, pero es su casa. Yo no se la tapo.' : 'Se comen el trigo, sí... pero también tienen que vivir. Yo no se la tapo.', últimas: 'Quedan muy pocos de esos en la isla. Yo los dejo tranquilos.', crías: 'Hay crías ahí adentro. Que la tape otro.', miedo: 'Yo a esa cueva no me acerco.' }[h.why] ?? '';
  return '';
}
export function fillText(w, e, tick) {
  const h = w.get(e, 'Brain')?.hole;
  if (!h || tick - h.at > TPD) return '';
  const what = { meerkat: 'la madriguera de las suricatas', ratel: 'la madriguera del tejón', otter: 'la guarida de la nutria', aardvark: 'la madriguera del cerdo hormiguero', rabbit: 'la madriguera de los conejos', mouse: 'la ratonera', fox: 'la madriguera del zorro', bear: 'la osera' }[h.k];
  return { bronca: `Quiere tapar ${what}.`, estorbo: `Quiere tapar ${what}: estorba ${placeText(h.way)}.`, últimas: `No quiere tapar ${what}: quedan muy pocas en la isla.`, hambre: `Quiere tapar ${what}: falta comida.`, pena: `No quiere tapar ${what}: le dan pena los animales.`, crías: `No quiere tapar ${what}: hay crías adentro.`, miedo: `No se anima a ir a ${what}.` }[h.why];
}

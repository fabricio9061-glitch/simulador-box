// Cargar a otro en brazos (qué es cada cosa y dónde queda guardada: world/carry.js).
// · Downed: el malherido se echa donde está y pide ayuda. Cuánto aguanta antes de echarse, y si pide ayuda o prefiere
//   irse solo a su casa, depende de su carácter. Si en un rato no viene nadie, se levanta y sigue como puede.
// · CarryHome: uno lo ve o lo oye, y decide si va: pesa cuánto lo quiere, lo compañero y lo valiente que es, y lo lejos que está. El herido puede no
//   querer que lo toque alguien a quien no soporta. Lo alza, camina despacio hasta su casa, entra y lo deja en la cama. Sin casa: la de sanación, o al lado del fuego.
// · Borne: el que va en brazos. HurtBed: en la cama, hasta reponerse.
// Con un peligro encima, el que lo lleva elige: apurar el paso con el otro a cuestas, o soltarlo.
import { savedBy } from '../../world/life.js?v=884';
import { saved } from '../../world/renown.js?v=884';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst, floatText } from '../../core/fx.js';
import { lifeStage } from '../../entities/spawn.js';
import { badlyHurt, bearerOf, heldBy, lift, putDown, restOf, strong } from '../../world/carry.js?v=884';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { roofOver } from '../../world/indoors.js';
import { bond, opinion } from '../../world/social.js';
import { beside, headHome, homeOf, justHit } from '../bedtime.js';
import { careFor, humOf } from '../human-mind.js';
import { mindOf } from '../mind.js';
import { foeHitting } from '../struck.js?v=884';
import { tileOf } from '../senses.js';
import { goTo } from './ethology-jobs.js';
import { saving } from './save-kid-jobs.js?v=884';

const WAIT = 520, HEAR = 13, SEEK = 28, KNEEL = 26, SLOW = 0.62;          // cuánto espera echado; desde dónde lo oye uno cualquiera y desde dónde lo busca quien lo quiere; lo que tarda en alzarlo; lo que pesa
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const gap = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };
const walking = (w, e) => w.get(e, 'Mover').path.length > 0, halt = (w, e) => { const m = w.get(e, 'Mover'); m.path.length = 0; m.run = false; };
const facing = (w, e, x) => { const p = w.get(e, 'Position'); p.dir = 'side'; if (Math.abs(x - p.x) > 0.05) p.face = x > p.x ? 1 : -1; };
// Los últimos pasos, hasta quedar pegado a quien está en el suelo. false: ahí no se puede pisar.
export function upTo(ctx, e, who) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), q = w.get(who, 'Position'), m = w.get(e, 'Mover'), x = q.x + (p.x < q.x ? -0.5 : 0.5), y = q.y + 0.05, tx = Math.floor(x), ty = Math.floor(y);
  if (!grid.passable(tx, ty) || Math.floor(p.x) !== tx && Math.floor(p.y) !== ty && !grid.passable(tx, Math.floor(p.y)) && !grid.passable(Math.floor(p.x), ty)) return false;
  const path = [[tx, ty]]; path.spot = [x, y]; m.path = path; m.run = false; return true;
}
const first = (w, e) => nameOf(w, e).split(' ')[0], fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const DANGER = ['Flee', 'FleeFire', 'Retreat', 'Hide', 'TakeCover', 'Stand', 'Defend', 'Repel', 'Succor', 'Evacuate', 'TreeHide', 'Flash', 'Rescue', 'Unbind', 'Extinguish', 'Brawl'];
const scared = o => DANGER.some(k => o[k] > 0);
const needy = (w, e, k = 0.25) => { const n = w.get(e, 'Needs'); return n.hunger < k || (n.thirst ?? 1) < k; };
const away = b => b.march || b.trade || b.envoy || b.canoe != null || b.over != null || b.job?.aboard;

// Desde think(): lo que no se elige. El que va en brazos, el que lleva a otro y el malherido que no puede seguir. Devuelve la tarea, o null.
export function carryState(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), job = b.job?.type;
  if (b.borne) { if (bearerOf(w, e) != null) return 'Borne'; b.borne = null; }
  if (job === 'Rescue' && b.job.who != null && saving(ctx, e)) return 'Rescue';
  if (job === 'Rescue') return null;
  if (b.job?.arms && heldBy(w, e) != null) return holdsOn(ctx, e, o) ? job : null;
  const h = w.get(e, 'Health');
  if (b.mend && (h.hp >= h.max * restOf(w, e) || tick - b.mend.at > 2 * TPD)) b.mend = null;
  if (away(b) || w.get(e, 'Mood')?.break || w.has(e, 'Sick') || w.get(e, 'Mover').swim) return null;
  if (b.mend) { if (scared(o) && !b.inside || justHit(b, tick) || o.FleeFire > 0 || o.Rescue > 0 || o.Succor > 0 || needy(w, e)) { b.mend = null; return null; } return 'HurtBed'; }
  if (!badlyHurt(w, e)) { b.down = undefined; return null; }
  if (scared(o) || justHit(b, tick) || b.inside || needy(w, e) || tick < (b.downNext ?? 0) || foeHitting(w, e, tick) != null) { if (b.down) b.down = undefined; return null; }
  const hut = homeOf(w, e); if (hut != null && gap(w, e, hut) < (proud(w, e) ? 45 : 7)) { b.mend = { hut, at: tick }; return 'HurtBed'; }   // está a unos pasos de su puerta, o es de los que no piden ayuda: va solo, rengueando
  return 'Downed';
}
// El que es más corajudo que compañero no se echa a pedir ayuda: prefiere llegar por su cuenta.
const proud = (w, e) => { const m = mindOf(w, e); return m.bold - m.social > 0.12 && lifeStage(w, e) !== 'young'; };
// Lo tiene en brazos y pasa algo: ¿lo suelta?
function holdsOn(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), j = b.job, h = w.get(e, 'Health'), m = mindOf(w, e), bad = scared(o) || foeHitting(w, e, tick) != null;
  j.haste = false; if (!bad) return true;
  if (o.FleeFire > 0 && w.get(e, 'Mover').path.length === 0) return false;
  if (h.hp < h.max * 0.3 || careFor(w, e, j.who) * 0.8 + m.bold < 0.75) { tally(ctx.grid, 'sueltaHerido'); return false; }
  j.haste = true; return true;
}

// Los que están echados pidiendo ayuda (se junta una vez para todos).
let L = { at: -1, w: null, list: [] };
function fallen(w, tick) {
  if (L.w === w && tick >= L.at && tick - L.at < 10) return L.list;
  const list = []; for (const e of w.query('Person', 'Brain', 'Health')) { const b = w.get(e, 'Brain'); if (b.down && b.job?.type === 'Downed') list.push(e); }
  return (L = { at: tick, w, list }).list;
}
// Quiénes no lo dejan tirado: los de su pueblo, y cualquiera que lo quiera aunque viva en otro lado.
const friendly = (w, e, o) => (w.get(e, 'Home')?.village ?? -1) === (w.get(o, 'Home')?.village ?? -2) || opinion(w, e, o) > 0.3;
export function carryScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), job = b.job?.type; if (job === 'CarryHome') { S.CarryHome = scared(S) || foeHitting(w, e, tick) != null ? 0 : 1.7; return; }
  const list = fallen(w, tick); if (!list.length || b.asleep || b.inside || away(b) || scared(S) || tick < (b.cooldown?.CarryHome ?? 0) || !strong(w, e, tick)) return;
  const m = mindOf(w, e); let best = null, top = 0.3;
  for (const o of list) {
    const D = w.get(o, 'Brain')?.down; if (o === e || !D || D.no === e || !friendly(w, e, o) || (D.by != null && D.by !== e && w.get(D.by, 'Brain')?.job?.who === o)) continue;
    const d = gap(w, e, o), care = careFor(w, e, o); if (d > (care > 0.5 ? SEEK : HEAR)) continue;
    const want = 0.25 + 0.6 * care + 0.35 * m.social + 0.2 * m.bold + (lifeStage(w, o) === 'young' ? 0.2 : 0) - d * 0.012; if (want > top) { top = want; best = o; }
  }
  if (best != null) { b.lifts = best; S.CarryHome = 0.95 + 0.6 * Math.min(1, top); }
}
// Adónde lo lleva: su casa; si no tiene, la de sanación; si no, al lado del depósito, donde está el fuego.
function bedOf(ctx, who) {
  const { w, village: v } = ctx, h = homeOf(w, who); if (h != null) return h;
  return (v?.healers ?? []).find(x => w.has(x, 'Structure')) ?? (v?.storage != null && w.has(v.storage, 'Position') ? v.storage : null);
}
const isBed = (w, h, who) => h === homeOf(w, who) || w.get(h, 'Structure')?.kind === 'healer';
export function thanks(ctx, who, e, why) {
  const { w, tick } = ctx; (humOf(w.get(who, 'Brain')).thanks ??= {})[e] = tick; savedBy(w, who, e, tick, null); bond(w, who, e, 0.3); feel(w, e, 'orgullo', why, tick, 500);
}

export const CARRY_JOBS = {
  Downed: {
    label: 'Malherido, no puede seguir',
    start(ctx, e, job) { const { w, tick, grid } = ctx, b = w.get(e, 'Brain'); halt(w, e); b.down ??= { at: tick }; b.resting = true; const p = w.get(e, 'Position'); floatText(p.x, p.y - 1, '¡Ayuda!', '#ffb8a0', 'people'); if (b.down.at === tick) tally(grid, 'caeHerido'); },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), D = b.down; if (!D || !badlyHurt(w, e)) return 'DONE';
      halt(w, e); if (D.by != null && w.get(D.by, 'Brain')?.job?.who !== e) D.by = null;
      const g = fem(w, e) ? 'Tirada' : 'Tirado'; job.label = D.by != null ? `${g}, malherid${fem(w, e) ? 'a' : 'o'}: ${first(w, D.by)} viene a ayudar` : `${g}, malherid${fem(w, e) ? 'a' : 'o'}: pide ayuda`;
      if (D.by == null && tick - D.at > WAIT) { b.downNext = tick + 0.4 * TPD; b.down = undefined; tally(ctx.grid, 'nadieVino'); return 'DONE'; }   // no vino nadie: junta fuerzas y se levanta
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.resting = false; if (!b.borne) b.down = undefined; },
  },

  CarryHome: {
    label: 'Va a ayudar a un herido',
    start(ctx, e, job) {
      const { w } = ctx, b = w.get(e, 'Brain'), who = job.who = b.lifts, D = who != null ? w.get(who, 'Brain')?.down : null; job.t = 0;
      job.ok = !!D; if (!D) return; D.by = e; job.phase = 'go'; job.label = `Corre a ayudar a ${nameOf(w, who)}`;
      job.ok = gap(w, e, who) < 1.5 || goTo(ctx, e, ...tileOf(w.get(who, 'Position')), { adjacent: true, maxNodes: 8000 }); w.get(e, 'Mover').run = true; if (!job.ok) D.no = e;   // no hay cómo llegar
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), who = job.who, m = w.get(e, 'Mover'); if (!job.ok || !w.has(who, 'Health') || ++job.t > 2600) return 'FAIL';
      const O = w.get(who, 'Brain'), p = w.get(e, 'Position'), q = w.get(who, 'Position');
      if (job.phase === 'go') {
        if (!O.down || O.down.by !== e) return 'DONE';                      // se levantó solo, o ya lo tiene otro
        if (gap(w, e, who) > 1.5) { if (walking(w, e)) return 'RUNNING'; job.lost = (job.lost ?? 0) + 1; if (job.lost > 3 || !goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 8000 })) return 'FAIL'; m.run = true; return 'RUNNING'; }
        if (gap(w, e, who) > 0.75 && !job.closer) { job.closer = true; if (upTo(ctx, e, who)) return 'RUNNING'; } else if (gap(w, e, who) > 0.75 && walking(w, e)) return 'RUNNING';   // los últimos pasos: hasta tenerlo a mano
        halt(w, e); job.phase = 'lift'; job.left = KNEEL;
        if (opinion(w, who, e) < -0.35 && w.get(who, 'Health').hp > w.get(who, 'Health').max * 0.15 && lifeStage(w, who) !== 'young') {   // no quiere nada de esa persona
          O.down.no = e; O.down.by = null; O.downNext = tick + 0.2 * TPD; O.nextThink = tick; tally(grid, 'rechazaAyuda'); feel(w, e, 'enojo', `quiso ayudar a ${first(w, who)} y no se dejó`, tick, 300); return 'FAIL';
        }
      }
      if (job.phase === 'lift') {
        facing(w, e, q.x); job.act = 'pat'; job.label = `Se agacha y alza a ${nameOf(w, who)}`; if (!O.down) return 'DONE'; if (--job.left > 0) return 'RUNNING';
        job.act = null; job.to = bedOf(ctx, who); if (job.to == null) return 'FAIL';
        lift(w, e, who, 'lay', tick); job.arms = true; job.phase = 'carry'; tally(grid, 'cargaHerido'); job.label = `Lleva en brazos a ${nameOf(w, who)} ${job.to === homeOf(w, who) ? 'a su casa' : isBed(w, job.to, who) ? 'a la casa de sanación' : 'junto al fuego'}`;
      }
      if (O.borne?.by !== e) return 'DONE';
      if (job.phase === 'carry') {
        if (!w.has(job.to, 'Position')) return 'FAIL';
        const bed = isBed(w, job.to, who); m.haul = SLOW * (lifeStage(w, who) === 'young' ? 1.35 : 1) * (job.haste ? 1.3 : 1); m.run = false;
        if (gap(w, e, job.to) > 2.4 && !(beside(w, e, job.to) && !walking(w, e))) {
          if (walking(w, e)) return 'RUNNING';
          if ((job.way = (job.way ?? 0) + 1) > 4 || !goTo(ctx, e, ...tileOf(w.get(job.to, 'Position')), { adjacent: true, maxNodes: 20000 })) return 'FAIL';
          return 'RUNNING';
        }
        halt(w, e); m.haul = 0; job.phase = 'lay'; job.left = 14; if (bed) { b.inside = true; job.hut = job.to; }   // entran por la puerta (ai/doorway.js)
        return 'RUNNING';
      }
      job.label = `Acuesta a ${nameOf(w, who)}`; if (--job.left > 0) return 'RUNNING';
      const bed = isBed(w, job.to, who); O.down = undefined; O.downNext = tick + 0.3 * TPD; O.mend = { hut: bed ? job.to : null, at: tick }; job.done = true;
      saved(w, e); thanks(ctx, who, e, `llevó en brazos a ${first(w, who)}`); feel(w, who, 'alegria', `${first(w, e)} no l${fem(w, who) ? 'a' : 'o'} dejó tirad${fem(w, who) ? 'a' : 'o'}`, tick, 500);
      const v = ctx.village; if (v) { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${nameOf(w, e)} llevó en brazos a ${nameOf(w, who)}, que estaba malherid${fem(w, who) ? 'a' : 'o'}` }); if (v.log.length > 30) v.log.shift(); }
      tally(grid, 'dejaEnCama'); O.nextThink = tick; if (bed) { O.borne = null; O.inside = true; } else putDown(w, grid, e, tick);
      return 'DONE';
    },
    end(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); m.haul = 0; m.run = false; b.inside = false; job.act = null;
      if (job.arms) putDown(w, grid, e, tick); job.arms = false; b.lifts = undefined;
      const D = job.who != null && w.has(job.who, 'Brain') ? w.get(job.who, 'Brain')?.down : null; if (D?.by === e) D.by = null;
      (b.cooldown ??= {}).CarryHome = tick + (job.done ? 60 : 200);
    },
  },

  Borne: {
    label: 'En brazos',
    start(ctx, e, job) { halt(ctx.w, e); job.near = true; },
    step(ctx, e, job) {
      const { w } = ctx, by = bearerOf(w, e), b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); if (by == null) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(by, 'Position'); job.near = by; p.x = q.x; p.y = q.y; p.face = q.face; m.path.length = 0; m.swim = 0;
      b.inside = !!w.get(by, 'Brain').inside; job.hut = roofOver(w, by); const n = w.get(e, 'Needs'); n.energy = Math.min(1, n.energy + 0.0008);
      job.label = `En brazos de ${nameOf(w, by)}`; return 'RUNNING';
    },
    end(ctx, e) { const { w } = ctx, b = w.get(e, 'Brain'); if (!b.mend) b.inside = false; },
  },

  HurtBed: {
    label: 'Se repone de sus heridas',
    start(ctx, e, job) {
      const { w } = ctx, b = w.get(e, 'Brain'), h = job.hut = b.mend?.hut; job.t = 0; w.get(e, 'Mover').haul = 0;
      if (h == null || beside(w, e, h)) return; job.go = headHome(ctx, e, 1); if (!job.go) { job.hut = null; }
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), H = w.get(e, 'Health'), m = w.get(e, 'Mover'); if (!b.mend || H.hp >= H.max * restOf(w, e)) return 'DONE';
      if (job.go) { m.haul = 0.6; if (walking(w, e) && ++job.t < 900) { job.label = `Malherid${fem(w, e) ? 'a' : 'o'}, llega como puede a su casa`; return 'RUNNING'; } job.go = false; m.haul = 0; }
      if (job.hut != null && !beside(w, e, job.hut)) { job.hut = null; b.inside = false; }   // se quedó sin casa
      if (job.hut != null && !b.inside) b.inside = true;
      b.asleep = true; H.hp = Math.min(H.max, H.hp + H.max / (5 * TPD));      // quieto y abrigado, las heridas cierran antes
      job.label = job.hut != null ? 'En cama, se repone de sus heridas' : `Echad${fem(w, e) ? 'a' : 'o'} junto al fuego, se repone de sus heridas`;
      if (tick % 600 === e % 600) { const p = w.get(e, 'Position'); burst(p.x, p.y - 0.6, 'heal', ctx.rng); }
      return 'RUNNING';
    },
    end(ctx, e, job) { const { w } = ctx, b = w.get(e, 'Brain'); b.asleep = b.inside = false; w.get(e, 'Mover').haul = 0; if (w.get(e, 'Health')?.hp >= (w.get(e, 'Health')?.max ?? 0) * restOf(w, e)) b.mend = undefined; },
  },
};

// Lo que piensa cada uno (ai/human-mind.js).
export function carryThought(w, e) {
  const b = w.get(e, 'Brain'), j = b.job, o = j?.who != null && w.has(j.who, 'Person') ? first(w, j.who) : '';
  switch (j?.type) {
    case 'Downed': return b.down?.by != null ? `Ahí viene ${first(w, b.down.by)}. Aguanto un poco más.` : 'No me dan las piernas. ¿Hay alguien?';
    case 'CarryHome': return j.haste ? `¡No te suelto, ${o}! ¡Agarrate!` : j.arms ? `Pesa, pero no l${fem(w, j.who) ? 'a' : 'o'} pienso dejar acá. Ya falta poco, ${o}.` : `${o} está en el suelo. ¡Allá voy!`;
    case 'Borne': { const by = b.borne && w.has(b.borne.by, 'Person') ? first(w, b.borne.by) : 'alguien'; return b.borne?.how === 'hug' ? `Me agarro fuerte de ${by}.` : `${by} me lleva. Cierro los ojos un rato.`; }
    case 'HurtBed': return 'Me duele todo. Hoy no me levanto.';
  }
  return '';
}

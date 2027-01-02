// Los guardias de un pueblo hermano (del mismo reino) que van a ayudar cuando atacan a otro.
// · El pueblo atacado hace señas: echa paja mojada a la fogata y sube una columna de humo negro. La ven los guardias despiertos de los pueblos hermanos
//   que están a menos de SEEN casillas; al dormido lo tiene que despertar otro que la vio.
// · Cada guardia lo decide: lo valiente que es, si tiene parientes o amigos allá, el camino que hay y cuántos quedarían cuidando lo suyo. Si a su
//   pueblo también lo atacan, no va nadie. Siempre queda uno, salvo que haya uno solo y sea su familia la que está en peligro.
// · Allá pelean como los de ahí (Defend), con el pueblo atacado como si fuera el suyo. Cuando se termina, vuelven.
// · village.smoke: hasta cuándo se ve el humo. village.helpedBy: quiénes vinieron en este ataque.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { findPath } from '../ai/pathfinding.js';
import { AFOOT } from './ford.js';
import { tileOf } from '../ai/senses.js';
import { mindOf } from '../ai/mind.js';
import { invaders } from './invaders.js?v=939';
import { yielded } from './military.js';
import { sameRealm } from './realm.js?v=939';
import { factionOf } from './kingdoms.js';
import { nameOf } from './family.js';
import { fireOf } from './human-needs.js';
import { opinion } from './social.js';

const SEEN = 75, WAIT = 500;
const at = (w, e) => w.get(e, 'Position'), id = v => v.id ?? 0, townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const helping = (w, e) => w.get(e, 'Brain')?.job?.type === 'Succor';

// El humo (desde main.js, para cada pueblo). Solo hace señas el que tiene a quién hacérselas.
export function smokeSystem(w, grid, towns, v, tick) {
  if (!v?.center || tick % 10) return;
  const hit = invaders(w, grid, v, tick).length > 0 && tick - (v.raidedAt ?? -1e9) < 600;   // raidedAt: ya alguien dio la alarma
  if (hit && towns.some(t => t !== v && t.center && sameRealm(t, v))) {
    if (!(v.smoke > tick)) { v.helpedBy = []; log(v, tick, 'Hicieron señas de humo para pedir ayuda a los pueblos hermanos'); }
    v.smoke = tick + 200;
  }
  if (v.smoke > tick) { const [x, y] = fireOf(w, v) ?? v.center; for (let k = 0; k < 2; k++) burst(x, y - 0.4 - k, 'bigsmoke'); }   // sale de la fogata
}

// Cuánto le importa a este guardia la gente de allá.
function bond(w, e, v) {
  const f = w.get(e, 'Family'); let best = 0;
  for (const o of w.query('Person', 'Home', 'Health')) {
    if (townOf(w, o) !== id(v)) continue;
    const g = w.get(o, 'Family'), kin = g?.mother === e || g?.father === e || f?.partner === o || f?.mother === o || f?.father === o || (f?.mother != null && f.mother === g?.mother);
    best = Math.max(best, kin ? 1 : 0.6 * opinion(w, e, o)); if (best >= 1) break;
  }
  return best;
}
// Las ganas de ir (desde ai/utility.js, solo soldados). Se piensa una vez por ataque: queda en brain.succor { town, until, go }.
export function succorScore(ctx, e) {
  const { w, grid, tick, village: me, byId } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), h = w.get(e, 'Health'); if (!byId || !me) return 0;
  const on = b.job?.type === 'Succor';
  if (h.hp < h.max * (on ? 0.35 : 0.7) || n.hunger < 0.2 || (n.thirst ?? 1) < 0.2 || n.energy < 0.15 || yielded(w, e, tick) || (w.get(e, 'Sick')?.severity ?? 0) > 0.2 || invaders(w, grid, me, tick).length) return 0;
  if (on) return 1.6;
  if (b.asleep && !((b.alertUntil ?? 0) > tick)) return 0;
  const p = at(w, e); let far = SEEN, t = null;
  for (const v of byId) if (v && v !== me && v.smoke > tick && v.center && sameRealm(v, me)) { const d = Math.hypot(v.center[0] - p.x, v.center[1] - p.y); if (d < far) { far = d; t = v; } }
  if (!t) return 0;
  if (b.succor?.town === id(t) && tick < b.succor.until) return b.succor.go ? 1.6 : 0;
  const mates = [...w.query('Soldier', 'Brain', 'Home')].filter(o => o !== e && townOf(w, o) === id(me)), stay = mates.filter(o => !helping(w, o) && w.get(o, 'Health').hp > w.get(o, 'Health').max * 0.5).length;
  const m = mindOf(w, e), love = bond(w, e, t), want = 0.3 + 0.55 * m.bold + 0.25 * m.social + 0.6 * love - far / SEEN * 0.45, go = want > 0.5 && (stay > 0 || love >= 1);
  b.succor = { town: id(t), until: tick + WAIT, go };
  for (const o of mates) { const ob = w.get(o, 'Brain'); if (Math.hypot(at(w, o).x - p.x, at(w, o).y - p.y) < 12) ob.alertUntil = Math.max(ob.alertUntil ?? 0, tick + 60); }   // «¡humo en lo de los nuestros!»: despierta a los de al lado
  return go ? 1.6 : 0;
}

// defend: la tarea Defend de siempre (ai/jobs/villager-jobs.js), que acá se hace en el otro pueblo.
export const SUCCOR_JOBS = defend => ({
  Succor: {
    label: 'Yendo a ayudar a un pueblo hermano',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), t = ctx.byId?.[b.succor?.town]; job.ok = false; job.t = 0; if (!t?.center) return;
      const [a, c] = tileOf(at(w, e)), path = findPath(grid, a, c, Math.round(t.center[0]), Math.round(t.center[1]), { adjacent: true, gates: true, wade: AFOOT, maxNodes: 14000 });
      if (!path) { b.succor.go = false; b.succor.until = tick + TPD / 2; return; }                 // no hay por dónde llegar a pie
      job.town = id(t); job.ok = true; job.next = 0; w.get(e, 'Mover').path = path; w.get(e, 'Mover').run = true;
      job.label = `Corre a ayudar a ${factionOf(t).name}: vio el humo`;
      if (!(tick - b.smokeSeen < TPD / 2)) log(ctx.village, tick, `${nameOf(w, e)} vio humo en ${factionOf(t).name} y salió a ayudar`);
      b.smokeSeen = tick;
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, t = ctx.byId?.[job.town], M = w.get(e, 'Mover'), there = { ...ctx, village: t };
      if (!job.ok || !t || ++job.t > 3000) return 'FAIL';
      job.act = false;
      const L = invaders(w, grid, t, tick), p = at(w, e), near = Math.hypot(p.x - t.center[0], p.y - t.center[1]);
      if (job.sub) {
        const r = defend.step(there, e, job.sub); job.act = job.sub.act; job.label = job.sub.label ?? job.label;
        if (r === 'RUNNING') return 'RUNNING';
        defend.end?.(there, e, job.sub); job.sub = null; job.rest = tick + 30;
        const h = w.get(e, 'Health'); if (h.hp < h.max * 0.35 || yielded(w, e, tick)) return 'DONE';
      }
      if (L.length && tick >= (job.rest ?? 0) && L.some(x => Math.hypot(at(w, x).x - p.x, at(w, x).y - p.y) < 14)) {
        const list = t.helpedBy ??= []; if (!list.includes(e)) { list.push(e); (grid.eth ??= {}).guardiaHermano = (grid.eth.guardiaHermano ?? 0) + 1; if (list.length === 1) log(t, tick, `Llegó ayuda de ${factionOf(ctx.village).name}: ${nameOf(w, e)}`); }
        job.sub = { type: 'Defend' }; defend.start(there, e, job.sub); return 'RUNNING';
      }
      if (M.path.length) { M.run = true; if (L.length || t.smoke > tick || near > 14) return L.length || t.smoke > tick ? 'RUNNING' : 'DONE'; }   // si por el camino se apaga el humo, ya pasó
      M.run = false; job.label = L.length ? 'Busca a los atacantes' : `Se queda un rato cuidando ${factionOf(t).name}`;
      if (L.length) { const x = at(w, L[0]), [a, c] = tileOf(p); if (tick >= job.next) { job.next = tick + 60; M.path = findPath(grid, a, c, ...tileOf(x), { adjacent: true, gates: true, maxNodes: 6000 }) ?? []; } job.quiet = 0; return 'RUNNING'; }
      return (job.quiet = (job.quiet ?? 0) + 1) > 250 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), t = ctx.byId?.[job.town];
      if (job.sub) defend.end?.({ ...ctx, village: t }, e, job.sub);
      w.get(e, 'Mover').run = false; b.swing = null; if (!b.succor) return;
      const h = w.get(e, 'Health'); if (h.hp > h.max * 0.7 && job.t < 3000) b.succor = null; else { b.succor.go = false; b.succor.until = tick + WAIT; }   // entero, si vuelven a atacar lo piensa de nuevo
    },
  },
});

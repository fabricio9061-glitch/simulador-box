// Abrir la mina de carbón y trabajar en ella (world/coal-mine.js).
// Abrirla: llevan madera del almacén para los puntales y cavan la entrada; sin puntales no se avanza. Después entran con el pico,
// adentro no se los ve, y salen cargados. Lo que sacan lo llevan al almacén como cualquier otra cosa (Haul).
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { burst } from '../../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { practice, pace } from '../../world/skills.js';
import { nameOf } from '../../world/family.js';
import { goForTool, toolStep } from './tool-trip.js?v=874';
import { takeTool, toolSpeed, wearTool } from '../../world/workshops.js?v=874';
import { MINE_WOOD, COAL_LOAD, mineOf, mineById, mineNote, digCoal, isOpen, clearFront } from '../../world/coal-mine.js';

const DIG = 900, LOAD = 110, SHIFT = 3;                      // trabajo de abrirla (pasos de uno solo); lo que lleva cada carga; cargas por vez
const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, { gates: true, maxNodes: 9000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const room = inv => Math.max(0, (inv.cap ?? 8) - total(inv));
const speed = (ctx, e) => pace(ctx.w, e, 'mine') * toolSpeed(ctx.w, e, 'pick');
function wearPick(ctx, e) { wearTool(ctx.w, e, 'pick'); }
const out = (ctx, e, m) => { const b = ctx.w.get(e, 'Brain'), p = ctx.w.get(e, 'Position'); if (!b.inside) return; b.inside = false; p.x = m.x + 0.5; p.y = m.y + 1.2; p.dir = 'down'; };
const toMouth = (ctx, e, job, m) => { job.phase = 'go'; job.tile = m.y * ctx.grid.w + m.x; return goTo(ctx, e, m.x, m.y + 1); };

export const COAL_JOBS = {
  MineCoal: {
    label: 'Yendo a la mina de carbón',
    start(ctx, e, job) {
      const { w, grid, village } = ctx, m = mineOf(grid, village), inv = w.get(e, 'Inventory'), st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null;
      job.ok = false; if (!m || !inv) return;
      job.mine = m.id;
      if (m.prog < 1 && m.wood < MINE_WOOD && countOf(inv, 'wood') < 1 && countOf(store, 'wood') > 0 && room(inv) > 0) {
        job.phase = 'wood'; job.label = 'Buscando madera para los puntales de la mina';
        job.ok = goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true });
      } else if (!goForTool(ctx, e, job, 'pick', m.y * grid.w + m.x)) job.ok = toMouth(ctx, e, job, m);
      if (!job.ok) (w.get(e, 'Brain').cooldown ??= {}).MineCoal = ctx.tick + 600;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village } = ctx, m = mineById(grid, job.mine), inv = w.get(e, 'Inventory');
      if (!job.ok || !m || m.closed) return 'FAIL';
      if (job.phase === 'tool') {
        const r = toolStep(ctx, e, job); if (r !== 'READY') return r;
        job.label = this.label;
        return toMouth(ctx, e, job, m) ? 'RUNNING' : 'FAIL';
      }
      if (walking(ctx, e)) return 'RUNNING';
      if (job.phase === 'wood') {
        const st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null, n = store ? take(store, 'wood', Math.min(room(inv), Math.ceil(MINE_WOOD - m.wood))) : 0;
        if (!n) return 'FAIL';
        put(inv, 'wood', n); takeTool(w, e, store, 'pick', village);         // ya está en el almacén: de paso, el pico
        job.label = 'Llevando puntales a la mina';
        return toMouth(ctx, e, job, m) ? 'RUNNING' : 'FAIL';
      }
      const p = w.get(e, 'Position');
      if (Math.hypot(p.x - m.x - 0.5, p.y - m.y - 1) > 1.8) return 'FAIL';
      if (job.phase === 'go') {
        if (!m.prog && clearFront(grid, m, tick)) burst(m.x + 0.5, m.y + 1.4, 'wood', rng);
        if (m.prog < 1) { m.wood += take(inv, 'wood', Math.min(countOf(inv, 'wood'), Math.ceil(MINE_WOOD - m.wood))); job.phase = 'dig'; job.t = 0; }
        else { job.phase = 'in'; job.t = 0; }
      }
      if (job.phase === 'dig') {
        if (m.prog >= 1) { job.phase = 'in'; job.t = 0; return 'RUNNING'; }
        if (m.prog >= m.wood / MINE_WOOD) return job.t ? 'DONE' : 'FAIL';      // faltan puntales: sin eso se viene abajo
        p.dir = 'up'; job.label = `Abre la boca de la mina (${Math.floor(m.prog * 100)}%)`;
        m.prog = Math.min(1, m.prog + 1 / (DIG * speed(ctx, e)));
        if (++job.t % 24 === 0) burst(m.x + 0.5 + (rng() - 0.5) * 0.6, m.y + 0.8, 'stone', rng);
        if (job.t % 120 === 0) { practice(ctx, e, 'mine', 0.02); wearPick(ctx, e); }
        if (m.prog >= 1) {
          const again = !!m.fell; m.fell = null; if (again) (ctx.grid.eth ??= {}).minaApuntalada = (ctx.grid.eth.minaApuntalada ?? 0) + 1; mineNote(m, tick, `${nameOf(w, e)} terminó de ${again ? 'apuntalarla' : 'abrirla'}`);
          (village.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: again ? `Apuntalaron otra vez la mina ${m.name}: ya se puede entrar` : `Terminaron de abrir la mina ${m.name}: ya se puede sacar carbón` });
          return 'DONE';
        }
        return job.t > 500 ? 'DONE' : 'RUNNING';
      }
      if (job.phase === 'in') {                                                // los últimos pasos, hasta que se lo traga la oscuridad
        p.dir = 'up'; p.x += Math.max(-0.05, Math.min(0.05, m.x + 0.5 - p.x)); p.y -= 0.04;
        job.label = 'Entrando a la mina';
        if (p.y > m.y + 0.6) return 'RUNNING';
        w.get(e, 'Brain').inside = true; job.phase = 'work'; job.loads = 0; job.left = Math.round(LOAD * speed(ctx, e));
      }
      job.label = 'Sacando carbón adentro de la mina';
      if (--job.left > 0) return 'RUNNING';
      const got = room(inv) >= COAL_LOAD && isOpen(m) && digCoal(grid, m);
      if (got) { put(inv, 'coal', COAL_LOAD); practice(ctx, e, 'mine'); wearPick(ctx, e); job.loads++; }
      if (got && job.loads < SHIFT && room(inv) >= COAL_LOAD) { job.left = Math.round(LOAD * speed(ctx, e)); return 'RUNNING'; }
      out(ctx, e, m); burst(m.x + 0.5, m.y + 1, 'dust', rng);
      return job.loads ? 'DONE' : 'FAIL';
    },
    end(ctx, e, job) { const m = mineById(ctx.grid, job.mine); if (m) out(ctx, e, m); else ctx.w.get(e, 'Brain').inside = false; },
  },
};
// Lo que piensa (desde ai/human-mind.js).
export function coalThought(w, e) {
  const j = w.get(e, 'Brain').job;
  if (j?.type !== 'MineCoal') return '';
  if (j.phase === 'wood' || (j.phase === 'go' && countOf(w.get(e, 'Inventory'), 'wood'))) return 'Sin buenos puntales, esa montaña se nos viene encima.';
  if (j.phase === 'dig') return 'La piedra está dura, pero la veta negra va para adentro.';
  if (j.phase === 'work') return 'Acá adentro no se ve ni el pico. Una carga más y salgo.';
  return 'Con ese carbón la fragua va a rendir el doble.';
}

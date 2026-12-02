import { canPile } from './stockpile.js';
import { TICKS_PER_DAY } from '../core/time.js';

// Monumento a los caídos: donde un animal mata a un aldeano, la aldea levanta una lápida con su nombre.
// Sus familiares de duelo van a llorarlo ahí.
const ARTICLE = { lobo: 'un lobo', oso: 'un oso', zorro: 'un zorro' };
export const killedBy = cause => ARTICLE[cause] ?? null;

// deathSystem anota aquí a cada aldeano muerto por un animal; memorialSystem levanta la lápida.
export function noteFallen(w, e, cause, tick) {
  const p = w.get(e, 'Position'), who = w.get(e, 'Person');
  if (!p || !who || !killedBy(cause)) return;
  (w.fallen ??= []).push({ name: who.name, cause, day: Math.floor(tick / TICKS_PER_DAY) + 1, x: Math.floor(p.x), y: Math.floor(p.y) });
}

export function memorialSystem(w, grid, village, tick) {
  if (!w.fallen?.length || !village) return;
  for (const f of w.fallen.splice(0)) {
    let at = null;
    for (let r = 0; r < 8 && !at; r++) for (let dy = -r; dy <= r && !at; dy++) for (let dx = -r; dx <= r && !at; dx++)
      if (Math.max(Math.abs(dx), Math.abs(dy)) === r && canPile(grid, f.x + dx, f.y + dy)) at = [f.x + dx, f.y + dy];
    if (!at) continue;
    const m = w.create();
    w.add(m, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
    w.add(m, 'Structure', { kind: 'memorial', name: `Memorial de ${f.name}`, of: f.name, cause: f.cause, day: f.day, owners: [], beds: 0 });
    grid.blocked[at[1] * grid.w + at[0]] = 1;
    (village.log ??= []).push({ day: f.day, text: `Levantaron un memorial a ${f.name}, muerto por ${killedBy(f.cause)}` });
  }
}

export function memorialOf(w, name) {
  for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (s.kind === 'memorial' && s.of === name) return e; }
  return null;
}

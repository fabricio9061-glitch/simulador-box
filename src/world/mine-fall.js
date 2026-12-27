// La mina de carbón que se viene abajo por una explosión o un terremoto. Si el pozo se abre justo en la boca, se pierde entera y el pueblo
// tiene que buscar otra ladera; si fue al lado, se caen los puntales y hay que apuntalarla y cavar de nuevo lo que se tapó (la retoma
// cualquiera, como cuando la abrían: MineCoal en ai/jobs/coal-jobs.js). El carbón de adentro sigue ahí. Los que estaban trabajando
// salen como pueden. (El daño de una bomba a los de adentro lo pone bombs.js; el del terremoto, hurt.)
import { burst } from '../core/fx.js';
import { MINE_WOOD, minersOf, mineNote } from './coal-mine.js';

// k: con cuánta fuerza llega (0 a 1). why: 'la bomba', 'el terremoto'...
export function mineFall(w, grid, m, k, tick, why, { gone = false, hurt = 0, onHurt = null } = {}) {
  if (!m || (!gone && (k < 0.25 || m.prog <= 0))) return null;
  for (const e of minersOf(w, m)) {
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), H = w.get(e, 'Health');
    if (b.inside) { b.inside = false; p.x = m.x + 0.5; p.y = m.y + 1.2; if (hurt && H) { H.hp -= H.max * hurt; H.cause = 'terremoto'; onHurt?.(); } }
    b.job = null; b.nextThink = tick; w.get(e, 'Mover').path = [];
  }
  for (let n = 0; n < 4; n++) burst(m.x + Math.random(), m.y + 0.6 + Math.random() * 0.4, n % 2 ? 'dust' : 'stone');
  if (gone) { grid.coalMines.splice(grid.coalMines.indexOf(m), 1); return `${cap(why)} hundió la mina ${m.name}: no quedó ni la entrada`; }
  if (m.closed) return null;                                                // clausurada: no hay nada que apuntalar
  const was = m.prog;
  m.prog = Math.max(0.04, Math.min(m.prog, 1) - k); m.wood = Math.min(MINE_WOOD - 1, Math.floor(m.prog * MINE_WOOD)); m.since = tick; m.fell = tick;
  mineNote(m, tick, `${cap(why)} tiró los puntales`);
  return was >= 1 ? `${cap(why)} derrumbó la entrada de la mina ${m.name}: hay que apuntalarla de nuevo` : null;
}
const cap = s => s[0].toUpperCase() + s.slice(1);

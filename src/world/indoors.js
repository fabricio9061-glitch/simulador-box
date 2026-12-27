// Bajo qué techo está cada uno. El que entró a un edificio (`Brain.inside`: durmiendo, enfermo, refugiado, calentándose, en la taberna, una mascota) no se
// dibuja ni se toca aunque esté elegido: se marca el edificio, y desde su ficha se llega a él. Su Position sigue siendo la de la puerta.
// Una tarea nueva que meta a alguien adentro tiene que dejar en el job cuál es: `hut`, `bed` o `tav`.
import { mineById } from './coal-mine.js';

const ok = (w, h) => h != null && w.has(h, 'Structure') && w.has(h, 'Position');
// El edificio donde está metido, o null (está afuera, en la mina, o el edificio ya no existe: entonces se lo tiene que ver).
export function roofOver(w, e) {
  const b = e != null && w.has(e, 'Brain') ? w.get(e, 'Brain') : null; if (!b?.inside || w.has(e, 'Carcass')) return null;
  const j = b.job, h = j?.tav ?? j?.bed ?? j?.hut ?? w.get(e, 'Home')?.hut;
  return ok(w, h) ? h : null;
}
// La mina donde está trabajando, o null.
export function mineOver(w, grid, e) {
  const b = e != null && w.has(e, 'Brain') ? w.get(e, 'Brain') : null;
  return b?.inside && b.job?.type === 'MineCoal' && grid ? mineById(grid, b.job.mine) : null;
}
// ¿No se lo ve porque está adentro de algo?
export const indoors = (w, grid, e) => roofOver(w, e) != null || mineOver(w, grid, e) != null;
// Quiénes están ahora adentro de este edificio.
export const guestsOf = (w, h) => [...w.query('Brain', 'Position')].filter(e => roofOver(w, e) === h);

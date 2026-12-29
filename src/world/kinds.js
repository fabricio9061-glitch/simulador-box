// Los de una misma especie, a mano. Cada criatura chica pregunta todo el tiempo por los suyos (¿tengo crías?, ¿quién duerme al lado?, ¿hay una foca cerca?) y para eso
// revisaba a las mil de la isla una por una. Acá están separadas por especie, en el mismo orden en que nacieron: la respuesta es la misma y se mira solo a esas.
// Se pone al día sola: si llegaron nuevas las suma, y si alguna salió del mundo (critter-view.js hace una lista nueva) se rearma.
// Es solo para mirar: no la cambies. Las que ya se fueron en este paso siguen estando: igual que antes, hay que preguntar `!c.gone`.
// La única que cambia de especie es el renacuajo que se hace rana: ahí se avisa con newKind().
const NONE = Object.freeze([]);
let of = null, n = 0, by = new Map();
export function kindIn(list, k) {
  if (!list) return NONE;
  if (list !== of || list.length < n) { of = list; n = 0; by = new Map(); }
  for (; n < list.length; n++) { const c = list[n], l = by.get(c.k); if (l) l.push(c); else by.set(c.k, [c]); }
  return by.get(k) ?? NONE;
}
export const onesOf = (grid, k) => kindIn(grid.critters, k);
export const newKind = () => { of = null; };

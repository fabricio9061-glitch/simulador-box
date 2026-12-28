// El nombre que pone quien juega: a los de una pelea (ui/arena-menu.js) y a los aldeanos, desde su ficha.
export const NAME = 20;                                                    // letras, como mucho
// Sin los signos que en la página significan otra cosa, así se puede escribir en cualquier lado.
export const tidyName = v => String(v ?? '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME).trim();
// Le cambia el nombre a una persona. own: se lo puso quien juega, y por eso se ve en el mapa. Vacío: queda como estaba.
// Todos la conocen por quién es y no por el nombre, así que las amistades y la familia siguen igual; lo ya escrito en el Historial, también.
export function renamePerson(w, e, text) {
  const P = w.get(e, 'Person'), name = tidyName(text); if (!P || !name || name === P.name) return false;
  P.name = name; P.own = true;
  for (const o of w.query('Pet')) { const pet = w.get(o, 'Pet'); if (pet.by === e) pet.byName = name.split(' ')[0]; }
  return true;
}
export const ownNames = w => [...w.query('Person')].map(e => w.get(e, 'Person')).filter(p => p.own).map(p => p.name);

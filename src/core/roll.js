// La lista de los que tienen lugar y especie, lista para recorrer: [entidad, su Position, entidad, su Position...]. Cada animal mira a todos
// los demás varias veces por segundo; buscarlos uno por uno en el ECS era lo más caro de un mundo lleno. Se rearma sola apenas alguien
// nace, muere o cambia. Los lugares son los de verdad, no copias: siempre están al día. Es solo para mirar: no la cambies.
const books = new WeakMap();
function watch(store, book) {                                            // avisa cuando entra o sale alguien
  const { set, delete: del } = store;
  store.set = function (k, v) { book.stale = true; return set.call(this, k, v); };
  store.delete = function (k) { book.stale = true; return del.call(this, k); };
}
export function roll(w) {
  const P = w.stores.get('Position'), S = w.stores.get('Species');
  if (!P || !S) return [];
  let b = books.get(w);
  if (!b || b.P !== P || b.S !== S) { books.set(w, b = { P, S, stale: true, list: [] }); watch(P, b); watch(S, b); }
  if (b.stale) { b.stale = false; b.list = []; for (const e of w.query('Position', 'Species')) b.list.push(e, P.get(e)); }   // una lista nueva: quien estaba recorriendo la vieja termina con ella
  return b.list;
}

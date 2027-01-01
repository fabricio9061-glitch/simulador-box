// Inventario simple: { items: { berries: 3 }, cap }. cap = Infinity para almacenes.
export const countOf = (inv, item) => inv?.items[item] ?? 0;
// Las monedas no ocupan lugar: con el almacén lleno, las nuevas no entraban y se perdían (v838 a v848).
export const total = inv => Object.values(inv.items).reduce((a, b) => a + b, 0) - (inv.items.coin ?? 0);
export function put(inv, item, n) {
  const room = inv.cap - total(inv), k = item === 'coin' ? n : Math.max(0, Math.min(n, room));
  inv.items[item] = countOf(inv, item) + k;
  return k;
}
export function take(inv, item, n) {
  const k = Math.min(n, countOf(inv, item));
  if (!(k > 0)) return 0;   // con una gavilla en brazos el lugar libre puede ser negativo
  inv.items[item] = countOf(inv, item) - k;
  return k;
}

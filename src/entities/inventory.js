// Inventario simple: { items: { berries: 3 }, cap }. cap = Infinity para almacenes.
export const countOf = (inv, item) => inv?.items[item] ?? 0;
export const total = inv => Object.values(inv.items).reduce((a, b) => a + b, 0);
export function put(inv, item, n) {
  const room = inv.cap - total(inv), k = Math.max(0, Math.min(n, room));
  inv.items[item] = countOf(inv, item) + k;
  return k;
}
export function take(inv, item, n) {
  const k = Math.min(n, countOf(inv, item));
  inv.items[item] = countOf(inv, item) - k;
  return k;
}

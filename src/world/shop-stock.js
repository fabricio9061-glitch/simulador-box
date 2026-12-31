// Todo lo que hay en un pueblo, para saber si algo falta o sobra: lo del almacén, lo del puesto del pueblo y lo que está a la vista en las tiendas (world/shops.js).
export function stockIn(w, v) {
  const all = { ...(v.storage != null ? w.get(v.storage, 'Inventory')?.items : null) };
  for (const t of [v.stall, ...(v.shops ?? [])]) if (t != null && w.has(t, 'Structure')) for (const [k, n] of Object.entries(w.get(t, 'Inventory')?.items ?? {})) all[k] = (all[k] ?? 0) + n;
  return all;
}

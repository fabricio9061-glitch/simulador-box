// ECS ligero: la entidad es un número, los componentes son datos, los sistemas son funciones.
export class World {
  nextId = 1;
  stores = new Map();                       // nombre -> Map(id -> datos)

  create() { return this.nextId++; }
  add(id, name, data) {
    if (!this.stores.has(name)) this.stores.set(name, new Map());
    this.stores.get(name).set(id, data);
    return data;
  }
  get(id, name) { return this.stores.get(name)?.get(id); }
  has(id, name) { return this.stores.get(name)?.has(id) ?? false; }
  remove(id, name) { this.stores.get(name)?.delete(id); }
  destroy(id) { for (const s of this.stores.values()) s.delete(id); }

  // Entidades que tienen todos los componentes pedidos. Recorre la lista más corta de las pedidas: hay miles de insectos y
  // krill con salud y hambre, pero sin especie de animal grande, y no hace falta mirarlos uno por uno.
  *query(...names) {
    const n = names.length, S = this.stores;
    let a = S.get(names[0]);
    if (!a) return;
    if (n === 1) { yield* a.keys(); return; }
    let b = S.get(names[1]), c = n > 2 ? S.get(names[2]) : null;
    if (!b || (n > 2 && !c)) return;
    if (n === 4) {
      const d = S.get(names[3]); if (!d) return;
      for (const id of a.keys()) if (b.has(id) && c.has(id) && d.has(id)) yield id;
      return;
    }
    if (n > 3) { const rest = names.slice(1).map(k => S.get(k)); if (rest.some(m => !m)) return; for (const id of a.keys()) if (rest.every(m => m.has(id))) yield id; return; }
    if (b.size < a.size) [a, b] = [b, a];
    if (c && c.size < a.size) [a, c] = [c, a];
    if (c) { for (const id of a.keys()) if (b.has(id) && c.has(id)) yield id; } else for (const id of a.keys()) if (b.has(id)) yield id;
  }
}

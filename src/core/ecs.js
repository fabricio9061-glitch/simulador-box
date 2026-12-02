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

  // Entidades que tienen todos los componentes pedidos.
  *query(...names) {
    const [first, ...rest] = names.map(n => this.stores.get(n) ?? new Map());
    for (const id of first.keys()) if (rest.every(s => s.has(id))) yield id;
  }
}

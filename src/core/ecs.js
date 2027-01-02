// ECS ligero: la entidad es un número, los componentes son datos, los sistemas son funciones.

// Una lista de componentes: un Map (el orden es el de siempre) que además tiene cada dato en una fila por número de entidad. Los seres se preguntan cosas
// decenas de miles de veces por paso, y leer un lugar de una fila cuesta bastante menos que buscar en un Map.
const { get: mapGet, has: mapHas, set: mapSet, delete: mapDelete, clear: mapClear } = Map.prototype;
export class Store extends Map {
  row = new Array(1024); hollow = false;                                  // hollow: alguna vez se guardó un undefined, y ahí la fila sola no alcanza para saber si está
  constructor(rows) { super(); if (rows) for (const [id, v] of rows) this.set(id, v); }
  get(id) { return typeof id === 'number' ? this.row[id] : mapGet.call(this, id); }
  has(id) { return typeof id === 'number' ? this.row[id] !== undefined || (this.hollow && mapHas.call(this, id)) : mapHas.call(this, id); }
  set(id, v) {
    if (typeof id === 'number') {
      if (id >= this.row.length) { const old = this.row, row = this.row = new Array(id * 2); for (let i = 0; i < old.length; i++) if (old[i] !== undefined) row[i] = old[i]; }
      this.row[id] = v; if (v === undefined) this.hollow = true;
    }
    return mapSet.call(this, id, v);
  }
  delete(id) { if (typeof id === 'number' && id < this.row.length) this.row[id] = undefined; return mapDelete.call(this, id); }
  clear() { this.row = new Array(1024); mapClear.call(this); }
}
export class World {
  nextId = 1;
  stores = new Map();                       // nombre -> Map(id -> datos)

  create() { return this.nextId++; }
  add(id, name, data) {
    if (!this.stores.has(name)) this.stores.set(name, new Store());
    this.stores.get(name).set(id, data);
    return data;
  }
  get(id, name) { return this.stores.get(name)?.get(id); }
  has(id, name) { return this.stores.get(name)?.has(id) ?? false; }
  remove(id, name) { this.stores.get(name)?.delete(id); }
  destroy(id) { for (const s of this.stores.values()) s.delete(id); }

  // Entidades que tienen todos los componentes pedidos. Recorre la lista más corta de las pedidas: hay miles de insectos y
  // krill con salud y hambre, pero sin especie de animal grande, y no hace falta mirarlos uno por uno.
  // Lo que devuelve se recorre una sola vez, con for...of o [...].
  query(...names) {
    const S = this.stores, lists = [];
    for (let i = 0; i < names.length; i++) { const m = S.get(names[i]); if (!m) return NONE.values(); lists.push(m); }
    if (lists.length === 1) return lists[0].keys();
    if (lists.length < 4) for (let i = 1; i < lists.length; i++) if (lists[i].size < lists[0].size) { const m = lists[0]; lists[0] = lists[i]; lists[i] = m; }
    return new Found(lists[0].keys(), lists[1], lists[2], lists[3], lists.length > 4 ? lists.slice(4) : null);
  }
}
// El mundo visto por un pueblo: query() solo devuelve a su gente; lo demás es lo mismo. (Colgarlo del mundo con Object.create hacía más lento a todo el juego: v938.)
export class TownView extends World {
  constructor(w, vid) { super(); this.stores = w.stores; this.real = w; this.vid = vid; }
  create() { return this.real.create(); }
  *query(...names) {
    const H = this.stores.get('Home'), { vid } = this;
    for (const e of this.real.query(...names)) { const h = H?.get(e); if (!h || (h.village ?? 0) === vid) yield e; }
  }
}
const NONE = [];
// Los que están en todas las listas, de a uno. (Era un generador: volver a entrar en él por cada ser costaba más que buscarlo.)
class Found {
  constructor(it, b, c, d, rest) { this.it = it; this.b = b; this.c = c; this.d = d; this.rest = rest; }
  [Symbol.iterator]() { return this; }
  next() {
    const { it, b, c, d, rest } = this;
    for (;;) {
      const r = it.next(); if (r.done) return r;
      const id = r.value;
      if (b.has(id) && (!c || c.has(id)) && (!d || d.has(id)) && (!rest || rest.every(m => m.has(id)))) return r;
    }
  }
}

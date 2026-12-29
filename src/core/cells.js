// Quién está en cada casilla, para encontrar a los vecinos. Es como un Map de casilla → lista, pero cada pregunta es leer un lugar de una fila: los que miran
// alrededor preguntan por decenas de casillas, casi todas vacías. Cada sistema tiene la suya y la vacía al empezar (clear); no se guarda en la partida.
export class Cells {
  #rows = []; #used = []; #far = new Map();                               // far: las casillas de afuera del mapa
  get size() { return this.#used.length + this.#far.size; }
  clear(n) { if (this.#rows.length !== n) this.#rows = new Array(n).fill(undefined); else for (const k of this.#used) this.#rows[k] = undefined; this.#used.length = 0; this.#far.clear(); }
  add(k, o) {
    const l = this.get(k); if (l) { l.push(o); return; }
    if (k >= 0 && k < this.#rows.length) { this.#rows[k] = [o]; this.#used.push(k); } else this.#far.set(k, [o]);
  }
  get(k) { return k >= 0 && k < this.#rows.length ? this.#rows[k] : this.#far.get(k); }
}

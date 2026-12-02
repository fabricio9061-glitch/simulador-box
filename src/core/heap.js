// Cola de prioridad mínima (montículo binario) de pares (valor, prioridad).
export class MinHeap {
  #v = []; #p = [];
  get size() { return this.#v.length; }
  clear() { this.#v.length = 0; this.#p.length = 0; }
  push(value, prio) {
    const v = this.#v, p = this.#p;
    let i = v.length; v.push(value); p.push(prio);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (p[up] <= prio) break;
      v[i] = v[up]; p[i] = p[up]; i = up;
    }
    v[i] = value; p[i] = prio;
  }
  pop() {
    const v = this.#v, p = this.#p, top = v[0];
    const lv = v.pop(), lp = p.pop();
    if (v.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mp = lp;
        if (l < v.length && p[l] < mp) { m = l; mp = p[l]; }
        if (r < v.length && p[r] < mp) { m = r; mp = p[r]; }
        if (m === i) break;
        v[i] = v[m]; p[i] = p[m]; i = m;
      }
      v[i] = lv; p[i] = lp;
    }
    return top;
  }
}

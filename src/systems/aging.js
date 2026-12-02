// Suma edad; al pasar su máximo el animal muere de vejez.
export function agingSystem(w) {
  for (const e of w.query('Age', 'Health')) {
    const a = w.get(e, 'Age');
    if (++a.ticks > a.max) { const h = w.get(e, 'Health'); h.hp = 0; h.cause = 'vejez'; }
  }
}

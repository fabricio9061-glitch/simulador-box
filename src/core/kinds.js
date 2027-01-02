// Los grandes de una especie (o de varias), sin recorrer a todos. Es lo mismo que w.query('Species', ...) quedándose con los de esa especie: los mismos y en
// el mismo orden. Muchas especies buscaban a los suyos cada paso entre todos los animales del mundo, aunque en la isla no hubiera ninguno (v941).
// Solo se guarda quién es de cada especie, y se rehace apenas entra, sale o cambia alguien de las listas de las que salió; lo demás (si vive, dónde está) se mira en el momento.
const marks = new WeakMap();                                              // lista del mundo -> { n: cuántas veces cambió, kept: lo guardado }
function mark(S) {
  let M = marks.get(S); if (M) return M;
  marks.set(S, M = { n: 0, kept: new Map() }); const { set, delete: del, clear } = S;
  S.set = function (k, v) { if (this.get(k) !== v) M.n++; return set.call(this, k, v); };
  S.delete = function (k) { const had = del.call(this, k); if (had) M.n++; return had; };
  S.clear = function () { M.n++; return clear.call(this); };
  return M;
}
// Al que le cambian la especie sin sacarlo de la lista (world/mutagen.js) hay que avisarlo.
export const kindChanged = w => { const S = w.stores.get('Species'); if (S) mark(S).n++; };
// key: el nombre de la pregunta (dos preguntas distintas llevan claves distintas); want(especie): si interesa. more: qué más tienen que tener.
export function kinds(w, key, want, ...more) {
  const S = w.stores.get('Species'), out = []; if (!S) return out;
  const all = more.map(n => w.stores.get(n)); if (all.includes(undefined)) return out;
  if (w.real) { for (const e of w.query('Species', ...more)) if (want(S.get(e).id)) out.push(e); return out; }   // un pueblo solo ve a su gente
  let base = S; if (all.length < 3) for (const m of all) if (m.size < base.size) base = m;   // el orden sale de la misma lista que elige query() (core/ecs.js)
  const M = mark(base), N = mark(S); let K = M.kept.get(key);
  if (!K || K.a !== M.n || K.b !== N.n) { K = { a: M.n, b: N.n, L: [] }; for (const e of base.keys()) { const s = S.get(e); if (s && want(s.id)) K.L.push(e); } M.kept.set(key, K); }
  const L = K.L;
  for (let i = 0; i < L.length; i++) { let ok = true; for (let k = 0; k < all.length && ok; k++) ok = all[k].has(L[i]); if (ok) out.push(L[i]); }
  return out;
}

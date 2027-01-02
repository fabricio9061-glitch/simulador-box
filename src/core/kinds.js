// Los grandes de una especie (o de varias), sin recorrer a todos. Es lo mismo que w.query('Species', ...) quedándose con los de esa especie: los mismos y en
// el mismo orden. Muchas especies buscaban a los suyos cada paso entre todos los animales del mundo, aunque en la isla no hubiera ninguno (v941).
// Solo se guarda quién es de cada especie, y se olvida apenas entra, sale o cambia alguien de la lista de especies; lo demás (si vive, dónde está) se mira en el momento.
const shelves = new WeakMap();                                            // lista de especies -> Map(pregunta -> números de entidad)
function shelf(S) {
  let m = shelves.get(S); if (m) return m;
  shelves.set(S, m = new Map()); const { set, delete: del, clear } = S;
  S.set = function (k, v) { if (this.get(k) !== v) m.clear(); return set.call(this, k, v); };
  S.delete = function (k) { const had = del.call(this, k); if (had) m.clear(); return had; };
  S.clear = function () { m.clear(); return clear.call(this); };
  return m;
}
// Al que le cambian la especie sin sacarlo de la lista (world/mutagen.js) hay que avisarlo.
export const kindChanged = w => { const S = w.stores.get('Species'); if (S) shelves.get(S)?.clear(); };
// key: el nombre de la pregunta (dos preguntas distintas llevan claves distintas); want(especie): si interesa. with_: qué más tienen que tener.
export function kinds(w, key, want, ...with_) {
  const S = w.stores.get('Species'), out = []; if (!S) return out;
  const all = with_.map(n => w.stores.get(n)); if (all.includes(undefined)) return out;
  if (w.real || (all.length < 3 && all.some(m => m.size < S.size))) { for (const e of w.query('Species', ...with_)) if (want(S.get(e).id)) out.push(e); return out; }   // ahí query() recorre en otro orden
  const m = shelf(S); let L = m.get(key);
  if (!L) { L = []; for (const [e, s] of S) if (want(s.id)) L.push(e); m.set(key, L); }
  for (let i = 0; i < L.length; i++) { let ok = true; for (let k = 0; k < all.length && ok; k++) ok = all[k].has(L[i]); if (ok) out.push(L[i]); }
  return out;
}

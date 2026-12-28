// De qué manada es cada león. Va aparte y sin importar nada: lo miran la caza en grupo, la comida, el olor y la pareja (ai/herd.js,
// ai/spoils.js, ai/smell.js). La manada se anota en la mente de cada uno (Brain.eth.pride) y la cría es de la de su madre. Cómo se arma,
// se gana y se pierde está en ai/lions.js.
export const prideOf = (w, e) => w.get(e, 'Brain')?.eth?.pride ?? null;
// Los de su manada; y los machos sin manada que andan juntos.
export const samePride = (w, a, b) => {
  const A = w.get(a, 'Brain')?.eth, B = w.get(b, 'Brain')?.eth; if (!A || !B) return false;
  return A.pride != null || B.pride != null ? A.pride === B.pride : A.band != null && A.band === B.band;
};
// ¿Son leones de manadas distintas, o gorilas de otra familia (ai/gorillas.js)? Para cualquier otro animal, no.
const OWNED = new Set(['lion', 'gorilla']);
export const foreign = (w, a, b) => OWNED.has(w.get(a, 'Species')?.id) && !samePride(w, a, b);

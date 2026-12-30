// Qué daños de zombie lleva el que se está dibujando en este momento (zombie-hurt.js). Va aparte para que lo lea cualquiera sin importar el resto.
let Z = null; const SEEN = new Map();
const rnd = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
export const hurt = () => Z;
export const hurting = z => { Z = z; if (z) z.done = false; };
// q: de 0 a 1 (o cualquier número propio del animal): los mismos daños toda la vida, también al cargar la partida.
export function hurtOf(q, sp) {
  const n = Math.floor(Math.abs(q ?? 0) * 997) % 997, key = sp + n; let z = SEEN.get(key);
  if (!z) SEEN.set(key, z = { sp, a: rnd(n, 1), b: rnd(n, 2), c: rnd(n, 3), d: rnd(n, 4), leg: rnd(n, 5), bone: rnd(n, 6) < 0.6, blank: rnd(n, 7) < 0.62, ear: rnd(n, 8) < 0.7, jaw: 0.42 + rnd(n, 9) * 0.3, id: 'z' + n });
  return z;
}
// Si a éste le brillan los ojos (el Mutágeno, world/tox.js).
let G = false; export const GLOWS = '#ff8ae0'; export const glowing = () => G; export const glow = v => { G = !!v; };
export const eyeInk = c => (G && !Z ? GLOWS : Z ? (Z.blank ? '#f6f4ea' : '#4a161b') : c);        // blanco, o la cuenca vacía
export const badLeg = P => { const N = []; P.legs.forEach((J, i) => J.near && N.push(i)); return N[Math.floor(Z.leg * N.length)] ?? 0; };   // la que arrastra: siempre de las que se ven

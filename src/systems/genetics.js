import { bornWith, brave, genesMettle, ofGenes } from '../world/mettle.js?v=732';
import { clamp } from '../core/math.js';
import { hash } from '../core/rng.js';

// Carácter (ver ai/mind.js): cada rasgo va de 0 a 1 y 0,5 es lo normal de su especie. Se hereda y muta como los demás genes.
// bold: miedoso ↔ valiente · curious: hogareño ↔ curioso · nervous: tranquilo ↔ nervioso · social: solitario ↔ sociable
// active: perezoso ↔ inquieto.
export const TRAITS = ['bold', 'curious', 'nervous', 'social', 'active'];
const r2 = v => Math.round(v * 100) / 100;
// El carácter usa su propio azar (no el del mundo): así la misma semilla sigue armando la misma isla que antes.
let mindSeq = 0;
const bell = (s, i) => (hash(s, i, 31) + hash(s, i, 32) + hash(s, i, 33) - 1.5) * 2;   // ~normal(0, 1)
export function randomMind() {
  const s = ++mindSeq, m = {};
  TRAITS.forEach((k, i) => { m[k] = r2(clamp(0.5 + bell(s, i) * 0.18, 0.03, 0.97)); });
  return m;
}
// Genes al azar para un animal nuevo sin padres.
export function randomGenes(sp, rng) {
  const vary = sd => 1 + rng.gauss() * sd;
  const met = bornWith(), mind = randomMind(); mind.bold = brave(met, mind.bold);
  return {
    speed: clamp(vary(0.08), 0.75, 1.3), stamina: clamp(vary(0.08), 0.75, 1.3),
    size: clamp(vary(0.06), 0.8, 1.2), fertility: clamp(0.6 + rng.gauss() * 0.1, 0.3, 1),
    color: sp.colors[Math.floor(rng() * sp.colors.length)],
    ...(sp.hair ? { hair: pick(sp.hair, rng), skin: pick(sp.skin, rng) } : {}),
    mind, ...genesMettle(met),   // la fuerza, el aguante y la maña (world/mettle.js)
  };
}
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

// La cría toma cada gen de uno de los padres, lo mezcla un poco con el otro y muta levemente.
export function inherit(mom, dad, sp, rng) {
  const mix = (a, b, sd, lo, hi) => {
    const base = rng() < 0.5 ? a : b;
    return clamp(base * 0.7 + (a + b) / 2 * 0.3 + rng.gauss() * sd, lo, hi);
  };
  let color = rng() < 0.5 ? mom.color : dad.color;
  if (rng() < 0.03) color = sp.colors[Math.floor(rng() * sp.colors.length)];   // mutación de color
  const A = ofGenes(mom) ?? ofGenes(dad), met = bornWith(A, ofGenes(dad) ?? A), mind = inheritMind(mom.mind, dad?.mind); mind.bold = brave(met, mind.bold);
  return {
    speed: mix(mom.speed, dad.speed, 0.04, 0.6, 1.5),
    stamina: mix(mom.stamina, dad.stamina, 0.04, 0.6, 1.5),
    size: mix(mom.size, dad.size, 0.03, 0.7, 1.35),
    fertility: mix(mom.fertility, dad.fertility, 0.03, 0.2, 1),
    color,
    ...(mom.hair ? { hair: rng() < 0.5 ? mom.hair : dad.hair, skin: rng() < 0.5 ? mom.skin : dad.skin } : {}),
    mind, ...genesMettle(met),
  };
}
// El carácter se hereda de los dos (un poco más de uno) con algo de azar: hijos de padres miedosos suelen ser miedosos, no siempre.
function inheritMind(a, b) {
  if (!a && !b) return randomMind();
  a ??= b; b ??= a;
  const s = ++mindSeq, m = {};
  TRAITS.forEach((k, i) => {
    const x = a[k] ?? 0.5, y = b[k] ?? 0.5, base = hash(s, i, 41) < 0.5 ? x : y;
    m[k] = r2(clamp(base * 0.7 + (x + y) / 2 * 0.3 + bell(s, i + 8) * 0.07, 0.02, 0.98));
  });
  return m;
}

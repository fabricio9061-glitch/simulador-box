// Biomas en orden de altura, salvo del cerezal en adelante, que se sumaron al final para no correr los números de los demás: no compares
// biomas con «mayor que» más allá de FIRST_LAND. El índice es el valor de map.bio. tag: el color en la leyenda y en la vista previa.
export const BIOMES = [
  { id: 'deep',     name: 'Océano profundo', color: '#1b3a6b', water: true },
  { id: 'ocean',    name: 'Océano',          color: '#2459a0', water: true },
  { id: 'shallow',  name: 'Aguas bajas',     color: '#3a86c8', water: true },
  { id: 'beach',    name: 'Playa',           color: '#e8d58a' },
  { id: 'savanna',  name: 'Sabana',          color: '#c9b95a' },
  { id: 'meadow',   name: 'Pradera',         color: '#6fb04a' },
  { id: 'forest',   name: 'Bosque',          color: '#3f8a34' },
  { id: 'hills',    name: 'Colinas',         color: '#7d8c4b' },
  { id: 'mountain', name: 'Montaña',         color: '#7b7f87' },
  { id: 'snow',     name: 'Cumbre nevada',   color: '#f2f4f7' },
  { id: 'cherry',   name: 'Cerezal',         color: '#7fb356', tag: '#eba6c0' },
  { id: 'desert',   name: 'Desierto',        color: '#dca764' },   // no sale de la altura y la humedad: lo pone classify (terrain.js)
  { id: 'waste',    name: 'Tierra radiactiva', color: '#8d8672', tag: '#b9c43c' },   // la deja la bomba gigante (radiation.js); debajo sigue el bioma de antes (map.under)
  { id: 'jungle',   name: 'Selva',           color: '#2c7348', tag: '#1f6a4c' },   // también la pone classify (jungle.js)
  { id: 'frost',    name: 'Tierra nevada',   color: '#dfe9f2', tag: '#b9d2e6' },   // también la pone classify (frost.js)
  { id: 'icesea',   name: 'Mar helado',      color: '#8fc4d8', water: true },   // nunca está en map.bio: es mar, marcado en map.painted (ice-sea.js)
  { id: 'iceisle',  name: 'Isla de hielo',   color: '#eef5fb', tag: '#a8d3ea' },   // tampoco: es tierra nevada, marcada en map.painted (ice-isle.js)
];
export const B = Object.fromEntries(BIOMES.map((b, i) => [b.id, i]));
export const FIRST_LAND = B.beach;
export const RGB = BIOMES.map(b => [1, 3, 5].map(i => parseInt(b.color.slice(i, i + 2), 16)));

export const TAG = BIOMES.map(b => b.tag && [1, 3, 5].map(i => parseInt(b.tag.slice(i, i + 2), 16)));
export const isWood = b => b === B.forest || b === B.cherry || b === B.jungle;   // donde hay sombra de árboles: el que busca bosque también vive en el cerezal y en la selva

// Elige bioma por altura e humedad. (El cerezal no sale de acá: lo pone classify, en terrain.js.)
export function biomeAt(e, m, sea) {
  if (e < sea - 0.16) return B.deep;
  if (e < sea - 0.05) return B.ocean;
  if (e < sea) return B.shallow;
  const h = (e - sea) / (1 - sea);
  if (h < 0.05) return B.beach;
  if (h < 0.4) return m > 0.54 ? B.forest : m < 0.4 ? B.savanna : B.meadow;
  if (h < 0.56) return m > 0.58 ? B.forest : B.hills;
  if (h < 0.86) return B.mountain;          // la nieve queda solo en las cumbres
  return B.snow;
}

// Biomas en orden de altura. El índice es el valor guardado en map.bio.
export const BIOMES = [
  { id: 'deep',     name: 'Océano profundo', color: '#1b3a6b', water: true },
  { id: 'ocean',    name: 'Océano',          color: '#2459a0', water: true },
  { id: 'shallow',  name: 'Aguas bajas',     color: '#3a86c8', water: true },
  { id: 'beach',    name: 'Playa',           color: '#e8d58a' },
  { id: 'savanna',  name: 'Sabana',          color: '#b9c35b' },
  { id: 'meadow',   name: 'Pradera',         color: '#6fb04a' },
  { id: 'forest',   name: 'Bosque',          color: '#3f8a34' },
  { id: 'hills',    name: 'Colinas',         color: '#7d8c4b' },
  { id: 'mountain', name: 'Montaña',         color: '#7b7f87' },
  { id: 'snow',     name: 'Nieve',           color: '#f2f4f7' },
  { id: 'cherry',   name: 'Cerezos',         color: '#86b45c' },
  { id: 'desert',   name: 'Desierto',        color: '#dca764' },   // no sale de la altura y la humedad: lo pone classify (terrain.js)
];
export const B = Object.fromEntries(BIOMES.map((b, i) => [b.id, i]));
export const FIRST_LAND = B.beach;
export const RGB = BIOMES.map(b => [1, 3, 5].map(i => parseInt(b.color.slice(i, i + 2), 16)));

// Elige bioma por altura e humedad.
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
